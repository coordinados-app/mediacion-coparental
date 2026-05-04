import {
  IcoSalud, IcoEducacion, IcoAgenda, IcoDocumentos,
  IcoGastos, IcoContactos, IcoAcuerdos, IcoResumen,
} from "../components/icons";

const ICONOS_MODULO = {
  salud: IcoSalud,
  educacion: IcoEducacion,
  agenda: IcoAgenda,
  documentos: IcoDocumentos,
  gastos: IcoGastos,
  contactos: IcoContactos,
  acuerdos: IcoAcuerdos,
  resumen: IcoResumen,
};

const CONFIGS = {
  salud: {
    titulo: "Salud",

    color: "#4A8050",
    bg: "#D4E8C4",
    desc: "Acá vas a poder registrar enfermedades, consultas médicas, medicamentos, alergias y vacunas de los chicos.",
    secciones: ["Enfermedades y síntomas", "Consultas médicas", "Medicamentos", "Alergias", "Vacunas"],
  },
  educacion: {
    titulo: "Educación",

    color: "#5080B0",
    bg: "#D4E4F0",
    desc: "Información del colegio, reuniones de padres, informes y eventos escolares.",
    secciones: ["Reuniones", "Informes", "Eventos escolares", "Contacto con el colegio"],
  },
  agenda: {
    titulo: "Agenda",

    color: "#5080B0",
    bg: "#D4E4F0",
    desc: "Visitas, traslados y actividades coordinadas entre los dos.",
    secciones: ["Visitas", "Traslados", "Actividades", "Próximos eventos"],
  },
  documentos: {
    titulo: "Documentos",

    color: "#5080B0",
    bg: "#D4E4F0",
    desc: "Documentos importantes como DNI, certificados médicos, autorizaciones y acuerdos.",
    secciones: ["Documentos de identidad", "Certificados", "Autorizaciones", "Acuerdos judiciales"],
  },
  gastos: {
    titulo: "Gastos",

    color: "#4A8050",
    bg: "#D4E8C4",
    desc: "Registrá y organizá los gastos compartidos relacionados con los chicos.",
    secciones: ["Gastos del mes", "Cuota alimentaria", "Gastos extraordinarios", "Historial"],
  },
  contactos: {
    titulo: "Contactos",

    color: "#5080B0",
    bg: "#D4E4F0",
    desc: "Médicos, colegio, familiares y contactos de emergencia de los chicos.",
    secciones: ["Médicos", "Colegio", "Familiares", "Emergencias"],
  },
  acuerdos: {
    titulo: "Acuerdos",

    color: "#4A8050",
    bg: "#D4E8C4",
    desc: "Los acuerdos alcanzados, reglas de convivencia coparental y compromisos registrados.",
    secciones: ["Acuerdos vigentes", "En proceso", "Historial"],
  },
  resumen: {
    titulo: "Resumen",

    color: "#5080B0",
    bg: "#D4E4F0",
    desc: "Un resumen de la actividad reciente, acuerdos y estado general de la comunicación.",
    secciones: ["Actividad reciente", "Estado de comunicación", "Acuerdos del mes"],
  },
};

export default function ScreenModulo({ modulo, perfil, onVolver }) {
  const config = CONFIGS[modulo] || {
    titulo: modulo,
    color: "#5080FF",
    bg: "#EAF1FF",
    desc: "Módulo en construcción.",
    secciones: [],
  };
  const IconModulo = ICONOS_MODULO[modulo] || null;

  return (
    <div style={{
      maxWidth: 520, margin: "0 auto",
      minHeight: "100vh",
      background: "#F1F3F6",
      fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
    }}>

      {/* Header */}
      <div style={{
        background: "#fff",
        padding: "12px 16px",
        display: "flex",
        alignItems: "center",
        gap: 12,
        boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
        position: "sticky", top: 0, zIndex: 10,
      }}>
        <button
          onClick={onVolver}
          style={{ background: "transparent", border: "none", cursor: "pointer", padding: "4px 8px 4px 0", display: "flex", alignItems: "center" }}
        >
          <svg viewBox="0 0 10 16" width="10" height="16" fill="none">
            <path d="M8 1L2 8l6 7" stroke="#1B2D4A" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        <h1 style={{ fontSize: 17, fontWeight: 700, color: "#1B2D4A", margin: 0, flex: 1 }}>
          {config.titulo}
        </h1>
      </div>

      {/* Hero del módulo */}
      <div style={{
        background: config.bg,
        margin: "16px 16px 0",
        borderRadius: 16,
        padding: "20px",
        display: "flex",
        alignItems: "center",
        gap: 16,
      }}>
        {IconModulo && (
          <div style={{ width: 56, height: 56, borderRadius: "50%", background: "rgba(255,255,255,0.6)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <IconModulo size={30} color={config.color} />
          </div>
        )}
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 700, color: "#1B2D4A", margin: "0 0 6px" }}>{config.titulo}</h2>
          <p style={{ fontSize: 13, color: "#5A6878", margin: 0, lineHeight: 1.5 }}>{config.desc}</p>
        </div>
      </div>

      {/* Secciones previstas */}
      <div style={{ padding: "20px 16px" }}>
        <p style={{ fontSize: 12, fontWeight: 600, color: "#7A8594", textTransform: "uppercase", letterSpacing: 0.5, margin: "0 0 12px" }}>
          Secciones
        </p>
        {config.secciones.map((s, i) => (
          <div key={i} style={{
            background: "#fff",
            borderRadius: 12,
            padding: "14px 16px",
            marginBottom: 8,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
          }}>
            <span style={{ fontSize: 14, color: "#1B2D4A" }}>{s}</span>
            <svg viewBox="0 0 8 14" width="8" height="14" fill="none">
              <path d="M1 1l6 6-6 6" stroke="#B8C4D4" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
        ))}
      </div>

      {/* Banner próximamente */}
      <div style={{
        margin: "0 16px 24px",
        background: "#EAF1FF",
        border: "1px solid #c0d4f0",
        borderRadius: 12,
        padding: "14px 16px",
        textAlign: "center",
      }}>
        <p style={{ fontSize: 13, color: "#5080FF", fontWeight: 600, margin: "0 0 4px" }}>Próximamente</p>
        <p style={{ fontSize: 12, color: "#7A8594", margin: 0, lineHeight: 1.5 }}>
          Este módulo está en desarrollo. Lo que conversás en el chat ya puede sugerir guardar información acá.
        </p>
      </div>

    </div>
  );
}
