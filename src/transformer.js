import { clasificar, preclasificarDirecto } from "./clasificador";
import { mediar, mediarEvaluar, mediarDirectoLeve, mediarDirectoMedio, mediarDirectoIntenso, generarSintesisAcuerdo, generarResumenContexto } from "./mediador";

export async function procesarMensaje(mensaje, historialConversacion, perfil, historialAsistencia = [], contextoSala = "", modoActual = "unknown", modoMediado = true) {
  console.log("PROCESANDO:", mensaje, "| modo:", modoMediado ? "mediado" : "directo");

  // PASO 1 — Clasificar
  // Modo directo usa pre-clasificador liviano; modo mediado usa clasificador completo
  const clasificacion = !modoMediado
    ? await preclasificarDirecto(mensaje, perfil)
    : await clasificar(mensaje, historialConversacion, perfil, contextoSala, modoActual, modoMediado);

  console.log("CLASIFICADOR:", JSON.stringify({
    mensaje,
    clasificacion,
    modoMediado,
    timestamp: new Date().toISOString(),
  }));

  // PASO 2 — Modo Directo: routing por nivel_directo
  if (!modoMediado) {
    const nivel = clasificacion.nivel_directo || "ninguno";

    if (nivel === "ninguno") {
      return {
        clasificacion,
        resultado: {
          mensajeTransformado: mensaje,
          tipo: "directo",
          cambioSustancial: false,
          apertura: "",
          pregunta: "",
          contextoNuevo: "",
          requiereAcuerdo: false,
          justificacion: "Mensaje limpio en modo directo — sin intervención",
        },
        overrideAplicado: null,
        nivelDirecto: "ninguno",
      };
    }

    if (nivel === "leve") {
      const resultado = await mediarDirectoLeve(mensaje);
      return { clasificacion, resultado, overrideAplicado: null, nivelDirecto: "leve" };
    }

    if (nivel === "medio") {
      const resultado = await mediarDirectoMedio(mensaje, clasificacion, perfil);
      return { clasificacion, resultado, overrideAplicado: null, nivelDirecto: "medio" };
    }

    if (nivel === "intenso") {
      const resultado = await mediarDirectoIntenso(mensaje, clasificacion, perfil);
      return { clasificacion, resultado, overrideAplicado: null, nivelDirecto: "intenso" };
    }
  }

  // PASO 3 — Modo Mediado: todos los casos pasan por el mediador
  const resultado = await mediar(mensaje, clasificacion, historialConversacion, perfil, contextoSala, historialAsistencia, modoMediado);

  // Detectar override aplicado
  let overrideAplicado = null;
  if (clasificacion.decision === "transformar" && resultado.pregunta) overrideAplicado = "OR-1";
  if (clasificacion.decision === "transformar" && clasificacion.requires_agreement) overrideAplicado = "OR-3";
  if (clasificacion.decision === "asistir" && clasificacion.confidence === "low") overrideAplicado = "OR-2";
  if (clasificacion.decision === "asistir" && clasificacion.escalation_risk === 4) overrideAplicado = "OR-4";
  if (clasificacion.mode === "protective" && clasificacion.decision === "dejar_pasar") overrideAplicado = "OR-5";
  if (clasificacion.decision === "bloquear" && clasificacion.confidence === "medium") overrideAplicado = "OR-6";
  if (clasificacion.decision === "coordinar" && clasificacion.requires_agreement) overrideAplicado = "OR-7";

  console.log("MEDIADOR:", JSON.stringify({
    overrideAplicado,
    resultado,
    timestamp: new Date().toISOString(),
  }));

  return { clasificacion, resultado, overrideAplicado, nivelDirecto: null };
}

export async function procesarRespuestaAsistente(respuestaUsuario, mensajeOriginal, clasificacion, historialAsistencia, historialConversacion, perfil, contextoSala = "", modoMediado = true) {
  const resultado = await mediarEvaluar(
    respuestaUsuario,
    mensajeOriginal,
    clasificacion,
    historialAsistencia,
    historialConversacion,
    perfil,
    contextoSala,
    modoMediado,
  );

  console.log("MEDIADOR_EVALUAR:", JSON.stringify({
    respuestaUsuario,
    modoMediado,
    resultado,
    timestamp: new Date().toISOString(),
  }));

  return resultado;
}

export { generarSintesisAcuerdo, generarResumenContexto };
