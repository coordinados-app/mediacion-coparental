import { useState } from "react";
import { db } from "../firebase";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { IcoVolver, IcoCheck, IcoExito } from "../components/icons";

const BTN_PRIMARY = {
  width: "100%", padding: "14px", borderRadius: 14,
  background: "#5080FF", color: "#fff", border: "none",
  fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit",
};
const BTN_SECONDARY = {
  width: "100%", padding: "14px", borderRadius: 14,
  background: "transparent", color: "#5080FF",
  border: "1.5px solid #5080FF", fontSize: 15,
  cursor: "pointer", fontFamily: "inherit",
};

function Opcion({ label, selected, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        width: "100%", padding: "13px 16px", borderRadius: 12, textAlign: "left",
        border: selected ? "2px solid #5080FF" : "1.5px solid #e0e0e0",
        background: selected ? "#EAF1FF" : "#fff",
        fontSize: 14, fontWeight: selected ? 600 : 400,
        color: selected ? "#1B2D4A" : "#303030",
        cursor: "pointer", fontFamily: "inherit",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        marginBottom: 8,
      }}
    >
      {label}
      {selected && <IcoCheck size={16} color="#5080FF" />}
    </button>
  );
}

function CampoTexto({ value, onChange, placeholder, rows = 3, requerido = false }) {
  return (
    <textarea
      value={value}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder + (requerido ? "" : " (opcional)")}
      rows={rows}
      style={{
        width: "100%", padding: "12px 14px", borderRadius: 12,
        border: "1.5px solid #e0e0e0", fontSize: 14, resize: "none",
        outline: "none", fontFamily: "inherit", background: "#f9f9f9",
        boxSizing: "border-box", lineHeight: 1.5, color: "#303030",
      }}
    />
  );
}

function Pregunta({ numero, texto, children }) {
  return (
    <div style={{ marginBottom: 24 }}>
      <p style={{ fontSize: 14, color: "#7A8594", fontWeight: 600, margin: "0 0 4px" }}>Pregunta {numero}</p>
      <p style={{ fontSize: 15, color: "#1B2D4A", fontWeight: 600, lineHeight: 1.5, margin: "0 0 12px" }}>{texto}</p>
      {children}
    </div>
  );
}

const BLOQUES = [
  "Instalación y primer uso",
  "Uso diario",
  "Experiencia general",
  "Cierre",
];

export default function EncuestaFeedback({ usuario, perfilUsuario, onCompletada }) {
  const [bloque, setBloque] = useState(0);
  const [enviando, setEnviando] = useState(false);
  const [completada, setCompletada] = useState(false);
  const [error, setError] = useState("");

  // Bloque 1
  const [instalacion, setInstalacion] = useState("");
  const [dificultadDetalle, setDificultadDetalle] = useState("");
  const [otraParteConectada, setOtraParteConectada] = useState("");

  // Bloque 2
  const [frecuenciaUso, setFrecuenciaUso] = useState("");
  const [mensajesModificados, setMensajesModificados] = useState("");
  const [calidadModificacion, setCalidadModificacion] = useState("");
  const [bloqueadoInjusto, setBloqueadoInjusto] = useState("");
  const [bloqueadoDetalle, setBloqueadoDetalle] = useState("");

  // Bloque 3
  const [experienciaGeneral, setExperienciaGeneral] = useState("");
  const [ayudoComunicacion, setAyudoComunicacion] = useState("");
  const [errorTecnico, setErrorTecnico] = useState("");
  const [errorDetalle, setErrorDetalle] = useState("");

  // Bloque 4
  const [recomendaria, setRecomendaria] = useState("");
  const [loQueGusto, setLoQueGusto] = useState("");
  const [cambiaria, setCambiaria] = useState("");
  const [otro, setOtro] = useState("");

  function validarBloque() {
    if (bloque === 0 && (!instalacion || !otraParteConectada)) { setError("Respondé todas las preguntas obligatorias."); return false; }
    if (bloque === 1 && (!frecuenciaUso || !mensajesModificados || !calidadModificacion || !bloqueadoInjusto)) { setError("Respondé todas las preguntas obligatorias."); return false; }
    if (bloque === 2 && (!experienciaGeneral || !ayudoComunicacion || !errorTecnico)) { setError("Respondé todas las preguntas obligatorias."); return false; }
    if (bloque === 3 && (!recomendaria || !loQueGusto || !cambiaria)) { setError("Respondé las preguntas obligatorias."); return false; }
    return true;
  }

  function siguiente() {
    if (!validarBloque()) return;
    setError("");
    setBloque(b => b + 1);
    window.scrollTo(0, 0);
  }

  async function enviar() {
    if (!validarBloque()) return;
    setEnviando(true);
    setError("");
    try {
      await setDoc(doc(db, "encuestas", usuario.uid), {
        uid: usuario.uid,
        email: usuario.email,
        timestamp: serverTimestamp(),
        instalacion,
        dificultad_detalle: dificultadDetalle,
        otra_parte_conectada: otraParteConectada,
        frecuencia_uso: frecuenciaUso,
        mensajes_modificados: mensajesModificados,
        calidad_modificacion: calidadModificacion,
        bloqueado_injusto: bloqueadoInjusto,
        bloqueado_detalle: bloqueadoDetalle,
        experiencia_general: experienciaGeneral,
        ayudo_comunicacion: ayudoComunicacion,
        error_tecnico: errorTecnico,
        error_detalle: errorDetalle,
        recomendaria,
        lo_que_gusto: loQueGusto,
        cambiaria,
        otro,
      });
      await setDoc(doc(db, "usuarios", usuario.uid), { encuestaCompletada: true }, { merge: true });
      setCompletada(true);
    } catch {
      setError("Error al enviar. Verificá tu conexión e intentá de nuevo.");
    }
    setEnviando(false);
  }

  if (completada) {
    return (
      <div style={{ maxWidth: 520, margin: "0 auto", minHeight: "100vh", background: "#F1F3F6", fontFamily: "'Inter', system-ui, sans-serif", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "40px 24px", textAlign: "center" }}>
        <div style={{ width: 72, height: 72, borderRadius: "50%", background: "#D4E8C4", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 20 }}>
          <IcoExito size={36} color="#4A8050" />
        </div>
        <h1 style={{ fontSize: 22, fontWeight: 800, color: "#1B2D4A", margin: "0 0 12px" }}>¡Gracias por tu tiempo!</h1>
        <p style={{ fontSize: 15, color: "#7A8594", lineHeight: 1.6, margin: "0 0 32px" }}>
          Tu opinión nos ayuda a mejorar COOPAR para vos y para todas las familias que lo van a usar.
        </p>
        <button onClick={onCompletada} style={{ ...BTN_PRIMARY, maxWidth: 280 }}>
          Volver a la app
        </button>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 520, margin: "0 auto", minHeight: "100vh", background: "#F1F3F6", fontFamily: "'Inter', system-ui, sans-serif" }}>

      {/* Header */}
      <div style={{ background: "#fff", padding: "12px 16px", display: "flex", alignItems: "center", gap: 12, boxShadow: "0 1px 4px rgba(0,0,0,0.06)", position: "sticky", top: 0, zIndex: 10 }}>
        {bloque > 0 && (
          <button onClick={() => { setError(""); setBloque(b => b - 1); }} style={{ background: "transparent", border: "none", cursor: "pointer", padding: 4, display: "flex", alignItems: "center" }}>
            <IcoVolver size={22} color="#1B2D4A" />
          </button>
        )}
        <div style={{ flex: 1 }}>
          <p style={{ fontSize: 11, fontWeight: 600, color: "#7A8594", margin: "0 0 2px", textTransform: "uppercase", letterSpacing: 0.5 }}>Encuesta de experiencia</p>
          <p style={{ fontSize: 14, fontWeight: 700, color: "#1B2D4A", margin: 0 }}>{BLOQUES[bloque]}</p>
        </div>
        <span style={{ fontSize: 12, color: "#7A8594", fontWeight: 600 }}>{bloque + 1} / {BLOQUES.length}</span>
      </div>

      {/* Barra de progreso */}
      <div style={{ height: 3, background: "#e0e0e0" }}>
        <div style={{ height: "100%", background: "#5080FF", width: `${((bloque + 1) / BLOQUES.length) * 100}%`, transition: "width 0.3s ease" }} />
      </div>

      <div style={{ padding: "24px 20px 40px" }}>

        {/* ── BLOQUE 1: INSTALACIÓN ── */}
        {bloque === 0 && (
          <>
            <Pregunta numero={1} texto="¿Pudiste instalar y configurar la app sin problemas?">
              {[
                { v: "sin_dificultades", l: "Sí, sin dificultades" },
                { v: "dificultad_menor", l: "Tuve alguna dificultad menor" },
                { v: "complicado",       l: "Fue bastante complicado" },
                { v: "no_pude",          l: "No pude completarlo" },
              ].map(o => <Opcion key={o.v} label={o.l} selected={instalacion === o.v} onClick={() => setInstalacion(o.v)} />)}
            </Pregunta>

            <Pregunta numero={2} texto="Si tuviste alguna dificultad, contanos brevemente:">
              <CampoTexto value={dificultadDetalle} onChange={setDificultadDetalle} placeholder="Describí el problema" />
            </Pregunta>

            <Pregunta numero={3} texto="¿La otra parte se pudo conectar a tu sala?">
              {[
                { v: "si",           l: "Sí" },
                { v: "no",           l: "No" },
                { v: "no_intentamos", l: "Todavía no lo intentamos" },
              ].map(o => <Opcion key={o.v} label={o.l} selected={otraParteConectada === o.v} onClick={() => setOtraParteConectada(o.v)} />)}
            </Pregunta>
          </>
        )}

        {/* ── BLOQUE 2: USO DIARIO ── */}
        {bloque === 1 && (
          <>
            <Pregunta numero={4} texto="¿Cuántas veces aproximadamente usaste la app durante los 7 días?">
              {[
                { v: "1_3",     l: "1 a 3 veces" },
                { v: "4_7",     l: "4 a 7 veces" },
                { v: "mas_7",   l: "Más de 7 veces" },
                { v: "casi_no", l: "Casi no la usé" },
              ].map(o => <Opcion key={o.v} label={o.l} selected={frecuenciaUso === o.v} onClick={() => setFrecuenciaUso(o.v)} />)}
            </Pregunta>

            <Pregunta numero={5} texto="¿La app procesó o modificó algún mensaje tuyo antes de enviarlo?">
              {[
                { v: "si_varios", l: "Sí, varias veces" },
                { v: "si_alguno", l: "Sí, alguna vez" },
                { v: "no",        l: "No" },
                { v: "no_note",   l: "No lo noté" },
              ].map(o => <Opcion key={o.v} label={o.l} selected={mensajesModificados === o.v} onClick={() => setMensajesModificados(o.v)} />)}
            </Pregunta>

            <Pregunta numero={6} texto="Cuando la app modificó un mensaje, ¿cómo te pareció el cambio?">
              {[
                { v: "util",        l: "Útil, mejoró el mensaje" },
                { v: "neutro",      l: "Neutro, no cambió mucho" },
                { v: "innecesario", l: "Innecesario, prefería el original" },
                { v: "no_aplico",   l: "No me tocó ese caso" },
              ].map(o => <Opcion key={o.v} label={o.l} selected={calidadModificacion === o.v} onClick={() => setCalidadModificacion(o.v)} />)}
            </Pregunta>

            <Pregunta numero={7} texto="¿Hubo alguna vez que la app te impidió enviar un mensaje y sentiste que no debería haberlo hecho?">
              {[
                { v: "si", l: "Sí" },
                { v: "no", l: "No" },
              ].map(o => <Opcion key={o.v} label={o.l} selected={bloqueadoInjusto === o.v} onClick={() => setBloqueadoInjusto(o.v)} />)}
            </Pregunta>

            {bloqueadoInjusto === "si" && (
              <Pregunta numero="7b" texto="¿Qué pasó en ese caso?">
                <CampoTexto value={bloqueadoDetalle} onChange={setBloqueadoDetalle} placeholder="Contanos brevemente" />
              </Pregunta>
            )}
          </>
        )}

        {/* ── BLOQUE 3: EXPERIENCIA GENERAL ── */}
        {bloque === 2 && (
          <>
            <Pregunta numero={8} texto="¿Cómo describirías la experiencia general de uso?">
              {[
                { v: "muy_buena", l: "Muy buena" },
                { v: "buena",     l: "Buena" },
                { v: "regular",   l: "Regular" },
                { v: "mala",      l: "Mala" },
              ].map(o => <Opcion key={o.v} label={o.l} selected={experienciaGeneral === o.v} onClick={() => setExperienciaGeneral(o.v)} />)}
            </Pregunta>

            <Pregunta numero={9} texto="¿La app te ayudó a comunicarte de forma más tranquila o efectiva?">
              {[
                { v: "si_notablemente", l: "Sí, notablemente" },
                { v: "un_poco",         l: "Un poco" },
                { v: "no_cambio",       l: "No cambió nada" },
                { v: "empeoro",         l: "Empeoró la comunicación" },
              ].map(o => <Opcion key={o.v} label={o.l} selected={ayudoComunicacion === o.v} onClick={() => setAyudoComunicacion(o.v)} />)}
            </Pregunta>

            <Pregunta numero={10} texto="¿Notaste algún error técnico? (app cerrada, pantalla que no cargó, algo que no funcionó)">
              {[
                { v: "si", l: "Sí" },
                { v: "no", l: "No" },
              ].map(o => <Opcion key={o.v} label={o.l} selected={errorTecnico === o.v} onClick={() => setErrorTecnico(o.v)} />)}
            </Pregunta>

            {errorTecnico === "si" && (
              <Pregunta numero="10b" texto="Describí brevemente qué pasó:">
                <CampoTexto value={errorDetalle} onChange={setErrorDetalle} placeholder="Ej: la app se cerró sola al abrir acuerdos" />
              </Pregunta>
            )}
          </>
        )}

        {/* ── BLOQUE 4: CIERRE ── */}
        {bloque === 3 && (
          <>
            <Pregunta numero={11} texto="¿Recomendarías esta app a alguien en una situación similar a la tuya?">
              {[
                { v: "definitivamente_si",  l: "Definitivamente sí" },
                { v: "probablemente_si",    l: "Probablemente sí" },
                { v: "probablemente_no",    l: "Probablemente no" },
                { v: "definitivamente_no",  l: "Definitivamente no" },
              ].map(o => <Opcion key={o.v} label={o.l} selected={recomendaria === o.v} onClick={() => setRecomendaria(o.v)} />)}
            </Pregunta>

            <Pregunta numero={12} texto="¿Qué es lo que más te gustó de la app?">
              <CampoTexto value={loQueGusto} onChange={setLoQueGusto} placeholder="Lo que más valoraste" rows={4} requerido />
            </Pregunta>

            <Pregunta numero={13} texto="¿Qué cambiarías o agregarías?">
              <CampoTexto value={cambiaria} onChange={setCambiaria} placeholder="Sugerencias o mejoras" rows={4} requerido />
            </Pregunta>

            <Pregunta numero={14} texto="¿Algo más que quieras contarnos?">
              <CampoTexto value={otro} onChange={setOtro} placeholder="Cualquier otra cosa" rows={3} />
            </Pregunta>
          </>
        )}

        {/* Error */}
        {error && (
          <div style={{ background: "#fdf0ed", border: "1px solid #e08080", borderRadius: 10, padding: "10px 14px", marginBottom: 16 }}>
            <p style={{ fontSize: 13, color: "#c0392b", margin: 0 }}>{error}</p>
          </div>
        )}

        {/* Navegación */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 8 }}>
          {bloque < BLOQUES.length - 1 ? (
            <button onClick={siguiente} style={BTN_PRIMARY}>Siguiente →</button>
          ) : (
            <button onClick={enviar} disabled={enviando} style={{ ...BTN_PRIMARY, background: enviando ? "#aaa" : "#5080FF" }}>
              {enviando ? "Enviando…" : "Enviar respuestas"}
            </button>
          )}
        </div>

        <p style={{ fontSize: 12, color: "#B8C4D4", textAlign: "center", marginTop: 16, lineHeight: 1.5 }}>
          Tus respuestas son anónimas y solo se usan para mejorar la app.
        </p>
      </div>
    </div>
  );
}
