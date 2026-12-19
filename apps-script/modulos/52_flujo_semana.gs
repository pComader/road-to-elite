// ===================== v0.57.0 · FLUJO DE LA SEMANA SEGÚN EL ESFUERZO DE FABRIK (Pablo 19/12/2026) =====================
/**
 * Pablo 19/12/2026: «Mide muy bien cómo fluctúa el esfuerzo a lo largo de la semana en Fabrik y adapta los accesorios
 * y extras para fluir en la semana y respetar días más suaves que permitan aprovechar las sesiones más duras. El día de
 * descanso (normalmente domingo si no hay que compensar nada) se respeta o, como mucho, Z2 muy suave de recuperación.
 * El jueves, que Gabi marca como día de transición Z2, es el día de ergómetros Z2 y estímulos SS y S que, aunque se
 * trabajen con fatiga, no sobrecarguen el día.»
 *
 * 1. Perfil de cada día con lo que programa Gabi (solo Fabrik): minutos × RPE del día de Fabrik, +10 si hay barra
 *    ≥85 % o «HEAVY», +8 si el metcon es RPE ≥8. Tipos: descanso · transición (Fabrik Z2/skills sin pesado) ·
 *    duro (los más altos, ≥75 % del máximo) · suave (≤50 %) · medio.
 * 2. Descanso: domingo, o el día de APP · SEMANAS › DESCANSO; si Fabrik cae en domingo, el último día sin Fabrik.
 *    Nada automático. Z2 muy suave solo si la pones tú (o APP · CONFIG › domingo_compensar = ese domingo).
 * 3. Jueves de transición: ergo Z2 y SS/S de bajo coste (HSPU estricto, RMU técnica, pino, gimnásticos en fatiga a
 *    RPE ≤7, transferencia de potencia). Fuera Z6–Z8, calidad de carrera, haltero pesado, pliometría y sandbag pesado.
 * 4. Días duros de Fabrik: no reciben extras intensos y penalizan los de fatiga alta; la víspera del día más duro
 *    tampoco. Los días suaves y medios son los que se cargan.
 * 5. Microbloques de día fijo: el haltero técnico (MB5) sale del jueves al día medio más ligero; el P1–P4 del jueves
 *    (MB6) se quita (el P de la semana es el integrado del sábado, que hereda la variante de barra); el ergo Z2 va al
 *    jueves por la mañana; la larga Z2 nunca en el día de descanso; lo del domingo se recoloca o cae.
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
  return FL.dias.map(function (d) { return diaDe_(d.iso).slice(0, 3) + ' ' + N[d.flujo] + (d.fab ? ' (' + d.score + ')' : ''); }).join(' · ');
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

// --- huecos: según el tipo de día ---
var puntuarHuecosV057_ = puntuarHuecos_;
puntuarHuecos_ = function (cand, ctx, todo) {
  var out = puntuarHuecosV057_(cand, ctx, todo);
  try {
    var por = {}; (ctx.dias || []).forEach(function (d) { por[d.iso] = d; });
    var cods = cand.codigos || [], alto = !!cand.duro || cods.some(function (c) { return FLUJO_ALTO_.test(c); }), fat = cods.some(function (c) { return FLUJO_FATIGA_.test(c); });
    var z2 = cods.length && cods.every(function (c) { return /^W0[1-3]$/.test(c); });
    out = out.filter(function (h) {
      var d = por[h.iso]; if (!d || !d.flujo) return true;
      if (d.flujo === 'transicion') {
        if (alto) { if (!todo) return false; h.puntos += 12; h.choques.push('jueves de transición Z2: nada intenso ni pesado'); }
        else { h.puntos -= z2 ? 4 : 3; h.motivos.push('jueves de transición: ' + (z2 ? 'ergo/Z2 de recuperación' : 'SS/S de bajo coste sin sobrecargar')); }
      } else if (d.flujo === 'duro') {
        if (alto) { h.puntos += 8; h.choques.push('Fabrik ya es duro ese día (' + d.cargaFab + ')'); }
        else if (fat) { h.puntos += 4; h.choques.push('día duro de Fabrik: mejor sin fatiga extra'); }
      } else if ((d.flujo === 'suave' || d.flujo === 'medio' || d.flujo === 'libre') && (alto || fat)) { h.puntos -= 1; h.motivos.push('día ' + d.flujo + ' de Fabrik: aquí sí cabe carga'); }
      if (d.vispera && (alto || fat)) { h.puntos += 5; h.choques.push('víspera del día más duro de Fabrik'); }
      return true;
    });
    out.sort(function (a, b) { return a.puntos - b.puntos || (a.iso < b.iso ? -1 : 1); });
  } catch (e) { Logger.log('Flujo huecos: ' + e); }
  return out;
};

// --- microbloques de día fijo ---
var mbConstruirSemanaV057_ = mbConstruirSemana_;
mbConstruirSemana_ = function (E) {
  var guard = [], set = function (o, k, v) { guard.push([o, k, o[k]]); o[k] = v; };
  try {
    var FL = flujoSemana_(E.lunes), D = FL.dias, restI = D.filter(function (d) { return d.flujo === 'descanso'; }).map(function (d) { return d.i; });
    var trans = D.filter(function (d) { return d.flujo === 'transicion'; }).map(function (d) { return d.i; })[0];
    var medio = D.filter(function (d) { return d.fab && /^(suave|medio)$/.test(d.flujo) && !d.vispera; }).sort(function (a, b) { return a.score - b.score; }).map(function (d) { return d.i; })[0];
    var libreDe = function (pref) { for (var k = 0; k < pref.length; k++) if (restI.indexOf(pref[k]) < 0) return pref[k]; return null; };
    MICROBLOQUES_.forEach(function (MB) {
      MB.partes.forEach(function (P) {
        if (P.desde21 && restI.indexOf(P.desde21.dia) >= 0) { var nd = libreDe([2, 4, 5]); if (nd != null) set(P.desde21, 'dia', nd); }   // la larga Z2 nunca en el descanso
        if (MB.mb === 'MB1' && P.etiqueta === 'ergo Z2' && trans != null) set(P, 'dia', trans);          // ergo Z2 → jueves de transición
        if (trans != null && P.dia === trans && (MB.mb === 'MB5' || MB.mb === 'MB6')) {
          if (MB.mb === 'MB5' && medio != null) set(P, 'dia', medio);                                    // haltero técnico → día medio más ligero
          else set(P, 'dia', restI.length ? restI[0] : 6);                                               // P1–P4 del jueves: fuera (cae en el descanso y no se coloca)
        }
        if (restI.indexOf(P.dia) >= 0 && MB.mb === 'MB2' && trans != null) set(P, 'dia', trans);         // pino dinámico del domingo → jueves
      });
    });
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
    var quitar = d.flujo === 'descanso' ? 'día de descanso' : d.flujo === 'transicion' && alto ? 'jueves de transición' : '';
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
  try { var c = leerConfig_(); if (c.domingo_compensar == null) ponerConfig_('domingo_compensar', '', 'v0.57 · Domingos (dd/mm/aaaa) en los que sí se programan extras porque hay que compensar algo. Por defecto el domingo es descanso (como mucho Z2 muy suave que pongas tú).'); } catch (e) { Logger.log('Flujo v0.57: ' + e); }
  return 'v0.57 · flujo de la semana según el esfuerzo de Fabrik · descanso limpio · jueves de transición Z2 + SS/S';
}
