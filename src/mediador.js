import { RUNTIME_CONSTITUTION_STANDARD, RUNTIME_CONSTITUTION_PROTECTIVE, OVERRIDE_RULES, PRINCIPIOS_COMUNICACION_DIRECTA } from "./principios";
import { callOpenAI } from "./openai";

function buildModoBloque(modoMediado, nombreEmisor) {
  if (modoMediado) {
    return `
MODO ACTIVO: MEDIADO
El sistema actúa como intermediario. El mensaje NO lo envía el usuario directamente: lo reformula el sistema en nombre del usuario.

REGLAS ESTRUCTURALES OBLIGATORIAS — MODO MEDIADO:
• SIEMPRE reformular en tercera persona. Sin excepciones.
• Estructuras permitidas (usar la más adecuada al contenido):
  - "${nombreEmisor} quiere comunicarte que…"
  - "${nombreEmisor} plantea que…"
  - "${nombreEmisor} propone que…"
  - "${nombreEmisor} necesita saber si…"
  - "${nombreEmisor} informa que…"
  - "${nombreEmisor} señala que…"
  - "${nombreEmisor} expresa que…"
• PROHIBIDO en el mensajeTransformado: "yo", "me", "mi", "vos", "te", "tu", imperativos directos.
• Tono: neutro, claro, sin carga emocional, sin ironía, sin interpretación psicológica.
• Si el mensaje tiene agresión: eliminar los ataques por completo, conservar solo la intención funcional, reformular desde cero.
• Objetivo: transmitir contenido, no emoción.
• El resultado siempre tiene cambioSustancial: true (la estructura siempre cambia).
• tipo: "mediado"`;
  } else {
    return `
MODO ACTIVO: DIRECTO
El usuario habla directamente con la otra parte. El sistema puede ayudar a ordenar, suavizar o clarificar.

REGLAS ESTRUCTURALES OBLIGATORIAS — MODO DIRECTO:
• Mantener primera persona del emisor.
• Reformular solo si hay agresión, confusión o ambigüedad. Si el mensaje es claro → intervención mínima.
• Suavizar tono sin exagerar la neutralidad: puede sonar humano.
• NUNCA convertir a tercera persona.
• tipo: "directo"`;
  }
}

export async function mediarDirectoLeve(mensaje) {
  try {
    const data = await callOpenAI({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `Sos un corrector ortográfico y sintáctico. Tu única tarea es corregir errores tipográficos y ortográficos.

REGLAS ABSOLUTAS:
- Corregir solo errores de tipeo, acentuación y ortografía.
- NO cambiar palabras por sinónimos más suaves.
- NO alterar el tono ni el contenido.
- NO agregar ni quitar información.
- NO suavizar expresiones coloquiales — son válidas tal como están.
- Si el mensaje no tiene errores → devolver exactamente el mensaje recibido.
- Español rioplatense.

Devolvé SOLO el mensaje corregido, sin comentarios.`,
        },
        { role: "user", content: mensaje },
      ],
      max_tokens: 300,
      temperature: 0,
    });

    const corregido = data.choices?.[0]?.message?.content?.trim() ?? mensaje;
    return {
      mensajeTransformado: corregido,
      tipo: "directo",
      cambioSustancial: false,
      apertura: "",
      pregunta: "",
      contextoNuevo: "",
      requiereAcuerdo: false,
      justificacion: "Corrección ortográfica automática — modo directo leve",
    };
  } catch {
    return {
      mensajeTransformado: mensaje,
      tipo: "directo",
      cambioSustancial: false,
      apertura: "",
      pregunta: "",
      contextoNuevo: "",
      requiereAcuerdo: false,
      justificacion: "Error en corrección — mensaje enviado sin cambios",
    };
  }
}

export async function mediarDirectoMedio(mensaje, clasificacion, perfil) {
  const nombreEmisor = perfil?.nombrePropio || "el usuario";
  const nombreReceptor = perfil?.nombreOtra || "la otra parte";

  try {
    const data = await callOpenAI({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `Sos un asistente de comunicación coparental. Detectaste una señal problemática en un mensaje en modo directo.

${PRINCIPIOS_COMUNICACION_DIRECTA}

IDENTIDADES:
- EMISOR = ${nombreEmisor}
- RECEPTOR = ${nombreReceptor}

SEÑAL DETECTADA: ${clasificacion.justificacion}
ESCALATION RISK: ${clasificacion.escalation_risk}

TAREA: Describí la señal detectada y proponé una versión alternativa concreta del mensaje.

REGLAS:
- Apertura: 1 oración objetiva que nombra la señal sin acusar ni juzgar. NO usar "frustración", "entiendo cómo te sentís".
- Sugerencia: versión alternativa del mensaje en primera persona del emisor, con su registro natural y coloquial. Sin formalidades innecesarias. Que preserve la intención real eliminando la señal problemática.
- NO inventar información que no está en el mensaje original.
- NO tomar partido.

Devolvé SOLO este JSON:
{
  "apertura": "1 oración que nombra la señal objetivamente",
  "sugerencia": "versión alternativa en primera persona del emisor",
  "justificacion": "1 oración"
}`,
        },
        { role: "user", content: mensaje },
      ],
      max_tokens: 200,
      temperature: 0.2,
    });

    const texto = data.choices?.[0]?.message?.content?.trim();
    const parsed = JSON.parse(texto.replace(/```json|```/g, "").trim());
    return {
      mensajeTransformado: "",
      tipo: "directo",
      cambioSustancial: false,
      apertura: parsed.apertura || "",
      sugerencia: parsed.sugerencia || "",
      pregunta: "",
      contextoNuevo: "",
      requiereAcuerdo: false,
      justificacion: parsed.justificacion || clasificacion.justificacion,
    };
  } catch {
    return {
      mensajeTransformado: "",
      tipo: "directo",
      cambioSustancial: false,
      apertura: "El mensaje tiene una señal que puede dificultar la comunicación.",
      sugerencia: "",
      pregunta: "",
      contextoNuevo: "",
      requiereAcuerdo: false,
      justificacion: "Error en asistencia directo medio — fallback",
    };
  }
}

export async function mediarDirectoIntenso(mensaje, clasificacion, perfil) {
  const nombreEmisor = perfil?.nombrePropio || "el usuario";
  const nombreReceptor = perfil?.nombreOtra || "la otra parte";

  try {
    const data = await callOpenAI({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `Sos un asistente de comunicación coparental. Detectaste contenido que no puede enviarse: insultos, amenazas o violencia verbal/psicológica explícita.

${PRINCIPIOS_COMUNICACION_DIRECTA}

IDENTIDADES:
- EMISOR = ${nombreEmisor}
- RECEPTOR = ${nombreReceptor}

SEÑAL DETECTADA: ${clasificacion.justificacion}
ESCALATION RISK: ${clasificacion.escalation_risk}

TAREA: Generá una apertura clara y directa explicando por qué el mensaje no puede enviarse, y una pregunta que oriente al emisor hacia lo que realmente necesita comunicar.

REGLAS:
- Apertura: nombrar la señal de forma objetiva sin personalizar ni acusar. Ej: "Este mensaje contiene [insulto/amenaza] que no puede llegar al otro."
- No minimizar ni suavizar la intervención.
- Pregunta: qué hay detrás, qué necesita comunicar funcionalmente.
- Tono firme pero no punitivo.
- NO usar "frustración", "entiendo cómo te sentís".

Devolvé SOLO este JSON:
{
  "apertura": "frase firme y clara sobre por qué no puede enviarse",
  "pregunta": "qué necesitás comunicar realmente",
  "justificacion": "1 oración"
}`,
        },
        { role: "user", content: mensaje },
      ],
      max_tokens: 200,
      temperature: 0.15,
    });

    const texto = data.choices?.[0]?.message?.content?.trim();
    const parsed = JSON.parse(texto.replace(/```json|```/g, "").trim());
    return {
      mensajeTransformado: "",
      tipo: "directo",
      cambioSustancial: false,
      apertura: parsed.apertura || "",
      pregunta: parsed.pregunta || "",
      contextoNuevo: "",
      requiereAcuerdo: false,
      justificacion: parsed.justificacion || clasificacion.justificacion,
    };
  } catch {
    return {
      mensajeTransformado: "",
      tipo: "directo",
      cambioSustancial: false,
      apertura: "Este mensaje contiene contenido que no puede enviarse tal como está.",
      pregunta: "¿Qué necesitás comunicar?",
      contextoNuevo: "",
      requiereAcuerdo: false,
      justificacion: "Error en asistencia directo intenso — fallback",
    };
  }
}

export async function analizarLoopConversacional(mensajes, perfil) {
  const nombreEmisor = perfil?.nombrePropio || "el usuario";
  const nombreReceptor = perfil?.nombreOtra || "la otra parte";
  const textoMensajes = mensajes.map((m, i) => `[${i + 1}]: ${m.transformado || m.original}`).join("\n");

  try {
    const data = await callOpenAI({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `Analizás mensajes de ${nombreEmisor} enviados sin recibir respuesta de ${nombreReceptor}.

TAREA: identificá si hay un patrón problemático.

CATEGORÍAS:
- "ok": menos de 3 temas distintos Y sin repetición insistente → no intervenir
- "temas_multiples": 3 o más temas distintos — se está abordando demasiado a la vez
- "insistencia": el mismo tema aparece 3 o más veces — hay una preocupación urgente sin respuesta

REGLAS:
- Un "tema" = una necesidad o situación concreta (ej: "cuota de enero", "médico de Juan", "visita del sábado")
- Múltiples oraciones sobre el mismo tema = UN solo tema
- Sé conservador: solo "insistencia" si hay repetición real y clara
- Los temas deben ser breves (2-5 palabras máximo)
- Solo "temas_multiples" si hay 3 temas genuinamente distintos

Devolvé SOLO este JSON:
{
  "tipo": "ok" | "temas_multiples" | "insistencia",
  "temas": ["tema 1", "tema 2"],
  "resumen": "1 oración dirigida al emisor en segunda persona (vos) sobre lo que está pasando. Ej: 'Mandaste varios mensajes sobre la cuota sin recibir respuesta.' o 'Estás abordando varios temas a la vez sin que el otro haya respondido.'"
}`,
        },
        { role: "user", content: textoMensajes },
      ],
      max_tokens: 150,
      temperature: 0.1,
    });

    const texto = data.choices?.[0]?.message?.content?.trim();
    const parsed = JSON.parse(texto.replace(/```json|```/g, "").trim());
    return {
      tipo: parsed.tipo || "ok",
      temas: parsed.temas || [],
      resumen: parsed.resumen || "",
    };
  } catch {
    return { tipo: "ok", temas: [], resumen: "" };
  }
}

export async function generarMensajeUrgencia(mensajes, perfil) {
  const nombreEmisor = perfil?.nombrePropio || "una de las partes";
  const textoMensajes = mensajes.slice(-3).map(m => m.transformado || m.original).join("\n");

  try {
    const data = await callOpenAI({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `Sos un mediador coparental. ${nombreEmisor} envió consultas sin recibir respuesta.

Generá UN mensaje para la otra parte que:
1. Informe que ${nombreEmisor} tiene consultas pendientes esperando respuesta (sin reproducir el tono de sus mensajes)
2. Pregunte si necesitan información adicional o si hay algo que dificulte responder
3. Pida que indiquen cuándo podrían dar una respuesta

Tono: respetuoso, sin presión, sin usar "urgente" ni "importante". Tercera persona, voz del sistema mediador. Máximo 3 oraciones. Español rioplatense.
Devolvé SOLO el mensaje.`,
        },
        { role: "user", content: textoMensajes },
      ],
      max_tokens: 80,
      temperature: 0.1,
    });

    return data.choices?.[0]?.message?.content?.trim()
      || `${nombreEmisor} tiene consultas pendientes que esperan respuesta. ¿Podés indicar cuándo podrías responder?`;
  } catch {
    return `${perfil?.nombrePropio || "una de las partes"} tiene consultas pendientes que esperan respuesta. ¿Podés indicar cuándo podrías responder?`;
  }
}

export async function iniciarAsistenciaLoop(mensajes, analisis, perfil, contextoSala = "") {
  const nombreEmisor = perfil?.nombrePropio || "el usuario";
  const situacion = analisis.tipo === "insistencia"
    ? `${nombreEmisor} insistió varias veces sobre el mismo tema sin recibir respuesta.`
    : `${nombreEmisor} está abordando múltiples temas (${analisis.temas?.join(", ")}) sin respuesta.`;

  try {
    const data = await callOpenAI({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `Sos un asistente empático en una app de coparentalidad.

Situación: ${situacion}
Contexto de la relación: ${contextoSala || "Sin contexto previo"}

TAREA: Abrí el diálogo conteniendo emocionalmente a ${nombreEmisor}. Reconocé lo difícil que es esperar sin respuesta cuando hay temas de los chicos pendientes. Hacé UNA pregunta sobre qué es lo que más le pesa en este momento.

REGLAS:
- Apertura: 1-2 oraciones de contención real. No minimizar.
- NO usar "frustración". NO decir "entiendo cómo te sentís".
- Pregunta: orientada a qué siente o qué le genera más ansiedad en esta espera.
- Español rioplatense, informal.

Devolvé SOLO este JSON:
{
  "apertura": "...",
  "pregunta": "..."
}`,
        },
        { role: "user", content: "inicio" },
      ],
      max_tokens: 150,
      temperature: 0.4,
    });

    const texto = data.choices?.[0]?.message?.content?.trim();
    const parsed = JSON.parse(texto.replace(/```json|```/g, "").trim());
    return {
      apertura: parsed.apertura || "",
      pregunta: parsed.pregunta || "¿Qué es lo que más te pesa de esta espera?",
    };
  } catch {
    return {
      apertura: "Esperar sin respuesta cuando hay temas de los chicos pendientes puede ser muy difícil.",
      pregunta: "¿Qué es lo que más te pesa de esta espera?",
    };
  }
}

export async function iniciarAyudaEmpatica(mensajeOriginal, historialConversacion, perfil, contextoSala = "") {
  const nombreEmisor = perfil?.nombrePropio || "el usuario";
  const nombreReceptor = perfil?.nombreOtra || "la otra parte";
  const nombreHijos = perfil?.nombreHijos || "los chicos";

  const historialTexto = historialConversacion.slice(-8).map(m => {
    const nombre = m.autorId === "sistema" ? "SISTEMA" : m.esMio ? nombreEmisor : nombreReceptor;
    return `[${nombre}]: ${m.transformado || m.original}`;
  }).join("\n");

  try {
    const data = await callOpenAI({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `Sos un asistente empático en una app de coparentalidad. Una persona quiso enviar un mensaje que no pudo enviarse por contener contenido inadecuado.

IDENTIDADES:
- Quien escribe: ${nombreEmisor}
- La otra parte: ${nombreReceptor}
- Los hijos: ${nombreHijos}
- Contexto de la situación: ${contextoSala || "Sin contexto previo"}
- Historial reciente:
${historialTexto || "Sin historial"}

TAREA: Abrir el diálogo de ayuda con calidez. Primero reconocé lo que está viviendo ${nombreEmisor} — sin minimizar, sin juzgar, sin decirle qué debería sentir. Luego hacé UNA pregunta abierta para entender qué le está pasando o qué necesita comunicar.

REGLAS:
- La apertura DEBE contener emocionalmente al emisor: reconocer que esto es difícil, que tiene sentido que esté así, sin psicoanalizarlo.
- La pregunta debe orientarse a qué siente, qué le pesa, o qué quiere que el otro entienda.
- NO usar "frustración". NO decir "entiendo cómo te sentís". NO psicoanalizar.
- Tono cálido, sin juicio, informal. Español rioplatense.
- Apertura: 1-2 oraciones de contención real.
- Pregunta: 1 oración abierta.

Devolvé SOLO este JSON:
{
  "apertura": "frase que contiene emocionalmente al emisor — reconoce lo que está viviendo",
  "pregunta": "pregunta abierta para entender qué siente o qué necesita decir"
}`,
        },
        { role: "user", content: `Mensaje que no pudo enviarse: "${mensajeOriginal}"` },
      ],
      max_tokens: 200,
      temperature: 0.4,
    });

    const texto = data.choices?.[0]?.message?.content?.trim();
    const parsed = JSON.parse(texto.replace(/```json|```/g, "").trim());
    return { apertura: parsed.apertura || "", pregunta: parsed.pregunta || "¿Qué es lo que te está pesando en este momento?" };
  } catch {
    return { apertura: "Parece que hay algo difícil en todo esto.", pregunta: "¿Qué es lo que te está pesando en este momento?" };
  }
}

export async function continuarAyudaEmpatica(respuesta, historialEmpatico, mensajeOriginal, historialConversacion, perfil, contextoSala = "", modoMediado = true) {
  const nombreEmisor = perfil?.nombrePropio || "el usuario";
  const nombreReceptor = perfil?.nombreOtra || "la otra parte";
  const nombreHijos = perfil?.nombreHijos || "los chicos";

  const historialTexto = historialConversacion.slice(-8).map(m => {
    const nombre = m.autorId === "sistema" ? "SISTEMA" : m.esMio ? nombreEmisor : nombreReceptor;
    return `[${nombre}]: ${m.transformado || m.original}`;
  }).join("\n");

  const dialogoEmpatico = historialEmpatico.map(h =>
    `Asistente: ${h.apertura ? h.apertura + " " : ""}${h.pregunta || ""}\n${nombreEmisor}: ${h.respuesta || ""}`
  ).join("\n");

  try {
    const data = await callOpenAI({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `Sos un asistente empático en una app de coparentalidad. Estás ayudando a ${nombreEmisor} a reformular un mensaje que no pudo enviarse.

IDENTIDADES:
- Quien escribe: ${nombreEmisor}
- La otra parte: ${nombreReceptor}
- Los hijos: ${nombreHijos}
- Contexto: ${contextoSala || "Sin contexto previo"}
- Historial conversación (solo como contexto de fondo):
${historialTexto || "Sin historial"}

MENSAJE ORIGINAL QUE NO PUDO ENVIARSE:
"${mensajeOriginal}"

⚠️ El mensaje propuesto DEBE referirse a este mismo tema y necesidad. No mezclar con otros temas del historial.

DIÁLOGO DE AYUDA HASTA AHORA:
${dialogoEmpatico}

TAREA: Evaluá si ya tenés suficiente información para proponer un mensaje reformulado, o si necesitás continuar el diálogo.

CRITERIO para proponer (decision="propuesta"):
- Ya sabés qué siente ${nombreEmisor}, qué quiere comunicar y con qué intención.
- El diálogo tuvo al menos 2 intercambios. Si llegaste a 3 o más, siempre proponés.

CRITERIO para continuar (decision="continuar"):
- Falta entender el fondo emocional o la necesidad concreta real.

Si CONTINUÁS: seguí conteniendo emocionalmente a ${nombreEmisor}. No solo preguntes — reconocé lo que dijo antes de preguntar. UNA sola pregunta nueva que profundice. Sin "frustración", sin psicoanalizar.

Si PROPONÉS: el mensaje debe:
- Tratar el MISMO tema que el mensaje original — sin derivar a otros temas del historial
- Reformular eliminando el contenido problemático y conservando la intención real
- Ser en primera persona de ${nombreEmisor}
- Ser concreto, respetuoso y enviable tal cual
- Reflejar lo que ${nombreEmisor} expresó en el diálogo — no inventar
- Español rioplatense${!modoMediado ? `
- MODO DIRECTO: conservar el registro natural y coloquial del emisor. Sin formalidades. Que suene a cómo él/ella habla, no a un texto redactado.` : ""}

Devolvé SOLO este JSON:
{
  "decision": "continuar" | "propuesta",
  "apertura": "si continuar: reconocimiento breve de lo que dijo — no vacío",
  "pregunta": "si continuar: la siguiente pregunta",
  "mensajePropuesto": "si propuesta: el mensaje reformulado completo, en primera persona"
}`,
        },
        { role: "user", content: respuesta },
      ],
      max_tokens: 350,
      temperature: 0.3,
    });

    const texto = data.choices?.[0]?.message?.content?.trim();
    const parsed = JSON.parse(texto.replace(/```json|```/g, "").trim());
    return {
      decision: parsed.decision || "continuar",
      apertura: parsed.apertura || "",
      pregunta: parsed.pregunta || "",
      mensajePropuesto: parsed.mensajePropuesto || "",
    };
  } catch {
    return { decision: "propuesta", apertura: "", pregunta: "", mensajePropuesto: mensajeOriginal };
  }
}

export async function mediar(mensaje, clasificacion, historialConversacion, perfil, contextoSala = "", historialAsistencia = [], modoMediado = true) {
  const constitution = clasificacion.mode === "protective"
    ? RUNTIME_CONSTITUTION_PROTECTIVE
    : RUNTIME_CONSTITUTION_STANDARD;

  const nombreEmisor = perfil?.nombrePropio || "el usuario";
  const nombreReceptor = perfil?.nombreOtra || "la otra parte";
  const nombreHijos = perfil?.nombreHijos || "los chicos";

  const historialTexto = historialConversacion.slice(-12).map(m => {
    const nombre = m.autorId === "sistema" ? "SISTEMA" : m.esMio ? nombreEmisor : nombreReceptor;
    return `[${nombre}]: ${m.transformado || m.original}`;
  }).join("\n");

  const asistenciaTexto = historialAsistencia.map(a =>
    `Asistente: ${a.pregunta}\n${nombreEmisor}: ${a.respuesta}`
  ).join("\n");

  const modoBloque = buildModoBloque(modoMediado, nombreEmisor);

  try {
    const data = await callOpenAI({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `Sos un mediador coparental experto. Recibís una clasificación ya tomada y generás la intervención adecuada.
No clasificás. No decidís el tipo de intervención. Solo la ejecutás.

RUNTIME CONSTITUTION ACTIVA:
${constitution}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${modoBloque}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

INPUTS:
- Emisor: ${nombreEmisor}
- Receptor: ${nombreReceptor}
- Hijos: ${nombreHijos}
- Decision: ${clasificacion.decision}
- Escalation risk: ${clasificacion.escalation_risk}
- Confidence: ${clasificacion.confidence}
- Requires agreement: ${clasificacion.requires_agreement}
- Justificacion del clasificador: ${clasificacion.justificacion}
- Contexto acumulado: ${contextoSala || "Sin contexto previo"}
- Historial:
${historialTexto || "Sin mensajes previos"}
${asistenciaTexto ? `\nHistorial asistencia:\n${asistenciaTexto}` : ""}

OVERRIDE RULES:
${OVERRIDE_RULES}

EJECUCIÓN SEGÚN DECISION:

dejar_pasar:
  MODO DIRECTO → devolver el mensaje sin cambios (corregir ortografía solo si cambia el sentido)
  MODO MEDIADO → reformular a tercera persona siguiendo las reglas del modo. cambioSustancial: true.

transformar:
  MODO DIRECTO:
    - Ajustar tono preservando primera persona y el sentido sustancial
    - Reformular solo lo que sea necesario; intervención mínima suficiente
    - Verificar OR-1 y OR-3
  MODO MEDIADO:
    - Reformular completamente a tercera persona con las estructuras indicadas
    - Eliminar toda carga emocional; transmitir solo el contenido funcional
    - Si hay agresión: eliminar los ataques, conservar la intención útil, reformular desde cero
    - Verificar OR-1 y OR-3 sobre el mensaje ya reformulado
  En ambos modos: el receptor debe entender el mensaje sin contexto previo.

asistir:
  - Verificar OR-2 (confidence low) y OR-4 (patrón persistente)
  - apertura: frase breve que refleje el contexto específico. NO genérica. NO usar "frustración".
    Ej: "La falta de respuesta cuando hay algo urgente cansa."
  - pregunta: corta, directa, orientada al tipo de conflicto:
    * Emocional/crianza → bienestar del niño
    * Económico/organizacional → solución concreta y previsible
    * Evasión → plazo o concreción
    NUNCA "¿cómo creés que esto puede afectar a ${nombreHijos}?" para temas logísticos

coordinar:
  - Verificar OR-7 (requires_agreement)
  - Identificar qué datos YA están en el mensaje
  - Preguntar SOLO lo que falta
  - Respetar roles: "${nombreEmisor}" = emisor, "${nombreReceptor}" = receptor. NUNCA invertir.
  - Si OR-7 aplica: habilitar aceptación, rechazo o contrapropuesta

bloquear:
  - Verificar OR-6 (confidence medium)
  - apertura: reflejar contexto específico sin "frustración"
  - pregunta: qué hay detrás, orientado a la situación. NUNCA "entiendo cómo te sentís"
  - Señalamiento cauteloso, sin diluir la decisión de bloqueo

pedir_contexto:
  - Pregunta amable y específica sobre qué falta entender
  - Tono: "Para poder ayudarte mejor..."
  - NO asumir el tipo de conflicto

AUTOCHECK ANTES DE RESPONDER:
□ ¿Respeta la decision recibida?
□ ¿Respeta el MODO activo sin mezclar estructuras?
□ MODO MEDIADO: ¿mensajeTransformado está en tercera persona sin "yo/me/mi/vos/te/tu"?
□ MODO DIRECTO: ¿mensajeTransformado mantiene primera persona?
□ ¿Viola neutralidad o toma partido?
□ ¿Inventa emociones o altera el sentido sustancial?
□ ¿Usa palabras prohibidas? (frustración, entiendo cómo te sentís, es importante que vos hagas X, Gracias al final)
□ ¿Se verificaron las override rules que corresponden?
□ ¿contextoNuevo contiene solo aprendizaje genuinamente nuevo? Si no → vacío.

Si algún check falla → corregir antes de devolver resultado.

OUTPUT — devolvé SOLO este JSON:
{
  "mensajeTransformado": "texto listo para enviar, o vacío si no aplica",
  "tipo": "mediado" o "directo",
  "cambioSustancial": true o false,
  "apertura": "frase de apertura si aplica, o vacío",
  "pregunta": "pregunta al emisor si aplica, o vacío",
  "contextoNuevo": "solo si aprendiste algo genuinamente nuevo: 1-2 oraciones. Si no, vacío.",
  "requiereAcuerdo": true o false,
  "justificacion": "1 oración explicando la intervención realizada"
}

Respondé SOLO con el JSON.`,
        },
        { role: "user", content: mensaje },
      ],
      max_tokens: 600,
      temperature: 0.2,
    });

    const texto = data.choices?.[0]?.message?.content?.trim();
    const limpio = texto.replace(/```json|```/g, "").trim();
    return JSON.parse(limpio);

  } catch (error) {
    console.error("Error en mediador:", error);
    return {
      mensajeTransformado: "",
      tipo: modoMediado ? "mediado" : "directo",
      cambioSustancial: false,
      apertura: "",
      pregunta: "Para poder ayudarte mejor, ¿podés contarme un poco más sobre la situación?",
      contextoNuevo: "",
      requiereAcuerdo: false,
      justificacion: "Error en mediador — fallback a pedir contexto",
    };
  }
}

export async function mediarEvaluar(respuestaUsuario, mensajeOriginal, clasificacion, historialAsistencia, historialConversacion, perfil, contextoSala = "", modoMediado = true) {
  const constitution = clasificacion.mode === "protective"
    ? RUNTIME_CONSTITUTION_PROTECTIVE
    : RUNTIME_CONSTITUTION_STANDARD;

  const nombreEmisor = perfil?.nombrePropio || "el usuario";
  const nombreReceptor = perfil?.nombreOtra || "la otra parte";
  const nombreHijos = perfil?.nombreHijos || "los chicos";

  const historialTexto = historialConversacion.slice(-12).map(m => {
    const nombre = m.autorId === "sistema" ? "SISTEMA" : m.esMio ? nombreEmisor : nombreReceptor;
    return `[${nombre}]: ${m.transformado || m.original}`;
  }).join("\n");

  const asistenciaTexto = historialAsistencia.map(a =>
    `Asistente: ${a.pregunta}\n${nombreEmisor}: ${a.respuesta}`
  ).join("\n");

  const modoBloque = buildModoBloque(modoMediado, nombreEmisor);

  try {
    const data = await callOpenAI({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `Sos un mediador coparental. Evaluás el diálogo de asistencia y armás el mensaje final.

RUNTIME CONSTITUTION ACTIVA:
${constitution}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${modoBloque}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

IDENTIDADES:
- EMISOR = ${nombreEmisor}
- RECEPTOR = ${nombreReceptor}
- NUNCA invertir roles

CONTEXTO:
- Hijos: ${nombreHijos}
- Contexto acumulado: ${contextoSala || "Sin contexto previo"}
- Clasificación original: ${JSON.stringify(clasificacion)}

HISTORIAL DE CONVERSACIÓN:
${historialTexto || "Sin mensajes previos"}

MENSAJE ORIGINAL: "${mensajeOriginal}"

DIÁLOGO DE ASISTENCIA:
${asistenciaTexto}

ÚLTIMA RESPUESTA DE ${nombreEmisor}: "${respuestaUsuario}"

TAREA: Con toda esta información, armá el mensaje final o decidí el siguiente paso.

REGLAS para mensajeFinal:
- COMPLETO — la otra parte entiende sin contexto previo
- Respetar EXACTAMENTE los roles
- NO emitir juicios — el mediador no dice qué debería hacer ninguna parte
- NO inventar emociones ni cambiar el sentido sustancial
- Para coordinación: organizá cronológicamente, especificá quién hace qué
- Cierre variado (para MODO DIRECTO): "¿Te parece bien?", "¿Qué pensás?", "Avisame si estás de acuerdo.", "¿Podemos acordar esto?"
- En MODO MEDIADO no agregar cierre en primera persona; puede cerrar con "¿Es posible acordar esto?" o similar en tercera persona neutral
- Nunca el mismo cierre dos veces seguidas
- NO terminar con "Gracias"
- MODO MEDIADO: mensajeFinal SIEMPRE en tercera persona con las estructuras permitidas
- MODO DIRECTO: mensajeFinal en primera persona del emisor
- contextoNuevo: solo si hay aprendizaje genuinamente nuevo. Si no, vacío.

REGLAS para repregunta:
- Solo si falta algo realmente importante
- Máximo 2 repreguntas en total
- Concreta y simple

AUTOCHECK:
□ MODO MEDIADO: ¿mensajeFinal está en tercera persona sin "yo/me/mi/vos/te/tu"?
□ MODO DIRECTO: ¿mensajeFinal mantiene primera persona?
□ ¿Se respetan los roles sin inversión?

Devolvé un JSON:
{
  "decision": "listo" o "repregunta" o "confirmar_accion",
  "mensajeFinal": "mensaje completo para enviar, o vacío",
  "tipo": "mediado" o "directo",
  "repregunta": "si necesita más info: UNA pregunta concreta, o vacío",
  "accionEmisor": "si el emisor mencionó una acción propia a confirmar, o null",
  "contextoNuevo": "solo si hay aprendizaje genuinamente nuevo: 1-2 oraciones. Si no, vacío.",
  "requiereAcuerdo": true o false
}

Respondé SOLO con el JSON.`,
        },
        { role: "user", content: respuestaUsuario },
      ],
      max_tokens: 600,
      temperature: 0.2,
    });

    const texto = data.choices?.[0]?.message?.content?.trim();
    const limpio = texto.replace(/```json|```/g, "").trim();
    return JSON.parse(limpio);

  } catch (error) {
    console.error("Error en mediarEvaluar:", error);
    return {
      decision: "listo",
      mensajeFinal: mensajeOriginal,
      tipo: modoMediado ? "mediado" : "directo",
      repregunta: "",
      accionEmisor: null,
      contextoNuevo: "",
      requiereAcuerdo: false,
    };
  }
}

export async function categorizarAcuerdo(texto) {
  const CATEGORIAS = ["Salud", "Educación", "Economía", "Visitas y convivencia", "Logística cotidiana", "Comunicación", "Otros"];
  try {
    const data = await callOpenAI({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `Clasificá el siguiente acuerdo coparental en UNA de estas categorías exactas:
- Salud: médico, medicación, terapia, vacunas, alimentación, salud mental
- Educación: colegio, jardín, actividades extracurriculares, tutoría, apoyo escolar
- Economía: cuota alimentaria, gastos extraordinarios, pagos, deudas, dinero
- Visitas y convivencia: régimen de visitas, vacaciones, feriados, convivencia, tiempo con cada progenitor
- Logística cotidiana: retiros, entregas, horarios, traslados diarios, rutinas
- Comunicación: reglas de comunicación entre las partes, notificaciones, avisos
- Otros: cualquier cosa que no encaje en las anteriores

Devolvé SOLO el nombre exacto de la categoría (una sola palabra o frase), sin explicación, sin puntos.`,
        },
        { role: "user", content: texto },
      ],
      max_tokens: 15,
      temperature: 0,
    });
    const cat = data.choices?.[0]?.message?.content?.trim();
    return CATEGORIAS.includes(cat) ? cat : "Otros";
  } catch {
    return "Otros";
  }
}

export async function generarSintesisAcuerdo(mensajeAcuerdo, perfil) {
  try {
    const data = await callOpenAI({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `Sos un mediador coparental. Generá una síntesis del acuerdo basándote ESTRICTAMENTE en lo que dice el mensaje.

REGLAS:
- Solo información explícitamente presente
- NO inferir ni agregar nada
- Empezar con "Acordamos que..."
- Máximo 2 oraciones
- NO terminar con "Gracias"
- Español rioplatense

Respondé SOLO con la síntesis.`,
        },
        { role: "user", content: `Mensaje: "${mensajeAcuerdo}"\nHijos: ${perfil?.nombreHijos || "los chicos"}` },
      ],
      max_tokens: 100,
      temperature: 0.1,
    });

    return data.choices?.[0]?.message?.content?.trim() ?? mensajeAcuerdo;

  } catch (error) {
    return mensajeAcuerdo;
  }
}

export async function generarResumenContexto(contextoActual, contextoNuevo, perfil) {
  try {
    const data = await callOpenAI({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `Sos un asistente de mediación coparental. Actualizás el resumen de la situación familiar.

REGLAS:
- Lenguaje cotidiano y simple
- Máximo 4 oraciones cortas
- Sé preciso: si el niño vive principalmente con uno, decilo así
- Sin palabras técnicas ni formales
- Sin juicios de valor
- Español rioplatense

DATOS BASE:
- Convivencia: ${perfil?.convivencia || "no especificado"}
- Zona del emisor: ${perfil?.zonaPropia || "no especificado"}
- Acuerdo judicial: ${perfil?.tieneAcuerdoJudicial ? "Sí" : "No"}

Respondé SOLO con el resumen actualizado.`,
        },
        {
          role: "user",
          content: `Contexto actual:\n${contextoActual || "Sin contexto previo"}\n\nInformación nueva:\n${contextoNuevo}`,
        },
      ],
      max_tokens: 300,
      temperature: 0.1,
    });

    return data.choices?.[0]?.message?.content?.trim() || contextoActual;

  } catch (error) {
    return contextoActual;
  }
}
