// ─── Design tokens — fuente única de verdad ──────────────────────────────────
// Extraídos de la pantalla de referencia visual de COOPAR.

export const COLORS = {
  // Fondos
  bg:           "#F1F3F6",   // fondo de pantalla general (gris muy suave)
  white:        "#FFFFFF",
  chatBg:       "#ECEEF2",   // fondo del área de chat

  // Marca principal
  primary:      "#5080FF",   // azul del botón principal y acentos
  primaryLight: "#EAF1FF",   // azul muy claro (burbujas usuario, fondos)

  // Acento verde (datos compartidos, validación)
  green:        "#A7C4A0",
  greenLight:   "#EDF4EB",

  // Texto
  textPrimary:   "#1B2D4A",  // navy oscuro para títulos
  textSecondary: "#7A8594",  // gris para subtítulos

  // Bordes y separadores
  border:       "#E2E6EC",

  // Ilustración (colores de la imagen de referencia)
  bubbleIlust:  "#B8CCE4",   // burbuja azul de la ilustración
  bubbleIlustG: "#C2CC9E",   // burbuja verde de la ilustración
  sketch:       "#2D3A4A",   // color del trazo tipo sketch
  heartBlue:    "#7AAED6",   // corazón azul
  linBlue:      "#7AAED6",   // rayita azul
  linGreen:     "#8EBA78",   // rayita verde
  linOrange:    "#E8944A",   // rayita naranja
  cheek:        "#F0907A",   // cachetes del niño
  skin:         "#F5D0A0",   // piel del niño
  blobBlue:     "#BFD0E8",   // blob decorativo azul (fondo inferior)
  blobGreen:    "#C5CC9C",   // blob decorativo verde (fondo inferior)
  leaf:         "#A0B890",   // hojas decorativas

  // Estados
  error:        "#FEE2E2",
  errorBorder:  "#FCA5A5",
  errorText:    "#991B1B",
  success:      "#DCFCE7",
  successBorder:"#86EFAC",
  successText:  "#166534",

  // Chat burbujas
  bubbleUser:    "#EAF1FF",   // mensajes propios → azul suave
  bubbleOtro:    "#FFFFFF",   // mensajes de la otra parte
  bubbleSistema: "#FFFBEB",   // mensajes automáticos del sistema

  // Modo protectorio
  protective:   "#8B0000",
};

export const RADIUS = {
  sm:   8,
  md:   12,
  lg:   14,   // botón principal (rounded-rect, no pill)
  xl:   20,
  pill: 999,
};

export const SHADOWS = {
  card: "0 2px 16px rgba(0,0,0,0.07)",
  sm:   "0 1px 3px rgba(0,0,0,0.08)",
};

export const FONT = {
  family: "'Inter', system-ui, -apple-system, sans-serif",
  xs:  11,
  sm:  13,
  md:  15,
  lg:  17,
  xl:  19,
  xxl: 26,
};

// ─── Estilos de componentes base ─────────────────────────────────────────────

export const INPUT_BASE = {
  width: "100%",
  padding: "12px 16px",
  borderRadius: RADIUS.md,
  border: `1px solid ${COLORS.border}`,
  fontSize: FONT.md,
  outline: "none",
  background: COLORS.white,
  boxSizing: "border-box",
  fontFamily: FONT.family,
  color: COLORS.textPrimary,
};

export const BTN_PRIMARY = {
  width: "100%",
  padding: "15px",
  borderRadius: RADIUS.lg,       // rounded-rect (no pill)
  background: COLORS.primary,
  color: COLORS.white,
  border: "none",
  fontSize: FONT.lg,
  fontWeight: 600,
  cursor: "pointer",
  fontFamily: FONT.family,
  letterSpacing: 0.1,
};

export const BTN_SECONDARY = {
  width: "100%",
  padding: "14px",
  borderRadius: RADIUS.pill,
  background: COLORS.border,
  color: COLORS.textPrimary,
  border: "none",
  fontSize: FONT.md,
  fontWeight: 600,
  cursor: "pointer",
  fontFamily: FONT.family,
};

export const SCREEN_BG = {
  minHeight: "100vh",
  background: COLORS.bg,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "20px 16px",
};

export const CARD_BASE = {
  background: COLORS.white,
  borderRadius: RADIUS.xl,
  padding: "32px 24px",
  width: "100%",
  maxWidth: 460,
  boxShadow: SHADOWS.card,
};
