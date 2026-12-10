// ===================== v0.49.6 · EXTRAS SEGÚN LA FASE DE FABRIK (Pablo 10/12/2026) =====================
/*
 * «En las fases más intensas de Fabrik (transformación, y también realización) hay que elegir los extras que menos fatiga generen:
 *  habrá mucha interferencia y saturación de piernas y hombros, así que se reservan para ese momento las progresiones que no saturen.
 *  En acumulación es el momento de trabajar las carencias con la mayor fatiga e interferencia posibles: ahí van los movimientos más
 *  exigentes, para que el volumen y la densidad de las sesiones no se disparen. Con el Motor pasa exactamente igual.»
 * Fase: la pestaña OBJETIVOS CICLO de FABRIK (solo lectura). Modo por fase (APP · CONFIG › fase_modo_<FASE>, sin tildes):
 *   ACUMULACION → duro · TRANSFORMACION → suave · REALIZACION → suave · sin fase → normal.
 *   suave: fuera los extras de fatiga/interferencia y los Z6–Z8 añadidos (Fabrik ya da la interferencia); el EMOM de referencia espera
 *          a la acumulación. EXCEPCIÓN (Pablo 10/12): en las 3 primeras semanas de TRANSFORMACIÓN los Z6–Z8 (y el EMOM) sí se añaden;
 *          la 4.ª y la realización, no; los ciclos S que saturan piernas/hombros o son de fatiga bajan de prioridad y suben los técnicos.
 *   duro:  suben de prioridad los ciclos de fatiga e interferencia; Motor con su calidad y su Z6–Z8 (y el EMOM de referencia).
 * Nunca toca Fabrik ni filas con candado. El Motor Z2 no se recorta.
 */
var FASE_MODO_DEF_ = { ACUMULACION: 'duro', TRANSFORMACION: 'suave', REALIZACION: 'suave' };
var CS_SATURA_ = { 'S-DUWB': 1, 'S-SANDBAG': 1, 'S-C2B': 1, 'S-PISTOL': 1, 'S-HSWFAT': 1, 'S-DL': 1, 'S-JERK': 1, 'S-SNATCH': 1 };   // v0.49.8: S-POT fuera (pliometría al mínimo, en fresco)
// v0.49.8 · Pablo 10/12: «elige los estímulos en función de SS o S y de cuánto hayamos hablado de ellos y cuánto sabes que me preocupan».
// Peso por preocupación (APP · CONFIG › ciclos_s_peso, p. ej. «S-C2B:1.6,S-DUWB:1.5»): multiplica la prioridad de dsPrioridad_.
var CS_PESO_DEF_ = { 'S-C2B': 1.6, 'S-DUWB': 1.5, 'S-POT': 1.4, 'S-OHSCG': 1.3, 'S-PISTOL': 1.2, 'S-PINO': 1.2, 'S-JERK': 1.1, 'S-SNATCH': 1.1, 'S-CUERDA': 1, 'S-HSWFAT': 1, 'S-DL': 1, 'S-SANDBAG': 0.9 };
function csPeso_(id) { var c = {}; try { c = leerConfig_(); } catch (e) {} var m = {}; String(c.ciclos_s_peso || '').split(',').forEach(function (x) { var p = x.split(':'); if (p.length === 2 && +p[1] > 0) m[p[0].trim()] = +p[1]; }); return m[id] || CS_PESO_DEF_[id] || 1; }
/** ¿Hay una progresión dirigida de tirón (BMU M48 / T2B M62) activa esa semana? → los ciclos S de tirón bajan (no saturar). */
function csTironDirigido_(lunes) { try { return progLeer_().some(function (r) { return norm(r.ESTADO) === 'ACTIVA' && /^(M48|M62)$/.test(String(r['CÓDIGO'] || '').trim()) && progSemana_(r, lunes); }); } catch (e) { return false; } }
var CS_SUAVE_ = { 'S-PINO': 1, 'S-OHSCG': 1, 'S-CUERDA': 1 };
function faseFabrik_(lunes) {
  var cache = null, k = 'fasefab_' + lunes; try { cache = CacheService.getScriptCache(); var v = cache.get(k); if (v) return JSON.parse(v); } catch (e) {}
  var out = { nombre: '', semana: '', de: '', modo: 'normal' };
  try {
    var est = estructura_(fabrik_()), c = parsearCiclo(est.ciclo || [], lunes);
    if (c && c.actual >= 0) { var f = c.fases[c.actual]; out.nombre = String(f.nombre || '').trim(); out.semana = c.semana; out.de = f.semanas; }
  } catch (e) { Logger.log('Fase Fabrik: ' + e); }
  out.modo = faseModoDe_(out.nombre);
  try { cache && cache.put(k, JSON.stringify(out), 21600); } catch (e) {}
  return out;
}
function faseModoDe_(nombre) {
  var n = norm(nombre || '').replace(/[^A-Z]/g, ''); if (!n) return 'normal';
  var c = {}; try { c = leerConfig_(); } catch (e) {}
  var v = String(c['fase_modo_' + n] || '').trim().toLowerCase();
  return /^(duro|suave|normal)$/.test(v) ? v : (FASE_MODO_DEF_[n] || 'normal');
}
function faseZ68Ok_(F) { return F && F.modo === 'suave' && norm(F.nombre || '').replace(/[^A-Z]/g, '') === 'TRANSFORMACION' && +F.semana >= 1 && +F.semana <= 3; }
function faseTexto_(F) { return F && F.nombre ? 'Fabrik · ' + F.nombre.toLowerCase() + (F.semana ? ' S' + F.semana + '/' + F.de : '') + ' → extras ' + (F.modo === 'suave' ? 'de baja fatiga (técnica, isométricos, calidad)' : F.modo === 'duro' ? 'de fatiga e interferencia (momento de las carencias más exigentes)' : 'normales') : ''; }

// 1) Prioridad de ciclos S según la fase
var dsPrioridadV0496_ = dsPrioridad_;
dsPrioridad_ = function (D, lunes, plan, reg, vig, cfg, cobSem) {
  var r = dsPrioridadV0496_(D, lunes, plan, reg, vig, cfg, cobSem);
  try {
    var F = faseFabrik_(lunes), f = 1;
    if (F.modo === 'suave') f = CS_SATURA_[D.id] ? 0.4 : CS_SUAVE_[D.id] ? 1.4 : 1;
    else if (F.modo === 'duro') f = CS_SATURA_[D.id] ? 1.5 : 1;
    var w = csPeso_(D.id), tir = (CS_POR_[D.id] || {}).fam === 'tiron' && csTironDirigido_(lunes) ? 0.5 : 1;
    f = f * w * tir;
    if (f !== 1 && r && typeof r.p === 'number') { r.p = Math.round(r.p * f * 100) / 100; r.fase = F.modo + ' · peso ' + w + (tir < 1 ? ' · tirón dirigido ×0,5' : '') + ' → ×' + Math.round(f * 100) / 100; }
  } catch (e) {}
  return r;
};
// 2) EMOM de referencia: solo fuera de las fases suaves
var emomRefTocaV0496_ = emomRefToca_;
emomRefToca_ = function (lunes, plan, cfg, fase) {
  try { var F = faseFabrik_(lunes); if (F.modo === 'suave' && !faseZ68Ok_(F)) return { toca: false, motivo: 'fase de ' + F.nombre.toLowerCase() + ' de Fabrik: el EMOM de referencia espera a la acumulación' }; } catch (e) {}
  return emomRefTocaV0496_(lunes, plan, cfg, fase);
};
// 3) Fase suave: fuera los extras de fatiga/interferencia y los Z6–Z8 añadidos
function faseFiltrar_(E) {
  var F = faseFabrik_(E.lunes); E._fase = F; if (F.modo !== 'suave') return [];
  var fuera = [];
  (E.nuevos || []).slice().forEach(function (o) {
    if (o._prog || dsEsFab_(o) || infIntocable_(o) || /CANDADO/i.test(String(o.REESTRUCTURA || '') + String(o.GENERADO || ''))) return;
    var it = String(o.INTENSIDAD || ''), org = norm(o.ORIGEN), tit = norm(o['TÍTULO'] || '');
    var esZ68 = org === 'Z6–Z8' || /Z6–Z8|🔴/.test(it) || /EMOM DE REFERENCIA/.test(tit);
    var esFat = /INTERFERENCIA|FATIGA/i.test(it) || /EN FATIGA|INTERFERENCIA/.test(tit);
    if (esZ68 && !esFat && faseZ68Ok_(F)) return;   // transformación S1–S3: el Z6–Z8 se mantiene
    if (!esZ68 && !esFat) return;
    if (/^W0[1-3]$/.test(codigosDe_(o['CÓDIGOS'])[0] || '')) return;   // Motor Z2: nunca
    E.nuevos.splice(E.nuevos.indexOf(o), 1);
    fuera.push((o['TÍTULO'] || o.BLOQUE) + ' (' + diaDe_(celdaIso_(o.FECHA)).slice(0, 3).toLowerCase() + ')');
  });
  if (fuera.length) (E.log = E.log || []).push(faseTexto_(F) + ': reservado para la acumulación → ' + fuera.join(', '));
  return fuera;
}
var infRellenarV0496_ = infRellenar_;
infRellenar_ = function (E, out) {
  var r = infRellenarV0496_(E, out);
  try { var q = faseFiltrar_(E); if (r && typeof r === 'object') { r.fase = faseTexto_(E._fase); r.faseReservados = q; } } catch (e) { Logger.log('Fase Fabrik: ' + e); }
  return r;
};
