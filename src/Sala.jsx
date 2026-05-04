import { useState, useEffect } from "react";
import { db } from "./firebase";
import { IcoCandado, IcoExito } from "./components/icons";
import { doc, setDoc, getDoc, updateDoc } from "firebase/firestore";

function generarCodigo() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export default function Sala({ usuario, perfilUsuario, codigoInvitacion, onSalaLista }) {
  const [modo, setModo] = useState(null);
  const [codigo, setCodigo] = useState("");
  const [codigoIngresado, setCodigoIngresado] = useState(codigoInvitacion || "");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    if (codigoInvitacion) setModo("unirse");
  }, [codigoInvitacion]);

  async function handleCrearSala() {
    setCargando(true);
    const nuevoCodigo = generarCodigo();

    // Traer datos del hijo completados en el onboarding
    let ninoData = {};
    try {
      const ninoSnap = await getDoc(doc(db, "usuarios", usuario.uid, "perfilCoparentalCompartido", "datos"));
      if (ninoSnap.exists()) ninoData = ninoSnap.data().nino || {};
    } catch {}

    setCodigo(nuevoCodigo);
    setModo("codigo");
    await setDoc(doc(db, "salas", nuevoCodigo), {
      codigo: nuevoCodigo,
      creadoPor: usuario.uid,
      participantes: [usuario.uid],
      nombres: { [usuario.uid]: perfilUsuario.nombrePropio },
      creadoEn: new Date(),
      datosCompartidos: {
        nino: ninoData,
        hijos: perfilUsuario.hijos || [],
        convivencia: perfilUsuario.convivencia || "",
        tieneColegio: perfilUsuario.tieneColegio || false,
        tipoColegio: perfilUsuario.tipoColegio || "",
        nombreColegio: perfilUsuario.nombreColegio || "",
        lugarColegio: perfilUsuario.lugarColegio || "",
        tieneAcuerdoJudicial: perfilUsuario.tieneAcuerdoJudicial || false,
        descripcionJudicial: perfilUsuario.descripcionJudicial || "",
        tieneMedidaRestriccion: perfilUsuario.tieneMedidaRestriccion || false,
        nombreCreador: perfilUsuario.nombrePropio,
        nombreOtra: perfilUsuario.nombreOtra,
      },
    });
    await updateDoc(doc(db, "usuarios", usuario.uid), { salaId: nuevoCodigo });
    setCargando(false);
  }

  async function handleUnirse() {
    if (!codigoIngresado.trim()) return;
    setCargando(true);
    setError("");
    const cod = codigoIngresado.trim().toUpperCase();
    const salaRef = doc(db, "salas", cod);
    const sala = await getDoc(salaRef);
    if (!sala.exists()) {
      setError("El código no existe. Verificá que esté bien escrito.");
      setCargando(false);
      return;
    }
    const data = sala.data();
    if (data.participantes.includes(usuario.uid)) {
      await updateDoc(doc(db, "usuarios", usuario.uid), { salaId: cod });
      onSalaLista(cod);
      setCargando(false);
      return;
    }
    if (data.participantes.length >= 2) {
      setError("Esta sala ya tiene dos participantes.");
      setCargando(false);
      return;
    }
    await updateDoc(salaRef, {
      participantes: [...data.participantes, usuario.uid],
      nombres: { ...data.nombres, [usuario.uid]: perfilUsuario.nombrePropio },
    });
    await updateDoc(doc(db, "usuarios", usuario.uid), { salaId: cod });
    onSalaLista(cod);
    setCargando(false);
  }

  function handleEnviarWhatsApp() {
    const url = `https://mediacion-coparental.web.app?codigo=${codigo}`;
    const mensaje = `Hola! Te invito a usar COOPAR, una app para coordinar todo lo relacionado con los chicos de forma ordenada.\n\n1. Entrá a este link: ${url}\n2. Creá tu cuenta\n3. Completá tu perfil\n4. El código de sala se va a cargar automáticamente\n\nCódigo por si lo necesitás: *${codigo}*`;
    window.open(`https://wa.me/?text=${encodeURIComponent(mensaje)}`, "_blank");
  }

  const btnPrimario = {
    width: "100%", padding: "14px", borderRadius: 14,
    background: "#5080FF", color: "#fff", border: "none",
    fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit",
  };

  return (
    <div style={{ minHeight: "100vh", background: "#F1F3F6", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div style={{ background: "#fff", borderRadius: 20, padding: "32px 28px", width: "100%", maxWidth: 420, boxShadow: "0 4px 20px rgba(0,0,0,0.08)" }}>

        {/* ── Selección inicial ── */}
        {!modo && (
          <>
            <div style={{ textAlign: "center", marginBottom: 28 }}>
              <div style={{ width: 56, height: 56, borderRadius: "50%", background: "#EAF1FF", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
                <IcoCandado size={28} color="#5080FF" />
              </div>
              <h2 style={{ fontSize: 18, fontWeight: 700, color: "#1B2D4A", marginBottom: 8 }}>
                Conectate con {perfilUsuario?.nombreOtra || "la otra parte"}
              </h2>
              <p style={{ fontSize: 14, color: "#7A8594", lineHeight: 1.6, margin: 0 }}>
                Para comenzar necesitás estar en la misma sala.
              </p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <button
                onClick={handleCrearSala}
                disabled={cargando}
                style={{ padding: "16px 20px", borderRadius: 14, background: "#5080FF", color: "#fff", border: "none", fontSize: 15, fontWeight: 600, cursor: "pointer", textAlign: "left", display: "flex", alignItems: "center", gap: 14, fontFamily: "inherit" }}
              >
                <span style={{ fontSize: 22, fontWeight: 700, lineHeight: 1 }}>+</span>
                <div>
                  <p style={{ margin: 0, fontWeight: 700 }}>Crear sala nueva</p>
                  <p style={{ margin: 0, fontSize: 12, opacity: 0.8 }}>Generás un código y se lo enviás a {perfilUsuario?.nombreOtra || "la otra parte"}</p>
                </div>
              </button>

              <button
                onClick={() => setModo("unirse")}
                style={{ padding: "16px 20px", borderRadius: 14, background: "#F1F3F6", color: "#1B2D4A", border: "1px solid #E2E6EC", fontSize: 15, fontWeight: 600, cursor: "pointer", textAlign: "left", display: "flex", alignItems: "center", gap: 14, fontFamily: "inherit" }}
              >
                <IcoCandado size={22} color="#5080FF" />
                <div>
                  <p style={{ margin: 0, fontWeight: 700 }}>Unirme a una sala</p>
                  <p style={{ margin: 0, fontSize: 12, color: "#7A8594" }}>Ya tenés un código que te compartieron</p>
                </div>
              </button>
            </div>
          </>
        )}

        {/* ── Sala creada ── */}
        {modo === "codigo" && (
          <>
            <div style={{ textAlign: "center", marginBottom: 24 }}>
              <div style={{ width: 56, height: 56, borderRadius: "50%", background: "#EAF1FF", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
                <IcoExito size={28} color="#5080FF" />
              </div>
              <h2 style={{ fontSize: 18, fontWeight: 700, color: "#1B2D4A", marginBottom: 8 }}>¡Sala creada!</h2>
              <p style={{ fontSize: 14, color: "#7A8594", lineHeight: 1.6, margin: 0 }}>
                Compartí este código con {perfilUsuario?.nombreOtra || "la otra parte"} para que pueda unirse.
              </p>
            </div>

            <div style={{ background: "#EAF1FF", border: "2px solid #5080FF", borderRadius: 16, padding: "20px", textAlign: "center", marginBottom: 20 }}>
              <p style={{ fontSize: 11, fontWeight: 600, color: "#5080FF", textTransform: "uppercase", letterSpacing: 1, marginBottom: 8, margin: "0 0 8px" }}>Tu código de sala</p>
              <p style={{ fontSize: 40, fontWeight: 800, color: "#1B2D4A", letterSpacing: 8, margin: 0 }}>{codigo}</p>
            </div>

            <button
              onClick={handleEnviarWhatsApp}
              style={{ ...btnPrimario, marginBottom: 10, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="white">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
              </svg>
              Invitar por WhatsApp
            </button>

            <button
              onClick={() => onSalaLista(codigo)}
              style={{ ...btnPrimario, background: "transparent", color: "#5080FF", border: "1px solid #5080FF" }}
            >
              Ir al chat →
            </button>
          </>
        )}

        {/* ── Unirse a sala ── */}
        {modo === "unirse" && (
          <>
            <div style={{ textAlign: "center", marginBottom: 24 }}>
              <div style={{ width: 56, height: 56, borderRadius: "50%", background: "#EAF1FF", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
                <IcoCandado size={28} color="#5080FF" />
              </div>
              <h2 style={{ fontSize: 18, fontWeight: 700, color: "#1B2D4A", marginBottom: 8 }}>Ingresá el código</h2>
              <p style={{ fontSize: 14, color: "#7A8594", lineHeight: 1.6, margin: 0 }}>
                {codigoInvitacion
                  ? "Detectamos tu código de invitación. Tocá Unirme para continuar."
                  : `Escribí el código que te compartió ${perfilUsuario?.nombreOtra || "la otra parte"}.`}
              </p>
            </div>

            <input
              type="text"
              value={codigoIngresado}
              onChange={(e) => setCodigoIngresado(e.target.value.toUpperCase())}
              placeholder="Ej: ABC123"
              maxLength={6}
              style={{
                width: "100%", padding: "16px", borderRadius: 12,
                border: "2px solid #E2E6EC", fontSize: 28, fontWeight: 700,
                textAlign: "center", letterSpacing: 8, background: "#F1F3F6",
                outline: "none", boxSizing: "border-box", marginBottom: 12,
                color: "#1B2D4A", fontFamily: "inherit",
              }}
            />

            {error && (
              <p style={{ fontSize: 13, color: "#c0392b", background: "#fdf0ed", borderRadius: 8, padding: "8px 12px", marginBottom: 12 }}>{error}</p>
            )}

            <button
              onClick={handleUnirse}
              disabled={codigoIngresado.length < 6 || cargando}
              style={{ ...btnPrimario, background: codigoIngresado.length === 6 && !cargando ? "#5080FF" : "#B8C4D4", marginBottom: 10 }}
            >
              {cargando ? "Verificando..." : "Unirme →"}
            </button>

            {!codigoInvitacion && (
              <button
                onClick={() => { setModo(null); setError(""); }}
                style={{ width: "100%", padding: "12px", borderRadius: 14, background: "transparent", color: "#7A8594", border: "none", fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}
              >
                Volver
              </button>
            )}
          </>
        )}

      </div>
    </div>
  );
}
