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

TAREA: Generá una apertura breve y una pregunta concreta para ayudar al emisor a reformular su mensaje.

REGLAS:
- Apertura: 1 oración. Reflejar la situación sin juzgar. NO usar "frustración", "entiendo cómo te sentís".
- Pregunta: directa, orientada a qué quiere lograr con el mensaje.
- Todo en primera persona del emisor — es asistencia, no mediación.
- NO reformular el mensaje todavía.
- NO tomar partido.

Devolvé SOLO este JSON:
{
  "apertura": "frase breve que refleja la situación",
  "pregunta": "pregunta concreta al emisor",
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
      apertura: "Antes de enviarlo, revisemos juntos cómo decirlo.",
      pregunta: "¿Qué querés lograr con este mensaje?",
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
