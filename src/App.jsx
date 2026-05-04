import { useState, useEffect, useRef } from "react";
import { auth, db } from "./firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { collection, addDoc, onSnapshot, query, orderBy, serverTimestamp, doc, getDoc, setDoc } from "firebase/firestore";
import { procesarMensaje, procesarRespuestaAsistente, generarSintesisAcuerdo, generarResumenContexto } from "./transformer";
import { inicializarNotificaciones } from "./notificaciones";
import Login from "./Login";
import LandingScreen from "./LandingScreen";
import Onboarding from "./Onboarding";
import Sala from "./Sala";
import Acuerdos from "./Acuerdos";
import ConfirmarAcuerdo from "./ConfirmarAcuerdo";
import CoordinacionRetiro from "./CoordinacionRetiro";
import PreferenciasComunicacion from "./PreferenciasComunicacion";
import VoiceRecorder from "./VoiceRecorder";
import HomeScreen from "./screens/HomeScreen";
import ScreenModulo from "./screens/ScreenModulo";
import {
  IcoAcuerdos, IcoMensajeMediado, IcoMensajeLeido, IcoAtencion,
  IcoContexto, IcoEditar, IcoMensaje, IcoEscudo, IcoCandado,
  IcoCaritaTriste, IcoCelebracion, IcoCorazon, IcoMicrofono,
  IcoInicio, IcoReloj, IcoBuscar,
} from "./components/icons";

function Avatar({ inicial, color, size = 36 }) {
  return (
    <div style={{ width: size, height: size, borderRadius: "50%", background: color, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: size * 0.38, flexShrink: 0, color: "#fff" }}>
      {inicial}
    </div>
  );
}

function BurbujaMensaje({ msg, usuarioActual, perfilUsuario, onPropuestaAcuerdo }) {
  const esMio = msg.autorId === usuarioActual.uid;
  const esAutomatico = msg.esAutomatico;
  const inicial = esMio ? usuarioActual.email[0].toUpperCase() : (perfilUsuario?.nombreOtra?.[0]?.toUpperCase() || "?");
  const fueTransformado = esMio && msg.original !== msg.transformado;
  const esPropuestaAcuerdo = msg.esPropuestaAcuerdo && !esMio;
  if (esAutomatico && !esMio) return null;
  return (
    <div style={{ display: "flex", flexDirection: esMio ? "row-reverse" : "row", alignItems: "flex-end", gap: 6, marginBottom: 4, padding: "0 12px" }}>
      {!esMio && <Avatar inicial={inicial} color="#5080FF" size={28} />}
      <div style={{ maxWidth: "75%", display: "flex", flexDirection: "column", alignItems: esMio ? "flex-end" : "flex-start" }}>
        <div style={{ background: esAutomatico ? "#FFFBEB" : esMio ? "#EAF1FF" : "#fff", padding: "8px 12px", borderRadius: esMio ? "12px 2px 12px 12px" : "2px 12px 12px 12px", boxShadow: "0 1px 2px rgba(0,0,0,0.10)" }}>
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
          {esMio && <IcoMensajeLeido size={14} color="#53bdeb" />}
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

  const colores = {
    asistir:        { bg: "#e8f5e9", border: "#c8e6c9", texto: "#2e7d32", Icon: IcoMensaje },
    coordinar:      { bg: "#e3f2fd", border: "#bbdefb", texto: "#1565c0", Icon: IcoReloj },
    bloquear:       { bg: "#fff3e0", border: "#ffcc80", texto: "#e65100", Icon: IcoAtencion },
    pedir_contexto: { bg: "#fff8e1", border: "#ffe082", texto: "#f57f17", Icon: IcoBuscar },
  };
  const c = colores[clasificacion?.decision] || colores.asistir;

  return (
    <div style={{ margin: "0 12px 6px", padding: "12px 14px", background: c.bg, border: `1px solid ${c.border}`, borderRadius: 10 }}>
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
  const [contadorAgresivo, setContadorAgresivo] = useState(0);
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
  const [mostrarPreferencias, setMostrarPreferencias] = useState(false);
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
      const ultimo = mensajes[mensajes.length - 1];
      if (ultimo?.esAcuerdoConfirmado && ultimo?.autorId === "sistema") {
        setMostrarCelebracion(ultimo.transformado);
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

  async function guardarContexto(nuevoTexto) {
    if (!salaId || !nuevoTexto || !usuario) return;
    try {
      await setDoc(doc(db, "salas", salaId, "contexto", usuario.uid), {
        texto: nuevoTexto, actualizadoEn: serverTimestamp(),
      });
      setContextoPropio(nuevoTexto);
      const contextoCompartido = await getDoc(doc(db, "salas", salaId, "contexto", "compartido"));
      const textoActual = contextoCompartido.exists() ? contextoCompartido.data().texto || "" : "";
      const textoActualizado = textoActual
        ? `${textoActual}\n\n[${perfilUsuario?.nombrePropio || "una parte"}]: ${nuevoTexto}`
        : `[${perfilUsuario?.nombrePropio || "una parte"}]: ${nuevoTexto}`;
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
    await enviarMensaje("Tu mensaje fue bloqueado.", "Tu mensaje fue bloqueado.", true);
    if (salaId) {
      await addDoc(collection(db, "salas", salaId, "mensajes"), {
        autorId: "sistema", autorEmail: "sistema",
        original: "Por el momento no fue posible establecer comunicación efectiva.",
        transformado: "Por el momento no fue posible establecer comunicación efectiva.",
        mediado: true, esAutomatico: true, timestamp: serverTimestamp(),
      });
    }
    setEstadoAsistente(null);
    setContadorAgresivo(0);
    setBorrador("");
    setHistorialAsistencia([]);
    setMensajeOriginalAsistente(null);
    setClasificacionActual(null);
  }

  async function _ejecutarPipeline(textoBorrador) {
    setCargando(true);
    try {
      const historialConAgente = historial.map(m => ({ ...m, esMio: m.autorId === usuario?.uid }));
      const { clasificacion, resultado, overrideAplicado, nivelDirecto } = await procesarMensaje(
        textoBorrador, historialConAgente, perfilUsuario, historialAsistencia, contextoSala, modoActual, modoMediado
      );

      if (clasificacion.mode !== modoActual) setModoActual(clasificacion.mode);
      if (resultado.contextoNuevo) await actualizarContexto(resultado.contextoNuevo);

      const pref = perfilUsuario?.preferenciaComunicacion;
      let huboIntervencion = false;

      // ── Modo Directo: routing por nivel_directo ──
      if (!modoMediado && nivelDirecto !== null) {
        if (nivelDirecto === "ninguno") {
          await enviarMensaje(textoBorrador, textoBorrador);
          await guardarLog(textoBorrador, clasificacion, overrideAplicado, resultado, "envio_directo");
          setContadorAgresivo(0);
          setHistorialAsistencia([]);

        } else if (nivelDirecto === "leve") {
          const textoCorregido = resultado.mensajeTransformado || textoBorrador;
          await enviarMensaje(textoBorrador, textoCorregido);
          await guardarLog(textoBorrador, clasificacion, overrideAplicado, resultado, "envio_leve_corregido");
          setContadorAgresivo(0);
          setHistorialAsistencia([]);

        } else if (nivelDirecto === "medio" || nivelDirecto === "intenso") {
          huboIntervencion = true;
          if (nivelDirecto === "intenso") {
            const nuevoContador = contadorAgresivo + 1;
            setContadorAgresivo(nuevoContador);
            if (nuevoContador >= 3) { await cerrarComunicacion(); return; }
          }
          setEstadoAsistente(resultado);
          setClasificacionActual(clasificacion);
          setMensajeOriginalAsistente(textoBorrador);
          await guardarLog(textoBorrador, clasificacion, overrideAplicado, resultado, `directo_${nivelDirecto}`);
        }

        if (huboIntervencion && !pref) setMostrarPreferencias(true);
        return true;
      }

      // ── Modo Mediado ──
      // En mediado, incluso dejar_pasar reformula a tercera persona — nunca enviar el original directo
      const decision = clasificacion.decision;

      if (decision === "dejar_pasar" || decision === "transformar") {
        huboIntervencion = decision === "transformar";
        const hayTransformacion = resultado.mensajeTransformado && resultado.mensajeTransformado !== textoBorrador;

        if (pref === "silencioso" && hayTransformacion) {
          await enviarMensaje(textoBorrador, resultado.mensajeTransformado);
          await guardarLog(textoBorrador, clasificacion, overrideAplicado, resultado, "envio_silencioso");
          setContadorAgresivo(0);
          setHistorialAsistencia([]);
        } else if (!resultado.cambioSustancial && pref !== "educativo") {
          await enviarMensaje(textoBorrador, resultado.mensajeTransformado || textoBorrador);
          await guardarLog(textoBorrador, clasificacion, overrideAplicado, resultado, "envio_transformado");
          setContadorAgresivo(0);
          setHistorialAsistencia([]);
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
          setMostrarCoordinacion(true);
          setMensajeOriginalAsistente(textoBorrador);
          await guardarLog(textoBorrador, clasificacion, overrideAplicado, resultado, "coordinacion_abierta");
        } else {
          setEstadoAsistente(resultado);
          setClasificacionActual(clasificacion);
          setMensajeOriginalAsistente(textoBorrador);
          await guardarLog(textoBorrador, clasificacion, overrideAplicado, resultado, "asistente_abierto");
        }
      }

      if (huboIntervencion && !pref) setMostrarPreferencias(true);
      return true;
    } catch (error) {
      console.error("Error al procesar mensaje:", error);
      mostrarError("No se pudo enviar el mensaje. Verificá tu conexión e intentá de nuevo.");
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

  async function handleConfirmar() {
    if (!pendiente) return;
    await enviarMensaje(pendiente.original, pendiente.transformado, false, pendiente.esPropuestaAcuerdo);
    await guardarLog(pendiente.original, clasificacionActual, null, null, "envio_confirmado");
    setPendiente(null);
    setContadorAgresivo(0);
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
    const pref = perfilUsuario?.preferenciaComunicacion;
    if (pref === "silencioso") {
      enviarMensaje(mensajeOriginalAsistente, mensajeCompleto);
      guardarLog(mensajeOriginalAsistente, null, null, null, "coordinacion_silenciosa");
    } else {
      setPendiente({ original: mensajeOriginalAsistente, transformado: mensajeCompleto, mediado: modoMediado, esPropuestaAcuerdo: false });
    }
    setMensajeOriginalAsistente(null);
  }

  function handleCoordinacionCancelar() {
    setBorrador(mensajeOriginalAsistente || "");
    setMostrarCoordinacion(false);
    setMensajeOriginalAsistente(null);
  }

  function handlePreferenciasComplete(preferencia) {
    setMostrarPreferencias(false);
    setPerfilUsuario(prev => ({ ...prev, preferenciaComunicacion: preferencia }));
  }

  function mostrarError(msg) {
    setErrorEnvio(msg);
    setTimeout(() => setErrorEnvio(null), 5000);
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

  const tieneMedida = perfilUsuario?.tieneMedidaRestriccion;

  if (cargandoAuth) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#F1F3F6" }}>
      <p style={{ color: "#7A8594" }}>Cargando...</p>
    </div>
  );
  if (!usuario) {
    if (!loginVisible) return <LandingScreen onEmpezar={() => setLoginVisible(true)} />;
    return <Login />;
  }
  if (!perfilUsuario?.onboardingVisto) return <Onboarding usuario={usuario} codigoInvitacion={codigoInvitacion} onComplete={handleOnboardingComplete} />;
  if (!salaId) return <Sala usuario={usuario} perfilUsuario={perfilUsuario} codigoInvitacion={codigoInvitacion} onSalaLista={(id) => setSalaId(id)} />;

  // ── Navegación de módulos ────────────────────────────────────────────────────
  if (pantallaActual === "home") {
    return (
      <HomeScreen
        perfil={perfilUsuario}
        onNavegar={setPantallaActual}
        onCerrarSesion={() => signOut(auth)}
      />
    );
  }
  if (pantallaActual !== "chat") {
    return (
      <ScreenModulo
        modulo={pantallaActual}
        perfil={perfilUsuario}
        onVolver={() => setPantallaActual("home")}
      />
    );
  }
  // ── Chat (pantalla existente, sin cambios) ───────────────────────────────────

  return (
    <div style={{ maxWidth: 520, margin: "0 auto", height: "100vh", display: "flex", flexDirection: "column", background: "#ECEEF2" }}>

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
            <button onClick={() => signOut(auth)} style={{ fontSize: 12, color: "rgba(255,255,255,0.7)", background: "transparent", border: "none", cursor: "pointer" }}>Salir</button>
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
          <span style={{ fontSize: 11, color: "#fff", fontWeight: 500, display: "flex", alignItems: "center", gap: 4 }}>
            {modoMediado
              ? <><IcoEscudo size={13} color="#fff" /> Modo mediado</>
              : <><IcoMensaje size={13} color="#fff" /> Modo directo</>}
            {tieneMedida && <IcoCandado size={12} color="#fff" />}
          </span>
          {!tieneMedida && (
            <button onClick={() => setModoMediado(!modoMediado)} style={{ fontSize: 11, color: "#fff", background: "transparent", border: "1px solid rgba(255,255,255,0.5)", borderRadius: 12, padding: "2px 8px", cursor: "pointer", fontWeight: 600 }}>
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
              <BurbujaMensaje key={msg.id} msg={msg} usuarioActual={usuario} perfilUsuario={perfilUsuario} onPropuestaAcuerdo={(msg) => setPropuestaAcuerdo(msg)} />
            ))}
          </>
        )}
      </div>

      {estadoAsistente && (
        <PantallaAsistente clasificacion={clasificacionActual} resultado={estadoAsistente} onResponder={handleResponderAsistente} onCancelar={handleCancelarAsistente} />
      )}

      {accionPendiente && (
        <PantallaConfirmarAccion accion={accionPendiente.accion} onConfirmar={handleConfirmarAccion} />
      )}

      {errorEnvio && (
        <div style={{ margin: "0 12px 6px", padding: "10px 14px", background: "#fdf0ed", border: "1px solid #e08080", borderRadius: 10, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <p style={{ fontSize: 13, color: "#8a0000", margin: 0 }}>{errorEnvio}</p>
          <button onClick={() => setErrorEnvio(null)} style={{ fontSize: 14, color: "#8a0000", background: "transparent", border: "none", cursor: "pointer", padding: "0 4px", lineHeight: 1 }}>✕</button>
        </div>
      )}

      {cargando && !estadoAsistente && (
        <div style={{ margin: "0 12px 6px", padding: "10px 14px", background: "#f0f2f5", borderRadius: 10, textAlign: "center" }}>
          <p style={{ fontSize: 13, color: "#8696a0", margin: 0 }}>Analizando...</p>
        </div>
      )}

      <div style={{ background: "#ECEEF2", padding: "8px 12px", display: "flex", gap: 8, alignItems: "flex-end" }}>
        {/* Botón de audio */}
        <button
          onClick={() => setMostrarGrabador(true)}
          disabled={cargando || !!estadoAsistente}
          title="Grabar nota de voz"
          style={{
            width: 46, height: 46, borderRadius: "50%",
            background: "#fff", border: "1px solid #E2E6EC",
            display: "flex", alignItems: "center", justifyContent: "center",
            cursor: cargando || !!estadoAsistente ? "default" : "pointer",
            flexShrink: 0,
            opacity: cargando || !!estadoAsistente ? 0.5 : 1,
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
              if (e.key === "Enter" && !e.shiftKey && !cargando && !estadoAsistente) {
                e.preventDefault();
                handleEnviar();
              }
            }}
            placeholder={cargando ? "Analizando..." : "Escribí un mensaje"}
            disabled={cargando || !!estadoAsistente}
            autoComplete="off"
            rows={1}
            style={{ flex: 1, border: "none", outline: "none", fontSize: 15, color: "#303030", background: "transparent", resize: "none", fontFamily: "inherit", lineHeight: 1.5, maxHeight: 120, overflowY: "auto", padding: 0 }}
          />
        </div>
        <button
          onClick={handleEnviar}
          disabled={cargando || !!estadoAsistente}
          style={{ width: 46, height: 46, borderRadius: "50%", background: borrador.trim() && !cargando && !estadoAsistente ? "#5080FF" : "#B8C4D4", border: "none", cursor: borrador.trim() && !cargando && !estadoAsistente ? "pointer" : "default", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, boxShadow: "0 2px 4px rgba(0,0,0,0.15)" }}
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
        <Acuerdos salaId={salaId} usuarioActual={usuario} perfilUsuario={perfilUsuario} onCerrar={() => setMostrarAcuerdos(false)} />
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

      {mostrarCelebracion && (
        <div style={{ position: "fixed", inset: 0, background: "linear-gradient(135deg, #3060E0, #5080FF)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 300, flexDirection: "column", gap: 20, padding: 24 }}>
          <IcoAcuerdos size={80} color="rgba(255,255,255,0.95)" />
          <h2 style={{ fontSize: 26, fontWeight: 800, color: "#fff", textAlign: "center", margin: 0 }}>¡Acuerdo alcanzado!</h2>
          <div style={{ background: "rgba(255,255,255,0.15)", borderRadius: 16, padding: "16px 20px", maxWidth: 320 }}>
            <p style={{ fontSize: 14, color: "#fff", textAlign: "center", margin: 0, lineHeight: 1.6, fontStyle: "italic" }}>
              {mostrarCelebracion.replace("✅ Acuerdo alcanzado: ", "")}
            </p>
          </div>
          <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
            <IcoCelebracion size={32} color="rgba(255,255,255,0.9)" />
            <IcoCorazon size={32} color="rgba(255,255,255,0.9)" />
            <IcoCelebracion size={28} color="rgba(255,255,255,0.7)" />
          </div>
          <button onClick={() => setMostrarCelebracion(null)} style={{ marginTop: 8, padding: "12px 32px", borderRadius: 24, background: "rgba(255,255,255,0.2)", color: "#fff", border: "1px solid rgba(255,255,255,0.4)", fontSize: 15, cursor: "pointer", fontFamily: "inherit" }}>
            Cerrar
          </button>
        </div>
      )}

      {mostrarSinAcuerdo && <PantallaSinAcuerdo onCerrar={() => setMostrarSinAcuerdo(false)} />}

      {mostrarGrabador && (
        <VoiceRecorder
          onTexto={handleTextoVoz}
          onCerrar={() => setMostrarGrabador(false)}
        />
      )}

      {mostrarCoordinacion && (
        <CoordinacionRetiro
          mensajeOriginal={mensajeOriginalAsistente || ""}
          perfil={perfilUsuario}
          onConfirmar={handleCoordinacionConfirmar}
          onCancelar={handleCoordinacionCancelar}
        />
      )}

      {mostrarPreferencias && (
        <PreferenciasComunicacion
          usuario={usuario}
          onComplete={handlePreferenciasComplete}
        />
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } } * { box-sizing: border-box; }`}</style>
    </div>
  );

  async function handleEnviarTexto(texto) {
    if (!texto.trim()) return;
    await _ejecutarPipeline(texto.trim());
  }
}