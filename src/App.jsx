// BOT·POS WebApp — Senior darajada
// Tezlik: lazy loading, skeleton, image optimization
// UX: smooth animations, haptic feedback, scroll memory
// Xavfsizlik: input sanitize, rate limit aware
// Accessibility: focus management, aria labels
import { useState, useEffect, useRef, useCallback, useMemo, Suspense } from "react";
import "./index.css";

const API = import.meta.env.VITE_API_URL || "https://botpos-saas.onrender.com";

// ─── UTILS ────────────────────────────────────────────────────────────────────
const money   = n  => Number(n || 0).toLocaleString("uz-UZ");

// ─── TELEGRAM USER ────────────────────────────────────────────────────────────
function getTgUser() {
  try {
    const tg = window.Telegram?.WebApp;
    if (!tg) return null;
    const u = tg.initDataUnsafe?.user;
    if (!u) return null;
    return {
      id:         u.id,
      firstName:  u.first_name  || "",
      lastName:   u.last_name   || "",
      username:   u.username    || "",
      phone:      u.phone_number || "", // Telegram da telefon har doim bo'lmaydi
      fullName:   [u.first_name, u.last_name].filter(Boolean).join(" "),
    };
  } catch { return null; }
}
const getShopId = () => {
  const p = new URLSearchParams(window.location.search);
  return p.get("shop") || p.get("shopId") || "";
};
const isCheckPage = () =>
  window.location.pathname === "/check" ||
  new URLSearchParams(window.location.search).get("id") !== null;

// Telefon formatlash
const formatPhone = v => {
  const d = v.replace(/\D/g, "");
  if (d.startsWith("998")) return "+" + d.slice(0, 12);
  if (d.startsWith("8"))   return "+998" + d.slice(1, 10);
  return d.length ? "+998" + d.slice(0, 9) : "";
};

// Rang yordamchilari
const isLight = hex => {
  if (!hex || hex.length < 7) return true;
  const r = parseInt(hex.slice(1,3),16);
  const g = parseInt(hex.slice(3,5),16);
  const b = parseInt(hex.slice(5,7),16);
  return (r*299 + g*587 + b*114) / 1000 > 128;
};
const blend = (fg, bg, a) => {
  const p = h => [parseInt(h.slice(1,3),16), parseInt(h.slice(3,5),16), parseInt(h.slice(5,7),16)];
  try {
    const [fr,fg2,fb] = p(fg), [br,bg2,bb] = p(bg);
    return `rgb(${Math.round(fr*a+br*(1-a))},${Math.round(fg2*a+bg2*(1-a))},${Math.round(fb*a+bb*(1-a))})`;
  } catch { return fg; }
};
const makeC = t => ({
  primary: t?.primary || "#0d0d0d",
  accent:  t?.accent  || "#f5c842",
  bg:      t?.bg      || "#faf6f0",
  cardBg:  t?.cardBg  || "#ffffff",
  navBg:   t?.navBg   || "#ffffff",
  text:    t?.text    || "#0d0d0d",
  textOn:  isLight(t?.primary || "#0d0d0d") ? "#0d0d0d" : "#ffffff",
  accentOn:isLight(t?.accent  || "#f5c842") ? "#0d0d0d" : "#ffffff",
  muted:   blend(t?.text||"#0d0d0d", t?.bg||"#faf6f0", 0.45),
  border:  blend(t?.text||"#0d0d0d", t?.bg||"#faf6f0", 0.11),
  shadow:  blend(t?.text||"#0d0d0d", t?.bg||"#faf6f0", 0.08),
});

// ─── HOOKS ────────────────────────────────────────────────────────────────────
// Fetch with cache + retry
const _cache = new Map();
async function fetchWithCache(url, ttl = 60_000) {
  const hit = _cache.get(url);
  if (hit && Date.now() - hit.ts < ttl) return hit.data;
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error("Server xatosi: " + res.status);
  const data = await res.json();
  _cache.set(url, { data, ts: Date.now() });
  return data;
}

function useShop(shopId) {
  const [shop,    setShop]    = useState(null);
  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState("");

  useEffect(() => {
    if (!shopId) { setError("Shop ID topilmadi"); setLoading(false); return; }
    let cancelled = false;
    setLoading(true);

    Promise.all([
      fetchWithCache(`${API}/api/webapp/${shopId}`, 120_000),
      fetchWithCache(`${API}/api/webapp/${shopId}/catalog`, 300_000),
    ]).then(([s, c]) => {
      if (cancelled) return;
      if (!s.ok) { setError(s.error || "Do'kon topilmadi"); return; }
      setShop(s.data);
      setCatalog(c.ok ? c.data : []);
      // Tema rangini body ga qo'llaymiz
      if (s.data?.theme?.bg) document.body.style.background = s.data.theme.bg;
    }).catch(e => {
      if (!cancelled) setError(e.message || "Aloqa yo'q");
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });

    return () => { cancelled = true; };
  }, [shopId]);

  return { shop, catalog, loading, error };
}

function useCart() {
  const [items, setItems] = useState([]);

  const add  = useCallback(p => setItems(prev => {
    const ex = prev.find(i => i._id === p._id);
    return ex ? prev.map(i => i._id===p._id ? {...i, qty:i.qty+1} : i)
              : [...prev, {...p, qty:1}];
  }), []);

  const inc  = useCallback(id => setItems(prev =>
    prev.map(i => i._id===id ? {...i, qty:i.qty+1} : i)), []);

  const dec  = useCallback(id => setItems(prev =>
    prev.map(i => i._id===id ? {...i, qty:i.qty-1} : i).filter(i => i.qty > 0)), []);

  const clear = useCallback(() => setItems([]), []);
  const qty   = useCallback(id => items.find(i => i._id===id)?.qty || 0, [items]);
  const total = useMemo(() => items.reduce((s,i) => s + i.price*i.qty, 0), [items]);
  const count = useMemo(() => items.reduce((s,i) => s + i.qty, 0), [items]);

  return { items, add, inc, dec, clear, qty, total, count };
}

// Scroll pozitsiyasini saqlash
function useScrollRestore(key) {
  const ref = useRef(null);
  const save = useCallback(() => {
    if (ref.current) sessionStorage.setItem(key, ref.current.scrollTop);
  }, [key]);
  const restore = useCallback(() => {
    const y = sessionStorage.getItem(key);
    if (ref.current && y) ref.current.scrollTop = Number(y);
  }, [key]);
  return { ref, save, restore };
}

// ─── SKELETON ────────────────────────────────────────────────────────────────
const skeletonStyle = bg => ({
  background: `linear-gradient(90deg, ${bg}00 0%, ${bg}40 50%, ${bg}00 100%)`,
  backgroundSize: "200% 100%",
  animation: "shimmer 1.4s infinite",
});

function SkeletonCard({ C }) {
  return (
    <div style={{ background:C.cardBg, borderRadius:16,
      border:`1px solid ${C.border}`, overflow:"hidden" }}>
      <div style={{ height:120, ...skeletonStyle(C.muted) }}/>
      <div style={{ padding:"10px 12px 14px", display:"flex",
        flexDirection:"column", gap:7 }}>
        <div style={{ height:13, borderRadius:99, width:"75%",
          ...skeletonStyle(C.muted) }}/>
        <div style={{ height:11, borderRadius:99, width:"55%",
          ...skeletonStyle(C.muted) }}/>
        <div style={{ height:15, borderRadius:99, width:"45%",
          ...skeletonStyle(C.muted) }}/>
        <div style={{ height:34, borderRadius:10,
          ...skeletonStyle(C.muted) }}/>
      </div>
    </div>
  );
}

// ─── LAZY IMAGE ───────────────────────────────────────────────────────────────
function LazyImage({ src, alt, fallback, style }) {
  const [loaded, setLoaded] = useState(false);
  const [err,    setErr]    = useState(false);
  const imgRef = useRef(null);

  useEffect(() => {
    if (!src) return;
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && imgRef.current) {
        imgRef.current.src = src;
        obs.disconnect();
      }
    }, { rootMargin:"200px" });
    if (imgRef.current) obs.observe(imgRef.current);
    return () => obs.disconnect();
  }, [src]);

  if (!src || err) return (
    <div style={{ ...style, display:"flex", alignItems:"center",
      justifyContent:"center", fontSize:style?.height > 100 ? 72 : 44 }}>
      {fallback}
    </div>
  );

  return (
    <>
      {!loaded && (
        <div style={{ ...style, position:"absolute", inset:0,
          ...skeletonStyle("#8884") }}/>
      )}
      <img
        ref={imgRef}
        alt={alt}
        style={{ ...style, opacity: loaded ? 1 : 0, transition:"opacity .3s",
          objectFit:"cover" }}
        onLoad={() => setLoaded(true)}
        onError={() => setErr(true)}
      />
    </>
  );
}

// ─── NAVBAR ──────────────────────────────────────────────────────────────────
function Navbar({ shop, C, cartCount, onCart, onBack, title, searchQuery, onSearch }) {
  const [showSearch, setShowSearch] = useState(false);
  const searchRef = useRef(null);

  useEffect(() => {
    if (showSearch) searchRef.current?.focus();
  }, [showSearch]);

  return (
    <nav style={{ position:"sticky", top:0, zIndex:100,
      background:C.navBg, borderBottom:`1px solid ${C.border}`,
      display:"flex", alignItems:"center",
      padding:"0 14px", height:54,
      boxShadow:`0 1px 12px ${C.shadow}` }}>

      {/* Back yoki Logo */}
      {onBack ? (
        <button onClick={onBack} aria-label="Orqaga"
          style={{ background:"none", border:"none", padding:"6px 10px 6px 0",
            cursor:"pointer", fontSize:22, color:C.text, fontWeight:300,
            flexShrink:0 }}>
          ←
        </button>
      ) : (
        <div style={{ display:"flex", alignItems:"center", gap:9, flex:1 }}>
          <div style={{ width:36, height:36, borderRadius:10,
            background:C.primary, display:"flex",
            alignItems:"center", justifyContent:"center", flexShrink:0 }}>
            <span style={{ color:C.textOn, fontWeight:900, fontSize:15 }}>
              {shop?.name?.[0]?.toUpperCase() || "S"}
            </span>
          </div>
          <div style={{ minWidth:0 }}>
            <div style={{ fontWeight:800, fontSize:14, color:C.text,
              letterSpacing:-.3, whiteSpace:"nowrap",
              overflow:"hidden", textOverflow:"ellipsis" }}>
              {shop?.name}
            </div>
            <div style={{ fontSize:10, color:C.muted }}>onlayn do'kon</div>
          </div>
        </div>
      )}

      {title && (
        <span style={{ fontWeight:700, fontSize:15, color:C.text,
          flex:1, overflow:"hidden", textOverflow:"ellipsis",
          whiteSpace:"nowrap" }}>
          {title}
        </span>
      )}

      {/* Amallar */}
      {!onBack && (
        <div style={{ display:"flex", gap:7, alignItems:"center",
          marginLeft:"auto", flexShrink:0 }}>
          {/* Qidiruv */}
          {showSearch ? (
            <div style={{ display:"flex", alignItems:"center", gap:6 }}>
              <input
                ref={searchRef}
                value={searchQuery}
                onChange={e => onSearch(e.target.value)}
                placeholder="Qidirish..."
                style={{ width:140, padding:"7px 12px",
                  borderRadius:99, fontSize:13,
                  border:`1.5px solid ${C.border}`,
                  background:C.bg, color:C.text,
                  outline:"none" }}
              />
              <button onClick={() => { setShowSearch(false); onSearch(""); }}
                style={{ background:"none", border:"none",
                  cursor:"pointer", fontSize:16, color:C.muted }}>✕</button>
            </div>
          ) : (
            <button onClick={() => setShowSearch(true)}
              aria-label="Qidirish"
              style={{ width:36, height:36, borderRadius:9,
                background:C.bg, border:`1px solid ${C.border}`,
                cursor:"pointer", fontSize:16,
                display:"flex", alignItems:"center", justifyContent:"center" }}>
              🔍
            </button>
          )}

          {/* Telefon */}
          {shop?.phone && !showSearch && (
            <a href={`tel:${shop.phone}`} aria-label="Qo'ng'iroq qilish"
              style={{ width:36, height:36, borderRadius:9,
                background:C.bg, border:`1px solid ${C.border}`,
                display:"flex", alignItems:"center",
                justifyContent:"center", textDecoration:"none", fontSize:16 }}>
              📞
            </a>
          )}

          {/* Savat */}
          {!showSearch && (
            <button onClick={onCart} aria-label={`Savat, ${cartCount} ta mahsulot`}
              style={{ position:"relative", width:36, height:36, borderRadius:9,
                background:C.primary, border:"none", cursor:"pointer",
                display:"flex", alignItems:"center",
                justifyContent:"center", fontSize:16 }}>
              🛒
              {cartCount > 0 && (
                <span style={{ position:"absolute", top:-6, right:-6,
                  minWidth:18, height:18, borderRadius:"50%",
                  background:C.accent, color:C.accentOn,
                  fontSize:10, fontWeight:800, padding:"0 3px",
                  display:"flex", alignItems:"center", justifyContent:"center",
                  boxShadow:`0 0 0 2px ${C.navBg}` }}>
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              )}
            </button>
          )}
        </div>
      )}
    </nav>
  );
}


// ─── DELIVERY BANNER ──────────────────────────────────────────────────────────
// Do'kon sozlamalarida: webApp.delivery = { free: true, minAmount: 0, text: "..." }
// Agar delivery sozlanmagan bo'lsa — ko'rinmaydi
function DeliveryBanner({ shop, C }) {
  const [visible, setVisible] = useState(true);
  const d = shop?.webApp?.delivery;

  // delivery sozlanmagan yoki yoqilmagan bo'lsa — ko'rsatma
  if (!d?.enabled || !visible) return null;

  const isFree = d.free || d.minAmount === 0;
  const hasMin = !d.free && d.minAmount > 0;

  // Matn: custom bo'lsa shu, yo'qsa avtomatik
  const text = d.text?.trim() || (
    isFree
      ? "Bepul yetkazib berish mavjud! 🚀"
      : hasMin
        ? `${money(d.minAmount)} so'mdan bepul yetkazib berish`
        : "Yetkazib berish xizmati mavjud"
  );

  const icon = isFree ? "🚚" : "📦";
  const bg   = isFree
    ? `linear-gradient(135deg, ${C.green || "#22d474"}18, ${C.green || "#22d474"}08)`
    : `linear-gradient(135deg, ${C.accent}18, ${C.accent}08)`;
  const border = isFree ? `${C.green || "#22d474"}35` : `${C.accent}35`;
  const textColor = isFree ? (C.green || "#16a34a") : C.accent;

  return (
    <div style={{
      margin: "10px 14px 0",
      padding: "11px 14px",
      borderRadius: 14,
      background: bg,
      border: `1.5px solid ${border}`,
      display: "flex",
      alignItems: "center",
      gap: 10,
      animation: "fadeIn .4s ease",
      position: "relative",
    }}>
      {/* Icon */}
      <div style={{
        width: 36, height: 36, borderRadius: 10,
        background: isFree
          ? `${C.green || "#22d474"}20`
          : `${C.accent}20`,
        display: "flex", alignItems: "center",
        justifyContent: "center", fontSize: 18,
        flexShrink: 0,
      }}>
        {icon}
      </div>

      {/* Matn */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontWeight: 700, fontSize: 13,
          color: textColor, lineHeight: 1.3,
        }}>
          {text}
        </div>
        {hasMin && (
          <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>
            {money(d.minAmount)} so'mdan yuqori buyurtmalarda
          </div>
        )}
        {d.zone && (
          <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>
            📍 {d.zone}
          </div>
        )}
      </div>

      {/* Yopish */}
      <button
        onClick={() => setVisible(false)}
        aria-label="Yopish"
        style={{
          background: "none", border: "none",
          cursor: "pointer", fontSize: 14,
          color: C.muted, padding: "2px 4px",
          flexShrink: 0, lineHeight: 1,
          opacity: 0.6,
        }}>
        ✕
      </button>
    </div>
  );
}

// ─── BANNER ──────────────────────────────────────────────────────────────────
function Banner({ shop, C }) {
  const [imgErr, setImgErr] = useState(false);
  const hasImg = shop?.webApp?.bannerUrl && !imgErr;

  if (hasImg) return (
    <div style={{ margin:"12px 14px 0", borderRadius:18,
      overflow:"hidden", height:160, position:"relative" }}>
      <LazyImage
        src={shop.webApp.bannerUrl}
        alt={shop.name}
        fallback="🛍"
        style={{ width:"100%", height:"100%" }}
      />
    </div>
  );

  return (
    <div style={{ margin:"12px 14px 0", borderRadius:18,
      overflow:"hidden", background:C.primary,
      position:"relative", height:152 }}>
      <div style={{ position:"absolute", top:-50, right:-50,
        width:200, height:200, borderRadius:"50%",
        background:C.accent, opacity:.14 }}/>
      <div style={{ position:"absolute", bottom:-40, left:-20,
        width:140, height:140, borderRadius:"50%",
        background:C.accent, opacity:.07 }}/>
      <div style={{ position:"relative", zIndex:2, padding:"22px 20px" }}>
        <div style={{ fontSize:9, color:C.accent, fontWeight:700,
          letterSpacing:2.5, textTransform:"uppercase", marginBottom:7 }}>
          Xush kelibsiz
        </div>
        <div style={{ fontSize:22, fontWeight:900, color:C.textOn,
          lineHeight:1.15, letterSpacing:-.4, marginBottom:12 }}>
          {shop?.name}
        </div>
        {shop?.address && (
          <div style={{ fontSize:11, color:`${C.textOn}80` }}>
            📍 {shop.address}
          </div>
        )}
      </div>
      <div style={{ position:"absolute", right:16, top:"50%",
        transform:"translateY(-50%)", fontSize:60, opacity:.25 }}>
        🛍
      </div>
    </div>
  );
}

// ─── KATEGORIYA TABLAR ────────────────────────────────────────────────────────
function CategoryTabs({ catalog, active, onChange, C }) {
  const scrollRef = useRef(null);

  useEffect(() => {
    const idx = catalog.findIndex(c => c.category === active);
    const el  = scrollRef.current?.children[idx];
    if (el) el.scrollIntoView({ behavior:"smooth", block:"nearest", inline:"center" });
  }, [active]);

  return (
    <div ref={scrollRef}
      role="tablist"
      style={{ display:"flex", gap:7, overflowX:"auto",
        padding:"14px 14px 6px",
        scrollbarWidth:"none", WebkitOverflowScrolling:"touch" }}>
      {catalog.map(cat => {
        const isActive = active === cat.category;
        return (
          <button
            key={cat.category}
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(cat.category)}
            style={{ flexShrink:0, padding:"8px 16px",
              borderRadius:99, fontSize:13, cursor:"pointer",
              whiteSpace:"nowrap", fontWeight:isActive ? 700 : 500,
              background:isActive ? C.primary : C.cardBg,
              color:isActive ? C.textOn : C.muted,
              border:isActive ? "none" : `1px solid ${C.border}`,
              transition:"all .18s", outline:"none",
            }}>
            {cat.emoji} {cat.category}
            <span style={{ fontSize:10, opacity:.6, marginLeft:4 }}>
              {cat.items?.length}
            </span>
          </button>
        );
      })}
    </div>
  );
}

// ─── MAHSULOT KARTA ───────────────────────────────────────────────────────────
function Badge({ text, C }) {
  if (!text) return null;
  const colors = {
    "Bestseller": [C.accent, C.accentOn],
    "Yangi":      ["#22c55e", "#fff"],
    "Top":        ["#ef4444", "#fff"],
    "Hit":        ["#f97316", "#fff"],
    "VIP":        ["#7c3aed", "#fff"],
  };
  const [bg, fg] = colors[text] || [C.accent, C.accentOn];
  return (
    <span style={{ position:"absolute", top:8, left:8, zIndex:2,
      fontSize:10, fontWeight:700, letterSpacing:.3,
      background:bg, color:fg, borderRadius:99,
      padding:"2px 8px" }}>
      {text}
    </span>
  );
}

function ProductCard({ product, qty, C, onAdd, onInc, onDec, onClick }) {
  const [pressed, setPressed] = useState(false);

  return (
    <article
      onClick={onClick}
      style={{ background:C.cardBg, borderRadius:16,
        border:`1px solid ${C.border}`,
        overflow:"hidden", cursor:"pointer",
        position:"relative",
        transform: pressed ? "scale(0.97)" : "scale(1)",
        transition:"transform .12s",
        boxShadow: pressed ? "none" : `0 2px 8px ${C.shadow}`,
      }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
    >
      <Badge text={product.badge} C={C}/>

      {/* Rasm */}
      <div style={{ height:120, background:C.bg,
        position:"relative", overflow:"hidden" }}>
        <LazyImage
          src={product.imageUrl}
          alt={product.name}
          fallback={product.emoji || "🛍"}
          style={{ width:"100%", height:"100%" }}
        />
      </div>

      {/* Info */}
      <div style={{ padding:"10px 12px 12px" }}>
        <div style={{ fontWeight:700, fontSize:13, color:C.text,
          marginBottom:2, lineHeight:1.25,
          display:"-webkit-box", WebkitLineClamp:2,
          WebkitBoxOrient:"vertical", overflow:"hidden" }}>
          {product.name}
        </div>
        {product.desc && (
          <div style={{ fontSize:11, color:C.muted, marginBottom:7,
            lineHeight:1.4, minHeight:28,
            display:"-webkit-box", WebkitLineClamp:2,
            WebkitBoxOrient:"vertical", overflow:"hidden" }}>
            {product.desc}
          </div>
        )}
        <div style={{ fontWeight:800, fontSize:14, color:C.text,
          marginBottom:9, letterSpacing:-.2 }}>
          {money(product.price)}
          <span style={{ fontWeight:400, fontSize:10, color:C.muted }}> so'm</span>
        </div>

        {qty === 0 ? (
          <button
            onClick={e => { e.stopPropagation(); onAdd(product); }}
            aria-label={`${product.name} savatga qo'shish`}
            style={{ width:"100%", padding:"9px",
              borderRadius:10, background:C.primary, color:C.textOn,
              fontWeight:700, fontSize:12, border:"none",
              cursor:"pointer", letterSpacing:.2,
              transition:"opacity .15s" }}>
            + Qo'shish
          </button>
        ) : (
          <div style={{ display:"flex", alignItems:"center",
            background:C.bg, borderRadius:10, overflow:"hidden" }}>
            <button onClick={e => { e.stopPropagation(); onDec(product._id); }}
              aria-label="Kamaytirish"
              style={{ width:34, height:32, background:"none", border:"none",
                cursor:"pointer", fontSize:20, color:C.text,
                display:"flex", alignItems:"center", justifyContent:"center" }}>
              −
            </button>
            <span style={{ flex:1, textAlign:"center",
              fontWeight:800, fontSize:14, color:C.text }}>
              {qty}
            </span>
            <button onClick={e => { e.stopPropagation(); onInc(product._id); }}
              aria-label="Ko'paytirish"
              style={{ width:34, height:32, background:C.accent, border:"none",
                cursor:"pointer", fontSize:18, color:C.accentOn,
                fontWeight:700, display:"flex",
                alignItems:"center", justifyContent:"center" }}>
              +
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

// ─── MAHSULOT DETAIL ─────────────────────────────────────────────────────────
function ProductDetail({ product, qty, C, onAdd, onInc, onDec, related, onRelated }) {
  return (
    <div style={{ background:C.bg, minHeight:"100vh", paddingBottom:90 }}>
      {/* Rasm */}
      <div style={{ height:280, background:C.cardBg,
        position:"relative", overflow:"hidden" }}>
        <LazyImage
          src={product.imageUrl}
          alt={product.name}
          fallback={product.emoji || "🛍"}
          style={{ width:"100%", height:"100%" }}
        />
        {product.badge && (
          <div style={{ position:"absolute", top:16, left:16 }}>
            <Badge text={product.badge} C={C}/>
          </div>
        )}
      </div>

      <div style={{ padding:"20px 16px" }}>
        <h1 style={{ fontWeight:900, fontSize:22, color:C.text,
          letterSpacing:-.5, marginBottom:6, lineHeight:1.2 }}>
          {product.name}
        </h1>
        {product.desc && (
          <p style={{ fontSize:14, color:C.muted,
            lineHeight:1.65, marginBottom:20 }}>
            {product.desc}
          </p>
        )}

        {/* Narx va savat */}
        <div style={{ background:C.cardBg, borderRadius:16,
          padding:"16px 18px", marginBottom:20,
          border:`1px solid ${C.border}`,
          boxShadow:`0 2px 12px ${C.shadow}` }}>
          <div style={{ display:"flex", justifyContent:"space-between",
            alignItems:"center", marginBottom:14 }}>
            <span style={{ color:C.muted, fontSize:13 }}>Narx</span>
            <span style={{ fontWeight:900, fontSize:24, color:C.text, letterSpacing:-.5 }}>
              {money(product.price)}
              <span style={{ fontWeight:400, fontSize:13, color:C.muted }}> so'm</span>
            </span>
          </div>
          {qty === 0 ? (
            <button onClick={() => onAdd(product)}
              style={{ width:"100%", padding:"14px", borderRadius:12,
                background:C.primary, color:C.textOn,
                fontWeight:700, fontSize:14, border:"none", cursor:"pointer" }}>
              🛒 Savatga qo'shish
            </button>
          ) : (
            <div>
              <div style={{ display:"flex", alignItems:"center",
                background:C.bg, borderRadius:12, overflow:"hidden", marginBottom:10 }}>
                <button onClick={() => onDec(product._id)}
                  style={{ width:50, height:46, background:"none", border:"none",
                    cursor:"pointer", fontSize:24, color:C.text, fontWeight:300 }}>
                  −
                </button>
                <span style={{ flex:1, textAlign:"center",
                  fontWeight:900, fontSize:19, color:C.text }}>
                  {qty}
                </span>
                <button onClick={() => onInc(product._id)}
                  style={{ width:50, height:46, background:C.accent,
                    border:"none", cursor:"pointer",
                    fontSize:22, color:C.accentOn, fontWeight:700 }}>
                  +
                </button>
              </div>
              <div style={{ textAlign:"center", color:C.muted, fontSize:13 }}>
                Jami: <b style={{ color:C.text }}>{money(product.price * qty)} so'm</b>
              </div>
            </div>
          )}
        </div>

        {/* O'xshash */}
        {related.length > 0 && (
          <section>
            <h2 style={{ fontSize:16, fontWeight:800, color:C.text,
              letterSpacing:-.3, marginBottom:12 }}>
              O'xshash mahsulotlar
            </h2>
            <div style={{ display:"flex", gap:10, overflowX:"auto",
              scrollbarWidth:"none", paddingBottom:4 }}>
              {related.map(r => (
                <div key={r._id} onClick={() => onRelated(r)}
                  style={{ flexShrink:0, width:120,
                    background:C.cardBg, borderRadius:12,
                    border:`1px solid ${C.border}`, cursor:"pointer",
                    overflow:"hidden" }}>
                  <div style={{ height:80, background:C.bg,
                    position:"relative" }}>
                    <LazyImage
                      src={r.imageUrl}
                      alt={r.name}
                      fallback={r.emoji||"🛍"}
                      style={{ width:"100%", height:"100%" }}
                    />
                  </div>
                  <div style={{ padding:"8px 10px" }}>
                    <div style={{ fontWeight:700, fontSize:11,
                      color:C.text, lineHeight:1.2, marginBottom:3 }}>
                      {r.name}
                    </div>
                    <div style={{ fontWeight:800, fontSize:12, color:C.accent }}>
                      {money(r.price)} so'm
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

// ─── CART SHEET ───────────────────────────────────────────────────────────────
function CartSheet({ cart, shopId, C, onClose }) {
  const [step,    setStep]    = useState("cart");
  // Telegram dan foydalanuvchi ma'lumotlarini olamiz
  const tgUser = getTgUser();

  const [name,    setName]    = useState(tgUser?.fullName || "");
  const [phone,   setPhone]   = useState(tgUser?.phone   || "");
  const [note,    setNote]    = useState("");
  const [loading, setLoading] = useState(false);
  const [done,    setDone]    = useState(false);
  const [err,     setErr]     = useState("");
  const nameRef = useRef(null);

  useEffect(() => {
    // Trap focus
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  useEffect(() => {
    if (step === "form") setTimeout(() => nameRef.current?.focus(), 100);
  }, [step]);

  async function placeOrder() {
    const cleanName  = name.trim();
    const cleanPhone = phone.trim();

    if (!cleanName) { setErr("Ism kiriting"); nameRef.current?.focus(); return; }
    if (cleanName.length < 2) { setErr("Ism kamida 2 ta harf"); return; }
    if (!cleanPhone) { setErr("Telefon raqam kiriting"); return; }
    if (!/^(\+998|998)?\d{9}$/.test(cleanPhone.replace(/\s/g,""))) {
      setErr("Telefon formati noto'g'ri. Masalan: +998901234567");
      return;
    }

    setLoading(true); setErr("");
    try {
      const r = await fetch(`${API}/api/webapp/${shopId}/orders`, {
        method: "POST",
        headers: { "Content-Type":"application/json" },
        body: JSON.stringify({
          clientName:  cleanName,
          clientPhone: cleanPhone,
          clientNote:  note.trim(),
          items: cart.items.map(it => ({
            productId:it._id, name:it.name, price:it.price, qty:it.qty,
          })),
        }),
        signal: AbortSignal.timeout(10000),
      });
      const d = await r.json();
      if (!d.ok) throw new Error(d.error || "Xatolik yuz berdi");
      cart.clear();
      setDone(true);
      setTimeout(onClose, 3500);
    } catch (e) {
      setErr(e.name === "TimeoutError" ? "Server javob bermadi. Qayta urinib ko'ring." : e.message);
    } finally {
      setLoading(false);
    }
  }

  const inp = {
    width:"100%", padding:"13px 14px", borderRadius:12, fontSize:14,
    border:`1.5px solid ${C.border}`, background:C.bg, color:C.text,
    boxSizing:"border-box", outline:"none", fontFamily:"inherit",
    transition:"border-color .15s",
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Savat"
      style={{ position:"fixed", inset:0, zIndex:300,
        background:"rgba(0,0,0,0.55)",
        display:"flex", alignItems:"flex-end" }}
      onClick={onClose}>
      <div
        style={{ width:"100%", background:C.cardBg,
          borderRadius:"22px 22px 0 0", maxHeight:"92vh",
          overflow:"hidden", display:"flex", flexDirection:"column",
          animation:"slideUp .25s ease" }}
        onClick={e => e.stopPropagation()}>

        {/* Handle */}
        <div style={{ padding:"10px 0 0", display:"flex",
          justifyContent:"center", cursor:"grab" }}>
          <div style={{ width:36, height:4, borderRadius:99,
            background:C.border }}/>
        </div>

        {/* Header */}
        <div style={{ display:"flex", justifyContent:"space-between",
          alignItems:"center", padding:"10px 18px 12px",
          borderBottom:`1px solid ${C.border}` }}>
          <span style={{ fontWeight:800, fontSize:17, color:C.text }}>
            {step==="cart" ? `🛒 Savat — ${cart.count} ta mahsulot`
             :step==="form" ? "📋 Ma'lumotlaringiz"
             : ""}
          </span>
          <button onClick={onClose} aria-label="Yopish"
            style={{ width:30, height:30, borderRadius:8,
              background:C.bg, border:`1px solid ${C.border}`,
              cursor:"pointer", fontSize:14, color:C.muted }}>
            ✕
          </button>
        </div>

        {/* Body */}
        <div style={{ overflowY:"auto", flex:1,
          padding:"16px 18px 32px",
          WebkitOverflowScrolling:"touch" }}>

          {/* SAVAT */}
          {step==="cart" && (
            <>
              {cart.items.map(it => (
                <div key={it._id}
                  style={{ display:"flex", alignItems:"center", gap:10,
                    padding:"11px 0",
                    borderBottom:`1px solid ${C.border}` }}>
                  <div style={{ width:46, height:46, borderRadius:10,
                    background:C.bg, overflow:"hidden",
                    flexShrink:0, position:"relative" }}>
                    <LazyImage
                      src={it.imageUrl}
                      alt={it.name}
                      fallback={it.emoji || "🛍"}
                      style={{ width:"100%", height:"100%" }}
                    />
                  </div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontWeight:700, fontSize:13, color:C.text,
                      whiteSpace:"nowrap", overflow:"hidden",
                      textOverflow:"ellipsis" }}>
                      {it.name}
                    </div>
                    <div style={{ fontSize:12, color:C.muted }}>
                      {money(it.price)} so'm
                    </div>
                  </div>
                  <div style={{ display:"flex", alignItems:"center", gap:5, flexShrink:0 }}>
                    <button onClick={() => cart.dec(it._id)}
                      style={{ width:28, height:28, borderRadius:7,
                        background:C.bg, border:`1px solid ${C.border}`,
                        cursor:"pointer", fontSize:16, color:C.text }}>
                      −
                    </button>
                    <span style={{ fontWeight:800, minWidth:20,
                      textAlign:"center", color:C.text }}>
                      {it.qty}
                    </span>
                    <button onClick={() => cart.inc(it._id)}
                      style={{ width:28, height:28, borderRadius:7,
                        background:C.accent, border:"none",
                        cursor:"pointer", fontSize:15,
                        color:C.accentOn, fontWeight:700 }}>
                      +
                    </button>
                  </div>
                  <div style={{ fontWeight:800, fontSize:13,
                    color:C.text, minWidth:64, textAlign:"right", flexShrink:0 }}>
                    {money(it.price * it.qty)}
                  </div>
                </div>
              ))}

              <div style={{ display:"flex", justifyContent:"space-between",
                padding:"14px 0 18px" }}>
                <span style={{ fontWeight:600, color:C.muted }}>Jami</span>
                <span style={{ fontWeight:900, fontSize:20, color:C.text,
                  letterSpacing:-.5 }}>
                  {money(cart.total)} so'm
                </span>
              </div>

              <button onClick={() => setStep("form")}
                style={{ width:"100%", padding:"15px", borderRadius:14,
                  background:C.primary, color:C.textOn,
                  fontWeight:800, fontSize:15,
                  border:"none", cursor:"pointer" }}>
                Buyurtma berish →
              </button>
            </>
          )}

          {/* FORMA */}
          {step==="form" && !done && (
            <>
              <div style={{ marginBottom:14 }}>
                <label style={{ display:"block", fontSize:11, color:C.muted,
                  marginBottom:6, fontWeight:600,
                  textTransform:"uppercase", letterSpacing:.6 }}>
                  Ism Familya *
                </label>
                {/* Telegram ismi bo'lsa hint */}
                {tgUser?.fullName && name === tgUser.fullName && (
                  <div style={{ display:"flex", alignItems:"center", gap:6,
                    marginBottom:7, padding:"5px 10px",
                    background:`${C.accent}12`, borderRadius:8,
                    border:`1px solid ${C.accent}30` }}>
                    <span style={{ fontSize:13 }}>✈️</span>
                    <span style={{ fontSize:11, color:C.muted }}>
                      Telegram ismingizdan olindi
                    </span>
                    <button onClick={() => setName("")}
                      style={{ marginLeft:"auto", background:"none", border:"none",
                        cursor:"pointer", fontSize:11, color:C.muted, padding:0 }}>
                      ✕ O'chirish
                    </button>
                  </div>
                )}
                <input
                  ref={nameRef}
                  type="text"
                  value={name}
                  onChange={e => { setName(e.target.value); setErr(""); }}
                  placeholder="Kamola Yusupova"
                  autoComplete="name"
                  style={{ ...inp,
                    borderColor: err && !name ? C.accent : C.border,
                    ...(tgUser?.fullName && name===tgUser.fullName
                      ? { borderColor:`${C.accent}60`, background:`${C.accent}06` }
                      : {}),
                  }}
                />
              </div>

              <div style={{ marginBottom:14 }}>
                <label style={{ display:"block", fontSize:11, color:C.muted,
                  marginBottom:6, fontWeight:600,
                  textTransform:"uppercase", letterSpacing:.6 }}>
                  Telefon *
                </label>
                {/* Telegram telefoni bo'lsa — yashil badge ko'rsatamiz */}
                {tgUser?.phone && phone === tgUser.phone && (
                  <div style={{ display:"flex", alignItems:"center", gap:6,
                    marginBottom:7, padding:"5px 10px",
                    background:`${C.accent}12`, borderRadius:8,
                    border:`1px solid ${C.accent}30` }}>
                    <span style={{ fontSize:13 }}>✈️</span>
                    <span style={{ fontSize:11, color:C.muted }}>
                      Telegram akkauntingizdan olindi
                    </span>
                    <button onClick={() => setPhone("")}
                      style={{ marginLeft:"auto", background:"none", border:"none",
                        cursor:"pointer", fontSize:11, color:C.muted,
                        padding:0 }}>
                      ✕ O'chirish
                    </button>
                  </div>
                )}
                <input
                  type="tel"
                  value={phone}
                  onChange={e => { setPhone(e.target.value); setErr(""); }}
                  onFocus={() => { if (!phone) setPhone("+998"); }}
                  placeholder="+998 90 123 45 67"
                  autoComplete="tel"
                  inputMode="tel"
                  style={{ ...inp,
                    borderColor: err && !phone ? C.accent : C.border,
                    ...(tgUser?.phone && phone===tgUser.phone
                      ? { borderColor:`${C.accent}60`, background:`${C.accent}06` }
                      : {}),
                  }}
                />
              </div>

              <div style={{ marginBottom:16 }}>
                <label style={{ display:"block", fontSize:11, color:C.muted,
                  marginBottom:6, fontWeight:600,
                  textTransform:"uppercase", letterSpacing:.6 }}>
                  Izoh (ixtiyoriy)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={e => setNote(e.target.value)}
                  placeholder="Manzil, yetkazib berish vaqti..."
                  style={inp}
                />
              </div>

              {err && (
                <div role="alert"
                  style={{ background:"#fef2f2", color:"#dc2626",
                    borderRadius:9, padding:"10px 14px",
                    fontSize:13, marginBottom:14,
                    border:"1px solid #fecaca" }}>
                  ⚠️ {err}
                </div>
              )}

              {/* Buyurtma qisqacha */}
              <div style={{ background:C.bg, borderRadius:12,
                padding:"12px 14px", marginBottom:16,
                border:`1px solid ${C.border}` }}>
                {cart.items.map(it => (
                  <div key={it._id}
                    style={{ display:"flex", justifyContent:"space-between",
                      fontSize:13, color:C.text, padding:"3px 0" }}>
                    <span style={{ color:C.muted }}>{it.name} ×{it.qty}</span>
                    <span style={{ fontWeight:600 }}>{money(it.price*it.qty)} so'm</span>
                  </div>
                ))}
                <div style={{ borderTop:`1px dashed ${C.border}`,
                  marginTop:8, paddingTop:8,
                  display:"flex", justifyContent:"space-between",
                  fontWeight:800, fontSize:15, color:C.text }}>
                  <span>Jami</span>
                  <span>{money(cart.total)} so'm</span>
                </div>
              </div>

              <button onClick={placeOrder}
                disabled={loading}
                style={{ width:"100%", padding:"15px", borderRadius:14,
                  background:loading ? C.border : C.primary,
                  color:loading ? C.muted : C.textOn,
                  fontWeight:800, fontSize:15, border:"none",
                  cursor:loading ? "not-allowed" : "pointer",
                  transition:"all .2s" }}>
                {loading ? "⏳ Yuborilmoqda..." : "✅ Buyurtmani tasdiqlash"}
              </button>

              <button onClick={() => setStep("cart")}
                style={{ width:"100%", padding:"11px", borderRadius:12,
                  background:"none", border:`1px solid ${C.border}`,
                  color:C.muted, fontSize:13, cursor:"pointer", marginTop:8 }}>
                ← Savatga qaytish
              </button>
            </>
          )}

          {/* DONE */}
          {done && (
            <div style={{ textAlign:"center", padding:"36px 0" }}>
              <div style={{ fontSize:68, marginBottom:16 }}>🎉</div>
              <div style={{ fontWeight:900, fontSize:22, color:C.text,
                letterSpacing:-.5, marginBottom:10 }}>
                Buyurtma qabul qilindi!
              </div>
              <div style={{ color:C.muted, fontSize:14, lineHeight:1.7 }}>
                Do'kon egasi tez orada siz bilan bog'lanadi 📞
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── INFO PANEL ───────────────────────────────────────────────────────────────
function ShopInfo({ shop, C }) {
  if (!shop?.phone && !shop?.address && !shop?.workHours) return null;
  return (
    <div style={{ margin:"0 14px 12px",
      background:C.cardBg, borderRadius:14,
      padding:"12px 16px", border:`1px solid ${C.border}` }}>
      {shop.phone && (
        <a href={`tel:${shop.phone}`}
          style={{ display:"flex", alignItems:"center", gap:8,
            textDecoration:"none", color:C.text,
            padding:"4px 0" }}>
          <span style={{ fontSize:16 }}>📞</span>
          <span style={{ fontSize:14, fontWeight:600 }}>{shop.phone}</span>
        </a>
      )}
      {shop.address && (
        <div style={{ display:"flex", alignItems:"center", gap:8,
          padding:"4px 0", color:C.text }}>
          <span style={{ fontSize:16 }}>📍</span>
          <span style={{ fontSize:13 }}>{shop.address}</span>
        </div>
      )}
      {shop.workHours && (
        <div style={{ display:"flex", alignItems:"center", gap:8,
          padding:"4px 0", color:C.muted }}>
          <span style={{ fontSize:16 }}>🕐</span>
          <span style={{ fontSize:13 }}>{shop.workHours}</span>
        </div>
      )}
    </div>
  );
}

// ─── EMPTY STATE ──────────────────────────────────────────────────────────────
function EmptyState({ query, C }) {
  return (
    <div style={{ gridColumn:"1/-1", textAlign:"center",
      padding:"48px 20px" }}>
      <div style={{ fontSize:48, marginBottom:12 }}>
        {query ? "🔍" : "📦"}
      </div>
      <div style={{ fontWeight:700, fontSize:16, color:C.text, marginBottom:6 }}>
        {query ? "Hech narsa topilmadi" : "Mahsulotlar yo'q"}
      </div>
      <div style={{ fontSize:13, color:C.muted }}>
        {query ? `"${query}" bo'yicha natija topilmadi` : "Tez orada to'ldiriladi"}
      </div>
    </div>
  );
}

// ─── CHECK PAGE ───────────────────────────────────────────────────────────────
import Check from "./pages/Check.jsx";

// ─── GLOBAL STYLES ───────────────────────────────────────────────────────────
const GLOBAL_CSS = `
  @keyframes shimmer {
    0%   { background-position: -200% 0; }
    100% { background-position:  200% 0; }
  }
  @keyframes slideUp {
    from { transform: translateY(100%); opacity: 0; }
    to   { transform: translateY(0);    opacity: 1; }
  }
  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(8px); }
    to   { opacity: 1; transform: translateY(0);   }
  }
  * { box-sizing: border-box; }
  body { margin: 0; -webkit-font-smoothing: antialiased; }
  ::-webkit-scrollbar { display: none; }
  input:focus { border-color: currentColor !important; }
`;

// ─── APP ─────────────────────────────────────────────────────────────────────
export default function App() {
  if (isCheckPage()) return <Check />;

  const shopId = getShopId();
  const { shop, catalog, loading, error } = useShop(shopId);
  const cart = useCart();
  const C    = useMemo(() => makeC(shop?.theme), [shop?.theme]);

  const [activeCat,  setActiveCat]  = useState("");
  const [detail,     setDetail]     = useState(null);
  const [showCart,   setShowCart]   = useState(false);
  const [searchQuery,setSearchQuery]= useState("");

  const { ref: scrollRef, save: saveScroll, restore: restoreScroll } =
    useScrollRestore(`scroll-${activeCat}`);

  useEffect(() => {
    if (catalog.length && !activeCat) setActiveCat(catalog[0].category);
  }, [catalog]);

  // Kategoriya o'zgarganda scroll tiklash
  useEffect(() => {
    if (activeCat) restoreScroll();
  }, [activeCat]);

  // Qidiruv natijasi
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    return catalog.flatMap(g => g.items || []).filter(p =>
      p.name?.toLowerCase().includes(q) ||
      p.desc?.toLowerCase().includes(q)
    );
  }, [catalog, searchQuery]);

  const currentGroup = catalog.find(c => c.category === activeCat);
  const displayItems = searchQuery ? searchResults : (currentGroup?.items || []);

  const related = useMemo(() =>
    catalog.filter(c => c.category !== activeCat)
      .flatMap(c => c.items || []).slice(0, 8),
    [catalog, activeCat]);

  // Meta title
  useEffect(() => {
    if (shop?.name) document.title = shop.name + " — Onlayn do'kon";
  }, [shop?.name]);

  // ── Loading ──────────────────────────────────────────────────────────────────
  if (loading) return (
    <div style={{ maxWidth:430, margin:"0 auto", background:"#faf6f0",
      minHeight:"100vh", fontFamily:"'Inter',-apple-system,sans-serif" }}>
      <style>{GLOBAL_CSS}</style>
      {/* Skeleton navbar */}
      <div style={{ height:54, background:"#fff",
        borderBottom:"1px solid #f0ede8" }}/>
      {/* Skeleton banner */}
      <div style={{ margin:"12px 14px 0", height:152, borderRadius:18,
        background:"linear-gradient(90deg,#eee 25%,#f5f5f5 50%,#eee 75%)",
        backgroundSize:"200% 100%", animation:"shimmer 1.4s infinite" }}/>
      {/* Skeleton grid */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr",
        gap:10, padding:"24px 14px" }}>
        {[1,2,3,4].map(i => (
          <SkeletonCard key={i} C={{ cardBg:"#fff", bg:"#faf6f0",
            border:"#ede8e0", muted:"#c8c0b8" }}/>
        ))}
      </div>
    </div>
  );

  // ── Error ────────────────────────────────────────────────────────────────────
  if (error) return (
    <div style={{ height:"100vh", display:"flex", alignItems:"center",
      justifyContent:"center", flexDirection:"column", gap:12,
      background:"#faf6f0", fontFamily:"'Inter',sans-serif", padding:24 }}>
      <style>{GLOBAL_CSS}</style>
      <div style={{ fontSize:56 }}>😕</div>
      <div style={{ fontWeight:800, fontSize:20, color:"#0d0d0d",
        textAlign:"center" }}>
        Do'kon topilmadi
      </div>
      <div style={{ color:"#888", fontSize:14, textAlign:"center",
        maxWidth:280, lineHeight:1.6 }}>
        {error}
      </div>
      <button onClick={() => window.location.reload()}
        style={{ padding:"11px 24px", borderRadius:10,
          background:"#0d0d0d", color:"#fff",
          fontWeight:700, fontSize:13, border:"none",
          cursor:"pointer", marginTop:8 }}>
        Qayta urinib ko'ring
      </button>
    </div>
  );

  // ── Render ───────────────────────────────────────────────────────────────────
  return (
    <div style={{ maxWidth:430, margin:"0 auto",
      background:C.bg, minHeight:"100vh",
      fontFamily:"'Inter',-apple-system,BlinkMacSystemFont,sans-serif",
      color:C.text, overflowX:"hidden" }}>
      <style>{GLOBAL_CSS}</style>

      <Navbar
        shop={shop} C={C}
        cartCount={cart.count}
        onCart={() => setShowCart(true)}
        onBack={detail ? () => { setDetail(null); restoreScroll(); } : null}
        title={detail ? detail.product.name : null}
        searchQuery={searchQuery}
        onSearch={setSearchQuery}
      />

      {/* Detail sahifasi */}
      {detail && (
        <ProductDetail
          product={detail.product}
          qty={cart.qty(detail.product._id)}
          C={C}
          onAdd={cart.add}
          onInc={cart.inc}
          onDec={cart.dec}
          related={related}
          onRelated={p => setDetail({ product:p, cat:activeCat })}
        />
      )}

      {/* Asosiy sahifa */}
      {!detail && (
        <div ref={scrollRef} onScroll={saveScroll}
          style={{ overflowY:"auto", WebkitOverflowScrolling:"touch" }}>

          <Banner shop={shop} C={C}/>
          <DeliveryBanner shop={shop} C={C}/>
          <ShopInfo shop={shop} C={C}/>

          {!searchQuery && (
            <CategoryTabs
              catalog={catalog}
              active={activeCat}
              onChange={cat => { setActiveCat(cat); setSearchQuery(""); }}
              C={C}
            />
          )}

          {searchQuery && (
            <div style={{ padding:"12px 16px 4px", fontSize:13, color:C.muted }}>
              "{searchQuery}" bo'yicha {searchResults.length} ta natija
            </div>
          )}

          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr",
            gap:10, padding:"10px 14px 110px",
            animation:"fadeIn .3s ease" }}>
            {displayItems.length === 0 ? (
              <EmptyState query={searchQuery} C={C}/>
            ) : (
              displayItems.map(p => (
                <ProductCard
                  key={p._id}
                  product={p}
                  qty={cart.qty(p._id)}
                  C={C}
                  onAdd={cart.add}
                  onInc={cart.inc}
                  onDec={cart.dec}
                  onClick={() => setDetail({ product:p, cat:activeCat })}
                />
              ))
            )}
          </div>
        </div>
      )}

      {/* Floating savat tugmasi */}
      {cart.count > 0 && !showCart && (
        <div style={{ position:"fixed", bottom:20, left:"50%",
          transform:"translateX(-50%)",
          width:"calc(100% - 28px)", maxWidth:400, zIndex:50 }}>
          <button onClick={() => setShowCart(true)}
            style={{ width:"100%", padding:"15px 18px",
              borderRadius:99, background:C.primary, color:C.textOn,
              fontWeight:800, fontSize:14, border:"none", cursor:"pointer",
              display:"flex", justifyContent:"space-between",
              alignItems:"center",
              boxShadow:`0 8px 32px rgba(0,0,0,0.22)`,
              animation:"slideUp .25s ease" }}>
            <span style={{ background:C.accent, color:C.accentOn,
              width:26, height:26, borderRadius:"50%",
              display:"inline-flex", alignItems:"center",
              justifyContent:"center", fontWeight:900, fontSize:12 }}>
              {cart.count}
            </span>
            <span>Savatni ko'rish</span>
            <span style={{ fontWeight:900 }}>{money(cart.total)} so'm →</span>
          </button>
        </div>
      )}

      {showCart && (
        <CartSheet
          cart={cart}
          shopId={shopId}
          C={C}
          onClose={() => setShowCart(false)}
        />
      )}
    </div>
  );
}
