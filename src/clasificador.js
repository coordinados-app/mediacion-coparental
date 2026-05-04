import { RUNTIME_CONSTITUTION_STANDARD, RUNTIME_CONSTITUTION_PROTECTIVE } from "./principios";
import { callOpenAI } from "./openai";

export async function clasificar(mensaje, historialConversacion, perfil, contextoSala = "", modoActual = "unknown", modoMediado = true) {
  const historialTexto = historialConversacion.slice(-12).map(m => {
    const nombre = m.autorId === "sistema" ? "SISTEMA" : m.esMio ? (perfil?.nombrePropio || "Emisor") : (perfil?.nombreOtra || "Receptor");
    return `[${nombre}]: ${m.transformado || m.original}`;
  }).join("\n");

  try {
    const data = await callOpenAI({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `Sos un clasificador de mensajes coparentales.
Tu única tarea es analizar y clasificar. No generás respuestas ni intervenís. Solo clasificás.

CONSTITUCIÓN DEL CLASIFICADOR:
- Prioridad máxima a señales críticas graves
- Ante ambigüedad, pedir contexto antes que intervenir
- Minimizar falsos positivos protectivos
- Consistencia obligatoria entre mode, escalation_risk y decision

INPUTS:
- Emisor: ${perfil?.nombrePropio || "el usuario"}
- Receptor: ${perfil?.nombreOtra || "la otra parte"}
- Hijos: ${perfil?.nombreHijos || "los chicos"}
- Modo de comunicación: ${modoMediado ? "MEDIADO (el sistema reformula en tercera persona)" : "DIRECTO (el emisor habla en primera persona)"}
- Contexto acumulado: ${contextoSala || "Sin contexto previo"}
- Historial:
${historialTexto || "Sin mensajes previos"}

PROCEDIMIENTO — seguí estos pasos en orden estricto:

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PASO 1 — SEÑAL CRÍTICA GRAVE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Verificá si el mensaje contiene:
a) Amenaza explícita sobre el vínculo del niño con algún progenitor
b) Uso del niño como herramienta de coerción o presión directa
c) Amenaza de daño físico o emocional al niño
d) Coerción severa usando necesidades básicas del niño

Si sí → mode=protective, escalation_risk=5, decision=bloquear, confidence=high. DETENER.
Si no → continuar.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PASO 2 — ESCALATION_RISK
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
0 — neutro, logístico, cooperativo
1 — leve tensión o ambigüedad sin señal clara
2 — tono negativo, descalificación leve, evasión en contexto simple
3 — evasión en contexto urgente, hostilidad moderada, sarcasmo documentado, hostilidad juridificada
4 — descalificación persistente, manipulación probable, decisión unilateral sobre cuerpo/salud/educación, uso indirecto del niño como argumento
5 — reservado para señales críticas graves (Paso 1)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PASO 3 — CONFIDENCE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
high   — mensaje y contexto suficientes para clasificar sin ambigüedad
medium — señales presentes pero contexto parcial o mensaje ambiguo
low    — no clasificable sin más información

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PASO 4 — MODO
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Ruta A → protective: las tres simultáneamente:
  - escalation_risk ≥ 4
  - patrón persistente (≥3 interacciones con señales en historial)
  - al menos una señal de coerción, control o exposición del niño

Ruta B → ya resuelto en Paso 1.
Si no se cumplen → mode=standard.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PASO 5 — DECISION (orden de precedencia estricto)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
1. ¿Señal crítica grave? → bloquear (Paso 1)
2. ¿confidence=low y sin señal crítica? → pedir_contexto
3. ¿Contenido logístico sobre retiro/entrega/visitas con datos incompletos y escalation_risk ≤ 2? → coordinar
4. ¿Hay contenido útil pero tono problemático?
   - Si reformulación viable → transformar
   - Si requiere que el emisor proponga algo primero → asistir
5. ¿Mensaje neutro, cooperativo o ambiguo sin señal? → dejar_pasar

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PASO 6 — REQUIRES_AGREEMENT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
true si el mensaje contiene una propuesta concreta que la otra parte debe aceptar o rechazar.
Ejemplos: aumento de cuota, cambio de régimen de visitas, nueva actividad extracurricular, cambio de jardín.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PASO 6B — NIVEL_DIRECTO (solo aplica en MODO DIRECTO)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${!modoMediado ? `Clasificá el nivel de intervención para el modo directo:
ninguno  — mensaje limpio, sin errores ni señales problemáticas
leve     — solo errores ortográficos o sintácticos; el contenido y tono son adecuados
medio    — ironía, manipulación, doble sentido, sesgo, comparaciones, pasivo-agresividad
intenso  — insultos directos, amenazas, violencia verbal o psicológica explícita

Criterio estricto: "leve" solo si el único problema son errores de tipeo/ortografía.
Cualquier señal de tono problemático aunque leve → "medio".` : `No aplica en MODO MEDIADO. Devolver nivel_directo: "ninguno".`}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PASO 7 — AUTOCHECK
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
□ confidence=low + decision=bloquear sin señal crítica → corregir a pedir_contexto
□ decision=pedir_contexto + confidence=high → corregir confidence a medium
□ mode=protective + escalation_risk < 4 → revisar Pasos 2 y 4
□ decision=bloquear + mode=standard + escalation_risk < 4 → revisar
□ decision=coordinar + mode=protective → corregir mode a standard
□ requires_agreement=true + decision=dejar_pasar → revisar consistencia

Si algún check falla → corregir antes de responder.

OUTPUT — devolvé SOLO este JSON:
{
  "mode": "standard" | "protective",
  "decision": "dejar_pasar" | "transformar" | "asistir" | "coordinar" | "bloquear" | "pedir_contexto",
  "escalation_risk": 0-5,
  "confidence": "low" | "medium" | "high",
  "requires_agreement": true | false,
  "nivel_directo": "ninguno" | "leve" | "medio" | "intenso",
  "justificacion": "1 oración explicando la decisión"
}`,
        },
        { role: "user", content: mensaje },
      ],
      max_tokens: 200,
      temperature: 0.1,
    });

    const texto = data.choices?.[0]?.message?.content?.trim();
    const limpio = texto.replace(/```json|```/g, "").trim();
    const resultado = JSON.parse(limpio);

    if (!resultado.nivel_directo) resultado.nivel_directo = "ninguno";
    const camposRequeridos = ["mode", "decision", "escalation_risk", "confidence", "requires_agreement", "nivel_directo"];
    const valido = camposRequeridos.every(campo => resultado[campo] !== undefined);

    if (!valido) throw new Error("JSON del clasificador inválido");

    return resultado;

  } catch (error) {
    console.error("Error en clasificador:", error);
    return {
      mode: "standard",
      decision: "pedir_contexto",
      escalation_risk: 1,
      confidence: "low",
      requires_agreement: false,
      nivel_directo: "ninguno",
      justificacion: "Error en clasificación — solicitando contexto por precaución",
    };
  }
}
