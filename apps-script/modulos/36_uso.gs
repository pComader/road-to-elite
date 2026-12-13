
// ===================== v0.48 · TELEMETRÍA DE USO Y «PETICIONES A CLAUDE» =====================
/*
 * Objetivo: saber qué usa Pablo de la app (para quitar lo inútil) y qué le pide a Claude a mano (para automatizarlo).
 * Todo vive en el libro «Road to Elite · Motor» (el mismo de 19_uso_salud.gs), en dos pestañas OCULTAS:
 *  · «APP · USO (log)»: una fila por evento recibido de la app · FECHA · EVENTO · DETALLE · VERSIÓN. Se recorta a 120 días / 30.000 filas.
 *  · «APP · USO»: tres bloques lado a lado:
 *      A:G  PETICIONES A CLAUDE   (FECHA · PETICIÓN · TIPO · VECES · ¿AUTOMATIZABLE? · PROPUESTA EN APP · ESTADO)
 *      I:P  USO POR FUNCIÓN       (regenerado a diario por usoDiario: usos 7 d / 30 d, minutos en la vista, última vez, veredicto)
 *      R:U  RESUMEN SEMANA        (domingo, dentro de domingoNoche: top 5 sin uso y top 5 peticiones repetidas con su propuesta)
 *  · La app (rte.uso) manda lotes por la action «uso_log»; el servidor los deduplica por «op» y NO bloquea: si no consigue el cerrojo en 3 s responde ok:false y la app reenvía.
 *  · El director añade peticiones con peticionAnadir_({...}) (o la action «peticion_anadir»); si TIPO + resumen se repite, suma VECES en vez de duplicar.
 *  · Sin texto libre del usuario: el detalle solo admite [a-z0-9_.:=,+-] (60 caracteres).
 *  · Las funciones puras (usoFilasLog_, usoResumenCalc_, peticionBuscar_, usoSemanaCalc_) no tocan hojas: las prueba tools/smoke.js.
 */
var USO_LOG_ = 'APP · USO (log)', USO_RES_ = 'APP · USO';
var USO_LOG_CAB_ = ['FECHA', 'EVENTO', 'DETALLE', 'VERSIÓN'];
var PET_CAB_ = ['FECHA', 'PETICIÓN', 'TIPO', 'VECES', '¿AUTOMATIZABLE?', 'PROPUESTA EN APP', 'ESTADO'];
var USO_CAB_ = ['FUNCIÓN', 'NOMBRE', 'GRUPO', 'USOS 7 D', 'USOS 30 D', 'MIN EN VISTA 30 D', 'ÚLTIMA VEZ', 'VEREDICTO'];
var SEM_CAB_ = ['ETIQUETA', 'FECHA', 'TOP 5 SIN USO (candidatas a quitar o esconder)', 'TOP 5 PETICIONES REPETIDAS · PROPUESTA DE AUTOMATIZACIÓN'];
var PET_COL0_ = 1, USO_COL0_ = 9, SEM_COL0_ = 18;   // A, I, R
var PET_TIPOS_ = ['mover bloque', 'añadir bloque', 'cambiar dosis', 'bug', 'vista', 'regla', 'sustituir bloque'];
var USO_MAX_FILAS_ = 30000, USO_DIAS_LOG_ = 120, USO_LOTE_MAX_ = 200;
var USO_EV_RE_ = /^[a-z0-9_]{2,12}:[a-z0-9_.-]{1,40}$/;

/** Funciones de la app que se vigilan (clave de evento → nombre y grupo). Lo que no esté aquí pero llegue en el log también se lista. */
var USO_CATALOGO_ = [
  ['vista:semana', 'Semana (vista principal)', 'vista'], ['vista:ajustes', 'Menú / ajustes', 'vista'], ['vista:nutri', 'Alimentación', 'vista'],
  ['vista:pendientes', 'Banco de pendientes', 'vista'], ['vista:hoja', 'Hoja de la semana · bloques', 'vista'], ['vista:extras', 'Cargar extras', 'vista'],
  ['vista:rendimiento', 'Rendimiento', 'vista'], ['vista:resumen', 'Resumen de la semana', 'vista'], ['vista:calendario', 'Calendario', 'vista'],
  ['vista:ciclo', 'Ciclo / cobertura', 'vista'], ['vista:competis', 'Competis', 'vista'], ['vista:aprendizaje', 'Aprendizaje', 'vista'],
  ['vista:operacion', 'Modo operación', 'vista'], ['vista:reest', 'Reestructurar', 'vista'], ['vista:propuesta', 'Propuesta de cambios', 'vista'],
  ['barra:semana', 'Barra · Semana', 'barra'], ['barra:nutri', 'Barra · Alimentación', 'barra'], ['barra:herr', 'Barra · Herramientas', 'barra'], ['barra:menu', 'Barra · Menú', 'barra'],
  ['herr:calc', 'Calculadora lb/kg', 'herramienta'], ['herr:timer', 'Timer', 'herramienta'], ['herr:rm', '% de RM', 'herramienta'],
  ['menu:pendientes', 'Menú › Pendientes', 'menú'], ['menu:reorg', 'Menú › Reorganizar semana', 'menú'], ['menu:hoja', 'Menú › Hoja de la semana', 'menú'],
  ['vista:reorg', 'Reorganizar semana', 'vista'], ['ui:reorg_tab', 'Reorganizar · cambiar de paso', 'ui'], ['ui:nota', 'Abrir la nota de un bloque', 'ui'],
  ['accion:nota_sesion', 'Nota de la sesión', 'acción'], ['accion:nota_plan', 'Nota del bloque (intención)', 'acción'], ['accion:nota_valorar', 'Intención vs realidad (valorar)', 'acción'],
  ['menu:cobertura', 'Menú › Cobertura', 'menú'], ['menu:calendario', 'Menú › Calendario', 'menú'],
  ['menu:competis', 'Menú › Competis', 'menú'], ['menu:aprendizaje', 'Menú › Aprendizaje', 'menú'], ['menu:operacion', 'Menú › Modo operación', 'menú'],
  ['menu:rendimiento', 'Menú › Rendimiento', 'menú'], ['menu:resumen', 'Menú › Resumen', 'menú'], ['menu:marcas', 'Menú › Marcas', 'menú'],
  ['menu:videos', 'Menú › Vídeos', 'menú'], ['menu:wods', 'Menú › WODs', 'menú'], ['menu:webs', 'Menú › Webs', 'menú'], ['menu:desc', 'Menú › Descuentos', 'menú'],
  ['menu:salud', 'Menú › Salud', 'menú'], ['menu:gabi', 'Menú › Gabi', 'menú'], ['menu:avisos', 'Menú › Avisos', 'menú'], ['menu:push', 'Menú › Notificaciones', 'menú'],
  ['accion:registrar', 'Registrar un bloque', 'acción'], ['accion:registrar_dia', 'Registrar el día', 'acción'], ['accion:cambio', 'Cambio de bloque', 'acción'],
  ['accion:cambiar_estimulo', 'Cambio de estímulo (swap)', 'acción'], ['accion:estimulos_cambio', 'Cambio de estímulo · propuesta', 'acción'],
  ['accion:intercambiar', 'Intercambiar bloques', 'acción'], ['accion:intercambiar_sesion', 'Intercambiar sesión', 'acción'], ['accion:no_hacer', 'No hacer un bloque', 'acción'],
  ['accion:pend_marcar', 'Banco · marcar para la semana que viene', 'acción'], ['accion:pend_estado', 'Banco · descartar / recuperar', 'acción'],
  ['accion:pend_programar', 'Banco · programar', 'acción'], ['accion:pendiente', 'Pendientes · cambiar estado', 'acción'],
  ['accion:generar_extras', 'Cargar extras (generar)', 'acción'], ['accion:cargar_fabrik', 'Cargar Fabrik', 'acción'], ['accion:feedback_extra', 'Feedback del día', 'acción'],
  ['accion:bloque', 'Añadir / editar bloque', 'acción'], ['accion:bloque_quitar', 'Quitar bloque', 'acción'], ['accion:semana_manual', 'Semana a mano', 'acción'],
  ['accion:molestia', 'Registrar molestia', 'acción'], ['accion:sueno', 'Registrar sueño', 'acción'], ['accion:pct_bloque', '% por bloque', 'acción'],
  ['accion:marca', 'Guardar marca', 'acción'], ['accion:wod', 'Guardar WOD', 'acción'], ['accion:metcon_generar', 'Generar metcon', 'acción'],
  ['accion:reest_proponer', 'Reestructurar · proponer', 'acción'], ['accion:evento', 'Evento / competi', 'acción'], ['accion:pedir_claude', 'Pedir a Claude', 'acción'],
  ['accion:semana_nav', 'Navegar de semana', 'acción'], ['accion:nutri_marcar', 'Nutrición · marcar', 'acción'], ['accion:dia_aprobar', 'Aprobar día', 'acción'],
  ['ui:dia', 'Cambiar de día', 'ui'], ['ui:video', 'Ver vídeo', 'ui'], ['ui:timer', 'Timer del bloque', 'ui'], ['ui:compartir', 'Compartir', 'ui'],
  ['ui:banco_abrir', 'Abrir banco de pendientes', 'ui'], ['ui:feedback', 'Feedback / RPE del bloque', 'ui'], ['ui:hecho', 'Marcar hecho (botón)', 'ui'], ['ui:todo_hecho', 'Marcar todo hecho', 'ui']
];
// Solo se vigilan como «función» estos prefijos; «tiempo:» y «app:» son contexto (minutos en vista, aperturas).
var USO_FUNC_PREF_ = ['vista', 'barra', 'herr', 'menu', 'accion', 'ui'];

if (typeof SOLO_LECTURA_ !== 'undefined') ['uso_log', 'peticion_anadir'].forEach(function (a) { if (SOLO_LECTURA_.indexOf(a) < 0) SOLO_LECTURA_.push(a); });

// ---------- funciones puras (sin hojas) ----------
function usoSan_(s, max) { return String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9_.:=,+-]/g, '').slice(0, max || 60); }

/** Valida un lote de la app → filas [FECHA 'yyyy-mm-dd HH:mm:ss', EVENTO, DETALLE, VERSIÓN]. Descarta lo que no cumpla el formato. */
function usoFilasLog_(body, ahoraMs, fmt) {
  var ev = Array.isArray(body && body.ev) ? body.ev.slice(0, USO_LOTE_MAX_) : [], ver = usoSan_(body && body.v, 16) || usoSan_(CONFIG.VERSION, 16);
  var fm = fmt || function (ms) { return Utilities.formatDate(new Date(ms), CONFIG.ZONA, 'yyyy-MM-dd HH:mm:ss'); };
  var out = [];
  ev.forEach(function (x) {
    var e = String(x && x.e || '').toLowerCase();
    if (!USO_EV_RE_.test(e)) return;
    var t = Number(x && x.t); if (!(t > 0) || Math.abs(ahoraMs - t) > 3 * 864e5) t = ahoraMs;
    out.push([fm(Math.min(t, ahoraMs)), e, usoSan_(x && x.d, 60), ver]);
  });
  return out;
}

function usoVeredicto_(u7, u30, datos30) {
  if (u7 >= 1 || u30 >= 5) return '🟢 se usa';
  if (u30 >= 1) return '🟠 poco';
  return datos30 ? '⚪ sin uso 30 d → candidata a quitar o esconder' : '⏳ sin datos suficientes (menos de 30 d de registro)';
}
/** Resumen por función. filas = [{ f: 'yyyy-mm-dd', e: 'vista:semana', d: 's=42' }]. Devuelve { filas: [...ordenadas], desde, datos30 }. */
function usoResumenCalc_(filas, hoy, catalogo) {
  var l7 = sumarDias(hoy, -7), l30 = sumarDias(hoy, -30), m = {}, desde = '', orden = [];
  var pon = function (k, nombre, grupo) { if (!m[k]) { m[k] = { clave: k, nombre: nombre || k, grupo: grupo || k.split(':')[0], u7: 0, u30: 0, min: 0, ultima: '' }; orden.push(k); } return m[k]; };
  (catalogo || []).forEach(function (c) { pon(c[0], c[1], c[2]); });
  (filas || []).forEach(function (r) {
    var f = String(r.f || '').slice(0, 10), e = String(r.e || ''); if (!f || !e) return;
    if (!desde || f < desde) desde = f;
    var pref = e.split(':')[0];
    if (pref === 'tiempo') {   // minutos en una vista → se suman a «vista:x»
      var s = String(r.d || '').match(/(?:^|,)s=(\d+)/); if (s && f > l30) pon('vista:' + e.slice(7)).min += Number(s[1]) / 60;
      return;
    }
    if (USO_FUNC_PREF_.indexOf(pref) < 0) return;
    var x = pon(e);
    if (f > l7) x.u7++;
    if (f > l30) x.u30++;
    if (f <= hoy && f > x.ultima) x.ultima = f;
  });
  var datos30 = !!desde && desde <= l30;
  var res = orden.map(function (k) { var x = m[k]; x.min = Math.round(x.min * 10) / 10; x.veredicto = usoVeredicto_(x.u7, x.u30, datos30); return x; });
  var rank = function (v) { return v.indexOf('⚪') === 0 ? 0 : v.indexOf('⏳') === 0 ? 1 : v.indexOf('🟠') === 0 ? 2 : 3; };
  res.sort(function (a, b) { return rank(a.veredicto) - rank(b.veredicto) || a.u30 - b.u30 || (a.clave < b.clave ? -1 : 1); });
  return { filas: res, desde: desde, datos30: datos30 };
}

function peticionNorm_(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
/** ¿Hay ya una fila con el mismo TIPO + resumen? filas = matriz de la sección PETICIONES (sin cabecera). Devuelve el índice o -1. */
function peticionBuscar_(filas, tipo, peticion) {
  var k = peticionNorm_(tipo) + '|' + peticionNorm_(peticion);
  for (var i = 0; i < (filas || []).length; i++) if (peticionNorm_(filas[i][2]) + '|' + peticionNorm_(filas[i][1]) === k) return i;
  return -1;
}
/** Normaliza una petición nueva. Lanza si falta resumen o el tipo no es válido. */
function peticionNormalizar_(o, hoy) {
  var pet = String(o && o.peticion || '').replace(/\s+/g, ' ').trim().slice(0, 160), tipo = String(o && o.tipo || '').toLowerCase().trim();
  if (!pet) throw new Error('peticion_vacia');
  if (PET_TIPOS_.indexOf(tipo) < 0) throw new Error('tipo_no_valido (' + PET_TIPOS_.join(' / ') + ')');
  var f = String(o && o.fecha || hoy || '').slice(0, 10), fecha = /^\d{4}-\d{2}-\d{2}$/.test(f) ? f.slice(8, 10) + '/' + f.slice(5, 7) + '/' + f.slice(0, 4) : String(o && o.fecha || '').slice(0, 10);
  var auto = String(o && o.automatizable || '?').trim(); if (['Sí', 'Parcial', 'No', '?'].indexOf(auto) < 0) auto = '?';
  var veces = Math.max(1, Math.min(99, Math.floor(Number(o && o.veces) || 1)));
  return { fecha: fecha, peticion: pet, tipo: tipo, veces: veces, automatizable: auto, propuesta: String(o && o.propuesta || '').slice(0, 300), estado: String(o && o.estado || 'Pendiente').slice(0, 40) };
}
/**
 * Decide qué hacer con una petición: { accion: 'sumar', idx, veces } si ya existía, o { accion: 'nueva', fila: [...] }.
 * opts.soloSiNo = true (siembra): si existe, no se toca.
 */
function peticionPlan_(filas, o, hoy, opts) {
  var n = peticionNormalizar_(o, hoy), i = peticionBuscar_(filas, n.tipo, n.peticion);
  if (i >= 0) {
    if (opts && opts.soloSiNo) return { accion: 'igual', idx: i };
    var v = (parseInt(filas[i][3], 10) || 1) + n.veces;
    return { accion: 'sumar', idx: i, veces: v, propuesta: n.propuesta && !String(filas[i][5] || '').trim() ? n.propuesta : '' };
  }
  return { accion: 'nueva', fila: [n.fecha, n.peticion, n.tipo, n.veces, n.automatizable, n.propuesta, n.estado] };
}

/** Texto del resumen semanal. sinUso = filas de usoResumenCalc_; pets = matriz PETICIONES. */
function usoSemanaCalc_(res, pets) {
  var sin = res.filas.filter(function (x) { return x.veredicto.indexOf('⚪') === 0; });
  if (sin.length < 5) sin = sin.concat(res.filas.filter(function (x) { return x.veredicto.indexOf('🟠') === 0; }).slice(0, 5 - sin.length));
  var t1 = res.datos30 || sin.length ? sin.slice(0, 5).map(function (x, i) { return (i + 1) + '. ' + x.nombre + ' (' + x.u30 + ' usos/30 d)'; }).join(' · ') : '';
  if (!res.datos30) t1 = (t1 ? t1 + ' · ' : '') + '(registro desde ' + (res.desde || 'hoy') + ': aún sin 30 días, vale solo de orientación)';
  var reps = (pets || []).map(function (r) { return { p: r[1], tipo: r[2], v: parseInt(r[3], 10) || 1, a: r[4], prop: r[5], est: r[6] }; })
    .filter(function (x) { return x.v >= 2 && !/^hecho/i.test(String(x.est || '')); }).sort(function (a, b) { return b.v - a.v; }).slice(0, 5);
  var t2 = reps.length ? reps.map(function (x, i) { return (i + 1) + '. ' + x.p + ' [' + x.tipo + ' ×' + x.v + ' · ' + (x.a || '?') + '] → ' + (x.prop || 'sin propuesta todavía'); }).join(' · ') : 'Ninguna petición repetida pendiente';
  return { sinUso: t1 || 'Nada sin uso', repetidas: t2 };
}

// ---------- hojas ----------
function usoHoja_(nombre, cab, color) {
  var ss = motorUsoLibro_(), sh = ss.getSheetByName(nombre);
  if (!sh) sh = ss.insertSheet(nombre);
  if (!sh.getRange(1, 1).getDisplayValue()) {
    if (sh.getMaxColumns() < cab.length) sh.insertColumnsAfter(sh.getMaxColumns(), cab.length - sh.getMaxColumns());
    sh.getRange(1, 1, 1, cab.length).setValues([cab]).setBackground('#121212').setFontColor('#ffffff').setFontWeight('bold');
    sh.setFrozenRows(1); if (color) sh.setTabColor(color);
  }
  return sh;
}
function usoOcultar_(sh) { try { if (!sh.isSheetHidden()) sh.hideSheet(); } catch (e) { Logger.log('USO · no se pudo ocultar ' + sh.getName() + ': ' + e); } }
function usoCabeceraBloque_(sh, col0, cab, color) {
  sh.getRange(1, col0, 1, cab.length).setValues([cab]).setBackground(color || '#121212').setFontColor('#ffffff').setFontWeight('bold').setWrap(true);
}
function usoHojaRes_() {
  var sh = usoHoja_(USO_RES_, PET_CAB_, '#8b5cf6');
  usoCabeceraBloque_(sh, PET_COL0_, PET_CAB_);
  usoCabeceraBloque_(sh, USO_COL0_, USO_CAB_, '#0369a1');
  usoCabeceraBloque_(sh, SEM_COL0_, SEM_CAB_, '#15803d');
  [[1, 85], [2, 340], [3, 110], [4, 55], [5, 110], [6, 380], [7, 110], [9, 150], [10, 240], [11, 80], [12, 70], [13, 70], [14, 110], [15, 260], [18, 120], [19, 100], [20, 420], [21, 520]].forEach(function (a) { try { sh.setColumnWidth(a[0], a[1]); } catch (e) {} });
  return sh;
}
/** Para «configurar» (y por si falta): crea las dos hojas con cabeceras claras, las oculta, siembra las peticiones recientes y genera el primer resumen. */
function prepararUsoApp_() {
  var lg = usoHoja_(USO_LOG_, USO_LOG_CAB_, '#64748b'); lg.getRange('A:A').setNumberFormat('@');
  var rs = usoHojaRes_(); rs.getRange(1, PET_COL0_, 1, 1).setNumberFormat('@'); rs.getRange(2, PET_COL0_, 500, 1).setNumberFormat('@');
  var sem = peticionesSembrar_();
  try { usoResumenEscribir_(); } catch (e) { Logger.log('USO · resumen inicial: ' + e); }
  usoOcultar_(lg); usoOcultar_(rs);
  return '«' + USO_LOG_ + '» y «' + USO_RES_ + '» listas y ocultas (' + sem + ' peticiones sembradas)';
}

function peticionesLeer_(sh) {
  var n = sh.getLastRow(); if (n < 2) return [];
  var v = sh.getRange(2, PET_COL0_, n - 1, PET_CAB_.length).getDisplayValues(), out = [];
  v.forEach(function (r, i) { if (String(r[1]).trim()) out.push(r); });   // solo filas con petición (la posición real se busca al escribir)
  return out;
}
/** Añade una petición, o suma VECES si TIPO + resumen ya estaba. o = { peticion, tipo, fecha?, veces?, automatizable?, propuesta?, estado? }. Devuelve { ok, accion, veces }. */
function peticionAnadir_(o, opts) {
  var sh = usoHojaRes_(), res;
  var lock = LockService.getScriptLock(); lock.waitLock(15000);
  try {
    var n = sh.getLastRow(), cuerpo = n >= 2 ? sh.getRange(2, PET_COL0_, n - 1, PET_CAB_.length).getDisplayValues() : [];
    var hoy = hoyIso_(), p = peticionPlan_(cuerpo, o, hoy, opts);
    if (p.accion === 'sumar') {
      var fila = 2 + p.idx; sh.getRange(fila, PET_COL0_ + 3).setValue(p.veces);
      if (p.propuesta) sh.getRange(fila, PET_COL0_ + 5).setValue(celdaSegura_(p.propuesta));
      res = { ok: true, accion: 'sumar', veces: p.veces };
    } else if (p.accion === 'igual') res = { ok: true, accion: 'igual', veces: parseInt(cuerpo[p.idx][3], 10) || 1 };
    else {
      var libre = 2; for (var i = cuerpo.length - 1; i >= 0; i--) if (String(cuerpo[i][1]).trim()) { libre = 3 + i; break; }
      sh.getRange(libre, PET_COL0_, 1, PET_CAB_.length).setNumberFormat('@').setValues([p.fila.map(function (x, j) { return j === 3 ? x : celdaSegura_(x); })]);
      sh.getRange(libre, PET_COL0_ + 3).setNumberFormat('0').setValue(p.fila[3]);
      res = { ok: true, accion: 'nueva', veces: p.fila[3] };
    }
  } finally { lock.releaseLock(); }
  usoOcultar_(sh);
  return res;
}
/** Peticiones recientes de Pablo (DNPM261207). Idempotente: si ya están, no suma VECES. Devuelve cuántas se han creado. */
function peticionesSembrar_() {
  var sem = [
    { fecha: '2026-12-01', peticion: 'Mover cuerda y RMU al jueves PM', tipo: 'mover bloque', automatizable: 'Sí', propuesta: 'Arrastrar el bloque a otro día/turno en «Hoja de la semana» con un toque (sin pasar por Claude)', estado: 'Propuesta' },
    { fecha: '2026-12-05', peticion: 'Pasar clase del sábado al domingo y metcon de pareja', tipo: 'mover bloque', automatizable: 'Sí', propuesta: 'Intercambiar sesión entre días y marcar «metcon de pareja» como plantilla', estado: 'Propuesta' },
    { fecha: '2026-12-05', peticion: 'Bloque pendiente a la semana siguiente / banco', tipo: 'mover bloque', automatizable: 'Sí', propuesta: 'Banco de pendientes (Menú › Pendientes) con «semana que viene»', estado: 'Hecho (v0.44)' },
    { fecha: '2026-12-07', peticion: 'Martes vacío: añadir HSPU, pino y bici; domingo RMU + cuerda', tipo: 'añadir bloque', automatizable: 'Sí', propuesta: 'Dosis insuficiente: que «Cargar extras» rellene los huecos hasta la dosis mínima de cada carencia', estado: 'En curso (dosis y generador)' },
    { fecha: '2026-12-07', peticion: 'Escalas 1–10 sin explicar', tipo: 'vista', automatizable: 'Sí', propuesta: 'Mostrar los dos extremos de cada escala (1 = …, 10 = …) junto al control', estado: 'Hecho (v0.47)' },
    { fecha: '2026-12-07', peticion: 'Carrera no refleja programado vs hecho', tipo: 'vista', automatizable: 'Sí', propuesta: 'Pestaña «carrera · semanas»: programado frente a hecho, con hecho por defecto', estado: 'Hecho (v0.47)' },
    { fecha: '2026-12-07', peticion: 'App lenta', tipo: 'bug', automatizable: 'Parcial', propuesta: 'Caché local + guardado diferido (v0.46); vigilar «SALUD · LENTOS» y los minutos en vista de este registro', estado: 'Hecho (v0.46) · vigilar' },
    { fecha: '2026-11-29', peticion: 'Jueves: series en vez del WOD de Gabi', tipo: 'sustituir bloque', automatizable: 'Parcial', propuesta: 'Botón «sustituir metcon» con plantillas de series (se ve en Cambio de estímulo)', estado: 'Propuesta' }
  ], nuevas = 0;
  sem.forEach(function (s) { if (peticionAnadir_(s, { soloSiNo: true }).accion === 'nueva') nuevas++; });
  return nuevas;
}

/** action «uso_log»: lote de la app. Nunca bloquea: sin cerrojo en 3 s → ok:false y la app lo reenvía luego. Deduplica por «op». */
function usoLogRegistrar_(body) {
  var op = usoSan_(body && body.op, 40), cache = CacheService.getScriptCache();
  if (op && cache.get('ulog_' + op)) return { ok: true, n: 0, repetido: true };
  var filas = usoFilasLog_(body, Date.now());
  if (!filas.length) return { ok: true, n: 0 };
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(3000)) return { ok: false, error: 'ocupado' };
  try {
    var sh = usoHoja_(USO_LOG_, USO_LOG_CAB_, '#64748b'), ini = Math.max(2, sh.getLastRow() + 1);
    sh.getRange(ini, 1, filas.length, 4).setNumberFormat('@').setValues(filas);
    usoOcultar_(sh);
  } finally { lock.releaseLock(); }
  if (op) cache.put('ulog_' + op, '1', 21600);
  return { ok: true, n: filas.length };
}

function usoLeerLog_() {
  var sh = usoHoja_(USO_LOG_, USO_LOG_CAB_, '#64748b'), n = sh.getLastRow(); if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, 3).getValues().map(function (r) { return { f: String(r[0]).slice(0, 10), e: String(r[1]), d: String(r[2]) }; });
}
/** Regenera el bloque «USO POR FUNCIÓN». Devuelve el cálculo. */
function usoResumenEscribir_() {
  var sh = usoHojaRes_(), res = usoResumenCalc_(usoLeerLog_(), hoyIso_(), USO_CATALOGO_);
  var filas = res.filas.map(function (x) { return [x.clave, x.nombre, x.grupo, x.u7, x.u30, x.min, x.ultima ? isoAFecha(x.ultima) : '—', x.veredicto]; });
  var mx = Math.max(sh.getMaxRows(), 2);
  sh.getRange(2, USO_COL0_, mx - 1, USO_CAB_.length).clearContent();
  if (filas.length) {
    if (sh.getMaxRows() < filas.length + 1) sh.insertRowsAfter(sh.getMaxRows(), filas.length + 1 - sh.getMaxRows());
    sh.getRange(2, USO_COL0_, filas.length, USO_CAB_.length).setNumberFormat('@');          // texto (evita que «dd/mm/aaaa» se convierta en fecha)…
    sh.getRange(2, USO_COL0_ + 3, filas.length, 3).setNumberFormat('0.#');                  // …salvo las tres columnas numéricas
    sh.getRange(2, USO_COL0_, filas.length, USO_CAB_.length).setValues(filas);
  }
  usoOcultar_(sh);
  return res;
}
/** Recorta el log (120 días, 30.000 filas). Las filas van en orden de llegada: se borran las primeras. */
function usoLogRecortar_() {
  var sh = usoHoja_(USO_LOG_, USO_LOG_CAB_, '#64748b'), n = sh.getLastRow(); if (n < 2) return 0;
  var corte = sumarDias(hoyIso_(), -USO_DIAS_LOG_), fechas = sh.getRange(2, 1, n - 1, 1).getValues(), k = 0;
  while (k < fechas.length && String(fechas[k][0]).slice(0, 10) < corte) k++;
  var exceso = Math.max(0, (n - 1 - k) - USO_MAX_FILAS_); k += exceso;
  if (k > 0) sh.deleteRows(2, k);
  return k;
}
/** Disparador diario (04:45): recorta el log y regenera el resumen por función. */
function usoDiario() {
  try { usoLogRecortar_(); } catch (e) { Logger.log('USO · recorte: ' + e); }
  var r = usoResumenEscribir_();
  Logger.log('OK · usoDiario: ' + r.filas.length + ' funciones · datos desde ' + (r.desde || 'nunca'));
  return r;
}
/** Domingo (dentro de domingoNoche): top 5 sin uso y top 5 peticiones repetidas → fila «RESUMEN SEMANA». */
function usoSemanal() {
  var res = usoResumenEscribir_(), sh = usoHojaRes_(), t = usoSemanaCalc_(res, peticionesLeer_(sh));
  sh.getRange(2, SEM_COL0_, 1, SEM_CAB_.length).setNumberFormat('@').setWrap(true)
    .setValues([['RESUMEN SEMANA', isoAFecha(hoyIso_()), celdaSegura_(t.sinUso), celdaSegura_(t.repetidas)]]);
  usoOcultar_(sh);
  Logger.log('OK · usoSemanal · sin uso: ' + t.sinUso.slice(0, 120));
  return t;
}
