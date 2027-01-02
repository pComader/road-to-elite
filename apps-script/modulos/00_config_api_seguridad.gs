/**
 * Road To Elite — servidor (Apps Script) · versión 0.4
 * ------------------------------------------------------------
 * Se pega en: Road to Elite · Training Coverage → Extensiones → Apps Script.
 *
 * Seguridad (por capas):
 *  · Solo responde a UNA cuenta (CONFIG.EMAIL_PERMITIDO). Cada petición trae el token de Firebase y se
 *    comprueba aquí, en el servidor, con Google (no basta con que la web lo diga).
 *  · ESCRIBE en este archivo (CONFIG.SHEET_ID) y, los domingos, una copia de seguridad en tu carpeta Backups.
 *  · FABRIK PROGRAM se abre SOLO para leer.
 *  · La app de Gabi (ProgramAPP): desde el 23/11/2026 (petición de Pablo) se escribe SOLO en las filas de Pablo de
 *    FEEDBACK, RESULTADOS y MARCAS, y solo desde 16_sync_gabi.gs (gabiEscribir_/gabiNuevaFila_ comprueban pestaña y EMAIL).
 *    Nada más de ProgramAPP se modifica (ni otros atletas ni la estructura de sus hojas).
 *
 * Lectura de Fabrik: reutiliza el lector de la app de Gabi (mismas funciones puras, copiadas, sin modificar).
 *   Pestaña 1 = ciclo. Después, parejas: semana + NOTAS. Manda la POSICIÓN, no el nombre.
 */

// ===================== CONFIGURACIÓN =====================
var CONFIG = {
  NOMBRE_APP: 'Road To Elite',
  VERSION: '0.62.3',
  URL_APP: 'https://pcomader.github.io/road-to-elite/',   // la clave de Firebase solo acepta peticiones desde aquí
  EMAIL_PERMITIDO: 'pabloserranolopez@gmail.com',
  FIREBASE_API_KEY: 'AIzaSyArN_Bk25gA6TnHYxOg5vv-tHVohHIhnZM',
  FIREBASE_PROYECTO: 'road-to-elite',
  SHEET_ID: '1q_DbqA4VWLb-1CUuT8ZDGt-yMfiy__YeoT9-4V2IEJ4',      // Road to Elite · Training Coverage (único sitio donde se escribe)
  FABRIK_ID: '1DRBQteuUHesG2gMODigDBTr5LK5PHMsqRIdHpCtT82g',     // FABRIK PROGRAM · SOLO LECTURA
  PROGRAMAPP_ID: '1yL9AmLel4t5BzOT7fddqxMNVE-YqRm02oP1JeUpwqu8', // App de Gabi · lectura + escritura SOLO de las filas de Pablo (16_sync_gabi.gs)
  BACKUPS_ID: '1X2gFr5Wd-HfI5JsMcfiKscCu5GPXO-aS',
  CARPETA_2DO_CEREBRO: '1FWPEKf0AsbXBjemd8IMFqaURVFCH-U-n',
  KNOWLEDGE_ID: '1a0FcIEymHY1DQmRvlUEUnX-V8rXTeZX3',   // v0.19 · Drive › 2DO CEREBRO › CROSSFIT › KNOWLEDGE (.md por categorías): base de conocimiento
  BD_WOD_ID: '1FfIO-LR5_DutRo6SUHWyAhM5qWItMemWpnV6iQRs-RY',
  VIDEOS_BD_ID: '1UhfMpqreVbhn7EDK6bFzTm5lMn4aIkDw7gkmhHK2NnU',   // v0.18 · Drive › 2DO CEREBRO › «Base de datos Vídeos» (compartida por las apps de Pablo)   // Base_de_datos_WOD de la app de Gabi: Road To Elite SOLO LA LEE (v0.17)             // Drive: APP / Configuración / Backups
  ZONA: 'Europe/Madrid',
  CACHE_SEG: 300
};

var DIAS = ['LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES', 'SABADO', 'DOMINGO'];
var PROPS = PropertiesService.getScriptProperties();

// Pestañas de la app (fila 1 = cabecera). Las columnas se buscan por nombre.
var HOJAS = {
  CONFIG: 'APP · CONFIG', PLAN: 'APP · PLAN', REGISTRO: 'APP · REGISTRO', MARCAS: 'APP · MARCAS',
  DESCUENTOS: 'APP · DESCUENTOS', WEBS: 'APP · WEBS', VIDEOS: 'APP · VÍDEOS',
  EVENTOS: 'APP · EVENTOS', SEMANAS: 'APP · SEMANAS', PENDIENTES: 'APP · PENDIENTES', CAMBIOS: 'APP · CAMBIOS'
};

// ===================== API WEB =====================
function doGet(e) {
  if (e && e.parameter && e.parameter.state && (e.parameter.code || e.parameter.error)) return stravaCallback_(e);   // v0.29 · vuelta de Strava
  return json_({ ok: true, servicio: CONFIG.NOMBRE_APP, version: CONFIG.VERSION, hora: new Date().toISOString() });
}

function doPost(e) {
  try {
    var body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (body.agente) return json_(accionAgente_(body));
    if (body.bd) return json_(accionBd_(body));         // v0.16: lectura de la base de datos de WODs por otras apps (token de lectura)   // v0.15: agente del PC (token propio, solo sus 5 acciones)
    var user = verificarUsuario_(body.idToken);
    if (!user.ok) return json_(user);
    var a = body.action, t0 = Date.now();
    // Operaciones que pueden llegar desde la cola sin conexión: si ya se procesaron (mismo «op»), no se repiten.
    var op = /^[\w-]{8,60}$/.test(String(body.op || '')) ? 'op_' + body.op : '', cacheOp = CacheService.getScriptCache();
    if (op && cacheOp.get(op)) return json_({ ok: true, repetida: true });
    // v0.31.2 · la caché de la semana se invalida ANTES y después de escribir: una lectura en paralelo no puede guardar lo de antes con la revisión de después
    if (!esSoloLectura_(a)) try { invalidarSemana_(); } catch (eI0) {}
    var res; try { res = a === 'foco' ? { ok: true, foco: focoCacheado_(body.lunes) } : accion_(a, body, user); } finally { if (!esSoloLectura_(a)) { try { bancoOrdenarSiToca_(); } catch (eB) {} try { invalidarSemana_(); } catch (eI) {} } }   // v0.46 · el foco sale de la caché por revisión (solo por la API: las escrituras suben la revisión)
    try { if (res && res.semana && typeof res.semana === 'object') res.semana._rev = revDatos_(); } catch (eR) {}   // v0.44 · la app compara su revisión al volver a primer plano
    if (op && res && res.ok) cacheOp.put(op, '1', 21600);
    var ms = Date.now() - t0;
    if (ms > 4000) { Logger.log('LENTO · ' + a + ' · ' + ms + ' ms'); try { lentoGuardar_(a, ms); } catch (eL) { Logger.log('LENTO · no se pudo guardar en Motor: ' + eL); } }   // v0.35 · también en Motor › SALUD · LENTOS
    res._ms = ms;
    return json_(res);
  } catch (err) {
    return json_({ ok: false, error: 'interno', detalle: String(err && err.message || err) });
  }
}

/** Cada acción devuelve un objeto; doPost lo envía como JSON. */
function accion_(a, body, user) {
  var json_ = function (o) { return o; };   // dentro de las acciones, «json_» solo devuelve el objeto
  {
    switch (a) {
      case 'inicio':     return json_({ ok: true, email: user.email, config: leerConfig_(), semana: semanaCacheada_(body.semana) });
      case 'semana':     var scS = sinCambios_(body); if (scS) return json_(scS); return json_({ ok: true, semana: semanaCacheada_(body.semana) });   // v0.46 · «version»+«hoy» del cliente = vigentes → {sinCambios:true} (respuesta mínima)
      case 'arranque':   return json_(arranque_(body, user));   // v0.41 · DNPM261201: una sola llamada al abrir (config + semana + avisos de Gabi + marcas)
      case 'registrar':  var rgo = guardarRegistro_(body.registro || {}); try { gabiTrasRegistro_(rgo); } catch (eG) { Logger.log('Sync Gabi · registro: ' + eG); } return json_({ ok: true, registro: rgo });
      case 'registro_borrar': borrarRegistro_(body.registro || {}); return json_({ ok: true });
      case 'marcas':     var mkL = marcasCacheadas_(); return json_({ ok: true, marcas: mkL.marcas, vigentes: mkL.vigentes, pctBloque: mkL.pctBloque });   // v0.36 · RM vigente = el más reciente · v0.46 · con caché por revisión
      case 'pct_bloque': return json_({ ok: true, pctBloque: guardarPctBloque_({ clave: body.clave, fecha: body.fecha, bloque: body.bloque, movimiento: String(body.movimiento || '') }) });
      case 'pct_ia':     return json_({ ok: true, propuestas: pctIaApi_(body) });
      case 'pct_decision': return json_({ ok: true, pctBloque: pctDecisionApi_(body) });
      case 'marca':      var mko = limpiarMarca_(body.marca || {}), mkDup = marcaRepetida_(mko, listar_(HOJAS.MARCAS));
                       if (!mkDup) { anadirFila_(HOJAS.MARCAS, mko); try { MEMO = null; gabiTrasMarca_(mko); } catch (eG) { Logger.log('Sync Gabi · marca: ' + eG); } }
                       MEMO = null; rmDe_.memo = null; var mkN = listar_(HOJAS.MARCAS); return json_({ ok: true, duplicada: mkDup, marcas: mkN, vigentes: marcasVigentes_(mkN) });
      case 'avisos_gabi': return json_(Object.assign({ ok: true }, avisosGabiApi_()));
      case 'aviso_gabi_leido': avisoGabiLeido_(body.id, !!body.todos); return json_(Object.assign({ ok: true }, avisosGabiApi_()));
      case 'marca_borrar': borrarFila_(HOJAS.MARCAS, body.fila, body.coincide || {}); MEMO = null; rmDe_.memo = null; var mkB = listar_(HOJAS.MARCAS); return json_({ ok: true, marcas: mkB, vigentes: marcasVigentes_(mkB) });
      case 'descuentos': return json_({ ok: true, descuentos: listar_(HOJAS.DESCUENTOS) });
      case 'descuento':  anadirFila_(HOJAS.DESCUENTOS, permitidas_(body.descuento || {}, ['MARCA', 'DESCRIPCIÓN', 'CÓDIGO', 'ENLACE', 'INICIO', 'FIN', 'ESTADO', 'NOTAS'])); return json_({ ok: true, descuentos: listar_(HOJAS.DESCUENTOS) });
      case 'descuento_borrar': borrarFila_(HOJAS.DESCUENTOS, body.fila, body.coincide || {}); return json_({ ok: true, descuentos: listar_(HOJAS.DESCUENTOS) });
      case 'webs':       return json_({ ok: true, webs: listar_(HOJAS.WEBS) });
      case 'web':        var w = permitidas_(body.web || {}, ['NOMBRE', 'URL', 'CATEGORÍA', 'NOTA']); w['AÑADIDO'] = ahora_(); anadirFila_(HOJAS.WEBS, w); return json_({ ok: true, webs: listar_(HOJAS.WEBS) });
      case 'web_borrar': borrarFila_(HOJAS.WEBS, body.fila, body.coincide || {}); return json_({ ok: true, webs: listar_(HOJAS.WEBS) });
      case 'videos':     return json_({ ok: true, videos: leerVideos_() });
      case 'cobertura':  return json_({ ok: true, cobertura: cobertura_(body.lunes) });   // v0.45 · ya no es «% cobertura»: ciclo y carencias + dosis + plan de carrera
      case 'ciclo':      return json_({ ok: true, ciclo: cobertura_(body.lunes) });
      case 'evolucion':  return json_({ ok: true, evolucion: evolucionCiclos_(body.lunes) });   // v0.49 · línea de tiempo de ciclos por estímulo (38_evolucion_ciclos.gs)
      case 'dosis':      return json_({ ok: true, dosis: conMemo_(function () { return dosisVista_(body.lunes); }) });   // v0.39
      case 'foco':       return json_({ ok: true, foco: focoSemana_(body.lunes) });   // v0.41.2 · 1.ª opción del menú: carencias SS/S/A + objetivos 2027–2028 (26_foco.gs)
      case 'informe_semana': var infS = conMemo_(function () { return infInforme_(body.lunes); }); if (body.pintar) infPintarSeguro_(infS.lunes); return json_({ ok: true, informe: infS });   // v0.48 · SS / S de la semana (35_informe_semana.gs)
      case 'dosis_revisar': var dsr = revisarDosisSemana_(body.lunes, { simular: !!body.simular }); if (!body.simular) { try { inicioTras_(lunesDe_(body.lunes || hoyIso_())); } catch (e) {} } return json_({ ok: true, revision: dsr });
      // --- v0.4: eventos, confirmación de semana, propuestas, pendientes ---
      case 'eventos':    return json_({ ok: true, eventos: listar_(HOJAS.EVENTOS) });
      case 'evento':     var idEv = guardarEvento_(body.evento || {}); return json_({ ok: true, id: idEv, eventos: listar_(HOJAS.EVENTOS) });
      case 'evento_borrar': borrarEvento_(body.id); return json_({ ok: true, eventos: listar_(HOJAS.EVENTOS) });
      case 'semana_dobles': guardarDobles_(body); return json_({ ok: true, semana: semanaCompleta_(body.ver || body.lunes) });
      case 'semana_conf': guardarSemanaConf_(body); var cfab = null; if (body.cargar) { try { cfab = cargarFabrikSemana_(body.lunes); } catch (e) { cfab = { ok: false, motivo: String(e && e.message || e) }; } } return json_({ ok: true, carga: cfab, semana: semanaCompleta_(body.ver || body.lunes) });
      case 'plan_aprobar': var nAp = aprobarPlanSemana_(body.lunes); refrescarResumen_(); inicioTras_(body.lunes); if (leerConfig_().resumen_auto !== 'No') { try { enviarResumenSemana_(body.lunes); } catch (e) { Logger.log('Correo: ' + e); } } return json_({ ok: true, aprobados: nAp, semana: semanaCompleta_(body.lunes) });
      case 'cambio':     var idC = solicitarCambio_(body); return json_({ ok: true, id: idC, semana: semanaCompleta_(body.ver) });
      case 'cambio_resolver': resolverCambio_(body.cambio, !!body.aprobar); return json_({ ok: true, semana: semanaCompleta_(body.ver) });
      case 'no_hacer':   noHacer_(body); return json_({ ok: true, semana: semanaCompleta_(body.ver) });
      case 'cancelar':   noHacer_(Object.assign({}, body, { cancelar: true })); return json_({ ok: true, semana: semanaCompleta_(body.ver) });
      case 'reactivar':  reactivarBloque_(body.id); return json_({ ok: true, semana: semanaCompleta_(body.ver) });
      case 'fusion_previa': return json_({ ok: true, fusion: fusionarBloques_(body.ids, { simular: true }) });
      case 'fusionar':   var fr = fusionarBloques_(body.ids); refrescarHojaSemana_(lunesDe_(celdaIso_(fr.bloque.FECHA))); return json_({ ok: true, fusion: fr, semana: semanaCompleta_(body.ver) });
      case 'desfusionar': desfusionar_(body.id); return json_({ ok: true, semana: semanaCompleta_(body.ver) });
      case 'estimulos_lista': var lis = estimulosLista_(lunesDe_(body.lunes || hoyIso_())), rb = body.id ? listar_(HOJAS.PLAN).filter(function (x) { return x.ID === String(body.id); })[0] : null; return json_({ ok: true, lista: rb ? candidatosCambio_(rb, lis) : lis });
      case 'cambiar_estimulo': var ce = cambiarEstimulo_(body.id, body.codigo); refrescarHojaSemana_(lunesDe_(body.ver || hoyIso_())); return json_({ ok: true, cambio: ce, semana: semanaCompleta_(body.ver) });
      case 'intercambiar_sesion': var nis = intercambiarSesion_(body.a, body.b); refrescarHojaSemana_(lunesDe_(String(body.a).split('|')[0])); return json_({ ok: true, movidos: nis, semana: semanaCompleta_(body.ver) });
      // --- v0.5: metas editables, registro de carrera y análisis ---
      case 'metas':      return json_({ ok: true, metas: metasDe_(body.fecha), lista: listar_(HOJAS.METAS) });
      case 'meta':       var idM = guardarMeta_(body.meta || {}); return json_({ ok: true, id: idM, metas: metasDe_(body.fecha), lista: listar_(HOJAS.METAS) });
      case 'meta_borrar': borrarMeta_(body.id); return json_({ ok: true, metas: metasDe_(body.fecha), lista: listar_(HOJAS.METAS) });
      case 'meta_ajuste': ajusteMeta_(body); return json_({ ok: true, metas: metasDe_(body.fecha) });
      case 'carrera':    var idCa = guardarCarrera_(body.carrera || {}); return json_({ ok: true, id: idCa, analisis: null, diferido: true });   // v0.40 · el análisis (y APP · RESUMEN) se recalcula en diferido; la app lo pide al abrir Cobertura › Carrera
      case 'carrera_lista': return json_({ ok: true, carrera: listar_(HOJAS.CARRERA).slice(-60) });
      case 'analisis':   return json_({ ok: true, analisis: calcAnalisisCarrera_() });   // v0.40 · solo lectura (el repintado de APP · RESUMEN va en diferido)
      // --- v0.6: chequeo matinal, bloques y plantillas desde la app, avisos al móvil ---
      case 'chequeo':    return json_({ ok: true, chequeo: guardarChequeo_(body.chequeo || {}) });
      case 'chequeos':   return json_({ ok: true, chequeos: listar_(HOJAS.CHEQUEO).slice(-30) });
      case 'bloque':     var idB = crearBloque_(body.bloque || {}); return json_({ ok: true, id: idB, semana: semanaCompleta_(body.ver) });
      case 'bloque_borrar': borrarBloque_(body.id); return json_({ ok: true, semana: semanaCompleta_(body.ver) });
      case 'plantillas': return json_({ ok: true, plantillas: listar_(HOJAS.PLANTILLAS) });
      case 'plantilla':  guardarPlantilla_(body.plantilla || {}); return json_({ ok: true, plantillas: listar_(HOJAS.PLANTILLAS) });
      case 'push_token': guardarTokenPush_(body.token); return json_({ ok: true });
      case 'push_prueba': return json_({ ok: true, enviados: enviarPush_('Road To Elite', 'Los avisos funcionan en este dispositivo.') });
      case 'pendientes_banco': case 'pend_marcar': case 'pend_estado': case 'pend_propuesta': case 'pend_programar': return json_(bancoApi_(a, body));   // v0.44 · banco de pendientes (29_banco_pendientes.gs)
      case 'version':    return json_({ ok: true, rev: revDatos_(), version: CONFIG.VERSION });   // v0.44 · ¿ha cambiado algo (app o Sheet) desde la última carga?
      case 'estimulos_cambio': return json_({ ok: true, lista: conMemo_(function () { return estimulosCambio_(body.id, body.lunes); }) });   // v0.44 · todos los estímulos por nombre, los más afines primero (30_cambio_estimulo.gs)
      case 'pendiente_editar': editarPendiente_(body); return json_({ ok: true, pendientes: pendientesAbiertos_() });
      case 'pendiente':  var pd = listar_(HOJAS.PENDIENTES).filter(function (r) { return r.ID === String(body.id); })[0];
                         if (!pd) throw new Error('no_encontrado');
                         if (['Pendiente', 'Propuesto', 'Reprogramado', 'Descartado'].indexOf(body.estado) < 0) throw new Error('estado_no_valido');
                         actualizarFila_(HOJAS.PENDIENTES, pd._fila, { ESTADO: body.estado }); return json_({ ok: true, pendientes: pendientesAbiertos_() });
      // --- v0.9: Fabrik en el plan, extras automáticos, hoja de la semana, refuerzos, notas, WODs, avisos ---
      case 'cargar_fabrik': var rf = cargarFabrikSemana_(body.lunes); if (rf && rf.ok) inicioTras_(body.lunes); return json_({ ok: true, carga: rf, semana: semanaCompleta_(body.ver || body.lunes) });
      case 'extras_previa': if (semanaManual_(body.lunes)) return json_(errSemanaManual_()); if (body.molestia !== undefined) guardarMolestia_(body.lunes, body.molestia); return json_(previaExtras_(body));
      case 'config_set': if (['endurance_manana'].indexOf(body.clave) < 0) throw new Error('clave_no_permitida');
                         ponerConfig_(body.clave, body.valor ? 'Sí' : 'No', 'Endurance de mañana: la Z2 (carrera/erg) solo por la mañana; el domingo de comodín (Sí/No, también desde aquí)');
                         return json_({ ok: true, config: leerConfig_() });
      case 'generar_extras': if (semanaManual_(body.lunes)) return json_(errSemanaManual_()); if (body.dobles != null) guardarDobles_(body); if (body.molestia !== undefined) guardarMolestia_(body.lunes, body.molestia); var rg = generarExtras_(body.lunes, { dias: body.dias, descanso: body.descanso, resto: body.resto, reabrir: body.reabrir }); if (body.deseo) { try { rg.medida = extraADeseo_(body.lunes, String(body.deseo).slice(0, 300)); if (rg.medida.ok) rg.resumen = (rg.resumen || '') + ' · + metcon a medida (' + rg.medida.dia.toLowerCase() + ' ' + rg.medida.turno + ')'; } catch (e) { rg.medida = { ok: false, avisos: [String(e && e.message || e)] }; } } if (body.aprobar) { try { rg.aprobados = aprobarPlanSemana_(body.lunes); } catch (e) { rg.aprobarError = String(e && e.message || e); } } refrescarResumen_(); MEMO = null; inicioTras_(body.lunes); return json_({ ok: true, extras: rg, semana: semanaCompleta_(body.ver || body.lunes) });
      case 'posicion':   return json_({ ok: true, posicion: conMemo_(function () { return posicionOptima_(body); }) });
      case 'bloque_editar': editarBloque_(body); return json_({ ok: true, semana: semanaCompleta_(body.ver) });
      case 'intercambiar': intercambiarBloques_(body.a, body.b); return json_({ ok: true, semana: semanaCompleta_(body.ver) });
      case 'hoja_semana': return json_({ ok: true, filas: pintarHojaSemana_(body.lunes) });
      case 'enviar_resumen': return json_({ ok: true, enviado: enviarResumenSemana_(body.lunes) });
      case 'incentivo_datos': return json_({ ok: true, lunes: lunesDe_(body.lunes || hoyIso_()), semana: numSemana_(lunesDe_(body.lunes || hoyIso_())), metas: datosIncentivo_(lunesDe_(body.lunes || hoyIso_())) });
      case 'meta_reducible': marcarReducible_(body.id, !!body.si); return json_({ ok: true });
      case 'op_estado': return json_({ ok: true, op: opPayload_(lunesDe_(body.lunes || hoyIso_())), registro: listar_(HOJAS.OPERACION).slice(-30).reverse() });
      case 'op_config': var og = opGuardar_(body); return json_({ ok: true, movidos: og.movidos, op: opPayload_(lunesDe_(body.lunes || hoyIso_())), semana: semanaCompleta_(body.lunes || hoyIso_()) });
      case 'op_registro': var orr = opRegistrar_(body); return json_({ ok: true, alarma: orr.alarma, op: opPayload_(lunesDe_(hoyIso_())), registro: listar_(HOJAS.OPERACION).slice(-30).reverse() });
      case 'op_wpd': var ow = opWpd_(body); return json_(Object.assign({ ok: true, semana: semanaCompleta_(body.fecha) }, ow));
      case 'aprendizaje': return json_(Object.assign({ ok: true }, datosAprendizaje_()));
      case 'deathnote_responder': var nr = responderDeathnote_(body.respuestas); return json_(Object.assign({ ok: true, guardadas: nr }, datosAprendizaje_()));
      case 'aprendizaje_analizar': return json_(Object.assign({ ok: true, resultado: aprendizajeSemanal(body.lunes || '') }, datosAprendizaje_()));
      case 'rendimiento': return json_(Object.assign({ ok: true }, rendimiento_()));
      case 'rendimiento_guardar': guardarRendimiento_(body); return json_(Object.assign({ ok: true }, rendimiento_()));
      case 'referencia_programar': return json_(programarReferencia_(body));
      case 'murph_fecha': return json_(murphFecha_(body.fecha));
      case 'ritmos_confirmar': return json_(ritmosConfirmar_());
      case 'strava_sync': return json_(stravaSync_());
      case 'pausa_quitar': reanudarEstimulo_(body.codigo); return json_({ ok: true, semana: semanaCompleta_(body.semana) });
      case 'garmin_sync': return json_(garminDiario_(body.iso || ''));
      case 'fichas': return json_({ ok: true, fichas: fichas_() });
      case 'ficha_guardar': var fg = guardarFicha_(body.ficha || {}); return json_({ ok: true, ficha: fg, fichas: fichas_() });
      case 'plan_competi': return json_({ ok: true, plan: planCompeti_(body.id) });
      case 'resumen_lunes': return json_({ ok: true, resumen: resumenLunesDatos_(body.lunes) });
      case 'salud': return json_({ ok: true, salud: saludEstado_() });
      case 'sueno':      return json_({ ok: true, sueno: suenoGuardar_(body) });   // v0.36 · DN-27-55 · sueño ≥8 h (21_pendientes_v036.gs)
      case 'feedback_extra': var fxr = feedbackExtra_(body); return json_({ ok: true, registro: fxr, pool: POOL_SUG_ });
      case 'registrar_dia': var nRd = registrarDia_(body.iso, { hechos: body.hechos, no: body.no, rpe: body.rpe }); return json_({ ok: true, n: nRd, semana: semanaCompleta_(body.iso) });
      case 'regla_activa': reglaActiva_(body.clave, !!body.activa); return json_(Object.assign({ ok: true }, datosAprendizaje_()));
      case 'semana_manual': semanaManualGuardar_(body); return json_({ ok: true, semana: semanaCompleta_(body.ver || body.lunes) });
      case 'molestia': var rm = molestia_(body); if (!body.simular) rm.semana = semanaCompleta_(body.ver); return json_(rm);
      case 'lesion_zonas': return json_({ ok: true, zonas: ZONAS_LESION_ });
      case 'competis': return json_({ ok: true, competis: listaCompetisApp_(), copia: leerConfig_().competis_copia || '' });
      case 'competi_seguir': seguirCompeti_(body); return json_({ ok: true, competis: listaCompetisApp_(), preguntas: preguntasCompetis_() });
      case 'competi_responder': var rcp = responderCompeti_(body); return json_({ ok: true, quitada: !!rcp.quitada, competis: listaCompetisApp_(), preguntas: preguntasCompetis_() });
      case 'competis_copiar': copiarCompetis_(); return json_({ ok: true, competis: listaCompetisApp_(), copia: leerConfig_().competis_copia || '' });
      case 'competis_buscar': var bcp = buscarCompetis_({ forzar: true, iaMax: 3 }); return json_({ ok: true, resultado: bcp, competis: listaCompetisApp_(), copia: leerConfig_().competis_buscador_ultimo || '' });   // v0.33
      case 'competi_estado': estadoCompeti_(body); return json_({ ok: true, competis: listaCompetisApp_(), preguntas: preguntasCompetis_() });
      case 'competi_inscribir': var icp = inscribirCompeti_(body); return json_({ ok: true, gabi: icp.gabi, competis: listaCompetisApp_(), preguntas: preguntasCompetis_() });
      case 'competi_ficha': buscarCompetis_({ forzar: true, ids: [String(body.id || '')], iaMax: 1 }); return json_({ ok: true, competis: listaCompetisApp_() });
      case 'competi_bloques': var bqc = bloquesCompeti_(body); return json_({ ok: true, n: bqc.n, lunes: bqc.lunes });
      case 'metcon_generar': return json_({ ok: true, metcon: metconGuiado_(body.deseo, { min: body.min, material: body.material, lunes: body.lunes, formato: body.formato }) });
      case 'motor_wods': return json_({ ok: true, wods: listar_(HOJAS.MOTOR).slice(-80).map(function (r) { return { id: r.ID, fuente: r.FUENTE, nombre: r.NOMBRE, formato: r.FORMATO, min: r.MIN, movimientos: r.MOVIMIENTOS, interferencias: r.INTERFERENCIAS, ciencia: r.CIENCIA, conceptos: r['CONCEPTOS (Ollama)'], por: r['ANALIZADO POR'] }; }) });
      case 'backup_ahora': var bk = backupJueves(); return json_({ ok: true, backup: bk, config: leerConfig_() });
      case 'reest_proponer': return json_({ ok: true, propuesta: conMemo_(function () { return reestProponer_(body.modo, body.lunes, body.params || {}); }) });
      case 'reest_aplicar': var ra = reestAplicar_(body.id, body.ajustes); refrescarResumen_(); return json_({ ok: true, aplicado: ra, semana: semanaCompleta_(body.lunes) });
      case 'reest_deshacer': reestDeshacer_(body.id); refrescarResumen_(); return json_({ ok: true, semana: semanaCompleta_(body.lunes) });
      case 'reest_material': var rm = reestMaterial_(body.lunes, body.iso, body.turno, body.material || []); return json_({ ok: true, bloque: rm, semana: semanaCompleta_(body.lunes) });
      case 'extras_curso': return json_({ ok: true, extras: conMemo_(function () { return extrasCurso_(body.lunes); }) });
      case 'biblioteca': return json_({ ok: true, biblioteca: biblioteca_() });
      case 'bloque_quitar': quitarBloque_(body); return json_({ ok: true, semana: semanaCompleta_(body.ver) });
      case 'refuerzo':   guardarRefuerzo_(body); return json_({ ok: true, semana: semanaCompleta_(body.ver) });
      case 'refuerzo_borrar': var rz = listar_(HOJAS.REFUERZOS).filter(function (r) { return r.ID === String(body.id); })[0]; if (!rz) throw new Error('no_encontrado');
                         borrarFila_(HOJAS.REFUERZOS, rz._fila, { ID: rz.ID }); return json_({ ok: true, semana: semanaCompleta_(body.ver) });
      case 'nota_bloque': return json_({ ok: true, nota: guardarNotaBloque_(body.nota || {}) });
      case 'wods':       return json_({ ok: true, wods: listar_(HOJAS.WODS) });
      case 'wod':        var idW = guardarWod_(body.wod || {}); return json_({ ok: true, id: idW, wods: listar_(HOJAS.WODS) });
      case 'wod_borrar': borrarWod_(body.id); return json_({ ok: true, wods: listar_(HOJAS.WODS) });
      case 'aviso_visto': avisoVisto_(body.id); return json_({ ok: true, config: leerConfig_() });
      case 'evento_aprobar': var ea = listar_(HOJAS.EVENTOS).filter(function (r) { return r.ID === String(body.id); })[0]; if (!ea) throw new Error('no_encontrado');
                         actualizarFila_(HOJAS.EVENTOS, ea._fila, { ESTADO: body.aprobar ? 'Por decidir' : 'Ignorado' }); return json_({ ok: true, semana: semanaCompleta_(body.ver) });
      case 'uso_log':    return json_(usoLogRegistrar_(body));   // v0.48 · telemetría por lotes (36_uso.gs); no bloquea: ocupado → ok:false y la app reenvía
      case 'nota_sesion': return json_(Object.assign({ ok: true }, notaSesionGuardar_(body)));   // v0.50 · nota de la sesión completa (día + turno) · 45_notas_sesion.gs
      case 'nota_plan': return json_(Object.assign({ ok: true }, notaBloqueGuardar_(body)));   // v0.49 · nota del bloque (columna NOTA de APP · PLAN) · 39_notas_reorganizar.gs
      case 'nota_valorar': return json_(Object.assign({ ok: true }, notaValorarGuardar_(body)));   // v0.49 · «¿cómo fue respecto a tu intención?» 1–10 → APP · REGISTRO
      case 'peticion_anadir': return json_(peticionAnadir_({ peticion: body.peticion, tipo: body.tipo, fecha: body.fecha, veces: body.veces, automatizable: body.automatizable, propuesta: body.propuesta, estado: body.estado }));   // v0.48 · el director apunta una petición (suma VECES si se repite)
      case 'uso':        return json_(usoRegistrar_(body));   // v0.35 · registro de uso de la app (19_uso_salud.gs)
      case 'dia_aprobar': var dap = diaAprobar_(body.iso); return json_({ ok: true, aprobado: dap, semana: semanaCompleta_(body.ver || body.iso) });   // v0.35 · «Aprobar día»: recalcula SOLO la fila de INICIO de ese día y su nutrición
      case 'inicio_pintar': return json_({ ok: true, inicio: pintarInicio_(body.lunes, { forzar: true }) });   // v0.35 · Claude lo llama al programar la semana
      case 'inicio_feedback': var ifb = inicioFeedbackSemana_(body.lunes || hoyIso_()); try { inicioPintarFeedback_(lunesDe_(body.lunes || hoyIso_()), ifb); } catch (eF) {} return json_({ ok: true, feedback: ifb });
      case 'pedir_claude': pedirClaude_(body); return json_({ ok: true, semana: semanaCompleta_(body.ver || body.lunes) });
      case 'nutri': case 'nutri_aprobar': case 'nutri_peso': case 'nutri_feedback': case 'nutri_marcar': case 'nutri_config': case 'nutri_compra': case 'nutri_cambio': case 'nutri_receta': case 'nutri_semana': return json_(nutriApi_(a, body));   // v0.35 · asistente nutricional (18_nutricion.gs)
    }
    return json_({ ok: false, error: 'accion_desconocida' });
  }
}

/** v0.41 · DNPM261201: todo lo que la app necesita al abrir, en una llamada. Cada parte opcional falla sola sin tumbar el arranque. */
function arranque_(body, user) {
  // v0.46 · si el cliente ya tiene la semana vigente (version + hoy) y sus marcas: solo config + avisos de Gabi (sin semana ni marcas)
  var sc = sinCambios_(body);
  if (sc && body.conMarcas) { sc.email = user.email; sc.config = leerConfig_(); try { sc.gabi = avisosGabiApi_(); } catch (e0) { Logger.log('arranque · avisos Gabi: ' + e0); } return sc; }
  var res = { ok: true, email: user.email, config: leerConfig_(), semana: semanaCacheada_(body.semana) };
  try { res.gabi = avisosGabiApi_(); } catch (e) { Logger.log('arranque · avisos Gabi: ' + e); }
  try { var mk = marcasCacheadas_(); res.marcas = mk.marcas; res.vigentes = mk.vigentes; res.pctBloque = mk.pctBloque; } catch (e2) { Logger.log('arranque · marcas: ' + e2); }
  return res;
}
/** v0.46 · el cliente guarda cada semana en su móvil con la revisión (rev_datos) y el «hoy» del servidor con que se montó.
 *  Si al revalidar manda las dos y siguen siendo las vigentes, no hay nada que mandar: {sinCambios:true, rev}. */
function sinCambios_(body) {
  if (!body || !body.version || !body.hoy) return null;
  if (body.semana && !isoOk_(body.semana)) return null;
  var rev = revDatos_();
  if (String(body.version) !== String(rev) || String(body.hoy) !== hoyIso_()) return null;
  return { ok: true, sinCambios: true, rev: String(rev), hoy: hoyIso_() };
}
/** v0.46 · lista de marcas (+ vigentes + % por bloque) con caché por revisión: ≤9 min, y cualquier escritura (API, Sheet) cambia la revisión. */
function marcasCacheadas_() {
  var c = CacheService.getScriptCache(), k = 'mk|' + revDatos_();
  try { var v = c.get(k); if (v) return JSON.parse(v); } catch (e) {}
  var mk = listar_(HOJAS.MARCAS), r = { marcas: mk, vigentes: marcasVigentes_(mk), pctBloque: listaPctBloque_() };
  try { var j = JSON.stringify(r); if (j.length < 90000) c.put(k, j, 540); } catch (e2) {}
  return r;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// ===================== SEGURIDAD =====================
/** Comprueba el token de Firebase con Google y que el email sea el único permitido y esté verificado. */
function verificarUsuario_(idToken) {
  if (!idToken) return { ok: false, error: 'sin_sesion' };
  var cache = CacheService.getScriptCache();
  var clave = 'tok_' + Utilities.base64EncodeWebSafe(
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(idToken).slice(0, 4096))).slice(0, 40);
  if (cache.get('no' + clave)) return { ok: false, error: 'sesion_caducada' };
  var email = cache.get(clave);
  if (!email) {
    // Filtro previo SIN coste: si el token ni siquiera dice ser tuyo, de este proyecto y vigente, se rechaza sin consultar a Google.
    // (No sustituye a la comprobación de Google de abajo, que es la que verifica la firma.)
    var pre = cargaJwt_(idToken);
    if (!pre || pre.aud !== CONFIG.FIREBASE_PROYECTO || !(pre.exp * 1000 > Date.now()) || String(pre.email || '').toLowerCase() !== CONFIG.EMAIL_PERMITIDO) {
      cache.put('no' + clave, '1', 600);
      return { ok: false, error: pre && pre.email && String(pre.email).toLowerCase() !== CONFIG.EMAIL_PERMITIDO ? 'no_autorizado' : 'sesion_caducada' };
    }
    var res = UrlFetchApp.fetch(
      'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + CONFIG.FIREBASE_API_KEY,
      { method: 'post', contentType: 'application/json', headers: { Referer: CONFIG.URL_APP }, payload: JSON.stringify({ idToken: idToken }), muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) return { ok: false, error: 'sesion_caducada' };
    var u = (JSON.parse(res.getContentText()).users || [])[0];
    if (!u || !u.email || u.emailVerified !== true) return { ok: false, error: 'sesion_caducada' };
    email = String(u.email).toLowerCase();
    cache.put(clave, email, Math.max(30, Math.min(600, Math.floor(pre.exp - Date.now() / 1000) - 30)));   // nunca más que la vida del token
  }
  if (email !== CONFIG.EMAIL_PERMITIDO) return { ok: false, error: 'no_autorizado' };
  return { ok: true, email: email };
}

/** Único libro en el que se puede escribir. Si alguien cambia el ID por error, se para aquí. */
/** Lee (sin verificar) la parte central de un token JWT. Solo sirve de filtro previo. */
function cargaJwt_(t) {
  var p = String(t || '').split('.');
  if (p.length !== 3 || p[1].length > 3000) return null;
  try {
    var s = p[1].replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
    return JSON.parse(Utilities.newBlob(Utilities.base64Decode(s)).getDataAsString());
  } catch (e) { return null; }
}

var MI_LIBRO_ = null, HOJAS_ABIERTAS_ = {}, CAB_ = {};   // v0.27 · por ejecución: el libro, cada pestaña y su cabecera se abren una sola vez
function miLibro_() {
  if (MI_LIBRO_) return MI_LIBRO_;
  var ss = SpreadsheetApp.openById(CONFIG.SHEET_ID);
  if (ss.getId() !== CONFIG.SHEET_ID) throw new Error('escritura_bloqueada');
  return (MI_LIBRO_ = ss);
}

/** Fabrik: solo lectura. App de Gabi: lectura; las únicas escrituras pasan por gabiEscribir_/gabiNuevaFila_ (16_sync_gabi.gs). */
function fabrik_() { return SpreadsheetApp.openById(CONFIG.FABRIK_ID); }
function programApp_() { return SpreadsheetApp.openById(CONFIG.PROGRAMAPP_ID); }

function hojaMia_(nombre) {
  if (HOJAS_ABIERTAS_[nombre]) return HOJAS_ABIERTAS_[nombre];
  var sh = (ESQ_BD_[nombre] ? motorLibro_() : ESQ_VID_[nombre] ? videosLibro_() : miLibro_()).getSheetByName(nombre);
  if (!sh && nombre === HOJAS.PENDIENTES && typeof bancoCrear_ === 'function') return bancoCrear_();   // v0.44 · el banco de pendientes se crea (y migra) la primera vez
  if (!sh) throw new Error('Falta la pestaña ' + nombre);
  sh._rte = nombre;
  return (HOJAS_ABIERTAS_[nombre] = sh);
}
function olvidarCabeceras_() { CAB_ = {}; HOJAS_ABIERTAS_ = {}; }

function bloqueo_(fn) {
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try { return fn(); } finally { lock.releaseLock(); }
}

// ===================== TABLAS (solo en este libro) =====================
function cabeceras_(sh) {
  var k = sh._rte; if (k && CAB_[k]) return CAB_[k];
  var c = sh.getRange(1, 1, 1, sh.getLastColumn()).getDisplayValues()[0].map(function (h) { return String(h).trim(); });
  if (k) CAB_[k] = c;
  return c;
}

/**
 * Lecturas agrupadas: mientras se monta una respuesta (semana, cobertura, metas) cada pestaña se lee UNA sola vez.
 * Fuera de eso se lee siempre fresca (las escrituras nunca usan una copia vieja).
 */
var MEMO = null;
function conMemo_(fn) {
  if (MEMO) return fn();
  MEMO = {};
  try { return fn(); } finally { MEMO = null; }
}
/** Filas de una pestaña de la app como objetos { CABECERA: texto, _fila }. */
function listar_(nombre) {
  if (MEMO && MEMO[nombre]) return MEMO[nombre];
  var filas = listarHoja_(nombre);
  if (MEMO) MEMO[nombre] = filas;
  return filas;
}
function listarHoja_(nombre) {
  var sh = hojaMia_(nombre), todo = sh.getDataRange().getDisplayValues();   // v0.27 · una sola llamada (antes: 4)
  var cab = (todo[0] || []).map(function (h) { return String(h).trim(); }); while (cab.length && !cab[cab.length - 1]) cab.pop();
  if (sh._rte) CAB_[sh._rte] = cab;
  if (todo.length < 2) return [];
  return todo.slice(1).map(function (r, i) {
    var o = { _fila: i + 2 };
    cab.forEach(function (h, j) { o[h] = r[j]; });
    return o;
  }).filter(function (o) { return cab.some(function (h) { return String(o[h]).trim(); }); });
}

/**
 * Valor seguro para escribir en el Sheet (configuración es_ES):
 *  · «46:10» o «5:41» (tiempos y ritmos) se guardan como TEXTO: si no, el Sheet los convierte en horas (46:10:00).
 *  · Un texto que empieza por «=» o por «+» seguido de letras se guarda como texto (si no, fórmula o #ERROR!).
 *  · Números, fechas dd/mm/aaaa y negativos (-1) no se tocan.
 */
function celdaSegura_(v) {
  if (typeof v !== 'string' || !v) return v;
  if (/^\d{1,3}:\d{2}(:\d{2})?$/.test(v)) return "'" + v;
  if (/^=/.test(v)) return "'" + v;
  if (/^\+/.test(v) && !/^\+\d+([.,]\d+)?$/.test(v)) return "'" + v;
  return v;
}
function filaDe_(cab, o) { return cab.map(function (h) { return o[h] == null ? '' : celdaSegura_(h === 'ORDEN' ? ordenCelda_(o[h]) : o[h]); }); }
// v0.31.2 · ORDEN siempre como NÚMERO. El libro está en es_ES: getDisplayValues lo enseña con coma («50,5») y un texto
//   «49.125» escrito con setValue se lee como 49125 (punto = miles) → el bloque saltaba al final de la sesión.
function ordenNum_(v) { var n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isNaN(n) ? 0 : n; }
function ordenCelda_(v) { return /^\s*-?\d+([.,]\d+)?\s*$/.test(String(v == null ? '' : v)) ? ordenNum_(v) : v; }
// v0.31.2 · «lo último manda»: si una fila del PLAN está duplicada (mismo ID), manda la modificada más tarde (ACTUALIZADO; a igualdad, la de más abajo).
function selloActualizado_(r) { var m = String(r.ACTUALIZADO || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/); return m ? m[3] + ('0' + m[2]).slice(-2) + ('0' + m[1]).slice(-2) + ('0' + (m[4] || 0)).slice(-2) + (m[5] || '00') : ''; }
function masReciente_(a, b) { var sa = selloActualizado_(a), sb = selloActualizado_(b); return sa !== sb ? (sa < sb ? 1 : -1) : b._fila - a._fila; }
/** Todas las filas de APP · PLAN con ese ID (sin las SUSTITUIDO, salvo que solo haya esas), la vigente primero. */
function filasPlanId_(id, plan) {
  id = String(id || ''); if (!id) return [];
  var l = (plan || listar_(HOJAS.PLAN)).filter(function (r) { return r.ID === id; });
  var vivas = l.filter(function (r) { return r.ESTADO !== 'SUSTITUIDO'; });
  return (vivas.length ? vivas : l).sort(masReciente_);
}
function filaPlanId_(id, plan) { return filasPlanId_(id, plan)[0] || null; }

function anadirFila_(nombre, o) {
  return bloqueo_(function () {
    var sh = hojaMia_(nombre), cab = cabeceras_(sh);
    var fila = Math.max(1, sh.getLastRow()) + 1;
    sh.getRange(fila, 1, 1, cab.length).setValues([filaDe_(cab, o)]);
    return fila;
  });
}

/** Borra una fila solo si sigue teniendo lo que la app cree que tiene (evita borrar la fila equivocada). */
function borrarFila_(nombre, fila, coincide) {
  fila = Number(fila);
  if (!(fila >= 2)) throw new Error('fila_no_valida');
  bloqueo_(function () {
    var sh = hojaMia_(nombre), cab = cabeceras_(sh);
    var r = sh.getRange(fila, 1, 1, cab.length).getDisplayValues()[0];
    var ok = Object.keys(coincide).length > 0 && Object.keys(coincide).every(function (h) {
      var j = cab.indexOf(h); return j >= 0 && String(r[j]).trim() === String(coincide[h]).trim();
    });
    if (!ok) throw new Error('la_fila_ha_cambiado');
    sh.deleteRow(fila);
  });
}

function permitidas_(o, campos) {
  var out = {};
  campos.forEach(function (c) { if (o[c] != null) out[c] = String(o[c]).slice(0, 2000); });
  return out;
}

// v0.33.2 · auditoría de RM. Nombre de ejercicio y tipo canónicos, valor validado (número real, no texto: el libro es es_ES y «102.5» como texto
//   se lee a veces como fecha o como 1025), fecha dd/mm/aaaa válida y unidad derivada del tipo.
var MARCA_ALIAS_ = { 'PRESS BANCA': 'BENCH PRESS', 'BANCA': 'BENCH PRESS', 'PESO MUERTO': 'DEADLIFT', 'ARRANQUE': 'SNATCH', 'ARRANQUE DE POTENCIA': 'POWER SNATCH',
  'CARGADA': 'CLEAN', 'CARGADA DE POTENCIA': 'POWER CLEAN', 'SENTADILLA TRASERA': 'BACK SQUAT', 'SENTADILLA FRONTAL': 'FRONT SQUAT', 'PUSH-PRESS': 'PUSH PRESS',
  'SQUAT SNATCH': 'SNATCH', 'SQUAT CLEAN': 'CLEAN', 'PRESS DE BANCA': 'BENCH PRESS', 'DEAD LIFT': 'DEADLIFT', 'BENCH': 'BENCH PRESS' };
function marcaNombre_(s) {
  var n = norm(s).replace(/\s+/g, ' ').trim();
  return MARCA_ALIAS_[n] || n;
}
var MARCA_TIPOS_ = { '1RM': ['1RM', 'kg'], '3RM': ['3RM', 'kg'], '5RM': ['5RM', 'kg'], 'KILOS': ['Kilos', 'kg'], 'TIEMPO': ['Tiempo', 'min:seg'], 'REPS': ['Reps', 'reps'],
  'DISTANCIA': ['Distancia', 'm'], 'CALORIAS': ['Calorías', 'cal'] };
function marcaTipo_(t, unidad) {
  var k = norm(t).replace(/\s/g, '');
  if (!k) k = /^(MIN|SEG|MIN:SEG)/.test(norm(unidad)) ? 'TIEMPO' : /^REPS?$/.test(norm(unidad)) ? 'REPS' : /^KM?$|^M$/.test(norm(unidad)) ? 'DISTANCIA' : /^CAL/.test(norm(unidad)) ? 'CALORIAS' : '1RM';
  if (!MARCA_TIPOS_[k]) throw new Error('marca_tipo_no_valido');
  return MARCA_TIPOS_[k];
}
/** Valor de una marca: Number en kilos/reps/distancia/calorías (coma o punto), «mm:ss» o «h:mm:ss» (texto) en tiempos. Lanza marca_valor_no_valido. */
function marcaValor_(v, tipo) {
  var s = String(v == null ? '' : v).trim();
  if (tipo === 'Tiempo') {
    var m = s.match(/^(\d{1,3}):(\d{1,2})(?::(\d{1,2}))?$/);
    if (!m || Number(m[2]) > 59 || (m[3] != null && Number(m[3]) > 59)) throw new Error('marca_valor_no_valido');
    return m[1] + ':' + ('0' + m[2]).slice(-2) + (m[3] != null ? ':' + ('0' + m[3]).slice(-2) : '');
  }
  s = s.replace(/\s*(kg|reps?|m|cal)$/i, '').replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(s)) throw new Error('marca_valor_no_valido');
  var n = Math.round(parseFloat(s) * 100) / 100, tope = { 'Reps': 5000, 'Distancia': 1000000, 'Calorías': 10000 }[tipo] || 700;
  if (!(n > 0) || n > tope) throw new Error('marca_valor_no_valido');
  return n;
}
function limpiarMarca_(m) {
  var o = permitidas_(m, ['FECHA', 'MOVIMIENTO', 'TIPO', 'VALOR', 'UNIDAD', 'EVENTO', 'NOTAS']);
  if (!o.MOVIMIENTO || o.VALOR == null || String(o.VALOR).trim() === '') throw new Error('marca_incompleta');
  o.MOVIMIENTO = marcaNombre_(o.MOVIMIENTO);
  if (!o.MOVIMIENTO) throw new Error('marca_incompleta');
  var t = marcaTipo_(o.TIPO, o.UNIDAD); o.TIPO = t[0]; o.UNIDAD = t[1];
  o.VALOR = marcaValor_(o.VALOR, t[0] === '1RM' || t[0] === '3RM' || t[0] === '5RM' ? 'Kilos' : t[0]);
  if (o.FECHA) { var iso = celdaIso_(o.FECHA); if (!iso) throw new Error('fecha_no_valida'); o.FECHA = isoAFecha(iso); } else o.FECHA = hoyTxt_();
  o.FUENTE = 'App Road To Elite';
  return o;
}
/** ¿Ya existe esa marca (mismo movimiento, tipo, valor y día)? Evita duplicados por doble toque, reintentos o cola sin conexión. */
function marcaRepetida_(o, filas) {
  var k = function (mov, tipo, val, f) { return marcaNombre_(mov) + '|' + norm(tipo).replace(/\s/g, '') + '|' + String(val).replace(',', '.').replace(/^(\d+)\.0+$/, '$1') + '|' + celdaIso_(f); };
  // v0.36 · solo es repetida si coincide con la ÚLTIMA fila de ese movimiento, tipo y día: volver a poner un valor anterior del mismo día
  //   (100 → 101 → otra vez 100) sí se guarda, porque a igualdad de fecha manda la última fila (RM vigente = el más reciente)
  var kn = k(o.MOVIMIENTO, o.TIPO, o.VALOR, o.FECHA), kd = kn.replace(/\|[^|]*\|[^|]*$/, '') + '|' + celdaIso_(o.FECHA);
  var mismas = filas.filter(function (r) { return r.MOVIMIENTO && r.VALOR && k(r.MOVIMIENTO, r.TIPO, 0, r.FECHA).replace(/\|0\|/, '|') === kd; });
  if (!mismas.length) return false;
  var ult = mismas.reduce(function (a, b) { return (Number(b._fila) || 0) > (Number(a._fila) || 0) ? b : a; });
  return k(ult.MOVIMIENTO, ult.TIPO, ult.VALOR, ult.FECHA) === kn;
}

function hoyIso_() { return Utilities.formatDate(new Date(), CONFIG.ZONA, 'yyyy-MM-dd'); }
function hoyTxt_() { return Utilities.formatDate(new Date(), CONFIG.ZONA, 'dd/MM/yyyy'); }
function ahora_() { return Utilities.formatDate(new Date(), CONFIG.ZONA, 'dd/MM/yyyy HH:mm'); }
function isoOk_(x) { return /^\d{4}-\d{2}-\d{2}$/.test(String(x || '')) ? String(x) : ''; }
function celdaIso_(c) {
  if (c instanceof Date) return Utilities.formatDate(c, CONFIG.ZONA, 'yyyy-MM-dd');
  var s = String(c || '').trim();
  // v0.45 · fecha guardada como número de serie del Sheet («46356» = 30/11/2026, celdas sin formato de fecha en MOTOR · CICLOS S)
  if (/^\d{5}$/.test(s) && +s > 40000 && +s < 60000) return new Date(Date.UTC(1899, 11, 30) + (+s) * 864e5).toISOString().slice(0, 10);
  return isoOk_(s) || fechaIso(s);
}
function lunesDe_(iso) {
  iso = isoOk_(iso) || hoyIso_();
  var dow = new Date(iso + 'T12:00:00Z').getUTCDay();
  return sumarDias(iso, -((dow + 6) % 7));
}

// ===================== CONFIG =====================
function leerConfig_() {
  var out = {};
  listar_(HOJAS.CONFIG).forEach(function (r) { if (r.CLAVE) out[r.CLAVE] = r.VALOR; });
  return out;
}

