import { useState } from "react";
import { db } from "./firebase";
import { doc, updateDoc } from "firebase/firestore";

const OPCIONES = [
    {
        id: "silencioso",
        emoji: "🤫",
        titulo: "Corrección silenciosa",
        descripcion: "El sistema ajusta tu mensaje automáticamente. La otra parte recibe solo la información útil, sin que vos tengas que hacer nada.",
        ejemplo: {
            original: "va a venir a buscar los chicos este finde o te vas a ir de joda como siempre?",
            recibe: "¿Va a venir a buscar los chicos este fin de semana?",
        },
    },
    {
        id: "transparente",
        emoji: "👁",
        titulo: "Te muestro qué cambié",
        descripcion: "Antes de enviar, te muestro exactamente qué parte se modificó y por qué. Vos decidís si enviarlo así o editarlo.",
        ejemplo: {
            original: "va a venir a buscar los chicos este finde o te vas a ir de joda como siempre?",
            recibe: "¿Va a venir a buscar los chicos este fin de semana?",
            eliminado: "o te vas a ir de joda como siempre",
        },
    },
    {
        id: "educativo",
        emoji: "✏️",
        titulo: "Ayudame a reescribirlo",
        descripcion: "El sistema te explica qué tiene de problemático tu mensaje y te propone cómo mejorarlo. No se envía nada hasta que el mensaje sea apropiado.",
        ejemplo: {
            original: "va a venir a buscar los chicos este finde o te vas a ir de joda como siempre?",
            recibe: "¿Va a venir a buscar los chicos este fin de semana?",
        },
    },
];

export default function PreferenciasComunicacion({ usuario, onComplete, esRecordatorio = false }) {
    const [seleccionada, setSeleccionada] = useState(null);
    const [cargando, setCargando] = useState(false);

    async function handleGuardar() {
        if (!seleccionada) return;
        setCargando(true);
        try {
            await updateDoc(doc(db, "usuarios", usuario.uid), {
                preferenciaComunicacion: seleccionada,
                contadorDetecciones: 0,
            });
            onComplete(seleccionada);
        } catch (error) {
            console.error("Error al guardar preferencia:", error);
        } finally {
            setCargando(false);
        }
    }

    return (
        <div style={{
            position: "fixed", inset: 0,
            background: "rgba(0,0,0,0.5)",
            display: "flex", alignItems: "flex-end",
            zIndex: 200,
        }}>
            <div style={{
                background: "#fff",
                borderRadius: "24px 24px 0 0",
                padding: "28px 24px 32px",
                width: "100%",
                maxWidth: 520,
                margin: "0 auto",
                maxHeight: "90vh",
                overflowY: "auto",
            }}>
                <div style={{ width: 40, height: 4, background: "#e0e0e0", borderRadius: 2, margin: "0 auto 24px" }} />

                <div style={{ textAlign: "center", marginBottom: 24 }}>
                    <div style={{ fontSize: 36, marginBottom: 10 }}>⚙️</div>
                    <h2 style={{ fontSize: 18, fontWeight: 700, color: "#2c2c2a", marginBottom: 8 }}>
                        {esRecordatorio ? "¿Seguís conforme con tu configuración?" : "¿Cómo querés que te ayude?"}
                    </h2>
                    <p style={{ fontSize: 14, color: "#666", lineHeight: 1.6 }}>
                        {esRecordatorio
                            ? "Pasaron varias interacciones desde tu última configuración. Podés mantenerla o cambiarla."
                            : "El sistema detectó algo en tu mensaje. Elegí cómo preferís que te asista cuando esto pase."}
                    </p>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 24 }}>
                    {OPCIONES.map((opcion) => (
                        <div
                            key={opcion.id}
                            onClick={() => setSeleccionada(opcion.id)}
                            style={{
                                border: `2px solid ${seleccionada === opcion.id ? "#0f6e56" : "#ede8e3"}`,
                                borderRadius: 14,
                                padding: "14px 16px",
                                cursor: "pointer",
                                background: seleccionada === opcion.id ? "#e1f5ee" : "#fff",
                                transition: "all 0.15s",
                            }}
                        >
                            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
                                <span style={{ fontSize: 22 }}>{opcion.emoji}</span>
                                <span style={{ fontSize: 15, fontWeight: 600, color: "#2c2c2a" }}>{opcion.titulo}</span>
                            </div>
                            <p style={{ fontSize: 13, color: "#666", lineHeight: 1.5, marginBottom: 10 }}>
                                {opcion.descripcion}
                            </p>

                            <div style={{ background: "#f5f0eb", borderRadius: 10, padding: "10px 12px" }}>
                                <p style={{ fontSize: 11, fontWeight: 600, color: "#888", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 }}>Ejemplo</p>
                                <p style={{ fontSize: 12, color: "#555", marginBottom: 4 }}>
                                    <strong>Escribís:</strong> "{opcion.ejemplo.original}"
                                </p>
                                {opcion.ejemplo.eliminado && (
                                    <p style={{ fontSize: 12, color: "#993c1d", marginBottom: 4 }}>
                                        <strong>Se elimina:</strong> "{opcion.ejemplo.eliminado}"
                                    </p>
                                )}
                                <p style={{ fontSize: 12, color: "#0f6e56" }}>
                                    <strong>La otra parte recibe:</strong> "{opcion.ejemplo.recibe}"
                                </p>
                            </div>
                        </div>
                    ))}
                </div>

                <button
                    onClick={handleGuardar}
                    disabled={!seleccionada || cargando}
                    style={{
                        width: "100%", padding: "14px", borderRadius: 12,
                        background: seleccionada && !cargando ? "#0f6e56" : "#ddd",
                        color: "#fff", border: "none",
                        fontSize: 16, fontWeight: 600,
                        cursor: seleccionada && !cargando ? "pointer" : "default",
                    }}
                >
                    {cargando ? "Guardando..." : "Confirmar preferencia"}
                </button>
            </div>
        </div>
    );
}