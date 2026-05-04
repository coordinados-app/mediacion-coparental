export default function ModuleCard({ Icon, bg, iconColor, titulo, desc, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        background: "#fff",
        borderRadius: 14,
        border: "none",
        padding: "14px 8px 12px",
        cursor: "pointer",
        textAlign: "center",
        boxShadow: "0 1px 8px rgba(0,0,0,0.07)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 6,
        width: "100%",
        fontFamily: "inherit",
      }}
    >
      <div style={{
        width: 54, height: 54, borderRadius: "50%",
        background: bg,
        display: "flex", alignItems: "center", justifyContent: "center",
        flexShrink: 0,
      }}>
        <Icon color={iconColor} />
      </div>

      <p style={{ fontSize: 12, fontWeight: 700, color: "#1B2D4A", margin: 0, lineHeight: 1.25 }}>
        {titulo}
      </p>

      <p style={{ fontSize: 10.5, color: "#7A8594", margin: 0, lineHeight: 1.45 }}>
        {desc}
      </p>

      <span style={{ fontSize: 13, color: "#5080FF", fontWeight: 700 }}>→</span>
    </button>
  );
}
