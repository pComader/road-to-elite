// ===================== v0.41.2 · FOCO · CARENCIAS Y OBJETIVOS 2027–2028 (Pablo, 01/12/2026) =====================
/*
 * Un solo resumen, esquemático, de las carencias SS, S y A y de cómo se atacan ESTA semana, con los objetivos RX 2027 y Elite 2028.
 * Sustituye y simplifica dos piezas anteriores: «Objetivos de la semana (máx. 3)» y la tabla «carencias por tier» de INICIO §2.
 *  · Primera opción del menú de la app (acción «foco»).
 *  · Primer bloque de la hoja INICIO (pintarInicio_ lo pinta arriba del todo).
 * Fuentes:
 *  · Carencias y objetivos: pestaña «APP · CARENCIAS» (editable; una fila por carencia). La columna ESTÍMULO enlaza con los estímulos
 *    de MOTOR · DOSIS (varios separados por «|»). MARCA = movimiento de APP · MARCAS cuya marca vigente se enseña como «hoy».
 *  · Cómo se ataca: dosis de la semana (metasDe_ → dosis.semana: componentes, semáforo y días) + ciclos S activos (MOTOR · CICLOS S).
 * Repo público: aquí no hay marcas ni objetivos personales; se leen del Sheet.
 */
HOJAS.CARENCIAS = 'APP · CARENCIAS';
ESQUEMA[HOJAS.CARENCIAS] = {
  cab: ['ORDEN', 'TIER', 'CARENCIA', 'ESTÍMULO', 'MARCA', 'HOY', 'RX 2027', 'ELITE 2028', 'ACTIVA', 'CORTO'],
  anchos: [55, 50, 220, 200, 120, 260, 300, 260, 60, 110],
  listas: { TIER: ['SS', 'S', 'A'], ACTIVA: ['Sí', 'No'] }
};
if (typeof VISIBLES_ !== 'undefined' && VISIBLES_.indexOf(HOJAS.CARENCIAS) < 0) VISIBLES_.push(HOJAS.CARENCIAS);
var FOCO_SEM_ = { verde: '🟢', ambar: '🟠', rojo: '🔴' };
var FOCO_TIER_ = { SS: 'SS · lo que te separa del RX', S: 'S · top 5', A: 'A · calidad del WOD' };

function focoHoja_() {
  var sh;
  try { sh = hojaMia_(HOJAS.CARENCIAS); }
  catch (e) { olvidarCabeceras_(); var esq = {}; esq[HOJAS.CARENCIAS] = ESQUEMA[HOJAS.CARENCIAS]; prepararEsquema_(miLibro_(), esq); sh = hojaMia_(HOJAS.CARENCIAS); }
  try { if (cabeceras_(sh).indexOf('CORTO') < 0) asegurarColumna_(HOJAS.CARENCIAS, 'CORTO'); } catch (eC) {}   // v0.44 · nombre corto para el radar
  return sh;
}
/** Filas de APP · CARENCIAS. Si la pestaña está vacía, una fila por estímulo del catálogo de dosis (sin objetivos: se rellenan en el Sheet). */
function focoCarencias_() {
  var filas = []; try { focoHoja_(); filas = listar_(HOJAS.CARENCIAS); } catch (e) {}
  filas = filas.filter(function (r) { return String(r.CARENCIA || '').trim() && !/^NO$/i.test(String(r.ACTIVA || '').trim()); });
  if (filas.length) return filas.map(function (r, i) {
    return { orden: parseFloat(String(r.ORDEN).replace(',', '.')) || i + 1, tier: String(r.TIER || '').trim().toUpperCase(), carencia: String(r.CARENCIA).trim(),
      est: String(r['ESTÍMULO'] || '').split('|').map(function (s) { return s.trim(); }).filter(Boolean), marca: String(r.MARCA || '').trim(),
      hoy: String(r.HOY || '').trim(), o27: String(r['RX 2027'] || '').trim(), o28: String(r['ELITE 2028'] || '').trim(), corto: String(r.CORTO || '').trim() };
  }).sort(function (a, b) { return inicioRangoTier_(b.tier) - inicioRangoTier_(a.tier) || a.orden - b.orden; });
  var vistos = {}, out = [];
  DOSIS_BASE_.forEach(function (d, i) { if (vistos[d.est]) return; vistos[d.est] = 1; out.push({ orden: i + 1, tier: d.tier, carencia: d.est, est: [d.est], marca: '', hoy: '', o27: '', o28: '', corto: '' }); });
  return out;
}
function focoDias_(fuentes) {
  return (fuentes || []).filter(function (f) { return f.v > 0; }).map(function (f) { return DIAS_CORTO_[(new Date(f.iso + 'T12:00:00Z').getUTCDay() + 6) % 7] + ' ' + f.turno + (f.origen === 'FABRIK' ? ' (Fabrik)' : ''); })
    .filter(function (x, i, a) { return a.indexOf(x) === i; });
}
function focoNum_(v) { return String(Math.round(v * 10) / 10).replace('.', ','); }

// ===================== v0.49 · FOCO SIN % NI CONTEO DE APARICIONES: 4 APARTADOS POR CARENCIA (Pablo, 08/12/2026) =====================
/*
 * La mejora se garantiza por dosis suficiente (intensidad-volumen y progresión), no por % ni por número de apariciones. Por carencia:
 *   1 · Acumulado en el ciclo   → dosis real hecha en números (reps, m, kg, minutos) desde el inicio del ciclo S activo (o las últimas 3 semanas)
 *   2 · Semana en curso         → qué toca (días, paso del ciclo) y su dosis programada / hecha
 *   3 · Próximas semanas        → lo previsto por el ciclo y por el generador
 *   4 · Avance a 2027 / 2028    → KPI actual frente al objetivo y tendencia
 * Las cifras salen del CONTENIDO de los bloques del plan (Fabrik y extras) con el hecho por defecto de 32_hecho_implicito.gs y APP · REGISTRO.
 * El catálogo de estímulos se lee por código (dsCatalogo_), sin nombres de carencia fijos: lo que se añada al catálogo aparece solo.
 */
function focoRe_(D) {
  if (D.re) { try { return new RegExp(D.re); } catch (e) {} }
  var m = { hspuEst: DS_RE_.hspu, hspuFat: DS_RE_.hspu, rmuTec: DS_RE_.rmu, rmuFat: DS_RE_.rmu, rmuComp: DS_RE_.rmuComp, duwb: /DOUBLE UNDER|\bDUS?\b|WALL ?BALL|THRUSTER/ };
  return m[D.medida] || null;
}
/** Dosis que aporta UNA fila del plan a un componente, en números: { reps, m, kg (máx.), min }. f = fracción hecha (1 = programado entero). */
function focoMedida_(D, r, f, H) {
  var x = dsValorFila_(D, r); if (!(x.v > 0) || !(f > 0)) return null;
  var o = { reps: 0, m: 0, kg: 0, min: 0 }, fab = dsEsFab_(r), mr = H && H.mr && H.mr[r.ID];
  if (D.medida === 'z2' || D.medida === 'erg') { o.min = mr && f ? Math.min(mr, x.v * 1.5) : x.v * f; return o; }
  var re = focoRe_(D), no = D.no ? new RegExp(D.no) : null;
  var L = fab ? [norm(r['TÍTULO'] || '')].concat(fbLineasUtiles_(r.CONTENIDO)) : norm((r['TÍTULO'] || '') + '\n' + (r.CONTENIDO || '')).split('\n');
  L = L.map(function (l) { return String(l || '').trim(); });
  if (re) {
    o.reps = dsReps_(L.filter(function (l) { return !/\d\s*M\b/.test(l); }), re, no).reps * f;   // las líneas en metros (farmer, carries) no son repeticiones
    L.forEach(function (l) {
      if (!re.test(l) || (no && no.test(l))) return;
      var mult = (l.match(/^(\d+)\s*[X×]\s*\(/) || [])[1], xy = l.match(/(\d+)\s*[X×]\s*(\d+)\s*M\b/), un = l.match(/(?:^|[\s(+])(\d{2,4})\s*M\b/);
      if (xy) o.m += (+xy[1]) * (+xy[2]) * f; else if (un) o.m += (+un[1]) * (mult ? +mult : 1) * f;
      (l.match(/\d{2,3}(?:[.,]\d)?\s*KG/g) || []).forEach(function (k) { o.kg = Math.max(o.kg, parseFloat(k.replace(',', '.'))); });
    });
  }
  if (!fab) o.min = (mr && f ? mr : dsNum_(r.MIN, 0)) * f;
  return o;
}
function focoSumar_(a, b) { if (!b) return a; a.reps += b.reps; a.m += b.m; a.min += b.min; a.kg = Math.max(a.kg, b.kg); a.n++; return a; }
function focoDosisTxt_(o) {
  var p = [];
  if (o.reps >= 0.5) p.push(focoNum_(Math.round(o.reps)) + ' reps');
  if (o.m >= 1) p.push(focoNum_(Math.round(o.m)) + ' m');
  if (o.kg > 0) p.push('carga máx. ' + focoNum_(o.kg) + ' kg');
  if (o.min >= 1) p.push(Math.round(o.min) + '′');
  return p.join(' · ');
}
/** Dosis por componente (de la carencia) en un rango de fechas. hecho = true: solo lo hecho (hiValor_); false: todo lo programado. */
function focoDosisRango_(CAT, X, desde, hasta, hecho) {
  var rows = dsFilas_(X.plan, desde, hasta);
  return CAT.map(function (D) {
    var A = { reps: 0, m: 0, kg: 0, min: 0, n: 0 };
    rows.forEach(function (r) { var f = hecho ? hiValor_(r, X.H) : 1; if (f > 0) { var n0 = A.n; focoSumar_(A, focoMedida_(D, r, f, X.H)); if (A.n > n0 && dsEsFab_(r)) A.fab = (A.fab || 0) + 1; } });   // v0.51.3 · cuántos bloques de Fabrik aportan
    return { D: D, A: A, txt: A.n ? focoDosisTxt_(A) : '' };
  });
}
function focoCorta_(t, n) { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).trim() + '…' : t; }
function focoF_(iso) { return iso ? isoAFecha(iso).slice(0, 5) : ''; }
/** Tendencia de una marca (kg) en APP · MARCAS: la vigente frente a la anterior. */
function focoTend_(nombre, filas) {
  var q = ''; try { q = normMov_(nombre); } catch (e) {} if (!q) return '';
  var L = (filas || []).filter(function (r) { return esRmKg_(r) && normMov_(r.MOVIMIENTO) === q; });
  if (!L.length) L = (filas || []).filter(function (r) { return esRmKg_(r) && normMov_(r.MOVIMIENTO).indexOf(q) >= 0; });
  L = L.map(function (r) { return { kg: esRmKg_(r), rg: rangoMarca_(r) }; }).sort(function (a, b) { return masNueva_(a.rg, b.rg) ? 1 : -1; });
  if (!L.length) return '';
  var u = L[L.length - 1], ant = L.slice(0, -1).filter(function (x) { return x.rg[1] && x.rg[1] < u.rg[1] && x.kg !== u.kg; }).pop() || L.slice(0, -1).pop();
  if (!ant) return 'sin marca anterior para comparar';
  var d = Math.round((u.kg - ant.kg) * 10) / 10;
  return (d > 0 ? '↑ +' : d < 0 ? '↓ ' : '= ') + (d ? focoNum_(d) + ' kg' : 'sin cambio') + ' (' + focoNum_(ant.kg) + ' → ' + focoNum_(u.kg) + ' kg' + (u.rg[1] ? ', ' + focoF_(u.rg[1]) : '') + ')';
}
/** Los 4 apartados de una carencia. c = fila de APP · CARENCIAS (con hoy ya resuelto), mis = componentes de dosis de la semana, X = contexto compartido. */
function focoApartados_(c, hoy, mis, dias, ciclo, X) {
  var CAT = X.cat.filter(function (D) { return c.est.indexOf(D.est) >= 0; }), ids = CAT.map(function (D) { return D.id; });
  var tocaIds = function (cods) { return (ccCompsDe_(cods, X.cat) || []).some(function (id) { return ids.indexOf(id) >= 0; }); };
  // ciclo S activo de esta carencia (para el inicio de la ventana y el último cierre)
  var fila = X.cs.filter(function (r) { return r.ESTADO === 'Activa' && celdaIso_(r.INICIO) && celdaIso_(r.INICIO) <= X.hoy && tocaIds(r['CÓDIGO']); })
    .sort(function (a, b) { return celdaIso_(a.INICIO) < celdaIso_(b.INICIO) ? 1 : -1; })[0] || null;
  var tope = sumarDias(X.lunes, -56), desde = fila ? celdaIso_(fila.INICIO) : sumarDias(lunesDe_(X.hoy), -14);
  if (desde < tope) desde = tope;
  // 1 · acumulado en el ciclo
  var ac = focoDosisRango_(CAT, X, desde, X.hoy, true), lAc = ac.filter(function (z) { return z.txt; }).map(function (z) { return z.D.comp + ': ' + z.txt; });
  var acum = { etq: fila ? 'ciclo S desde el ' + focoF_(desde) : 'últimas 3 semanas (desde el ' + focoF_(desde) + ')', lineas: lAc.length ? lAc : [CAT.length ? 'Aún sin dosis hecha con cifras' : 'Sin estímulo en el catálogo de dosis'] };
  // 2 · semana en curso
  var pg = focoDosisRango_(CAT, X, X.lunes, sumarDias(X.lunes, 6), false), hc = focoDosisRango_(CAT, X, X.lunes, sumarDias(X.lunes, 6), true), lSem = [];
  pg.forEach(function (z, i) {
    if (!z.A.n) return;
    lSem.push(z.D.comp + ': ' + (z.txt ? 'programado ' + z.txt : 'programado') + (z.A.fab ? ' (Fabrik: ' + z.A.fab + ' bloque' + (z.A.fab > 1 ? 's' : '') + ')' : '') + (hc[i].txt ? ' · hecho ' + hc[i].txt : ''));
  });
  var P = (X.CC && X.CC.progresiones || []).filter(function (p) { return (p.comps || []).some(function (id) { return ids.indexOf(id) >= 0; }); })[0] || null;
  if (P && P.estaSemana && P.estaSemana.que) lSem.unshift('Toca ' + (P.estaSemana.paso ? '(' + P.estaSemana.paso + ') ' : '') + focoCorta_(P.estaSemana.que, 150));
  else if (ciclo) lSem.unshift(ciclo);
  if (dias.length) lSem.push('Días: ' + dias.join(', '));
  if (!lSem.length) lSem.push(CAT.length ? 'Sin dosis programada todavía' : 'Sin estímulo en el catálogo de dosis');
  var falta = mis.filter(function (x) { return x.pProg < 1; }).map(function (x) { return x.comp + ' — ' + focoCorta_(x.intens, 90); });
  // 3 · próximas semanas
  var prox = [];
  if (P) {
    if (P.quedan) prox.push('Ciclo: ' + focoCorta_(P.quedanTxt, 140));
    if (fila && P.semana && P.semana < P.total) { var sg = String(fila['SEMANA ' + (P.semana + 1)] || '').trim(); if (sg) prox.push('Sube: ' + focoCorta_(sg, 150)); }
    if (P.despues) prox.push(focoCorta_(P.despues, 170));
  }
  [1, 2].forEach(function (w) {
    var l = sumarDias(X.lunes, 7 * w), z = focoDosisRango_(CAT, X, l, sumarDias(l, 6), false).filter(function (q) { return q.A.n; });
    if (z.length) prox.push('Semana del ' + focoF_(l) + ': ' + z.map(function (q) { return q.txt || 'programado'; }).join(' · '));
  });
  if (!prox.length) {
    var pv = []; ((X.CC && X.CC.tiers) || []).forEach(function (T) { T.sinCubrir.forEach(function (x) { if (ids.indexOf(x.id) >= 0 && pv.indexOf(x.prevista) < 0) pv.push(x.prevista); }); });
    prox = pv.length ? pv.map(function (t) { return focoCorta_(t, 170); }) : [CAT.length ? 'Por prioridad en el próximo «Cargar extras»' : '—'];
  }
  // 4 · avance a 2027 / 2028
  var o27 = c.o27, o28 = c.o28, num = [];
  CAT.forEach(function (D) {
    var ob = DS_OBJETIVOS_[D.id]; if (!ob || (!ob.mov && !ob.cfg)) return;
    var act = ob.mov ? (function () { try { return rmVigente_(ob.mov, X.vig); } catch (e) { return 0; } })() : dsNum_((X.cfg || {})[ob.cfg], 0);
    num.push({ comp: D.comp, act: act, o27: ob.o27, o28: ob.o28, menor: !!ob.menor, ud: ob.mov ? 'kg' : (ob.menor ? 's' : 'm') });
  });
  if (!o27 && num.length) o27 = num.map(function (n) { return n.o27 + ' ' + n.ud; }).join(' · ');
  if (!o28 && num.length) o28 = num.map(function (n) { return n.o28 + ' ' + n.ud; }).join(' · ');
  var av = [];
  av.push('Hoy: ' + (hoy || (num.length && num[0].act ? focoNum_(num[0].act) + ' ' + num[0].ud : 'sin dato (rellénalo en APP · CARENCIAS / MARCAS)')));
  av.push('2027: ' + (o27 || '—') + ' · 2028: ' + (o28 || '—'));
  num.forEach(function (n) { if (!n.act) return; var d = n.menor ? n.act - n.o27 : n.o27 - n.act; av.push(n.comp + ': ' + (d > 0 ? 'faltan ' + focoNum_(d) + ' ' + n.ud + ' para 2027' : 'objetivo 2027 alcanzado')); });
  var tend = c.marca ? focoTend_(c.marca, X.marcas) : '';
  var cerr = X.cs.filter(function (r) { return /^Completada$/i.test(String(r.ESTADO || '').trim()) && tocaIds(r['CÓDIGO']); }).sort(function (a, b) { return celdaIso_(a.INICIO) < celdaIso_(b.INICIO) ? -1 : 1; }), uc = cerr[cerr.length - 1];
  if (tend) av.push('Tendencia: ' + tend);
  if (uc && String(uc['RESULTADO KPI'] || '').trim()) av.push('Último ciclo (' + focoF_(celdaIso_(uc.INICIO)) + '): ' + focoCorta_(uc['RESULTADO KPI'], 120));
  else if (fila && String(fila['KPI DE CIERRE'] || '').trim()) av.push('KPI de cierre del ciclo: ' + focoCorta_(fila['KPI DE CIERRE'], 140));
  if (!tend && !uc && !(fila && fila['KPI DE CIERRE'])) av.push('Tendencia: sin histórico todavía');
  return { ap: { acum: acum, sem: { lineas: lSem }, prox: { lineas: prox }, av: { lineas: av } }, falta: falta };
}

/**
 * Foco de la semana: { lunes, ss: {prog, hecho}, tiers: [{ tier, titulo, items: [...] }], sinAtacar: {S: [...], A: [...]}, pendientes: [...] }.
 * item = { tier, carencia, hoy, o27, o28, atacada, pct, hecho, semaforo, dias: [...], como: [...], ciclo }.
 */
/** v0.46 · el foco (dosis, ciclos, radar) tarda lo suyo en el Sheet: caché por semana + día + revisión (≤9 min; cualquier cambio sube la revisión). */
function focoCacheado_(lunes) {
  lunes = lunesDe_(lunes || hoyIso_());
  var c = CacheService.getScriptCache(), k = 'foco|' + lunes + '|' + hoyIso_() + '|' + revDatos_();
  try { var v = c.get(k); if (v) return JSON.parse(v); } catch (e) {}
  var r = focoSemana_(lunes);
  try { var j = JSON.stringify(r); if (j.length < 90000) c.put(k, j, 540); } catch (e2) {}
  return r;
}
function focoSemana_(lunes) {
  lunes = lunesDe_(lunes || hoyIso_());
  return conMemo_(function () {
    var M = metasDe_(lunes), D = M.dosis && M.dosis.semana, comps = D ? D.componentes : [];
    var vig = {}; try { vig = marcasVigentes_(listar_(HOJAS.MARCAS)); } catch (e) {}
    var ciclos = []; try { ciclos = csFilas_(true).filter(function (r) { return r.ESTADO === 'Activa' && celdaIso_(r.INICIO) <= lunes && celdaIso_(r['SE COMPLETA']) >= lunes; }); } catch (e) {}
    var cfg = {}; try { cfg = leerConfig_(); } catch (e) {}
    var X = { lunes: lunes, hoy: hoyIso_(), plan: [], H: null, cat: [], cs: [], marcas: [], CC: null, vig: vig, cfg: cfg };
    try { X.plan = listar_(HOJAS.PLAN); X.H = hiMapa_(listar_(HOJAS.REGISTRO)); X.cat = dsCatalogo_(); } catch (eX) { Logger.log('Foco · plan: ' + eX); X.H = X.H || hiMapa_([]); }
    try { X.cs = csFilas_(true); } catch (eC) {}
    try { X.marcas = listar_(HOJAS.MARCAS); } catch (eM2) {}
    try { X.CC = cicloCarencias_(lunes); } catch (eCC) { Logger.log('Foco · ciclo y carencias: ' + eCC); }
    var MES = null; try { MES = dsMesComp_(lunes, X.plan, null); } catch (eM) { Logger.log('Radar mes: ' + eM); }   // v0.45 · acumulado del mes (vista «Mes» del radar)
    var items = focoCarencias_().map(function (c) {
      var mis = comps.filter(function (x) { return c.est.indexOf(x.est) >= 0; });
      var misMes = MES ? MES.comps.filter(function (x) { return c.est.indexOf(x.est) >= 0; }) : [];
      var ids = mis.map(function (x) { return x.id; }), cic = ciclos.filter(function (r) { return ids.indexOf(String(r['CÓDIGO'])) >= 0; })[0];
      var hoy = c.hoy;
      if (c.marca) { var kg = 0; try { kg = rmVigente_(c.marca, vig); } catch (e) {} if (kg) hoy = kg + ' kg' + (hoy && !/^\d/.test(hoy) ? ' · ' + hoy : ''); }
      var media = function (k) { return mis.length ? mis.reduce(function (a, x) { return a + x[k]; }, 0) / mis.length : 0; };
      var sem = !mis.length ? '' : mis.some(function (x) { return x.semaforo === 'rojo'; }) ? 'rojo' : mis.every(function (x) { return x.semaforo === 'verde'; }) ? 'verde' : 'ambar';
      var dias = []; mis.forEach(function (x) { focoDias_(x.fuentes).forEach(function (d) { if (dias.indexOf(d) < 0) dias.push(d); }); });
      var ciclo = '';
      if (cic) { var n = parseInt(cic.SEMANAS, 10) || 3, w = Math.round((Date.parse(lunes) - Date.parse(celdaIso_(cic.INICIO))) / 6048e5) + 1; ciclo = 'Ciclo S · semana ' + Math.min(w, n) + ' de ' + n + (cic.VARIABLE ? ' · sube: ' + cic.VARIABLE : ''); }
      var A = focoApartados_(c, hoy, mis, dias, ciclo, X);
      var como = A.ap.sem.lineas.filter(function (l) { return /programado/.test(l); });
      var mes = misMes.length ? misMes.reduce(function (a, x) { return a + x.pm; }, 0) / misMes.length : 0, mesProg = misMes.length ? misMes.reduce(function (a, x) { return a + x.pmProg; }, 0) / misMes.length : 0;
      return { tier: c.tier, carencia: c.carencia, corto: c.corto || '', orden: c.orden, hoy: hoy, o27: c.o27, o28: c.o28, atacada: como.length > 0 || !!cic, pct: media('pProg'), hecho: media('pHecho'), mes: mes, mesProg: mesProg,
        mesDetalle: misMes.map(function (x) { return x.comp + ': hecho ' + focoNum_(x.hecho) + (x.pend ? ' + programado ' + focoNum_(x.pend) : '') + ' de ' + focoNum_(x.objDom) + ' ' + x.ud; }),
        semaforo: sem, dias: dias, como: como, falta: A.falta, ciclo: ciclo, sinDosis: !mis.length, ap: A.ap };
    });
    var tiers = ['SS', 'S', 'A'].map(function (t) {
      var L = items.filter(function (x) { return x.tier === t; });
      return { tier: t, titulo: FOCO_TIER_[t], items: t === 'A' ? L.filter(function (x) { return x.atacada; }) : L, resto: t === 'A' ? L.filter(function (x) { return !x.atacada; }).map(function (x) { return x.carencia; }) : [] };
    });
    // lo que falta para cerrar la dosis: SS primero (antes «Objetivos de la semana»)
    var pend = items.filter(function (x) { return x.tier !== 'A' && x.falta.length; }).sort(function (a, b) { return inicioRangoTier_(b.tier) - inicioRangoTier_(a.tier) || a.pct - b.pct; })
      .slice(0, 3).map(function (x) { return x.tier + ' · ' + x.carencia + ': ' + x.falta.join(' · '); });
    var metas = [];
    if (cfg.objetivo_2km) metas.push('2 km < ' + cfg.objetivo_2km); if (cfg.objetivo_10km) metas.push('10 km < ' + cfg.objetivo_10km); if (cfg.objetivo_hyrox_pro) metas.push('HYROX Pro ≤ ' + cfg.objetivo_hyrox_pro);
    return { lunes: lunes, ss: D ? { prog: D.ss.prog, hecho: D.ss.hecho } : null, s: D ? D.s.prog : null, a: D ? D.a.prog : null, tiers: tiers, pendientes: pend, metasCarrera: metas,
      radar: focoRadar_(items), editable: HOJAS.CARENCIAS,
      mes: MES ? { etiqueta: MES.etiqueta, desde: MES.desde, hasta: MES.hasta, semanas: MES.semanas, semanasMes: MES.semanasMes, hasta_dia: MES.tope, domingo: MES.domingo } : null };
  });
}

/** Filas del bloque FOCO para INICIO (7 columnas, sin %): Tier · Carencia · Acumulado en el ciclo · Semana en curso · Próximas semanas · Avance a 2027/2028 · Ciclo. */
function focoInicioFilas_(F) {
  var out = [], L = function (a, n) { return (a || []).slice(0, n || 4).join('\n'); };
  F.tiers.forEach(function (T) {
    T.items.forEach(function (x) {
      var ap = x.ap || { acum: { lineas: [] }, sem: { lineas: [] }, prox: { lineas: [] }, av: { lineas: [] } };
      out.push({ cel: [x.tier, x.carencia, (ap.acum.etq ? ap.acum.etq + '\n' : '') + L(ap.acum.lineas, 3), L(ap.sem.lineas, 4), L(ap.prox.lineas, 3), L(ap.av.lineas, 5), x.ciclo || '—'], ok: x.semaforo === 'verde', tier: x.tier });
    });
    if (T.resto.length) out.push({ cel: [T.tier, 'No se atacan esta semana', T.resto.join(' · '), '', '', '', ''], resto: true, tier: T.tier });
  });
  return out;
}

// ===================== v0.44 · RADAR DE CARENCIAS (polígono: cada vértice = una carencia; cerca del vértice = más estímulo esta semana) =====================
/** Nombre corto para la etiqueta del vértice: la columna CORTO de APP · CARENCIAS o, si falta, el primer tramo del nombre (≤16 caracteres). */
function focoCorto_(nombre, corto) {
  var t = String(corto || '').trim(); if (t) return t.length > 18 ? t.slice(0, 17) + '…' : t;
  t = String(nombre || '').replace(/\s*\([^)]*\)/g, '').trim();
  if (t.length > 16) { var p = t.split(/\s+[·\/—–-]\s+/)[0].trim(); if (p.length >= 4) t = p; }
  return t.length > 16 ? t.slice(0, 15).trim() + '…' : t;
}
/**
 * Vértices del radar a partir de los items de focoSemana_: SS y S (todas con dosis), después las A que se atacan esta semana y, si cabe, el resto de A.
 * Máximo 12. Cada vértice: % de la dosis programada esta semana (0–100) = media del % programado de los componentes de dosis de esa carencia
 * (dsSemana_ · 23_dosis.gs, ya con el tope de cada componente) y % hecho (registrado). Las carencias sin estímulo en MOTOR · DOSIS no se pueden medir y quedan fuera.
 */
function focoRadar_(items, max) {
  max = max || 12;
  var por = function (x) { return Math.max(0, Math.min(100, Math.round((Number(x) || 0) * 100))); };
  var conDosis = (items || []).filter(function (x) { return !x.sinDosis; });
  var pri = function (t) { return conDosis.filter(function (x) { return x.tier === t; }).sort(function (a, b) { return (a.orden || 0) - (b.orden || 0); }); };
  var A = pri('A').sort(function (a, b) { return (b.atacada ? 1 : 0) - (a.atacada ? 1 : 0) || (a.orden || 0) - (b.orden || 0); });
  var todos = pri('SS').concat(pri('S'), A), usados = todos.slice(0, max);
  return { max: max, omitidas: Math.max(0, todos.length - usados.length), sinMedir: (items || []).length - conDosis.length,
    ejes: usados.map(function (x) { return { tier: x.tier, n: x.carencia, corto: focoCorto_(x.carencia, x.corto), prog: por(x.pct), hecho: por(x.hecho), mes: por(x.mes), mesProg: por(x.mesProg), mesTxt: (x.mesDetalle || []).join(' · '), semTxt: ((x.ap && x.ap.sem && x.ap.sem.lineas) || []).filter(function (l) { return /programado/.test(l); }).join(' · '), sem: x.semaforo || '', dosis: ((x.ap && x.ap.acum && x.ap.acum.lineas) || []).join(' · ') }; }) };
}

/** ¿Tiene Apps Script el gráfico de radar? (Charts.ChartType.RADAR no figura en todas las versiones: si falta, INICIO pinta la tabla con barras.) */
function focoRadarSoporta_() { try { return typeof Charts !== 'undefined' && !!Charts.ChartType && !!Charts.ChartType.RADAR; } catch (e) { return false; } }
/** INICIO: barras (SPARKLINE) y, si se puede, el gráfico de radar nativo sobre los datos (B = nombre, D = acumulado hecho del mes, E = hecho + lo ya programado de la semana que falta por hacer). */
function focoRadarPintar_(sh, filas, filaGraf) {
  var n = filas.length, r0 = filas[0];
  var barra = function (celda, color) { return '=SPARKLINE(' + celda + ',{"charttype","bar";"max",100;"min",0;"color1","' + color + '"})'; };
  filas.forEach(function (r) { sh.getRange(r, 6).setFormula(barra('D' + r, '#3fb950')); sh.getRange(r, 7).setFormula(barra('E' + r, '#ff7a1a')); });
  try { sh.getRange(r0, 4, n, 2).setNumberFormat('0" %"').setHorizontalAlignment('center'); } catch (e) {}
  try { sh.getCharts().forEach(function (c) { sh.removeChart(c); }); } catch (e) {}
  if (!filaGraf || !focoRadarSoporta_()) return 'tabla';
  var ch = sh.newChart().setChartType(Charts.ChartType.RADAR).addRange(sh.getRange(r0, 2, n, 1)).addRange(sh.getRange(r0, 4, n, 2))
    .setOption('title', 'Mes · acumulado hecho (verde) y semana ya programada por hacer (naranja, suma sobre lo hecho)').setOption('colors', ['#3fb950', '#ff7a1a']).setOption('legend', { position: 'bottom' })
    .setOption('width', 560).setOption('height', 380).setPosition(filaGraf, 1, 0, 0).build();
  sh.insertChart(ch);
  return 'radar';
}
