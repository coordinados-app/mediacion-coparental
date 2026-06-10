import { useState, useEffect, useRef } from "react";
import { db } from "./firebase";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import OnboardingLayout from "./OnboardingLayout";
import OptionButton from "./OptionButton";
import {
  IcoAcuerdos, IcoEscudo, IcoNino, IcoMensaje,
  IcoContexto, IcoEditar, IcoAtencion, IcoCandado, IcoCheck,
} from "./components/icons";

// ─── Estilos internos ────────────────────────────────────────────────────────

const INPUT = {
  width: "100%", padding: "12px 16px", borderRadius: 12,
  border: "1px solid #e0e0e0", fontSize: 15, outline: "none",
  background: "#f9f9f9", boxSizing: "border-box", fontFamily: "inherit",
};

function Lbl({ children }) {
  return (
    <label style={{ fontSize: 13, fontWeight: 600, color: "#555", display: "block", marginBottom: 6 }}>
      {children}
    </label>
  );
}

function Aviso({ color = "#f0f9f4", border = "#c8e6c9", icon, iconColor = "#4A8050", texto, children }) {
  return (
    <div style={{ background: color, border: `1px solid ${border}`, borderRadius: 10, padding: "10px 14px", display: "flex", alignItems: "flex-start", gap: 10 }}>
      {icon && <span style={{ flexShrink: 0, marginTop: 1 }}>{icon}</span>}
      <p style={{ fontSize: 13, margin: 0, lineHeight: 1.6, color: "#303030" }}>{texto || children}</p>
    </div>
  );
}

// ─── BuscadorLugar (Google Maps Places) ─────────────────────────────────────

function BuscadorLugar({ value, onChange, placeholder }) {
  const inputRef = useRef(null);
  const onChangeRef = useRef(onChange);
  const initDone = useRef(false);
  const [mapsListo, setMapsListo] = useState(false);
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_KEY;

  useEffect(() => { onChangeRef.current = onChange; });

  useEffect(() => {
    if (!apiKey || !inputRef.current || initDone.current) return;

    const init = () => {
      if (!inputRef.current || !window.google?.maps?.places || initDone.current) return;
      initDone.current = true;
      try {
        const ac = new window.google.maps.places.Autocomplete(inputRef.current, {
          componentRestrictions: { country: "ar" },
          fields: ["name", "formatted_address"],
        });
        ac.addListener("place_changed", () => {
          const p = ac.getPlace();
          onChangeRef.current(p.name || p.formatted_address || inputRef.current.value || "");
        });
        setMapsListo(true);
      } catch (e) {
        console.error("Error inicializando Google Places:", e);
      }
    };

    if (window.google?.maps?.places) { init(); return; }

    const id = "gm-places-script";
    let script = document.getElementById(id);
    if (!script) {
      script = document.createElement("script");
      script.id = id;
      script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places&language=es&region=AR&loading=async`;
      script.async = true;
      script.onerror = () => console.error("No se pudo cargar Google Maps. Verificá la API key.");
      document.head.appendChild(script);
    }
    script.addEventListener("load", init);
    return () => script.removeEventListener("load", init);
  }, [apiKey]);

  return (
    <div style={{ position: "relative" }}>
      <input
        ref={inputRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        style={INPUT}
        autoComplete="off"
      />
      {!mapsListo && value === "" && (
        <p style={{ fontSize: 11, color: "#B8C4D4", margin: "4px 0 0 4px" }}>
          Podés escribir manualmente si el autocompletado no está disponible.
        </p>
      )}
    </div>
  );
}

// ─── CampoValidable ──────────────────────────────────────────────────────────

function CampoValidable({ label, value, enEdicion, onEditar, children }) {
  if (!enEdicion) {
    return (
      <div>
        <Lbl>{label}</Lbl>
        <div style={{ display: "flex", alignItems: "center", gap: 10, background: "#EAF1FF", border: "1px solid #c0d4f0", borderRadius: 12, padding: "10px 14px" }}>
          <IcoCheck size={16} color="#5080FF" style={{ flexShrink: 0 }} />
          <span style={{ flex: 1, fontSize: 14, color: "#1B2D4A", lineHeight: 1.5 }}>{value || "—"}</span>
          <button
            onClick={onEditar}
            style={{
              fontSize: 12, color: "#5080FF", background: "transparent",
              border: "1px solid #5080FF", borderRadius: 8,
              padding: "4px 10px", cursor: "pointer",
              whiteSpace: "nowrap", fontFamily: "inherit",
              display: "flex", alignItems: "center", gap: 4,
            }}
          >
            <IcoEditar size={11} color="#5080FF" /> Editar
          </button>
        </div>
      </div>
    );
  }
  return <div><Lbl>{label}</Lbl>{children}</div>;
}

// ─── Constantes ──────────────────────────────────────────────────────────────

const TOTAL_STEPS = 5; // pasos 1–5 (step 0 es bienvenida, no cuenta en barra)
const NINO_VACIO = { nombre: "", edad: "", colegioUbicacion: "", cuidadores: "", notas: "" };

// ─── Onboarding ──────────────────────────────────────────────────────────────

export default function Onboarding({ usuario, codigoInvitacion, onComplete }) {
  const [step, setStep] = useState(0);
  const [modo, setModo] = useState(null);
  const [cargandoModo, setCargandoModo] = useState(true);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  const [restriccion, setRestriccion] = useState(null);
  const [nino, setNino] = useState(NINO_VACIO);
  const [editandoNino, setEditandoNino] = useState({ nombre: false, edad: false, colegioUbicacion: false, cuidadores: false, notas: false });
  const [comunicacion, setComunicacion] = useState(null);
  const [dinamica, setDinamica] = useState(null);
  const [notaLibre, setNotaLibre] = useState("");

  // ── Detección de modo ──────────────────────────────────────────────────────

  useEffect(() => {
    async function detectarModo() {
      try {
        // Datos de la otra parte vía código de invitación (prioridad)
        if (codigoInvitacion) {
          const salaSnap = await getDoc(doc(db, "salas", codigoInvitacion.toUpperCase()));
          const salaData = salaSnap.exists() ? salaSnap.data() : null;
          const dc = salaData?.datosCompartidos;
          if (dc) {
            // Nuevo formato: nino guardado directamente
            if (dc.nino?.nombre) {
              setNino({ ...NINO_VACIO, ...dc.nino });
              setModo("validacion");
              setCargandoModo(false);
              return;
            }
            // Formato viejo: hijos array
            if ((dc.hijos || []).length > 0) {
              setNino({
                nombre: dc.hijos.map(h => h.nombre).filter(Boolean).join(", "),
                edad: dc.hijos.map(h => h.nombre && h.edad ? `${h.nombre}: ${h.edad} años` : "").filter(Boolean).join(", "),
                colegioUbicacion: dc.lugarColegio || dc.zonaColegio || "",
                cuidadores: "", notas: "",
              });
              setModo("validacion");
              setCargandoModo(false);
              return;
            }
          }
        }

        // Datos propios ya guardados (si tienen nombre, son válidos)
        const propioSnap = await getDoc(
          doc(db, "usuarios", usuario.uid, "perfilCoparentalCompartido", "datos")
        );
        if (propioSnap.exists() && propioSnap.data().nino?.nombre) {
          setNino({ ...NINO_VACIO, ...propioSnap.data().nino });
          setModo("validacion");
          setCargandoModo(false);
          return;
        }

        setModo("completo");
      } catch {
        setModo("completo");
      }
      setCargandoModo(false);
    }
    detectarModo();
  }, [usuario.uid, codigoInvitacion]);

  // ── Helpers ────────────────────────────────────────────────────────────────

  function actualizarNino(campo, valor) { setNino(prev => ({ ...prev, [campo]: valor })); }
  function enEdicion(campo) { return modo === "completo" || editandoNino[campo]; }
  function editar(campo) { setEditandoNino(prev => ({ ...prev, [campo]: true })); }

  function siguiente() { setError(""); setStep(s => s + 1); }
  function anterior()  { setError(""); setStep(s => s - 1); }

  // ── Guardado ───────────────────────────────────────────────────────────────

  async function handleFinalizar() {
    setCargando(true);
    setError("");
    try {
      await setDoc(doc(db, "usuarios", usuario.uid, "perfilCoparentalIndividual", "datos"), {
        restriccion, comunicacion, dinamica, notaLibre,
        uid: usuario.uid, updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, "usuarios", usuario.uid, "perfilCoparentalCompartido", "datos"), {
        nino, updatedBy: usuario.uid, updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, "usuarios", usuario.uid), {
        onboardingVisto: true,
        tieneMedidaRestriccion: restriccion === "si",
        modoMediado: restriccion === "si",
        contadorDetecciones: 0,
        email: usuario.email,
        nombrePropio: usuario.displayName || usuario.email.split("@")[0],
        nombreOtra: "La otra parte",
        nombreHijos: nino.nombre || "",
        primeraUso: serverTimestamp(),
      }, { merge: true });
      onComplete();
    } catch {
      setError("Error al guardar. Verificá tu conexión e intentá de nuevo.");
      setCargando(false);
    }
  }

  // ── Loading ────────────────────────────────────────────────────────────────

  if (cargandoModo) {
    return (
      <div style={{ minHeight: "100vh", background: "#ECE5DD", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <p style={{ color: "#8696a0" }}>Cargando...</p>
      </div>
    );
  }

  // ── STEP 0: BIENVENIDA ─────────────────────────────────────────────────────

  if (step === 0) return (
    <OnboardingLayout onNext={siguiente} nextText="Entendido, a trabajar">
      <div style={{ textAlign: "center", marginBottom: 32 }}>
        <div style={{ width: 64, height: 64, borderRadius: "50%", background: "#5080FF", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px", boxShadow: "0 4px 16px rgba(80,128,255,0.30)" }}>
          <IcoAcuerdos size={30} color="#fff" />
        </div>
        <h1 style={{ fontSize: 22, fontWeight: 800, color: "#1B2D4A", margin: 0, letterSpacing: -0.3 }}>COOPAR</h1>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <p style={{ fontSize: 15, color: "#303030", lineHeight: 1.65, margin: 0 }}>
          Sabemos que comunicarse en estos temas no siempre es simple.
        </p>
        <p style={{ fontSize: 15, color: "#303030", lineHeight: 1.65, margin: 0 }}>
          Estamos para ayudarte a decir las cosas de forma clara y respetuosa, sin hacerte perder tiempo.
        </p>
        <p style={{ fontSize: 15, color: "#303030", lineHeight: 1.65, margin: 0 }}>
          Antes de enviar un mensaje, podemos sugerir cambios o hacerte alguna pregunta. En algunos casos, si el contenido no es adecuado, no se va a enviar tal como está.
        </p>
        <p style={{ fontSize: 15, color: "#303030", lineHeight: 1.65, margin: 0 }}>
          Con el uso, vamos a ir entendiendo mejor cómo es tu dinámica, para ayudarte cada vez mejor.
        </p>
      </div>
    </OnboardingLayout>
  );

  // ── STEP 1: RESTRICCIÓN ────────────────────────────────────────────────────

  if (step === 1) return (
    <OnboardingLayout
      step={1} totalSteps={TOTAL_STEPS}
      Icon={IcoEscudo} title="Información importante"
      subtitle="Para poder ayudarte mejor, necesitamos saber si hay alguna medida vigente que limite el contacto entre ustedes."
      onBack={anterior}
      onNext={() => { if (restriccion === null) { setError("Seleccioná una opción."); return; } siguiente(); }}
      error={error}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
        <Lbl>¿Existe alguna restricción de acercamiento o de contacto vigente?</Lbl>
        <OptionButton label="Sí" selected={restriccion === "si"} onClick={() => setRestriccion("si")} />
        <OptionButton label="No" selected={restriccion === "no"} onClick={() => setRestriccion("no")} />
      </div>
      {restriccion === "si" && (
        <Aviso color="#fdf0ed" border="#e08080" icon={<IcoAtencion size={15} color="#c0392b" />}>
          La app va a funcionar siempre en modo mediado mientras esta medida esté vigente.
        </Aviso>
      )}
    </OnboardingLayout>
  );

  // ── STEP 2: NIÑO ──────────────────────────────────────────────────────────

  if (step === 2) return (
    <OnboardingLayout
      step={2} totalSteps={TOTAL_STEPS}
      Icon={IcoNino} title="Sobre tu hijo/a"
      onBack={anterior}
      onNext={() => { if (!nino.nombre.trim()) { setError("Ingresá el nombre del hijo/a."); return; } siguiente(); }}
      error={error}
    >
      {modo === "validacion" && (
        <div style={{ marginBottom: 16 }}>
          <Aviso color="#EAF1FF" border="#c0d4f0">
            La otra parte ya completó estos datos. Revisalos y editá lo que no sea correcto.
          </Aviso>
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <CampoValidable label="Nombre" value={nino.nombre} enEdicion={enEdicion("nombre")} onEditar={() => editar("nombre")}>
          <input style={INPUT} placeholder="Nombre de tu hijo/a" value={nino.nombre} onChange={(e) => actualizarNino("nombre", e.target.value)} />
        </CampoValidable>

        <CampoValidable label="Edad" value={nino.edad} enEdicion={enEdicion("edad")} onEditar={() => editar("edad")}>
          <input style={INPUT} placeholder="Ej: 7 años" value={nino.edad} onChange={(e) => actualizarNino("edad", e.target.value)} />
        </CampoValidable>

        <CampoValidable label="Colegio / ubicación" value={nino.colegioUbicacion} enEdicion={enEdicion("colegioUbicacion")} onEditar={() => editar("colegioUbicacion")}>
          <BuscadorLugar value={nino.colegioUbicacion} onChange={(v) => actualizarNino("colegioUbicacion", v)} placeholder="Nombre o zona del colegio" />
        </CampoValidable>

        <CampoValidable label="¿Con quién está habitualmente?" value={nino.cuidadores} enEdicion={enEdicion("cuidadores")} onEditar={() => editar("cuidadores")}>
          <input style={INPUT} placeholder="Ej: Conmigo durante la semana" value={nino.cuidadores} onChange={(e) => actualizarNino("cuidadores", e.target.value)} />
        </CampoValidable>

        <CampoValidable label="Notas (opcional)" value={nino.notas} enEdicion={enEdicion("notas")} onEditar={() => editar("notas")}>
          <textarea style={{ ...INPUT, resize: "none" }} placeholder="Algo más que sea útil saber" rows={3} value={nino.notas} onChange={(e) => actualizarNino("notas", e.target.value)} />
        </CampoValidable>
      </div>
    </OnboardingLayout>
  );

  // ── STEP 3: COMUNICACIÓN ───────────────────────────────────────────────────

  if (step === 3) return (
    <OnboardingLayout
      step={3} totalSteps={TOTAL_STEPS}
      Icon={IcoMensaje} title="¿Cómo es hoy la comunicación?"
      onBack={anterior}
      onNext={() => { if (!comunicacion) { setError("Seleccioná una opción."); return; } siguiente(); }}
      error={error}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
        <OptionButton label="Fluida"                                     selected={comunicacion === "fluida"}         onClick={() => setComunicacion("fluida")} />
        <OptionButton label="A veces cuesta"                             selected={comunicacion === "a_veces_cuesta"} onClick={() => setComunicacion("a_veces_cuesta")} />
        <OptionButton label="La mayor parte del tiempo es difícil"       selected={comunicacion === "dificil"}        onClick={() => setComunicacion("dificil")} />
      </div>
      <Aviso icon={<IcoCandado size={14} color="#4A8050" />}>Esta respuesta es privada y no se comparte con la otra parte.</Aviso>
    </OnboardingLayout>
  );

  // ── STEP 4: DINÁMICA ───────────────────────────────────────────────────────

  if (step === 4) return (
    <OnboardingLayout
      step={4} totalSteps={TOTAL_STEPS}
      Icon={IcoContexto} title="¿Cómo se organizan hoy?"
      onBack={anterior}
      onNext={() => { if (!dinamica) { setError("Seleccioná una opción."); return; } siguiente(); }}
      error={error}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
        <OptionButton label="Nos vamos arreglando"                                  selected={dinamica === "informal"}          onClick={() => setDinamica("informal")} />
        <OptionButton label="Tenemos acuerdos claros, sin nada judicial"             selected={dinamica === "acuerdos_claros"}   onClick={() => setDinamica("acuerdos_claros")} />
        <OptionButton label="Hay un acuerdo judicial y en general se cumple"         selected={dinamica === "judicial_cumple"}   onClick={() => setDinamica("judicial_cumple")} />
        <OptionButton label="Hay acuerdo judicial, pero a veces no se cumple"        selected={dinamica === "judicial_incumple"} onClick={() => setDinamica("judicial_incumple")} />
        <OptionButton label="Estamos bastante desorganizados"                        selected={dinamica === "desorganizados"}    onClick={() => setDinamica("desorganizados")} />
      </div>
      <Aviso icon={<IcoCandado size={14} color="#4A8050" />}>Esta respuesta es privada y no se comparte con la otra parte.</Aviso>
    </OnboardingLayout>
  );

  // ── STEP 5: NOTA FINAL ─────────────────────────────────────────────────────

  return (
    <OnboardingLayout
      step={5} totalSteps={TOTAL_STEPS}
      Icon={IcoEditar} title="Una última cosa"
      subtitle="Algo que creas importante para entender mejor la situación, cómo estás, o cómo ves a tu hijo/a."
      onBack={anterior}
      onNext={handleFinalizar}
      nextText="Comenzar →"
      cargando={cargando}
      error={error}
    >
      <textarea
        value={notaLibre}
        onChange={(e) => setNotaLibre(e.target.value)}
        placeholder="Es opcional, pero nos ayuda a ayudarte mejor..."
        rows={5}
        style={{ ...INPUT, resize: "none", marginBottom: 16 }}
      />
      <Aviso icon={<IcoCandado size={14} color="#4A8050" />}>Toda la información es confidencial y solo se usa para personalizar la asistencia.</Aviso>
    </OnboardingLayout>
  );
}
