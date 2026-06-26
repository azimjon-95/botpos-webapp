// BOT·POS Web App — tema ranglari bilan to'liq moslashuvchan
import { useState, useEffect, useRef, useCallback } from "react";
import "./global.css";

const API = process.env.REACT_APP_API_BASE || "https://botpos-saas.onrender.com";

function getShopId() {
  return new URLSearchParams(window.location.search).get("shop") || "";
}
function money(n) {
  return Number(n || 0).toLocaleString("uz-UZ");
}

// ─── HOOKS ───────────────────────────────────────────────────────────────────
function useShop(shopId) {
  const [shop,    setShop]    = useState(null);
  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState("");

  useEffect(() => {
    if (!shopId) { setError("Shop ID yo'q"); setLoading(false); return; }
    Promise.all([
      fetch(`${API}/api/webapp/${shopId}`).then(r => r.json()),
      fetch(`${API}/api/webapp/${shopId}/catalog`).then(r => r.json()),
    ]).then(([s, c]) => {
      if (!s.ok) { setError(s.error || "Topilmadi"); return; }
      setShop(s.data);
      setCatalog(c.ok ? c.data : []);
    }).catch(() => setError("Aloqa yo'q"))
      .finally(() => setLoading(false));
  }, [shopId]);

  return { shop, catalog, loading, error };
}

function useCart() {
  const [items, setItems] = useState([]);
  const add = useCallback(p => setItems(prev => {
    const ex = prev.find(it => it._id === p._id);
    return ex ? prev.map(it => it._id===p._id ? {...it,qty:it.qty+1} : it)
              : [...prev, {...p, qty:1}];
  }), []);
  const inc = useCallback(id => setItems(prev => prev.map(it => it._id===id ? {...it,qty:it.qty+1} : it)), []);
  const dec = useCallback(id => setItems(prev => prev.map(it => it._id===id ? {...it,qty:it.qty-1} : it).filter(it => it.qty > 0)), []);
  const clear = useCallback(() => setItems([]), []);
  const qty   = id => items.find(it => it._id===id)?.qty || 0;
  const total = items.reduce((a,it) => a + it.price*it.qty, 0);
  const count = items.reduce((a,it) => a + it.qty, 0);
  return { items, add, inc, dec, clear, qty, total, count };
}

// ─── TEMA HELPER ─────────────────────────────────────────────────────────────
function makeC(theme) {
  return {
    primary: theme?.primary || "#0d0d0d",
    accent:  theme?.accent  || "#f5c842",
    bg:      theme?.bg      || "#faf6f0",
    cardBg:  theme?.cardBg  || "#ffffff",
    navBg:   theme?.navBg   || "#ffffff",
    text:    theme?.text    || "#0d0d0d",
    // Derived
    textOn:  isLight(theme?.primary || "#0d0d0d") ? "#0d0d0d" : "#ffffff",
    accentOn: isLight(theme?.accent || "#f5c842") ? "#0d0d0d" : "#ffffff",
    muted:   hexBlend(theme?.text || "#0d0d0d", theme?.bg || "#faf6f0", 0.45),
    border:  hexBlend(theme?.text || "#0d0d0d", theme?.bg || "#faf6f0", 0.12),
  };
}
function isLight(hex) {
  const r = parseInt(hex.slice(1,3),16);
  const g = parseInt(hex.slice(3,5),16);
  const b = parseInt(hex.slice(5,7),16);
  return (r*299 + g*587 + b*114) / 1000 > 128;
}
function hexBlend(fg, bg, alpha) {
  const parse = h => [parseInt(h.slice(1,3),16), parseInt(h.slice(3,5),16), parseInt(h.slice(5,7),16)];
  const [fr,fg2,fb] = parse(fg), [br,bg2,bb] = parse(bg);
  const r = Math.round(fr*alpha + br*(1-alpha));
  const g = Math.round(fg2*alpha + bg2*(1-alpha));
  const b = Math.round(fb*alpha + bb*(1-alpha));
  return `rgb(${r},${g},${b})`;
}

// ─── NAVBAR ──────────────────────────────────────────────────────────────────
function Navbar({ shop, C, cartCount, onCart, onBack, title }) {
  if (title) return (
    <nav style={{ position:"sticky", top:0, zIndex:100,
      background:C.navBg, borderBottom:`1px solid ${C.border}`,
      display:"flex", alignItems:"center", gap:12,
      padding:"0 16px", height:52 }}>
      <button onClick={onBack} style={{ background:"none", border:"none",
        fontSize:20, cursor:"pointer", color:C.text, padding:"4px 8px 4px 0",
        fontWeight:300 }}>←</button>
      <span style={{ fontWeight:700, fontSize:15, color:C.text }}>{title}</span>
    </nav>
  );
  return (
    <nav style={{ position:"sticky", top:0, zIndex:100,
      background:C.navBg, borderBottom:`1px solid ${C.border}`,
      display:"flex", alignItems:"center",
      justifyContent:"space-between",
      padding:"0 16px", height:56,
      boxShadow:`0 1px 8px ${C.border}` }}>
      {/* Logo */}
      <div style={{ display:"flex", alignItems:"center", gap:10 }}>
        <div style={{ width:38, height:38, borderRadius:12,
          background:C.primary, display:"flex",
          alignItems:"center", justifyContent:"center", flexShrink:0 }}>
          <span style={{ color:C.textOn, fontWeight:900, fontSize:17 }}>
            {shop?.name?.[0]?.toUpperCase() || "S"}
          </span>
        </div>
        <div>
          <div style={{ fontWeight:800, fontSize:15, color:C.text,
            letterSpacing:-.3, lineHeight:1.1 }}>
            {shop?.name}
          </div>
          <div style={{ fontSize:10, color:C.muted, letterSpacing:.2 }}>
            onlayn do'kon
          </div>
        </div>
      </div>
      {/* Tugmalar */}
      <div style={{ display:"flex", gap:8 }}>
        {shop?.phone && (
          <a href={`tel:${shop.phone}`} style={{
            width:38, height:38, borderRadius:10,
            background:C.bg, border:`1px solid ${C.border}`,
            display:"flex", alignItems:"center",
            justifyContent:"center", textDecoration:"none", fontSize:17 }}>
            📞
          </a>
        )}
        <button onClick={onCart} style={{
          position:"relative", width:38, height:38, borderRadius:10,
          background:C.primary, border:"none", cursor:"pointer",
          display:"flex", alignItems:"center", justifyContent:"center",
          fontSize:17 }}>
          🛒
          {cartCount > 0 && (
            <span style={{ position:"absolute", top:-5, right:-5,
              width:19, height:19, borderRadius:"50%",
              background:C.accent, color:C.accentOn,
              fontSize:10, fontWeight:800,
              display:"flex", alignItems:"center", justifyContent:"center" }}>
              {cartCount}
            </span>
          )}
        </button>
      </div>
    </nav>
  );
}

// ─── BANNER ──────────────────────────────────────────────────────────────────
function Banner({ shop, C }) {
  const [imgErr, setImgErr] = useState(false);
  const hasImg = shop?.bannerUrl && !imgErr;

  if (hasImg) return (
    <div style={{ margin:"14px 16px 0", borderRadius:18,
      overflow:"hidden", height:168 }}>
      <img src={shop.bannerUrl} alt="banner"
        style={{ width:"100%", height:"100%", objectFit:"cover" }}
        onError={() => setImgErr(true)}/>
    </div>
  );

  return (
    <div style={{ margin:"14px 16px 0", borderRadius:18, overflow:"hidden",
      background:C.primary, position:"relative", height:168 }}>
      {/* Dekor doiralar */}
      <div style={{ position:"absolute", top:-50, right:-50,
        width:220, height:220, borderRadius:"50%",
        background:C.accent, opacity:.15 }}/>
      <div style={{ position:"absolute", bottom:-40, left:-40,
        width:160, height:160, borderRadius:"50%",
        background:C.accent, opacity:.08 }}/>
      <div style={{ position:"relative", zIndex:2, padding:"26px 22px" }}>
        <div style={{ fontSize:10, color:C.accent, fontWeight:700,
          letterSpacing:2, textTransform:"uppercase", marginBottom:8 }}>
          Xush kelibsiz
        </div>
        <div style={{ fontSize:24, fontWeight:900, color:C.textOn,
          lineHeight:1.15, letterSpacing:-.4, marginBottom:14 }}>
          {shop?.name}
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:7 }}>
          <div style={{ width:7, height:7, borderRadius:"50%",
            background:C.accent }}/>
          <span style={{ fontSize:12, color:`${C.textOn}99` }}>
            Onlayn buyurtma
          </span>
        </div>
      </div>
      <div style={{ position:"absolute", right:18, top:"50%",
        transform:"translateY(-50%)", fontSize:68, opacity:.3 }}>
        🛍
      </div>
    </div>
  );
}

// ─── KATEGORIYA TABLAR ────────────────────────────────────────────────────────
function CategoryTabs({ catalog, active, onChange, C }) {
  const ref = useRef(null);
  useEffect(() => {
    const idx = catalog.findIndex(c => c.category === active);
    const el  = ref.current?.children[idx];
    el?.scrollIntoView({ behavior:"smooth", block:"nearest", inline:"center" });
  }, [active, catalog]);

  return (
    <div ref={ref} style={{ display:"flex", gap:8, overflowX:"auto",
      padding:"16px 16px 4px",
      scrollbarWidth:"none", WebkitOverflowScrolling:"touch" }}>
      {catalog.map(cat => (
        <button key={cat.category} onClick={() => onChange(cat.category)}
          style={{
            flexShrink:0, padding:"9px 18px",
            borderRadius:99, fontSize:13, cursor:"pointer",
            whiteSpace:"nowrap", transition:"all .18s",
            fontWeight: active===cat.category ? 700 : 500,
            background: active===cat.category ? C.primary : C.cardBg,
            color:      active===cat.category ? C.textOn  : C.muted,
            border:     active===cat.category
              ? "none"
              : `1px solid ${C.border}`,
          }}>
          {cat.emoji} {cat.category}
        </button>
      ))}
    </div>
  );
}

// ─── BADGE ───────────────────────────────────────────────────────────────────
function Badge({ text, accentColor, accentOn }) {
  if (!text) return null;
  const map = {
    "Bestseller": [accentColor, accentOn],
    "Yangi":      ["#22c55e", "#fff"],
    "Top":        ["#ef4444", "#fff"],
    "VIP":        ["#7c3aed", "#fff"],
  };
  const [bg, fg] = map[text] || [accentColor, accentOn];
  return (
    <span style={{ fontSize:10, fontWeight:700, letterSpacing:.4,
      background:bg, color:fg, borderRadius:99, padding:"2px 8px",
      position:"absolute", top:10, left:10, zIndex:2 }}>
      {text}
    </span>
  );
}

// ─── MAHSULOT KARTA ───────────────────────────────────────────────────────────
function ProductCard({ product, qty, C, onAdd, onInc, onDec, onClick }) {
  return (
    <div onClick={onClick} style={{
      background:C.cardBg, borderRadius:16,
      border:`1px solid ${C.border}`,
      overflow:"hidden", cursor:"pointer",
      position:"relative",
    }}>
      <Badge text={product.badge} accentColor={C.accent} accentOn={C.accentOn}/>

      {/* Rasm */}
      <div style={{ height:120, background:C.bg,
        display:"flex", alignItems:"center",
        justifyContent:"center", fontSize:54 }}>
        {product.imageUrl
          ? <img src={product.imageUrl} alt={product.name}
              style={{ width:"100%", height:"100%", objectFit:"cover" }}/>
          : <span>{product.emoji || "🛍"}</span>
        }
      </div>

      {/* Info */}
      <div style={{ padding:"10px 12px 12px" }}>
        <div style={{ fontWeight:700, fontSize:13, color:C.text,
          marginBottom:2, lineHeight:1.25 }}>
          {product.name}
        </div>
        <div style={{ fontSize:11, color:C.muted, marginBottom:8,
          lineHeight:1.4, minHeight:30 }}>
          {product.desc || ""}
        </div>
        <div style={{ fontWeight:800, fontSize:15, color:C.text,
          marginBottom:10, letterSpacing:-.3 }}>
          {money(product.price)}
          <span style={{ fontWeight:400, fontSize:11, color:C.muted }}> so'm</span>
        </div>

        {qty === 0 ? (
          <button onClick={e => { e.stopPropagation(); onAdd(product); }}
            style={{ width:"100%", padding:"9px",
              borderRadius:10, background:C.primary, color:C.textOn,
              fontWeight:700, fontSize:12, border:"none",
              cursor:"pointer", letterSpacing:.3 }}>
            + Qo'shish
          </button>
        ) : (
          <div style={{ display:"flex", alignItems:"center",
            background:C.bg, borderRadius:10, overflow:"hidden" }}>
            <button onClick={e => { e.stopPropagation(); onDec(product._id); }}
              style={{ width:36, height:34, background:"none", border:"none",
                cursor:"pointer", fontSize:20, color:C.text,
                display:"flex", alignItems:"center", justifyContent:"center" }}>
              −
            </button>
            <span style={{ flex:1, textAlign:"center",
              fontWeight:800, fontSize:14, color:C.text }}>
              {qty}
            </span>
            <button onClick={e => { e.stopPropagation(); onInc(product._id); }}
              style={{ width:36, height:34, background:C.accent, border:"none",
                cursor:"pointer", fontSize:20, color:C.accentOn,
                display:"flex", alignItems:"center", justifyContent:"center",
                fontWeight:700 }}>
              +
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── MAHSULOT DETAIL ─────────────────────────────────────────────────────────
function ProductDetail({ product, qty, C, onAdd, onInc, onDec, related, onRelated }) {
  return (
    <div style={{ background:C.bg, minHeight:"100vh", paddingBottom:80 }}>
      <div style={{ height:260, background:C.cardBg,
        display:"flex", alignItems:"center", justifyContent:"center",
        fontSize:100, position:"relative" }}>
        {product.imageUrl
          ? <img src={product.imageUrl} alt={product.name}
              style={{ width:"100%", height:"100%", objectFit:"cover" }}/>
          : <span style={{ opacity:.85 }}>{product.emoji || "🛍"}</span>
        }
        {product.badge && (
          <div style={{ position:"absolute", top:16, left:16 }}>
            <Badge text={product.badge} accentColor={C.accent} accentOn={C.accentOn}/>
          </div>
        )}
      </div>

      <div style={{ padding:"20px 16px" }}>
        <div style={{ fontWeight:900, fontSize:22, color:C.text,
          letterSpacing:-.5, marginBottom:6 }}>
          {product.name}
        </div>
        <div style={{ fontSize:14, color:C.muted, lineHeight:1.6, marginBottom:20 }}>
          {product.desc || "Sifatli mahsulot."}
        </div>

        <div style={{ background:C.cardBg, borderRadius:16,
          padding:"16px", marginBottom:20,
          border:`1px solid ${C.border}` }}>
          <div style={{ display:"flex", justifyContent:"space-between",
            alignItems:"center", marginBottom:14 }}>
            <span style={{ color:C.muted, fontSize:13 }}>Narx</span>
            <span style={{ fontWeight:900, fontSize:22, color:C.text,
              letterSpacing:-.5 }}>
              {money(product.price)}
              <span style={{ fontWeight:400, fontSize:13, color:C.muted }}> so'm</span>
            </span>
          </div>
          {qty === 0 ? (
            <button onClick={() => onAdd(product)} style={{
              width:"100%", padding:"14px", borderRadius:12,
              background:C.primary, color:C.textOn,
              fontWeight:700, fontSize:14, border:"none", cursor:"pointer" }}>
              🛒 Savatga qo'shish
            </button>
          ) : (
            <div>
              <div style={{ display:"flex", alignItems:"center",
                background:C.bg, borderRadius:12,
                overflow:"hidden", marginBottom:10 }}>
                <button onClick={() => onDec(product._id)}
                  style={{ width:48, height:46, background:"none",
                    border:"none", cursor:"pointer",
                    fontSize:24, color:C.text, fontWeight:300 }}>−</button>
                <span style={{ flex:1, textAlign:"center",
                  fontWeight:900, fontSize:18, color:C.text }}>{qty}</span>
                <button onClick={() => onInc(product._id)}
                  style={{ width:48, height:46, background:C.accent,
                    border:"none", cursor:"pointer",
                    fontSize:22, color:C.accentOn, fontWeight:700 }}>+</button>
              </div>
              <div style={{ textAlign:"center", color:C.muted, fontSize:13 }}>
                Jami: <b style={{ color:C.text }}>{money(product.price*qty)} so'm</b>
              </div>
            </div>
          )}
        </div>

        {related.length > 0 && (
          <>
            <div style={{ fontSize:15, fontWeight:800, color:C.text,
              letterSpacing:-.3, marginBottom:12 }}>
              O'xshash mahsulotlar
            </div>
            <div style={{ display:"flex", gap:10, overflowX:"auto",
              scrollbarWidth:"none" }}>
              {related.map(r => (
                <div key={r._id} onClick={() => onRelated(r)}
                  style={{ flexShrink:0, width:118,
                    background:C.cardBg, borderRadius:12,
                    border:`1px solid ${C.border}`, cursor:"pointer" }}>
                  <div style={{ height:76, background:C.bg,
                    display:"flex", alignItems:"center",
                    justifyContent:"center", fontSize:34 }}>
                    {r.emoji || "🛍"}
                  </div>
                  <div style={{ padding:"8px 10px" }}>
                    <div style={{ fontWeight:700, fontSize:12,
                      color:C.text, lineHeight:1.2 }}>{r.name}</div>
                    <div style={{ fontWeight:800, fontSize:12,
                      color:C.accent, marginTop:2 }}>
                      {money(r.price)} so'm
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ─── CART SHEET ───────────────────────────────────────────────────────────────
function CartSheet({ cart, shopId, C, onClose }) {
  const [step,    setStep]    = useState("cart");
  const [name,    setName]    = useState("");
  const [phone,   setPhone]   = useState("");
  const [note,    setNote]    = useState("");
  const [loading, setLoading] = useState(false);
  const [done,    setDone]    = useState(false);
  const [err,     setErr]     = useState("");

  async function placeOrder() {
    if (!name.trim() || !phone.trim()) {
      setErr("Ism va telefon kiritilishi shart!"); return;
    }
    setLoading(true); setErr("");
    try {
      const r = await fetch(`${API}/api/webapp/${shopId}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientName:  name.trim(),
          clientPhone: phone.trim(),
          clientNote:  note.trim(),
          items: cart.items.map(it => ({
            productId: it._id, name: it.name, price: it.price, qty: it.qty,
          })),
        }),
      });
      const d = await r.json();
      if (!d.ok) throw new Error(d.error);
      cart.clear();
      setDone(true);
      setTimeout(() => { onClose(); }, 3000);
    } catch(e) {
      setErr(e.message);
    } finally { setLoading(false); }
  }

  const inputStyle = {
    width:"100%", padding:"13px 14px", borderRadius:12, fontSize:14,
    border:`1.5px solid ${C.border}`, background:C.bg, color:C.text,
    boxSizing:"border-box", outline:"none", fontFamily:"inherit",
  };

  return (
    <div style={{ position:"fixed", inset:0, zIndex:300,
      background:"rgba(0,0,0,0.6)",
      display:"flex", alignItems:"flex-end" }}
      onClick={onClose}>
      <div style={{ width:"100%", background:C.cardBg,
        borderRadius:"22px 22px 0 0", maxHeight:"92vh",
        overflow:"hidden", display:"flex", flexDirection:"column" }}
        onClick={e => e.stopPropagation()}>

        <div style={{ padding:"10px 0 0",
          display:"flex", justifyContent:"center" }}>
          <div style={{ width:40, height:4, borderRadius:99,
            background:C.border }}/>
        </div>

        <div style={{ display:"flex", justifyContent:"space-between",
          alignItems:"center", padding:"10px 20px 12px",
          borderBottom:`1px solid ${C.border}` }}>
          <span style={{ fontWeight:800, fontSize:17, color:C.text }}>
            {step==="cart" ? `🛒 Savat — ${cart.count} ta`
             :step==="form" ? "📋 Ma'lumotlar" : ""}
          </span>
          <button onClick={onClose} style={{
            width:30, height:30, borderRadius:8,
            background:C.bg, border:`1px solid ${C.border}`,
            cursor:"pointer", fontSize:13, color:C.muted }}>✕</button>
        </div>

        <div style={{ overflowY:"auto", flex:1, padding:"16px 20px 40px" }}>

          {/* SAVAT */}
          {step==="cart" && (
            <>
              {cart.items.map(it => (
                <div key={it._id} style={{ display:"flex",
                  alignItems:"center", gap:10, padding:"11px 0",
                  borderBottom:`1px solid ${C.border}` }}>
                  <div style={{ width:46, height:46, borderRadius:10,
                    background:C.bg, display:"flex",
                    alignItems:"center", justifyContent:"center",
                    fontSize:24, flexShrink:0 }}>
                    {it.emoji || "🛍"}
                  </div>
                  <div style={{ flex:1 }}>
                    <div style={{ fontWeight:700, fontSize:13,
                      color:C.text }}>{it.name}</div>
                    <div style={{ fontSize:12, color:C.muted }}>
                      {money(it.price)} × {it.qty}
                    </div>
                  </div>
                  <div style={{ display:"flex", alignItems:"center", gap:5 }}>
                    <button onClick={() => cart.dec(it._id)} style={{
                      width:28, height:28, borderRadius:7,
                      background:C.bg, border:`1px solid ${C.border}`,
                      cursor:"pointer", fontSize:15, color:C.text }}>−</button>
                    <span style={{ fontWeight:800, minWidth:18,
                      textAlign:"center", color:C.text }}>{it.qty}</span>
                    <button onClick={() => cart.inc(it._id)} style={{
                      width:28, height:28, borderRadius:7,
                      background:C.accent, border:"none",
                      cursor:"pointer", fontSize:15,
                      color:C.accentOn, fontWeight:700 }}>+</button>
                  </div>
                  <div style={{ fontWeight:800, fontSize:13,
                    color:C.text, minWidth:72, textAlign:"right" }}>
                    {money(it.price*it.qty)}
                  </div>
                </div>
              ))}

              <div style={{ display:"flex", justifyContent:"space-between",
                padding:"14px 0 20px" }}>
                <span style={{ fontWeight:600, color:C.muted }}>Jami</span>
                <span style={{ fontWeight:900, fontSize:20, color:C.text,
                  letterSpacing:-.5 }}>
                  {money(cart.total)} so'm
                </span>
              </div>

              <button onClick={() => setStep("form")} style={{
                width:"100%", padding:"15px", borderRadius:14,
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
              {[
                ["Ism Familya *", name,  setName,  "Masalan: Kamola Yusupova", "text"],
                ["Telefon *",     phone, setPhone, "+998 90 000 00 00",        "tel"],
                ["Izoh",         note,  setNote,  "Manzil, vaqt...",          "text"],
              ].map(([label, val, setter, ph, type]) => (
                <div key={label} style={{ marginBottom:14 }}>
                  <label style={{ display:"block", fontSize:11,
                    color:C.muted, marginBottom:6, fontWeight:600,
                    textTransform:"uppercase", letterSpacing:.6 }}>
                    {label}
                  </label>
                  <input type={type} value={val}
                    onChange={e => setter(e.target.value)}
                    placeholder={ph} style={inputStyle}/>
                </div>
              ))}

              {err && (
                <div style={{ background:"#fef2f2", color:"#dc2626",
                  borderRadius:8, padding:"10px 14px",
                  fontSize:13, marginBottom:12 }}>{err}</div>
              )}

              {/* Buyurtma qisqacha */}
              <div style={{ background:C.bg, borderRadius:12,
                padding:"12px 14px", marginBottom:16,
                border:`1px solid ${C.border}` }}>
                {cart.items.map(it => (
                  <div key={it._id} style={{ display:"flex",
                    justifyContent:"space-between", fontSize:13,
                    color:C.text, padding:"3px 0" }}>
                    <span style={{ color:C.muted }}>{it.name} ×{it.qty}</span>
                    <span style={{ fontWeight:600 }}>{money(it.price*it.qty)} so'm</span>
                  </div>
                ))}
                <div style={{ borderTop:`1px dashed ${C.border}`, marginTop:8,
                  paddingTop:8, display:"flex", justifyContent:"space-between",
                  fontWeight:800, fontSize:15, color:C.text }}>
                  <span>Jami</span>
                  <span>{money(cart.total)} so'm</span>
                </div>
              </div>

              <button onClick={placeOrder}
                disabled={loading || !name.trim() || !phone.trim()}
                style={{ width:"100%", padding:"15px", borderRadius:14,
                  background: (!name.trim()||!phone.trim()||loading) ? C.border : C.primary,
                  color: (!name.trim()||!phone.trim()||loading) ? C.muted : C.textOn,
                  fontWeight:800, fontSize:15, border:"none",
                  cursor: (!name.trim()||!phone.trim()||loading) ? "not-allowed" : "pointer",
                  transition:"all .2s" }}>
                {loading ? "⏳ Yuborilmoqda..." : "✅ Buyurtmani tasdiqlash"}
              </button>
            </>
          )}

          {/* DONE */}
          {done && (
            <div style={{ textAlign:"center", padding:"30px 0" }}>
              <div style={{ fontSize:64, marginBottom:16 }}>🎉</div>
              <div style={{ fontWeight:900, fontSize:22, color:C.text,
                letterSpacing:-.5, marginBottom:8 }}>
                Buyurtma qabul qilindi!
              </div>
              <div style={{ color:C.muted, fontSize:14, lineHeight:1.6 }}>
                Do'kon egasi tez orada siz bilan bog'lanadi 📞
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── MAIN ────────────────────────────────────────────────────────────────────
import Check from './pages/Check';
import { useEffect } from 'react';

// /check?id=...&shop=... sahifasini aniqlash
function isCheckPage() {
  return window.location.pathname === '/check' ||
         new URLSearchParams(window.location.search).get('id') !== null;
}

export default function App() {
  if (isCheckPage()) return <Check/>;

  const shopId = getShopId();
  const { shop, catalog, loading, error } = useShop(shopId);
  const cart     = useCart();
  const C        = makeC(shop?.theme);
  const [activeCat, setActiveCat] = useState("");
  const [detail,    setDetail]    = useState(null);
  const [showCart,  setShowCart]  = useState(false);

  useEffect(() => {
    if (catalog.length && !activeCat) setActiveCat(catalog[0].category);
  }, [catalog]);

  const currentGroup  = catalog.find(c => c.category === activeCat);
  const relatedItems  = catalog
    .filter(c => c.category !== detail?.cat)
    .flatMap(c => c.items).slice(0, 6);

  // Loading
  if (loading) return (
    <div style={{ height:"100vh", display:"flex",
      alignItems:"center", justifyContent:"center",
      flexDirection:"column", gap:12,
      background:"#f8f8f8", color:"#888" }}>
      <div style={{ fontSize:32 }}>🛍</div>
      <div style={{ fontSize:14 }}>Yuklanmoqda...</div>
    </div>
  );

  // Error
  if (error) return (
    <div style={{ height:"100vh", display:"flex",
      alignItems:"center", justifyContent:"center",
      flexDirection:"column", gap:10 }}>
      <div style={{ fontSize:48 }}>😕</div>
      <div style={{ fontWeight:700, fontSize:18 }}>Do'kon topilmadi</div>
      <div style={{ color:"#888", fontSize:13 }}>{error}</div>
    </div>
  );

  return (
    <div style={{ maxWidth:430, margin:"0 auto",
      background:C.bg, minHeight:"100vh",
      fontFamily:"'Inter',-apple-system,sans-serif",
      color:C.text, overflowX:"hidden" }}>

      <Navbar
        shop={shop} C={C}
        cartCount={cart.count}
        onCart={() => setShowCart(true)}
        onBack={detail ? () => setDetail(null) : null}
        title={detail ? detail.product.name : null}
      />

      {/* DETAIL SAHIFA */}
      {detail && (
        <ProductDetail
          product={detail.product}
          qty={cart.qty(detail.product._id)}
          C={C}
          onAdd={cart.add}
          onInc={cart.inc}
          onDec={cart.dec}
          related={relatedItems}
          onRelated={p => setDetail({ product:p, cat:activeCat })}
        />
      )}

      {/* ASOSIY SAHIFA */}
      {!detail && (
        <>
          <Banner shop={shop} C={C}/>
          <CategoryTabs
            catalog={catalog} active={activeCat}
            onChange={setActiveCat} C={C}
          />
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr",
            gap:10, padding:"12px 16px 120px" }}>
            {currentGroup?.items.map(p => (
              <ProductCard
                key={p._id} product={p}
                qty={cart.qty(p._id)} C={C}
                onAdd={cart.add}
                onInc={cart.inc}
                onDec={cart.dec}
                onClick={() => setDetail({ product:p, cat:activeCat })}
              />
            ))}
          </div>
        </>
      )}

      {/* FLOATING CART */}
      {cart.count > 0 && !showCart && (
        <div style={{ position:"fixed", bottom:20, left:"50%",
          transform:"translateX(-50%)",
          width:"calc(100% - 32px)", maxWidth:366, zIndex:50 }}>
          <button onClick={() => setShowCart(true)} style={{
            width:"100%", padding:"15px 20px",
            borderRadius:99, background:C.primary, color:C.textOn,
            fontWeight:800, fontSize:14, border:"none", cursor:"pointer",
            display:"flex", justifyContent:"space-between",
            alignItems:"center",
            boxShadow:"0 8px 30px rgba(0,0,0,0.2)" }}>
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
          cart={cart} shopId={shopId} C={C}
          onClose={() => setShowCart(false)}
        />
      )}
    </div>
  );
}
