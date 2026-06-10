import { useState, useEffect, useRef, lazy, Suspense } from "react";
import { useRegisterSW } from "virtual:pwa-register/react";
import { auth, db } from "./firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { collection, addDoc, onSnapshot, query, orderBy, serverTimestamp, doc, getDoc, setDoc, getDocs, updateDoc } from "firebase/firestore";
import { procesarMensaje, procesarRespuestaAsistente, generarSintesisAcuerdo, generarResumenContexto } from "./transformer";
import { iniciarAyudaEmpatica, continuarAyudaEmpatica, analizarLoopConversacional, generarMensajeUrgencia, iniciarAsistenciaLoop } from "./mediador";
import { inicializarNotificaciones } from "./notificaciones";
const Login = lazy(() => import("./Login"));
const LandingScreen = lazy(() => import("./LandingScreen"));
const Onboarding = lazy(() => import("./Onboarding"));
const Sala = lazy(() => import("./Sala"));
const Acuerdos = lazy(() => import("./Acuerdos"));
const ConfirmarAcuerdo = lazy(() => import("./ConfirmarAcuerdo"));
const CoordinacionRetiro = lazy(() => import("./CoordinacionRetiro"));
import VoiceRecorder from "./VoiceRecorder";
const HomeScreen = lazy(() => import("./screens/HomeScreen"));
const ScreenModulo = lazy(() => import("./screens/ScreenModulo"));
const MedidaJudicial = lazy(() => import("./screens/MedidaJudicial"));
const EncuestaFeedback = lazy(() => import("./screens/EncuestaFeedback"));
import {
  IcoAcuerdos, IcoMensajeMediado, IcoMensajeLeido, IcoAtencion,
  IcoContexto, IcoEditar, IcoMensaje, IcoEscudo, IcoCandado,
  IcoCaritaTriste, IcoCelebracion, IcoCorazon, IcoMicrofono,
  IcoInicio, IcoReloj, IcoBuscar,
} from "./components/icons";

function vibrar(patron) {
  navigator.vibrate?.(patron);
}

function elegir(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

const SUBTITULOS_ACUERDO = {
  calmo_con_hijo: [
    (h) => `Le dieron algo importante a ${h} hoy.`,
    (h) => `${h} no lo sabe todavía, pero esto importa.`,
    (h) => `Acaban de hacer algo que ${h} va a agradecer.`,
    (h) => `Esto es exactamente lo que ${h} necesita de los dos.`,
    (h) => `Hoy ${h} está un poco mejor gracias a esto.`,
  ],
  calmo_sin_hijo: [
    "Sus hijos están mejor por esto.",
    "Esto es lo que los chicos necesitan de los dos.",
    "Le dieron algo real a sus hijos hoy.",
    "Lo que más importa, resuelto.",
    "Acaban de hacer algo que vale.",
  ],
  tenso: [
    "Llegaron a un acuerdo. Eso no siempre es fácil.",
    "No fue el camino más fácil, pero llegaron.",
    "Se puede. Incluso cuando cuesta.",
    "Acordar cuando hay tensión es algo que no todo el mundo logra.",
    "Esto costó. Y valió la pena.",
  ],
  intenso: [
    "Eligieron diferente cuando no era sencillo. Eso es lo que importa.",
    "Podría no haber terminado así. Y terminó bien.",
    "Cuando más costaba, eligieron bien.",
    "Tomaron la decisión más difícil. La correcta.",
    "Esto habla bien de los dos, aunque no lo parezca.",
  ],
};

const LOGROS_EMPATICOS = [
  "Eso no fue fácil. Lo manejaste bien.",
  "Pudiste. Cuando más costaba, pudiste.",
  "No era el camino más cómodo. Lo elegiste igual.",
  "Lo que acabas de hacer requirió algo real.",
  "Difícil. Y lo resolviste.",
  "Eso toma más de lo que parece. Lo hiciste.",
];

function Avatar({ inicial, color, size = 36 }) {
  return (
    <div style={{ width: size, height: size, borderRadius: "50%", background: color, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: size * 0.38, flexShrink: 0, color: "#fff" }}>
      {inicial}
    </div>
  );
}

function BurbujaMensaje({ msg, usuarioActual, perfilUsuario, onPropuestaAcuerdo, ultimaLecturaOtra = 0 }) {
  const esMio = msg.autorId === usuarioActual.uid;
  const esAutomatico = msg.esAutomatico;
  const esUrgencia = msg.esUrgenciaLoop;
  const inicial = esMio ? usuarioActual.email[0].toUpperCase() : (perfilUsuario?.nombreOtra?.[0]?.toUpperCase() || "?");
  const fueTransformado = esMio && msg.original !== msg.transformado;
  const esPropuestaAcuerdo = msg.esPropuestaAcuerdo && !esMio;
  const esNotificacionCentral = msg.esModoMediadoActivado || msg.esSolicitudDirecto || msg.esModoDirectoActivado || msg.esSolicitudDirectoRechazada;
  const msgTs = msg.timestamp?.toMillis?.() ?? msg.timestamp?.toDate?.()?.getTime?.() ?? 0;
  const mensajeLeido = esMio && msgTs > 0 && ultimaLecturaOtra >= msgTs;
  if (esAutomatico && !esMio && !esNotificacionCentral) return null;

  if (esNotificacionCentral) {
    let bg, border, color, Icon;
    if (msg.esModoMediadoActivado)         { bg = "#FFF3E0"; border = "#FFCC80"; color = "#E65100"; Icon = IcoAtencion; }
    else if (msg.esModoDirectoActivado)    { bg = "#E8F5E9"; border = "#A5D6A7"; color = "#2E7D32"; Icon = IcoAcuerdos; }
    else if (msg.esSolicitudDirecto)       { bg = "#E3F2FD"; border = "#90CAF9"; color = "#1565C0"; Icon = IcoMensaje; }
    else                                   { bg = "#F5F5F5"; border = "#E0E0E0"; color = "#546E7A"; Icon = IcoMensaje; }
    return (
      <div style={{ textAlign: "center", padding: "6px 20px", margin: "8px 0" }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 7, background: bg, border: `1px solid ${border}`, borderRadius: 20, padding: "7px 16px", maxWidth: 360 }}>
          <Icon size={13} color={color} style={{ flexShrink: 0 }} />
          <p style={{ fontSize: 12, color, margin: 0, fontWeight: 600, lineHeight: 1.4, textAlign: "left" }}>{msg.transformado}</p>
        </div>
      </div>
    );
  }

  const bgBurbuja = esUrgencia ? "#FFF3E0" : esAutomatico ? "#FFFBEB" : esMio ? "#EAF1FF" : "#fff";
  const borderUrgencia = esUrgencia ? "1px solid #FFCC80" : undefined;

  return (
    <div style={{ display: "flex", flexDirection: esMio ? "row-reverse" : "row", alignItems: "flex-end", gap: 6, marginBottom: 4, padding: "0 12px" }}>
      {!esMio && <Avatar inicial={inicial} color="#5080FF" size={28} />}
      <div style={{ maxWidth: "75%", display: "flex", flexDirection: "column", alignItems: esMio ? "flex-end" : "flex-start" }}>
        <div style={{ background: bgBurbuja, border: borderUrgencia, padding: "8px 12px", borderRadius: esMio ? "12px 2px 12px 12px" : "2px 12px 12px 12px", boxShadow: "0 1px 2px rgba(0,0,0,0.10)" }}>
          {esUrgencia && (
            <p style={{ fontSize: 10, fontWeight: 700, color: "#E65100", textTransform: "uppercase", letterSpacing: 0.5, margin: "0 0 5px", display: "flex", alignItems: "center", gap: 4 }}>
              <IcoReloj size={11} color="#E65100" /> Solicitud de respuesta
            </p>
          )}
          <p style={{ fontSize: 15, color: "#1B2D4A", lineHeight: 1.5, margin: 0, fontStyle: esAutomatico ? "italic" : "normal", whiteSpace: "pre-wrap" }}>
            {msg.transformado}
          </p>
          {esPropuestaAcuerdo && (
            <button onClick={() => onPropuestaAcuerdo(msg)} style={{ marginTop: 8, width: "100%", padding: "8px", borderRadius: 12, background: "#5080FF", color: "#fff", border: "none", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
              <IcoAcuerdos size={14} color="#fff" style={{ marginRight: 6, verticalAlign: "middle" }} /> Responder a este acuerdo
            </button>
          )}
        </div>
        <div style={{ display: "flex", gap: 4, marginTop: 2, alignItems: "center", padding: "0 4px" }}>
          {esMio && msg.mediado && fueTransformado && (
            <span style={{ fontSize: 10, color: "#5080FF", fontStyle: "italic", display: "flex", alignItems: "center", gap: 2 }}><IcoMensajeMediado size={12} color="#5080FF" /> mediado</span>
          )}
          <span style={{ fontSize: 11, color: "#8696a0" }}>
            {msg.timestamp?.toDate?.()?.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" }) ?? ""}
          </span>
          {esMio && <IcoMensajeLeido size={14} color={mensajeLeido ? "#53bdeb" : "#aaaaaa"} />}
        </div>
        {esMio && fueTransformado && (
          <p style={{ fontSize: 11, color: "#8696a0", fontStyle: "italic", margin: "2px 4px 0", lineHeight: 1.4, textAlign: "right" }}>
            "{msg.original}"
          </p>
        )}
      </div>
    </div>
  );
}

function PantallaValidacion({ pendiente, onConfirmar, onEditar }) {
  const fueTransformado = pendiente.original !== pendiente.transformado;
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", zIndex: 100 }}>
      <div style={{ background: "#fff", borderRadius: "20px 20px 0 0", padding: "24px 20px 32px", width: "100%", maxWidth: 520, margin: "0 auto" }}>
        <div style={{ width: 36, height: 4, background: "#e0e0e0", borderRadius: 2, margin: "0 auto 20px" }} />
        <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 4, color: "#111" }}>Revisá tu mensaje</h3>
        <p style={{ fontSize: 13, color: "#8696a0", marginBottom: 16 }}>{fueTransformado ? "El asistente ajustó tu mensaje." : "Tu mensaje se enviará tal cual."}</p>
        <div style={{ background: "#f0f2f5", borderRadius: 10, padding: "12px 14px", marginBottom: 10 }}>
          <p style={{ fontSize: 11, fontWeight: 600, color: "#8696a0", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 5 }}>Lo que escribiste</p>
          <p style={{ fontSize: 14.5, color: "#303030", lineHeight: 1.5, margin: 0, whiteSpace: "pre-wrap" }}>{pendiente.original}</p>
        </div>
        {fueTransformado && (
          <div style={{ background: "#EAF1FF", borderRadius: 10, padding: "12px 14px", marginBottom: 16, border: "1px solid #c0d4f0" }}>
            <p style={{ fontSize: 11, fontWeight: 600, color: "#5080FF", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 5 }}>Cómo lo recibirá la otra parte</p>
            <p style={{ fontSize: 14.5, color: "#303030", lineHeight: 1.5, margin: 0, whiteSpace: "pre-wrap" }}>{pendiente.transformado}</p>
          </div>
        )}
        {fueTransformado && (
          <div style={{ display: "flex", alignItems: "center", gap: 8, background: "#FFF9C4", borderRadius: 8, padding: "8px 12px", marginBottom: 16 }}>
            <IcoAtencion size={15} color="#7a6000" />
            <p style={{ fontSize: 12, color: "#7a6000", margin: 0 }}>El asistente ajustó tu mensaje para facilitar la comunicación.</p>
          </div>
        )}
        <button onClick={onConfirmar} style={{ width: "100%", padding: "13px", borderRadius: 14, background: "#5080FF", color: "#fff", border: "none", fontSize: 15, fontWeight: 600, cursor: "pointer", marginBottom: 8 }}>Enviar ✓</button>
        <button onClick={onEditar} style={{ width: "100%", padding: "13px", borderRadius: 14, background: "transparent", color: "#5080FF", border: "1px solid #5080FF", fontSize: 15, cursor: "pointer" }}>Editar</button>
      </div>
    </div>
  );
}

function PantallaValidacionContexto({ resumen, onConfirmar, onEditar }) {
  const [texto, setTexto] = useState(resumen);
  const [editando, setEditando] = useState(false);
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", zIndex: 200 }}>
      <div style={{ background: "#fff", borderRadius: "20px 20px 0 0", padding: "24px 20px 32px", width: "100%", maxWidth: 520, margin: "0 auto", maxHeight: "80vh", overflowY: "auto" }}>
        <div style={{ width: 36, height: 4, background: "#e0e0e0", borderRadius: 2, margin: "0 auto 20px" }} />
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
          <div style={{ width: 36, height: 36, borderRadius: "50%", background: "#EAF1FF", display: "flex", alignItems: "center", justifyContent: "center" }}><IcoContexto size={18} color="#5080FF" /></div>
          <div>
            <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: "#5080FF" }}>Resumen del contexto</p>
            <p style={{ margin: 0, fontSize: 12, color: "#8696a0" }}>Revisá que esté bien. Podés editarlo si falta algo.</p>
          </div>
        </div>
        <div style={{ background: "#EAF1FF", border: "1px solid #c0d4f0", borderRadius: 10, padding: "12px 14px", marginBottom: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <p style={{ fontSize: 11, color: "#7A8594", margin: 0, textTransform: "uppercase", letterSpacing: 0.5, fontWeight: 600 }}>Tu contexto (solo vos lo ves)</p>
            <button onClick={() => setEditando(!editando)} style={{ fontSize: 11, color: "#5080FF", background: "transparent", border: "1px solid #5080FF", borderRadius: 10, padding: "2px 8px", cursor: "pointer", fontFamily: "inherit" }}>
              {editando ? "Listo" : <><IcoEditar size={11} color="#5080FF" style={{ verticalAlign: "middle", marginRight: 3 }} /> Editar</>}
            </button>
          </div>
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            rows={editando ? 8 : 5}
            readOnly={!editando}
            style={{ width: "100%", border: "none", outline: "none", fontSize: 13, background: editando ? "#fff" : "transparent", resize: editando ? "vertical" : "none", fontFamily: "inherit", lineHeight: 1.6, color: "#303030", boxSizing: "border-box", padding: editando ? "8px" : 0, borderRadius: editando ? 8 : 0 }}
          />
        </div>
        <p style={{ fontSize: 12, color: "#8696a0", marginBottom: 16, lineHeight: 1.5 }}>
          Este contexto me va a ayudar a asistirte mejor. Con el tiempo voy a necesitar preguntarte cada vez menos.
        </p>
        <button onClick={() => onConfirmar(texto)} style={{ width: "100%", padding: "13px", borderRadius: 14, background: "#5080FF", color: "#fff", border: "none", fontSize: 15, fontWeight: 600, cursor: "pointer", marginBottom: 8, fontFamily: "inherit" }}>
          Confirmar ✓
        </button>
        <button onClick={onEditar} style={{ width: "100%", padding: "12px", borderRadius: 24, background: "transparent", color: "#8696a0", border: "none", fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
          Descartar y continuar
        </button>
      </div>
    </div>
  );
}

function PantallaAsistente({ clasificacion, resultado, onResponder, onCancelar }) {
  const [respuesta, setRespuesta] = useState("");
  const [grabandoVoz, setGrabandoVoz] = useState(false);

  const colores = {
    asistir:        { bg: "#f1f8f2", border: "#c8e6c9", acento: "#2e7d32", texto: "#2e7d32", Icon: IcoMensaje },
    coordinar:      { bg: "#e8f4fd", border: "#bbdefb", acento: "#1565c0", texto: "#1565c0", Icon: IcoReloj },
    bloquear:       { bg: "#FFF8F5", border: "#ffcc80", acento: "#E65100", texto: "#e65100", Icon: IcoAtencion },
    pedir_contexto: { bg: "#fffdf0", border: "#ffe082", acento: "#f57f17", texto: "#f57f17", Icon: IcoBuscar },
  };
  const c = colores[clasificacion?.decision] || colores.asistir;

  return (
    <div style={{ margin: "0 12px 6px", padding: "12px 14px", background: c.bg, border: `1px solid ${c.border}`, borderLeft: `4px solid ${c.acento}`, borderRadius: 12 }}>
      {grabandoVoz && (
        <VoiceRecorder onTexto={(t) => { setRespuesta(t); setGrabandoVoz(false); }} onCerrar={() => setGrabandoVoz(false)} />
      )}
      <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
        <c.Icon size={16} color={c.texto} style={{ flexShrink: 0 }} />
        <div style={{ flex: 1 }}>
          {resultado?.apertura && (
            <p style={{ fontSize: 13, color: c.texto, lineHeight: 1.5, margin: "0 0 6px", fontStyle: "italic" }}>{resultado.apertura}</p>
          )}
          <p style={{ fontSize: 13, color: c.texto, lineHeight: 1.5, margin: "0 0 10px", fontWeight: 500 }}>{resultado?.pregunta}</p>
          <textarea
            value={respuesta}
            onChange={(e) => setRespuesta(e.target.value)}
            placeholder="Escribí tu respuesta..."
            rows={2}
            autoComplete="off"
            style={{ width: "100%", padding: "8px 12px", borderRadius: 10, border: `1px solid ${c.border}`, fontSize: 13, background: "#fff", outline: "none", boxSizing: "border-box", marginBottom: 8, resize: "none", fontFamily: "inherit", lineHeight: 1.4 }}
          />
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={() => setGrabandoVoz(true)}
              title="Grabar respuesta"
              style={{ padding: "8px 10px", borderRadius: 20, background: "transparent", border: `1px solid ${c.border}`, cursor: "pointer", display: "flex", alignItems: "center" }}
            >
              <IcoMicrofono size={14} color={c.texto} />
            </button>
            <button
              onClick={() => { if (respuesta.trim()) { onResponder(respuesta.trim()); setRespuesta(""); } }}
              disabled={!respuesta.trim()}
              style={{ flex: 1, padding: "8px", borderRadius: 20, background: respuesta.trim() ? c.texto : "#ddd", color: "#fff", border: "none", fontSize: 12, fontWeight: 600, cursor: respuesta.trim() ? "pointer" : "default", fontFamily: "inherit" }}
            >
              Continuar →
            </button>
            <button onClick={onCancelar} style={{ padding: "8px 12px", borderRadius: 20, background: "transparent", color: c.texto, border: `1px solid ${c.border}`, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>
              Cancelar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const AVISOS_BLOQUEO = [
  "Hay algo en este mensaje que podría lastimar más que ayudar. Vale la pena intentarlo de otra manera.",
  "Este tipo de mensajes suele empeorar las cosas, aunque no sea la intención.",
  "Lo que escribiste puede dificultar la comunicación. Hay una forma mejor de decirlo.",
  "Este mensaje tiene algo que puede generar más conflicto del que ya hay.",
  "Antes de que llegue al otro lado, vale pensarlo un poco más.",
];
function _elegirAvisoBloqueo() {
  return AVISOS_BLOQUEO[Math.floor(Math.random() * AVISOS_BLOQUEO.length)];
}

function getMensajesSinRespuesta(historial, uid) {
  const limite48h = Date.now() - 48 * 60 * 60 * 1000;
  const mensajes = [];
  for (let i = historial.length - 1; i >= 0; i--) {
    const m = historial[i];
    if (m.autorId === "sistema") continue;
    if (m.autorId !== uid) break;
    const ts = m.timestamp?.toDate?.()?.getTime?.() ?? 0;
    if (ts < limite48h) break;
    mensajes.unshift(m);
  }
  return mensajes;
}

function PantallaDirectoMedio({ original, resultado, onEnviarOriginal, onEnviarSugerencia, onCancelar }) {
  const [texto, setTexto] = useState(resultado.sugerencia || "");
  const [grabandoVoz, setGrabandoVoz] = useState(false);
  return (
    <div style={{ margin: "0 12px 6px", padding: "14px 16px", background: "#f1f8f2", border: "1px solid #c8e6c9", borderLeft: "4px solid #2e7d32", borderRadius: 12 }}>
      {grabandoVoz && (
        <VoiceRecorder onTexto={(t) => { setTexto(t); setGrabandoVoz(false); }} onCerrar={() => setGrabandoVoz(false)} />
      )}
      <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
        <IcoMensaje size={16} color="#2e7d32" style={{ flexShrink: 0, marginTop: 1 }} />
        <div style={{ flex: 1 }}>
          <p style={{ fontSize: 13, color: "#2e7d32", margin: "0 0 10px", lineHeight: 1.5 }}>{resultado.apertura}</p>
          <div style={{ background: "#f5f5f5", borderRadius: 8, padding: "8px 12px", marginBottom: 8, border: "1px solid #e0e0e0" }}>
            <p style={{ fontSize: 11, color: "#9e9e9e", margin: "0 0 4px", textTransform: "uppercase", letterSpacing: 0.5, fontWeight: 600 }}>Tu mensaje</p>
            <p style={{ fontSize: 13, color: "#616161", margin: 0, lineHeight: 1.5 }}>{original}</p>
          </div>
          <button
            onClick={onEnviarOriginal}
            style={{ width: "100%", padding: "8px", borderRadius: 20, background: "transparent", color: "#757575", border: "1px solid #e0e0e0", fontSize: 12, cursor: "pointer", fontFamily: "inherit", marginBottom: 10 }}
          >
            Enviar así igual
          </button>
          {resultado.sugerencia && (
            <>
              <p style={{ fontSize: 11, color: "#2e7d32", margin: "0 0 5px", fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5 }}>Versión alternativa</p>
              <textarea
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                rows={3}
                style={{ width: "100%", padding: "8px 12px", borderRadius: 10, border: "1px solid #c8e6c9", fontSize: 13, background: "#fff", outline: "none", boxSizing: "border-box", resize: "none", fontFamily: "inherit", lineHeight: 1.5, marginBottom: 8 }}
              />
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  onClick={() => setGrabandoVoz(true)}
                  title="Grabar versión alternativa"
                  style={{ padding: "9px 10px", borderRadius: 20, background: "transparent", border: "1px solid #c8e6c9", cursor: "pointer", display: "flex", alignItems: "center" }}
                >
                  <IcoMicrofono size={14} color="#2e7d32" />
                </button>
                <button
                  onClick={() => { if (texto.trim()) onEnviarSugerencia(texto.trim()); }}
                  disabled={!texto.trim()}
                  style={{ flex: 1, padding: "9px", borderRadius: 20, background: texto.trim() ? "#2e7d32" : "#ddd", color: "#fff", border: "none", fontSize: 13, fontWeight: 600, cursor: texto.trim() ? "pointer" : "default", fontFamily: "inherit" }}
                >
                  Enviar esta versión →
                </button>
                <button onClick={onCancelar} style={{ padding: "9px 14px", borderRadius: 20, background: "transparent", color: "#2e7d32", border: "1px solid #c8e6c9", fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>
                  Cancelar
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function PantallaBloqueo({ aviso, onEditar, onAyuda }) {
  return (
    <div style={{ margin: "0 12px 6px", padding: "14px 16px", background: "#FFF8F5", border: "1px solid #FFCC80", borderLeft: "4px solid #E65100", borderRadius: 12 }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
        <div style={{ width: 32, height: 32, borderRadius: "50%", background: "rgba(230,81,0,0.12)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <IcoAtencion size={16} color="#E65100" />
        </div>
        <div style={{ flex: 1 }}>
          <p style={{ fontSize: 13, color: "#E65100", fontWeight: 700, margin: "0 0 5px" }}>Este mensaje no puede enviarse</p>
          <p style={{ fontSize: 13, color: "#BF360C", lineHeight: 1.5, margin: "0 0 12px" }}>{aviso}</p>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={onEditar}
              style={{ flex: 1, padding: "9px", borderRadius: 20, background: "transparent", color: "#E65100", border: "1px solid #FF9800", fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}
            >
              Editar
            </button>
            <button
              onClick={onAyuda}
              style={{ flex: 1, padding: "9px", borderRadius: 20, background: "#E65100", color: "#fff", border: "none", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}
            >
              Necesito que me ayudes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function PantallaAyudaEmpatica({ estado, cargando, onResponder, onConfirmarPropuesta, onCancelar, onEnviarOriginal }) {
  const [respuesta, setRespuesta] = useState("");
  const [grabandoVoz, setGrabandoVoz] = useState(false);

  if (estado.propuesta) {
    return (
      <div style={{ margin: "0 12px 6px", padding: "16px 18px", background: "#FBE9E7", border: "1px solid #FFAB91", borderLeft: "4px solid #BF360C", borderRadius: 16 }}>
        {grabandoVoz && (
          <VoiceRecorder onTexto={(t) => { setRespuesta(t); setGrabandoVoz(false); }} onCerrar={() => setGrabandoVoz(false)} />
        )}
        <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
          <IcoCorazon size={16} color="#BF360C" style={{ flexShrink: 0, marginTop: 1 }} />
          <div style={{ flex: 1 }}>
            <p style={{ fontSize: 12, color: "#BF360C", fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5, margin: "0 0 8px" }}>Borrador del mensaje</p>
            <div style={{ background: "#fff", borderRadius: 8, padding: "10px 12px", border: "1px solid #FFAB91", marginBottom: 10 }}>
              <p style={{ fontSize: 14, color: "#303030", margin: 0, lineHeight: 1.5, whiteSpace: "pre-wrap" }}>{estado.propuesta}</p>
            </div>
            <p style={{ fontSize: 12, color: "#7B241C", margin: "0 0 10px", lineHeight: 1.5 }}>¿Te parece bien así? Podés usarlo tal cual o contarme qué cambiarías.</p>
            <button
              onClick={onConfirmarPropuesta}
              disabled={cargando}
              style={{ width: "100%", padding: "10px", borderRadius: 20, background: "#BF360C", color: "#fff", border: "none", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", marginBottom: 8 }}
            >
              Enviar este mensaje
            </button>
            {onEnviarOriginal && (
              <button
                onClick={onEnviarOriginal}
                disabled={cargando}
                style={{ width: "100%", padding: "9px", borderRadius: 20, background: "transparent", color: "#BF360C", border: "1px solid #FFAB91", fontSize: 13, cursor: "pointer", fontFamily: "inherit", marginBottom: 8 }}
              >
                Enviar mi mensaje original →
              </button>
            )}
            <textarea
              value={respuesta}
              onChange={(e) => setRespuesta(e.target.value)}
              placeholder="O contame qué cambiarías..."
              rows={2}
              autoComplete="off"
              style={{ width: "100%", padding: "8px 12px", borderRadius: 10, border: "1px solid #FFAB91", fontSize: 13, background: "#fff", outline: "none", boxSizing: "border-box", marginBottom: 8, resize: "none", fontFamily: "inherit", lineHeight: 1.4 }}
            />
            <div style={{ display: "flex", gap: 8 }}>
              <button
                onClick={() => setGrabandoVoz(true)}
                title="Grabar respuesta"
                style={{ padding: "9px 10px", borderRadius: 20, background: "transparent", border: "1px solid #FFAB91", cursor: "pointer", display: "flex", alignItems: "center" }}
              >
                <IcoMicrofono size={14} color="#BF360C" />
              </button>
              <button
                onClick={() => { if (respuesta.trim()) { onResponder(respuesta.trim()); setRespuesta(""); } }}
                disabled={!respuesta.trim() || cargando}
                style={{ flex: 1, padding: "9px", borderRadius: 20, background: respuesta.trim() && !cargando ? "#E65100" : "#ddd", color: "#fff", border: "none", fontSize: 13, cursor: respuesta.trim() && !cargando ? "pointer" : "default", fontFamily: "inherit" }}
              >
                {cargando ? "..." : "Cambiar algo →"}
              </button>
              <button
                onClick={onCancelar}
                style={{ padding: "9px 14px", borderRadius: 20, background: "transparent", color: "#BF360C", border: "1px solid #FFAB91", fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ margin: "0 12px 6px", padding: "16px 18px", background: "#FBE9E7", border: "1px solid #FFAB91", borderLeft: "4px solid #BF360C", borderRadius: 16 }}>
      {grabandoVoz && (
        <VoiceRecorder onTexto={(t) => { setRespuesta(t); setGrabandoVoz(false); }} onCerrar={() => setGrabandoVoz(false)} />
      )}
      <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
        <IcoCorazon size={16} color="#BF360C" style={{ flexShrink: 0, marginTop: 1 }} />
        <div style={{ flex: 1 }}>
          {estado.apertura && (
            <p style={{ fontSize: 13, color: "#BF360C", lineHeight: 1.5, margin: "0 0 6px", fontStyle: "italic" }}>{estado.apertura}</p>
          )}
          <p style={{ fontSize: 13, color: "#7B241C", lineHeight: 1.5, margin: "0 0 10px", fontWeight: 500 }}>{estado.pregunta}</p>
          <textarea
            value={respuesta}
            onChange={(e) => setRespuesta(e.target.value)}
            placeholder="Contame..."
            rows={2}
            autoFocus
            autoComplete="off"
            style={{ width: "100%", padding: "8px 12px", borderRadius: 10, border: "1px solid #FFAB91", fontSize: 13, background: "#fff", outline: "none", boxSizing: "border-box", marginBottom: 8, resize: "none", fontFamily: "inherit", lineHeight: 1.4 }}
          />
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={() => setGrabandoVoz(true)}
              title="Grabar respuesta"
              style={{ padding: "9px 10px", borderRadius: 20, background: "transparent", border: "1px solid #FFAB91", cursor: "pointer", display: "flex", alignItems: "center" }}
            >
              <IcoMicrofono size={14} color="#BF360C" />
            </button>
            <button
              onClick={() => { if (respuesta.trim()) { onResponder(respuesta.trim()); setRespuesta(""); } }}
              disabled={!respuesta.trim() || cargando}
              style={{ flex: 1, padding: "9px", borderRadius: 20, background: respuesta.trim() && !cargando ? "#BF360C" : "#ddd", color: "#fff", border: "none", fontSize: 13, fontWeight: 600, cursor: respuesta.trim() && !cargando ? "pointer" : "default", fontFamily: "inherit" }}
            >
              {cargando ? "..." : "Continuar →"}
            </button>
            <button
              onClick={onCancelar}
              style={{ padding: "9px 14px", borderRadius: 20, background: "transparent", color: "#BF360C", border: "1px solid #FFAB91", fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}
            >
              Cancelar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function PantallaLoop({ estado, onEnviarIgual, onGuardar, onPedirRespuesta, onAyuda }) {
  const analisis = estado.analisis;
  const esInsistencia = analisis?.tipo === "insistencia";

  if (esInsistencia) {
    return (
      <div style={{ margin: "0 12px 6px", padding: "14px 16px", background: "#FFFCF0", border: "1px solid #FFE082", borderLeft: "4px solid #F57F17", borderRadius: 12 }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
          <IcoReloj size={16} color="#F57F17" style={{ flexShrink: 0, marginTop: 1 }} />
          <div style={{ flex: 1 }}>
            <p style={{ fontSize: 13, color: "#E65100", fontWeight: 700, margin: "0 0 5px" }}>Parece que estás esperando respuesta sobre esto</p>
            <p style={{ fontSize: 13, color: "#795548", lineHeight: 1.5, margin: "0 0 12px" }}>{analisis.resumen}</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <button onClick={onPedirRespuesta} style={{ width: "100%", padding: "9px", borderRadius: 20, background: "#E65100", color: "#fff", border: "none", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
                Pedir que respondan →
              </button>
              <button onClick={onAyuda} style={{ width: "100%", padding: "9px", borderRadius: 20, background: "transparent", color: "#E65100", border: "1px solid #FFE082", fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
                Te ayudo a manejar la espera
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ margin: "0 12px 6px", padding: "14px 16px", background: "#F5F0FC", border: "1px solid #CE93D8", borderLeft: "4px solid #6A1B9A", borderRadius: 12 }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
        <IcoBuscar size={16} color="#6A1B9A" style={{ flexShrink: 0, marginTop: 1 }} />
        <div style={{ flex: 1 }}>
          <p style={{ fontSize: 13, color: "#4A148C", fontWeight: 700, margin: "0 0 5px" }}>Hay varios temas pendientes de respuesta</p>
          <p style={{ fontSize: 13, color: "#6A1B9A", lineHeight: 1.5, margin: "0 0 8px" }}>{analisis.resumen}</p>
          {analisis.temas?.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 10 }}>
              {analisis.temas.map((t, i) => (
                <span key={i} style={{ fontSize: 11, background: "rgba(106,27,154,0.1)", color: "#4A148C", padding: "2px 8px", borderRadius: 10, fontWeight: 600 }}>{t}</span>
              ))}
            </div>
          )}
          <p style={{ fontSize: 12, color: "#7B1FA2", margin: "0 0 12px", lineHeight: 1.5, fontStyle: "italic" }}>
            Tratar un tema a la vez facilita llegar a acuerdos concretos más rápido.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <button onClick={onGuardar} style={{ width: "100%", padding: "9px", borderRadius: 20, background: "#6A1B9A", color: "#fff", border: "none", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
              Guardar y elegir el más urgente
            </button>
            <button onClick={onEnviarIgual} style={{ width: "100%", padding: "8px", borderRadius: 20, background: "transparent", color: "#8696a0", border: "1px solid #ddd", fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>
              Enviar igual
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function PantallaSolicitudDirecto({ solicitud, usuarioActual, perfilUsuario, onAceptar, onRechazar, cargando }) {
  const esMiSolicitud = solicitud.uid === usuarioActual.uid;

  if (esMiSolicitud) {
    return (
      <div style={{ margin: "0 12px 6px", padding: "12px 16px", background: "#EDF6FF", border: "1px solid #90CAF9", borderLeft: "4px solid #1565C0", borderRadius: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <IcoReloj size={15} color="#1565C0" style={{ flexShrink: 0 }} />
          <p style={{ fontSize: 13, color: "#1565C0", margin: 0, lineHeight: 1.5 }}>
            Tu solicitud de pasar a modo directo está pendiente. Esperando que <strong>{perfilUsuario?.nombreOtra || "la otra parte"}</strong> acepte.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ margin: "0 12px 6px", padding: "14px 16px", background: "#EDF6FF", border: "1px solid #90CAF9", borderLeft: "4px solid #1565C0", borderRadius: 12 }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
        <IcoMensaje size={15} color="#1565C0" style={{ flexShrink: 0, marginTop: 1 }} />
        <div style={{ flex: 1 }}>
          <p style={{ fontSize: 13, color: "#0D47A1", fontWeight: 700, margin: "0 0 4px" }}>
            {solicitud.nombre || "La otra parte"} quiere pasar a modo directo
          </p>
          <p style={{ fontSize: 12, color: "#1565C0", margin: "0 0 12px", lineHeight: 1.5 }}>
            En modo directo los mensajes se envían sin mediación del asistente. Ambas partes tienen que estar de acuerdo.
          </p>
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={onAceptar} disabled={cargando} style={{ flex: 1, padding: "9px", borderRadius: 20, background: "#1565C0", color: "#fff", border: "none", fontSize: 13, fontWeight: 600, cursor: cargando ? "default" : "pointer", fontFamily: "inherit" }}>
              Aceptar
            </button>
            <button onClick={onRechazar} disabled={cargando} style={{ flex: 1, padding: "9px", borderRadius: 20, background: "transparent", color: "#1565C0", border: "1px solid #90CAF9", fontSize: 13, cursor: cargando ? "default" : "pointer", fontFamily: "inherit" }}>
              Rechazar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function PantallaConfirmarAccion({ accion, onConfirmar }) {
  return (
    <div style={{ margin: "0 12px 6px", padding: "12px 14px", background: "#FFF9C4", border: "1px solid #f0d080", borderRadius: 10 }}>
      <p style={{ fontSize: 13, color: "#7a6000", margin: "0 0 10px" }}>¿Querés incluir en el mensaje que vas a {accion}?</p>
      <div style={{ display: "flex", gap: 8 }}>
        <button onClick={() => onConfirmar(true)} style={{ flex: 1, padding: "8px", borderRadius: 12, background: "#5080FF", color: "#fff", border: "none", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>Sí, incluirlo</button>
        <button onClick={() => onConfirmar(false)} style={{ flex: 1, padding: "8px", borderRadius: 12, background: "transparent", color: "#5080FF", border: "1px solid #5080FF", fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>No, solo lo necesario</button>
      </div>
    </div>
  );
}

function ToastLogro({ mensaje }) {
  return (
    <div style={{
      position: "fixed", bottom: 90, left: "50%", transform: "translateX(-50%)",
      background: "rgba(20,30,50,0.93)", color: "#fff",
      padding: "12px 22px", borderRadius: 24,
      fontSize: 13, lineHeight: 1.5, textAlign: "center",
      zIndex: 500, maxWidth: 280,
      boxShadow: "0 4px 20px rgba(0,0,0,0.25)",
      animation: "fadeInUp 0.3s ease",
    }}>
      {mensaje}
    </div>
  );
}

function PantallaComunicacionCerrada({ onActivarMediado, nombreOtra }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "linear-gradient(160deg, #1a2340 0%, #2a1a1a 100%)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 400, flexDirection: "column", gap: 20, padding: 28 }}>
      <IcoCandado size={56} color="rgba(255,255,255,0.7)" />
      <h2 style={{ fontSize: 20, fontWeight: 800, color: "#fff", textAlign: "center", margin: 0 }}>
        La conversación está en pausa
        {nombreOtra ? ` con ${nombreOtra}` : ""}
      </h2>
      <p style={{ fontSize: 14, color: "rgba(255,255,255,0.65)", textAlign: "center", maxWidth: 300, lineHeight: 1.7, margin: 0 }}>
        Los mensajes no pudieron avanzar de forma constructiva en este momento. Eso no significa que no haya salida — a veces un espacio mediado ayuda a retomar el diálogo.
      </p>
      <button
        onClick={onActivarMediado}
        style={{ padding: "14px 32px", borderRadius: 24, background: "#5080FF", color: "#fff", border: "none", fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", marginTop: 4 }}
      >
        Continuar en modo mediado
      </button>
      <p style={{ fontSize: 11, color: "rgba(255,255,255,0.35)", textAlign: "center", margin: 0 }}>
        Ambas partes podrán seguir comunicándose con asistencia del sistema.
      </p>
    </div>
  );
}

function StatCard({ label, value, color }) {
  return (
    <div style={{ background: "#f5f7fa", borderRadius: 10, padding: "14px 10px", textAlign: "center" }}>
      <p style={{ fontSize: 26, fontWeight: 800, color: color || "#5080FF", margin: "0 0 4px" }}>{value}</p>
      <p style={{ fontSize: 11, color: "#8696a0", margin: 0, lineHeight: 1.3 }}>{label}</p>
    </div>
  );
}

function PantallaReporte({ salaId, usuario, perfilUsuario, historial, onCerrar }) {
  const [acuerdos, setAcuerdos] = useState([]);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    getDocs(collection(db, "salas", salaId, "acuerdos")).then(snap => {
      setAcuerdos(snap.docs.map(d => d.data()));
    }).catch(() => {});
  }, [salaId]);

  const misMensajes = historial.filter(m => m.autorId === usuario.uid && !m.esAutomatico).length;
  const susMensajes = historial.filter(m => m.autorId !== usuario.uid && m.autorId !== "sistema" && !m.esAutomatico).length;
  const mensajesMediados = historial.filter(m => m.autorId === usuario.uid && !m.esAutomatico && m.mediado && m.original !== m.transformado).length;
  const urgencias = historial.filter(m => m.esUrgenciaLoop).length;
  const revisiones = historial.filter(m => m.esRevisionAcuerdo).length;

  const fecha = new Date().toLocaleDateString("es-AR", { day: "2-digit", month: "long", year: "numeric" });
  const resumenTexto = `Reporte de comunicación coparental — ${fecha}\n\nMensajes míos: ${misMensajes}\nMensajes de ${perfilUsuario?.nombreOtra || "la otra parte"}: ${susMensajes}\nMensajes mediados: ${mensajesMediados}\nAcuerdos alcanzados: ${acuerdos.length}\nSolicitudes de respuesta: ${urgencias}\nRevisiones de acuerdo: ${revisiones}`;

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", zIndex: 200 }}>
      <div style={{ background: "#fff", borderRadius: "20px 20px 0 0", padding: "24px 20px 32px", width: "100%", maxWidth: 520, margin: "0 auto", maxHeight: "85vh", overflowY: "auto" }}>
        <div style={{ width: 36, height: 4, background: "#e0e0e0", borderRadius: 2, margin: "0 auto 20px" }} />
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 20 }}>
          <div>
            <p style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "#111" }}>Reporte de comunicación</p>
            <p style={{ margin: 0, fontSize: 12, color: "#8696a0" }}>{fecha}</p>
          </div>
          <button onClick={onCerrar} style={{ fontSize: 13, color: "#8696a0", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit" }}>Cerrar</button>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 20 }}>
          <StatCard label="Mis mensajes" value={misMensajes} color="#5080FF" />
          <StatCard label={`Mensajes de ${perfilUsuario?.nombreOtra || "la otra parte"}`} value={susMensajes} color="#5080FF" />
          <StatCard label="Mensajes mediados" value={mensajesMediados} color="#E65100" />
          <StatCard label="Acuerdos alcanzados" value={acuerdos.length} color="#2E7D32" />
          <StatCard label="Solicitudes de respuesta" value={urgencias} color="#F57F17" />
          <StatCard label="Revisiones de acuerdo" value={revisiones} color="#6A1B9A" />
        </div>
        <button
          onClick={() => {
            navigator.clipboard.writeText(resumenTexto).catch(() => {});
            setCopiado(true);
            setTimeout(() => setCopiado(false), 2000);
          }}
          style={{ width: "100%", padding: "13px", borderRadius: 14, background: copiado ? "#2E7D32" : "#5080FF", color: "#fff", border: "none", fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", transition: "background 0.2s" }}
        >
          {copiado ? "¡Copiado! ✓" : "Copiar resumen para compartir"}
        </button>
      </div>
    </div>
  );
}

function PantallaSinAcuerdo({ onCerrar }) {
  useEffect(() => { const t = setTimeout(onCerrar, 3000); return () => clearTimeout(t); }, []);
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(200, 80, 0, 0.95)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 300, flexDirection: "column", gap: 16 }}>
      <IcoCaritaTriste size={80} color="rgba(255,255,255,0.9)" />
      <h2 style={{ fontSize: 24, fontWeight: 800, color: "#fff", textAlign: "center", margin: 0 }}>No hay acuerdo</h2>
      <p style={{ fontSize: 15, color: "#ffe0cc", textAlign: "center", maxWidth: 280, lineHeight: 1.5 }}>Cada uno puede resolver según su criterio por ahora.</p>
    </div>
  );
}

export default function App() {
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_swUrl, r) {
      setInterval(() => r?.update(), 60 * 1000);
    },
  });

  const [usuario, setUsuario] = useState(null);
  const [cargandoAuth, setCargandoAuth] = useState(true);
  const [perfilUsuario, setPerfilUsuario] = useState(null);
  const [salaId, setSalaId] = useState(null);
  const [historial, setHistorial] = useState([]);
  const [borrador, setBorrador] = useState("");
  const [pendiente, setPendiente] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [modoMediado, setModoMediado] = useState(true);
  const [estadoAsistente, setEstadoAsistente] = useState(null);
  const [clasificacionActual, setClasificacionActual] = useState(null);
  const [historialAsistencia, setHistorialAsistencia] = useState([]);
  const [mensajeOriginalAsistente, setMensajeOriginalAsistente] = useState(null);
  const [accionPendiente, setAccionPendiente] = useState(null);
  const [estadoBloqueo, setEstadoBloqueo] = useState(null);
  const [estadoAyudaEmpatica, setEstadoAyudaEmpatica] = useState(null);
  const [historialEmpatico, setHistorialEmpatico] = useState([]);
  const [estadoDirectoMedio, setEstadoDirectoMedio] = useState(null);
  const [estadoLoop, setEstadoLoop] = useState(null);
  const [textoOriginalLoop, setTextoOriginalLoop] = useState(null);
  const saltarLoopRef = useRef(false);
  const contadorCargadoRef = useRef(false);
  const tensionSesionRef = useRef(0);
  const mensajesLimpiosRef = useRef(0);
  const [solicitudDirectoPendiente, setSolicitudDirectoPendiente] = useState(null);
  const [comunicacionCerrada, setComunicacionCerrada] = useState(false);
  const [contadorAgresivo, setContadorAgresivo] = useState(0);
  const [mostrarReporte, setMostrarReporte] = useState(false);
  const [ultimaLecturaOtra, setUltimaLecturaOtra] = useState(0);
  const [comunicacionTransquila, setComunicacionTransquila] = useState(false);
  const [mostrarLogro, setMostrarLogro] = useState(null);
  const [mostrarAcuerdos, setMostrarAcuerdos] = useState(false);
  const [propuestaAcuerdo, setPropuestaAcuerdo] = useState(null);
  const [mostrarSinAcuerdo, setMostrarSinAcuerdo] = useState(false);
  const [mostrarCelebracion, setMostrarCelebracion] = useState(null);
  const [contextoSala, setContextoSala] = useState("");
  const [contextoPropio, setContextoPropio] = useState("");
  const [resumenPendiente, setResumenPendiente] = useState(null);
  const [modoActual, setModoActual] = useState("standard");
  const [codigoInvitacion] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("codigo") || localStorage.getItem("codigoInvitacion") || "";
  });
  const [loginVisible, setLoginVisible] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return !!params.get("codigo");
  });
  const [mostrarCoordinacion, setMostrarCoordinacion] = useState(false);
  const [confirmarCoordinacion, setConfirmarCoordinacion] = useState(false);
  const [bienvenidaDirectaVista, setBienvenidaDirectaVista] = useState(() => !!localStorage.getItem("coopar_bienvenida_directa"));
  const [mostrarGrabador, setMostrarGrabador] = useState(false);
  const [pantallaActual, setPantallaActual] = useState("home");
  const [errorEnvio, setErrorEnvio] = useState(null);
  const chatRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setUsuario(user);
      if (user) {
        const perfil = await getDoc(doc(db, "usuarios", user.uid));
        if (perfil.exists()) {
          const data = perfil.data();
          if (!data.primeraUso) {
            updateDoc(doc(db, "usuarios", user.uid), { primeraUso: serverTimestamp() }).catch(() => {});
          }
          setPerfilUsuario(data);
          setModoMediado(data.tieneMedidaRestriccion ? true : data.modoMediado);
          if (data.salaId) setSalaId(data.salaId);
        } else {
          setPerfilUsuario(null);
        }
      }
      setCargandoAuth(false);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!usuario || !salaId) return;
    const q = query(collection(db, "salas", salaId, "mensajes"), orderBy("timestamp", "asc"));
    const unsub = onSnapshot(q, (snap) => {
      const mensajes = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setHistorial(mensajes);
      updateDoc(doc(db, "salas", salaId), { [`ultimaLectura.${usuario.uid}`]: serverTimestamp() }).catch(() => {});
      const ultimo = mensajes[mensajes.length - 1];
      if (ultimo?.esAcuerdoConfirmado && ultimo?.autorId === "sistema") {
        vibrar([30, 40, 80]);
        const tono = tensionSesionRef.current;
        const nombreHijos = perfilUsuario?.nombreHijos;
        let subtitulo;
        if (tono === 0) {
          subtitulo = nombreHijos
            ? elegir(SUBTITULOS_ACUERDO.calmo_con_hijo)(nombreHijos)
            : elegir(SUBTITULOS_ACUERDO.calmo_sin_hijo);
        } else if (tono === 1) {
          subtitulo = elegir(SUBTITULOS_ACUERDO.tenso);
        } else {
          subtitulo = elegir(SUBTITULOS_ACUERDO.intenso);
        }
        setMostrarCelebracion({ texto: ultimo.transformado, subtitulo });
      }
      if (ultimo?.esNoAcuerdo && ultimo?.autorId === "sistema") {
        setMostrarSinAcuerdo(true);
      }
      setTimeout(() => chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight, behavior: "smooth" }), 100);
    });
    return unsub;
  }, [usuario, salaId]);

  useEffect(() => {
    if (!usuario || !salaId) return;
    inicializarNotificaciones(usuario.uid);
  }, [usuario, salaId]);

  useEffect(() => {
    if (!salaId || !usuario) return;
    const unsub = onSnapshot(doc(db, "salas", salaId), (snap) => {
      if (!snap.exists()) return;
      const data = snap.data();
      if (data.modoMediadoGlobal === true) {
        setModoMediado(prev => { if (!prev) vibrar([40, 60, 40]); return true; });
      } else if (data.modoMediadoGlobal === false) {
        if (!perfilUsuario?.tieneMedidaRestriccion) setModoMediado(false);
      }
      const solicitud = data.solicitudDirecto || null;
      if (solicitud && solicitud.uid !== usuario.uid) vibrar([60]);
      setSolicitudDirectoPendiente(solicitud);
      setComunicacionCerrada(!!data.comunicacionCerrada);
      const lectura = data.ultimaLectura || {};
      const otroUid = Object.keys(lectura).find(u => u !== usuario.uid);
      if (otroUid) setUltimaLecturaOtra(lectura[otroUid]?.toMillis?.() ?? 0);
    });
    return unsub;
  }, [salaId, usuario]);

  useEffect(() => {
    if (!salaId || !usuario) return;
    const sincronizarNombreOtra = async () => {
      try {
        const salaSnap = await getDoc(doc(db, "salas", salaId));
        if (salaSnap.exists()) {
          const nombres = salaSnap.data().nombres || {};
          const otroUid = Object.keys(nombres).find(uid => uid !== usuario.uid);
          if (otroUid && nombres[otroUid]) {
            setPerfilUsuario(prev => prev ? { ...prev, nombreOtra: nombres[otroUid] } : prev);
          }
        }
      } catch {}
    };
    sincronizarNombreOtra();
  }, [salaId, usuario]);

  useEffect(() => {
    if (!salaId || !usuario) return;
    getDoc(doc(db, "salas", salaId)).then(snap => {
      if (snap.exists()) {
        const counter = snap.data().contadoresAgresivos?.[usuario.uid] ?? 0;
        setContadorAgresivo(counter);
        contadorCargadoRef.current = true;
      }
    }).catch(() => {});
  }, [salaId, usuario]);

  useEffect(() => {
    if (!salaId || !usuario || !contadorCargadoRef.current) return;
    setDoc(doc(db, "salas", salaId), { contadoresAgresivos: { [usuario.uid]: contadorAgresivo } }, { merge: true }).catch(() => {});
  }, [contadorAgresivo]);

  useEffect(() => {
    if (!salaId || !usuario) return;
    const cargarContexto = async () => {
      try {
        const contextoPropio_ = await getDoc(doc(db, "salas", salaId, "contexto", usuario.uid));
        const textoPropio = contextoPropio_.exists() ? contextoPropio_.data().texto || "" : "";
        const contextoCompartido = await getDoc(doc(db, "salas", salaId, "contexto", "compartido"));
        const textoCompartido = contextoCompartido.exists() ? contextoCompartido.data().texto || "" : "";
        setContextoSala(textoCompartido || textoPropio);
        setContextoPropio(textoPropio);
      } catch (e) { console.log("Sin contexto previo"); }
    };
    cargarContexto();
  }, [salaId, usuario]);

  async function handleToggleModo() {
    if (tieneMedida) return;
    const nombre = perfilUsuario?.nombrePropio || "Una de las partes";
    if (!modoMediado) {
      // Directo → Mediado: cambio inmediato, aviso a ambas partes
      setModoMediado(true);
      await setDoc(doc(db, "salas", salaId), { modoMediadoGlobal: true, solicitudDirecto: null }, { merge: true });
      await addDoc(collection(db, "salas", salaId, "mensajes"), {
        autorId: "sistema", autorEmail: "sistema",
        original: `${nombre} activó el modo mediado. Los mensajes de ambas partes serán procesados por el asistente a partir de ahora.`,
        transformado: `${nombre} activó el modo mediado. Los mensajes de ambas partes serán procesados por el asistente a partir de ahora.`,
        mediado: true, esAutomatico: true, esModoMediadoActivado: true,
        timestamp: serverTimestamp(),
      });
    } else {
      // Mediado → Directo: enviar solicitud, necesita aceptación de la otra parte
      if (solicitudDirectoPendiente?.uid === usuario.uid) return; // ya hay solicitud mía pendiente
      await setDoc(doc(db, "salas", salaId), {
        solicitudDirecto: { uid: usuario.uid, nombre },
      }, { merge: true });
      await addDoc(collection(db, "salas", salaId, "mensajes"), {
        autorId: "sistema", autorEmail: "sistema",
        original: `${nombre} solicita pasar al modo directo. La otra parte debe aceptar para que el cambio sea efectivo.`,
        transformado: `${nombre} solicita pasar al modo directo. La otra parte debe aceptar para que el cambio sea efectivo.`,
        mediado: true, esAutomatico: true, esSolicitudDirecto: true,
        timestamp: serverTimestamp(),
      });
    }
  }

  async function handleAceptarDirecto() {
    const nombre = perfilUsuario?.nombrePropio || "La otra parte";
    await setDoc(doc(db, "salas", salaId), { modoMediadoGlobal: false, solicitudDirecto: null }, { merge: true });
    await addDoc(collection(db, "salas", salaId, "mensajes"), {
      autorId: "sistema", autorEmail: "sistema",
      original: `${nombre} aceptó pasar al modo directo. A partir de ahora los mensajes se envían sin mediación del asistente.`,
      transformado: `${nombre} aceptó pasar al modo directo. A partir de ahora los mensajes se envían sin mediación del asistente.`,
      mediado: true, esAutomatico: true, esModoDirectoActivado: true,
      timestamp: serverTimestamp(),
    });
  }

  async function handleRechazarDirecto() {
    const nombre = perfilUsuario?.nombrePropio || "La otra parte";
    await setDoc(doc(db, "salas", salaId), { solicitudDirecto: null }, { merge: true });
    await addDoc(collection(db, "salas", salaId, "mensajes"), {
      autorId: "sistema", autorEmail: "sistema",
      original: `${nombre} prefiere continuar en modo mediado. La comunicación seguirá siendo asistida.`,
      transformado: `${nombre} prefiere continuar en modo mediado. La comunicación seguirá siendo asistida.`,
      mediado: true, esAutomatico: true, esSolicitudDirectoRechazada: true,
      timestamp: serverTimestamp(),
    });
  }

  async function guardarContexto(nuevoTexto) {
    if (!salaId || !nuevoTexto || !usuario) return;
    try {
      await setDoc(doc(db, "salas", salaId, "contexto", usuario.uid), {
        texto: nuevoTexto, actualizadoEn: serverTimestamp(),
      });
      setContextoPropio(nuevoTexto);
      const contextoCompartido = await getDoc(doc(db, "salas", salaId, "contexto", "compartido"));
      const textoActual = contextoCompartido.exists() ? contextoCompartido.data().texto || "" : "";
      let textoActualizado = textoActual
        ? `${textoActual}\n\n[${perfilUsuario?.nombrePropio || "una parte"}]: ${nuevoTexto}`
        : `[${perfilUsuario?.nombrePropio || "una parte"}]: ${nuevoTexto}`;
      if (textoActualizado.length > 2500) {
        textoActualizado = "[resumen previo...]\n" + textoActualizado.slice(-2500);
      }
      await setDoc(doc(db, "salas", salaId, "contexto", "compartido"), {
        texto: textoActualizado, actualizadoEn: serverTimestamp(),
      });
      setContextoSala(textoActualizado);
    } catch (e) { console.error("Error guardando contexto:", e); }
  }

  async function actualizarContexto(contextoNuevo) {
    if (!contextoNuevo) return;
    const resumenActualizado = await generarResumenContexto(contextoSala, contextoNuevo, perfilUsuario);
    setResumenPendiente(resumenActualizado);
  }

  async function enviarMensaje(original, transformado, esAutomatico = false, esPropuestaAcuerdo = false) {
    if (!salaId) return;
    await addDoc(collection(db, "salas", salaId, "mensajes"), {
      autorId: esAutomatico ? "sistema" : usuario.uid,
      autorEmail: esAutomatico ? "sistema" : usuario.email,
      original, transformado, mediado: true, esAutomatico, esPropuestaAcuerdo,
      timestamp: serverTimestamp(),
    });
  }

  async function guardarLog(input, clasificacion, overrideAplicado, resultado, accionUsuario) {
    if (!salaId) return;
    try {
      await addDoc(collection(db, "salas", salaId, "logs"), {
        timestamp: serverTimestamp(),
        input_clasificador: { mensaje: input, emisor: perfilUsuario?.nombrePropio },
        output_clasificador: clasificacion,
        override_aplicado: overrideAplicado || null,
        output_mediador: resultado,
        accion_usuario: accionUsuario,
      });
    } catch (e) { console.error("Error guardando log:", e); }
  }

  async function cerrarComunicacion() {
    vibrar([200, 100, 200]);
    if (salaId) {
      await addDoc(collection(db, "salas", salaId, "mensajes"), {
        autorId: "sistema", autorEmail: "sistema",
        original: "Por el momento no fue posible establecer comunicación efectiva.",
        transformado: "Por el momento no fue posible establecer comunicación efectiva.",
        mediado: true, esAutomatico: true, timestamp: serverTimestamp(),
      });
      await setDoc(doc(db, "salas", salaId), { comunicacionCerrada: true }, { merge: true });
    }
    setEstadoAsistente(null);
    setEstadoBloqueo(null);
    setEstadoDirectoMedio(null);
    setEstadoAyudaEmpatica(null);
    setHistorialEmpatico([]);
    setEstadoLoop(null);
    setTextoOriginalLoop(null);
    setBorrador("");
    setHistorialAsistencia([]);
    setMensajeOriginalAsistente(null);
    setClasificacionActual(null);
  }

  async function handleActivarModoDesdeBloqueo() {
    const nombre = perfilUsuario?.nombrePropio || "Una de las partes";
    await setDoc(doc(db, "salas", salaId), {
      comunicacionCerrada: false,
      modoMediadoGlobal: true,
      solicitudDirecto: null,
      contadoresAgresivos: { [usuario.uid]: 0 },
    }, { merge: true });
    setContadorAgresivo(0);
    contadorCargadoRef.current = true;
    await addDoc(collection(db, "salas", salaId, "mensajes"), {
      autorId: "sistema", autorEmail: "sistema",
      original: `${nombre} eligió continuar en modo mediado. La comunicación está activa nuevamente.`,
      transformado: `${nombre} eligió continuar en modo mediado. La comunicación está activa nuevamente.`,
      mediado: true, esAutomatico: true, esModoMediadoActivado: true,
      timestamp: serverTimestamp(),
    });
  }

  function registrarEnvioLimpio() {
    mensajesLimpiosRef.current += 1;
    if (mensajesLimpiosRef.current >= 5) setComunicacionTransquila(true);
  }

  function registrarIntervencion() {
    tensionSesionRef.current += 1;
    mensajesLimpiosRef.current = 0;
    setComunicacionTransquila(false);
  }

  async function _ejecutarPipeline(textoBorrador, { skipDecisions = [] } = {}) {
    setCargando(true);
    try {
      // Loop detection — skip if user explicitly chose to send anyway
      if (!saltarLoopRef.current) {
        const sinRespuesta = getMensajesSinRespuesta(historial, usuario.uid);
        if (sinRespuesta.length >= 3) {
          const analisis = await analizarLoopConversacional(sinRespuesta, perfilUsuario);
          if (analisis.tipo !== "ok") {
            setEstadoLoop({ textoBorrador, analisis });
            return true;
          }
        }
      }
      saltarLoopRef.current = false;

      const historialConAgente = historial.map(m => ({ ...m, esMio: m.autorId === usuario?.uid }));
      const { clasificacion, resultado, overrideAplicado, nivelDirecto } = await procesarMensaje(
        textoBorrador, historialConAgente, perfilUsuario, historialAsistencia, contextoSala, modoActual, modoMediado
      );

      if (clasificacion.mode !== modoActual) setModoActual(clasificacion.mode);
      if (resultado.contextoNuevo) await actualizarContexto(resultado.contextoNuevo);

      let huboIntervencion = false;

      // ── Modo Directo: routing por nivel_directo ──
      if (!modoMediado && nivelDirecto !== null) {
        if (nivelDirecto === "ninguno") {
          await enviarMensaje(textoBorrador, textoBorrador);
          await guardarLog(textoBorrador, clasificacion, overrideAplicado, resultado, "envio_directo");
          setContadorAgresivo(0);
          setHistorialAsistencia([]);
          registrarEnvioLimpio();

        } else if (nivelDirecto === "leve") {
          const textoCorregido = resultado.mensajeTransformado || textoBorrador;
          await enviarMensaje(textoBorrador, textoCorregido);
          await guardarLog(textoBorrador, clasificacion, overrideAplicado, resultado, "envio_leve_corregido");
          setContadorAgresivo(0);
          setHistorialAsistencia([]);
          registrarEnvioLimpio();

        } else if (nivelDirecto === "medio" || nivelDirecto === "intenso") {
          huboIntervencion = true;
          if (nivelDirecto === "intenso") {
            const nuevoContador = contadorAgresivo + 1;
            setContadorAgresivo(nuevoContador);
            if (nuevoContador >= 3) { await cerrarComunicacion(); return; }
            vibrar([100, 50, 100]);
            registrarIntervencion();
            setEstadoBloqueo({ aviso: _elegirAvisoBloqueo() });
            setMensajeOriginalAsistente(textoBorrador);
          } else {
            setEstadoDirectoMedio({ original: textoBorrador, resultado });
            setMensajeOriginalAsistente(textoBorrador);
          }
          setClasificacionActual(clasificacion);
          await guardarLog(textoBorrador, clasificacion, overrideAplicado, resultado, `directo_${nivelDirecto}`);
        }

        return true;
      }

      // ── Modo Mediado ──
      // En mediado, incluso dejar_pasar reformula a tercera persona — nunca enviar el original directo
      const decision = skipDecisions.includes(clasificacion.decision) ? "transformar" : clasificacion.decision;

      if (decision === "dejar_pasar" || decision === "transformar") {
        huboIntervencion = decision === "transformar";
        if (!resultado.mensajeTransformado) {
          // Mediador falló — abrir asistencia en lugar de enviar el original
          setEstadoAsistente(resultado);
          setClasificacionActual(clasificacion);
          setMensajeOriginalAsistente(textoBorrador);
          await guardarLog(textoBorrador, clasificacion, overrideAplicado, resultado, "asistente_fallback");
        } else if (!resultado.cambioSustancial) {
          await enviarMensaje(textoBorrador, resultado.mensajeTransformado);
          await guardarLog(textoBorrador, clasificacion, overrideAplicado, resultado, "envio_transformado");
          setContadorAgresivo(0);
          setHistorialAsistencia([]);
          registrarEnvioLimpio();
        } else {
          setPendiente({ original: textoBorrador, transformado: resultado.mensajeTransformado, mediado: modoMediado, esPropuestaAcuerdo: resultado.requiereAcuerdo });
          await guardarLog(textoBorrador, clasificacion, overrideAplicado, resultado, "pendiente_validacion");
        }

      } else if (["asistir", "coordinar", "bloquear", "pedir_contexto"].includes(decision)) {
        huboIntervencion = true;
        if (decision === "bloquear") {
          const nuevoContador = contadorAgresivo + 1;
          setContadorAgresivo(nuevoContador);
          if (nuevoContador >= 3) { await cerrarComunicacion(); return; }
        }
        if (decision === "coordinar") {
          setConfirmarCoordinacion(true);
          setMensajeOriginalAsistente(textoBorrador);
          await guardarLog(textoBorrador, clasificacion, overrideAplicado, resultado, "coordinacion_abierta");
        } else if (decision === "bloquear") {
          vibrar([100, 50, 100]);
          registrarIntervencion();
          setEstadoBloqueo({ aviso: _elegirAvisoBloqueo() });
          setClasificacionActual(clasificacion);
          setMensajeOriginalAsistente(textoBorrador);
          await guardarLog(textoBorrador, clasificacion, overrideAplicado, resultado, "bloqueo");
        } else {
          setEstadoAsistente(resultado);
          setClasificacionActual(clasificacion);
          setMensajeOriginalAsistente(textoBorrador);
          await guardarLog(textoBorrador, clasificacion, overrideAplicado, resultado, "asistente_abierto");
        }
      }

      return true;
    } catch (error) {
      console.error("Error al procesar mensaje:", error);
      const msg = error?.message || "";
      if (msg.includes("429") || msg.includes("insufficient_quota")) {
        mostrarError("El asistente no tiene créditos disponibles en este momento. Avisale a la coordinadora para que lo resuelva.");
      } else {
        mostrarError("El servicio no respondió. Tu mensaje quedó guardado — podés intentarlo de nuevo.");
      }
      return false;
    } finally {
      setCargando(false);
    }
  }

  async function handleEnviar() {
    if (!borrador.trim()) return;
    const textoBorrador = borrador.trim();
    setBorrador("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
    const ok = await _ejecutarPipeline(textoBorrador);
    if (!ok) {
      setBorrador(textoBorrador);
      if (textareaRef.current) textareaRef.current.style.height = "auto";
    }
  }

  async function handleTextoVoz(texto) {
    setMostrarGrabador(false);
    await _ejecutarPipeline(texto);
  }

  async function handleResponderAsistente(respuesta) {
    setCargando(true);
    const estadoAnterior = estadoAsistente;
    try {
      const nuevoHistorial = [...historialAsistencia, { pregunta: estadoAsistente?.pregunta, respuesta }];
      setHistorialAsistencia(nuevoHistorial);
      setEstadoAsistente(null);

      const historialConAgente = historial.map(m => ({ ...m, esMio: m.autorId === usuario?.uid }));
      const resultado = await procesarRespuestaAsistente(
        respuesta, mensajeOriginalAsistente, clasificacionActual,
        nuevoHistorial, historialConAgente, perfilUsuario, contextoSala, modoMediado
      );

      if (resultado.contextoNuevo) await actualizarContexto(resultado.contextoNuevo);

      if (resultado.decision === "listo" && resultado.mensajeFinal) {
        setPendiente({ original: mensajeOriginalAsistente, transformado: resultado.mensajeFinal, mediado: modoMediado, esPropuestaAcuerdo: resultado.requiereAcuerdo });
        await guardarLog(respuesta, clasificacionActual, null, resultado, "mensaje_listo");
        setMensajeOriginalAsistente(null);
        setHistorialAsistencia([]);
        setClasificacionActual(null);

      } else if (resultado.decision === "confirmar_accion" && resultado.accionEmisor) {
        setAccionPendiente({ accion: resultado.accionEmisor, mensajeBase: resultado.mensajeFinal });

      } else if (resultado.decision === "repregunta" && resultado.repregunta) {
        setEstadoAsistente({ apertura: "", pregunta: resultado.repregunta });

      } else {
        if (resultado.mensajeFinal) await enviarMensaje(mensajeOriginalAsistente, resultado.mensajeFinal, false, false);
        setMensajeOriginalAsistente(null);
        setHistorialAsistencia([]);
        setClasificacionActual(null);
      }
    } catch (error) {
      console.error("Error en asistente:", error);
      setEstadoAsistente(estadoAnterior);
      mostrarError("Hubo un problema al procesar tu respuesta. Intentá de nuevo.");
    } finally {
      setCargando(false);
    }
  }

  async function handleConfirmarAccion(incluir) {
    if (!accionPendiente) return;
    const mensajeFinal = incluir ? `${accionPendiente.mensajeBase} ${accionPendiente.accion}` : accionPendiente.mensajeBase;
    setAccionPendiente(null);
    setPendiente({ original: mensajeOriginalAsistente, transformado: mensajeFinal, mediado: modoMediado, esPropuestaAcuerdo: true });
    setMensajeOriginalAsistente(null);
    setHistorialAsistencia([]);
    setClasificacionActual(null);
  }

  function handleCancelarAsistente() {
    setBorrador(mensajeOriginalAsistente || "");
    setEstadoAsistente(null);
    setMensajeOriginalAsistente(null);
    setHistorialAsistencia([]);
    setClasificacionActual(null);
  }

  function handleEditarDesdeBloqueo() {
    setBorrador(mensajeOriginalAsistente || "");
    setEstadoBloqueo(null);
    setMensajeOriginalAsistente(null);
    setHistorialAsistencia([]);
    setHistorialEmpatico([]);
    setClasificacionActual(null);
  }

  async function handleAbrirAyudaEmpatica() {
    setEstadoBloqueo(null);
    setCargando(true);
    try {
      const historialConAgente = historial.map(m => ({ ...m, esMio: m.autorId === usuario?.uid }));
      const inicio = await iniciarAyudaEmpatica(mensajeOriginalAsistente, historialConAgente, perfilUsuario, contextoSala);
      setHistorialEmpatico([]);
      setEstadoAyudaEmpatica(inicio);
    } catch {
      setEstadoAyudaEmpatica({ apertura: "", pregunta: "¿Qué es lo que querés transmitirle?" });
    } finally {
      setCargando(false);
    }
  }

  async function handleResponderAyudaEmpatica(respuesta) {
    setCargando(true);
    // If responding to a proposal, record the feedback as a history entry
    const entradaHistorial = estadoAyudaEmpatica?.propuesta
      ? { apertura: "", pregunta: `Propuse: "${estadoAyudaEmpatica.propuesta}"`, respuesta }
      : { ...estadoAyudaEmpatica, respuesta };
    const nuevoHistorial = [...historialEmpatico, entradaHistorial];
    setHistorialEmpatico(nuevoHistorial);
    setEstadoAyudaEmpatica(null);
    try {
      const historialConAgente = historial.map(m => ({ ...m, esMio: m.autorId === usuario?.uid }));
      const resultado = await continuarAyudaEmpatica(
        respuesta, nuevoHistorial, mensajeOriginalAsistente, historialConAgente, perfilUsuario, contextoSala, modoMediado
      );
      if (resultado.decision === "propuesta") {
        setEstadoAyudaEmpatica({ propuesta: resultado.mensajePropuesto || "" });
      } else {
        setEstadoAyudaEmpatica({ apertura: resultado.apertura || "", pregunta: resultado.pregunta || "¿Qué más querés contarme?" });
      }
    } catch {
      setEstadoAyudaEmpatica({ apertura: "", pregunta: "¿Qué es lo que querés transmitirle?" });
    } finally {
      setCargando(false);
    }
  }

  async function handleConfirmarPropuestaEmpatica() {
    const propuesta = estadoAyudaEmpatica?.propuesta || "";
    const originalBloqueado = mensajeOriginalAsistente;
    const clasif = clasificacionActual;
    setEstadoAyudaEmpatica(null);
    setMensajeOriginalAsistente(null);
    setHistorialEmpatico([]);
    setClasificacionActual(null);
    setHistorialAsistencia([]);
    setContadorAgresivo(0);
    setTextoOriginalLoop(null);
    if (propuesta) {
      await enviarMensaje(propuesta, propuesta);
      await guardarLog(originalBloqueado, clasif, null, null, "empatico_enviado");
      setMostrarLogro(elegir(LOGROS_EMPATICOS));
      setTimeout(() => setMostrarLogro(null), 4000);
    }
  }

  function handleCancelarAyudaEmpatica() {
    setBorrador(textoOriginalLoop || mensajeOriginalAsistente || "");
    setEstadoAyudaEmpatica(null);
    setEstadoBloqueo(null);
    setMensajeOriginalAsistente(null);
    setHistorialEmpatico([]);
    setHistorialAsistencia([]);
    setClasificacionActual(null);
    setTextoOriginalLoop(null);
  }

  async function handleLoopEnviarIgual() {
    const texto = estadoLoop.textoBorrador;
    setEstadoLoop(null);
    saltarLoopRef.current = true;
    await _ejecutarPipeline(texto);
  }

  function handleLoopGuardar() {
    setBorrador(estadoLoop.textoBorrador);
    setEstadoLoop(null);
  }

  async function handleLoopPedirRespuesta() {
    const textoBorradorGuardado = estadoLoop.textoBorrador;
    const sinRespuesta = getMensajesSinRespuesta(historial, usuario.uid);
    setEstadoLoop(null);
    setCargando(true);
    try {
      const mensajeUrgencia = await generarMensajeUrgencia(sinRespuesta, perfilUsuario);
      await addDoc(collection(db, "salas", salaId, "mensajes"), {
        autorId: usuario.uid,
        autorEmail: usuario.email,
        original: mensajeUrgencia,
        transformado: mensajeUrgencia,
        mediado: true,
        esAutomatico: false,
        esPropuestaAcuerdo: false,
        esUrgenciaLoop: true,
        timestamp: serverTimestamp(),
      });
      setBorrador(textoBorradorGuardado);
    } finally {
      setCargando(false);
    }
  }

  async function handleLoopAyuda() {
    const analisisGuardado = estadoLoop.analisis;
    const textoBorradorLoop = estadoLoop.textoBorrador;
    const sinRespuesta = getMensajesSinRespuesta(historial, usuario.uid);
    setEstadoLoop(null);
    setTextoOriginalLoop(textoBorradorLoop);
    setMensajeOriginalAsistente(textoBorradorLoop);
    setCargando(true);
    try {
      const inicio = await iniciarAsistenciaLoop(sinRespuesta, analisisGuardado, perfilUsuario, contextoSala);
      setHistorialEmpatico([]);
      setEstadoAyudaEmpatica(inicio);
    } catch {
      setEstadoAyudaEmpatica({ apertura: "Esperar sin respuesta con temas de los chicos pendientes puede ser muy difícil.", pregunta: "¿Qué es lo que más te pesa de esta espera?" });
    } finally {
      setCargando(false);
    }
  }

  async function handleEnviarOriginalDesdeLoop() {
    const textoLoop = textoOriginalLoop;
    setTextoOriginalLoop(null);
    setEstadoAyudaEmpatica(null);
    setMensajeOriginalAsistente(null);
    setHistorialEmpatico([]);
    setHistorialAsistencia([]);
    setClasificacionActual(null);
    saltarLoopRef.current = true;
    await _ejecutarPipeline(textoLoop);
  }

  async function handleEnviarOriginalDirecto() {
    const texto = estadoDirectoMedio?.original || "";
    setEstadoDirectoMedio(null);
    setMensajeOriginalAsistente(null);
    setClasificacionActual(null);
    setContadorAgresivo(0);
    saltarLoopRef.current = true;
    await enviarMensaje(texto, texto);
  }

  async function handleEnviarSugerenciaDirecto(texto) {
    const original = estadoDirectoMedio?.original || "";
    const clasif = clasificacionActual;
    setEstadoDirectoMedio(null);
    setMensajeOriginalAsistente(null);
    setClasificacionActual(null);
    setContadorAgresivo(0);
    await enviarMensaje(original, texto);
    await guardarLog(original, clasif, null, null, "directo_medio_sugerencia_enviada");
  }

  function handleCancelarDirectoMedio() {
    setBorrador(estadoDirectoMedio?.original || "");
    setEstadoDirectoMedio(null);
    setMensajeOriginalAsistente(null);
    setClasificacionActual(null);
  }

  async function handleConfirmar() {
    if (!pendiente) return;
    const esPropuesta = pendiente.esPropuestaAcuerdo;
    await enviarMensaje(pendiente.original, pendiente.transformado, false, esPropuesta);
    await guardarLog(pendiente.original, clasificacionActual, null, null, "envio_confirmado");
    setPendiente(null);
    setContadorAgresivo(0);
    if (!esPropuesta) registrarEnvioLimpio();
  }

  function handleEditar() {
    setBorrador(pendiente?.original ?? "");
    guardarLog(pendiente?.original, clasificacionActual, null, null, "edicion");
    setPendiente(null);
  }

  async function handleConfirmarContexto(textoValidado) {
    setResumenPendiente(null);
    await guardarContexto(textoValidado);
  }

  function handleDescartarContexto() { setResumenPendiente(null); }

  function handleCoordinacionConfirmar(mensajeCompleto) {
    setMostrarCoordinacion(false);
    setPendiente({ original: mensajeOriginalAsistente, transformado: mensajeCompleto, mediado: modoMediado, esPropuestaAcuerdo: false });
    setMensajeOriginalAsistente(null);
  }

  function handleCoordinacionCancelar() {
    setBorrador(mensajeOriginalAsistente || "");
    setMostrarCoordinacion(false);
    setMensajeOriginalAsistente(null);
  }

  function mostrarError(msg) {
    setErrorEnvio(msg);
  }

  function handleAcuerdoAceptado() { setPropuestaAcuerdo(null); }
  function handleAcuerdoRechazado() { setPropuestaAcuerdo(null); setMostrarSinAcuerdo(true); }

  function handleOnboardingComplete() {
    getDoc(doc(db, "usuarios", usuario.uid)).then((perfil) => {
      if (perfil.exists()) {
        const data = perfil.data();
        setPerfilUsuario(data);
        setModoMediado(data.tieneMedidaRestriccion ? true : data.modoMediado);
        setSalaId(null);
        localStorage.removeItem("codigoInvitacion");
      }
    });
  }

  async function handleMedidaCesada() {
    const perfil = await getDoc(doc(db, "usuarios", usuario.uid));
    if (perfil.exists()) {
      const data = perfil.data();
      setPerfilUsuario(data);
      setModoMediado(data.tieneMedidaRestriccion ? true : data.modoMediado);
    }
    setPantallaActual("home");
  }

  const tieneMedida = perfilUsuario?.tieneMedidaRestriccion;

  const primeraUso = perfilUsuario?.primeraUso?.toDate?.() ?? null;
  const diasDesdeInicio = primeraUso ? Math.floor((Date.now() - primeraUso.getTime()) / (1000 * 60 * 60 * 24)) : 0;
  const mostrarEncuesta = diasDesdeInicio >= 7 && !perfilUsuario?.encuestaCompletada;

  const fallback = <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#EDE8DF" }}><p style={{ color: "#8696a0", fontSize: 14 }}>Cargando...</p></div>;

  if (cargandoAuth) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#F1F3F6" }}>
      <p style={{ color: "#7A8594" }}>Cargando...</p>
    </div>
  );
  if (!usuario) {
    if (!loginVisible) return <Suspense fallback={fallback}><LandingScreen onEmpezar={() => setLoginVisible(true)} /></Suspense>;
    return <Suspense fallback={fallback}><Login /></Suspense>;
  }
  if (!perfilUsuario?.onboardingVisto) return <Suspense fallback={fallback}><Onboarding usuario={usuario} codigoInvitacion={codigoInvitacion} onComplete={handleOnboardingComplete} /></Suspense>;
  if (!salaId) return <Suspense fallback={fallback}><Sala usuario={usuario} perfilUsuario={perfilUsuario} codigoInvitacion={codigoInvitacion} onSalaLista={(id) => setSalaId(id)} /></Suspense>;

  // ── Navegación de módulos ────────────────────────────────────────────────────
  if (pantallaActual === "encuesta") {
    return (
      <Suspense fallback={fallback}>
        <EncuestaFeedback
          usuario={usuario}
          perfilUsuario={perfilUsuario}
          onCompletada={async () => {
            const perfil = await getDoc(doc(db, "usuarios", usuario.uid));
            if (perfil.exists()) setPerfilUsuario(perfil.data());
            setPantallaActual("home");
          }}
        />
      </Suspense>
    );
  }
  if (pantallaActual === "home") {
    return (
      <Suspense fallback={fallback}>
        <HomeScreen
          perfil={perfilUsuario}
          mostrarEncuesta={mostrarEncuesta}
          onNavegar={setPantallaActual}
          onCerrarSesion={() => signOut(auth)}
        />
      </Suspense>
    );
  }
  if (pantallaActual === "medida") {
    return (
      <Suspense fallback={fallback}>
        <MedidaJudicial
          usuario={usuario}
          onVolver={() => setPantallaActual("home")}
          onMedidaCesada={handleMedidaCesada}
        />
      </Suspense>
    );
  }
  if (pantallaActual !== "chat") {
    return (
      <Suspense fallback={fallback}>
        <ScreenModulo
          modulo={pantallaActual}
          perfil={perfilUsuario}
          onVolver={() => setPantallaActual("home")}
        />
      </Suspense>
    );
  }
  // ── Chat (pantalla existente, sin cambios) ───────────────────────────────────

  return (
    <Suspense fallback={fallback}>
    <div style={{ maxWidth: 520, margin: "0 auto", height: "100dvh", display: "flex", flexDirection: "column", background: "#EDE8DF" }}>

      <div style={{ background: modoActual === "protective" ? "#8B0000" : "#5080FF", padding: "10px 16px", display: "flex", flexDirection: "column", gap: 6, transition: "background 0.5s" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 38, height: 38, borderRadius: "50%", background: "rgba(255,255,255,0.25)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 16, color: "#fff" }}>
              {perfilUsuario?.nombreOtra?.[0]?.toUpperCase() || "?"}
            </div>
            <div>
              <p style={{ margin: 0, fontSize: 15, fontWeight: 600, color: "#fff" }}>{perfilUsuario?.nombreOtra || "La otra parte"}</p>
              <p style={{ margin: 0, fontSize: 11, color: "rgba(255,255,255,0.7)" }}>
                {modoActual === "protective"
                  ? <span style={{ display: "flex", alignItems: "center", gap: 3 }}><IcoAtencion size={11} color="rgba(255,255,255,0.9)" /> Modo protectorio</span>
                  : "Mediación coparental"}
              </p>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button onClick={() => setPantallaActual("home")} style={{ fontSize: 11, color: "#fff", background: "rgba(255,255,255,0.15)", border: "none", borderRadius: 12, padding: "4px 10px", cursor: "pointer", display: "flex", alignItems: "center", gap: 4 }}>
              <IcoInicio size={12} color="#fff" /> Inicio
            </button>
            <button onClick={() => setMostrarAcuerdos(true)} style={{ fontSize: 11, color: "#fff", background: "rgba(255,255,255,0.2)", border: "none", borderRadius: 12, padding: "4px 10px", cursor: "pointer", fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}>
              <IcoAcuerdos size={12} color="#fff" /> Acuerdos
            </button>
          </div>
        </div>

        <div style={{ background: "rgba(0,0,0,0.2)", borderRadius: 8, padding: "4px 10px" }}>
          <p style={{ margin: 0, fontSize: 11, color: "#b2dfdb", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            Vos: <strong style={{ color: "#fff" }}>{perfilUsuario?.nombrePropio}</strong>
            {perfilUsuario?.nombreHijos && <span>, papá/mamá de {perfilUsuario.nombreHijos}</span>}
            <span style={{ opacity: 0.6 }}> · {usuario?.email} · Sala: {salaId}</span>
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "rgba(0,0,0,0.15)", borderRadius: 8, padding: "4px 10px" }}>
          <span style={{ fontSize: 11, color: "#fff", fontWeight: 500, display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
            {modoMediado
              ? <><IcoEscudo size={13} color="#fff" /> Modo mediado</>
              : <><IcoMensaje size={13} color="#fff" /> Modo directo</>}
            {tieneMedida && <IcoCandado size={12} color="#fff" />}
            {comunicacionTransquila && (
              <span style={{ display: "flex", alignItems: "center", gap: 3, marginLeft: 6, opacity: 0.9 }}>
                <span style={{ width: 5, height: 5, borderRadius: "50%", background: "#80cbc4", display: "inline-block" }} />
                <span style={{ fontSize: 10, color: "#80cbc4", fontWeight: 400 }}>Comunicación tranquila</span>
              </span>
            )}
          </span>
          {!tieneMedida && (
            <button onClick={handleToggleModo} style={{ fontSize: 11, color: "#fff", background: "transparent", border: "1px solid rgba(255,255,255,0.5)", borderRadius: 12, padding: "2px 8px", cursor: "pointer", fontWeight: 600 }}>
              Cambiar
            </button>
          )}
        </div>
      </div>

      <div ref={chatRef} style={{
        flex: 1, overflowY: "auto", padding: "12px 0",
        backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23c8b8a2' fill-opacity='0.15'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
      }}>
        {historial.length === 0 ? (
          <div style={{ textAlign: "center", marginTop: 60 }}>
            <div style={{ background: "rgba(255,255,255,0.8)", borderRadius: 12, padding: "12px 20px", display: "inline-block" }}>
              <p style={{ fontSize: 13, color: "#8696a0", margin: 0, display: "flex", alignItems: "center", gap: 6 }}><IcoCandado size={14} color="#8696a0" /> Los mensajes están protegidos por el asistente</p>
            </div>
          </div>
        ) : (
          <>
            <div style={{ textAlign: "center", marginBottom: 12 }}>
              <span style={{ background: "rgba(255,255,255,0.85)", borderRadius: 8, padding: "4px 12px", fontSize: 12, color: "#8696a0" }}>Hoy</span>
            </div>
            {historial.map((msg) => (
              <BurbujaMensaje key={msg.id} msg={msg} usuarioActual={usuario} perfilUsuario={perfilUsuario} onPropuestaAcuerdo={(msg) => setPropuestaAcuerdo(msg)} ultimaLecturaOtra={ultimaLecturaOtra} />
            ))}
          </>
        )}
      </div>

      {estadoDirectoMedio && (
        <PantallaDirectoMedio
          original={estadoDirectoMedio.original}
          resultado={estadoDirectoMedio.resultado}
          onEnviarOriginal={handleEnviarOriginalDirecto}
          onEnviarSugerencia={handleEnviarSugerenciaDirecto}
          onCancelar={handleCancelarDirectoMedio}
        />
      )}

      {estadoBloqueo && (
        <PantallaBloqueo aviso={estadoBloqueo.aviso} onEditar={handleEditarDesdeBloqueo} onAyuda={handleAbrirAyudaEmpatica} />
      )}

      {solicitudDirectoPendiente && (
        <PantallaSolicitudDirecto
          solicitud={solicitudDirectoPendiente}
          usuarioActual={usuario}
          perfilUsuario={perfilUsuario}
          onAceptar={handleAceptarDirecto}
          onRechazar={handleRechazarDirecto}
          cargando={cargando}
        />
      )}

      {estadoLoop && (
        <PantallaLoop
          estado={estadoLoop}
          onEnviarIgual={handleLoopEnviarIgual}
          onGuardar={handleLoopGuardar}
          onPedirRespuesta={handleLoopPedirRespuesta}
          onAyuda={handleLoopAyuda}
        />
      )}

      {estadoAyudaEmpatica && (
        <PantallaAyudaEmpatica
          estado={estadoAyudaEmpatica}
          cargando={cargando}
          onResponder={handleResponderAyudaEmpatica}
          onConfirmarPropuesta={handleConfirmarPropuestaEmpatica}
          onCancelar={handleCancelarAyudaEmpatica}
          onEnviarOriginal={textoOriginalLoop ? handleEnviarOriginalDesdeLoop : null}
        />
      )}

      {estadoAsistente && (
        <PantallaAsistente clasificacion={clasificacionActual} resultado={estadoAsistente} onResponder={handleResponderAsistente} onCancelar={handleCancelarAsistente} />
      )}

      {accionPendiente && (
        <PantallaConfirmarAccion accion={accionPendiente.accion} onConfirmar={handleConfirmarAccion} />
      )}

      {errorEnvio && (
        <div style={{ margin: "0 12px 6px", padding: "10px 14px", background: "#fdf0ed", border: "1px solid #e08080", borderLeft: "4px solid #c0392b", borderRadius: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
            <p style={{ fontSize: 13, color: "#8a0000", margin: 0, lineHeight: 1.5, flex: 1 }}>{errorEnvio}</p>
            <button onClick={() => setErrorEnvio(null)} style={{ fontSize: 14, color: "#8a0000", background: "transparent", border: "none", cursor: "pointer", padding: "0 4px 0 8px", lineHeight: 1, flexShrink: 0 }}>✕</button>
          </div>
          <button
            onClick={() => { setErrorEnvio(null); handleEnviar(); }}
            style={{ padding: "7px 16px", borderRadius: 20, background: "#c0392b", color: "#fff", border: "none", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}
          >
            Reintentar →
          </button>
        </div>
      )}

      {cargando && !estadoAsistente && !estadoAyudaEmpatica && !estadoLoop && (
        <div style={{ margin: "0 12px 6px", padding: "10px 14px", background: "#f0f2f5", borderRadius: 10, textAlign: "center" }}>
          <p style={{ fontSize: 13, color: "#8696a0", margin: 0 }}>Pensando...</p>
        </div>
      )}

      <div style={{ background: "#EDE8DF", padding: "8px 12px", display: "flex", gap: 8, alignItems: "flex-end" }}>
        {/* Botón de audio */}
        <button
          onClick={() => setMostrarGrabador(true)}
          disabled={cargando || !!estadoAsistente || !!estadoDirectoMedio || !!estadoBloqueo || !!estadoAyudaEmpatica || !!estadoLoop}
          title="Grabar nota de voz"
          style={{
            width: 46, height: 46, borderRadius: "50%",
            background: "#fff", border: "1px solid #E2E6EC",
            display: "flex", alignItems: "center", justifyContent: "center",
            cursor: cargando || !!estadoAsistente || !!estadoLoop ? "default" : "pointer",
            flexShrink: 0,
            opacity: cargando || !!estadoAsistente || !!estadoDirectoMedio || !!estadoBloqueo || !!estadoAyudaEmpatica || !!estadoLoop ? 0.5 : 1,
          }}
        >
          <IcoMicrofono size={22} color="#5080FF" />
        </button>

        <div style={{ flex: 1, background: "#fff", borderRadius: 18, padding: "8px 16px", display: "flex", alignItems: "flex-end", boxShadow: "0 1px 2px rgba(0,0,0,0.08)" }}>
          <textarea
            ref={textareaRef}
            value={borrador}
            onChange={(e) => {
              setBorrador(e.target.value);
              e.target.style.height = "auto";
              e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px";
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !cargando && !estadoAsistente && !estadoBloqueo && !estadoAyudaEmpatica && !estadoLoop) {
                e.preventDefault();
                handleEnviar();
              }
            }}
            placeholder={cargando ? "Pensando..." : "Escribí un mensaje"}
            disabled={cargando || !!estadoAsistente || !!estadoDirectoMedio || !!estadoBloqueo || !!estadoAyudaEmpatica || !!estadoLoop}
            autoComplete="off"
            rows={1}
            style={{ flex: 1, border: "none", outline: "none", fontSize: 15, color: "#303030", background: "transparent", resize: "none", fontFamily: "inherit", lineHeight: 1.5, maxHeight: 120, overflowY: "auto", padding: 0 }}
          />
        </div>
        <button
          onClick={handleEnviar}
          disabled={cargando || !!estadoAsistente || !!estadoDirectoMedio || !!estadoBloqueo || !!estadoAyudaEmpatica || !!estadoLoop}
          style={{ width: 46, height: 46, borderRadius: "50%", background: borrador.trim() && !cargando && !estadoAsistente && !estadoBloqueo && !estadoAyudaEmpatica && !estadoLoop ? "#5080FF" : "#B8C4D4", border: "none", cursor: borrador.trim() && !cargando && !estadoAsistente && !estadoBloqueo && !estadoAyudaEmpatica && !estadoLoop ? "pointer" : "default", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, boxShadow: "0 2px 4px rgba(0,0,0,0.15)" }}
        >
          {cargando ? (
            <div style={{ width: 18, height: 18, border: "2px solid white", borderTopColor: "transparent", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M22 2L11 13" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
              <path d="M22 2L15 22L11 13L2 9L22 2Z" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          )}
        </button>
      </div>

      {pendiente && <PantallaValidacion pendiente={pendiente} onConfirmar={handleConfirmar} onEditar={handleEditar} />}

      {resumenPendiente && (
        <PantallaValidacionContexto resumen={resumenPendiente} onConfirmar={handleConfirmarContexto} onEditar={handleDescartarContexto} />
      )}

      {mostrarAcuerdos && (
        <Acuerdos salaId={salaId} usuarioActual={usuario} perfilUsuario={perfilUsuario} onCerrar={() => setMostrarAcuerdos(false)} onReporte={() => { setMostrarAcuerdos(false); setMostrarReporte(true); }} />
      )}

      {propuestaAcuerdo && (
        <ConfirmarAcuerdo
          mensaje={propuestaAcuerdo.transformado}
          salaId={salaId}
          perfilUsuario={perfilUsuario}
          usuarioActual={usuario}
          onAcuerdo={handleAcuerdoAceptado}
          onRechazo={handleAcuerdoRechazado}
          onCerrar={() => setPropuestaAcuerdo(null)}
          onPuntoDeVista={(texto) => {
            setPropuestaAcuerdo(null);
            handleEnviarTexto(texto);
          }}
          generarSintesisAcuerdo={generarSintesisAcuerdo}
        />
      )}

      {mostrarCelebracion && (() => {
        const { texto, tono, subtitulo } = mostrarCelebracion;
        return (
          <div style={{ position: "fixed", inset: 0, background: "linear-gradient(135deg, #3060E0, #5080FF)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 300, flexDirection: "column", gap: 16, padding: 24 }}>
            <IcoAcuerdos size={72} color="rgba(255,255,255,0.95)" />
            <h2 style={{ fontSize: 26, fontWeight: 800, color: "#fff", textAlign: "center", margin: 0 }}>¡Acuerdo alcanzado!</h2>
            <p style={{ fontSize: 14, color: "rgba(255,255,255,0.85)", textAlign: "center", margin: 0, fontStyle: "italic" }}>{subtitulo}</p>
            <div style={{ background: "rgba(255,255,255,0.15)", borderRadius: 16, padding: "16px 20px", maxWidth: 320 }}>
              <p style={{ fontSize: 14, color: "#fff", textAlign: "center", margin: 0, lineHeight: 1.6 }}>
                {texto.replace("✅ Acuerdo alcanzado: ", "")}
              </p>
            </div>
            <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
              <IcoCelebracion size={32} color="rgba(255,255,255,0.9)" />
              <IcoCorazon size={32} color="rgba(255,255,255,0.9)" />
              <IcoCelebracion size={28} color="rgba(255,255,255,0.7)" />
            </div>
            <button onClick={() => setMostrarCelebracion(null)} style={{ marginTop: 4, padding: "12px 32px", borderRadius: 24, background: "rgba(255,255,255,0.2)", color: "#fff", border: "1px solid rgba(255,255,255,0.4)", fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>
              Cerrar
            </button>
          </div>
        );
      })()}

      {mostrarSinAcuerdo && <PantallaSinAcuerdo onCerrar={() => setMostrarSinAcuerdo(false)} />}

      {mostrarLogro && <ToastLogro mensaje={mostrarLogro} />}

      {comunicacionCerrada && (
        <PantallaComunicacionCerrada onActivarMediado={handleActivarModoDesdeBloqueo} nombreOtra={perfilUsuario?.nombreOtra} />
      )}

      {mostrarReporte && (
        <PantallaReporte
          salaId={salaId}
          usuario={usuario}
          perfilUsuario={perfilUsuario}
          historial={historial}
          onCerrar={() => setMostrarReporte(false)}
        />
      )}

      {mostrarGrabador && (
        <VoiceRecorder
          onTexto={handleTextoVoz}
          onCerrar={() => setMostrarGrabador(false)}
        />
      )}

      {confirmarCoordinacion && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", zIndex: 200 }}>
          <div style={{ background: "#fff", borderRadius: "20px 20px 0 0", padding: "24px 20px 32px", width: "100%", maxWidth: 520, margin: "0 auto" }}>
            <div style={{ width: 36, height: 4, background: "#e0e0e0", borderRadius: 2, margin: "0 auto 20px" }} />
            <p style={{ margin: "0 0 6px", fontSize: 15, fontWeight: 700, color: "#303030", textAlign: "center" }}>¿Querés completar los datos del retiro?</p>
            <p style={{ margin: "0 0 24px", fontSize: 13, color: "#8696a0", textAlign: "center", lineHeight: 1.5 }}>Podés armar una propuesta con día, hora y lugar, o enviar el mensaje como está.</p>
            <button
              onClick={() => { setConfirmarCoordinacion(false); setMostrarCoordinacion(true); }}
              style={{ width: "100%", padding: "13px", borderRadius: 24, background: "#075E54", color: "#fff", border: "none", fontSize: 15, fontWeight: 600, cursor: "pointer", marginBottom: 10, fontFamily: "inherit" }}
            >
              Armar propuesta detallada
            </button>
            <button
              onClick={() => { setConfirmarCoordinacion(false); _ejecutarPipeline(mensajeOriginalAsistente, { skipDecisions: ["coordinar"] }); setMensajeOriginalAsistente(null); }}
              style={{ width: "100%", padding: "12px", borderRadius: 24, background: "transparent", color: "#8696a0", border: "1px solid #e0e0e0", fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}
            >
              Enviar como está
            </button>
          </div>
        </div>
      )}

      {mostrarCoordinacion && (
        <CoordinacionRetiro
          mensajeOriginal={mensajeOriginalAsistente || ""}
          perfil={perfilUsuario}
          onConfirmar={handleCoordinacionConfirmar}
          onCancelar={handleCoordinacionCancelar}
        />
      )}

      {!modoMediado && !bienvenidaDirectaVista && pantallaActual === "chat" && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "flex-end", zIndex: 300 }}>
          <div style={{ background: "#fff", borderRadius: "20px 20px 0 0", padding: "28px 20px 36px", width: "100%", maxWidth: 520, margin: "0 auto" }}>
            <div style={{ width: 36, height: 4, background: "#e0e0e0", borderRadius: 2, margin: "0 auto 24px" }} />
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
              <div style={{ width: 48, height: 48, borderRadius: "50%", background: "#E8F5E9", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22 }}>💬</div>
            </div>
            <p style={{ margin: "0 0 8px", fontSize: 16, fontWeight: 700, color: "#303030", textAlign: "center" }}>Estás en modo comunicación directa</p>
            <p style={{ margin: "0 0 20px", fontSize: 13, color: "#546e7a", textAlign: "center", lineHeight: 1.6 }}>
              En este modo hablás directamente con la otra parte. El asistente solo interviene si detecta algo que pueda escalar el conflicto.
            </p>
            <div style={{ background: "#f0f2f5", borderRadius: 12, padding: "12px 14px", marginBottom: 24 }}>
              <p style={{ margin: 0, fontSize: 12, color: "#546e7a", lineHeight: 1.6 }}>
                Si en algún momento querés que el asistente reformule tus mensajes, podés activar el <strong>modo mediado</strong> desde el menú.
              </p>
            </div>
            <button
              onClick={() => { localStorage.setItem("coopar_bienvenida_directa", "1"); setBienvenidaDirectaVista(true); }}
              style={{ width: "100%", padding: "13px", borderRadius: 24, background: "#075E54", color: "#fff", border: "none", fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}
            >
              Entendido
            </button>
          </div>
        </div>
      )}

      {needRefresh && (
        <div
          onClick={() => updateServiceWorker(true)}
          style={{ position: "fixed", bottom: 72, left: "50%", transform: "translateX(-50%)", zIndex: 999, background: "#075E54", color: "#fff", borderRadius: 24, padding: "10px 20px", fontSize: 13, fontWeight: 600, cursor: "pointer", boxShadow: "0 4px 16px rgba(0,0,0,0.25)", whiteSpace: "nowrap" }}
        >
          Nueva versión disponible — tocá para actualizar
        </div>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } } @keyframes fadeInUp { from { opacity: 0; transform: translateX(-50%) translateY(10px); } to { opacity: 1; transform: translateX(-50%) translateY(0); } } * { box-sizing: border-box; }`}</style>
    </div>
    </Suspense>
  );

  async function handleEnviarTexto(texto) {
    if (!texto.trim()) return;
    await _ejecutarPipeline(texto.trim());
  }
}