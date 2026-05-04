import { IcoAcuerdos } from "./components/icons";

export default function OnboardingBienvenida({ onComplete }) {
  function handleContinuar() {
    localStorage.setItem("bienvenida_vista", "1");
    onComplete();
  }

  return (
    <div style={{ minHeight: "100vh", background: "#F1F3F6", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <div style={{ background: "#fff", borderRadius: 20, padding: "36px 28px", width: "100%", maxWidth: 420, boxShadow: "0 4px 24px rgba(0,0,0,0.08)" }}>

        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div style={{
            width: 64, height: 64, borderRadius: "50%",
            background: "#5080FF",
            display: "flex", alignItems: "center", justifyContent: "center",
            margin: "0 auto 16px",
            boxShadow: "0 4px 16px rgba(80,128,255,0.30)",
          }}>
            <IcoAcuerdos size={30} color="#fff" />
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: "#1B2D4A", margin: 0, letterSpacing: -0.3 }}>COOPAR</h1>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16, marginBottom: 32 }}>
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

        <button
          onClick={handleContinuar}
          style={{ width: "100%", padding: "15px", borderRadius: 14, background: "#5080FF", color: "#fff", border: "none", fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}
        >
          Entendido, a trabajar
        </button>

      </div>
    </div>
  );
}
