import { useState, useRef, useEffect } from "react";
import { httpsCallable } from "firebase/functions";
import { functions } from "./firebase";
import { IcoMicrofono } from "./components/icons";

const MAX_SEG = 60;

function fmt(s) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function blobABase64(blob) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onloadend = () => res(r.result);
    r.onerror = rej;
    r.readAsDataURL(blob);
  });
}

export default function VoiceRecorder({ onTexto, onCerrar }) {
  const [fase, setFase] = useState("recording");
  const [segundos, setSegundos] = useState(0);
  const [llego60, setLlego60] = useState(false);
  const [transcripcion, setTranscripcion] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const mimeRef = useRef("audio/webm");
  const maxAlcanzadoRef = useRef(false);

  useEffect(() => {
    iniciarGrabacion();
    return () => {
      clearInterval(timerRef.current);
      if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    };
  }, []);

  // Auto-detener al llegar a MAX_SEG
  useEffect(() => {
    if (segundos >= MAX_SEG && fase === "recording" && !maxAlcanzadoRef.current) {
      maxAlcanzadoRef.current = true;
      setLlego60(true);
      _pararRecorder();
    }
  }, [segundos, fase]);

  async function iniciarGrabacion() {
    setFase("recording");
    setSegundos(0);
    setLlego60(false);
    setErrorMsg("");
    chunksRef.current = [];
    maxAlcanzadoRef.current = false;
    clearInterval(timerRef.current);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      const tipo = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"]
        .find(t => MediaRecorder.isTypeSupported(t)) ?? "";
      mimeRef.current = tipo || "audio/webm";

      const mr = new MediaRecorder(stream, tipo ? { mimeType: tipo } : {});
      recorderRef.current = mr;

      mr.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        clearInterval(timerRef.current);
        const blob = new Blob(chunksRef.current, { type: mimeRef.current });
        transcribir(blob);
      };

      mr.start(200);

      timerRef.current = setInterval(() => {
        setSegundos(s => Math.min(s + 1, MAX_SEG));
      }, 1000);

    } catch {
      setErrorMsg("No se pudo acceder al micrófono. Verificá los permisos.");
      setFase("error");
    }
  }

  function _pararRecorder() {
    clearInterval(timerRef.current);
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.stop(); // dispara onstop → transcribir
    }
    setFase("processing");
  }

  function detener() {
    _pararRecorder();
  }

  async function transcribir(blob) {
    setFase("processing");
    try {
      const dataUrl = await blobABase64(blob);
      const base64 = dataUrl.split(",")[1];
      const fn = httpsCallable(functions, "transcribirAudio");
      const { data } = await fn({ audioBase64: base64, mimeType: mimeRef.current });
      setTranscripcion(data.texto ?? "");
      setFase("reviewing");
    } catch {
      setErrorMsg("No se pudo transcribir el audio. Intentá de nuevo.");
      setFase("error");
    }
  }

  const pct = Math.min((segundos / MAX_SEG) * 100, 100);

  return (
    <div style={{
      position: "fixed", inset: 0,
      background: "rgba(0,0,0,0.45)",
      display: "flex", alignItems: "flex-end", zIndex: 110,
    }}>
      <div style={{
        background: "#fff",
        borderRadius: "20px 20px 0 0",
        padding: "20px 20px 36px",
        width: "100%", maxWidth: 520, margin: "0 auto",
      }}>
        <div style={{ width: 36, height: 4, background: "#E2E6EC", borderRadius: 2, margin: "0 auto 20px" }} />

        {/* ── Grabando ── */}
        {fase === "recording" && (
          <>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{
                  width: 10, height: 10, borderRadius: "50%", background: "#E53935",
                  animation: "pulsoRojo 1.1s ease-in-out infinite",
                }} />
                <span style={{ fontSize: 16, fontWeight: 600, color: "#1B2D4A" }}>Grabando...</span>
              </div>
              <span style={{ fontSize: 14, color: "#7A8594", fontVariantNumeric: "tabular-nums" }}>
                {fmt(segundos)} / {fmt(MAX_SEG)}
              </span>
            </div>

            <div style={{ height: 4, background: "#E2E6EC", borderRadius: 2, marginBottom: 24, overflow: "hidden" }}>
              <div style={{
                height: 4, background: "#E53935", borderRadius: 2,
                width: `${pct}%`, transition: "width 0.6s linear",
              }} />
            </div>

            <button
              onClick={detener}
              style={{
                width: "100%", padding: "14px", borderRadius: 14,
                background: "#1B2D4A", color: "#fff", border: "none",
                fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit",
                marginBottom: 10,
              }}
            >
              ■ Detener
            </button>
            <button
              onClick={onCerrar}
              style={{
                width: "100%", padding: "12px", background: "transparent",
                border: "none", fontSize: 14, color: "#7A8594",
                cursor: "pointer", fontFamily: "inherit",
              }}
            >
              Cancelar
            </button>
          </>
        )}

        {/* ── Procesando ── */}
        {fase === "processing" && (
          <div style={{ textAlign: "center", padding: "24px 0" }}>
            <div style={{
              width: 40, height: 40,
              border: "3px solid #EAF1FF", borderTopColor: "#5080FF",
              borderRadius: "50%", animation: "spin 0.8s linear infinite",
              margin: "0 auto 16px",
            }} />
            <p style={{ fontSize: 15, fontWeight: 600, color: "#1B2D4A", margin: 0 }}>Transcribiendo...</p>
            <p style={{ fontSize: 13, color: "#7A8594", margin: "6px 0 0" }}>Un momento</p>
          </div>
        )}

        {/* ── Revisión ── */}
        {fase === "reviewing" && (
          <>
            <p style={{ fontSize: 13, color: "#7A8594", margin: "0 0 10px", lineHeight: 1.5 }}>
              {llego60
                ? "El audio llegó al tiempo máximo. Podés regrabar si querés."
                : "Esto es lo que se va a enviar:"}
            </p>
            <textarea
              value={transcripcion}
              onChange={(e) => setTranscripcion(e.target.value)}
              rows={4}
              placeholder="(transcripción vacía — podés escribir el texto)"
              style={{
                width: "100%", padding: "12px 14px", borderRadius: 12,
                border: "1px solid #E2E6EC", fontSize: 15, outline: "none",
                background: "#F7F8FA", boxSizing: "border-box",
                fontFamily: "inherit", lineHeight: 1.6, color: "#1B2D4A",
                resize: "vertical", marginBottom: 16,
              }}
            />
            <div style={{ display: "flex", gap: 8 }}>
              <button
                onClick={iniciarGrabacion}
                style={{
                  flex: 1, padding: "13px", borderRadius: 14,
                  background: "#E2E6EC", color: "#1B2D4A",
                  border: "none", fontSize: 14, fontWeight: 600,
                  cursor: "pointer", fontFamily: "inherit",
                }}
              >
                <IcoMicrofono size={16} color="#1B2D4A" /> Regrabar
              </button>
              <button
                onClick={() => { if (transcripcion.trim()) onTexto(transcripcion.trim()); }}
                disabled={!transcripcion.trim()}
                style={{
                  flex: 2, padding: "13px", borderRadius: 14,
                  background: transcripcion.trim() ? "#5080FF" : "#B8C4D4",
                  color: "#fff", border: "none", fontSize: 14, fontWeight: 600,
                  cursor: transcripcion.trim() ? "pointer" : "default",
                  fontFamily: "inherit",
                }}
              >
                Continuar →
              </button>
            </div>
          </>
        )}

        {/* ── Error ── */}
        {fase === "error" && (
          <>
            <p style={{ fontSize: 15, fontWeight: 600, color: "#1B2D4A", margin: "0 0 8px" }}>Algo salió mal</p>
            <p style={{ fontSize: 14, color: "#7A8594", lineHeight: 1.6, margin: "0 0 20px" }}>{errorMsg}</p>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                onClick={onCerrar}
                style={{
                  flex: 1, padding: "13px", borderRadius: 14,
                  background: "#E2E6EC", color: "#1B2D4A",
                  border: "none", fontSize: 14, fontWeight: 600,
                  cursor: "pointer", fontFamily: "inherit",
                }}
              >
                Cerrar
              </button>
              <button
                onClick={iniciarGrabacion}
                style={{
                  flex: 1, padding: "13px", borderRadius: 14,
                  background: "#5080FF", color: "#fff",
                  border: "none", fontSize: 14, fontWeight: 600,
                  cursor: "pointer", fontFamily: "inherit",
                }}
              >
                Reintentar
              </button>
            </div>
          </>
        )}
      </div>

      <style>{`
        @keyframes pulsoRojo {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.45; transform: scale(0.8); }
        }
      `}</style>
    </div>
  );
}
