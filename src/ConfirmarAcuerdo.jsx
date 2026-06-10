import { useState } from "react";
import { db } from "./firebase";
import { IcoAcuerdos, IcoCaritaTriste, IcoCelebracion, IcoCorazon, IcoCheck, IcoMensaje, IcoCerrar } from "./components/icons";
import { collection, addDoc, serverTimestamp, doc, setDoc } from "firebase/firestore";
import { categorizarAcuerdo } from "./mediador";

export default function ConfirmarAcuerdo({ mensaje, salaId, perfilUsuario, usuarioActual, onAcuerdo, onRechazo, onCerrar, onPuntoDeVista, generarSintesisAcuerdo }) {
  const [etapa, setEtapa] = useState("opciones");
  const [sintesis, setSintesis] = useState("");
  const [generando, setGenerando] = useState(false);
  const [puntoDeVista, setPuntoDeVista] = useState("");

  async function handleAcuerdo() {
    if (!salaId) return;
    setGenerando(true);
    const texto = await generarSintesisAcuerdo(mensaje, perfilUsuario);
    setSintesis(texto);
    setGenerando(false);
    setEtapa("sintesis");
  }

  async function handleConfirmarSintesis() {
    if (!salaId) return;
    const categoria = await categorizarAcuerdo(sintesis);
    await addDoc(collection(db, "salas", salaId, "acuerdos"), {
      texto: sintesis,
      mensajeOriginal: mensaje,
      timestamp: serverTimestamp(),
      nombreA: perfilUsuario?.nombrePropio || "Parte A",
      nombreB: perfilUsuario?.nombreOtra || "Parte B",
      creadoPor: usuarioActual.uid,
      estado: "activo",
      categoria,
    });
    await addDoc(collection(db, "salas", salaId, "mensajes"), {
      autorId: "sistema",
      autorEmail: "sistema",
      original: `✅ Acuerdo alcanzado: ${sintesis}`,
      transformado: `✅ Acuerdo alcanzado: ${sintesis}`,
      mediado: true,
      esAutomatico: true,
      esAcuerdoConfirmado: true,
      timestamp: serverTimestamp(),
    });
    setEtapa("celebracion");
    setTimeout(() => onAcuerdo(), 3500);
  }

  async function handlePuntoDeVista() {
    if (!puntoDeVista.trim() || !salaId) return;
    onCerrar();
    onPuntoDeVista(puntoDeVista);
  }

  async function handleNoAcuerdo() {
    if (!salaId) return;
    await addDoc(collection(db, "salas", salaId, "mensajes"), {
      autorId: "sistema",
      autorEmail: "sistema",
      original: "❌ No se llegó a un acuerdo en este tema.",
      transformado: "❌ No se llegó a un acuerdo en este tema.",
      mediado: true,
      esAutomatico: true,
      esNoAcuerdo: true,
      timestamp: serverTimestamp(),
    });
    setEtapa("no_acuerdo");
    setTimeout(() => onRechazo(), 3000);
  }

  if (etapa === "celebracion") {
    return (
      <div style={{ position: "fixed", inset: 0, background: "linear-gradient(135deg, #3060E0, #5080FF)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 300, flexDirection: "column", gap: 20, padding: 24 }}>
        <IcoAcuerdos size={80} color="rgba(255,255,255,0.95)" />
        <h2 style={{ fontSize: 26, fontWeight: 800, color: "#fff", textAlign: "center", margin: 0 }}>¡Acuerdo alcanzado!</h2>
        <div style={{ background: "rgba(255,255,255,0.15)", borderRadius: 16, padding: "16px 20px", maxWidth: 320 }}>
          <p style={{ fontSize: 14, color: "#fff", textAlign: "center", margin: 0, lineHeight: 1.6, fontStyle: "italic" }}>{sintesis}</p>
        </div>
        <p style={{ fontSize: 14, color: "rgba(255,255,255,0.75)", textAlign: "center", maxWidth: 280, lineHeight: 1.5, margin: 0 }}>
          El acuerdo quedó registrado para ambas partes.
        </p>
        <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
          <IcoCelebracion size={32} color="rgba(255,255,255,0.9)" />
          <IcoCorazon size={32} color="rgba(255,255,255,0.9)" />
          <IcoCelebracion size={28} color="rgba(255,255,255,0.7)" />
        </div>
      </div>
    );
  }

  if (etapa === "no_acuerdo") {
    return (
      <div style={{ position: "fixed", inset: 0, background: "rgba(200, 80, 0, 0.95)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 300, flexDirection: "column", gap: 16, padding: 24 }}>
        <IcoCaritaTriste size={80} color="rgba(255,255,255,0.9)" />
        <h2 style={{ fontSize: 24, fontWeight: 800, color: "#fff", textAlign: "center", margin: 0 }}>No hay acuerdo</h2>
        <p style={{ fontSize: 15, color: "#ffe0cc", textAlign: "center", maxWidth: 280, lineHeight: 1.5 }}>
          Cada uno puede resolver según su criterio por ahora.
        </p>
      </div>
    );
  }

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", zIndex: 200 }}>
      <div style={{ background: "#fff", borderRadius: "20px 20px 0 0", padding: "24px 20px 32px", width: "100%", maxWidth: 520, margin: "0 auto", maxHeight: "85vh", overflowY: "auto" }}>
        <div style={{ width: 36, height: 4, background: "#e0e0e0", borderRadius: 2, margin: "0 auto 20px" }} />

        <div style={{ textAlign: "center", marginBottom: 20 }}>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 10 }}><IcoAcuerdos size={36} color="#5080FF" /></div>
          <h3 style={{ fontSize: 17, fontWeight: 700, color: "#5080FF", marginBottom: 6 }}>Propuesta de acuerdo</h3>
          <p style={{ fontSize: 13, color: "#8696a0", lineHeight: 1.5, margin: 0 }}>
            La otra parte hizo una propuesta. ¿Qué querés hacer?
          </p>
        </div>

        <div style={{ background: "#DCF8C6", borderRadius: 12, padding: "14px 16px", marginBottom: 20, border: "1px solid #c3e6a8" }}>
          <p style={{ fontSize: 15, color: "#303030", margin: 0, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{mensaje}</p>
        </div>

        {etapa === "opciones" && (
          <>
            <button onClick={handleAcuerdo} disabled={generando} style={{ width: "100%", padding: "14px", borderRadius: 24, background: generando ? "#ddd" : "#25D366", color: "#fff", border: "none", fontSize: 15, fontWeight: 700, cursor: generando ? "default" : "pointer", marginBottom: 10, fontFamily: "inherit" }}>
              {generando ? "Generando síntesis..." : <><IcoCheck size={15} color="#fff" style={{ verticalAlign: "middle", marginRight: 6 }} /> Estoy de acuerdo</>}
            </button>
            <button onClick={() => setEtapa("punto_de_vista")} style={{ width: "100%", padding: "14px", borderRadius: 24, background: "#fff3e0", color: "#e65100", border: "1px solid #ffcc80", fontSize: 15, fontWeight: 600, cursor: "pointer", marginBottom: 10, fontFamily: "inherit" }}>
              <IcoMensaje size={15} color="#e65100" style={{ verticalAlign: "middle", marginRight: 6 }} /> Quiero agregar mi punto de vista
            </button>
            <button onClick={handleNoAcuerdo} style={{ width: "100%", padding: "14px", borderRadius: 24, background: "transparent", color: "#993c1d", border: "1px solid #993c1d", fontSize: 15, cursor: "pointer", marginBottom: 8, fontFamily: "inherit" }}>
              <IcoCerrar size={15} color="#993c1d" style={{ verticalAlign: "middle", marginRight: 6 }} /> No estoy de acuerdo
            </button>
            <button onClick={onCerrar} style={{ width: "100%", padding: "12px", borderRadius: 24, background: "transparent", color: "#8696a0", border: "none", fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
              Responder más tarde
            </button>
          </>
        )}

        {etapa === "punto_de_vista" && (
          <>
            <div style={{ background: "#fff3e0", borderRadius: 10, padding: "12px 14px", marginBottom: 16, border: "1px solid #ffcc80" }}>
              <p style={{ fontSize: 14, color: "#e65100", margin: 0, lineHeight: 1.6 }}>
                Contame con qué partes estás de acuerdo y con qué no. Así podemos encontrar un punto en común.
              </p>
            </div>
            <textarea
              value={puntoDeVista}
              onChange={(e) => setPuntoDeVista(e.target.value)}
              placeholder="Ej: Estoy de acuerdo en revisar la cuota, pero no en que sea equitativa porque Juan vive conmigo..."
              rows={4}
              style={{ width: "100%", padding: "12px 14px", borderRadius: 10, border: "1px solid #e0e0e0", fontSize: 14, background: "#f9f9f9", outline: "none", resize: "none", boxSizing: "border-box", lineHeight: 1.5, marginBottom: 12, fontFamily: "inherit" }}
            />
            <button onClick={handlePuntoDeVista} disabled={!puntoDeVista.trim()} style={{ width: "100%", padding: "13px", borderRadius: 24, background: puntoDeVista.trim() ? "#075E54" : "#ddd", color: "#fff", border: "none", fontSize: 15, fontWeight: 600, cursor: puntoDeVista.trim() ? "pointer" : "default", marginBottom: 8, fontFamily: "inherit" }}>
              Enviar mi punto de vista →
            </button>
            <button onClick={() => setEtapa("opciones")} style={{ width: "100%", padding: "12px", borderRadius: 24, background: "transparent", color: "#8696a0", border: "none", fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
              Volver
            </button>
          </>
        )}

        {etapa === "sintesis" && (
          <>
            <div style={{ background: "#e8f5e9", borderRadius: 10, padding: "12px 14px", marginBottom: 16, border: "1px solid #c8e6c9" }}>
              <p style={{ fontSize: 11, fontWeight: 600, color: "#075E54", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 }}>Síntesis del acuerdo</p>
              <p style={{ fontSize: 14, color: "#303030", margin: 0, lineHeight: 1.5 }}>{sintesis}</p>
            </div>
            <div style={{ background: "#FFF9C4", borderRadius: 8, padding: "8px 12px", marginBottom: 16 }}>
              <p style={{ fontSize: 12, color: "#7a6000", margin: 0 }}>✦ Revisá que refleje lo que acordaron. Si está bien, confirmá.</p>
            </div>
            <button onClick={handleConfirmarSintesis} style={{ width: "100%", padding: "14px", borderRadius: 24, background: "#25D366", color: "#fff", border: "none", fontSize: 16, fontWeight: 700, cursor: "pointer", marginBottom: 10, fontFamily: "inherit" }}>
              <IcoCheck size={15} color="#fff" style={{ verticalAlign: "middle", marginRight: 6 }} /> Confirmar acuerdo
            </button>
            <button onClick={() => setEtapa("opciones")} style={{ width: "100%", padding: "12px", borderRadius: 24, background: "transparent", color: "#8696a0", border: "none", fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
              Volver
            </button>
          </>
        )}
      </div>
    </div>
  );
}