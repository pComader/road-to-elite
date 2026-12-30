// ===================== v0.57.0 · FLUJO DE LA SEMANA SEGÚN EL ESFUERZO DE FABRIK (Pablo 19/12/2026) =====================
/**
 * Pablo 19/12/2026: «Mide muy bien cómo fluctúa el esfuerzo a lo largo de la semana en Fabrik y adapta los accesorios
 * y extras para fluir en la semana y respetar días más suaves que permitan aprovechar las sesiones más duras. El día de
 * descanso (normalmente domingo si no hay que compensar nada) se respeta o, como mucho, Z2 muy suave de recuperación.
 * El jueves, que Gabi marca como día de transición Z2, es el día de ergómetros Z2 y estímulos SS y S que, aunque se
 * trabajen con fatiga, no sobrecarguen el día.»
 *
 * Pablo 19/12/2026 (11:53), corrige: «No quiero que en días tranquilos de Fabrik metamos extras exigentes: así todos los
 * días se convierten en duros y el cuerpo acaba destrozado. Días duros de Fabrik: hilar fino e introducir extras exigentes,
 * máximo 30–35′ con transiciones. Días menos exigentes: extras de baja a media intensidad, máximo 35–40′.»
 *
 * 1. Perfil de cada día con lo que programa Gabi (solo Fabrik): minutos × RPE del día de Fabrik, +10 si hay barra
 *    ≥85 % o «HEAVY», +8 si el metcon es RPE ≥8. Tipos: descanso · transición (Fabrik Z2/skills sin pesado) ·
 *    duro (≥75 % del máximo) · suave (≤50 %) · medio.
 * 2. POLARIZADO: lo exigente (Z6–Z8, calidad, fatiga, interferencia, haltero pesado, pliometría, sandbag) va SOLO a los
 *    días duros de Fabrik, con tope de extras del día 35′ (APP · CONFIG › extras_dia_duro_max). Los días medios, suaves y
 *    el jueves de transición llevan solo baja-media intensidad, tope 40′ (extras_dia_suave_max). El tope es por DÍA
 *    (AM + PM), con transiciones, sin contar el motor (carrera, ergo, Z6–Z8 de carrera).
 * 3. Descanso: domingo, o el día de APP · SEMANAS › DESCANSO; si Fabrik cae en domingo, el último día sin Fabrik.
 *    Nada automático. Z2 muy suave solo si la pones tú (o APP · CONFIG › domingo_compensar = ese domingo).
 * 4. Jueves de transición: ergo Z2 + SS/S de bajo coste (HSPU estricto, RMU técnica, pino, gimnásticos a RPE ≤7).
 * 5. Microbloques de día fijo, recolocados cada semana según el perfil:
 *    exigentes → días duros (integrado/P al más duro; calidad de carrera al duro más alejado; EMOM de fatiga e
 *    interferencia a otro duro, uno por día; si no hay sitio, caen) · técnicos → jueves (HSPU estricto + RMU técnica)
 *    y días suaves/medios, sin pasar del tope y separando los días de HSPU ≥48 h cuando se puede.
 */
var FLUJO_ALTO_ = /^(R0[1-4]|W04|W07|M52|M17|M63|W20|T01|M57|M38|M64|FB0[1-4]|M70|M72|V01|RF1)$/;
var FLUJO_FATIGA_ = /^(W31|M49|M48|M01|M02|M37|M54|M55|M76)$/;
var FLUJO_MEMO_ = {};

function flujoSemana_(lunes) {
  if (FLUJO_MEMO_[lunes] && Date.now() - FLUJO_MEMO_[lunes].t < 60000) return FLUJO_MEMO_[lunes].v;
  var CORTO = ['LUN', 'MAR', 'MIE', 'JUE', 'VIE', 'SAB', 'DOM'], dias = [], porIso = {};
  for (var i = 0; i < 7; i++) { var iso = sumarDias(lunes, i); var d = { i: i, iso: iso, min: 0, rpe: 0, fab: false, z2: false, pesado: false, metconDuro: false, score: 0, flujo: 'libre' }; dias.push(d); porIso[iso] = d; }
  try { var F = fabrikSemana_(lunes).fabrik; (F ? F.dias : []).forEach(function (fd) { var d = porIso[fd.iso]; if (d) d.rpe = parseInt(String(fd.rpe || '').replace(/\D/g, ''), 10) || 0; }); } catch (e) {}
  listar_(HOJAS.PLAN).forEach(function (r) {
    var d = porIso[celdaIso_(r.FECHA)]; if (!d || norm(r.ORIGEN) !== 'FABRIK') return;
    if (/CANCELADO|NO HACER|SUSTITUIDO|SIN HUECO/.test(norm(r.ESTADO))) return;
    var txt = norm((r['TÍTULO'] || '') + '\n' + (r.CONTENIDO || ''));
    if (/ZONA 2|\bZ2\b|AEROBIC CONDITIONING|SKILLS FOR QUALITY/.test(txt)) d.z2 = true;
    if (/OCULTO/.test(norm(r.ESTADO))) return;   // el Z2 del jueves interpretado: marca el día, no suma carga
    d.fab = true; d.min += parseFloat(String(r.MIN || '').replace(',', '.')) || (/METCON/.test(txt) ? 20 : 18);
    if (/\b(8[5-9]|9\d|100)\s*%|HEAVY/.test(txt)) d.pesado = true;
    if (/METCON/.test(txt) && !/ZONA 2|\bZ2\b/.test(txt) && (d.rpe >= 8 || /RPE\s*\D{0,3}\s*(8|9|10)\b/.test(txt))) d.metconDuro = true;
  });
  dias.forEach(function (d) { d.score = d.fab ? Math.round(d.min * (d.rpe || 7) / 10 + (d.pesado ? 10 : 0) + (d.metconDuro ? 8 : 0)) : 0; });
  // descanso
  var conf = {}; try { conf = filaSemana_(lunes) || {}; } catch (e) {}
  var des = norm(conf.DESCANSO || ''), rest = dias.filter(function (d) { return des && des.indexOf(CORTO[d.i]) >= 0; });
  if (!rest.length) { var r6 = dias[6]; if (!r6.fab) rest = [r6]; else { for (var j = 6; j >= 0; j--) if (!dias[j].fab) { rest = [dias[j]]; break; } } }
  var comp = ''; try { comp = String(leerConfig_().domingo_compensar || ''); } catch (e) {}
  var compensa = comp.split(/[,;]/).some(function (x) { return celdaIso_(String(x).trim()) === dias[6].iso; });
  rest.forEach(function (d) { if (!(compensa && d.i === 6)) d.flujo = 'descanso'; });
  // v0.58.1 · días «solo Fabrik» (APP · CONFIG › solo_fabrik = dd/mm/aaaa, …): se hace lo de Gabi y nada más (ni extras ni reajuste)
  var sf = ''; try { sf = String(leerConfig_().solo_fabrik || ''); } catch (e) {}
  var sfIso = sf.split(/[,;\s]+/).map(function (x) { return celdaIso_(x); }).filter(Boolean);
  dias.forEach(function (d) { if (sfIso.indexOf(d.iso) >= 0) { d.flujo = 'descanso'; d.soloFab = true; } });
  // clasificación del resto
  var fabD = dias.filter(function (d) { return d.fab && d.flujo !== 'descanso'; }), max = Math.max.apply(null, fabD.map(function (d) { return d.score; }).concat([1]));
  fabD.forEach(function (d) {
    if (d.z2 && !d.pesado && !d.metconDuro && (d.rpe || 6) <= 6) { d.flujo = 'transicion'; return; }
    d.flujo = d.score >= 0.75 * max ? 'duro' : d.score <= 0.5 * max ? 'suave' : 'medio';
  });
  var j3 = dias[3]; if (j3.flujo !== 'descanso' && j3.z2 && !j3.pesado && !j3.metconDuro) j3.flujo = 'transicion';
  dias.forEach(function (d, k) { var s = dias[k + 1]; d.vispera = !!(s && s.flujo === 'duro' && s.score === max); });
  var v = { lunes: lunes, dias: dias, max: max, compensa: compensa };
  FLUJO_MEMO_[lunes] = { t: Date.now(), v: v };
  return v;
}
function flujoTexto_(FL) {
  var N = { descanso: 'descanso', transicion: 'transición Z2', duro: 'duro', medio: 'medio', suave: 'suave', libre: 'sin Fabrik' };
  return FL.dias.map(function (d) { return diaDe_(d.iso).slice(0, 3) + ' ' + (d.soloFab ? 'solo Fabrik' : N[d.flujo]) + (d.fab ? ' (' + d.score + ')' : ''); }).join(' · ');
}

// --- contexto: el descanso es descanso de verdad; cada día sabe su tipo ---
var contextoSemanaV057_ = contextoSemana_;
contextoSemana_ = function (lunes, excluirId, excluirFn) {
  var ctx = contextoSemanaV057_(lunes, excluirId, excluirFn);
  try {
    var FL = flujoSemana_(lunes), por = {}; FL.dias.forEach(function (d) { por[d.iso] = d; });
    ctx.dias.forEach(function (d) { var f = por[d.iso]; if (!f) return; d.flujo = f.flujo; d.cargaFab = f.score; d.vispera = f.vispera; if (f.flujo === 'descanso') d.descanso = true; });
    ctx.flujo = FL;
  } catch (e) { Logger.log('Flujo: ' + e); }
  return ctx;
};

// --- huecos: lo exigente con lo exigente, lo tranquilo con lo tranquilo ---
var puntuarHuecosV057_ = puntuarHuecos_;
puntuarHuecos_ = function (cand, ctx, todo) {
  var out = puntuarHuecosV057_(cand, ctx, todo);
  try {
    var por = {}; (ctx.dias || []).forEach(function (d) { por[d.iso] = d; });
    var cods = cand.codigos || [], alto = !!cand.duro || cods.some(function (c) { return FLUJO_ALTO_.test(c); }), fat = cods.some(function (c) { return FLUJO_FATIGA_.test(c); });
    var z2 = cods.length && cods.every(function (c) { return /^W0[1-3]$/.test(c); });
    out = out.filter(function (h) {
      var d = por[h.iso]; if (!d || !d.flujo) return true;
      if (d.flujo === 'descanso') return false;
      if (d.flujo === 'duro') {
        if (alto || fat) { h.puntos -= 3; h.motivos.push('día duro de Fabrik: lo exigente va aquí (extras ≤' + flujoTope_('duro') + '′)'); if (d.vispera) { h.puntos += 2; h.choques.push('víspera del día más duro'); } }
        return true;
      }
      // transición, medio, suave o sin Fabrik: baja-media intensidad
      if (alto) { if (!todo) return false; h.puntos += 12; h.choques.push('día tranquilo de Fabrik: solo baja-media intensidad'); return true; }
      if (fat) { h.puntos += d.flujo === 'medio' ? 2 : 4; h.choques.push('día ' + (d.flujo === 'transicion' ? 'de transición' : d.flujo) + ' de Fabrik: mejor sin fatiga'); return true; }
      if (d.flujo === 'transicion') { h.puntos -= z2 ? 4 : 3; h.motivos.push('jueves de transición: ' + (z2 ? 'ergo/Z2 de recuperación' : 'SS/S de bajo coste')); }
      else { h.puntos -= 1; h.motivos.push('día ' + d.flujo + ' de Fabrik: baja-media intensidad'); }
      return true;
    });
    out.sort(function (a, b) { return a.puntos - b.puntos || (a.iso < b.iso ? -1 : 1); });
  } catch (e) { Logger.log('Flujo huecos: ' + e); }
  return out;
};

// --- tope de extras por DÍA según el tipo (35′ duro · 40′ resto · 0 descanso) ---
function flujoTope_(tipo) {
  var c = {}; try { c = leerConfig_(); } catch (e) {}
  if (tipo === 'descanso') return 0;
  return tipo === 'duro' ? dsNum_(c.extras_dia_duro_max, 35) : dsNum_(c.extras_dia_suave_max, 40);
}
var infSesMinV057_ = infSesMin_;
infSesMin_ = function (filas, trans) {
  var m = infSesMinV057_(filas, trans);
  try {
    var sesMax = infPresupuesto_().sesMax, dia = {}, tipo = {};
    Object.keys(m).forEach(function (k) { var iso = k.split('|')[0]; dia[iso] = (dia[iso] || 0) + m[k]; });
    Object.keys(dia).forEach(function (iso) { var FL = flujoSemana_(lunesDe_(iso)); FL.dias.forEach(function (d) { if (d.iso === iso) tipo[iso] = d.flujo; }); });
    // cada sesión «vale» lo del día entero desplazado al tope del tipo de día: m > sesMax ⇔ día > tope
    Object.keys(m).forEach(function (k) { var iso = k.split('|')[0]; m[k] = dia[iso] + (sesMax - flujoTope_(tipo[iso] || 'medio')); });
  } catch (e) { Logger.log('Flujo tope: ' + e); }
  return m;
};

// --- microbloques de día fijo: recolocados según el perfil de la semana ---
var MB_EXIGENTE_ = { MB4: 1, MB6: 1, MB8: 1 };
function flujoPlanMB_(FL) {
  var D = FL.dias, restI = D.filter(function (d) { return d.flujo === 'descanso'; }).map(function (d) { return d.i; });
  var duros = D.filter(function (d) { return d.flujo === 'duro'; }).sort(function (a, b) { return b.score - a.score; }).map(function (d) { return d.i; });
  var trans = D.filter(function (d) { return d.flujo === 'transicion'; }).map(function (d) { return d.i; })[0];
  var blandos = D.filter(function (d) { return /^(suave|medio|libre)$/.test(d.flujo); }).sort(function (a, b) { return a.score - b.score; }).map(function (d) { return d.i; });
  var fuera = restI.length ? restI[0] : 6, carga = {}, exig = {}, hspu = [], plan = [];
  var topeDe = function (i) { return flujoTope_(D[i].flujo); };
  var lejos = function (i, lista) { return lista.every(function (j) { return Math.abs(i - j) >= 2; }); };
  var poner = function (P, i, min, esHspu) { plan.push([P, i]); if (i !== fuera || restI.indexOf(i) < 0) { carga[i] = (carga[i] || 0) + (min || 0); if (esHspu) hspu.push(i); } };
  var elegir = function (cands, min, esHspu) {
    var ok = cands.filter(function (i) { return (carga[i] || 0) + min <= topeDe(i); });
    var buenos = esHspu ? ok.filter(function (i) { return lejos(i, hspu); }) : ok;
    var l = (buenos.length ? buenos : ok).sort(function (a, b) { return (carga[a] || 0) - (carga[b] || 0); });
    return l.length ? l[0] : null;
  };
  var partes = []; MICROBLOQUES_.forEach(function (MB) { MB.partes.forEach(function (P) { partes.push({ MB: MB, P: P }); }); });
  var de = function (mb, dia) { return partes.filter(function (x) { return x.MB.mb === mb && x.P.dia === dia; })[0]; };
  var H1 = duros[0];
  // exigentes
  var integ = de('MB8', 5), calid = partes.filter(function (x) { return x.MB.mb === 'MB1' && x.P.etiqueta === 'calidad'; })[0];
  var emom = de('MB4', 2), interf = de('MB8', 6), pP = partes.filter(function (x) { return x.MB.mb === 'MB6'; });
  if (duros.length) {
    if (integ) { poner(integ.P, H1, integ.P.max, true); exig[H1] = 1; }
    if (calid) { var lej = duros.slice().sort(function (a, b) { return Math.abs(b - H1) - Math.abs(a - H1); })[0]; plan.push([calid.P, lej]); }
    [emom, interf].forEach(function (x) {
      if (!x) return;
      var esH = x.MB.mb === 'MB4', c = duros.filter(function (i) { return !exig[i]; });
      var i = elegir(c, x.P.max, esH); if (i == null) { plan.push([x.P, fuera]); return; }
      poner(x.P, i, x.P.max, esH); exig[i] = 1;
    });
    pP.forEach(function (x) { plan.push([x.P, fuera]); });   // el P de la semana es el integrado del día más duro
  } else {
    partes.forEach(function (x) { if (MB_EXIGENTE_[x.MB.mb] && restI.indexOf(x.P.dia) >= 0) plan.push([x.P, fuera]); });
  }
  // técnicos
  var tec = partes.filter(function (x) { return /^MB[2357]$/.test(x.MB.mb); });
  var aJueves = tec.filter(function (x) { return (x.MB.mb === 'MB2' && x.P.etiqueta === 'estricto') || (x.MB.mb === 'MB3' && x.P.dia === 1); });
  tec.sort(function (a, b) { return (b.P.max || 0) - (a.P.max || 0); });
  aJueves.forEach(function (x) { var esH = x.MB.mb === 'MB2'; var i = trans != null ? elegir([trans], x.P.max || 15, esH) : null; if (i == null) i = elegir(blandos, x.P.max || 15, esH); if (i != null) poner(x.P, i, x.P.max, esH); });
  tec.filter(function (x) { return aJueves.indexOf(x) < 0; }).forEach(function (x) {
    var esH = x.MB.mb === 'MB2', i = elegir(blandos, x.P.max || 20, esH);
    if (i == null && trans != null) i = elegir([trans], x.P.max || 20, esH);
    if (i == null) i = elegir(duros, x.P.max || 20, esH);
    if (i != null) poner(x.P, i, x.P.max, esH);
  });
  // motor: ergo Z2 al jueves; la larga Z2 nunca en el descanso
  partes.filter(function (x) { return x.MB.mb === 'MB1'; }).forEach(function (x) {
    if (x.P.etiqueta === 'ergo Z2' && trans != null) plan.push([x.P, trans]);
    else if (x.P !== (calid && calid.P) && restI.indexOf(x.P.dia) >= 0) { var nd = [2, 4, 5].filter(function (i) { return restI.indexOf(i) < 0; })[0]; if (nd != null) plan.push([x.P, nd]); }
  });
  return { plan: plan, carga: carga };
}
var mbConstruirSemanaV057_ = mbConstruirSemana_;
mbConstruirSemana_ = function (E) {
  var guard = [], set = function (o, k, v) { guard.push([o, k, o[k]]); o[k] = v; };
  try {
    var FL = flujoSemana_(E.lunes), R = flujoPlanMB_(FL);
    R.plan.forEach(function (x) { var P = x[0]; set(P, 'dia', x[1]); if (P.desde21) set(P.desde21, 'dia', x[1]); });
    (E.log = E.log || []).push('Flujo Fabrik: ' + flujoTexto_(FL));
    return mbConstruirSemanaV057_(E);
  } finally { guard.reverse().forEach(function (g) { g[0][g[1]] = g[2]; }); }
};

// --- red de seguridad al final: descanso limpio y jueves sin intensidad ---
function flujoFiltrar_(E) {
  var FL = flujoSemana_(E.lunes), por = {}, fuera = [];
  FL.dias.forEach(function (d) { por[d.iso] = d; });
  (E.nuevos || []).slice().forEach(function (o) {
    var d = por[celdaIso_(o.FECHA)]; if (!d || dsEsFab_(o) || /CANDADO/i.test(String(o.REESTRUCTURA || '') + String(o.GENERADO || ''))) return;
    var cods = codigosDe_(o['CÓDIGOS']), alto = cods.some(function (c) { return FLUJO_ALTO_.test(c); });
    var quitar = d.flujo === 'descanso' ? (d.soloFab ? 'día solo Fabrik' : 'día de descanso') : alto && d.flujo !== 'duro' && !o._mb ? (d.flujo === 'transicion' ? 'jueves de transición' : 'día tranquilo de Fabrik') : '';
    if (!quitar) return;
    E.nuevos.splice(E.nuevos.indexOf(o), 1);
    fuera.push((o['TÍTULO'] || o.BLOQUE) + ' (' + diaDe_(d.iso).slice(0, 3).toLowerCase() + ', ' + quitar + ')');
  });
  if (fuera.length) (E.log = E.log || []).push('Flujo: fuera ' + fuera.join(', '));
  return fuera;
}
var infRellenarV057_ = infRellenar_;
infRellenar_ = function (E, out) {
  var r = infRellenarV057_(E, out);
  try { var q = flujoFiltrar_(E); if (r && typeof r === 'object') { r.flujo = flujoTexto_(flujoSemana_(E.lunes)); r.flujoFuera = q; } } catch (e) { Logger.log('Flujo: ' + e); }
  return r;
};

function prepararFlujoV057_() {
  try { var c = leerConfig_(); if (c.domingo_compensar == null) ponerConfig_('domingo_compensar', '', 'v0.57 · Domingos (dd/mm/aaaa) en los que sí se programan extras porque hay que compensar algo. Por defecto el domingo es descanso (como mucho Z2 muy suave que pongas tú).');
    if (c.extras_dia_duro_max == null) ponerConfig_('extras_dia_duro_max', '35', 'v0.57 · Tope de extras (min, con transiciones, sin motor) en días DUROS de Fabrik: aquí va lo exigente (Pablo 19/12: 30–35′).');
    if (c.extras_dia_suave_max == null) ponerConfig_('extras_dia_suave_max', '40', 'v0.57 · Tope de extras (min, con transiciones, sin motor) en días medios/suaves/transición: solo baja-media intensidad (Pablo 19/12: 35–40′).'); } catch (e) { Logger.log('Flujo v0.57: ' + e); }
  return 'v0.57 · flujo polarizado según Fabrik: exigente solo en días duros (≤35′) · resto baja-media (≤40′) · descanso limpio · jueves Z2 + SS/S';
}

// ===================== v0.57.0 · REAJUSTE DÍA A DÍA (Pablo 19/12, 12:04) =====================
/**
 * «No hay que hacer semanas fijas: hay que ajustarlo día a día a la programación de Fabrik.»
 * Los extras se colocan el domingo, pero Fabrik puede cambiar entre semana (Gabi corrige, tú editas un bloque, cambias
 * el día de descanso). Cada madrugada (motorDiario, 04:00) y al pulsar «Reajustar a Fabrik», se vuelve a medir cada día
 * que queda de la semana con lo que hay AHORA en Fabrik y se corrige lo automático (nunca lo que lleva candado):
 *   1. Día que pasa a descanso → sus extras quedan «SIN HUECO» (tú decides si los recolocas).
 *   2. Día que ya no es duro con un extra exigente → ese extra se mueve al siguiente día duro con sitio (uno exigente
 *      por día, dentro del tope); si no hay, «SIN HUECO».
 *   3. Día que pasa de su tope (35′ duro · 40′ resto) → sale lo de menos prioridad (A → S → SS) hasta caber.
 */
function flujoRango_(r) { var t = String(r['TÍTULO'] || ''); return /DOSIS SS/.test(t) ? 3 : /DOSIS S\b/.test(t) || /^MB\d/.test(t) ? 2 : 1; }
function flujoCandado_(r) { return /CANDADO|MANUAL|EDITADO/i.test(String(r.GENERADO || '') + ' ' + String(r.REESTRUCTURA || '')); }
function flujoReajuste_(desdeIso, sim) {
  var hoy = desdeIso || hoyIso_(), lunes = lunesDe_(hoy), cambios = [];
  FLUJO_MEMO_ = {}; MEMO = null;
  var FL = flujoSemana_(lunes), tipo = {}; FL.dias.forEach(function (d) { tipo[d.iso] = d.flujo; });
  var semana = listar_(HOJAS.PLAN).filter(function (r) { var iso = celdaIso_(r.FECHA); return iso >= lunes && iso <= sumarDias(lunes, 6) && !dsEsFab_(r); });
  var vivo = function (r) { return /^(PROGRAMADO|BORRADOR|)$/.test(norm(r.ESTADO)); };
  var tocable = function (r) { return vivo(r) && celdaIso_(r.FECHA) >= hoy && !flujoCandado_(r) && !/WARM/.test(norm(r.ORIGEN)) && !infEsWarmup_(r); };
  var alto = function (r) { return codigosDe_(r['CÓDIGOS']).some(function (c) { return FLUJO_ALTO_.test(c); }); };
  var minDia = function (iso) { var m = 0; semana.forEach(function (r) { if (celdaIso_(r.FECHA) === iso && vivo(r) && !infEsMotor_(r) && !infEsClase_(r) && !infFueraComputo_(r)) m += dsNum_(r.MIN, 0) + 2; }); return m; };
  var altoEn = function (iso) { return semana.some(function (r) { return celdaIso_(r.FECHA) === iso && vivo(r) && !infEsMotor_(r) && alto(r); }); };
  var sinHueco = function (r, por) { cambios.push('«' + r['TÍTULO'] + '» ' + diaDe_(celdaIso_(r.FECHA)).slice(0, 3).toLowerCase() + ' → SIN HUECO (' + por + ')'); r.ESTADO = 'SIN HUECO'; if (!sim) actualizarFila_(HOJAS.PLAN, r._fila, { ESTADO: 'SIN HUECO', ACTUALIZADO: ahora_() }); };
  var mover = function (r, iso) { cambios.push('«' + r['TÍTULO'] + '» ' + diaDe_(celdaIso_(r.FECHA)).slice(0, 3).toLowerCase() + ' → ' + diaDe_(iso).slice(0, 3).toLowerCase() + ' (día duro de Fabrik)'); r.FECHA = isoAFecha(iso); if (!sim) actualizarFila_(HOJAS.PLAN, r._fila, { FECHA: r.FECHA, 'DÍA': diaDe_(iso), ACTUALIZADO: ahora_() }); };
  FL.dias.filter(function (d) { return d.iso >= hoy; }).forEach(function (d) {
    var deHoy = semana.filter(function (r) { return celdaIso_(r.FECHA) === d.iso && tocable(r); });
    if (d.flujo === 'descanso') { deHoy.forEach(function (r) { sinHueco(r, d.soloFab ? 'día solo Fabrik' : 'día de descanso'); }); return; }
    if (d.flujo !== 'duro') deHoy.filter(alto).forEach(function (r) {
      var mn = dsNum_(r.MIN, 0) + 2, des = FL.dias.filter(function (x) { return x.iso >= hoy && x.iso !== d.iso && x.flujo === 'duro' && (infEsMotor_(r) || (!altoEn(x.iso) && minDia(x.iso) + mn <= flujoTope_('duro'))); })[0];
      if (des) mover(r, des.iso); else sinHueco(r, 'día tranquilo de Fabrik y ningún día duro con sitio');
    });
    var tope = flujoTope_(d.flujo);
    semana.filter(function (r) { return celdaIso_(r.FECHA) === d.iso && tocable(r) && !infEsMotor_(r) && !infEsClase_(r); })
      .sort(function (a, b) { return flujoRango_(a) - flujoRango_(b); })
      .forEach(function (r) { if (minDia(d.iso) > tope) sinHueco(r, 'pasa de ' + tope + '′ ese día'); });
  });
  if (!sim && cambios.length) MEMO = null;
  return cambios.length ? 'Reajuste a Fabrik: ' + cambios.join(' · ') : 'Reajuste a Fabrik: todo encaja (' + flujoTexto_(FL) + ')';
}
function reajustarAFabrik() { return conSalud_('reajustarAFabrik', function () { return flujoReajuste_(); }); }
var motorDiarioSinV057_ = motorDiario_sin_;
motorDiario_sin_ = function () {
  var r; try { r = flujoReajuste_(); Logger.log(r); } catch (e) { r = 'Reajuste FALLO ' + e; }
  var m = motorDiarioSinV057_.apply(this, arguments);
  return (m ? m + ' · ' : '') + r;
};
function menuReajustarFabrik() { var r = reajustarAFabrik(); try { SpreadsheetApp.getUi().alert(String(r).slice(0, 1500)); } catch (e) {} return r; }
