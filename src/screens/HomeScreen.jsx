import ModuleCard from "../components/ModuleCard";
import {
  IcoMensaje, IcoSalud, IcoEducacion, IcoAgenda, IcoDocumentos,
  IcoGastos, IcoContactos, IcoAcuerdos, IcoResumen,
  IcoMenu, IcoCampana, IcoEscudo, IcoCandado,
} from "../components/icons";

// ── Mini ilustración del héroe ────────────────────────────────────────────────

function IlustracionHero() {
  return (
    <svg viewBox="0 0 118 130" fill="none" xmlns="http://www.w3.org/2000/svg"
      style={{ width: 108, height: "auto", flexShrink: 0 }}>
      <ellipse cx="58" cy="82" rx="52" ry="40" fill="#D4E4F0" opacity="0.75"/>
      <circle cx="58" cy="60" r="36" fill="#F5D0A0"/>
      <circle cx="58" cy="60" r="36" stroke="#2D3A4A" strokeWidth="1.4" fill="none"/>
      <ellipse cx="23" cy="62" rx="7" ry="8.5" fill="#F5D0A0" stroke="#2D3A4A" strokeWidth="1.2"/>
      <ellipse cx="93" cy="62" rx="7" ry="8.5" fill="#F5D0A0" stroke="#2D3A4A" strokeWidth="1.2"/>
      <path d="M24 53 C26 26 42 20 58 20 C74 20 90 26 92 53 C88 32 72 26 58 26 C44 26 28 32 24 53 Z" fill="#2D3A4A"/>
      <path d="M53 21 C50 13 56 9 58 21" fill="#2D3A4A"/>
      <path d="M63 22 C63 14 69 11 67 23" fill="#2D3A4A"/>
      <circle cx="46" cy="58" r="4" fill="#2D3A4A"/>
      <circle cx="70" cy="58" r="4" fill="#2D3A4A"/>
      <circle cx="47.5" cy="56.5" r="1.5" fill="white"/>
      <circle cx="71.5" cy="56.5" r="1.5" fill="white"/>
      <path d="M44 74 Q58 86 72 74" stroke="#2D3A4A" strokeWidth="2" fill="none" strokeLinecap="round"/>
      <ellipse cx="34" cy="70" rx="9" ry="6" fill="#F0907A" opacity="0.35"/>
      <ellipse cx="82" cy="70" rx="9" ry="6" fill="#F0907A" opacity="0.35"/>
      <path d="M58 95 C56 93 45 85 41 79 C37 72 40 63 46 63 C51 63 55 69 58 73 C61 69 65 63 70 63 C76 63 79 72 75 79 C71 85 60 93 58 95 Z" fill="#7AAED6"/>
      <line x1="100" y1="118" x2="100" y2="72" stroke="#A0B890" strokeWidth="1.5" strokeLinecap="round"/>
      <path d="M100 100 C108 92 114 83 108 77 C102 83 100 95 100 100 Z" fill="#A0B890"/>
      <path d="M100 85 C92 77 86 68 92 62 C98 68 100 80 100 85 Z" fill="#A0B890" opacity="0.75"/>
    </svg>
  );
}

// ── Configuración de módulos ──────────────────────────────────────────────────

const MODULOS = [
  { id: "chat",       Icon: IcoMensaje,    bg: "#D4E4F0", iconColor: "#5080B0", titulo: "Chat", desc: "Comunicación mediada y segura." },
  { id: "salud",      Icon: IcoSalud,      bg: "#FFE4E4", iconColor: "#C05060", titulo: "Salud",           desc: "Historial médico, medicación y más." },
  { id: "educacion",  Icon: IcoEducacion,  bg: "#D4E4F0", iconColor: "#5080B0", titulo: "Educación",      desc: "Información escolar y eventos." },
  { id: "agenda",     Icon: IcoAgenda,     bg: "#E4EAFF", iconColor: "#5060C0", titulo: "Agenda",         desc: "Visitas, traslados y actividades." },
  { id: "documentos", Icon: IcoDocumentos, bg: "#FFF3E0", iconColor: "#B06030", titulo: "Documentos",     desc: "Archivos, certificados y autorizaciones." },
  { id: "gastos",     Icon: IcoGastos,     bg: "#D4E8C4", iconColor: "#4A8050", titulo: "Gastos",         desc: "Registrá y organizá los gastos." },
  { id: "contactos",  Icon: IcoContactos,  bg: "#D4E4F0", iconColor: "#5080B0", titulo: "Contactos",      desc: "Contactos importantes y de emergencia." },
  { id: "acuerdos",   Icon: IcoAcuerdos,   bg: "#D4E8C4", iconColor: "#4A8050", titulo: "Acuerdos",       desc: "Acuerdos, reglas y compromisos." },
  { id: "resumen",    Icon: IcoResumen,    bg: "#E4EAFF", iconColor: "#5060C0", titulo: "Resumen",        desc: "Actividad reciente e insights." },
];

// ── Componente principal ──────────────────────────────────────────────────────

export default function HomeScreen({ perfil, mostrarEncuesta, onNavegar, onCerrarSesion }) {
  const nombre = perfil?.nombrePropio || "Hola";
  const inicial = nombre[0]?.toUpperCase() || "?";
  const tieneMedida = !!perfil?.tieneMedidaRestriccion;

  return (
    <div style={{
      maxWidth: 520, margin: "0 auto",
      minHeight: "100vh",
      background: "#F1F3F6",
      fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
      overflowX: "hidden",
    }}>

      {/* ── Header ── */}
      <div style={{
        background: "#fff",
        padding: "12px 16px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
        position: "sticky",
        top: 0,
        zIndex: 10,
      }}>
        <button
          onClick={onCerrarSesion}
          style={{ background: "transparent", border: "none", cursor: "pointer", padding: 4, display: "flex", alignItems: "center" }}
          title="Cerrar sesión"
        >
          <IcoMenu size={22} color="#1B2D4A" />
        </button>

        <div style={{
          display: "flex", alignItems: "center", gap: 8,
          background: "#F1F3F6", borderRadius: 20, padding: "6px 12px",
        }}>
          <div style={{
            width: 28, height: 28, borderRadius: "50%",
            background: "#5080FF",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 12, fontWeight: 700, color: "#fff",
          }}>
            {inicial}
          </div>
          <span style={{ fontSize: 13, fontWeight: 600, color: "#1B2D4A" }}>{nombre}</span>
          <svg viewBox="0 0 10 6" width="10" height="6" fill="none">
            <path d="M1 1l4 4 4-4" stroke="#7A8594" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>

        <div style={{ position: "relative" }}>
          <button style={{ background: "transparent", border: "none", cursor: "pointer", padding: 4, display: "flex" }}>
            <IcoCampana size={22} color="#1B2D4A" />
          </button>
          <div style={{
            position: "absolute", top: 4, right: 4,
            width: 8, height: 8, borderRadius: "50%",
            background: "#5080FF", border: "1.5px solid #fff",
          }} />
        </div>
      </div>

      {/* ── Hero ── */}
      <div style={{ padding: "24px 20px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <div style={{ flex: 1 }}>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: "#1B2D4A", margin: "0 0 8px", lineHeight: 1.2 }}>
            Hola, {nombre}
          </h1>
          <p style={{ fontSize: 13, color: "#7A8594", lineHeight: 1.6, margin: 0 }}>
            Este es el espacio para organizarse y cuidar lo más importante.
          </p>
        </div>
        <IlustracionHero />
      </div>

      {/* ── Banner encuesta (día 7+) ── */}
      {mostrarEncuesta && (
        <div
          onClick={() => onNavegar("encuesta")}
          style={{
            margin: "0 16px 16px",
            background: "linear-gradient(135deg, #5080FF 0%, #7B6FE8 100%)",
            borderRadius: 14,
            padding: "16px 18px",
            display: "flex",
            alignItems: "center",
            gap: 14,
            cursor: "pointer",
            boxShadow: "0 2px 12px rgba(80,128,255,0.30)",
          }}
        >
          <div style={{ flex: 1 }}>
            <p style={{ fontSize: 13, fontWeight: 800, color: "#fff", margin: "0 0 3px", letterSpacing: -0.1 }}>¡Llegamos a los 7 días!</p>
            <p style={{ fontSize: 12.5, color: "rgba(255,255,255,0.85)", margin: 0, lineHeight: 1.4 }}>
              Tu opinión nos ayuda a mejorar. Son 5 minutos.
            </p>
          </div>
          <div style={{ background: "rgba(255,255,255,0.20)", borderRadius: 10, padding: "8px 14px", flexShrink: 0 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}>Completar →</span>
          </div>
        </div>
      )}

      {/* ── Banner medida judicial (solo si hay restricción activa) ── */}
      {tieneMedida && (
        <div
          onClick={() => onNavegar("medida")}
          style={{
            margin: "0 16px 16px",
            background: "#fff3f0",
            border: "1.5px solid #e08080",
            borderLeft: "4px solid #c0392b",
            borderRadius: 14,
            padding: "14px 16px",
            display: "flex",
            alignItems: "center",
            gap: 14,
            cursor: "pointer",
            boxShadow: "0 1px 6px rgba(0,0,0,0.06)",
          }}
        >
          <div style={{ width: 40, height: 40, borderRadius: "50%", background: "#fde0d8", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <IcoCandado size={20} color="#c0392b" />
          </div>
          <div style={{ flex: 1 }}>
            <p style={{ fontSize: 13, fontWeight: 700, color: "#c0392b", margin: "0 0 2px" }}>Medida de restricción vigente</p>
            <p style={{ fontSize: 11.5, color: "#7A8594", margin: 0, lineHeight: 1.4 }}>
              La app funciona en modo mediado. Tocá para informar si la medida cesó.
            </p>
          </div>
          <svg viewBox="0 0 8 14" width="8" height="14" fill="none">
            <path d="M1 1l6 6-6 6" stroke="#c0392b" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
      )}

      {/* ── Accesos rápidos ── */}
      <div style={{ padding: "4px 16px 24px" }}>
        <h2 style={{ fontSize: 17, fontWeight: 700, color: "#1B2D4A", margin: "0 0 14px" }}>
          Accesos rápidos
        </h2>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
          {MODULOS.map(m => (
            <ModuleCard
              key={m.id}
              Icon={m.Icon}
              bg={m.bg}
              iconColor={m.iconColor}
              titulo={m.titulo}
              desc={m.desc}
              onClick={() => onNavegar(m.id)}
            />
          ))}
        </div>
      </div>

      {/* ── Banner privacidad ── */}
      <div style={{
        margin: "0 16px 32px",
        background: "#fff",
        borderRadius: 14,
        padding: "14px 16px",
        display: "flex",
        alignItems: "center",
        gap: 14,
        boxShadow: "0 1px 8px rgba(0,0,0,0.06)",
        cursor: "pointer",
      }}>
        <div style={{
          width: 40, height: 40, borderRadius: "50%",
          background: "#D4E8C4",
          display: "flex", alignItems: "center", justifyContent: "center",
          flexShrink: 0,
        }}>
          <IcoEscudo size={20} color="#4A8050" />
        </div>
        <div style={{ flex: 1 }}>
          <p style={{ fontSize: 13, fontWeight: 700, color: "#1B2D4A", margin: "0 0 2px" }}>Privacidad y seguridad</p>
          <p style={{ fontSize: 11.5, color: "#7A8594", margin: 0, lineHeight: 1.4 }}>
            Tu información está protegida y solo la ven las personas autorizadas.
          </p>
        </div>
        <svg viewBox="0 0 8 14" width="8" height="14" fill="none">
          <path d="M1 1l6 6-6 6" stroke="#7A8594" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </div>

    </div>
  );
}
