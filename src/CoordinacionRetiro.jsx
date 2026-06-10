import { useState } from "react";
import { IcoAgenda } from "./components/icons";

const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

export default function CoordinacionRetiro({ mensajeOriginal, perfil, onConfirmar, onCancelar }) {
  const [dia, setDia] = useState("");
  const [hora, setHora] = useState("");
  const [lugar, setLugar] = useState("");
  const [quienRetira, setQuienRetira] = useState("");
  const [nombreTercero, setNombreTercero] = useState("");
  const [error, setError] = useState("");

  function handleConfirmar() {
    if (!dia || !hora || !lugar || !quienRetira) {
      setError("Completá todos los campos para que el mensaje sea claro.");
      return;
    }
    if (quienRetira === "Tercero" && !nombreTercero.trim()) {
      setError("Indicá el nombre del tercero.");
      return;
    }
    setError("");

    const quienFinal = quienRetira === "Tercero" ? `Tercero: ${nombreTercero.trim()}` : quienRetira;
    const mensajeCompleto = `${mensajeOriginal}

Detalles del retiro/entrega:
- Día: ${dia}
- Hora: ${hora}
- Lugar: ${lugar}
- Quién retira/entrega: ${quienFinal}`;

    onConfirmar(mensajeCompleto);
  }

  const input = {
    width: "100%", padding: "11px 14px", borderRadius: 10,
    border: "1px solid #e0e0e0", fontSize: 14, background: "#f9f9f9",
    outline: "none", boxSizing: "border-box", fontFamily: "inherit",
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", zIndex: 200 }}>
      <div style={{ background: "#fff", borderRadius: "20px 20px 0 0", padding: "24px 20px 32px", width: "100%", maxWidth: 520, margin: "0 auto", maxHeight: "85vh", overflowY: "auto" }}>
        <div style={{ width: 36, height: 4, background: "#e0e0e0", borderRadius: 2, margin: "0 auto 20px" }} />

        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
          <div style={{ width: 36, height: 36, borderRadius: "50%", background: "#E4EAFF", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <IcoAgenda size={18} color="#5060C0" />
          </div>
          <div>
            <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: "#075E54" }}>Completá los datos del retiro</p>
            <p style={{ margin: 0, fontSize: 12, color: "#8696a0" }}>Para que el mensaje sea claro y evite malentendidos</p>
          </div>
        </div>

        <div style={{ background: "#f0f2f5", borderRadius: 10, padding: "10px 14px", marginBottom: 20 }}>
          <p style={{ fontSize: 11, fontWeight: 600, color: "#8696a0", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 4 }}>Tu mensaje</p>
          <p style={{ fontSize: 13, color: "#303030", margin: 0, lineHeight: 1.5 }}>{mensajeOriginal}</p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 16 }}>

          <div>
            <label style={{ fontSize: 13, fontWeight: 600, color: "#303030", display: "block", marginBottom: 6 }}>Día</label>
            <select
              value={dia}
              onChange={(e) => setDia(e.target.value)}
              style={{ ...input, appearance: "none" }}
            >
              <option value="">Seleccioná un día</option>
              {DIAS.map(d => <option key={d} value={d}>{d}</option>)}
              <option value="Hoy">Hoy</option>
              <option value="Mañana">Mañana</option>
            </select>
          </div>

          <div>
            <label style={{ fontSize: 13, fontWeight: 600, color: "#303030", display: "block", marginBottom: 6 }}>Hora</label>
            <input
              type="time"
              value={hora}
              onChange={(e) => setHora(e.target.value)}
              style={input}
            />
          </div>

          <div>
            <label style={{ fontSize: 13, fontWeight: 600, color: "#303030", display: "block", marginBottom: 6 }}>Lugar de encuentro</label>
            <input
              type="text"
              value={lugar}
              onChange={(e) => setLugar(e.target.value)}
              placeholder={`Ej: Frente al jardín de ${perfil?.nombreHijos || "los chicos"}`}
              style={input}
            />
          </div>

          <div>
            <label style={{ fontSize: 13, fontWeight: 600, color: "#303030", display: "block", marginBottom: 6 }}>¿Quién retira o entrega?</label>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                onClick={() => setQuienRetira(perfil?.nombrePropio || "Yo")}
                style={{
                  flex: 1, padding: "10px", borderRadius: 10,
                  background: quienRetira === (perfil?.nombrePropio || "Yo") ? "#075E54" : "#f0f2f5",
                  color: quienRetira === (perfil?.nombrePropio || "Yo") ? "#fff" : "#303030",
                  border: "none", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit"
                }}
              >
                {perfil?.nombrePropio || "Yo"}
              </button>
              <button
                onClick={() => setQuienRetira(perfil?.nombreOtra || "La otra parte")}
                style={{
                  flex: 1, padding: "10px", borderRadius: 10,
                  background: quienRetira === (perfil?.nombreOtra || "La otra parte") ? "#075E54" : "#f0f2f5",
                  color: quienRetira === (perfil?.nombreOtra || "La otra parte") ? "#fff" : "#303030",
                  border: "none", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit"
                }}
              >
                {perfil?.nombreOtra || "La otra parte"}
              </button>
              <button
                onClick={() => { setQuienRetira("Tercero"); setNombreTercero(""); }}
                style={{
                  flex: 1, padding: "10px", borderRadius: 10,
                  background: quienRetira === "Tercero" ? "#075E54" : "#f0f2f5",
                  color: quienRetira === "Tercero" ? "#fff" : "#303030",
                  border: "none", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit"
                }}
              >
                Tercero
              </button>
            </div>
            {quienRetira === "Tercero" && (
              <input
                type="text"
                value={nombreTercero}
                onChange={(e) => setNombreTercero(e.target.value)}
                placeholder="¿Quién? Ej: la abuela, el tío Marcos"
                style={{ ...input, marginTop: 8 }}
                autoFocus
              />
            )}
          </div>
        </div>

        {error && (
          <div style={{ background: "#fdf0ed", border: "1px solid #e08080", borderRadius: 10, padding: "10px 14px", marginBottom: 12 }}>
            <p style={{ fontSize: 13, color: "#8a0000", margin: 0 }}>{error}</p>
          </div>
        )}

        <button
          onClick={handleConfirmar}
          style={{ width: "100%", padding: "13px", borderRadius: 24, background: "#25D366", color: "#fff", border: "none", fontSize: 15, fontWeight: 600, cursor: "pointer", marginBottom: 8, fontFamily: "inherit" }}
        >
          Confirmar y enviar ✓
        </button>

        <button
          onClick={onCancelar}
          style={{ width: "100%", padding: "12px", borderRadius: 24, background: "transparent", color: "#8696a0", border: "none", fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}
        >
          Enviar sin completar datos
        </button>
      </div>
    </div>
  );
}