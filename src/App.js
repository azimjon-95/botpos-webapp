// Do'kon Web App — to'liq do'kon sayti
import { useState, useEffect, useCallback } from "react";
import "./global.css";

const API = process.env.REACT_APP_API_BASE || "https://botpos-saas.onrender.com";

function getShopId() {
    return new URLSearchParams(window.location.search).get("shop") || "";
}

function money(n) { return Number(n || 0).toLocaleString("uz-UZ"); }

// ─── IKONLAR ─────────────────────────────────────────────────────────────────
const Icon = {
    cart:  "🛒", phone: "📞", back:  "←",  plus: "+",
    minus: "−",  close: "✕",  ok:    "✓",  shop: "🏪",
};

// ─── RANG PALITRA ─────────────────────────────────────────────────────────────
const C = {
    bg:      "#f7f8fa",
    surface: "#ffffff",
    border:  "#eaedf2",
    gold:    "#f5a623",
    dark:    "#0f1117",
    text:    "#1a1d27",
    text2:   "#6b7280",
    text3:   "#9ca3af",
    red:     "#ef4444",
    green:   "#16a34a",
    shadow:  "0 2px 12px rgba(0,0,0,0.08)",
    shadowH: "0 4px 20px rgba(0,0,0,0.12)",
};

// ─── HOOKS ────────────────────────────────────────────────────────────────────
function useShop(shopId) {
    const [shop,    setShop]    = useState(null);
    const [catalog, setCatalog] = useState([]);
    const [error,   setError]   = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!shopId) { setError("Shop ID yo'q"); setLoading(false); return; }
        Promise.all([
            fetch(`${API}/api/webapp/${shopId}`).then(r => r.json()),
            fetch(`${API}/api/webapp/${shopId}/catalog`).then(r => r.json()),
        ]).then(([s, c]) => {
            if (!s.ok) { setError(s.error || "Do'kon topilmadi"); return; }
            setShop(s.data);
            setCatalog(c.ok ? c.data : []);
        }).catch(() => setError("Server bilan aloqa yo'q"))
          .finally(() => setLoading(false));
    }, [shopId]);

    return { shop, catalog, error, loading };
}

// ─── CART LOGIC ──────────────────────────────────────────────────────────────
function useCart() {
    const [items, setItems] = useState([]);

    const add = useCallback((product) => {
        setItems(prev => {
            const ex = prev.find(it => it._id === product._id);
            if (ex) return prev.map(it => it._id === product._id
                ? { ...it, qty: it.qty + 1 } : it);
            return [...prev, { ...product, qty: 1 }];
        });
    }, []);

    const inc = useCallback((id) => {
        setItems(prev => prev.map(it => it._id === id ? { ...it, qty: it.qty + 1 } : it));
    }, []);

    const dec = useCallback((id) => {
        setItems(prev => {
            const updated = prev.map(it => it._id === id ? { ...it, qty: it.qty - 1 } : it);
            return updated.filter(it => it.qty > 0);
        });
    }, []);

    const clear = useCallback(() => setItems([]), []);
    const total  = items.reduce((a, it) => a + it.price * it.qty, 0);
    const count  = items.reduce((a, it) => a + it.qty, 0);
    const getQty = (id) => items.find(it => it._id === id)?.qty || 0;

    return { items, add, inc, dec, clear, total, count, getQty };
}

// ─── KOMPONENTLAR ─────────────────────────────────────────────────────────────

function Navbar({ shop, cartCount, onCart }) {
    if (!shop) return null;
    return (
        <nav style={{
            position: "sticky", top: 0, zIndex: 100,
            background: "#fff", borderBottom: `1px solid ${C.border}`,
            padding: "0 16px", height: 56,
            display: "flex", alignItems: "center", justifyContent: "space-between",
            boxShadow: "0 1px 8px rgba(0,0,0,0.06)",
        }}>
            {/* Logo / Nom */}
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{
                    width: 36, height: 36, borderRadius: 10,
                    background: C.gold, display: "flex",
                    alignItems: "center", justifyContent: "center",
                    fontSize: 18, fontWeight: 800, color: "#fff",
                    flexShrink: 0,
                }}>
                    {shop.name?.[0]?.toUpperCase() || "S"}
                </div>
                <div>
                    <div style={{ fontWeight: 700, fontSize: 15, color: C.text, lineHeight: 1.2 }}>
                        {shop.name}
                    </div>
                    <div style={{ fontSize: 11, color: C.text3 }}>Onlayn do'kon</div>
                </div>
            </div>

            {/* O'ng: tel + cart */}
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                {shop.phone && (
                    <a href={`tel:${shop.phone}`} style={{
                        width: 36, height: 36, borderRadius: 10,
                        background: C.bg, border: `1px solid ${C.border}`,
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: 18, textDecoration: "none",
                    }}>📞</a>
                )}
                <button onClick={onCart} style={{
                    position: "relative", width: 36, height: 36,
                    borderRadius: 10, background: C.dark,
                    border: "none", cursor: "pointer",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 18,
                }}>
                    🛒
                    {cartCount > 0 && (
                        <span style={{
                            position: "absolute", top: -4, right: -4,
                            width: 18, height: 18, borderRadius: "50%",
                            background: C.gold, color: "#fff",
                            fontSize: 10, fontWeight: 700,
                            display: "flex", alignItems: "center", justifyContent: "center",
                        }}>{cartCount}</span>
                    )}
                </button>
            </div>
        </nav>
    );
}

function Banner({ url }) {
    const [custom, setCustom] = useState(url || "");

    if (!custom) {
        return (
            <div style={{
                margin: "16px 16px 0",
                height: 180,
                borderRadius: 16,
                background: `linear-gradient(135deg, ${C.dark} 0%, #1e2840 100%)`,
                display: "flex", alignItems: "center", justifyContent: "center",
                flexDirection: "column", gap: 8, color: "#fff",
            }}>
                <span style={{ fontSize: 36 }}>🛍</span>
                <span style={{ fontSize: 15, fontWeight: 600, opacity: .8 }}>Xush kelibsiz!</span>
                <span style={{ fontSize: 12, opacity: .4 }}>Eng sifatli mahsulotlar</span>
            </div>
        );
    }

    return (
        <div style={{ margin: "16px 16px 0", borderRadius: 16, overflow: "hidden", height: 180 }}>
            <img src={custom} alt="banner" style={{ width: "100%", height: "100%", objectFit: "cover" }}
                onError={() => setCustom("")}/>
        </div>
    );
}

function CategoryTabs({ catalog, active, onChange }) {
    return (
        <div style={{
            display: "flex", gap: 8, overflowX: "auto",
            padding: "16px 16px 4px",
            WebkitOverflowScrolling: "touch",
            scrollbarWidth: "none",
        }}>
            {catalog.map(cat => (
                <button key={cat.category} onClick={() => onChange(cat.category)} style={{
                    flexShrink: 0,
                    padding: "8px 16px",
                    borderRadius: 99,
                    fontSize: 13,
                    fontWeight: active === cat.category ? 700 : 500,
                    background: active === cat.category ? C.dark : C.surface,
                    color:      active === cat.category ? "#fff" : C.text2,
                    border:     active === cat.category ? "none" : `1px solid ${C.border}`,
                    cursor: "pointer",
                    transition: "all .15s",
                    whiteSpace: "nowrap",
                }}>
                    {cat.emoji} {cat.category}
                </button>
            ))}
        </div>
    );
}

function ProductCard({ product, qty, onAdd, onInc, onDec, onClick }) {
    return (
        <div style={{
            background: C.surface,
            borderRadius: 14,
            overflow: "hidden",
            boxShadow: C.shadow,
            cursor: "pointer",
            transition: "transform .15s, box-shadow .15s",
        }}
            onClick={onClick}
        >
            {/* Rasm */}
            <div style={{
                height: 140, background: C.bg,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 48, position: "relative",
            }}>
                {product.imageUrl
                    ? <img src={product.imageUrl} alt={product.name}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}/>
                    : <span>{product.emoji || "🛍"}</span>
                }
            </div>

            {/* Info */}
            <div style={{ padding: "10px 12px 12px" }}>
                <div style={{ fontWeight: 600, fontSize: 13, color: C.text, marginBottom: 2, lineHeight: 1.3 }}>
                    {product.name}
                </div>
                <div style={{ fontSize: 14, fontWeight: 700, color: C.dark, marginBottom: 10 }}>
                    {money(product.price)} <span style={{ fontSize: 11, color: C.text3, fontWeight: 400 }}>so'm</span>
                </div>

                {/* + / − tugmalar */}
                {qty === 0 ? (
                    <button onClick={e => { e.stopPropagation(); onAdd(product); }} style={{
                        width: "100%", padding: "8px",
                        borderRadius: 8, background: C.dark,
                        color: "#fff", fontWeight: 700,
                        fontSize: 13, border: "none", cursor: "pointer",
                    }}>
                        Savatga +
                    </button>
                ) : (
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <button onClick={e => { e.stopPropagation(); onDec(product._id); }} style={{
                            width: 34, height: 34, borderRadius: 8,
                            background: C.bg, border: `1px solid ${C.border}`,
                            fontSize: 18, cursor: "pointer", display: "flex",
                            alignItems: "center", justifyContent: "center",
                        }}>−</button>
                        <span style={{ flex: 1, textAlign: "center", fontWeight: 700, fontSize: 14 }}>{qty}</span>
                        <button onClick={e => { e.stopPropagation(); onInc(product._id); }} style={{
                            width: 34, height: 34, borderRadius: 8,
                            background: C.dark, border: "none",
                            color: "#fff", fontSize: 18, cursor: "pointer",
                            display: "flex", alignItems: "center", justifyContent: "center",
                        }}>+</button>
                    </div>
                )}
            </div>
        </div>
    );
}

function ProductGrid({ items, cart }) {
    return (
        <div style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 12,
            padding: "12px 16px 100px",
        }}>
            {items.map(p => (
                <ProductCard
                    key={p._id} product={p}
                    qty={cart.getQty(p._id)}
                    onAdd={cart.add}
                    onInc={cart.inc}
                    onDec={cart.dec}
                    onClick={() => {}}
                />
            ))}
        </div>
    );
}

function CartSheet({ cart, shopId, onClose, onSuccess }) {
    const [step,    setStep]    = useState("cart"); // cart | form | done
    const [name,    setName]    = useState("");
    const [phone,   setPhone]   = useState("");
    const [note,    setNote]    = useState("");
    const [loading, setLoading] = useState(false);
    const [err,     setErr]     = useState("");

    async function placeOrder() {
        if (!name.trim()) { setErr("Ism kiriting"); return; }
        if (!phone.trim()) { setErr("Telefon kiriting"); return; }
        setLoading(true); setErr("");
        try {
            const body = {
                clientName:  name.trim(),
                clientPhone: phone.trim(),
                clientNote:  note.trim(),
                items: cart.items.map(it => ({
                    productId: it._id,
                    name:      it.name,
                    price:     it.price,
                    qty:       it.qty,
                })),
            };
            const r = await fetch(`${API}/api/webapp/${shopId}/orders`, {
                method:  "POST",
                headers: { "Content-Type": "application/json" },
                body:    JSON.stringify(body),
            });
            const d = await r.json();
            if (!d.ok) throw new Error(d.error);
            cart.clear();
            setStep("done");
        } catch (e) {
            setErr(e.message || "Xato yuz berdi");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div style={{
            position: "fixed", inset: 0, zIndex: 200,
            background: "rgba(0,0,0,0.5)",
            display: "flex", alignItems: "flex-end",
        }} onClick={onClose}>
            <div style={{
                width: "100%",
                background: C.surface,
                borderRadius: "20px 20px 0 0",
                maxHeight: "90vh", overflow: "hidden",
                display: "flex", flexDirection: "column",
            }} onClick={e => e.stopPropagation()}>

                {/* Handle */}
                <div style={{ display: "flex", justifyContent: "center", padding: "10px 0 0" }}>
                    <div style={{ width: 40, height: 4, borderRadius: 99, background: C.border }}/>
                </div>

                {/* Header */}
                <div style={{
                    display: "flex", justifyContent: "space-between", alignItems: "center",
                    padding: "12px 20px 12px",
                    borderBottom: `1px solid ${C.border}`,
                }}>
                    <div style={{ fontWeight: 700, fontSize: 17 }}>
                        {step === "cart" ? `🛒 Savat (${cart.count})` :
                         step === "form" ? "📋 Buyurtma" : "✅ Buyurtma berildi!"}
                    </div>
                    <button onClick={onClose} style={{
                        width: 32, height: 32, borderRadius: 8,
                        background: C.bg, border: `1px solid ${C.border}`,
                        cursor: "pointer", fontSize: 14, color: C.text2,
                    }}>✕</button>
                </div>

                <div style={{ overflowY: "auto", flex: 1, padding: "16px 20px 32px" }}>

                    {/* SAVAT */}
                    {step === "cart" && (
                        <>
                            {cart.items.map(it => (
                                <div key={it._id} style={{
                                    display: "flex", justifyContent: "space-between",
                                    alignItems: "center", padding: "12px 0",
                                    borderBottom: `1px solid ${C.border}`,
                                }}>
                                    <div style={{ flex: 1 }}>
                                        <div style={{ fontWeight: 600, fontSize: 14 }}>{it.name}</div>
                                        <div style={{ fontSize: 13, color: C.text2 }}>
                                            {money(it.price)} × {it.qty}
                                        </div>
                                    </div>
                                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                        <button onClick={() => cart.dec(it._id)} style={{
                                            width: 30, height: 30, borderRadius: 8,
                                            background: C.bg, border: `1px solid ${C.border}`,
                                            cursor: "pointer", fontSize: 16,
                                        }}>−</button>
                                        <span style={{ fontWeight: 700, minWidth: 20, textAlign: "center" }}>{it.qty}</span>
                                        <button onClick={() => cart.inc(it._id)} style={{
                                            width: 30, height: 30, borderRadius: 8,
                                            background: C.dark, border: "none",
                                            color: "#fff", cursor: "pointer", fontSize: 16,
                                        }}>+</button>
                                    </div>
                                    <div style={{ minWidth: 80, textAlign: "right", fontWeight: 700, marginLeft: 12 }}>
                                        {money(it.price * it.qty)} so'm
                                    </div>
                                </div>
                            ))}

                            <div style={{
                                display: "flex", justifyContent: "space-between",
                                padding: "14px 0", marginTop: 4,
                            }}>
                                <span style={{ fontWeight: 600 }}>Jami:</span>
                                <span style={{ fontWeight: 800, fontSize: 18 }}>{money(cart.total)} so'm</span>
                            </div>

                            <button onClick={() => setStep("form")} style={{
                                width: "100%", padding: "14px",
                                borderRadius: 12, background: C.dark,
                                color: "#fff", fontWeight: 700,
                                fontSize: 15, border: "none", cursor: "pointer",
                                marginTop: 8,
                            }}>
                                Buyurtma berish →
                            </button>
                        </>
                    )}

                    {/* FORMA */}
                    {step === "form" && (
                        <>
                            {[
                                ["Ism Familya *", name,  setName,  "Azimjon Mirzo",   "text"],
                                ["Telefon *",     phone, setPhone, "+998 90 123 45 67","tel"],
                                ["Izoh (ixtiyoriy)", note, setNote, "Manzil, vaqt...", "text"],
                            ].map(([label, val, setter, ph, type]) => (
                                <div key={label} style={{ marginBottom: 14 }}>
                                    <label style={{ display: "block", fontSize: 12, color: C.text2,
                                        marginBottom: 6, fontWeight: 500 }}>{label}</label>
                                    <input type={type} value={val}
                                        onChange={e => setter(e.target.value)}
                                        placeholder={ph}
                                        style={{
                                            width: "100%", padding: "12px 14px",
                                            borderRadius: 10, fontSize: 14,
                                            border: `1px solid ${C.border}`,
                                            background: C.bg, color: C.text,
                                            boxSizing: "border-box",
                                        }}/>
                                </div>
                            ))}

                            {err && (
                                <div style={{
                                    background: "#fef2f2", color: C.red,
                                    borderRadius: 8, padding: "10px 14px",
                                    fontSize: 13, marginBottom: 12,
                                }}>{err}</div>
                            )}

                            {/* Buyurtma qisqacha */}
                            <div style={{
                                background: C.bg, borderRadius: 10,
                                padding: "12px 14px", marginBottom: 16,
                                fontSize: 13, color: C.text2,
                            }}>
                                {cart.items.map(it => (
                                    <div key={it._id} style={{ display: "flex", justifyContent: "space-between" }}>
                                        <span>{it.name} x{it.qty}</span>
                                        <span>{money(it.price * it.qty)} so'm</span>
                                    </div>
                                ))}
                                <div style={{ borderTop: `1px solid ${C.border}`, marginTop: 8,
                                    paddingTop: 8, fontWeight: 700, color: C.text,
                                    display: "flex", justifyContent: "space-between" }}>
                                    <span>Jami</span>
                                    <span>{money(cart.total)} so'm</span>
                                </div>
                            </div>

                            <button onClick={placeOrder} disabled={loading} style={{
                                width: "100%", padding: "14px",
                                borderRadius: 12, background: C.dark,
                                color: "#fff", fontWeight: 700,
                                fontSize: 15, border: "none",
                                cursor: loading ? "not-allowed" : "pointer",
                                opacity: loading ? .7 : 1,
                            }}>
                                {loading ? "⏳ Yuborilmoqda..." : "✅ Buyurtmani tasdiqlash"}
                            </button>
                        </>
                    )}

                    {/* DONE */}
                    {step === "done" && (
                        <div style={{ textAlign: "center", padding: "24px 0" }}>
                            <div style={{ fontSize: 56, marginBottom: 16 }}>✅</div>
                            <div style={{ fontWeight: 700, fontSize: 20, marginBottom: 8 }}>
                                Buyurtma qabul qilindi!
                            </div>
                            <div style={{ color: C.text2, fontSize: 14, lineHeight: 1.6 }}>
                                Do'kon egasi tez orada siz bilan bog'lanadi.
                            </div>
                            <button onClick={onClose} style={{
                                marginTop: 24, padding: "12px 32px",
                                borderRadius: 10, background: C.dark,
                                color: "#fff", fontWeight: 600,
                                fontSize: 14, border: "none", cursor: "pointer",
                            }}>
                                Davom etish
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
    const shopId = getShopId();
    const { shop, catalog, error, loading } = useShop(shopId);
    const cart    = useCart();
    const [activecat, setActivecat] = useState("");
    const [showCart,  setShowCart]  = useState(false);

    useEffect(() => {
        if (catalog.length && !activecat) setActivecat(catalog[0].category);
    }, [catalog]);

    // Active kategoriya mahsulotlari
    const activeProducts = catalog.find(c => c.category === activecat)?.items || [];

    if (loading) return (
        <div style={{ height: "100vh", display: "flex", alignItems: "center",
            justifyContent: "center", flexDirection: "column", gap: 12,
            background: C.bg, color: C.text2 }}>
            <div style={{ fontSize: 32 }}>🛍</div>
            <div style={{ fontSize: 14 }}>Yuklanmoqda...</div>
        </div>
    );

    if (error) return (
        <div style={{ height: "100vh", display: "flex", alignItems: "center",
            justifyContent: "center", flexDirection: "column", gap: 12,
            background: C.bg, color: C.text }}>
            <div style={{ fontSize: 48 }}>😕</div>
            <div style={{ fontWeight: 700, fontSize: 18 }}>Do'kon topilmadi</div>
            <div style={{ color: C.text2, fontSize: 14 }}>{error}</div>
        </div>
    );

    return (
        <div style={{ background: C.bg, minHeight: "100vh",
            fontFamily: "'Inter', -apple-system, sans-serif", color: C.text }}>

            <Navbar shop={shop} cartCount={cart.count} onCart={() => setShowCart(true)} />
            <Banner url={shop?.bannerUrl} />
            <CategoryTabs catalog={catalog} active={activecat} onChange={setActivecat} />
            <ProductGrid items={activeProducts} cart={cart} />

            {/* Savat pastki tugma */}
            {cart.count > 0 && !showCart && (
                <div style={{
                    position: "fixed", bottom: 20, left: 16, right: 16, zIndex: 50,
                }}>
                    <button onClick={() => setShowCart(true)} style={{
                        width: "100%", padding: "15px 20px",
                        borderRadius: 14, background: C.dark,
                        color: "#fff", fontWeight: 700, fontSize: 15,
                        border: "none", cursor: "pointer",
                        display: "flex", justifyContent: "space-between", alignItems: "center",
                        boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
                    }}>
                        <span>🛒 Savat — {cart.count} ta</span>
                        <span>{money(cart.total)} so'm →</span>
                    </button>
                </div>
            )}

            {showCart && (
                <CartSheet
                    cart={cart}
                    shopId={shopId}
                    onClose={() => setShowCart(false)}
                    onSuccess={() => setShowCart(false)}
                />
            )}
        </div>
    );
}
