// ===================== v0.45 · RELACIÓN «Training Coverage» (pestaña carrera) ↔ APP · CARRERA (Pablo, 07/12/2026) =====================
/*
 * Qué estaba roto (leído en el Sheet el 07/12):
 *  1 · La pestaña «carrera» (plan de 14 semanas) tiene «MIS DATOS · rellenar», «SENSACIONES · rellenar» y «Siguiente revisión», pero
 *      nada las rellenaba: todas en «PENDIENTE DE DATOS», también la calidad del 13/11 que sí está en APP · CARRERA (Garmin).
 *  2 · Las carreras de Garmin/Strava entraban en APP · CARRERA sin SESIÓN y sin feedback; el RPE y el resultado que apuntas en el bloque
 *      (APP · REGISTRO) no se cruzaban con su fila de carrera, así que el ajuste de la semana siguiente (ajusteCarrera_) veía siempre
 *      «falta tu feedback» y repetía la dosis.
 *  3 · Una carrera registrada desde la app sin TIPO quedaba fuera del análisis y del ajuste (todo se filtra por TIPO).
 *  4 · guardarCarrera_ emparejaba con la fila de Garmin por el TEXTO de la fecha («4/12/2026» ≠ «04/12/2026»): podía duplicar.
 * Arreglo: carreraEnriquecer_ (SESIÓN, TIPO y feedback del registro, sin escribir) para el análisis y el ajuste; guardarCarrera_ y
 * Garmin/Strava rellenan SESIÓN/TIPO desde el bloque; y carreraVolcarPlan_ escribe en la pestaña «carrera» los datos, sensaciones y
 * la revisión de cada sesión (solo celdas vacías, «PENDIENTE DE DATOS» o escritas antes por la app, marcadas con 📲).
 * Las sesiones de carrera del plan que pasaron sin registro cuentan como hechas (regla del 07/12) y se apuntan como tales.
 */
var CAR_MARCA_ = '📲 ';
/** Tipo de carrera de un bloque del plan (mismo criterio que Garmin/Strava). */
function carTipoDe_(p) { try { return v29TipoCarrera_(p); } catch (e) { return ''; } }
/** Filas de APP · CARRERA con SESIÓN, TIPO y feedback completados desde el bloque del plan y su registro (no escribe nada). */
function carreraEnriquecer_(filas, plan, reg) {
  var porId = {}, regPor = {};
  try { (plan || listar_(HOJAS.PLAN)).forEach(function (r) { porId[r.ID] = r; }); } catch (e) {}
  try { (reg || listar_(HOJAS.REGISTRO)).forEach(function (x) { if (x.ID_PLAN) regPor[x.ID_PLAN + '|' + celdaIso_(x.FECHA)] = x; }); } catch (e) {}
  return (filas || []).map(function (r) {
    var o = Object.assign({}, r), p = porId[r.ID_PLAN], g = r.ID_PLAN ? regPor[r.ID_PLAN + '|' + celdaIso_(r.FECHA)] || null : null;
    if (p && !String(o['SESIÓN'] || '').trim()) o['SESIÓN'] = p['TÍTULO'] || p.BLOQUE || '';
    if (p && !String(o.TIPO || '').trim()) o.TIPO = carTipoDe_(p);
    if (g) {
      if (!String(o.RPE || '').trim() && String(g.RPE || '').trim()) o.RPE = g.RPE;
      if (!String(o.MARGEN || '').trim() && /^No sali/i.test(g.RESULTADO || '')) o.MARGEN = 'Me pasé (No salió)';
      if (!String(o['PARCIALES CUMPLIDOS'] || '').trim() && /^(No sali|A medias)/i.test(g.RESULTADO || '')) o['PARCIALES CUMPLIDOS'] = /^No/i.test(g.RESULTADO) ? 'No' : 'Parcial';
      if (!String(o.SENSACIONES || '').trim() && String(g.FEEDBACK || g.NOTAS || '').trim()) o.SENSACIONES = String(g.FEEDBACK || g.NOTAS).slice(0, 300);
      o._reg = g;
    }
    return o;
  });
}
/** Clave de la sesión en la pestaña «carrera» a partir del texto de la columna Sesión. */
function carClaveSesion_(t) {
  var n = norm(t);
  if (/^TEST|CALIDAD/.test(n)) return 'calidad';
  if (/Z2.*LARGA/.test(n)) return 'larga';
  if (/Z2/.test(n)) return 'corta';
  if (/^ERG/.test(n)) return 'erg';
  if (/^POTENCIA|Z6|Z8/.test(n)) return 'potencia';
  if (/^SPRINT/.test(n)) return 'sprint';
  if (/RECUPERACI/.test(n)) return 'rec';
  return '';
}
/** Clave de una carrera registrada (TIPO, o el bloque del plan). */
function carClaveRun_(r) {
  var t = norm(r.TIPO || '');
  if (/Z4|Z5|TEST/.test(t)) return 'calidad';
  if (/Z6|Z8/.test(t)) return 'potencia';
  if (/LARGA/.test(t)) return 'larga';
  if (/RECUPER/.test(t)) return 'rec';
  if (/^Z2/.test(t)) return segundos_(r.TIEMPO) >= 50 * 60 ? 'larga' : 'corta';
  return carClaveSesion_(r['SESIÓN'] || '');
}
/** Semanas de la pestaña «carrera»: [{ n, fila, lunes, sesiones: [{ fila, sesion, clave, datos, sens, rev }] }]. */
function carPlanSemanas_(g) {
  var ini = (String(g[1] && g[1][0]).match(/(\d{1,2})\s+([A-Z]{3})\s+(\d{4})/i) || []);
  var MES = { ENE: 1, FEB: 2, MAR: 3, ABR: 4, MAY: 5, JUN: 6, JUL: 7, AGO: 8, SEP: 9, OCT: 10, NOV: 11, DIC: 12 };
  if (!ini[1]) return [];
  var base = lunesDe_(ini[3] + '-' + ('0' + MES[norm(ini[2])]).slice(-2) + '-' + ('0' + ini[1]).slice(-2)), out = [], act = null;
  g.forEach(function (r, i) {
    var t = String(r[0] || '').trim(), m = t.match(/^(\d{2})\s*·/);
    if (m) { act = { n: +m[1], fila: i + 1, lunes: sumarDias(base, (+m[1] - 1) * 7), sesiones: [] }; out.push(act); return; }
    if (!act || !t || r.slice(1).every(function (c) { return !String(c).trim(); })) return;   // títulos y notas (una sola columna) no son sesiones
    act.sesiones.push({ fila: i + 1, sesion: t, clave: carClaveSesion_(t), datos: String(r[4] || ''), sens: String(r[5] || ''), rev: String(r[6] || '') });
  });
  return out;
}
function carLibre_(v) { v = String(v || '').trim(); return !v || /^PENDIENTE DE DATOS$/i.test(v) || v.indexOf(CAR_MARCA_.trim()) === 0; }
function carDatosTxt_(r) {
  return [ccDia_(celdaIso_(r.FECHA)), r['DISTANCIA (km)'] ? String(r['DISTANCIA (km)']).replace('.', ',') + ' km' : '', r.TIEMPO ? String(r.TIEMPO) : '', r['RITMO MEDIO (/km)'] ? r['RITMO MEDIO (/km)'] + '/km' : '',
    r['FC MEDIA'] ? 'FC ' + r['FC MEDIA'] + (r['FC MÁX'] ? '/' + r['FC MÁX'] : '') : '', r['SERIES (tiempos)'] ? 'series ' + r['SERIES (tiempos)'] : '', r['PARCIALES CUMPLIDOS'] ? 'parciales ' + String(r['PARCIALES CUMPLIDOS']).toLowerCase() : '',
    r['TEMPERATURA (°C)'] ? r['TEMPERATURA (°C)'] + ' °C' : ''].filter(Boolean).join(' · ');
}
function carSensTxt_(r) {
  var t = [r.RPE ? 'RPE ' + r.RPE : '', r.PIERNAS ? 'piernas ' + String(r.PIERNAS).toLowerCase() : '', r['RESPIRACIÓN'] ? 'respiración ' + String(r['RESPIRACIÓN']).toLowerCase() : '', r.MARGEN ? 'margen: ' + String(r.MARGEN).toLowerCase() : '',
    r.SENSACIONES ? String(r.SENSACIONES).slice(0, 160) : ''].filter(Boolean).join(' · ');
  return t || 'Sin feedback: apúntalo en el bloque (' + escalaTxt_('rpe') + ', piernas, respiración y si podías más) para que la semana siguiente se ajuste';
}
/**
 * Escribe en la pestaña «carrera» (E MIS DATOS · F SENSACIONES · G Siguiente revisión) lo registrado en APP · CARRERA y las sesiones de carrera
 * del plan hechas sin datos. Rellena también SESIÓN y TIPO vacíos de APP · CARRERA desde el bloque del plan. Devuelve { celdas, sesiones, reparadas }.
 * opts.simular = no escribe (para pruebas y para enseñarlo).
 */
function carreraVolcarPlan_(opts) {
  opts = opts || {};
  var sh = miLibro_().getSheetByName('carrera'); if (!sh) return { celdas: 0, sesiones: 0, reparadas: 0, motivo: 'sin pestaña carrera' };
  var last = Math.min(Math.max(sh.getLastRow(), 1), 400), g = sh.getRange(1, 1, last, 7).getDisplayValues(), sem = carPlanSemanas_(g);
  if (!sem.length) return { celdas: 0, sesiones: 0, reparadas: 0, motivo: 'sin fecha de inicio en la fila 2' };
  var plan = listar_(HOJAS.PLAN), reg = listar_(HOJAS.REGISTRO), crudo = listar_(HOJAS.CARRERA), car = carreraEnriquecer_(crudo, plan, reg), H = hiMapa_(reg);
  // 1 · reparar SESIÓN y TIPO vacíos en APP · CARRERA (solo celdas vacías)
  var reparadas = 0;
  if (!opts.simular) crudo.forEach(function (r, i) {
    var o = {}; if (!String(r['SESIÓN'] || '').trim() && car[i]['SESIÓN']) o['SESIÓN'] = car[i]['SESIÓN']; if (!String(r.TIPO || '').trim() && car[i].TIPO) o.TIPO = car[i].TIPO;
    if (Object.keys(o).length) { actualizarFila_(HOJAS.CARRERA, r._fila, o); reparadas++; }
  });
  // 2 · qué se hizo cada semana del plan: carreras registradas + bloques de carrera hechos sin datos
  var conDatos = {}; car.forEach(function (r) { if (r.ID_PLAN) conDatos[r.ID_PLAN] = 1; });
  var hechosSin = plan.filter(function (p) { try { return v29EsPlanCarrera_(p) && !conDatos[p.ID] && hiValor_(p, H) > 0; } catch (e) { return false; } });
  var cambios = [], nSes = 0;
  sem.forEach(function (w) {
    var fin = sumarDias(w.lunes, 6), runs = car.filter(function (r) { var d = celdaIso_(r.FECHA); return d >= w.lunes && d <= fin; });
    var sinD = hechosSin.filter(function (p) { var d = celdaIso_(p.FECHA); return d >= w.lunes && d <= fin; });
    if (!runs.length && !sinD.length) return;
    var aj = {}; try { aj = ajusteCarrera_(w.lunes) || {}; } catch (e) {}
    var usados = {};
    var asignar = function (clave, item) {
      var s = w.sesiones.filter(function (x) { return x.clave === clave && !usados[x.fila]; })[0] || w.sesiones.filter(function (x) { return x.clave === clave; })[0] ||
        (clave === 'corta' ? w.sesiones.filter(function (x) { return x.clave === 'larga' && !usados[x.fila]; })[0] : null);
      if (!s) return; usados[s.fila] = 1; (s._items = s._items || []).push(item);
    };
    runs.forEach(function (r) { asignar(carClaveRun_(r), { datos: carDatosTxt_(r), sens: carSensTxt_(r), clave: carClaveRun_(r) }); });
    sinD.forEach(function (p) {
      var cs = codigosDe_(p['CÓDIGOS']), clave = cs.indexOf('W04') >= 0 ? 'calidad' : cs.indexOf('W01') >= 0 ? 'larga' : cs.indexOf('W03') >= 0 ? 'erg' : cs.indexOf('V01') >= 0 ? 'sprint' : cs.indexOf('W02') >= 0 ? 'corta' : carClaveSesion_(p['TÍTULO']);
      var g0 = reg.filter(function (x) { return x.ID_PLAN === p.ID; })[0];
      asignar(clave, { datos: ccDia_(celdaIso_(p.FECHA)) + ' · «' + (p['TÍTULO'] || '') + '» · hecho' + (H.ex[p.ID] ? '' : ' por defecto') + ' sin datos de reloj' + (g0 && g0['DATOS (parciales/vatios)'] ? ' · ' + g0['DATOS (parciales/vatios)'] : ''),
        sens: g0 && (g0.RPE || g0.FEEDBACK) ? [g0.RPE ? 'RPE ' + g0.RPE : '', g0.FEEDBACK || ''].filter(Boolean).join(' · ') : 'Sin feedback', clave: clave });
    });
    w.sesiones.forEach(function (s) {
      if (!s._items) return; nSes++;
      var k = s.clave === 'calidad' ? 'calidad' : s.clave === 'potencia' ? 'potencia' : /larga|corta/.test(s.clave) ? 'z2' : '';
      var nuevo = [CAR_MARCA_ + s._items.map(function (x) { return x.datos; }).join(' | '), CAR_MARCA_ + s._items.map(function (x) { return x.sens; }).join(' | '),
        CAR_MARCA_ + (k && aj[k] ? 'Semana siguiente: ' + aj[k] : 'Revisado: sin cambios para la semana siguiente')];
      var viejo = [s.datos, s.sens, s.rev], fila = viejo.map(function (v, j) { return carLibre_(v) ? nuevo[j].slice(0, 1500) : v; });
      if (fila.some(function (v, j) { return v !== viejo[j]; })) cambios.push({ fila: s.fila, v: fila, sesion: s.sesion, semana: w.n });
    });
  });
  if (!opts.simular && cambios.length) bloqueo_(function () { cambios.forEach(function (c) { sh.getRange(c.fila, 5, 1, 3).setValues([c.v]); }); });
  return { celdas: cambios.length * 3, sesiones: nSes, reparadas: reparadas, cambios: cambios };
}
// El análisis (tras guardar una carrera, Garmin, Strava y el domingo) también vuelca a la pestaña «carrera».
var analizarCarreraV044_ = analizarCarrera_;
analizarCarrera_ = function () {
  var res = analizarCarreraV044_();
  try { var v = carreraVolcarPlan_(); if (res) res.volcado = { celdas: v.celdas, sesiones: v.sesiones, reparadas: v.reparadas }; } catch (e) { Logger.log('Carrera → pestaña carrera: ' + e); }
  try { pintarCarreraSemanas_(); } catch (e) { Logger.log('Carrera · semanas: ' + e); }   // v0.47
  return res;
};

// ===================== v0.47 · PESTAÑA «carrera · semanas»: objetivo de la semana, PROGRAMADO vs HECHO (Pablo, 07/12/2026) =====================
/*
 * Queja: «muchos datos pero no representan los estímulos reales hechos ni los programados; información sin organización ni objetivo».
 * Nueva pestaña (se regenera entera, no toca «carrera» ni APP · CARRERA, donde sigue todo el histórico): para cada semana del mes en curso,
 * las cinco sesiones objetivo de carrera/ergo/Z6–Z8, lo PROGRAMADO (APP · PLAN, estado PROGRAMADO), lo HECHO (registro, APP · CARRERA o
 * «hecho por defecto» de 32_hecho_implicito.gs), un estado ✅/⚠️/❌ y el feedback. Debajo, el recuento del mes por zona frente a su meta.
 * Seis columnas, sin columnas vacías.
 */
var CAR_SEM_HOJA_ = 'carrera · semanas';
/** Sesiones objetivo de una semana de carrera (reglas del plan): clave → { n, etq, zona, txt, min:[mín,máx], codigos }. */
var CAR_OBJ_ = [
  { k: 'corta', etq: 'Z2 corta', zona: 'Z2', txt: '1 · 30–40′', min: [30, 40], cods: ['W02'] },
  { k: 'larga', etq: 'Z2 larga', zona: 'Z2', txt: '1 · más de 50′', min: [51, 999], cods: ['W01'] },
  { k: 'calidad', etq: 'Calidad Z4/Z5', zona: 'Z4/Z5', txt: '1 sesión', min: null, cods: ['W04', 'R02', 'R03'] },
  { k: 'erg', etq: 'Ergómetro Z2', zona: 'Z2 erg', txt: '1 · 20–40′', min: [20, 40], cods: ['W03'] },
  { k: 'z68', etq: 'Z6–Z8', zona: 'Z6–Z8', txt: '1 sesión', min: null, cods: ['R01', 'R04', 'V01'] }
];
/** Clase objetivo de un bloque del plan ('' si no es carrera, ergo ni Z6–Z8). */
function carClaseSem_(p) {
  var cs = codigosDe_(p && p['CÓDIGOS']), o = norm(p && p.ORIGEN).trim(), t = norm((p && (p['TÍTULO'] || p.BLOQUE)) || '');
  for (var i = 0; i < CAR_OBJ_.length; i++) if (CAR_OBJ_[i].cods.some(function (c) { return cs.indexOf(c) >= 0; })) return CAR_OBJ_[i].k;
  if (/Z6/.test(o)) return 'z68';
  if (o === 'CARRERA') {
    var c = carClaveSesion_(p['TÍTULO'] || p.BLOQUE || '');
    if (c === 'potencia' || c === 'sprint') return 'z68';
    if (c === 'calidad' || c === 'larga' || c === 'corta' || c === 'erg') return c;
    if (c === 'rec') return '';
    return (parseFloat(p.MIN) || 0) >= 50 ? 'larga' : 'corta';
  }
  return '';
}
function carCorto_(t) { t = String(t || '').replace(/^EXTRA\s*·\s*/i, '').trim(); return t.length > 34 ? t.slice(0, 33) + '…' : t; }
function carFeedbackTxt_(g, c) {
  var t = [];
  var rpe = (c && c.RPE) || (g && g.RPE); if (rpe) t.push('RPE ' + rpe);
  if (c && c.PIERNAS) t.push('piernas ' + String(c.PIERNAS).toLowerCase());
  if (c && c['RESPIRACIÓN']) t.push('respiración ' + String(c['RESPIRACIÓN']).toLowerCase());
  if (c && c.MARGEN) t.push('margen: ' + String(c.MARGEN).toLowerCase());
  var tx = (c && c.SENSACIONES) || (g && (g.FEEDBACK || g.NOTAS)); if (tx) t.push(String(tx).slice(0, 80));
  return t.join(' · ');
}
/**
 * Datos de la pestaña (puro: no lee ni escribe el Sheet). p = { hoy, plan, reg, car (APP · CARRERA enriquecida), metas (APP · METAS), banco, desde, hasta, mes, etiqueta }.
 * Devuelve { etiqueta, semanas: [{ lunes, filas: [{ clave, etq, objetivo, prog, hecho, estado, fb }] }], mes: [{ etq, objetivo, origen, prog, hecho, estado }] }.
 */
function carSemanasDatos_(p) {
  var H = hiMapa_(p.reg || [], { banco: p.banco || {}, hoy: p.hoy }), regPor = {}, carPor = {};
  (p.reg || []).forEach(function (x) { if (x.ID_PLAN) regPor[x.ID_PLAN] = x; });
  (p.car || []).forEach(function (x) { if (x.ID_PLAN) carPor[x.ID_PLAN] = x; });
  var vivos = (p.plan || []).filter(function (r) { return String(r.ESTADO || '').trim().toUpperCase() === 'PROGRAMADO' && carClaseSem_(r); });
  var semanas = [], total = {}, nSem = 0;
  CAR_OBJ_.forEach(function (o) { total[o.k] = { prog: 0, hecho: 0 }; });
  for (var l = p.desde; l <= p.hasta; l = sumarDias(l, 7)) {
    var fin = sumarDias(l, 6), esPasada = fin < p.hoy, filas = []; nSem++;
    CAR_OBJ_.forEach(function (o) {
      var its = vivos.filter(function (r) { var d = celdaIso_(r.FECHA); return d >= l && d <= fin && carClaseSem_(r) === o.k; }).sort(function (a, b) { return celdaIso_(a.FECHA) < celdaIso_(b.FECHA) ? -1 : 1; });
      var prog = [], hecho = [], fb = [], nH = 0, fuera = false;
      its.forEach(function (r) {
        var d = celdaIso_(r.FECHA), v = hiValor_(r, H), min = parseFloat(r.MIN) || 0, car = carPor[r.ID], real = H.mr[r.ID] || (car && Math.round(segundos_(car.TIEMPO) / 60)) || 0;
        prog.push(ccDia_(d) + ' · ' + carCorto_(r['TÍTULO'] || r.BLOQUE) + (min ? ' · ' + min + '′' : ''));
        if (v > 0) {
          nH += v; var m = real || min;
          hecho.push(ccDia_(d) + ' · ' + (m ? m + '′' : '') + (H.ex[r.ID] ? (v < 1 ? ' parcial' : '') : ' (por defecto)'));
          if (o.min && m && (m < o.min[0] || m > o.min[1])) fuera = true;
        }
        var f = carFeedbackTxt_(regPor[r.ID], car); if (f) fb.push(f);
      });
      // carreras de Garmin/Strava sin bloque en el plan: cuentan como hecho de su clase
      (p.car || []).forEach(function (c) {
        var d = celdaIso_(c.FECHA); if (!d || d < l || d > fin || (c.ID_PLAN && vivos.some(function (r) { return r.ID === c.ID_PLAN; }))) return;
        if (carClaveRun_(c) !== o.k && !(o.k === 'z68' && carClaveRun_(c) === 'potencia')) return;
        var mm = Math.round(segundos_(c.TIEMPO) / 60); nH += 1; hecho.push(ccDia_(d) + ' · ' + (mm ? mm + '′ ' : '') + 'carrera registrada'); var f2 = carFeedbackTxt_(null, c); if (f2) fb.push(f2);
      });
      var estado = nH >= 1 ? (fuera ? '⚠️ minutos fuera de rango' : '✅') : its.length ? (esPasada ? '❌ sin hacer' : '⚠️ por hacer') : (esPasada ? '❌ sin programar' : '⚠️ sin programar');
      total[o.k].prog += its.length; total[o.k].hecho += nH;
      filas.push({ clave: o.k, etq: o.etq, objetivo: o.txt, prog: prog.join('\n') || '—', hecho: hecho.join('\n') || '—', estado: estado, fb: fb.join('\n') || (nH >= 1 ? 'sin feedback' : '—') });
    });
    semanas.push({ lunes: l, filas: filas });
  }
  var mes = CAR_OBJ_.map(function (o) {
    var meta = null; try { (p.metas || []).forEach(function (m) { if (m['ÁMBITO'] === 'Mes' && m.ACTIVA !== 'No' && codigosDe_(m['CÓDIGOS']).some(function (c) { return o.cods.indexOf(c) >= 0; })) meta = (meta || 0) + metaDe_(m, p.mes); }); } catch (e) {}
    var obj = meta != null && meta > 0 ? meta : nSem, origen = meta != null && meta > 0 ? 'APP · METAS' : 'regla semanal × ' + nSem;
    var t = total[o.k], est = t.hecho >= obj ? '✅' : (t.prog >= obj ? '⚠️ por hacer' : '⚠️ falta programar');
    return { etq: o.etq, objetivo: obj, origen: origen, prog: t.prog, hecho: Math.round(t.hecho * 10) / 10, estado: est };
  });
  return { etiqueta: p.etiqueta || '', semanas: semanas, mes: mes };
}
/** Texto fijo de escalas para cabeceras y notas de las pestañas de carrera (misma redacción que la app). */
var ESCALA_FB_ = 'RPE (1 = muy fácil · 10 = máximo esfuerzo) · Piernas (frescas → muy cargadas) · Respiración (cómoda → al límite) · ¿Podías más? (de «sí, más» a «me pasé») · Sensaciones (1 = muy malas · 10 = excelentes) · Rodilla (0 = sin dolor · 10 = dolor máximo)';
function escalaTxt_(k) {
  var E = { rpe: 'RPE (1 = muy fácil · 10 = máximo esfuerzo)', piernas: 'Piernas (frescas → muy cargadas)', respiracion: 'Respiración (cómoda → al límite)', margen: '¿Podías más? (de «sí, más» a «me pasé»)',
    sensaciones: 'Sensaciones (1 = muy malas · 10 = excelentes)', rodilla: 'Rodilla (0 = sin dolor · 10 = dolor máximo)', cansancio: 'Cansancio (1 = fresco · 10 = reventado)', agujetas: 'Agujetas (1 = ninguna · 10 = muchísimas)' };
  return E[k] || '';
}
/** Notas de celda en las cabeceras de APP · CARRERA y APP · REGISTRO: qué es el extremo bajo y el alto de cada escala. */
function carreraNotasEscala_() {
  var ss = miLibro_(), claves = { RPE: 'rpe', SENSACIONES: 'sensaciones', PIERNAS: 'piernas', 'RESPIRACIÓN': 'respiracion', MARGEN: 'margen' };
  [HOJAS.CARRERA, HOJAS.REGISTRO].forEach(function (n) {
    var sh = ss.getSheetByName(n); if (!sh || sh.getLastColumn() < 1) return;
    sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].forEach(function (h, j) { var k = claves[String(h).trim()]; if (k) sh.getRange(1, j + 1).setNote(escalaTxt_(k)); });
  });
}
/** Filas de la hoja (6 columnas) y tipos de fila para el formato. */
function carSemanasFilas_(D, hoy) {
  var W = 6, filas = [], tipos = {}, f = function (r, t) { r = r.slice(0, W); while (r.length < W) r.push(''); filas.push(r); if (t) tipos[filas.length] = t; };
  f(['CARRERA · OBJETIVO vs HECHO · ' + D.etiqueta, '', '', '', '', 'Actualizado ' + ahora_()], 'titulo');
  f(['Cada semana: 1 Z2 corta (30–40′) · 1 Z2 larga (>50′) · 1 calidad Z4/Z5 · 1 ergómetro Z2 (20–40′) · 1 Z6–Z8. PROGRAMADO = APP · PLAN; HECHO = registrado o «por defecto» (pasó el día sin marcar). ✅ cumplido · ⚠️ por hacer / por programar · ❌ pasó sin hacerse.'], 'nota');
  f(['Feedback: ' + ESCALA_FB_], 'nota');
  f(['']);
  f(['MES · ' + D.etiqueta, '', '', '', '', ''], 'seccion');
  f(['Estímulo', 'Objetivo del mes', 'Programado', 'Hecho', 'Estado', 'De dónde sale el objetivo'], 'cab');
  D.mes.forEach(function (m) { f([m.etq, m.objetivo, m.prog, m.hecho, m.estado, m.origen]); });
  D.semanas.forEach(function (s) {
    f(['']);
    f(['SEMANA ' + isoAFecha(s.lunes).slice(0, 5) + '–' + isoAFecha(sumarDias(s.lunes, 6)).slice(0, 5) + (s.lunes === lunesDe_(hoy) ? ' · ESTA SEMANA' : ''), '', '', '', '', ''], 'seccion');
    f(['Estímulo', 'Objetivo', 'PROGRAMADO (día · título · min)', 'HECHO (día · min)', 'Estado', 'Feedback (RPE 1 = muy fácil · 10 = máximo)'], 'cab');
    s.filas.forEach(function (r) { f([r.etq, r.objetivo, r.prog, r.hecho, r.estado, r.fb]); });
  });
  return { filas: filas, tipos: tipos, W: W };
}
/** Escribe la pestaña «carrera · semanas» (se regenera entera; sin tocar «carrera» ni APP · CARRERA). Devuelve el nº de filas. */
function pintarCarreraSemanas_() {
  var hoy = hoyIso_(), per = periodoMes_(hoy), ss = miLibro_(), sh = ss.getSheetByName(CAR_SEM_HOJA_);
  var plan = listar_(HOJAS.PLAN), reg = listar_(HOJAS.REGISTRO), car = carreraEnriquecer_(listar_(HOJAS.CARRERA), plan, reg), metas = [];
  try { metas = listar_(HOJAS.METAS); } catch (e) {}
  var D = carSemanasDatos_({ hoy: hoy, plan: plan, reg: reg, car: car, metas: metas, banco: hiBanco_(), desde: per.desde, hasta: per.hasta, mes: per.mes, etiqueta: per.etiqueta });
  var R = carSemanasFilas_(D, hoy);
  if (!sh) { var idx = 0, base = ss.getSheetByName('carrera'); try { if (base) idx = base.getIndex(); } catch (e) {} sh = ss.insertSheet(CAR_SEM_HOJA_, idx); }
  try { sh.getDataRange().breakApart(); } catch (e) {}
  sh.clear(); sh.setConditionalFormatRules([]);
  if (sh.getMaxRows() < R.filas.length + 5) sh.insertRowsAfter(sh.getMaxRows(), R.filas.length + 5 - sh.getMaxRows());
  if (sh.getMaxColumns() < R.W) sh.insertColumnsAfter(sh.getMaxColumns(), R.W - sh.getMaxColumns());
  sh.getRange(1, 1, R.filas.length, R.W).setValues(R.filas.map(function (r) { return r.map(celdaSegura_); }));
  var col = { titulo: ['#121212', '#ffffff', 'bold'], seccion: ['#ff7a1a', '#ffffff', 'bold'], cab: ['#2b2b2b', '#ffffff', 'bold'], nota: ['#f4f5f7', '#444444', 'normal'] };
  var bg = [], fc = [], fw = [];
  for (var i = 1; i <= R.filas.length; i++) { var k = col[R.tipos[i]] || ['#ffffff', '#000000', 'normal']; bg.push(new Array(R.W).fill(k[0])); fc.push(new Array(R.W).fill(k[1])); fw.push(new Array(R.W).fill(k[2])); }
  sh.getRange(1, 1, R.filas.length, R.W).setBackgrounds(bg).setFontColors(fc).setFontWeights(fw).setVerticalAlignment('top').setWrap(true);
  Object.keys(R.tipos).forEach(function (n) { if (R.tipos[n] === 'nota') sh.getRange(+n, 1, 1, R.W).merge().setWrap(true); });
  sh.getRange(1, 1).setFontSize(14);
  [150, 120, 260, 190, 130, 280].forEach(function (w, j) { sh.setColumnWidth(j + 1, w); });
  sh.setFrozenRows(1); sh.setTabColor('#ff7a1a');
  try { carreraNotasEscala_(); } catch (e) { Logger.log('Notas de escala: ' + e); }
  return R.filas.length;
}
