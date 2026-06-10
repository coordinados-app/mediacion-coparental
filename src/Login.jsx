import { useState } from "react";
import { auth } from "./firebase";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, sendEmailVerification } from "firebase/auth";

export default function Login() {
  const [modo, setModo] = useState("ingreso"); // "ingreso" | "registro" | "olvide"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(false);
  const [aceptaTerminos, setAceptaTerminos] = useState(false);
  const [mostrarPolitica, setMostrarPolitica] = useState(false);

  const input = {
    width: "100%", padding: "13px 16px", borderRadius: 12,
    border: "1px solid #E2E6EC", fontSize: 15, outline: "none",
    background: "#f9f9f9", boxSizing: "border-box", marginBottom: 12,
    fontFamily: "inherit",
  };

  const boton = {
    width: "100%", padding: "14px", borderRadius: 14,
    background: "#5080FF", color: "#fff", border: "none",
    fontSize: 15, fontWeight: 700, cursor: "pointer", marginBottom: 12,
    fontFamily: "inherit",
  };

  async function handleIngreso() {
    if (!email || !password) { setError("Completá todos los campos."); return; }
    setCargando(true); setError("");
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch {
      setError("Email o contraseña incorrectos.");
    }
    setCargando(false);
  }

  async function handleRegistro() {
    if (!email || !password) { setError("Completá todos los campos."); return; }
    if (password.length < 6) { setError("La contraseña debe tener al menos 6 caracteres."); return; }
    if (!aceptaTerminos) { setError("Tenés que aceptar la política de privacidad para registrarte."); return; }
    setCargando(true); setError("");
    try {
      // Guardar código de invitación antes de registrarse
      const params = new URLSearchParams(window.location.search);
      const codigo = params.get("codigo");
      if (codigo) localStorage.setItem("codigoInvitacion", codigo);

      const resultado = await createUserWithEmailAndPassword(auth, email, password);
      await sendEmailVerification(resultado.user);
      setMensaje("Te enviamos un email de verificación. Revisá tu bandeja de entrada antes de continuar.");
      setModo("ingreso");
    } catch (e) {
      if (e.code === "auth/email-already-in-use") {
        setError("Ya existe una cuenta con ese email.");
      } else {
        setError("Error al registrarse. Intentá de nuevo.");
      }
    }
    setCargando(false);
  }

  async function handleOlvide() {
    if (!email) { setError("Ingresá tu email primero."); return; }
    setCargando(true); setError("");
    try {
      await sendPasswordResetEmail(auth, email);
      setMensaje("Te enviamos un email para restablecer tu contraseña.");
      setModo("ingreso");
    } catch {
      setError("No encontramos una cuenta con ese email.");
    }
    setCargando(false);
  }

  return (
    <>
    <div style={{ minHeight: "100vh", background: "#F1F3F6", display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div style={{ background: "#fff", borderRadius: 20, padding: "36px 28px", width: "100%", maxWidth: 400, boxShadow: "0 4px 24px rgba(0,0,0,0.10)" }}>

        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 2, fontSize: 36, fontWeight: 800, letterSpacing: -1 }}>
            <span style={{ color: "#1B2D4A" }}>Co</span>
            <span style={{ display: "inline-flex", gap: 3, margin: "0 1px" }}>
              <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#5080FF", display: "inline-block", marginBottom: -2 }} />
              <span style={{ width: 10, height: 10, borderRadius: "50%", background: "#5080FF", display: "inline-block", marginBottom: -2 }} />
            </span>
            <span style={{ color: "#1B2D4A" }}>par</span>
          </div>
          <p style={{ margin: "6px 0 0", fontSize: 13, color: "#8696a0" }}>Mediación coparental asistida</p>
        </div>

        {/* Título según modo */}
        <h2 style={{ fontSize: 18, fontWeight: 700, color: "#111", marginBottom: 20, textAlign: "center" }}>
          {modo === "ingreso" && "Ingresá a tu cuenta"}
          {modo === "registro" && "Creá tu cuenta"}
          {modo === "olvide" && "Recuperar contraseña"}
        </h2>

        {/* Mensaje de éxito */}
        {mensaje && (
          <div style={{ background: "#e8f5e9", border: "1px solid #c8e6c9", borderRadius: 10, padding: "10px 14px", marginBottom: 16 }}>
            <p style={{ fontSize: 13, color: "#2e7d32", margin: 0 }}>{mensaje}</p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div style={{ background: "#fdf0ed", border: "1px solid #e08080", borderRadius: 10, padding: "10px 14px", marginBottom: 16 }}>
            <p style={{ fontSize: 13, color: "#8a0000", margin: 0 }}>{error}</p>
          </div>
        )}

        {/* Formulario */}
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => { setEmail(e.target.value); setError(""); setMensaje(""); }}
          style={input}
        />

        {modo !== "olvide" && (
          <input
            type="password"
            placeholder="Contraseña"
            value={password}
            onChange={(e) => { setPassword(e.target.value); setError(""); }}
            onKeyDown={(e) => e.key === "Enter" && !cargando && (modo === "ingreso" ? handleIngreso() : handleRegistro())}
            style={input}
          />
        )}

        {modo === "registro" && (
          <div style={{ marginBottom: 14 }}>
            <label style={{ display: "flex", alignItems: "flex-start", gap: 10, cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={aceptaTerminos}
                onChange={(e) => { setAceptaTerminos(e.target.checked); setError(""); }}
                style={{ marginTop: 2, width: 16, height: 16, flexShrink: 0, cursor: "pointer" }}
              />
              <span style={{ fontSize: 13, color: "#546E7A", lineHeight: 1.5 }}>
                Acepto la{" "}
                <button
                  type="button"
                  onClick={() => setMostrarPolitica(true)}
                  style={{ color: "#5080FF", background: "transparent", border: "none", cursor: "pointer", fontSize: 13, textDecoration: "underline", fontFamily: "inherit", padding: 0 }}
                >
                  política de privacidad
                </button>
                {" "}y el uso de mis datos para la asistencia coparental.
              </span>
            </label>
          </div>
        )}

        {/* Botón principal */}
        {modo === "ingreso" && (
          <button onClick={handleIngreso} disabled={cargando} style={{ ...boton, opacity: cargando ? 0.7 : 1 }}>
            {cargando ? "Ingresando..." : "Ingresar"}
          </button>
        )}
        {modo === "registro" && (
          <button onClick={handleRegistro} disabled={cargando} style={{ ...boton, opacity: cargando ? 0.7 : 1 }}>
            {cargando ? "Registrando..." : "Crear cuenta"}
          </button>
        )}
        {modo === "olvide" && (
          <button onClick={handleOlvide} disabled={cargando} style={{ ...boton, opacity: cargando ? 0.7 : 1 }}>
            {cargando ? "Enviando..." : "Enviar email de recuperación"}
          </button>
        )}

        {/* Links secundarios */}
        <div style={{ textAlign: "center", display: "flex", flexDirection: "column", gap: 8 }}>
          {modo === "ingreso" && (
            <>
              <button onClick={() => { setModo("olvide"); setError(""); setMensaje(""); }} style={{ fontSize: 13, color: "#8696a0", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit" }}>
                Olvidé mi contraseña
              </button>
              <button onClick={() => { setModo("registro"); setError(""); setMensaje(""); }} style={{ fontSize: 14, color: "#5080FF", background: "transparent", border: "none", cursor: "pointer", fontWeight: 600, fontFamily: "inherit" }}>
                ¿No tenés cuenta? Registrate
              </button>
            </>
          )}
          {(modo === "registro" || modo === "olvide") && (
            <button onClick={() => { setModo("ingreso"); setError(""); setMensaje(""); }} style={{ fontSize: 13, color: "#8696a0", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit" }}>
              ← Volver al ingreso
            </button>
          )}
        </div>

      </div>
    </div>

    {mostrarPolitica && (

      <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 100 }}>
        <div style={{ background: "#fff", borderRadius: "20px 20px 0 0", padding: "28px 24px 40px", width: "100%", maxWidth: 480, maxHeight: "80vh", overflowY: "auto" }}>
          <div style={{ width: 36, height: 4, background: "#e0e0e0", borderRadius: 2, margin: "0 auto 20px" }} />
          <h3 style={{ fontSize: 16, fontWeight: 700, color: "#111", marginBottom: 4 }}>Política de Privacidad</h3>
          <p style={{ fontSize: 12, color: "#8696a0", marginBottom: 20 }}>Ley 25.326 de Protección de Datos Personales (Argentina)</p>

          {[
            { titulo: "¿Qué datos recopilamos?", texto: "Email de registro, mensajes intercambiados en la sala, acuerdos alcanzados y contexto de comunicación que vos mismo/a ingresás." },
            { titulo: "¿Para qué los usamos?", texto: "Exclusivamente para facilitar la comunicación coparental asistida. Tus mensajes son procesados por modelos de inteligencia artificial (OpenAI) para generar asistencia en tiempo real." },
            { titulo: "¿Quién procesa tus datos?", texto: "Los datos se almacenan en Firebase (Google LLC). Los mensajes son enviados a OpenAI para su procesamiento. Ningún otro tercero tiene acceso a tu información." },
            { titulo: "¿Cuánto tiempo los guardamos?", texto: "Los datos se conservan mientras tu cuenta esté activa. Podés solicitar la eliminación completa de tu cuenta y datos en cualquier momento." },
            { titulo: "Tus derechos (Ley 25.326)", texto: "Tenés derecho de acceso, rectificación, supresión y confidencialidad de tus datos. Para ejercerlos, contactá a coordinados.app@gmail.com." },
            { titulo: "Uso en fase de prueba", texto: "Esta aplicación se encuentra en etapa de prueba controlada. No se comparte información con terceros ni se usa con fines comerciales." },
          ].map(({ titulo, texto }) => (
            <div key={titulo} style={{ marginBottom: 16 }}>
              <p style={{ fontSize: 13, fontWeight: 700, color: "#1B2D4A", margin: "0 0 4px" }}>{titulo}</p>
              <p style={{ fontSize: 13, color: "#546E7A", lineHeight: 1.6, margin: 0 }}>{texto}</p>
            </div>
          ))}

          <button
            onClick={() => { setMostrarPolitica(false); setAceptaTerminos(true); }}
            style={{ width: "100%", padding: "13px", borderRadius: 14, background: "#5080FF", color: "#fff", border: "none", fontSize: 15, fontWeight: 600, cursor: "pointer", marginTop: 8, fontFamily: "inherit" }}
          >
            Entendido, acepto
          </button>
          <button
            onClick={() => setMostrarPolitica(false)}
            style={{ width: "100%", padding: "12px", borderRadius: 14, background: "transparent", color: "#8696a0", border: "none", fontSize: 13, cursor: "pointer", fontFamily: "inherit", marginTop: 4 }}
          >
            Cerrar sin aceptar
          </button>
        </div>
      </div>
    )}
    </>
  );
}