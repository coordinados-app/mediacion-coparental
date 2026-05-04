const BTN_PRIMARIO = {
  padding: "14px", borderRadius: 14,
  background: "#5080FF", color: "#fff", border: "none",
  fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit",
  width: "100%",
};

const BTN_SECUNDARIO = {
  padding: "14px", borderRadius: 14,
  background: "#E2E6EC", color: "#1B2D4A", border: "none",
  fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit",
  width: "100%",
};

export default function OnboardingLayout({
  step, totalSteps,
  Icon, iconColor = "#5080FF", iconBg = "#EAF1FF",
  title, subtitle,
  children,
  onNext, nextText = "Continuar →", nextDisabled, cargando,
  onBack,
  error,
}) {
  const progresoPct = step && totalSteps ? Math.round((step / totalSteps) * 100) : 0;

  return (
    <div style={{ minHeight: "100vh", background: "#F1F3F6", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px 16px" }}>
      <div style={{ background: "#fff", borderRadius: 20, padding: "32px 24px", width: "100%", maxWidth: 460, boxShadow: "0 4px 24px rgba(0,0,0,0.10)" }}>

        {/* Barra de progreso — solo si step > 0 */}
        {step > 0 && totalSteps && (
          <div style={{ marginBottom: 28 }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ fontSize: 12, color: "#8696a0" }}>Paso {step} de {totalSteps}</span>
              <span style={{ fontSize: 12, color: "#5080FF", fontWeight: 600 }}>{progresoPct}%</span>
            </div>
            <div style={{ height: 4, background: "#f0f2f5", borderRadius: 2 }}>
              <div style={{ height: 4, background: "#5080FF", borderRadius: 2, width: `${progresoPct}%`, transition: "width 0.3s" }} />
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div style={{ background: "#fdf0ed", border: "1px solid #e08080", borderRadius: 10, padding: "10px 14px", marginBottom: 16 }}>
            <p style={{ fontSize: 13, color: "#8a0000", margin: 0 }}>{error}</p>
          </div>
        )}

        {/* Cabecera */}
        {(Icon || title) && (
          <div style={{ marginBottom: 24 }}>
            {Icon && (
              <div style={{
                width: 52, height: 52, borderRadius: "50%",
                background: iconBg,
                display: "flex", alignItems: "center", justifyContent: "center",
                marginBottom: 14,
              }}>
                <Icon size={26} color={iconColor} />
              </div>
            )}
            {title && <h2 style={{ fontSize: 19, fontWeight: 700, color: "#1B2D4A", margin: "0 0 8px" }}>{title}</h2>}
            {subtitle && <p style={{ fontSize: 14, color: "#7A8594", lineHeight: 1.65, margin: 0 }}>{subtitle}</p>}
          </div>
        )}

        {/* Contenido del paso */}
        <div style={{ marginBottom: 28 }}>
          {children}
        </div>

        {/* Navegación */}
        <div style={{ display: "flex", gap: 8 }}>
          {onBack && (
            <button onClick={onBack} style={{ ...BTN_SECUNDARIO, flex: 1 }}>← Atrás</button>
          )}
          <button
            onClick={onNext}
            disabled={nextDisabled || cargando}
            style={{ ...BTN_PRIMARIO, flex: onBack ? 2 : 1, opacity: (nextDisabled || cargando) ? 0.7 : 1 }}
          >
            {cargando ? "Guardando..." : nextText}
          </button>
        </div>

      </div>
    </div>
  );
}
