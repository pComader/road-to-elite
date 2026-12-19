// ===================== v0.60 · Alimentación e hidratación según el volumen del día + recetario semanal (Pablo 19/12/2026) =====================
/**
 * 1) La carga del día para comer y beber (cargaDia_, que usan nutriCalcular_ y combustibleDia_) se alinea con el perfil de
 *    esfuerzo de Fabrik (flujoSemana_, v0.57) y deja de contar el warm-up (v0.59.1):
 *    - día DURO de Fabrik → mínimo «duro» (6–8 g/kg de hidratos) aunque haya pocos minutos;
 *    - día SUAVE o de TRANSICIÓN sin Z6–Z8, calidad ni test → como mucho «normal» (5–6 g/kg);
 *    - la doble sesión manda siempre (7–8 g/kg). Los días «solo Fabrik» o sin Fabrik no se tocan.
 *    El agua ya sale del volumen real (35 ml/kg + lo que se bebe y se repone por sesión): con esto se mueve con el mismo perfil.
 * 2) Recetario semanal: cada semana Claude sube a Drive › APP/Nutrición/Recetas 2–3 recetas completas y contrastadas del
 *    manual. Cada .md lleva arriba «Semana: dd/mm/aaaa» (lunes), «Comidas: …» y una línea de macros por ración.
 *    - nutriRecetaComidas_ respeta la línea «Comidas:».
 *    - nutriEntrada_ da prioridad en el menú a las recetas de la semana en curso (y solo esas en «receta del día»).
 * Las recetas viven en Drive y en APP · PLATOS (Sheet), no en el repo.
 */

// ---------- 1 · carga del día alineada con Fabrik ----------
var cargaDiaV060_ = cargaDia_;
cargaDia_ = function (filas) {
  var todas = filas || [], f = todas.filter(function (r) { return !infEsWarmup_(r); });
  var c = cargaDiaV060_(f);
  try {
    var iso = todas.length ? celdaIso_(todas[0].FECHA) : '';
    if (!iso || typeof flujoSemana_ !== 'function' || c.tipo === 'doble' || c.tipo === 'descanso') return c;
    var d = flujoSemana_(lunesDe_(iso)).dias.filter(function (x) { return x.iso === iso; })[0];
    if (!d || d.soloFab || !d.fab) return c;
    c.flujo = d.flujo;
    if (d.flujo === 'duro' && c.tipo !== 'duro') { c.tipo = 'duro'; c.porFlujo = 'día duro de Fabrik'; }
    else if ((d.flujo === 'suave' || d.flujo === 'transicion') && c.tipo === 'duro' && !c.z68 && !c.calidad && !c.test) { c.tipo = 'normal'; c.porFlujo = 'día tranquilo de Fabrik'; }
  } catch (e) { Logger.log('cargaDia_ v0.60: ' + e); }
  return c;
};

/** El resumen semanal (Inicio y presentación de la semana) lleva también el agua del día. */
var nutriResumenV060_ = nutriResumen_;
nutriResumen_ = function (d) { var r = nutriResumenV060_(d); r.L = d && d.hidratacion ? d.hidratacion.litros : null; r.electrolitos = !!(d && d.hidratacion && d.hidratacion.electrolitos); return r; };

// ---------- 2 · recetario semanal ----------
var RECETA_COMIDAS_OK_ = ['desayuno', 'media', 'comida', 'merienda', 'cena', 'pre', 'post'];
/** «Semana: 21/12/2026» → '2026-12-21' (lunes de esa semana). */
function recetaSemana_(txt) { var m = String(txt || '').match(/Semana:\s*(\d{1,2}\/\d{1,2}\/\d{4})/i); return m ? lunesDe_(celdaIso_(m[1])) : ''; }
/** «Comidas: comida, cena» → ['comida','cena'] (vacío si no hay línea). */
function recetaComidasLinea_(txt) {
  var m = String(txt || '').match(/Comidas:\s*([^\n·|]+)/i); if (!m) return [];
  return m[1].toLowerCase().split(/\s*[,;\/]\s*/).map(function (x) { return x.replace('media mañana', 'media').replace(/pre-?entreno/, 'pre').replace(/post-?entreno/, 'post').trim(); })
    .filter(function (x, i, a) { return RECETA_COMIDAS_OK_.indexOf(x) >= 0 && a.indexOf(x) === i; });
}
var nutriRecetaComidasV060_ = nutriRecetaComidas_;
nutriRecetaComidas_ = function (t) { var c = recetaComidasLinea_(t); return c.length ? c : nutriRecetaComidasV060_(t); };

/** IDs de APP · PLATOS cuyas NOTAS dicen «Semana: dd/mm/aaaa» = la semana de iso. */
function recetasDeLaSemana_(iso) {
  var lun = lunesDe_(iso), out = {};
  try { if (!nutHojaOk_(HOJAS.PLATOS)) return out; listar_(HOJAS.PLATOS).forEach(function (r) { if (r.ID && recetaSemana_(r.NOTAS) === lun && !/^NO$/i.test(String(r.ACTIVO || ''))) out[String(r.ID)] = 1; }); } catch (e) {}
  return out;
}
var nutriEntradaV060_ = nutriEntrada_;
nutriEntrada_ = function (iso) {
  var inp = nutriEntradaV060_(iso), sem = recetasDeLaSemana_(iso), ids = Object.keys(sem);
  if (!ids.length) return inp;
  var fb = {}; Object.keys(inp.fb || {}).forEach(function (k) { fb[k] = inp.fb[k]; });
  ids.forEach(function (id) { fb[id] = (fb[id] || 0) + 4; });   // +2,4 puntos en el elegidor: entran en el menú de la semana salvo 👎 repetidos
  inp.fb = fb;
  var nuevas = (inp.recetas || []).filter(function (r) { return sem[r.id]; });
  if (nuevas.length) inp.recetas = nuevas;
  inp.recetasSemana = ids;
  return inp;
};
