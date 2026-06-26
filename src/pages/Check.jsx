// src/pages/Check.jsx — Chek sahifasi (WebApp)
import { useState, useEffect } from "react";

const API = process.env.REACT_APP_API_BASE || "https://botpos-saas.onrender.com";

function money(n) { return Number(n || 0).toLocaleString("uz-UZ"); }

export default function Check() {
  const params  = new URLSearchParams(window.location.search);
  const saleId  = params.get("id");
  const shopId  = params.get("shop");

  const [sale, setSale]     = useState(null);
  const [shop, setShop]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,  setError]  = useState("");

  useEffect(() => {
    if (!saleId || !shopId) { setError("Chek topilmadi"); setLoading(false); return; }
    Promise.all([
      fetch(`${API}/api/webapp/${shopId}/sale/${saleId}`).then(r => r.json()),
      fetch(`${API}/api/webapp/${shopId}`).then(r => r.json()),
    ]).then(([s, sh]) => {
      if (!s.ok) { setError("Chek topilmadi"); return; }
      setSale(s.data);
      setShop(sh.ok ? sh.data : null);
    }).catch(() => setError("Server bilan aloqa yo'q"))
      .finally(() => setLoading(false));
  }, [saleId, shopId]);

  const handlePrint = () => window.print();

  if (loading) return (
    <div style={S.center}>
      <div style={{ fontSize:32, marginBottom:12 }}>🧾</div>
      <div style={{ color:"#888" }}>Yuklanmoqda...</div>
    </div>
  );

  if (error || !sale) return (
    <div style={S.center}>
      <div style={{ fontSize:48, marginBottom:12 }}>😕</div>
      <div style={{ fontWeight:700, fontSize:18, marginBottom:6 }}>Chek topilmadi</div>
      <div style={{ color:"#888", fontSize:13 }}>{error}</div>
    </div>
  );

  const debtTotal = sale.total - sale.paidTotal;
  const payLabel  = debtTotal === 0 ? "To'liq to'landi"
    : sale.paidTotal === 0 ? "Nasiya"
    : `Qisman (qarz: ${money(debtTotal)} so'm)`;

  return (
    <div style={S.page}>
      {/* Print CSS */}
      <style>{`
        @media print {
          .no-print { display: none !important; }
          body { background: #fff !important; }
          .check-box { box-shadow: none !important; border: 1px solid #ddd !important; }
        }
        @keyframes fadeIn { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }
        body { margin:0; font-family: 'Inter', -apple-system, sans-serif; }
      `}</style>

      <div style={S.wrap}>
        {/* Chek kartasi */}
        <div className="check-box" style={S.card}>

          {/* Header */}
          <div style={S.header}>
            <div style={S.shopLogo}>
              {shop?.name?.[0]?.toUpperCase() || "🛍"}
            </div>
            <div>
              <div style={S.shopName}>{shop?.name || "Do'kon"}</div>
              <div style={S.shopSub}>Elektron chek</div>
            </div>
          </div>

          {/* Divider tishli */}
          <div style={S.divTop}/>

          {/* Chek info */}
          <div style={S.infoRow}>
            <span style={S.infoLabel}>Chek №</span>
            <span style={S.infoVal}>{sale.orderNo || "—"}</span>
          </div>
          <div style={S.infoRow}>
            <span style={S.infoLabel}>Sana</span>
            <span style={S.infoVal}>{new Date(sale.createdAt).toLocaleString("uz-UZ")}</span>
          </div>
          <div style={S.infoRow}>
            <span style={S.infoLabel}>Sotuvchi</span>
            <span style={S.infoVal}>{sale.seller?.tgName || "—"}</span>
          </div>
          {sale.phone && (
            <div style={S.infoRow}>
              <span style={S.infoLabel}>Telefon</span>
              <span style={S.infoVal}>{sale.phone}</span>
            </div>
          )}

          {/* Divider */}
          <div style={S.sep}/>

          {/* Mahsulotlar */}
          <div style={S.itemsTitle}>Mahsulotlar</div>
          {(sale.items || []).map((it, i) => (
            <div key={i} style={S.item}>
              <div style={S.itemName}>
                {it.name}
                {it.qty > 1 && <span style={S.itemQty}> × {it.qty}</span>}
              </div>
              <div style={S.itemPrice}>{money((it.qty||1)*it.price)} so'm</div>
            </div>
          ))}

          {/* Divider tishli */}
          <div style={S.sepDash}/>

          {/* Jami */}
          <div style={S.totalRow}>
            <span style={S.totalLabel}>JAMI</span>
            <span style={S.totalVal}>{money(sale.total)} so'm</span>
          </div>

          {/* To'lov holati */}
          <div style={{
            margin: "12px 0",
            padding: "10px 16px",
            borderRadius: 10,
            background: debtTotal === 0 ? "#f0faf4" : "#fff8f0",
            border: `1px solid ${debtTotal === 0 ? "#22d47430" : "#f5c84230"}`,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}>
            <span style={{ fontSize:13, color:"#666" }}>To'lov</span>
            <span style={{
              fontSize: 13, fontWeight: 700,
              color: debtTotal === 0 ? "#16a34a" : "#d97706",
            }}>
              {debtTotal === 0 ? "✅ " : "⚠️ "}{payLabel}
            </span>
          </div>

          {/* QR / Raqam */}
          <div style={S.qrBox}>
            <div style={S.qrNum}>{sale.orderNo}</div>
            <div style={{ fontSize:11, color:"#aaa", marginTop:4 }}>
              {shop?.name || "BOT·POS"}
            </div>
          </div>

          {/* Footer */}
          <div style={S.footer}>
            <div style={{ marginBottom:3 }}>⚡ BOT·POS orqali yaratildi</div>
            <div style={{ color:"#bbb" }}>botpos.uz</div>
          </div>
        </div>

        {/* Printer tugma — print vaqtida yo'qoladi */}
        <button className="no-print" onClick={handlePrint} style={S.printBtn}>
          🖨 Chekni chop etish
        </button>

        <div className="no-print" style={S.hint}>
          Chop etgandan keyin brauzer dialog oynasi chiqadi
        </div>
      </div>
    </div>
  );
}

// ── STYLES ────────────────────────────────────────────────────────────────────
const S = {
  page: {
    minHeight: "100vh",
    background: "#f4f5f7",
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "center",
    padding: "20px 16px 40px",
    fontFamily: "'Inter', -apple-system, sans-serif",
  },
  wrap: {
    width: "100%",
    maxWidth: 380,
    animation: "fadeIn .3s ease",
  },
  card: {
    background: "#fff",
    borderRadius: 20,
    padding: "24px 22px 20px",
    boxShadow: "0 4px 32px rgba(0,0,0,0.10)",
    marginBottom: 14,
  },
  center: {
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    fontFamily: "sans-serif",
    color: "#333",
  },
  header: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },
  shopLogo: {
    width: 44, height: 44,
    borderRadius: 12,
    background: "#0d0d0d",
    color: "#f5c842",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontWeight: 900,
    fontSize: 20,
    flexShrink: 0,
  },
  shopName: {
    fontWeight: 800,
    fontSize: 16,
    color: "#0d0d0d",
    letterSpacing: -.3,
  },
  shopSub: {
    fontSize: 11,
    color: "#aaa",
    marginTop: 1,
  },
  divTop: {
    height: 1,
    background: "repeating-linear-gradient(90deg,#e5e7eb 0,#e5e7eb 8px,transparent 8px,transparent 14px)",
    margin: "0 -22px 16px",
  },
  infoRow: {
    display: "flex",
    justifyContent: "space-between",
    fontSize: 12,
    marginBottom: 6,
  },
  infoLabel: { color: "#999" },
  infoVal: { fontWeight: 600, color: "#333" },
  sep: {
    height: 1,
    background: "#f0f0f0",
    margin: "14px 0",
  },
  sepDash: {
    height: 1,
    background: "repeating-linear-gradient(90deg,#ddd 0,#ddd 6px,transparent 6px,transparent 12px)",
    margin: "14px 0",
  },
  itemsTitle: {
    fontSize: 10,
    fontWeight: 700,
    color: "#bbb",
    textTransform: "uppercase",
    letterSpacing: 1.2,
    marginBottom: 10,
  },
  item: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "baseline",
    padding: "5px 0",
    borderBottom: "1px solid #f7f7f7",
  },
  itemName: {
    fontSize: 13,
    color: "#333",
    fontWeight: 500,
  },
  itemQty: {
    color: "#aaa",
    fontSize: 12,
  },
  itemPrice: {
    fontSize: 13,
    fontWeight: 700,
    color: "#0d0d0d",
    flexShrink: 0,
    marginLeft: 8,
  },
  totalRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  totalLabel: {
    fontSize: 12,
    fontWeight: 700,
    color: "#999",
    letterSpacing: 1,
  },
  totalVal: {
    fontSize: 22,
    fontWeight: 900,
    color: "#0d0d0d",
    letterSpacing: -.5,
  },
  qrBox: {
    textAlign: "center",
    padding: "16px 0 8px",
    borderTop: "1px solid #f0f0f0",
    marginTop: 14,
  },
  qrNum: {
    fontSize: 28,
    fontWeight: 900,
    color: "#0d0d0d",
    letterSpacing: 2,
    fontFamily: "monospace",
  },
  footer: {
    textAlign: "center",
    fontSize: 11,
    color: "#ccc",
    marginTop: 14,
    paddingTop: 14,
    borderTop: "1px solid #f0f0f0",
  },
  printBtn: {
    width: "100%",
    padding: "15px",
    borderRadius: 14,
    background: "#0d0d0d",
    color: "#fff",
    fontWeight: 800,
    fontSize: 15,
    border: "none",
    cursor: "pointer",
    marginBottom: 10,
    letterSpacing: -.2,
  },
  hint: {
    textAlign: "center",
    fontSize: 11,
    color: "#bbb",
  },
};
