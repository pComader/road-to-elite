// ===================== v0.58.0 · PENDIENTES SIN DUPLICAR Y PROGRESIONES QUE SE PROLONGAN (Pablo 19/12/2026, 12:41) =====================
/**
 * «Estímulos/bloques que por lo que sea no se pueden completar en la semana se marcan como pendiente para la siguiente. Es importante
 *  que no se duplique el estímulo y, si es una progresión, que se prolongue una semana más en el tiempo.»
 *
 * Qué cuenta como «no completado» (extras de la semana; Fabrik no, porque la semana siguiente Gabi ya programa la suya):
 *   · quedó «SIN HUECO» (no cupo o el reajuste diario lo sacó), · lo marcaste «No hecho» en el registro, · lo mandaste a pendientes.
 *   Un bloque pasado sin marcar sigue contando como hecho (regla del 07/12).
 * Qué se hace al cerrar la semana (domingo 22:15 y, por seguridad, al «Cargar extras» de la siguiente; es idempotente):
 *   1. PROGRESIÓN (ciclo S, fuerza base, progresión dirigida, calidad/potencia del plan de carrera): no va al banco. La progresión se
 *      corre una semana (INICIO y «SE COMPLETA» +7 días; en carrera, APP · CONFIG › carrera_retrasos), así la semana siguiente repite
 *      el mismo paso y el resto se desplaza. Nunca se hace el paso viejo y el nuevo a la vez.
 *   2. RESTO: al banco con «Semana que viene» = Sí (si ya estaba, se marca Sí; con molestia se queda en No).
 *      Un solo pendiente por estímulo: si ya hay uno abierto del mismo estímulo, no se añade otro.
 *   3. Al generar la semana siguiente, el pendiente SUSTITUYE al bloque nuevo del mismo estímulo (no se suman los dos).
 */
var PEND_PROG_RUN_ = /^(W04|R0[1-3])$/;

function flujoExigentePermitido_(iso) {
  try {
    var FL = flujoSemana_(lunesDe_(iso)), d = FL.dias.filter(function (x) { return x.iso === iso; })[0];
    if (!d) return true;
    if (d.flujo === 'duro') return true;
    if (d.flujo === 'descanso' || d.flujo === 'transicion') return false;
    return !FL.dias.some(function (x) { return x.flujo === 'duro'; });   // semana sin Fabrik cargado: no bloquea
  } catch (e) { return true; }
}

/** Código principal de un bloque (el que define el estímulo): el primero que no es Z2, calentamiento ni genérico. */
function pendPrincipal_(r) {
  var cs = codigosDe_(r['CÓDIGOS']).filter(function (c) { return !/^(W0[123]|WU\d*)$/.test(c); });
  return cs[0] || '';
}
function pendMb_(r) { return (String(r['TÍTULO'] || r.BLOQUE || '').match(/^(?:Pendiente · )?(MB\d)\b/) || [])[1] || ''; }
/** ¿Mismo estímulo? mismo microbloque o el código principal de uno está en el otro. */
function pendMismo_(a, b) {
  var ma = pendMb_(a), mb = pendMb_(b); if (ma && ma === mb) return true;
  var pa = pendPrincipal_(a), pb = pendPrincipal_(b), ca = codigosDe_(a['CÓDIGOS']), cb = codigosDe_(b['CÓDIGOS']);
  return !!((pa && cb.indexOf(pa) >= 0) || (pb && ca.indexOf(pb) >= 0));
}
/** ¿Ya hay un pendiente abierto del mismo estímulo (o de este mismo bloque)? */
function pendYaEnBanco_(r) {
  try {
    return listar_(HOJAS.PENDIENTES).some(function (p) {
      if (!BANCO_ABIERTO_.test(String(p.ESTADO || ''))) return false;
      if (p.ID_PLAN && p.ID_PLAN === r.ID) return true;
      return pendMismo_({ 'TÍTULO': p.BLOQUE, 'CÓDIGOS': p['CÓDIGOS'] }, r);
    });
  } catch (e) { return false; }
}

/** Retraso acumulado del plan de carrera en la semana `lunes` (nº de semanas repetidas hasta esa fecha). */
function carreraRetraso_(lunes) {
  var v = ''; try { v = String(leerConfig_().carrera_retrasos || ''); } catch (e) {}
  return v.split(/[,;\s]+/).map(function (x) { return celdaIso_(x); }).filter(function (x) { return x && x <= lunes; }).length;
}

/** Progresión a la que pertenece un bloque del plan: { tipo, hoja, row } o null. */
function pendProgresionDe_(r, lunes) {
  var id = String(r.ID || ''), tiene = function (row, n) { for (var k = 1; k <= 3; k++) if (String(row['S' + k] || '').indexOf('ID ' + id) >= 0) return true; return false; };
  if (id) {
    try { var cs = csFilas_(true).filter(function (row) { return row.ESTADO === 'Activa' && tiene(row); })[0]; if (cs) return { tipo: 'ciclo S', hoja: HOJAS.CICLOS_S, row: cs, nombre: cs['ESTÍMULO'] }; } catch (e) {}
    try { var fb = fbFilas_(true).filter(function (row) { return row.ESTADO === 'Activa' && tiene(row); })[0]; if (fb) return { tipo: 'fuerza base', hoja: HOJAS.FUERZA_BASE, row: fb, nombre: fb.EJERCICIO }; } catch (e) {}
  }
  if (/^PROGRESI[OÓ]N · /.test(String(r['TÍTULO'] || ''))) {
    var cods = codigosDe_(r['CÓDIGOS']);
    try { var pd = progLeer_().filter(function (row) { return norm(row.ESTADO) === 'ACTIVA' && cods.indexOf(String(row['CÓDIGO'] || '').trim()) >= 0 && progSemana_(row, lunes) > 0; })[0]; if (pd) return { tipo: 'progresión dirigida', hoja: HOJAS.PROGRESIONES, row: pd, nombre: pd['ESTÍMULO'] }; } catch (e) {}
  }
  if (/Plan de carrera/.test(String(r['POR QUÉ (cursiva)'] || '')) && codigosDe_(r['CÓDIGOS']).some(function (c) { return PEND_PROG_RUN_.test(c); })) return { tipo: 'carrera', nombre: r['TÍTULO'] };
  return null;
}
function pendProlongar_(P, lunes, sim) {
  var sig = sumarDias(lunes, 7);
  if (P.tipo === 'carrera') {
    var v = String(leerConfig_().carrera_retrasos || '').trim(), ya = v.split(/[,;\s]+/).some(function (x) { return celdaIso_(x) === sig; });
    if (!ya && !sim) ponerConfig_('carrera_retrasos', (v ? v + ', ' : '') + isoAFecha(sig), 'v0.58 · Lunes en los que el plan de carrera repite la semana anterior (calidad o potencia no hecha): la progresión se prolonga una semana');
    return !ya;
  }
  var row = P.row, u = { INICIO: isoAFecha(sumarDias(celdaIso_(row.INICIO), 7)) };
  if (row['SE COMPLETA'] !== undefined && celdaIso_(row['SE COMPLETA'])) u['SE COMPLETA'] = isoAFecha(sumarDias(celdaIso_(row['SE COMPLETA']), 7));
  if (row.ACTUALIZADO !== undefined) u.ACTUALIZADO = ahora_();
  if (!sim) actualizarFila_(P.hoja, row._fila, u);
  return true;
}

/** Cierra la semana `lunes`: lo no completado pasa a la siguiente sin duplicar; las progresiones se prolongan. Devuelve el resumen. */
function pendCerrarSemana_(lunes, sim) {
  lunes = lunesDe_(lunes); var fin = sumarDias(lunes, 6), hechos = [], cfg = {};
  try { cfg = leerConfig_(); } catch (e) {}
  var cerrados = {}; try { cerrados = JSON.parse(cfg.pend_cerrados || '{}'); } catch (e) { cerrados = {}; }
  var reg = {}; try { listar_(HOJAS.REGISTRO).forEach(function (x) { if (x.ID_PLAN) reg[x.ID_PLAN] = x; }); } catch (e) {}
  var banco = []; try { banco = listar_(HOJAS.PENDIENTES); } catch (e) {}
  var bancoDe = function (id) { return banco.filter(function (p) { return p.ID_PLAN === id; })[0]; };
  var nuevas = [];
  listar_(HOJAS.PLAN).forEach(function (r) {
    var d = celdaIso_(r.FECHA); if (d < lunes || d > fin || !r.ID || cerrados[r.ID]) return;
    if (dsEsFab_(r) || /WARM|CLASE/.test(norm(r.ORIGEN)) || infEsClase_(r)) return;
    var p = bancoDe(r.ID), est = norm(r.ESTADO), rg = reg[r.ID];
    var falto = est === 'SIN HUECO' || (rg && rg.HECHO === 'No') || (p && BANCO_ABIERTO_.test(String(p.ESTADO || '')));
    if (!falto) return;
    if (p && /^Descartado/i.test(String(p.ESTADO || ''))) return;
    var P = pendProgresionDe_(r, lunes);
    if (P) {
      var ok = pendProlongar_(P, lunes, sim);
      if (p && !sim) actualizarFila_(HOJAS.PENDIENTES, p._fila, { ESTADO: 'Reprogramado · progresión +1 semana', 'SEMANA QUE VIENE': 'No', NOTAS: String(p.NOTAS || '') + ' · v0.58: la ' + P.tipo + ' se prolonga una semana (repite este paso)' });
      hechos.push('«' + (r['TÍTULO'] || '') + '» → ' + P.tipo + (P.nombre ? ' «' + String(P.nombre).slice(0, 40) + '»' : '') + (ok ? ' +1 semana' : ' (ya prolongada)'));
    } else if (p) {
      if (!/MOLESTIA/i.test(String(p.MOTIVO || '') + String(p.NOTAS || '')) && !bancoSi_(p)) { if (!sim) actualizarFila_(HOJAS.PENDIENTES, p._fila, { 'SEMANA QUE VIENE': 'Sí' }); hechos.push('«' + (r['TÍTULO'] || '') + '» → semana que viene'); }
    } else {
      var dup = banco.concat(nuevas).some(function (q) { return BANCO_ABIERTO_.test(String(q.ESTADO || '')) && pendMismo_({ 'TÍTULO': q.BLOQUE, 'CÓDIGOS': q['CÓDIGOS'] }, r); });
      if (dup) hechos.push('«' + (r['TÍTULO'] || '') + '» ya tenía un pendiente del mismo estímulo (no se duplica)');
      else { var f = bancoFilaDe_(r, est === 'SIN HUECO' ? 'Sin hueco en la semana' : 'No completado en la semana', { 'SEMANA QUE VIENE': 'Sí' }); nuevas.push(f); hechos.push('«' + (r['TÍTULO'] || '') + '» → pendiente para la semana que viene'); }
    }
    cerrados[r.ID] = lunes;
  });
  if (!sim) {
    if (nuevas.length) { filasEnHoja_(HOJAS.PENDIENTES, nuevas); BANCO_SUCIO_ = true; }
    var lim = sumarDias(lunes, -42); Object.keys(cerrados).forEach(function (k) { if (cerrados[k] < lim) delete cerrados[k]; });
    ponerConfig_('pend_cerrados', JSON.stringify(cerrados), 'v0.58 · Bloques ya revisados al cerrar su semana (para no duplicar pendientes ni prolongar dos veces)');
    MEMO = null;
  }
  return hechos.length ? 'Cierre de la semana del ' + isoAFecha(lunes).slice(0, 5) + ': ' + hechos.join(' · ') : 'Cierre de la semana del ' + isoAFecha(lunes).slice(0, 5) + ': todo completado';
}

/** Al generar: el pendiente SUSTITUYE al bloque nuevo del mismo estímulo; y nunca dos pendientes del mismo estímulo. */
function pendSinDuplicar_(E) {
  var nv = E.nuevos || [], fuera = [];
  var pend = nv.filter(function (o) { return o.PENDIENTE_ID && o.ESTADO !== 'SIN HUECO'; });
  pend.forEach(function (p, i) {
    pend.slice(0, i).forEach(function (q) { if (nv.indexOf(p) >= 0 && nv.indexOf(q) >= 0 && pendMismo_(p, q)) { nv.splice(nv.indexOf(p), 1); fuera.push(p['TÍTULO'] + ' (pendiente repetido)'); } });
  });
  nv.filter(function (o) { return o.PENDIENTE_ID && nv.indexOf(o) >= 0; }).forEach(function (p) {
    nv.slice().forEach(function (o) {
      if (o === p || o.PENDIENTE_ID || dsEsFab_(o) || o._prog || /^(CICLO S|PROGRESI)/.test(String(o['TÍTULO'] || '')) || /WARM/.test(norm(o.ORIGEN))) return;
      if (/CANDADO|MANUAL/i.test(String(o.GENERADO || ''))) return;
      if (infEsMotor_(o) && !PEND_PROG_RUN_.test(pendPrincipal_(o))) return;
      if (!pendMismo_(p, o)) return;
      nv.splice(nv.indexOf(o), 1); fuera.push(o['TÍTULO'] + ' (lo cubre el pendiente «' + String(p['TÍTULO'] || '').replace(/^Pendiente · /, '') + '»)');
    });
  });
  if (fuera.length) (E.log = E.log || []).push('Sin duplicar: fuera ' + fuera.join(', '));
  return fuera;
}
var infRellenarV058_ = infRellenar_;
infRellenar_ = function (E, out) {
  var r = infRellenarV058_(E, out);
  try { var q = pendSinDuplicar_(E); if (r && typeof r === 'object') r.sinDuplicar = q; } catch (e) { Logger.log('Pendientes sin duplicar: ' + e); }
  return r;
};

// --- cuándo se cierra la semana ---
var generarExtrasV058_ = generarExtras_;
generarExtras_ = function (lunes, opts) {
  if (!(opts && opts.simular)) { try { Logger.log(pendCerrarSemana_(sumarDias(lunesDe_(lunes), -7))); } catch (e) { Logger.log('Cierre de semana: ' + e); } }
  return generarExtrasV058_.apply(this, arguments);
};
var domingoNocheSinV058_ = domingoNoche_sin_;
domingoNoche_sin_ = function () {
  var r = ''; try { r = pendCerrarSemana_(lunesDe_(hoyIso_())); Logger.log(r); } catch (e) { r = 'Cierre de semana FALLO ' + e; }
  var m = domingoNocheSinV058_.apply(this, arguments);
  return (m ? m + ' · ' : '') + r;
};
function prepararPendientesV058_() {
  try { var c = leerConfig_(); if (c.carrera_retrasos == null) ponerConfig_('carrera_retrasos', '', 'v0.58 · Lunes en los que el plan de carrera repite la semana anterior (calidad o potencia no hecha): la progresión se prolonga una semana'); } catch (e) { Logger.log('v0.58: ' + e); }
  return 'v0.58 · lo no completado pasa a la semana siguiente sin duplicar · progresiones +1 semana';
}
