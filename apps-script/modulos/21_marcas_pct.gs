// ===================== v0.36 · MARCAS VIGENTES, % POR BLOQUE Y % PROPUESTO POR LA IA =====================
/*
 * 1 · RM vigente (BIBLIA §1, regla de Pablo): de cada movimiento manda la marca MÁS RECIENTE (por fecha; a igualdad de fecha, la última fila).
 *     El histórico se sigue enseñando, pero el RM con el que se calculan los % es el último.
 *     · Las filas sin fecha o copiadas del perfil ATLETAS («sin fecha de logro») quedan por debajo de cualquier marca fechada.
 *     · Nombres unificados: mayúsculas, sin tildes ni espacios sobrantes; SQUAT/FULL SNATCH = SNATCH, SQUAT/FULL CLEAN = CLEAN, C&J = CLEAN & JERK.
 *     · Solo 1RM en kg (un 3RM/5RM, un tiempo o una distancia no son un 1RM).
 * 2 · «APP · % BLOQUE» (oculta, en el libro de la app): por bloque (CLAVE = fecha|id del bloque) el movimiento elegido para el %
 *     y la decisión sobre el % de la IA. Sobrevive a recargas y se ve igual en todos los dispositivos.
 * 3 · «MOTOR · % IA» (libro Motor): cada propuesta con su cálculo (fecha, bloque, movimiento, % Gabi, % IA, factores, decisión).
 *     Fabrik manda: el texto de Gabi nunca se cambia; la app solo añade la sugerencia.
 */
HOJAS.PCT_BLOQUE = 'APP · % BLOQUE';
HOJAS.PCT_IA = 'MOTOR · % IA';
ESQUEMA[HOJAS.PCT_BLOQUE] = { cab: ['CLAVE', 'FECHA', 'BLOQUE', 'MOVIMIENTO', 'PCT_GABI', 'PCT_IA', 'DECISIÓN', 'ACTUALIZADO'], anchos: [200, 95, 220, 160, 70, 70, 90, 120] };
ESQ_BD_[HOJAS.PCT_IA] = { cab: ['FECHA', 'CLAVE', 'BLOQUE', 'MOVIMIENTO', 'RM (kg)', '% GABI', '% IA', 'AJUSTE', 'FASE', 'FACTORES', 'POR QUÉ', 'DECISIÓN', 'CALCULADO'],
  anchos: [95, 200, 220, 140, 70, 70, 70, 70, 110, 420, 320, 90, 120], fechas: ['FECHA'], color: '#dc2626' };
if (typeof SOLO_LECTURA_ !== 'undefined' && SOLO_LECTURA_.indexOf('pct_ia') < 0) SOLO_LECTURA_.push('pct_ia');   // escribe solo en el Motor: no invalida la semana

// ---------- 1 · marcas vigentes ----------
var ALIAS_MARCA_ = [[/^(?:SQUAT|FULL)\s+SNATCH$/, 'SNATCH'], [/^(?:SQUAT|FULL)\s+CLEAN$/, 'CLEAN'], [/^(?:C\s*&\s*J|C\s*Y\s*J|CLEAN\s+AND\s+JERK|CLEAN\s+Y\s+JERK)$/, 'CLEAN & JERK'],
  [/^ARRANCADA$/, 'SNATCH'], [/^CARGADA$/, 'CLEAN'], [/^(?:JERK PARTIDO|ENVION PARTIDO)$/, 'SPLIT JERK']];
function normMov_(s) {
  var n = norm(s).replace(/\s+/g, ' ').trim();
  for (var i = 0; i < ALIAS_MARCA_.length; i++) if (ALIAS_MARCA_[i][0].test(n)) return ALIAS_MARCA_[i][1];
  return n;
}
/** ¿Es un 1RM en kilos? (mismo filtro que tenía rmDe_ en v0.33.2). */
function esRmKg_(r) {
  var v = parseFloat(String(r.VALOR || '').replace(',', '.')), u = norm(r.UNIDAD).trim(), t = norm(r.TIPO).trim();
  if (!(v > 0) || /LB/.test(u) || /TIEMPO|REPS|SEG|MIN|CAL|DISTANCIA/.test(u + ' ' + t) || /^[35]\s*RM$/.test(t) || /^K?M$/.test(u)) return 0;
  return v;
}
/** Orden de vigencia de una fila: [fechada (1/0), iso, fila]. Las copias del perfil ATLETAS sin fecha de logro cuentan como sin fecha. */
function rangoMarca_(r) {
  var iso = celdaIso_(r.FECHA) || '', sinLogro = /SIN FECHA DE LOGRO/.test(norm(r.NOTAS));
  return [iso && !sinLogro ? 1 : 0, iso, Number(r._fila) || 0];
}
function masNueva_(a, b) { for (var i = 0; i < 3; i++) { if (a[i] > b[i]) return true; if (a[i] < b[i]) return false; } return false; }
/** { MOVIMIENTO: { kg, fecha, fila, max, n } } con la marca más reciente de cada movimiento (1RM en kg). */
function marcasVigentes_(filas) {
  var out = {};
  (filas || []).forEach(function (r) {
    var v = esRmKg_(r); if (!v || !r.MOVIMIENTO) return;
    var k = normMov_(r.MOVIMIENTO), rg = rangoMarca_(r), e = out[k];
    if (!e) e = out[k] = { kg: v, fecha: rg[1], fila: rg[2], max: v, n: 0, _rg: rg };
    else if (masNueva_(rg, e._rg)) { e.kg = v; e.fecha = rg[1]; e.fila = rg[2]; e._rg = rg; }
    e.max = Math.max(e.max, v); e.n++;
  });
  Object.keys(out).forEach(function (k) { delete out[k]._rg; });
  return out;
}
/** RM vigente de un movimiento: nombre exacto (unificado); si no hay, el nombre más corto que lo contenga (SNATCH no coge POWER SNATCH si existe SNATCH). */
function rmVigente_(nombre, vig) {
  var q = normMov_(nombre); if (!q) return 0;
  if (vig[q]) return vig[q].kg;
  var ks = Object.keys(vig).filter(function (k) { return k.indexOf(q) >= 0; }).sort(function (a, b) { return a.length - b.length; });
  return ks.length ? vig[ks[0]].kg : 0;
}

// ---------- 2 · movimiento del % por bloque ----------
function hojaPctBloque_() { return gabiHoja_(HOJAS.PCT_BLOQUE); }
function listaPctBloque_() { try { if (!miLibro_().getSheetByName(HOJAS.PCT_BLOQUE)) return []; return listar_(HOJAS.PCT_BLOQUE); } catch (e) { return []; } }
/** Guarda (o actualiza) la fila del bloque. o: { clave, fecha, bloque, movimiento?, pctGabi?, pctIa?, decision? }. «movimiento: ''» vuelve al automático. */
function guardarPctBloque_(o) {
  var clave = String(o.clave || '').slice(0, 200); if (!clave) throw new Error('falta_clave');
  hojaPctBloque_(); MEMO = null;
  var ya = listar_(HOJAS.PCT_BLOQUE).filter(function (r) { return r.CLAVE === clave; })[0], c = { ACTUALIZADO: ahora_() };
  if (o.movimiento !== undefined) c.MOVIMIENTO = o.movimiento ? normMov_(o.movimiento).slice(0, 60) : '';
  if (o.pctGabi !== undefined) c.PCT_GABI = String(o.pctGabi);
  if (o.pctIa !== undefined) c.PCT_IA = String(o.pctIa);
  if (o.decision !== undefined) c['DECISIÓN'] = /^(IA|GABI)$/.test(o.decision) ? o.decision : '';
  if (ya) actualizarFila_(HOJAS.PCT_BLOQUE, ya._fila, c);
  else anadirFila_(HOJAS.PCT_BLOQUE, Object.assign({ CLAVE: clave, FECHA: o.fecha ? isoAFecha(isoOk_(o.fecha) || hoyIso_()) : '', BLOQUE: String(o.bloque || '').slice(0, 120) }, c));
  MEMO = null;
  return listaPctBloque_();
}

// ---------- 3 · % propuesto por la IA ----------
/**
 * Regla simple y explicable (pura: sin hojas). e = {
 *   pctGabi, rpeObj, fase, ultimos: [{ fecha, rpe, resultado, fallo }] (más reciente primero, mismo movimiento),
 *   duroAyer, duroManana, semaforo ('Verde'|'Ámbar'|'Rojo'|''), srpe: { semana, media } }
 * Devuelve { pctIa, ajuste, factores: [{ f, d, txt }], porque }.
 *   · último top set ≥1 RPE por encima de lo previsto, fallo o «No salió» → −5
 *   · último RPE ≤ objetivo − 1, completado y sin fallo → +2,5 (en realización no se sube: se respeta a Gabi)
 *   · ayer Z6–Z8 / sesión dura → −2,5 · semáforo de hoy Ámbar −2,5 / Rojo −5
 *   · sRPE de la semana >15 % sobre la media → −2,5 (>30 % → −5)
 *   · mañana sesión dura y % ≥85 → −2,5 (cuidar el SNC)
 *   · total entre −10 y +5; % IA redondeado a 0,5
 */
function propuestaPctIA_(e) {
  var g = Number(e.pctGabi) || 0, obj = Number(e.rpeObj) || 8, F = [];
  var u = (e.ultimos || [])[0];
  if (u) {
    var r = Number(u.rpe) || 0, mal = !!u.fallo || /NO SALIO|NO SALIÓ/.test(norm(u.resultado));
    var cuando = u.fecha ? isoAFecha(u.fecha).slice(0, 5) : 'la última vez';
    if (mal || (r && r >= obj + 1)) F.push({ f: 'ultimo', d: -5, txt: (mal ? 'el ' + cuando + ' no salió' : 'el ' + cuando + ' RPE ' + r + ' (objetivo ' + obj + ')') });
    else if (r && r <= obj - 1 && !/MEDIAS/.test(norm(u.resultado))) F.push({ f: 'ultimo', d: 2.5, txt: 'el ' + cuando + ' RPE ' + r + ' sin fallo (objetivo ' + obj + ')' });
  }
  if (e.duroAyer) F.push({ f: 'snc_ayer', d: -2.5, txt: 'ayer ' + (e.duroAyerTxt || 'Z6–Z8') });
  var sem = norm(e.semaforo);
  if (/ROJO/.test(sem)) F.push({ f: 'semaforo', d: -5, txt: 'semáforo rojo hoy' });
  else if (/AMBAR/.test(sem)) F.push({ f: 'semaforo', d: -2.5, txt: 'semáforo ámbar hoy' });
  var s = e.srpe || {};
  if (s.media > 0 && s.semana > 0) {
    var x = s.semana / s.media - 1;
    if (x > 0.3) F.push({ f: 'srpe', d: -5, txt: 'carga de la semana +' + Math.round(x * 100) + ' % sobre tu media' });
    else if (x > 0.15) F.push({ f: 'srpe', d: -2.5, txt: 'carga de la semana +' + Math.round(x * 100) + ' % sobre tu media' });
  }
  if (e.duroManana && g >= 85) F.push({ f: 'snc_manana', d: -2.5, txt: 'mañana ' + (e.duroMananaTxt || 'sesión dura') });
  var fase = norm(e.fase);
  if (/REALIZ/.test(fase)) F.forEach(function (x) { if (x.d > 0) { x.d = 0; x.txt += ' · en realización no se sube'; } });
  var aj = F.reduce(function (a, x) { return a + x.d; }, 0);
  aj = Math.max(-10, Math.min(5, aj));
  var pia = g ? Math.round((g + aj) * 2) / 2 : 0;
  var activos = F.filter(function (x) { return x.d; });
  return { pctIa: pia, ajuste: aj, factores: F, porque: activos.length ? activos.map(function (x) { return x.txt; }).join(' · ') : 'sin motivos para cambiar el % de Gabi' };
}
/** sRPE (RPE × min) de APP · REGISTRO: lo de esta semana hasta ayer y la media de las 4 anteriores en el mismo tramo. Sin minutos, 45′. */
function srpeSemana_(reg, iso) {
  var lu = lunesDe_(iso), dias = Math.round((Date.parse(iso) - Date.parse(lu)) / 864e5);   // días ya pasados de la semana
  if (dias <= 0) return { semana: 0, media: 0 };
  var suma = function (desde, hasta) { return reg.reduce(function (a, r) { var f = celdaIso_(r.FECHA), rpe = parseFloat(String(r.RPE).replace(',', '.')); if (!f || f < desde || f >= hasta || !(rpe > 0)) return a; return a + rpe * (parseFloat(r.MIN_REAL) || 45); }, 0); };
  var act = suma(lu, iso), prev = [];
  for (var k = 1; k <= 4; k++) { var l = sumarDias(lu, -7 * k), v = suma(l, sumarDias(l, dias)); if (v > 0) prev.push(v); }
  return { semana: act, media: prev.length ? prev.reduce(function (a, b) { return a + b; }, 0) / prev.length : 0 };
}
var RE_DURO_ = /Z6|Z7|Z8|POTENCIA|\bP[1-4]\b|SPRINT|RSA|TEST|COMPETI/;
/** ¿Hay una sesión dura ese día? (APP · PLAN: origen Z6–Z8, códigos R0x o títulos de potencia; o RPE ≥9 registrado). */
function duroEnDia_(plan, reg, iso) {
  var p = plan.filter(function (r) { return celdaIso_(r.FECHA) === iso && !/NO HACER|CANCELADO|SUSTITUIDO/.test(norm(r.ESTADO)) && (RE_DURO_.test(norm(r.ORIGEN + ' ' + r['TÍTULO'] + ' ' + r.BLOQUE)) || /\bR0[1-4]\b/.test(r['CÓDIGOS'] || '')); })[0];
  if (p) return String(p['TÍTULO'] || p.BLOQUE || 'Z6–Z8').slice(0, 40);
  var r9 = reg.filter(function (r) { return celdaIso_(r.FECHA) === iso && parseFloat(String(r.RPE).replace(',', '.')) >= 9; })[0];
  return r9 ? 'RPE ' + r9.RPE + ' en ' + String(r9.BLOQUE || '').slice(0, 30) : '';
}
/** Últimos registros (antes de iso) de bloques del mismo movimiento, más reciente primero. */
function ultimosMov_(reg, mov, iso) {
  var q = normMov_(mov); if (!q) return [];
  return reg.filter(function (r) { var f = celdaIso_(r.FECHA); return f && f < iso && normMov_(r.BLOQUE).indexOf(q) >= 0; })
    .sort(function (a, b) { var fa = celdaIso_(a.FECHA), fb = celdaIso_(b.FECHA); return fa < fb ? 1 : fa > fb ? -1 : b._fila - a._fila; })
    .slice(0, 3).map(function (r) { return { fecha: celdaIso_(r.FECHA), rpe: parseFloat(String(r.RPE).replace(',', '.')) || 0, resultado: r.RESULTADO || '', fallo: /FALL/.test(norm(r.FEEDBACK + ' ' + r.NOTAS)) }; });
}
/** API «pct_ia»: bloques = [{ clave, fecha, bloque, movimiento, pctGabi, rpeObj }], fase. Calcula, guarda en MOTOR · % IA y devuelve las propuestas. */
function pctIaApi_(body) {
  var bl = (body.bloques || []).slice(0, 20), reg = listar_(HOJAS.REGISTRO), plan = listar_(HOJAS.PLAN), vig = marcasVigentes_(listar_(HOJAS.MARCAS));
  var chq = []; try { chq = listar_(HOJAS.CHEQUEO); } catch (e) {}
  var dec = {}; listaPctBloque_().forEach(function (r) { dec[r.CLAVE] = r['DECISIÓN'] || ''; });
  var out = bl.map(function (b) {
    var iso = isoOk_(b.fecha) || hoyIso_(), mov = normMov_(b.movimiento), srpe = srpeSemana_(reg, iso);
    var sem = chq.filter(function (c) { return celdaIso_(c.FECHA) === iso; }).map(function (c) { return c['SEMÁFORO'] || ''; }).pop() || '';
    var ayer = duroEnDia_(plan, reg, sumarDias(iso, -1)), man = duroEnDia_(plan, reg, sumarDias(iso, 1));
    var ult = ultimosMov_(reg, mov, iso);
    if (ult[0] && ult[0].fecha === sumarDias(iso, -1) && /^RPE /.test(ayer)) ayer = '';   // ayer fue ese mismo bloque: no se cuenta dos veces
    var e = { pctGabi: Number(b.pctGabi) || 0, rpeObj: Number(b.rpeObj) || 8, fase: String(body.fase || b.fase || ''), ultimos: ult,
      duroAyer: !!ayer, duroAyerTxt: ayer, duroManana: !!man, duroMananaTxt: man, semaforo: sem, srpe: srpe };
    var p = propuestaPctIA_(e);
    return { clave: String(b.clave || ''), fecha: iso, bloque: String(b.bloque || ''), movimiento: mov, rm: rmVigente_(mov, vig), pctGabi: e.pctGabi, pctIa: p.pctIa, ajuste: p.ajuste,
      factores: p.factores, porque: p.porque, fase: e.fase, decision: dec[String(b.clave || '')] || '' };
  });
  try { registrarPctIa_(out); } catch (eM) { Logger.log('MOTOR · % IA: ' + eM); }
  return out;
}
/** Una fila por FECHA + CLAVE en MOTOR · % IA (se actualiza si cambia el cálculo; la decisión no se pierde). */
function registrarPctIa_(lista, soloDecision) {
  if (!lista.length) return;
  bloqueo_(function () {
    var sh = hojaMotorUso_(HOJAS.PCT_IA), cab = cabeceras_(sh); MEMO = null;
    var ya = {}; listar_(HOJAS.PCT_IA).forEach(function (r) { ya[celdaIso_(r.FECHA) + '|' + r.CLAVE] = r; });
    lista.forEach(function (p) {
      var k = p.fecha + '|' + p.clave, r = ya[k];
      var o = soloDecision ? { 'DECISIÓN': p.decision, CALCULADO: ahora_() } : { FECHA: isoAFecha(p.fecha), CLAVE: p.clave, BLOQUE: p.bloque.slice(0, 120), MOVIMIENTO: p.movimiento, 'RM (kg)': p.rm || '',
        '% GABI': p.pctGabi, '% IA': p.pctIa, AJUSTE: p.ajuste, FASE: p.fase, FACTORES: p.factores.map(function (x) { return x.f + ' ' + (x.d > 0 ? '+' : '') + x.d + ' (' + x.txt + ')'; }).join(' · ') || '—',
        'POR QUÉ': p.porque, 'DECISIÓN': p.decision || '', CALCULADO: ahora_() };
      if (r) {
        if (!soloDecision && String(r['% IA']).replace(',', '.') == String(p.pctIa) && String(r['% GABI']).replace(',', '.') == String(p.pctGabi)) return;   // sin cambios
        actualizarFila_(HOJAS.PCT_IA, r._fila, o);
      } else if (!soloDecision) sh.getRange(Math.max(1, sh.getLastRow()) + 1, 1, 1, cab.length).setValues([filaDe_(cab, o)]);
    });
  });
  MEMO = null;
}
/** API «pct_decision»: { clave, fecha, bloque, decision: 'IA'|'GABI'|'', pctIa, pctGabi }. */
function pctDecisionApi_(body) {
  var l = guardarPctBloque_({ clave: body.clave, fecha: body.fecha, bloque: body.bloque, decision: body.decision || '', pctIa: body.pctIa, pctGabi: body.pctGabi });
  try { registrarPctIa_([{ fecha: isoOk_(body.fecha) || hoyIso_(), clave: String(body.clave), decision: body.decision || '' }], true); } catch (e) { Logger.log('MOTOR · % IA decisión: ' + e); }
  return l;
}
/** Para «configurar»: crea las dos pestañas. */
function prepararPct_() {
  hojaPctBloque_(); hojaMotorUso_(HOJAS.PCT_IA);
  return 'pestañas «' + HOJAS.PCT_BLOQUE + '» (oculta) y «' + HOJAS.PCT_IA + '» (Motor) listas';
}
