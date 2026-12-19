// ===================== v0.56.0 · FEEDBACK EFICAZ (Pablo 19/12/2026) =====================
/**
 * Pablo 19/12/2026: «El feedback que necesitas y que preguntas, que sea eficaz; no rellenar para rellenar.»
 * Cada pregunta que queda decide algo (el resto sale de la app):
 *  · Mañana (≈10″): cansancio 1–10 · sueño · zona cargada/molestia solo si la hay → semana suave por fatiga y veto de zona.
 *    (Fuera agujetas y peso: el cansancio ya los recoge y el peso va en Alimentación.)
 *  · Cerrar el día (1 toque): esfuerzo de la sesión 1–10 → carga semanal (esfuerzo × minutos, Foster 2001) y descarga.
 *  · Extras SS/S de ayer (1 toque): Completado / A medias / No salió → el ciclo sube, repite o baja. Texto solo si no salió.
 *    En la semana de KPI el texto pide el número y se copia solo a MOTOR · CICLOS S › RESULTADO KPI.
 *  · Carrera (2 toques): piernas y «¿podías más?» → ritmo y colocación de la semana siguiente (fuera «respiración»).
 */
var feedbackAyerV056_ = feedbackAyer_;
feedbackAyer_ = function (hoy) {
  var L = feedbackAyerV056_(hoy);
  try {
    var P = {}; listar_(HOJAS.PLAN).forEach(function (r) { if (r.ID) P[r.ID] = r; });
    L.forEach(function (e) { var r = P[e.id] || {}; e.kpi = /\bKPI\b/.test(String(r.CONTENIDO || '') + ' ' + String(r['TÍTULO'] || '')); });
  } catch (e) {}
  return L;
};
/** Si el bloque es la semana de KPI de un ciclo S activo y el texto trae un número, lo copia a RESULTADO KPI (si está vacío). */
function kpiACiclo_(b, p) {
  var txt = String(b.feedback || '').trim(); if (!txt || !/\d/.test(txt)) return null;
  p = p || filaPorValor_(HOJAS.PLAN, 'ID', String(b.id || '')) || {};
  if (!/\bKPI\b/.test(String(p.CONTENIDO || '') + ' ' + String(p['TÍTULO'] || ''))) return null;
  var cods = codigosDe_(p['CÓDIGOS']), iso = celdaIso_(p.FECHA) || hoyIso_();
  var codsDe = function (r) { var x = CS_POR_[String(r['CÓDIGO'] || '').trim()]; return codigosDe_(x ? x.c : r['CÓDIGO']); };
  var fila = csFilas_().filter(function (r) { return /^ACTIV/.test(norm(r.ESTADO || '')) && codsDe(r).some(function (c) { return cods.indexOf(c) >= 0; }); })[0];
  if (!fila || String(fila['RESULTADO KPI'] || '').trim()) return null;
  var v = isoAFecha(iso).slice(0, 5) + ' · ' + txt.slice(0, 200);
  actualizarFila_(HOJAS.CICLOS_S, fila._fila, { 'RESULTADO KPI': v });
  return { id: fila.ID, kpi: v };
}
var feedbackExtraV056_ = feedbackExtra_;
feedbackExtra_ = function (b) {
  var out = feedbackExtraV056_(b);
  try { kpiACiclo_(b); } catch (e) { Logger.log('KPI → ciclo: ' + e); }
  return out;
};
