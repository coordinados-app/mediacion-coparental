// Custom SVG icon system for COOPAR
// Style: stroke-based, rounded, 24×24 viewBox, strokeWidth 1.8
// All icons accept: size (default 24), color (default "currentColor"), style

const base = { strokeLinecap: "round", strokeLinejoin: "round", fill: "none" };

function Ico({ size = 24, style, children, viewBox = "0 0 24 24" }) {
  return (
    <svg width={size} height={size} viewBox={viewBox} fill="none" style={style}>
      {children}
    </svg>
  );
}

// ─── Comunicación ──────────────────────────────────────────────────────────

export function IcoMensaje({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <path d="M4 4h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H8l-4 4V5a1 1 0 0 1 1-1z"
        stroke={color} strokeWidth="1.8" {...base} />
    </Ico>
  );
}

export function IcoMensajeMediado({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <path d="M4 4h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H8l-4 4V5a1 1 0 0 1 1-1z"
        stroke={color} strokeWidth="1.8" {...base} />
      <path d="M8 9h8M8 12h5" stroke={color} strokeWidth="1.5" {...base} />
    </Ico>
  );
}

export function IcoMensajeLeido({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <path d="M2 12l4 4 8-8" stroke={color} strokeWidth="1.8" {...base} />
      <path d="M8 12l4 4 8-8" stroke={color} strokeWidth="1.8" {...base} />
    </Ico>
  );
}

export function IcoMicrofono({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <rect x="9" y="2" width="6" height="11" rx="3" stroke={color} strokeWidth="1.8" {...base} />
      <path d="M5 11a7 7 0 0 0 14 0" stroke={color} strokeWidth="1.8" {...base} />
      <line x1="12" y1="18" x2="12" y2="22" stroke={color} strokeWidth="1.8" {...base} />
      <line x1="9" y1="22" x2="15" y2="22" stroke={color} strokeWidth="1.8" {...base} />
    </Ico>
  );
}

// ─── Navegación ────────────────────────────────────────────────────────────

export function IcoInicio({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1H15v-5h-6v5H4a1 1 0 0 1-1-1V10.5z"
        stroke={color} strokeWidth="1.8" {...base} />
    </Ico>
  );
}

export function IcoVolver({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <path d="M15 19l-7-7 7-7" stroke={color} strokeWidth="1.8" {...base} />
    </Ico>
  );
}

export function IcoMenu({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <line x1="4" y1="7" x2="20" y2="7" stroke={color} strokeWidth="1.8" {...base} />
      <line x1="4" y1="12" x2="20" y2="12" stroke={color} strokeWidth="1.8" {...base} />
      <line x1="4" y1="17" x2="14" y2="17" stroke={color} strokeWidth="1.8" {...base} />
    </Ico>
  );
}

export function IcoFlechaDerecha({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <path d="M9 5l7 7-7 7" stroke={color} strokeWidth="1.8" {...base} />
    </Ico>
  );
}

// ─── Módulos ───────────────────────────────────────────────────────────────

export function IcoSalud({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <path d="M12 21C12 21 3 14.5 3 8.5a4.5 4.5 0 0 1 9-0.5 4.5 4.5 0 0 1 9 .5C21 14.5 12 21 12 21z"
        stroke={color} strokeWidth="1.8" {...base} />
      <path d="M9 9h6M12 6v6" stroke={color} strokeWidth="1.5" {...base} />
    </Ico>
  );
}

export function IcoEducacion({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <path d="M2 9l10-6 10 6-10 6L2 9z" stroke={color} strokeWidth="1.8" {...base} />
      <path d="M6 11.5V17c0 1.5 2.7 3 6 3s6-1.5 6-3v-5.5" stroke={color} strokeWidth="1.8" {...base} />
      <line x1="22" y1="9" x2="22" y2="14" stroke={color} strokeWidth="1.8" {...base} />
    </Ico>
  );
}

export function IcoAgenda({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <rect x="3" y="4" width="18" height="18" rx="3" stroke={color} strokeWidth="1.8" {...base} />
      <path d="M3 9h18" stroke={color} strokeWidth="1.8" {...base} />
      <path d="M8 2v4M16 2v4" stroke={color} strokeWidth="1.8" {...base} />
      <rect x="7" y="13" width="3" height="3" rx="0.5" stroke={color} strokeWidth="1.4" {...base} />
      <rect x="14" y="13" width="3" height="3" rx="0.5" stroke={color} strokeWidth="1.4" {...base} />
    </Ico>
  );
}

export function IcoDocumentos({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z"
        stroke={color} strokeWidth="1.8" {...base} />
      <path d="M14 2v6h6" stroke={color} strokeWidth="1.8" {...base} />
      <path d="M8 13h8M8 17h5" stroke={color} strokeWidth="1.5" {...base} />
    </Ico>
  );
}

export function IcoGastos({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <rect x="2" y="6" width="20" height="14" rx="3" stroke={color} strokeWidth="1.8" {...base} />
      <path d="M2 10h20" stroke={color} strokeWidth="1.8" {...base} />
      <circle cx="7" cy="15" r="1.5" stroke={color} strokeWidth="1.4" {...base} />
      <path d="M13 15h4" stroke={color} strokeWidth="1.4" {...base} />
    </Ico>
  );
}

export function IcoContactos({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <circle cx="9" cy="8" r="3.5" stroke={color} strokeWidth="1.8" {...base} />
      <path d="M2 21c0-3.5 3.1-6 7-6s7 2.5 7 6" stroke={color} strokeWidth="1.8" {...base} />
      <circle cx="18" cy="9" r="2.5" stroke={color} strokeWidth="1.5" {...base} />
      <path d="M22 21c0-2.5-1.8-4.5-4-5" stroke={color} strokeWidth="1.5" {...base} />
    </Ico>
  );
}

export function IcoAcuerdos({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <path d="M7 11l3 3 7-7" stroke={color} strokeWidth="1.8" {...base} />
      <path d="M9 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9"
        stroke={color} strokeWidth="1.8" {...base} />
      <path d="M15 3h6v6" stroke={color} strokeWidth="1.8" {...base} />
    </Ico>
  );
}

export function IcoResumen({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <rect x="3" y="3" width="18" height="18" rx="3" stroke={color} strokeWidth="1.8" {...base} />
      <path d="M7 17l3-4 3 2 3-5" stroke={color} strokeWidth="1.8" {...base} />
      <circle cx="17" cy="7" r="2" stroke={color} strokeWidth="1.4" {...base} />
    </Ico>
  );
}

// ─── Estados y acciones ────────────────────────────────────────────────────

export function IcoCheck({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <path d="M5 12l5 5L19 7" stroke={color} strokeWidth="1.8" {...base} />
    </Ico>
  );
}

export function IcoEditar({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"
        stroke={color} strokeWidth="1.8" {...base} />
      <path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"
        stroke={color} strokeWidth="1.8" {...base} />
    </Ico>
  );
}

export function IcoStop({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <rect x="5" y="5" width="14" height="14" rx="2.5" stroke={color} strokeWidth="1.8" {...base} />
    </Ico>
  );
}

export function IcoCerrar({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <path d="M18 6L6 18M6 6l12 12" stroke={color} strokeWidth="1.8" {...base} />
    </Ico>
  );
}

// ─── Alertas ───────────────────────────────────────────────────────────────

export function IcoExito({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <circle cx="12" cy="12" r="9" stroke={color} strokeWidth="1.8" {...base} />
      <path d="M8 12l3 3 5-5" stroke={color} strokeWidth="1.8" {...base} />
    </Ico>
  );
}

export function IcoError({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <circle cx="12" cy="12" r="9" stroke={color} strokeWidth="1.8" {...base} />
      <path d="M12 8v5" stroke={color} strokeWidth="1.8" {...base} />
      <circle cx="12" cy="16" r="0.8" fill={color} />
    </Ico>
  );
}

export function IcoAtencion({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <path d="M10.3 4.2L2.5 18a2 2 0 0 0 1.7 3h15.6a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z"
        stroke={color} strokeWidth="1.8" {...base} />
      <path d="M12 9v5" stroke={color} strokeWidth="1.8" {...base} />
      <circle cx="12" cy="17" r="0.8" fill={color} />
    </Ico>
  );
}

export function IcoInfo({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <circle cx="12" cy="12" r="9" stroke={color} strokeWidth="1.8" {...base} />
      <path d="M12 11v6" stroke={color} strokeWidth="1.8" {...base} />
      <circle cx="12" cy="8" r="0.8" fill={color} />
    </Ico>
  );
}

// ─── Seguridad ─────────────────────────────────────────────────────────────

export function IcoEscudo({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <path d="M12 2l8 3.5v5.5C20 16 16.5 20.5 12 22 7.5 20.5 4 16 4 11V5.5L12 2z"
        stroke={color} strokeWidth="1.8" {...base} />
      <path d="M9 12l2 2 4-4" stroke={color} strokeWidth="1.8" {...base} />
    </Ico>
  );
}

export function IcoCandado({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <rect x="5" y="11" width="14" height="11" rx="2.5" stroke={color} strokeWidth="1.8" {...base} />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" stroke={color} strokeWidth="1.8" {...base} />
      <circle cx="12" cy="16" r="1.2" fill={color} />
    </Ico>
  );
}

export function IcoCampana({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <path d="M6 10a6 6 0 0 1 12 0c0 4 2 6 2 6H4s2-2 2-6z" stroke={color} strokeWidth="1.8" {...base} />
      <path d="M10 20a2 2 0 0 0 4 0" stroke={color} strokeWidth="1.8" {...base} />
    </Ico>
  );
}

// ─── Emocional / Especial ──────────────────────────────────────────────────

export function IcoCaritaFeliz({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <circle cx="12" cy="12" r="9" stroke={color} strokeWidth="1.8" {...base} />
      <path d="M8.5 15a5 5 0 0 0 7 0" stroke={color} strokeWidth="1.8" {...base} />
      <circle cx="9" cy="10" r="0.8" fill={color} />
      <circle cx="15" cy="10" r="0.8" fill={color} />
    </Ico>
  );
}

export function IcoCaritaTriste({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <circle cx="12" cy="12" r="9" stroke={color} strokeWidth="1.8" {...base} />
      <path d="M8.5 17a5 5 0 0 1 7 0" stroke={color} strokeWidth="1.8" {...base} />
      <circle cx="9" cy="10" r="0.8" fill={color} />
      <circle cx="15" cy="10" r="0.8" fill={color} />
    </Ico>
  );
}

export function IcoCorazon({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <path d="M12 21C12 21 3 14.5 3 8.5a4.5 4.5 0 0 1 9-.5 4.5 4.5 0 0 1 9 .5C21 14.5 12 21 12 21z"
        stroke={color} strokeWidth="1.8" {...base} />
    </Ico>
  );
}

export function IcoCelebracion({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <path d="M3 21l6-6M9 15L3 21" stroke={color} strokeWidth="1.8" {...base} />
      <path d="M9 3l1.5 4L15 5l-2 4.5L18 11l-4.5.5L15 16l-4-2.5L9 18l-.5-4.5L4 12l4-1.5L9 3z"
        stroke={color} strokeWidth="1.8" {...base} />
    </Ico>
  );
}

// ─── Contexto / Varios ─────────────────────────────────────────────────────

export function IcoContexto({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z"
        stroke={color} strokeWidth="1.8" {...base} />
      <path d="M14 2v6h6" stroke={color} strokeWidth="1.8" {...base} />
      <path d="M8 10h8M8 14h8M8 18h5" stroke={color} strokeWidth="1.4" {...base} />
    </Ico>
  );
}

export function IcoNino({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <circle cx="12" cy="6" r="4" stroke={color} strokeWidth="1.8" {...base} />
      <path d="M5 21c0-3.3 3.1-5.5 7-5.5s7 2.2 7 5.5" stroke={color} strokeWidth="1.8" {...base} />
      <path d="M9 13.5c-1.5 1-2 2.5-1.5 4" stroke={color} strokeWidth="1.3" strokeLinecap="round" {...base} />
      <path d="M15 13.5c1.5 1 2 2.5 1.5 4" stroke={color} strokeWidth="1.3" strokeLinecap="round" {...base} />
    </Ico>
  );
}

export function IcoUsuario({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <circle cx="12" cy="8" r="4" stroke={color} strokeWidth="1.8" {...base} />
      <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" stroke={color} strokeWidth="1.8" {...base} />
    </Ico>
  );
}

export function IcoEnviar({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <path d="M22 2L11 13" stroke={color} strokeWidth="1.8" {...base} />
      <path d="M22 2L15 22l-4-9-9-4 20-7z" stroke={color} strokeWidth="1.8" {...base} />
    </Ico>
  );
}

export function IcoReloj({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <circle cx="12" cy="12" r="9" stroke={color} strokeWidth="1.8" {...base} />
      <path d="M12 7v5l3 3" stroke={color} strokeWidth="1.8" {...base} />
    </Ico>
  );
}

export function IcoBuscar({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <circle cx="11" cy="11" r="7" stroke={color} strokeWidth="1.8" {...base} />
      <path d="M21 21l-4.5-4.5" stroke={color} strokeWidth="1.8" {...base} />
    </Ico>
  );
}

export function IcoAlerta({ size = 24, color = "currentColor", style }) {
  return (
    <Ico size={size} style={style}>
      <circle cx="12" cy="12" r="9" stroke={color} strokeWidth="1.8" {...base} />
      <path d="M12 8v5" stroke={color} strokeWidth="1.8" {...base} />
      <circle cx="12" cy="16.5" r="0.8" fill={color} />
    </Ico>
  );
}
