// ===================== v0.53.0 · DEPURACIÓN DEL SISTEMA (Pablo 19/12/2026) =====================
/**
 * Pablo 19/12/2026: «En SS se queda Motor, HSPU, RMU y transferencia de potencia en fatiga; el resto de
 * estímulos SS se pasan unificados a S. Depura el sistema para que sea realmente eficaz.»
 *
 *  1. SS = Motor · HSPU · RMU · Transferencia de potencia en fatiga (FF-DED). Solo estos cuentan en el % SS.
 *  2. Agarre (AGR-DED) y Low back + cadera (LUM-DED) pasan a S, UNIFICADOS en un solo estímulo
 *     «Soporte · agarre + low back + cadera»: 2 exposiciones/semana fijas (1 de agarre + 1 de low back + cadera),
 *     al final de la sesión y de bajo coste. No abren ciclo S ni compiten con los ciclos: es mantenimiento fijo.
 *  3. La transferencia de potencia en fatiga se coloca antes que el soporte (35_informe_semana.gs).
 *  4. Semana suave por fatiga (readiness): si la semana anterior el chequeo diario marca ≥2 días en rojo
 *     o la media de LISTO es <50 (con ≥2 chequeos), o Pablo lo fuerza en APP · CONFIG › semana_suave,
 *     la semana se programa en modo «suave» (como transformación/realización): fuera los extras de
 *     fatiga/interferencia y los Z6–Z8 añadidos; la Z2 nunca se recorta.
 * Fabrik (Gabi) no se toca: todo esto solo cambia lo que añade la app.
 */
var SOPORTE_EST_ = 'Soporte · agarre + low back + cadera';
var FF_EST_ = 'Transferencia de potencia en fatiga';
var SOP_TIER_ = 'S';   // v0.54: 49_s_tres.gs lo pasa a 'A'

(function () {
  DOSIS_BASE_.forEach(function (b) {
    if (b.id === 'AGR-DED' || b.id === 'LUM-DED') {
      b.tier = 'S'; b.est = SOPORTE_EST_; b.min = 1; b.opt = 1; b.tope = 2; b.obj = 1;
      b.fuente = (b.fuente || '') + ' Pablo 19/12/2026: pasa de SS a S, unificado en «' + SOPORTE_EST_ + '» (1 exposición/semana de cada parte, mantenimiento fijo).';
    }
    if (b.id === 'FF-DED') b.est = FF_EST_;
  });
  try { INF_OBJ_FASE_['AGR-DED'] = 1; INF_OBJ_FASE_['LUM-DED'] = 1; } catch (e) {}
  try {
    CARENCIAS_S49_.forEach(function (c) {
      if (c.est === 'Agarre' || c.est === 'Low back + cadera' || c.est === 'Low back') { c.tier = 'S'; c.est = SOPORTE_EST_; }
      if (c.est === 'Fuerza en fatiga') c.est = FF_EST_;
    });
  } catch (e) {}
})();

// --- 2 · el soporte se etiqueta como S (informe, títulos y prioridad de recorte) ---
function sopEnvolver_(fn, E, X) {
  var X2 = Object.assign({}, X, { item: function () { var a = [].slice.call(arguments); if (a[1] === 'SS') a[1] = SOP_TIER_; return X.item.apply(null, a); } });
  var antes = ((X.R && X.R.anadidos) || []).length, r = fn(E, X2);
  ((X.R && X.R.anadidos) || []).slice(antes).forEach(function (o) {
    if (!(o._agr || o._lum)) return;
    o._inf = SOP_TIER_;
    o['TÍTULO'] = String(o['TÍTULO'] || '').replace(/^DOSIS SS · /, 'DOSIS ' + SOP_TIER_ + ' · Soporte · ');
    o['POR QUÉ (cursiva)'] = String(o['POR QUÉ (cursiva)'] || '').replace(/^Dosis SS · /, 'Dosis ' + SOP_TIER_ + ' · Soporte complementario · ');
  });
  return r;
}
var agrRellenarV053_ = agrRellenar_;
agrRellenar_ = function (E, X) { return sopEnvolver_(agrRellenarV053_, E, X); };
var lumRellenarV053_ = lumRellenar_;
lumRellenar_ = function (E, X) { return sopEnvolver_(lumRellenarV053_, E, X); };

// --- 4 · semana suave por fatiga (readiness) ---
/** Lee los chequeos diarios de los 7 días previos al lunes y la clave APP · CONFIG › semana_suave (fechas dd/mm/aaaa de lunes, separadas por coma). */
function readinessSemana_(lunes) {
  var out = { mala: false, rojos: 0, media: null, n: 0, forzada: false, motivo: '' };
  try {
    var cfg = {}; try { cfg = leerConfig_(); } catch (e) {}
    out.forzada = String(cfg.semana_suave || '').split(/[,;]/).some(function (x) { return celdaIso_(String(x).trim()) === lunes; });
    var desde = sumarDias(lunes, -7), hasta = sumarDias(lunes, -1);
    var ch = listar_(HOJAS.CHEQUEO).filter(function (r) { var d = celdaIso_(r.FECHA); return d && d >= desde && d <= hasta; });
    out.n = ch.length;
    out.rojos = ch.filter(function (r) { return norm(r['SEMÁFORO']) === 'ROJO'; }).length;
    var L = ch.map(function (r) { return parseFloat(String(r['LISTO (0-100)'] || '').replace(',', '.')); }).filter(function (v) { return v >= 0; });
    out.media = L.length ? Math.round(L.reduce(function (a, b) { return a + b; }, 0) / L.length) : null;
    out.mala = out.forzada || out.rojos >= 2 || (L.length >= 2 && out.media < 50);
    out.motivo = out.forzada ? 'semana suave pedida por Pablo' : out.rojos >= 2 ? out.rojos + ' días en rojo la semana anterior' : out.mala ? 'listo medio ' + out.media + '/100 la semana anterior' : '';
  } catch (e) { Logger.log('Readiness: ' + e); }
  return out;
}
var faseFabrikV053_ = faseFabrik_;
faseFabrik_ = function (lunes) {
  var F = faseFabrikV053_(lunes);
  try { var R = readinessSemana_(lunes); if (R.mala) F = Object.assign({}, F, { modo: 'suave', readiness: R }); } catch (e) {}
  return F;
};
var faseTextoV053_ = faseTexto_;
faseTexto_ = function (F) {
  var t = faseTextoV053_(F);
  if (F && F.readiness && F.readiness.mala) t = (t ? t + ' · ' : '') + 'SEMANA SUAVE por fatiga (' + F.readiness.motivo + '): extras de baja fatiga, Z2 intacta';
  return t;
};

function prepararDepuracionV053_() {
  try {
    var c = leerConfig_();
    if (c.semana_suave == null) ponerConfig_('semana_suave', '', 'v0.53 · Lunes (dd/mm/aaaa, separados por coma) que se programan en modo suave por fatiga. La app también lo activa sola si la semana anterior hubo ≥2 chequeos en rojo o un listo medio < 50.');
  } catch (e) { Logger.log('Depuración v0.53: ' + e); }
  return 'v0.53 · SS = Motor, HSPU, RMU y ' + FF_EST_ + ' · agarre + low back + cadera → S «' + SOPORTE_EST_ + '» · semana suave por fatiga';
}
