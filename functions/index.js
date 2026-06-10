const { onCall, onRequest, HttpsError } = require("firebase-functions/v2/https");
const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const cors = require("cors");
const admin = require("firebase-admin");

admin.initializeApp();

const corsHandler = cors({
  origin: ["https://mediacion-coparental.web.app", "http://localhost:5173"],
  methods: ["POST", "OPTIONS"],
});

exports.openaiProxy = onRequest(
  {
    region: "southamerica-east1",
    secrets: ["OPENAI_API_KEY"],
    timeoutSeconds: 120,
  },
  (req, res) => {
    corsHandler(req, res, async () => {
      if (req.method === "OPTIONS") { res.status(204).send(""); return; }

      const authHeader = req.headers.authorization;
      if (!authHeader?.startsWith("Bearer ")) {
        res.status(401).json({ error: "Unauthenticated" }); return;
      }
      try {
        await admin.auth().verifyIdToken(authHeader.slice(7));
      } catch {
        res.status(401).json({ error: "Invalid token" }); return;
      }

      const body = req.body?.data ?? req.body;
      const { model, messages, max_tokens, temperature } = body;

      const apiKey = process.env.OPENAI_API_KEY;
      if (!apiKey) { res.status(500).json({ error: "API key not configured" }); return; }

      try {
        const response = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
          body: JSON.stringify({ model, messages, max_tokens, temperature }),
        });
        if (!response.ok) {
          if (response.status === 429) { res.status(429).json({ error: "insufficient_quota" }); return; }
          res.status(500).json({ error: `OpenAI: ${response.status}` }); return;
        }
        res.json({ result: await response.json() });
      } catch (e) {
        res.status(500).json({ error: e.message });
      }
    });
  }
);

exports.transcribirAudio = onCall(
  {
    region: "southamerica-east1",
    secrets: ["OPENAI_API_KEY"],
    timeoutSeconds: 60,
    cors: ["https://mediacion-coparental.web.app", "http://localhost:5173"],
  },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError("unauthenticated", "Autenticación requerida.");
    }

    const { audioBase64, mimeType } = request.data;
    if (!audioBase64) throw new HttpsError("invalid-argument", "audioBase64 requerido.");

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new HttpsError("internal", "Clave de API no configurada.");

    const audioBuffer = Buffer.from(audioBase64, "base64");
    const tipo = mimeType || "audio/webm";
    const ext = tipo.includes("mp4") ? "mp4" : tipo.includes("ogg") ? "ogg" : "webm";

    const form = new FormData();
    form.append("file", new Blob([audioBuffer], { type: tipo }), `audio.${ext}`);
    form.append("model", "whisper-1");
    form.append("language", "es");

    const response = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
    });

    if (!response.ok) {
      const msg = await response.text();
      throw new HttpsError("internal", `Whisper error ${response.status}: ${msg}`);
    }

    const result = await response.json();
    return { texto: result.text ?? "" };
  }
);

exports.notificarNuevoMensaje = onDocumentCreated(
  {
    document: "salas/{salaId}/mensajes/{mensajeId}",
    region: "southamerica-east1",
  },
  async (event) => {
    const mensaje = event.data.data();

    // No notificar mensajes automáticos del sistema
    if (mensaje.esAutomatico || mensaje.autorId === "sistema") return;

    const salaId = event.params.salaId;

    const salaSnap = await admin.firestore().doc(`salas/${salaId}`).get();
    if (!salaSnap.exists) return;

    const sala = salaSnap.data();
    const participantes = sala.participantes ?? [];
    const receptorId = participantes.find((id) => id !== mensaje.autorId);
    if (!receptorId) return;

    const receptorSnap = await admin.firestore().doc(`usuarios/${receptorId}`).get();
    if (!receptorSnap.exists) return;

    const fcmToken = receptorSnap.data().fcmToken;
    if (!fcmToken) return;

    const nombreEmisor = sala.nombres?.[mensaje.autorId] ?? "Alguien";

    try {
      await admin.messaging().send({
        token: fcmToken,
        notification: {
          title: `Nuevo mensaje de ${nombreEmisor}`,
          body: "Abrí COOPAR para verlo.",
        },
        webpush: {
          fcmOptions: { link: "https://mediacion-coparental.web.app" },
          notification: { icon: "/favicon.svg" },
        },
      });
    } catch (err) {
      // Token vencido o inválido — limpiar para no reintentar
      const codigo = err?.errorInfo?.code ?? "";
      if (codigo.includes("registration-token-not-registered") || codigo.includes("invalid-registration-token")) {
        await admin.firestore().doc(`usuarios/${receptorId}`).update({ fcmToken: admin.firestore.FieldValue.delete() });
      }
    }
  }
);
