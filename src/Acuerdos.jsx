import { useState, useEffect } from "react";
import { db } from "./firebase";
import { collection, addDoc, onSnapshot, query, orderBy, serverTimestamp } from "firebase/firestore";

const CATEGORIAS_CONFIG = {
  "Salud":                 { emoji: "🩺", color: "#c62828", bg: "#ffebee", border: "#ef9a9a" },
  "Educación":             { emoji: "📚", color: "#1565c0", bg: "#e3f2fd", border: "#90caf9" },
  "Economía":              { emoji: "💰", color: "#2e7d32", bg: "#e8f5e9", border: "#a5d6a7" },
  "Visitas y convivencia": { emoji: "🏠", color: "#6a1b9a", bg: "#f3e5f5", border: "#ce93d8" },
  "Logística cotidiana":   { emoji: "📅", color: "#e65100", bg: "#fff3e0", border: "#ffcc80" },
  "Comunicación":          { emoji: "💬", color: "#00695c", bg: "#e0f2f1", border: "#80cbc4" },
  "Otros":                 { emoji: "📋", color: "#546e7a", bg: "#f5f5f5", border: "#bdbdbd" },
};

const ORDEN_CATEGORIAS = [
  "Salud", "Educación", "Economía", "Visitas y convivencia",
  "Logística cotidiana", "Comunicación", "Otros",
];

export default function Acuerdos({ salaId, usuarioActual, perfilUsuario, onCerrar, onReporte }) {
  const [acuerdos, setAcuerdos] = useState([]);
  const [mostrarLeyenda, setMostrarLeyenda] = useState(null);
  const [categoriaFiltro, setCategoriaFiltro] = useState("Todos");

  useEffect(() => {
    const q = query(
      collection(db, "salas", salaId, "acuerdos"),
      orderBy("timestamp", "desc")
    );
    const unsub = onSnapshot(q, (snap) => {
      setAcuerdos(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return unsub;
  }, [salaId]);

  async function handleRevisar(acuerdo) {
    setMostrarLeyenda(null);
    const mensaje = `${perfilUsuario?.nombrePropio || "Una de las partes"} quiere revisar el siguiente acuerdo: "${acuerdo.texto}"`;
    await addDoc(collection(db, "salas", salaId, "mensajes"), {
      autorId: "sistema",
      autorEmail: "sistema",
      original: mensaje,
      transformado: mensaje,
      mediado: true,
      esAutomatico: true,
      esRevisionAcuerdo: true,
      timestamp: serverTimestamp(),
    });
    onCerrar();
  }

  // Categorías que tienen al menos 1 acuerdo (en orden fijo)
  const categoriasPresentes = ORDEN_CATEGORIAS.filter(cat =>
    acuerdos.some(a => (a.categoria || "Otros") === cat)
  );

  const acuerdosFiltrados = categoriaFiltro === "Todos"
    ? acuerdos
    : acuerdos.filter(a => (a.categoria || "Otros") === categoriaFiltro);

  return (
    <div style={{
      position: "fixed", inset: 0,
      background: "rgba(0,0,0,0.5)",
      display: "flex", alignItems: "flex-end",
      zIndex: 200,
    }}>
      <div style={{
        background: "#fff",
        borderRadius: "20px 20px 0 0",
        padding: "24px 20px 32px",
        width: "100%",
        maxWidth: 520,
        margin: "0 auto",
        maxHeight: "85vh",
        overflowY: "auto",
      }}>
        <div style={{ width: 36, height: 4, background: "#e0e0e0", borderRadius: 2, margin: "0 auto 20px" }} />

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 22 }}>🤝</span>
            <div>
              <p style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "#075E54" }}>Acuerdos</p>
              <p style={{ margin: 0, fontSize: 12, color: "#8696a0" }}>
                {acuerdos.length} acuerdo{acuerdos.length !== 1 ? "s" : ""} registrado{acuerdos.length !== 1 ? "s" : ""}
              </p>
            </div>
          </div>
          <button onClick={onCerrar} style={{ fontSize: 13, color: "#8696a0", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit" }}>
            Cerrar
          </button>
        </div>

        {/* Chips de categoría */}
        {categoriasPresentes.length > 0 && (
          <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 10, marginBottom: 16, scrollbarWidth: "none", msOverflowStyle: "none" }}>
            <ChipCategoria
              label="Todos"
              count={acuerdos.length}
              activo={categoriaFiltro === "Todos"}
              color="#5080FF"
              bg="#EAF1FF"
              onClick={() => setCategoriaFiltro("Todos")}
            />
            {categoriasPresentes.map(cat => {
              const cfg = CATEGORIAS_CONFIG[cat];
              const count = acuerdos.filter(a => (a.categoria || "Otros") === cat).length;
              return (
                <ChipCategoria
                  key={cat}
                  label={cat}
                  emoji={cfg.emoji}
                  count={count}
                  activo={categoriaFiltro === cat}
                  color={cfg.color}
                  bg={cfg.bg}
                  onClick={() => setCategoriaFiltro(cat)}
                />
              );
            })}
          </div>
        )}

        {acuerdosFiltrados.length === 0 ? (
          <div style={{ textAlign: "center", padding: "40px 20px" }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>📋</div>
            <p style={{ fontSize: 15, color: "#8696a0" }}>
              {acuerdos.length === 0
                ? "Todavía no hay acuerdos registrados."
                : `No hay acuerdos de "${categoriaFiltro}" todavía.`}
            </p>
            {acuerdos.length === 0 && (
              <p style={{ fontSize: 13, color: "#aaa", marginTop: 4 }}>Cuando ambos acuerden algo, aparecerá acá.</p>
            )}
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {acuerdosFiltrados.map((acuerdo) => {
              const cat = acuerdo.categoria || "Otros";
              const cfg = CATEGORIAS_CONFIG[cat] || CATEGORIAS_CONFIG["Otros"];
              return (
                <div key={acuerdo.id} style={{
                  background: "#f0f9f4",
                  border: "1px solid #c8e6c9",
                  borderRadius: 12,
                  padding: "14px 16px",
                }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ fontSize: 14 }}>✅</span>
                      <span style={{ fontSize: 11, color: "#8696a0" }}>
                        {acuerdo.timestamp?.toDate?.()?.toLocaleDateString("es-AR", {
                          day: "2-digit", month: "2-digit", year: "numeric",
                        }) ?? ""}
                      </span>
                    </div>
                    <span style={{
                      fontSize: 11, fontWeight: 600,
                      color: cfg.color, background: cfg.bg,
                      border: `1px solid ${cfg.border}`,
                      padding: "2px 8px", borderRadius: 10,
                      display: "flex", alignItems: "center", gap: 4,
                    }}>
                      {cfg.emoji} {cat}
                    </span>
                  </div>

                  <p style={{ fontSize: 14, color: "#303030", margin: "0 0 10px", lineHeight: 1.5 }}>
                    {acuerdo.texto}
                  </p>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div style={{ display: "flex", gap: 6 }}>
                      <span style={{ fontSize: 11, color: "#075E54", background: "#e8f5e9", padding: "2px 8px", borderRadius: 10 }}>
                        {acuerdo.nombreA}
                      </span>
                      <span style={{ fontSize: 11, color: "#075E54", background: "#e8f5e9", padding: "2px 8px", borderRadius: 10 }}>
                        {acuerdo.nombreB}
                      </span>
                    </div>
                    <button
                      onClick={() => setMostrarLeyenda(acuerdo)}
                      style={{ fontSize: 12, color: "#8696a0", background: "transparent", border: "1px solid #e0e0e0", borderRadius: 10, padding: "4px 10px", cursor: "pointer", fontFamily: "inherit" }}
                    >
                      Revisar
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {onReporte && (
          <button
            onClick={onReporte}
            style={{ width: "100%", marginTop: 20, padding: "11px", borderRadius: 14, background: "transparent", color: "#8696a0", border: "1px solid #e0e0e0", fontSize: 13, cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
          >
            📊 Ver reporte de comunicación
          </button>
        )}

        {mostrarLeyenda && (
          <div style={{
            position: "fixed", inset: 0,
            background: "rgba(0,0,0,0.6)",
            display: "flex", alignItems: "center", justifyContent: "center",
            zIndex: 300, padding: 24,
          }}>
            <div style={{ background: "#fff", borderRadius: 20, padding: "28px 24px", maxWidth: 380, width: "100%" }}>
              <div style={{ textAlign: "center", marginBottom: 16 }}>
                <div style={{ fontSize: 36, marginBottom: 8 }}>⚠️</div>
                <h3 style={{ fontSize: 16, fontWeight: 700, color: "#111", margin: "0 0 12px" }}>
                  Antes de revisar este acuerdo
                </h3>
              </div>
              <div style={{ background: "#FFF9C4", borderRadius: 12, padding: "14px 16px", marginBottom: 20, border: "1px solid #f0d080" }}>
                <p style={{ fontSize: 13, color: "#7a6000", margin: 0, lineHeight: 1.6 }}>
                  Tené presente que para modificar un acuerdo debe haber conformidad de ambas partes. Es importante que tengas razones objetivas o subjetivas relacionadas con el interés de tu/s hijo/s que motiven el cambio.
                </p>
              </div>
              <button
                onClick={() => handleRevisar(mostrarLeyenda)}
                style={{ width: "100%", padding: "13px", borderRadius: 24, background: "#075E54", color: "#fff", border: "none", fontSize: 15, fontWeight: 600, cursor: "pointer", marginBottom: 8, fontFamily: "inherit" }}
              >
                Entendido, quiero revisarlo
              </button>
              <button
                onClick={() => setMostrarLeyenda(null)}
                style={{ width: "100%", padding: "12px", borderRadius: 24, background: "transparent", color: "#8696a0", border: "none", fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}
              >
                Cancelar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ChipCategoria({ label, emoji, count, activo, color, bg, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        flexShrink: 0,
        padding: "6px 12px",
        borderRadius: 20,
        border: `1.5px solid ${activo ? color : "transparent"}`,
        background: activo ? color : bg,
        color: activo ? "#fff" : color,
        fontSize: 12,
        fontWeight: 600,
        cursor: "pointer",
        fontFamily: "inherit",
        display: "flex",
        alignItems: "center",
        gap: 5,
        transition: "all 0.15s",
      }}
    >
      {emoji && <span style={{ fontSize: 13 }}>{emoji}</span>}
      {label}
      <span style={{
        background: activo ? "rgba(255,255,255,0.25)" : "rgba(0,0,0,0.08)",
        borderRadius: 10,
        padding: "1px 6px",
        fontSize: 11,
        fontWeight: 700,
      }}>
        {count}
      </span>
    </button>
  );
}
