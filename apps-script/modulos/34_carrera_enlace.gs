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
  return t || 'Sin feedback: apúntalo en el bloque (RPE, piernas, respiración y si podías más) para que la semana siguiente se ajuste';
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
  return res;
};
