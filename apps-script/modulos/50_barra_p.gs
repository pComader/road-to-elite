// ===================== v0.55.0 · BARRA EN LOS P1–P4 + AUDITORÍA (Pablo 19/12/2026) =====================
/**
 * Pablo 19/12/2026: «Si hay carencias de barra, aprovechar los estímulos P1–P4 para ello.»
 *  1. El P1–P4 de la semana (desde v0.57, el integrado del día más duro de Fabrik) deja su rotación habitual y pasa a una variante de
 *     BARRA cuando un estímulo de barra (ahora tier A) lleva ≥ barra_p_dias (10 por defecto) sin tocarse en el plan
 *     (Fabrik incluido). Elige el que más días lleva:
 *       snatch → P4 hang snatch / T&G snatch en fatiga · jerk → P4 STOH / jerk drive en fatiga
 *       DU + thruster → P1 thruster pesado + DU · front squat → P1 FS / clean en fatiga
 *     Es el mismo P (Z6–Z8, un intenso): no suma bloques ni minutos; solo cambia el contenido.
 *  2. Auditoría 19/12: mientras haya una progresión dirigida de tirón activa (BMU/T2B en APP · PROGRESIONES), el
 *     ciclo S «Gimnásticos en fatiga» no suma otra dosis esa semana («Progresión dirigida manda»): evita doblar el
 *     volumen de tirón y agarre (RMU + progresión + ciclo + Fabrik).
 */
var BARRA_P_ = [
  { id: 'S-SNATCH', p: 'P4 · barra · snatch en fatiga', c: ['C04', 'M05'] },
  { id: 'S-JERK', p: 'P4 · barra · STOH / jerk en fatiga', c: ['M07', 'M17'] },
  { id: 'S-DUWB', p: 'P1 · barra · thruster pesado + DU', c: ['T01', 'C01'] },
  { id: 'S-FS-FAT', p: 'P1 · barra · front squat / clean en fatiga', c: ['C02', 'C04'] }
];
/** El estímulo de barra con más días sin tocar (≥ umbral) antes del lunes, o null. */
function barraCarencia_(lunes, plan) {
  var cfg = {}; try { cfg = leerConfig_(); } catch (e) {}
  var umbral = parseInt(cfg.barra_p_dias, 10) || 10, cat = {}, best = null;
  try { dsCatalogo_().forEach(function (D) { cat[D.id] = D; }); } catch (e) { return null; }
  plan = plan || listar_(HOJAS.PLAN);
  BARRA_P_.forEach(function (x) {
    var D = cat[x.id]; if (!D) return;
    var s = dsDiasSin_(D, lunes, plan);
    if (s.dias >= umbral && (!best || s.dias > best.dias)) best = { id: x.id, p: x.p, c: x.c.slice(), dias: s.dias, est: D.est };
  });
  return best;
}
var mbRotV055_ = mbRot_;
mbRot_ = function (P, k, lunes) {
  var r = mbRotV055_(P, k, lunes);
  try {
    if ((P.fijo || []).indexOf('R01') < 0) return r;   // solo el P1–P4 de la semana (MB6 o, desde v0.57, el integrado del sábado)
    var b = barraCarencia_(lunes); if (!b) return r;
    return { c: b.c, p: b.p + ' (carencia de barra: ' + b.dias + ' días sin ' + b.est.toLowerCase() + ')', pos: r.pos };
  } catch (e) { return r; }
};

var csGateV055_ = csGate_;
csGate_ = function (E, x) {
  if (x && x.id === 'S-C2B') {
    try { if (csTironDirigido_(E.lunes)) return { salta: 'Progresión dirigida manda · BMU/T2B de APP · PROGRESIONES esta semana (no se dobla el tirón en fatiga)' }; } catch (e) {}
  }
  return csGateV055_(E, x);
};

function prepararBarraPV055_() {
  try { var c = leerConfig_(); if (c.barra_p_dias == null) ponerConfig_('barra_p_dias', '10', 'v0.55 · Días sin barra (snatch, jerk, thruster+DU o front squat, Fabrik incluido) a partir de los que el P1–P4 de la semana pasa a una variante de barra.'); } catch (e) { Logger.log('Barra P v0.55: ' + e); }
  return 'v0.55 · P1–P4 de barra si hay carencia · ciclo de gimnásticos en pausa mientras manda la progresión dirigida de tirón';
}
