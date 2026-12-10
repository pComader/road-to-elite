// ===================== v0.49.8 · FEEDBACK SOLO DE ESTÍMULOS SS / S (Pablo 10/12/2026) =====================
/*
 * «El feedback no me lo pidas de los warm-up: analiza las carencias y solo pide feedback de los estímulos relacionados con SS o S.»
 * Cada fila del plan lleva _tier (SS / S / A / ''), calculado con los códigos del catálogo de dosis. La app solo enseña «Valora el bloque»
 * y el «¿Cómo salieron ayer…?» en bloques SS o S. Los warm-ups (MOVILIDAD) y la capa A nunca piden feedback (siguen contando como hechos).
 */
var FB_TIER_IDX_ = null;
function fbTierIdx_() {
  if (FB_TIER_IDX_) return FB_TIER_IDX_;
  var idx = {}, rank = { SS: 3, S: 2, A: 1 };
  try { dsCatalogo_().forEach(function (D) { if (D.activa === false) return; codigosDe_([D.cods, D.ded, D.acc].join('|')).forEach(function (c) { if (!idx[c] || rank[D.tier] > rank[idx[c]]) idx[c] = D.tier; }); }); } catch (e) {}
  try { CICLOS_S_.forEach(function (x) { codigosDe_(x.c).forEach(function (c) { if (!idx[c]) idx[c] = 'S'; }); }); } catch (e) {}
  return (FB_TIER_IDX_ = idx);
}
function fbTierFila_(r) {
  var org = norm(r.ORIGEN || ''), tit = norm(r['TÍTULO'] || r.BLOQUE || '');
  if (org === 'MOVILIDAD' || /WARM[- ]?UP|CALENTAMIENTO|ACTIVACI[OÓ]N/.test(tit)) return '';
  if (org === 'CARRERA' || org === 'Z6–Z8' || /EMOM DE REFERENCIA|DOSIS SS|PROGRESI[OÓ]N/.test(tit)) return /DOSIS S\b|CICLO S/.test(tit) ? 'S' : 'SS';
  if (/CICLO S|FUERZA BASE/.test(tit)) return 'S';
  var idx = fbTierIdx_(), best = '', rank = { SS: 3, S: 2, A: 1, '': 0 };
  codigosDe_(r['CÓDIGOS']).forEach(function (c) { var t = idx[c] || ''; if (rank[t] > rank[best]) best = t; });
  return best;
}
function fbPide_(r) { return /^(SS|S)$/.test(fbTierFila_(r)); }
var semanaCompletaSinV0498_ = semanaCompletaSin_;
semanaCompletaSin_ = function (semana) {
  var out = semanaCompletaSinV0498_(semana);
  try { (out.plan || []).forEach(function (r) { r._tier = fbTierFila_(r); }); } catch (e) {}
  return out;
};
var feedbackAyerV0498_ = feedbackAyer_;
feedbackAyer_ = function (hoy) {
  var L = feedbackAyerV0498_(hoy) || []; if (!L.length) return L;
  var por = {}; try { listar_(HOJAS.PLAN).forEach(function (r) { por[r.ID] = r; }); } catch (e) {}
  return L.filter(function (e) { var r = por[e.id]; return r ? fbPide_(r) : true; });
};
