export default function OptionButton({ label, selected, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        width: "100%",
        padding: "13px 16px",
        borderRadius: 12,
        textAlign: "left",
        background: selected ? "#5080FF" : "#f0f2f5",
        color: selected ? "#fff" : "#1B2D4A",
        border: selected ? "none" : "1px solid #E2E6EC",
        fontSize: 14,
        fontWeight: selected ? 600 : 400,
        cursor: "pointer",
        fontFamily: "inherit",
        transition: "background 0.15s, color 0.15s",
      }}
    >
      {label}
    </button>
  );
}
