// ===================== v0.36 · PENDIENTES APROBADOS (DN-27-01 · 27-30 · 27-55) =====================
/*
 * · Panel de 10 indicadores de resultado (DN-27-30): e1RM FS/jerk/snatch (de APP · MARCAS), velocidad crítica (2 km + 5 km de APP · CARRERA),
 *   cal Echo 10′, RMU UB fresco y en fatiga, HSPU kipping UB, HSW en tramos y 2 km. Los vacíos llevan «cómo medirlo».
 * · Pool de ejercicios por carencia (DN-27-01): pestaña «MOTOR · POOL CARENCIAS» del libro Motor (la crea el servidor) con las metas que salieron de
 *   las obligatorias (ACTIVA = No, o NOTAS con «POOL» / «sale de obligatorias»). Si hay feedback negativo de un movimiento, se sugiere otro del pool.
 * · Sueño ≥8 h (DN-27-55): pestaña «APP · SUEÑO» con un sí/no diario opcional y recuento semanal.
 */
HOJAS.POOL = 'MOTOR · POOL CARENCIAS';
HOJAS.SUENO = 'APP · SUEÑO';
ESQ_BD_[HOJAS.POOL] = { cab: ['CARENCIA', 'MOVIMIENTO', 'CÓDIGO', 'META_ID', 'MOTIVO', 'ORIGEN', 'ACTIVO', 'ACTUALIZADO'], anchos: [200, 260, 80, 90, 360, 90, 70, 120], color: '#8b5cf6' };
ESQUEMA[HOJAS.SUENO] = { cab: ['FECHA', '≥8 H', 'REGISTRADO'], anchos: [95, 70, 130], fechas: ['FECHA'], listas: { '≥8 H': ['Sí', 'No'] } };
if (typeof VISIBLES_ !== 'undefined' && VISIBLES_.indexOf(HOJAS.SUENO) < 0) VISIBLES_.push(HOJAS.SUENO);

// ---------- panel de 10 indicadores ----------
var PANEL10_ = [
  { clave: 'fs', nombre: 'e1RM front squat', unidad: 'kg', medir: 'Guarda en Marcas un front squat pesado (1RM, o 3RM/5RM: la app estima el máximo con Epley).' },
  { clave: 'jerk', nombre: 'e1RM split jerk', unidad: 'kg', medir: 'Guarda en Marcas un split jerk pesado (1RM, o 3RM/5RM).' },
  { clave: 'snatch', nombre: 'e1RM snatch', unidad: 'kg', medir: 'Guarda en Marcas un snatch pesado (1RM, o 3RM/5RM).' },
  { clave: 'vc', nombre: 'Velocidad crítica de carrera', unidad: 'm/s', medir: 'Hacen falta un test de 2 km y otro de 5 km en Carrera (tipo «Test 2 km» y distancia ≈5 km con tiempo): VC = (5000 − 2000) / (t5 − t2).' },
  { clave: 'echo10', nombre: 'Cal Echo 10′', unidad: 'cal', manual: true, medir: '10′ all-out en Echo Bike y anota las calorías totales (misma bici, mismo ajuste).' },
  { clave: 'rmu', nombre: 'RMU UB · fresco', unidad: 'reps', manual: true, medir: 'Al inicio de la sesión, descansado: máximo de ring muscle ups seguidos sin soltar.' },
  { clave: 'rmu_fatiga', nombre: 'RMU UB · en fatiga', unidad: 'reps', manual: true, medir: 'Tras 3′ de bike o ski a RPE 8: máximo de ring muscle ups seguidos.' },
  { clave: 'hspu_kip', nombre: 'HSPU kipping UB', unidad: 'reps', manual: true, medir: 'Fresco: máximo de HSPU kipping seguidos sin bajar de la pared.' },
  { clave: 'hsw_tramos', nombre: 'HSW en tramos', unidad: 'm', manual: true, medir: 'Metros de handstand walk en un tramo sin caer (anota el mejor tramo; 3 tramos con 1′ de pausa).' },
  { clave: '2km', nombre: 'Test 2 km', unidad: 'min:seg', medir: 'Test de 2 km en pista o cinta al 100 %, tras el permiso clínico (no hay tests formales antes de la operación).' }
];
INDICADORES_.push(
  { clave: 'fs', nombre: 'e1RM front squat', unidad: 'kg', mejorEs: 'mayor', tipo: 'num', codigos: ['C02'] },
  { clave: 'jerk', nombre: 'e1RM split jerk', unidad: 'kg', mejorEs: 'mayor', tipo: 'num', codigos: ['W23', 'W24', 'W34'] },
  { clave: 'vc', nombre: 'Velocidad crítica', unidad: 'm/s', mejorEs: 'mayor', tipo: 'num', codigos: ['W04', 'R03'] },
  { clave: 'echo10', nombre: 'Cal Echo 10′', unidad: 'cal', mejorEs: 'mayor', tipo: 'num', codigos: ['R01', 'W03'] },
  { clave: 'rmu_fatiga', nombre: 'RMU UB · en fatiga', unidad: 'reps', mejorEs: 'mayor', tipo: 'num', codigos: ['M49'] },
  { clave: 'hspu_kip', nombre: 'HSPU kipping UB', unidad: 'reps', mejorEs: 'mayor', tipo: 'num', codigos: ['W15', 'W16'] },
  { clave: 'hsw_tramos', nombre: 'HSW en tramos', unidad: 'm', mejorEs: 'mayor', tipo: 'num', codigos: ['W32'] }
);
/** Máximo estimado (kg) de cada marca de fuerza: 1RM/Kilos tal cual; 3RM y 5RM con Epley (kg × (1 + reps/30)). [{fecha, v, txt}] */
function e1rmSerie_(patron) {
  var out = [];
  v29Seguro_(HOJAS.MARCAS).forEach(function (m) {
    var mov = norm(m.MOVIMIENTO).trim(), tipo = norm(m.TIPO).replace(/\s/g, '');
    if (!patron.test(mov)) return;
    var n = tipo === '1RM' || tipo === 'KILOS' ? 1 : tipo === '3RM' ? 3 : tipo === '5RM' ? 5 : 0; if (!n) return;
    var f = celdaIso_(m.FECHA), v = v29Num_(m.VALOR); if (!f || v == null) return;
    var e = n === 1 ? v : v * (1 + n / 30); e = v29Redondea_(e, 1);
    out.push({ fecha: f, v: e, txt: String(e).replace('.', ',') });
  });
  return out.sort(function (a, b) { return a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0; });
}
/** Velocidad crítica (m/s) por pares de tests: cada test de 5 km con el test de 2 km más cercano anterior o igual. */
function velocidadCritica_() {
  var t2 = tests2kCarrera_(), t5 = [];
  v29Seguro_(HOJAS.CARRERA).forEach(function (r) {
    var km = v29Num_(r['DISTANCIA (km)']), seg = segundos_(r.TIEMPO), f = celdaIso_(r.FECHA);
    if (f && seg > 0 && km != null && km >= 4.8 && km <= 5.2) t5.push({ fecha: f, seg: seg });
  });
  var out = [];
  t5.forEach(function (c) {
    var a = t2.filter(function (t) { return t.fecha <= c.fecha && t.seg < c.seg; }).pop() || t2.filter(function (t) { return t.seg < c.seg; })[0];
    if (!a) return;
    var vc = v29Redondea_(3000 / (c.seg - a.seg), 2);
    out.push({ fecha: c.fecha, v: vc, txt: String(vc).replace('.', ',') });
  });
  return out;
}
function serieExtraPanel_(clave) {
  if (clave === 'fs') return e1rmSerie_(/FRONT SQUAT/);
  if (clave === 'jerk') return e1rmSerie_(/SPLIT JERK|^JERK$|PUSH JERK/);
  if (clave === 'vc') return velocidadCritica_();
  return null;
}
function panel10_(R) {
  var porClave = {}; ((R && R.indicadores) || []).forEach(function (i) { porClave[i.clave] = i; });
  return PANEL10_.map(function (p) {
    var ind = v29Ind_(p.clave) || { clave: p.clave, mejorEs: 'mayor', tipo: 'num' }, base = porClave[p.clave] || {}, serie = null, soloMan = false;
    try { serie = serieExtraPanel_(p.clave); } catch (e) { Logger.log('Panel10 · ' + p.clave + ': ' + e); }
    var ultimo = base.ultimo || null, anterior = base.anterior || null, mejor = base.mejor || null, tend = base.tendencia || '';
    if (!serie && !porClave[p.clave]) { try { serie = serieIndicador_(p.clave).filter(function (x) { return x.v != null; }); soloMan = true; } catch (e2) { serie = null; } }   // sin el resultado de rendimiento_: se lee la serie manual
    if (p.clave === 'snatch') {   // e1RM de marcas: 1RM/Kilos y 3RM/5RM estimados
      var sn = e1rmSerie_(/^SNATCH$|SQUAT SNATCH/); if (sn.length) serie = sn;
    }
    if (serie) {
      // serie manual guardada (APP · RENDIMIENTO) + serie calculada: manda lo más reciente
      var man = soloMan ? [] : serieIndicador_(p.clave).filter(function (s) { return s.v != null; }), todo = serie.concat(man).sort(function (a, b) { return a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0; });
      ultimo = todo.length ? todo[todo.length - 1] : null; anterior = todo.length > 1 ? todo[todo.length - 2] : null;
      var mv = todo.length ? v29Mejor_(ind, todo.map(function (s) { return s.v; })) : null; mejor = mv == null ? null : todo.filter(function (s) { return s.v === mv; })[0];
      tend = ultimo && anterior ? (ultimo.v === anterior.v ? 'igual' : v29Supera_(ind, ultimo.v, anterior.v) ? 'mejora' : 'empeora') : '';
    }
    return { clave: p.clave, nombre: p.nombre, unidad: p.unidad, manual: !!p.manual, medir: p.medir, ultimo: ultimo, mejor: mejor, tendencia: tend, nota: p.clave === 'vc' && !ultimo ? 'Con 2 km + 5 km salen la velocidad crítica y la distancia anaeróbica.' : '' };
  });
}

// ---------- sueño ≥8 h ----------
function suenoHoja_() {
  try { return hojaMia_(HOJAS.SUENO); }
  catch (e) { olvidarCabeceras_(); var esq = {}; esq[HOJAS.SUENO] = ESQUEMA[HOJAS.SUENO]; prepararEsquema_(miLibro_(), esq); return hojaMia_(HOJAS.SUENO); }
}
/** {iso: 'Sí'|'No'} de la semana (lunes a domingo). */
function suenoSemana_(lunes) {
  var fin = sumarDias(lunes, 6), out = {};
  v29Seguro_(HOJAS.SUENO).forEach(function (r) { var f = celdaIso_(r.FECHA); if (f && f >= lunes && f <= fin && /^(Sí|No)$/.test(String(r['≥8 H']).trim())) out[f] = String(r['≥8 H']).trim(); });
  return out;
}
/** Guarda (o borra con ok vacío) el sí/no del día. */
function suenoGuardar_(b) {
  var iso = celdaIso_(b && b.iso) || hoyIso_(); if (iso > hoyIso_()) throw new Error('fecha_futura');
  var v = String((b && b.ok) || '').trim(); if (v && !/^(Sí|No)$/.test(v)) throw new Error('valor_no_valido');
  suenoHoja_();
  var ya = listar_(HOJAS.SUENO).filter(function (r) { return celdaIso_(r.FECHA) === iso; })[0];
  bloqueo_(function () {
    if (ya) actualizarFila_(HOJAS.SUENO, ya._fila, { '≥8 H': v, REGISTRADO: ahora_() });
    else if (v) anadirFila_(HOJAS.SUENO, { FECHA: isoAFecha(iso), '≥8 H': v, REGISTRADO: ahora_() });
  });
  MEMO = null;
  return suenoSemana_(lunesDe_(iso));
}
/** Recuento de la semana que empieza en «lunes»: {n, registradas, texto}. */
function suenoResumen_(lunes) {
  var s = suenoSemana_(lunes), ks = Object.keys(s), n = ks.filter(function (k) { return s[k] === 'Sí'; }).length;
  return { n: n, registradas: ks.length, texto: n + ' noches de 7 con ≥8 h' + (ks.length < 7 ? ' (' + ks.length + ' registradas; el sueño es opcional)' : '') };
}

// ---------- pool de ejercicios por carencia ----------
function poolCarenciaDe_(prioridad) { var p = String(prioridad || '').split('·'); return (p.length > 1 ? p.slice(0, -1).join('·') : p[0]).trim() || String(prioridad || '').trim(); }
/** Crea la pestaña si falta y vuelca las metas que salieron de las obligatorias (sin duplicar). Devuelve las filas nuevas. */
function poolSincronizar_() {
  var sh = hojaMotorUso_(HOJAS.POOL), ya = {};
  listarHoja_(HOJAS.POOL).forEach(function (r) { ya[r.META_ID + '|' + r['CÓDIGO']] = 1; });
  var cat = {}; try { cat = catalogo_(); } catch (e) {}
  var nuevas = [];
  listar_(HOJAS.METAS).forEach(function (m) {
    var sale = norm(m.ACTIVA).trim() === 'NO' || /\bPOOL\b|SALE DE OBLIGATORI/.test(norm(m.NOTAS));
    if (!sale || !m.ID || /^(OP\d|RC1)$/.test(String(m['CÓDIGOS']).trim())) return;
    codigosDe_(m['CÓDIGOS']).forEach(function (c) {
      if (ya[m.ID + '|' + c]) return;
      nuevas.push({ CARENCIA: poolCarenciaDe_(m.PRIORIDAD), MOVIMIENTO: m['ESTÍMULO'] || (cat[c] && cat[c].NOMBRE) || c, 'CÓDIGO': c, META_ID: m.ID,
        MOTIVO: 'Salió de las metas obligatorias: ' + String(m.NOTAS || '').slice(0, 160), ORIGEN: 'META', ACTIVO: 'Sí', ACTUALIZADO: ahora_() });
    });
  });
  if (nuevas.length) bloqueo_(function () { nuevas.forEach(function (o) { anadirFila_(HOJAS.POOL, o); }); });
  return nuevas;
}
/** v0.40 · el pool solo cambia si cambian las metas: en la ruta de guardar se sincroniza como mucho una vez por hora. */
function poolSincronizarSiToca_() {
  var c = CacheService.getScriptCache(); if (c.get('pool_sinc')) return [];
  var r = poolSincronizar_(); try { c.put('pool_sinc', '1', 3600); } catch (e) {} return r;
}
/** Sugerencia del pool tras feedback negativo de un bloque con esos códigos: otro movimiento de la misma carencia. */
function poolSugerir_(codigos) {
  var cods = codigosDe_(codigos), fila = null;
  var filas; try { filas = listarHoja_(HOJAS.POOL).filter(function (r) { return norm(r.ACTIVO).trim() !== 'NO'; }); } catch (e) { return null; }
  filas.forEach(function (r) { if (!fila && cods.indexOf(String(r['CÓDIGO']).trim()) >= 0) fila = r; });
  if (!fila) return null;
  var otros = filas.filter(function (r) { return r.CARENCIA === fila.CARENCIA && cods.indexOf(String(r['CÓDIGO']).trim()) < 0; });
  var s = otros[0]; if (!s) return null;
  return { carencia: s.CARENCIA, movimiento: s.MOVIMIENTO, codigo: s['CÓDIGO'], motivo: 'Mismo trabajo para «' + s.CARENCIA + '» con otro ejercicio del pool.' };
}
