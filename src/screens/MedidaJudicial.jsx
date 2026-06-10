import { useState } from "react";
import { db } from "../firebase";
import { doc, updateDoc, serverTimestamp } from "firebase/firestore";
import { IcoCandado, IcoEscudo, IcoCheck, IcoVolver, IcoAtencion } from "../components/icons";

const MOTIVOS = [
  { id: "vencimiento",  label: "Venció el plazo judicial" },
  { id: "revocacion",   label: "Fue revocada judicialmente" },
  { id: "acuerdo",      label: "Por acuerdo entre las partes" },
  { id: "otro",         label: "Otro motivo" },
];

const BTN = {
  width: "100%", padding: "14px", borderRadius: 14,
  fontSize: 15, fontWeight: 700, cursor: "pointer",
  border: "none", fontFamily: "inherit",
};

export default function MedidaJudicial({ usuario, onVolver, onMedidaCesada }) {
  const [paso, setPaso] = useState("estado"); // "estado" | "motivo" | "confirmacion"
  const [motivo, setMotivo] = useState(null);
  const [acepta, setAcepta] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  async function handleConfirmar() {
    if (!acepta) { setError("Tenés que marcar la declaración jurada para continuar."); return; }
    setCargando(true);
    setError("");
    try {
      await updateDoc(doc(db, "usuarios", usuario.uid), {
        tieneMedidaRestriccion: false,
        medidaCesada: {
          fecha: serverTimestamp(),
          motivo,
          uid: usuario.uid,
        },
      });
      onMedidaCesada();
    } catch {
      setError("Error al guardar. Verificá tu conexión e intentá de nuevo.");
      setCargando(false);
    }
  }

  return (
    <div style={{ maxWidth: 520, margin: "0 auto", minHeight: "100vh", background: "#F1F3F6", fontFamily: "'Inter', system-ui, sans-serif" }}>

      {/* Header */}
      <div style={{ background: "#fff", padding: "12px 16px", display: "flex", alignItems: "center", gap: 12, boxShadow: "0 1px 4px rgba(0,0,0,0.06)", position: "sticky", top: 0, zIndex: 10 }}>
        <button onClick={onVolver} style={{ background: "transparent", border: "none", cursor: "pointer", padding: 4, display: "flex", alignItems: "center" }}>
          <IcoVolver size={22} color="#1B2D4A" />
        </button>
        <h1 style={{ fontSize: 17, fontWeight: 700, color: "#1B2D4A", margin: 0 }}>Medida judicial</h1>
      </div>

      <div style={{ padding: "24px 20px" }}>

        {/* ── PASO: ESTADO ── */}
        {paso === "estado" && (
          <>
            <div style={{ background: "#fff3f0", border: "1px solid #e08080", borderRadius: 16, padding: "20px", marginBottom: 20, display: "flex", gap: 14, alignItems: "flex-start" }}>
              <div style={{ width: 44, height: 44, borderRadius: "50%", background: "#fde0d8", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <IcoCandado size={22} color="#c0392b" />
              </div>
              <div>
                <p style={{ fontSize: 15, fontWeight: 700, color: "#c0392b", margin: "0 0 6px" }}>Medida de restricción activa</p>
                <p style={{ fontSize: 13.5, color: "#303030", lineHeight: 1.6, margin: 0 }}>
                  Declaraste durante el registro que existe una medida de restricción vigente. Mientras esté activa, la app funciona exclusivamente en modo mediado.
                </p>
              </div>
            </div>

            <div style={{ background: "#fff", borderRadius: 14, padding: "16px", marginBottom: 20, boxShadow: "0 1px 6px rgba(0,0,0,0.06)" }}>
              <p style={{ fontSize: 13, fontWeight: 700, color: "#1B2D4A", margin: "0 0 8px" }}>¿Qué implica esto?</p>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {[
                  "Todos los mensajes pasan por el asistente antes de enviarse.",
                  "No es posible solicitar modo de comunicación directa.",
                  "La restricción aplica a ambas partes de la sala.",
                ].map((txt, i) => (
                  <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                    <IcoCheck size={15} color="#5080FF" style={{ flexShrink: 0, marginTop: 2 }} />
                    <p style={{ fontSize: 13.5, color: "#555", margin: 0, lineHeight: 1.5 }}>{txt}</p>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ background: "#EAF1FF", border: "1px solid #c0d4f0", borderRadius: 12, padding: "12px 16px", marginBottom: 24 }}>
              <p style={{ fontSize: 12.5, color: "#1B2D4A", margin: 0, lineHeight: 1.6 }}>
                Si la medida ya no está vigente, podés informarlo. La declaración tiene carácter de <strong>declaración jurada</strong>.
              </p>
            </div>

            <button
              onClick={() => setPaso("motivo")}
              style={{ ...BTN, background: "#5080FF", color: "#fff" }}
            >
              Informar que la medida cesó
            </button>
          </>
        )}

        {/* ── PASO: MOTIVO ── */}
        {paso === "motivo" && (
          <>
            <p style={{ fontSize: 16, fontWeight: 700, color: "#1B2D4A", margin: "0 0 6px" }}>¿Por qué cesó la medida?</p>
            <p style={{ fontSize: 13.5, color: "#7A8594", margin: "0 0 20px", lineHeight: 1.5 }}>Seleccioná el motivo que corresponda.</p>

            <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 24 }}>
              {MOTIVOS.map(m => (
                <button
                  key={m.id}
                  onClick={() => setMotivo(m.id)}
                  style={{
                    width: "100%", padding: "14px 16px", borderRadius: 12, textAlign: "left",
                    border: motivo === m.id ? "2px solid #5080FF" : "1.5px solid #e0e0e0",
                    background: motivo === m.id ? "#EAF1FF" : "#fff",
                    fontSize: 14.5, fontWeight: motivo === m.id ? 600 : 400,
                    color: motivo === m.id ? "#1B2D4A" : "#303030",
                    cursor: "pointer", fontFamily: "inherit",
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                  }}
                >
                  {m.label}
                  {motivo === m.id && <IcoCheck size={16} color="#5080FF" />}
                </button>
              ))}
            </div>

            <button
              onClick={() => { if (!motivo) { setError("Seleccioná un motivo."); return; } setError(""); setPaso("confirmacion"); }}
              style={{ ...BTN, background: "#5080FF", color: "#fff", marginBottom: 10 }}
            >
              Continuar
            </button>
            <button onClick={() => { setError(""); setPaso("estado"); }} style={{ ...BTN, background: "transparent", color: "#5080FF", border: "1.5px solid #5080FF" }}>
              Volver
            </button>
            {error && <p style={{ color: "#c0392b", fontSize: 13, textAlign: "center", marginTop: 10 }}>{error}</p>}
          </>
        )}

        {/* ── PASO: CONFIRMACIÓN DDJJ ── */}
        {paso === "confirmacion" && (
          <>
            <div style={{ background: "#FFFBEB", border: "1px solid #F9C84A", borderLeft: "4px solid #F9C84A", borderRadius: 12, padding: "14px 16px", marginBottom: 20, display: "flex", gap: 10, alignItems: "flex-start" }}>
              <IcoAtencion size={18} color="#7a6000" style={{ flexShrink: 0, marginTop: 1 }} />
              <p style={{ fontSize: 13, color: "#7a6000", margin: 0, lineHeight: 1.6 }}>
                Estás a punto de declarar, bajo carácter de <strong>declaración jurada</strong>, que la medida de restricción ya no se encuentra vigente. Esta acción queda registrada con fecha y hora.
              </p>
            </div>

            <div style={{ background: "#fff", borderRadius: 14, padding: "16px", marginBottom: 20, boxShadow: "0 1px 6px rgba(0,0,0,0.06)" }}>
              <p style={{ fontSize: 13, fontWeight: 700, color: "#1B2D4A", margin: "0 0 10px" }}>Declaración</p>
              <p style={{ fontSize: 13.5, color: "#303030", lineHeight: 1.7, margin: "0 0 16px" }}>
                Yo, titular de esta cuenta, declaro bajo juramento que la medida de restricción de contacto que declaré al registrarme en esta aplicación ha cesado en virtud de: <strong>{MOTIVOS.find(m => m.id === motivo)?.label?.toLowerCase()}</strong>.
              </p>
              <p style={{ fontSize: 12.5, color: "#7A8594", lineHeight: 1.6, margin: 0 }}>
                Entiendo que esta declaración tiene efectos legales. Si la medida siguiera vigente, continúo siendo responsable de mis actos dentro y fuera de esta aplicación.
              </p>
            </div>

            <label style={{ display: "flex", gap: 12, alignItems: "flex-start", marginBottom: 24, cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={acepta}
                onChange={e => { setAcepta(e.target.checked); setError(""); }}
                style={{ marginTop: 3, width: 18, height: 18, flexShrink: 0, accentColor: "#5080FF", cursor: "pointer" }}
              />
              <span style={{ fontSize: 13.5, color: "#303030", lineHeight: 1.6 }}>
                Confirmo que lo declarado es verdadero y asumo plena responsabilidad por esta declaración jurada.
              </span>
            </label>

            {error && (
              <div style={{ background: "#fdf0ed", border: "1px solid #e08080", borderRadius: 10, padding: "10px 14px", marginBottom: 16 }}>
                <p style={{ fontSize: 13, color: "#c0392b", margin: 0 }}>{error}</p>
              </div>
            )}

            <button
              onClick={handleConfirmar}
              disabled={cargando}
              style={{ ...BTN, background: cargando ? "#aaa" : "#5080FF", color: "#fff", marginBottom: 10 }}
            >
              {cargando ? "Guardando…" : "Confirmar declaración jurada"}
            </button>
            <button onClick={() => { setError(""); setPaso("motivo"); }} style={{ ...BTN, background: "transparent", color: "#5080FF", border: "1.5px solid #5080FF" }}>
              Volver
            </button>
          </>
        )}
      </div>
    </div>
  );
}
