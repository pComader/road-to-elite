// ===================== v0.49 · NOTAS POR BLOQUE · INTENCIÓN vs REALIDAD =====================
/*
 * Pablo 08/12/2026: «puedo escribir una nota en cualquier bloque (cómo afrontarlo, cómo partir las series…); se ve dentro del bloque en azul.
 *  Cuando el bloque pasa, la app me pregunta cómo fue respecto a mi intención (1 = nada que ver · 10 = exactamente lo planeado) y un comentario opcional.»
 *
 *  · NOTA: columna nueva al final de APP · PLAN (la crea configurar / prepararNotas_, y también la action «nota_plan» si faltara). La app la guarda con guardado optimista.
 *  · INTENCIÓN_VS_REAL (1–10) y COMENTARIO_REAL: columnas nuevas al final de APP · REGISTRO. Se guardan SOLO esas dos celdas (action «nota_valorar»);
 *    si el bloque aún no tiene fila de registro se crea una sin HECHO (la regla de «hecho por defecto» ignora filas sin HECHO).
 *    guardarRegistro_ (01) reescribe la fila entera: aquí se envuelve para que volver a registrar el bloque no borre la valoración.
 *  · Análisis semanal (domingo, dentro de usoSemanal → domingoNoche): una fila por semana en la pestaña OCULTA «APP · NOTAS»
 *    (bloques con nota, valorados, media, bloques con mayor diferencia). No va nada a la telemetría de uso (APP · USO): allí solo cuenta que se usó la acción.
 *  · Las funciones puras (notaLimpia_, notaValor_, notasResumenCalc_) no tocan hojas: las prueba tools/smoke.js.
 */
ESQUEMA['APP · PLAN'].cab.push('NOTA'); ESQUEMA['APP · PLAN'].anchos.push(300);
var NOTA_COL_ = 'NOTA', NOTA_INT_ = 'INTENCIÓN_VS_REAL', NOTA_COM_ = 'COMENTARIO_REAL', NOTAS_HOJA_ = 'APP · NOTAS', NOTA_MAX_ = 600;
var NOTAS_CAB_ = ['SEMANA (lunes)', 'CALCULADO', 'BLOQUES CON NOTA', 'VALORADOS', 'MEDIA (1-10)', 'MAYOR DIFERENCIA (bloque · nota)', 'SIN VALORAR'];

// ---------- funciones puras ----------
/** Nota del bloque: una línea, sin saltos, máx. 600 caracteres. Vacía = quitar la nota. */
function notaLimpia_(t) { return String(t == null ? '' : t).replace(/\s+/g, ' ').trim().slice(0, NOTA_MAX_); }
/** Valoración 1–10 (entero). Lanza nota_valor_no_valido si no lo es. */
function notaValor_(v) {
  var n = Number(String(v == null ? '' : v).replace(',', '.'));
  if (!(n >= 1 && n <= 10) || Math.floor(n) !== n) throw new Error('nota_valor_no_valido');
  return n;
}
/**
 * Resumen de la semana. notas = [{ id, fecha, bloque }] (bloques con nota); valoraciones = { ID_PLAN: { v, com } }.
 * Devuelve { con, val, media, dif: [{ bloque, fecha, v }] (de menor a mayor valoración, máx. 3, solo los que no fueron «exactamente lo planeado»), sin }.
 */
function notasResumenCalc_(notas, valoraciones) {
  var val = [], sin = 0;
  (notas || []).forEach(function (n) {
    var x = (valoraciones || {})[n.id];
    if (x && x.v >= 1) val.push({ bloque: n.bloque, fecha: n.fecha, v: x.v }); else sin++;
  });
  var media = val.length ? Math.round(val.reduce(function (a, b) { return a + b.v; }, 0) / val.length * 10) / 10 : 0;
  var dif = val.filter(function (x) { return x.v < 10; }).sort(function (a, b) { return a.v - b.v || (a.fecha < b.fecha ? -1 : 1); }).slice(0, 3);
  return { con: (notas || []).length, val: val.length, media: media, dif: dif, sin: sin };
}
function notasTextoDif_(r) { return r.dif.length ? r.dif.map(function (x) { return x.bloque + ' (' + isoAFecha(x.fecha).slice(0, 5) + ') ' + x.v + '/10'; }).join(' · ') : (r.val ? 'Todo según lo planeado' : '—'); }

// ---------- escritura ----------
/** action «nota_plan»: { id (ID de APP · PLAN), nota }. Escribe solo la celda NOTA de la fila vigente. */
function notaBloqueGuardar_(b) {
  var id = String(b && b.id || '').trim(); if (!id) throw new Error('faltan_datos');
  var t = notaLimpia_(b.nota);
  return bloqueo_(function () {
    asegurarColumna_(HOJAS.PLAN, NOTA_COL_);
    var fila = filasPlanId_(id)[0]; if (!fila) throw new Error('no_encontrado');
    var o = {}; o[NOTA_COL_] = t;
    actualizarFila_(HOJAS.PLAN, fila._fila, o);
    return { id: id, nota: t };
  });
}
/** action «nota_valorar»: { id, fecha (iso), bloque, valor 1–10, comentario? }. Escribe solo INTENCIÓN_VS_REAL y COMENTARIO_REAL del registro (lo crea sin HECHO si no existía). */
function notaValorarGuardar_(b) {
  var id = String(b && b.id || '').trim(), iso = isoOk_(b && b.fecha); if (!id || !iso) throw new Error('faltan_datos');
  var v = notaValor_(b.valor), com = notaLimpia_(b.comentario);
  return bloqueo_(function () {
    asegurarColumna_(HOJAS.REGISTRO, NOTA_INT_); asegurarColumna_(HOJAS.REGISTRO, NOTA_COM_);
    var sh = hojaMia_(HOJAS.REGISTRO), cab = cabeceras_(sh), clave = { FECHA: isoAFecha(iso), ID_PLAN: id, BLOQUE: String(b.bloque || '').slice(0, 200) };
    var ex = registroExistente_(sh, cab, clave), o = {}; o[NOTA_INT_] = v; o[NOTA_COM_] = com;
    if (ex) actualizarFila_(HOJAS.REGISTRO, ex._fila, o);
    else anadirFila_(HOJAS.REGISTRO, Object.assign({ REGISTRADO: ahora_() }, clave, o));
    return { id: id, valor: v, comentario: com };
  });
}
// guardarRegistro_ (01) reescribe la fila con las columnas que conoce: se conserva la valoración ya guardada.
var guardarRegistroBase_ = guardarRegistro_;
guardarRegistro_ = function (r) {
  var prev = null;
  try {
    var sh = hojaMia_(HOJAS.REGISTRO), cab = cabeceras_(sh);
    if (cab.indexOf(NOTA_INT_) >= 0 && r && r.FECHA && (r.ID_PLAN || r.BLOQUE)) prev = registroExistente_(sh, cab, { FECHA: String(r.FECHA), ID_PLAN: String(r.ID_PLAN || ''), BLOQUE: String(r.BLOQUE || '') });
  } catch (e) { prev = null; }
  var out = guardarRegistroBase_(r);
  try {
    if (prev && (prev[NOTA_INT_] || prev[NOTA_COM_]) && out && out._fila) { var o = {}; o[NOTA_INT_] = prev[NOTA_INT_]; o[NOTA_COM_] = prev[NOTA_COM_]; actualizarFila_(HOJAS.REGISTRO, out._fila, o); }
  } catch (e2) { Logger.log('Notas · conservar valoración: ' + e2); }
  return out;
};

// ---------- análisis semanal (domingo) ----------
function notasHoja_() {
  var ss = miLibro_(), sh = ss.getSheetByName(NOTAS_HOJA_);
  if (!sh) sh = ss.insertSheet(NOTAS_HOJA_);
  if (!sh.getRange(1, 1).getDisplayValue()) {
    sh.getRange(1, 1, 1, NOTAS_CAB_.length).setValues([NOTAS_CAB_]).setBackground('#121212').setFontColor('#ffffff').setFontWeight('bold').setWrap(true);
    sh.setFrozenRows(1); sh.setTabColor('#1d4ed8');
    [95, 120, 90, 80, 80, 520, 80].forEach(function (w, i) { try { sh.setColumnWidth(i + 1, w); } catch (e) {} });
  }
  return sh;
}
/** Notas de la semana y sus valoraciones, con las hojas ya leídas. */
function notasSemanaDatos_(lunes) {
  var dom = sumarDias(lunes, 6), notas = [], vistos = {};
  listar_(HOJAS.PLAN).forEach(function (r) {
    var f = celdaIso_(r.FECHA), id = String(r.ID || '');
    if (!id || vistos[id] || !notaLimpia_(r[NOTA_COL_]) || f < lunes || f > dom || /^(SUSTITUIDO|CANCELADO|NO HACER|OCULTO)$/.test(norm(r.ESTADO))) return;
    vistos[id] = 1; notas.push({ id: id, fecha: f, bloque: String(r['TÍTULO'] || r.BLOQUE || 'Bloque').slice(0, 60) });
  });
  var val = {};
  listar_(HOJAS.REGISTRO).forEach(function (r) {
    var n = Number(String(r[NOTA_INT_] || '').replace(',', '.'));
    if (r.ID_PLAN && vistos[r.ID_PLAN] && n >= 1 && n <= 10) val[r.ID_PLAN] = { v: n, com: String(r[NOTA_COM_] || '') };
  });
  return { notas: notas, val: val };
}
/** Una fila por semana en «APP · NOTAS» (oculta). Idempotente: si ya existe la semana, la actualiza. */
function notasSemanal_(lunes) {
  lunes = lunesDe_(lunes || hoyIso_());
  var D = notasSemanaDatos_(lunes), R = notasResumenCalc_(D.notas, D.val);
  if (!R.con) return 'sin notas esta semana';
  var sh = notasHoja_(), fila = [lunes, ahora_(), R.con, R.val, R.media || '', notasTextoDif_(R), R.sin], n = sh.getLastRow(), pos = n + 1;
  if (n >= 2) { var col = sh.getRange(2, 1, n - 1, 1).getDisplayValues(); for (var i = 0; i < col.length; i++) if (String(col[i][0]) === lunes) { pos = i + 2; break; } }
  sh.getRange(pos, 1, 1, 1).setNumberFormat('@'); sh.getRange(pos, 1, 1, NOTAS_CAB_.length).setValues([fila.map(function (x, j) { return j === 5 ? celdaSegura_(x) : x; })]);
  try { if (!sh.isSheetHidden()) sh.hideSheet(); } catch (e) {}
  try { ponerConfig_('notas_ultima', lunes + ' · ' + R.con + ' notas · ' + R.val + ' valoradas · media ' + (R.media || '—') + ' · ' + notasTextoDif_(R), 'Análisis de notas por bloque (intención vs realidad) · detalle en la pestaña oculta APP · NOTAS'); } catch (e2) {}
  return R.con + ' notas · media ' + (R.media || '—');
}
// El cierre del domingo ya llama a usoSemanal (01): se le añade el análisis de notas sin tocar esa lista.
var usoSemanalBase_ = usoSemanal;
usoSemanal = function () {
  try { notasSemanal_(); } catch (e) { Logger.log('Notas · análisis semanal: ' + e); }
  return usoSemanalBase_.apply(this, arguments);
};

/** Para «configurar»: crea las columnas y la pestaña oculta. */
function prepararNotas_() {
  asegurarColumna_(HOJAS.PLAN, NOTA_COL_); asegurarColumna_(HOJAS.REGISTRO, NOTA_INT_); asegurarColumna_(HOJAS.REGISTRO, NOTA_COM_);
  var sh = notasHoja_(); try { if (!sh.isSheetHidden()) sh.hideSheet(); } catch (e) {}
  return 'columnas NOTA (PLAN) e INTENCIÓN_VS_REAL / COMENTARIO_REAL (REGISTRO) y pestaña oculta «' + NOTAS_HOJA_ + '»';
}
