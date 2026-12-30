// ===================== v0.44 · BANCO DE PENDIENTES (Pablo, 05/12/2026) =====================
/*
 * «A partir de ahora lo de Pendientes no se programa automáticamente para la semana siguiente.»
 *  · Pestaña nueva «APP · BANCO PENDIENTES» (HOJAS.PENDIENTES apunta aquí: todo lo que antes iba a APP · PENDIENTES —no hecho, no hacer,
 *    molestia, reestructurar, quitar de la hoja— cae ahora en el banco). «APP · PENDIENTES» queda como histórico (solo lectura para la app).
 *    Al crearse el banco se copian las filas «Pendiente» del histórico (ID igual) y en el histórico pasan a «Migrado».
 *  · Orden del banco: primero los bloques por TIER (SS > S > A) y PRIORIDAD de la carencia (APP · CARENCIAS ↔ MOTOR · DOSIS por códigos),
 *    después los METCON; dentro, por fecha original. El banco se reordena solo al escribir en él.
 *  · ESTADO: Pendiente · Programado dd/mm · Descartado. «SEMANA QUE VIENE» = Sí → «Cargar extras» de la semana siguiente lo coloca
 *    con el motor de siempre; con «No» se queda esperando (no caduca).
 *  · v0.57 (Pablo 19/12): lo que no se completa en la semana pasa SOLO a la semana siguiente (Sí por defecto, salvo molestia),
 *    sin duplicar el estímulo, y si es una progresión se prolonga una semana (53_pendientes_progresion.gs).
 *  · «Programar ahora» (pend_programar): mejor hueco de la semana con el motor de colocación (contextoSemana_ / puntuarHuecos_, 48 h,
 *    dobles de la semana) + reglas de la dosis (exigente solo en días duros de Fabrik, máx. 2 intensos añadidos, tope de HSPU EXTRA). Si la semana está cargada,
 *    propone sustituir un EXTRA generado por la app (nunca Fabrik ni lo tuyo, salvo que lo elijas tú) con su motivo.
 *    Confirmar: hueco propuesto · sustituir el extra X · día/turno a mano · sustituir a mano cualquier bloque.
 */
HOJAS.PEND_ARCHIVO = 'APP · PENDIENTES';
HOJAS.PENDIENTES = 'APP · BANCO PENDIENTES';
var BANCO_CAB_ = ['ID', 'TIER', 'PRIORIDAD', 'CARENCIA', 'CLASE', 'BLOQUE', 'MIN', 'SEMANA QUE VIENE', 'ESTADO', 'CONTENIDO', 'CÓDIGOS', 'ORIGEN', 'FECHA ORIGINAL', 'ID_PLAN', 'TIPO',
  'MOTIVO', 'SEMANA DESTINO', 'ID PROGRAMADO', 'NOTAS', 'CREADO'];
ESQUEMA[HOJAS.PENDIENTES] = {
  cab: BANCO_CAB_, anchos: [80, 45, 70, 230, 75, 300, 45, 90, 120, 340, 90, 130, 95, 95, 85, 260, 100, 95, 240, 120],
  fechas: ['FECHA ORIGINAL'], negrita: 'BLOQUE', congelarCol: 2, color: '#f59e0b',
  listas: { TIER: ['SS', 'S', 'A', '—'], CLASE: ['BLOQUE', 'METCON'], 'SEMANA QUE VIENE': ['Sí', 'No'], TIPO: ['FABRIK', 'EXTRA', 'CARRERA', 'Z6–Z8', 'TÉCNICA', 'MOVILIDAD'] },
  colores: [['ESTADO', '^Descartado', '#eeeeee', '#8a8a8a'], ['ESTADO', '^Programado', '#e0f5e6'], ['SEMANA QUE VIENE', '^Sí', '#dbeafe'], ['ESTADO', '^Pendiente', '#fff7e0']]
};
if (typeof VISIBLES_ !== 'undefined' && VISIBLES_.indexOf(HOJAS.PENDIENTES) < 0) VISIBLES_.push(HOJAS.PENDIENTES);
['pendientes_banco', 'pend_propuesta'].forEach(function (a) { if (SOLO_LECTURA_.indexOf(a) < 0) SOLO_LECTURA_.push(a); });
var BANCO_ABIERTO_ = /^(Pendiente|Propuesto)$/i;        // en el banco, esperando (Propuesto = histórico de v0.43)
var BANCO_COLOCADO_ = /^(Programado|Propuesto|Reprogramado)\b/i;
var PEND_UMBRAL_ = 6;                                    // puntos del motor por encima de los cuales el hueco ya no es «razonable»

// ---------- 1 · pestaña, migración y orden ----------
/** Crea el banco (lo llama hojaMia_ la primera vez que hace falta) y copia las filas «Pendiente» del histórico. */
function bancoCrear_() {
  var ss = miLibro_(), esq = {}; esq[HOJAS.PENDIENTES] = ESQUEMA[HOJAS.PENDIENTES];
  if (!ss.getSheetByName(HOJAS.PENDIENTES)) prepararEsquema_(ss, esq);
  var sh = ss.getSheetByName(HOJAS.PENDIENTES); sh._rte = HOJAS.PENDIENTES; HOJAS_ABIERTAS_[HOJAS.PENDIENTES] = sh;
  try { bancoMigrar_(); } catch (e) { Logger.log('Banco · migración: ' + e); }
  return sh;
}
/** Idempotente: filas «Pendiente» (o «Propuesto») de APP · PENDIENTES que aún no están en el banco. Devuelve cuántas. */
function bancoMigrar_() {
  var old = miLibro_().getSheetByName(HOJAS.PEND_ARCHIVO); if (!old) return 0;
  var ya = {}; listarHoja_(HOJAS.PENDIENTES).forEach(function (r) { if (r.ID) ya[r.ID] = 1; });
  var plan = {}; try { listar_(HOJAS.PLAN).forEach(function (r) { plan[r.ID] = r; }); } catch (e) {}
  var filas = listarHoja_(HOJAS.PEND_ARCHIVO).filter(function (r) { return r.ID && BANCO_ABIERTO_.test(String(r.ESTADO).trim()) && !ya[r.ID]; });
  if (!filas.length) return 0;
  var nuevas = filas.map(function (p) {
    var o = plan[p.ID_PLAN] || {};
    var base = Object.assign({}, o, { ID: p.ID_PLAN, 'TÍTULO': p.BLOQUE || o['TÍTULO'], CONTENIDO: p.CONTENIDO || o.CONTENIDO || '', MIN: p.MIN || o.MIN || '', FECHA: p['FECHA ORIGINAL'] || o.FECHA, ORIGEN: p.TIPO || o.ORIGEN });
    return bancoFilaDe_(base, p.MOTIVO, { ID: p.ID, CREADO: p.CREADO, NOTAS: p.NOTAS || '', ORIGEN: 'Migrado de APP · PENDIENTES' });
  });
  filasEnHoja_(HOJAS.PENDIENTES, nuevas);
  bloqueo_(function () { filas.forEach(function (p) { actualizarFila_(HOJAS.PEND_ARCHIVO, p._fila, { ESTADO: 'Migrado', NOTAS: ((p.NOTAS ? p.NOTAS + ' · ' : '') + '→ APP · BANCO PENDIENTES ' + ahora_()).slice(0, 1000) }); }); });
  MEMO = null; bancoOrdenar_();
  return nuevas.length;
}
function prepararBanco_() { hojaMia_(HOJAS.PENDIENTES); var n = bancoMigrar_(); bancoOrdenar_(); return n + ' filas migradas · banco ordenado (' + listarHoja_(HOJAS.PENDIENTES).length + ' filas)'; }
function bancoRangoTier_(t) { return t === 'SS' ? 3 : t === 'S' ? 2 : t === 'A' ? 1 : 0; }
/** Clave de orden: Pendientes primero; bloques (tier, prioridad) antes que metcons; luego fecha original. */
function bancoClave_(r) {
  var est = /^Pendiente/i.test(r.ESTADO) ? 0 : BANCO_COLOCADO_.test(r.ESTADO) ? 1 : 2, met = norm(r.CLASE) === 'METCON' ? 1 : 0;
  var pr = parseFloat(String(r.PRIORIDAD || '').replace(',', '.')); if (isNaN(pr)) pr = 99;
  return [est, met, met ? 0 : 3 - bancoRangoTier_(String(r.TIER || '').trim()), met ? 0 : pr, celdaIso_(r['FECHA ORIGINAL']) || '9999', String(r.CREADO || '')];
}
function bancoCmp_(a, b) { var ka = bancoClave_(a), kb = bancoClave_(b); for (var i = 0; i < ka.length; i++) { if (ka[i] < kb[i]) return -1; if (ka[i] > kb[i]) return 1; } return 0; }
/** Reescribe la pestaña en orden (solo si hace falta). Sin fórmulas en el banco: se escriben los valores tal cual. */
function bancoOrdenar_() {
  var sh = hojaMia_(HOJAS.PENDIENTES), filas = listarHoja_(HOJAS.PENDIENTES); if (filas.length < 2) return 0;
  var ord = filas.slice().sort(bancoCmp_);
  if (ord.every(function (r, i) { return r === filas[i]; })) return 0;
  var cab = cabeceras_(sh);
  bloqueo_(function () { sh.getRange(2, 1, ord.length, cab.length).setValues(ord.map(function (o) { return filaDe_(cab, o); })); });
  MEMO = null; return ord.length;
}

// ---------- 2 · carencia, tier y clase de un bloque ----------
var BANCO_CAR_ = null;
/** {tier, prioridad, carencia} por códigos: MOTOR · DOSIS (códigos dedicados, de conteo y accesorios) → APP · CARENCIAS (nombre y orden). */
function bancoCarencia_(cods) {
  if (!BANCO_CAR_) {
    var D = []; try { D = dsCatalogo_(); } catch (e) {}
    var C = []; try { C = focoCarencias_(); } catch (e2) {}
    BANCO_CAR_ = { D: D, C: C };
  }
  var hit = null, rango = function (d, c) { return d.ded === c || d.codsL.indexOf(c) >= 0 ? 2 : (d.accL || []).indexOf(c) >= 0 ? 1 : 0; };
  (cods || []).forEach(function (c) { BANCO_CAR_.D.forEach(function (d) {
    var r = rango(d, c); if (!r) return;
    var p = bancoRangoTier_(d.tier) * 10 + r;
    if (!hit || p > hit.p) hit = { p: p, d: d };
  }); });
  if (!hit) return { tier: '—', prioridad: '', carencia: 'Sin carencia asignada' };
  var car = BANCO_CAR_.C.filter(function (x) { return (x.est || []).some(function (e) { return norm(e).trim() === norm(hit.d.est).trim(); }); })[0];
  return { tier: (car && car.tier) || hit.d.tier, prioridad: car ? String(car.orden) : '', carencia: car ? car.carencia : hit.d.est + ' · ' + hit.d.comp };
}
function bancoEsMetcon_(r) {
  try { if (fbEsMetcon_(r)) return true; } catch (e) {}
  return /^\s*(METCON|WOD)\b/.test(norm(r['TÍTULO'] || r.BLOQUE || '')) || /\bMETCON\b/.test(norm(r['TÍTULO'] || ''));
}
/** Fila del banco a partir de una fila del PLAN (o algo con su forma). extra = columnas que mandan. */
function bancoFilaDe_(r, motivo, extra) {
  var txt = (r['TÍTULO'] || r.BLOQUE || '') + '\n' + (r.CONTENIDO || ''), cods = codigosDe_(r['CÓDIGOS']), met = bancoEsMetcon_(r);
  if (!cods.length) try { cods = codigosTexto_(txt, catalogo_(), met); } catch (e) { cods = []; }
  var car = bancoCarencia_(cods), tipo = r.ORIGEN || (String(r.ID || '').indexOf('F') === 0 ? 'FABRIK' : 'EXTRA');
  return Object.assign({ ID: nuevoId_(), TIER: car.tier, PRIORIDAD: car.prioridad, CARENCIA: car.carencia, CLASE: met ? 'METCON' : 'BLOQUE',
    BLOQUE: String(r['TÍTULO'] || r.BLOQUE || '').slice(0, 200), MIN: r.MIN || '', 'SEMANA QUE VIENE': 'No', ESTADO: 'Pendiente',
    CONTENIDO: String(r.CONTENIDO || '').slice(0, 4000), 'CÓDIGOS': cods.join('|'), ORIGEN: bancoOrigen_(motivo), 'FECHA ORIGINAL': r.FECHA ? isoAFecha(celdaIso_(r.FECHA)) : '',
    ID_PLAN: r.ID || '', TIPO: tipo, MOTIVO: String(motivo || '').slice(0, 1000), 'SEMANA DESTINO': '', 'ID PROGRAMADO': '', NOTAS: '', CREADO: ahora_() }, extra || {});
}
function bancoOrigen_(motivo) {
  var m = norm(motivo);
  return /CANCELAD/.test(m) ? 'Cancelado' : /NO HECHO/.test(m) ? 'No hecho' : /MOLESTIA/.test(m) ? 'Molestia' : /REESTRUCTUR/.test(m) ? 'Reestructuración' : /SIN HUECO/.test(m) ? 'Sin hueco' : 'No hacer';
}
/** Estado «Programado dd/mm» del día en que queda colocado. */
function bancoProgramado_(iso) { return 'Programado ' + isoAFecha(celdaIso_(iso) || hoyIso_()).slice(0, 5); }

// ---------- 3 · API: lista, marcar, descartar ----------
function bancoLista_() {
  hojaMia_(HOJAS.PENDIENTES);
  var filas = listar_(HOJAS.PENDIENTES).slice().sort(bancoCmp_), hace = sumarDias(hoyIso_(), -21);
  // se enseña lo que espera y lo colocado o descartado en las últimas 3 semanas (lo demás sigue en el Sheet)
  return filas.filter(function (r) { return /^Pendiente/i.test(r.ESTADO) || (celdaIso_(String(r.CREADO || '').slice(0, 10)) || '9999') >= hace || (celdaIso_(r['SEMANA DESTINO']) || '') >= hace; }).map(function (r) {
    return { id: r.ID, tier: String(r.TIER || '—'), prioridad: r.PRIORIDAD, carencia: r.CARENCIA, clase: r.CLASE || 'BLOQUE', titulo: r.BLOQUE, min: r.MIN, sig: /^S[IÍ]$/i.test(String(r['SEMANA QUE VIENE']).trim()),
      estado: r.ESTADO, contenido: String(r.CONTENIDO || '').slice(0, 1500), origen: r.ORIGEN, fecha: celdaIso_(r['FECHA ORIGINAL']) || '', motivo: r.MOTIVO, destino: celdaIso_(r['SEMANA DESTINO']) || '', notas: r.NOTAS || '' };
  });
}
function bancoFila_(id) {
  hojaMia_(HOJAS.PENDIENTES);
  var p = listar_(HOJAS.PENDIENTES).filter(function (r) { return r.ID === String(id || ''); })[0];
  if (!p) throw new Error('no_encontrado'); return p;
}
/** «Semana que viene» Sí/No. */
function bancoMarcar_(id, si) {
  var p = bancoFila_(id); if (!/^Pendiente/i.test(p.ESTADO)) throw new Error('ya_no_esta_pendiente');
  actualizarFila_(HOJAS.PENDIENTES, p._fila, { 'SEMANA QUE VIENE': si ? 'Sí' : 'No' }); MEMO = null;
}
/** Descartar o devolver al banco (Pendiente). */
function bancoEstado_(id, estado) {
  var p = bancoFila_(id), e = String(estado || '');
  if (!/^(Pendiente|Descartado)$/.test(e)) throw new Error('estado_no_valido');
  actualizarFila_(HOJAS.PENDIENTES, p._fila, { ESTADO: e, NOTAS: ((p.NOTAS ? p.NOTAS + ' · ' : '') + (e === 'Descartado' ? 'Descartado ' : 'Vuelve al banco ') + ahora_()).slice(0, 1000) });
  MEMO = null; bancoOrdenar_();
}

// ---------- 4 · programar ahora ----------
/** Bloque del PLAN que saldría del pendiente (sin fecha). */
function bancoBloque_(p) {
  var tipo = norm(p.TIPO), car = p.CARENCIA && !/^Sin carencia/.test(p.CARENCIA) ? ' Ataca: ' + p.CARENCIA + (p.TIER && p.TIER !== '—' ? ' (' + p.TIER + ')' : '') + '.' : '';
  return { ORIGEN: tipo && tipo !== 'FABRIK' ? p.TIPO : 'EXTRA', 'TÍTULO': (p.BLOQUE || 'Pendiente').slice(0, 200), BLOQUE: (p.BLOQUE || '').slice(0, 200), CONTENIDO: p.CONTENIDO || '',
    MIN: p.MIN || 15, 'CÓDIGOS': p['CÓDIGOS'] || '', INTENSIDAD: p.CLASE === 'METCON' ? 'RPE 7–8' : '', PENDIENTE_ID: p.ID,
    'POR QUÉ (cursiva)': 'Del banco de pendientes' + (p['FECHA ORIGINAL'] ? ' (original del ' + p['FECHA ORIGINAL'] + (p.MOTIVO ? ': ' + String(p.MOTIVO).slice(0, 120) : '') + ')' : '') + '.' + car };
}
/** ¿Es «intenso» para la ley 2 o fatigante (solo días duros de Fabrik)? */
function bancoIntenso_(o) { try { return dsIntensos_([Object.assign({ FECHA: '2000-01-01', TURNO: 'PM' }, o)]) > 0; } catch (e) { return /^(W04|R0\d)$/.test(codigosDe_(o['CÓDIGOS'])[0] || ''); } }
function bancoFatiga_(o, cand) { var f = false; try { f = dsFatiga_(o); } catch (e) {} return f || cand.duro || norm(o.ORIGEN) === 'Z6–Z8' || bancoEsMetcon_(o); }
/** Filas del PLAN de la semana (vivas) para las reglas de la dosis. */
function bancoSemana_(lunes, excluir) {
  var fin = sumarDias(lunes, 6);
  return listar_(HOJAS.PLAN).filter(function (r) { var d = celdaIso_(r.FECHA); return d >= lunes && d <= fin && !DS_EXCL_.test(String(r.ESTADO || '')) && (!excluir || r.ID !== excluir); });
}
/** Reglas de la semana que no dependen del hueco: máx. 2 intensos añadidos y tope de HSPU EXTRA. Devuelve los motivos que lo impiden. */
function bancoReglasSemana_(o, filas) {
  var mal = [], intenso = bancoIntenso_(o), nI = 0; try { nI = dsIntensos_(filas); } catch (e) {}
  if (intenso && nI >= 2) mal.push('ya hay ' + nI + ' intensos añadidos esta semana (máximo 2)');
  var tope = 70; try { tope = dsHspuTope_(); } catch (e2) {}
  var hs = 0, mio = 0; try { hs = dsHspuSemana_(filas); mio = dsHspuReps_(Object.assign({ ESTADO: 'PROGRAMADO' }, o)); } catch (e3) {}
  if (mio && hs + mio > tope) mal.push('pasaría de ' + tope + ' HSPU EXTRA en la semana (' + hs + ' + ' + mio + ')');
  return mal;
}
/** Penalizaciones propias del hueco. v0.57: lo exigente solo en días duros de Fabrik (los tranquilos y el jueves de transición, no). */
function bancoAjusteHueco_(h, o, cand) {
  if (bancoFatiga_(o, cand) && !flujoExigentePermitido_(h.iso)) { h.puntos += 10; h.choques = ['día tranquilo de Fabrik: lo exigente va a los días duros'].concat(h.choques || []); }
  return h;
}
function bancoLunesObjetivo_(b) { var hoy = hoyIso_(), l = lunesDe_(b && b.lunes || hoy); return l < lunesDe_(hoy) ? lunesDe_(hoy) : l; }
/** Propuesta: mejor hueco (si es razonable) o sustituciones; siempre con todos los huecos y los bloques de la semana para elegir a mano. */
function bancoPropuesta_(b) {
  var p = bancoFila_(b.id), lunes = bancoLunesObjetivo_(b), hoy = hoyIso_(), cat = catalogo_(), o = bancoBloque_(p), cand = candidatoDe_(o, cat);
  var ctx = contextoSemana_(lunes), filas = bancoSemana_(lunes), reglas = bancoReglasSemana_(o, filas);
  var desdeHoy = function (h) { return h.iso >= hoy; };
  var mejores = puntuarHuecos_(cand, ctx).filter(desdeHoy).map(function (h) { return bancoAjusteHueco_(h, o, cand); }).sort(function (a, c) { return a.puntos - c.puntos || (a.iso < c.iso ? -1 : 1); });
  var umbral = parseFloat(String(leerConfig_().pend_umbral || '').replace(',', '.')) || PEND_UMBRAL_;
  var hueco = !reglas.length && mejores[0] && mejores[0].puntos <= umbral ? mejores[0] : null;
  var todos = puntuarHuecos_(cand, ctx, true).filter(desdeHoy).map(function (h) { return bancoAjusteHueco_(h, o, cand); });
  var out = { id: p.ID, lunes: lunes, titulo: p.BLOQUE, carencia: p.CARENCIA, tier: p.TIER, min: o.MIN, hueco: hueco ? bancoHuecoTxt_(hueco) : null, alternativas: mejores.slice(hueco ? 1 : 0, hueco ? 3 : 2).map(bancoHuecoTxt_),
    cargada: !hueco, motivoCarga: !hueco ? (reglas.length ? reglas : mejores.length ? ['el mejor hueco tiene choques: ' + (mejores[0].choques || []).slice(0, 3).join('; ')] : ['no queda ningún hueco libre esta semana']) : [],
    sustituciones: [], todos: todos.map(bancoHuecoTxt_), bloques: bancoBloquesSemana_(lunes, hoy) };
  if (!hueco) out.sustituciones = bancoSustituciones_(p, o, lunes, hoy, cat);
  return out;
}
function bancoHuecoTxt_(h) { return { iso: h.iso, dia: h.dia || diaDe_(h.iso), turno: h.turno, puntos: h.puntos, motivos: (h.motivos || []).slice(0, 4), choques: (h.choques || []).slice(0, 4) }; }
/** Bloques de la semana desde hoy (para sustituir a mano). auto = lo generó la app (se puede proponer). */
function bancoBloquesSemana_(lunes, hoy) {
  var hechos = {}; try { listar_(HOJAS.REGISTRO).forEach(function (x) { if (x.ID_PLAN && x.HECHO === 'Sí') hechos[x.ID_PLAN] = 1; }); } catch (e) {}
  return bancoSemana_(lunes).filter(function (r) { return celdaIso_(r.FECHA) >= hoy && !hechos[r.ID] && /^(PROGRAMADO|BORRADOR)$/.test(r.ESTADO); }).sort(function (a, c) {
    var da = celdaIso_(a.FECHA), dc = celdaIso_(c.FECHA); return da !== dc ? (da < dc ? -1 : 1) : (a.TURNO === c.TURNO ? ordenNum_(a.ORDEN) - ordenNum_(c.ORDEN) : a.TURNO === 'AM' ? -1 : 1);
  }).map(function (r) { return { id: r.ID, iso: celdaIso_(r.FECHA), dia: diaDe_(celdaIso_(r.FECHA)), turno: r.TURNO === 'AM' ? 'AM' : 'PM', titulo: String(r['TÍTULO'] || r.BLOQUE || '').slice(0, 90), origen: r.ORIGEN, min: r.MIN, fabrik: norm(r.ORIGEN) === 'FABRIK', auto: bancoEsAuto_(r), estado: r.ESTADO }; });
}
function bancoEsAuto_(r) { return norm(r.ORIGEN) !== 'FABRIK' && /^auto/i.test(String(r.GENERADO || '')) && !r.PENDIENTE_ID; }
/** Extras que generó la app y se podrían cambiar por el pendiente: mismo hueco sin choques graves, menos prioridad (tier/ámbito) que el pendiente. */
function bancoSustituciones_(p, o, lunes, hoy, cat) {
  var pend = bancoRangoTier_(String(p.TIER || '').trim()), out = [];
  bancoBloquesSemana_(lunes, hoy).filter(function (x) { return x.auto; }).forEach(function (x) {
    var r = filaPlanId_(x.id); if (!r) return;
    var cods = codigosDe_(r['CÓDIGOS']); if (esIntocable_(cods)) return;   // carrera, P1–P4 y modo operación no se cambian
    var car = bancoCarencia_(cods), suyo = bancoRangoTier_(car.tier), amb = ''; try { amb = cods.length ? ambitoDeCodigo_(cods[0]) : ''; } catch (e) {}
    var ctx = contextoSemana_(lunes, x.id), cand = candidatoDe_(o, cat), filas = bancoSemana_(lunes, x.id);
    var h = puntuarHuecos_(cand, ctx, true).filter(function (y) { return y.iso === x.iso && y.turno === x.turno; })[0]; if (!h) return;
    h = bancoAjusteHueco_(h, o, cand);
    var reglas = bancoReglasSemana_(o, filas); if (reglas.length) return;
    var prio = (pend - suyo) * 4 + (amb === 'Mes' ? 2 : amb === 'Semana' ? -2 : 1), puntos = Math.round((h.puntos - prio) * 10) / 10;
    var motivo = [];
    if (pend > suyo) motivo.push('el pendiente ataca ' + (p.TIER || '') + (p.CARENCIA ? ' · ' + p.CARENCIA : '') + ' y «' + x.titulo + '» es ' + (car.tier !== '—' ? car.tier : 'sin carencia asignada'));
    else if (pend === suyo) motivo.push('misma prioridad (' + (p.TIER || '—') + ')');
    if (amb === 'Mes') motivo.push('«' + x.titulo + '» es una dosis mensual: se recoloca otra semana');
    motivo.push(h.choques.length ? 'en su hueco: ' + h.choques.slice(0, 2).join('; ') : 'su hueco (' + x.dia.toLowerCase() + ' ' + x.turno + ') queda sin choques');
    out.push({ id: x.id, titulo: x.titulo, iso: x.iso, dia: x.dia, turno: x.turno, puntos: puntos, recomendado: pend >= suyo && !h.choques.length, motivo: motivo.join(' · ') });
  });
  return out.sort(function (a, c) { return (c.recomendado ? 1 : 0) - (a.recomendado ? 1 : 0) || a.puntos - c.puntos; }).slice(0, 4);
}
/** Orden dentro de la sesión: AM al final de la mañana; PM antes del primer bloque de Fabrik (antes de la clase). */
function bancoOrden_(iso, turno, excluir) {
  var bl = listar_(HOJAS.PLAN).filter(function (r) { return celdaIso_(r.FECHA) === iso && (r.TURNO === 'AM' ? 'AM' : 'PM') === turno && r.ID !== excluir && !/^(SUSTITUIDO|OCULTO|PROPUESTA)$/.test(r.ESTADO); })
    .map(function (r) { return { o: ordenNum_(r.ORDEN), fab: norm(r.ORIGEN) === 'FABRIK' }; }).sort(function (a, b) { return a.o - b.o; });
  if (turno === 'AM') return bl.length ? bl[bl.length - 1].o + 1 : 10;
  var f0 = bl.filter(function (x) { return x.fab; })[0];
  if (!f0) return bl.length ? bl[bl.length - 1].o + 1 : 80;
  var pre = bl.filter(function (x) { return x.o < f0.o; });
  return Math.round((pre.length ? (pre[pre.length - 1].o + f0.o) / 2 : f0.o - 1) * 1000) / 1000;
}
/**
 * Confirmar «programar ahora». b = { id, modo, iso, turno, sustituye, alBanco }
 *  modo 'hueco'      → en el día/turno dado (el propuesto o el que elijas a mano)
 *  modo 'sustituir'  → ocupa el hueco del bloque «sustituye»: un extra pasa a SUSTITUIDO; un bloque de Fabrik o tuyo, a CANCELADO
 *                      (con alBanco = true, el sustituido entra en el banco).
 * Queda PROGRAMADO con candado (lo has decidido tú: «Rehacer extras» no lo mueve) y el pendiente pasa a «Programado dd/mm».
 */
function bancoProgramar_(b) {
  var p = bancoFila_(b.id); if (!/^Pendiente/i.test(p.ESTADO)) throw new Error('ya_no_esta_pendiente');
  var o = bancoBloque_(p), iso, turno, orden, x = null;
  if (b.modo === 'sustituir') {
    x = filaPlanId_(b.sustituye); if (!x) throw new Error('no_encontrado');
    if (!/^(PROGRAMADO|BORRADOR)$/.test(x.ESTADO)) throw new Error('ese_bloque_no_esta_programado');
    iso = celdaIso_(x.FECHA); turno = x.TURNO === 'AM' ? 'AM' : 'PM'; orden = ordenNum_(x.ORDEN);
  } else if (b.modo === 'hueco') {
    iso = celdaIso_(b.iso); turno = b.turno === 'AM' ? 'AM' : 'PM'; if (!iso) throw new Error('faltan_datos');
    orden = bancoOrden_(iso, turno);
  } else throw new Error('modo_no_valido');
  if (iso < hoyIso_()) throw new Error('fecha_pasada');
  var id = nuevoId_(), fila = Object.assign(o, { ID: id, FECHA: isoAFecha(iso), 'DÍA': diaDe_(iso), TURNO: turno, ORDEN: orden, ESTADO: 'PROGRAMADO', REEMPLAZA: x ? x.ID : '',
    GENERADO: 'manual ' + ahora_() + ' (candado · desde el banco de pendientes)', ACTUALIZADO: ahora_() });
  if (x) fila['POR QUÉ (cursiva)'] += ' Sustituye a «' + (x['TÍTULO'] || x.BLOQUE) + '».';
  bloqueo_(function () {
    if (x) {
      var fab = norm(x.ORIGEN) === 'FABRIK', nuevo = fab || !bancoEsAuto_(x) ? 'CANCELADO' : 'SUSTITUIDO';
      filasPlanId_(x.ID).forEach(function (r) { actualizarFila_(HOJAS.PLAN, r._fila, { ESTADO: nuevo, CAMBIO_ID: 'BANCO:' + p.ID, ACTUALIZADO: ahora_() }); });
      if (b.alBanco && !pendienteAbiertoDe_(x.ID)) anadirPendiente_(x, 'Sustituido por «' + p.BLOQUE + '» (banco de pendientes)');
    }
    anadirFila_(HOJAS.PLAN, fila);
    actualizarFila_(HOJAS.PENDIENTES, p._fila, { ESTADO: bancoProgramado_(iso), 'SEMANA DESTINO': isoAFecha(lunesDe_(iso)), 'ID PROGRAMADO': id, 'SEMANA QUE VIENE': 'No',
      NOTAS: ((p.NOTAS ? p.NOTAS + ' · ' : '') + 'Programado ' + diaDe_(iso).toLowerCase() + ' ' + isoAFecha(iso).slice(0, 5) + ' ' + turno + (x ? ' en lugar de «' + (x['TÍTULO'] || x.BLOQUE) + '»' : '') + ' (' + ahora_() + ')').slice(0, 1000) });
  });
  MEMO = null; try { bancoOrdenar_(); } catch (e) {}
  try { refrescarHojaSemana_(iso); } catch (e2) {}
  return { id: id, iso: iso, turno: turno, sustituido: x ? { id: x.ID, titulo: x['TÍTULO'] || x.BLOQUE } : null };
}
/** El bloque recolocado desde el banco se quitó o volvió a borrador eliminado: el pendiente vuelve a esperar. */
function bancoLiberar_(pendId) {
  var p = listar_(HOJAS.PENDIENTES).filter(function (r) { return r.ID === pendId; })[0];
  if (p && BANCO_COLOCADO_.test(p.ESTADO)) actualizarFila_(HOJAS.PENDIENTES, p._fila, { ESTADO: 'Pendiente', 'SEMANA DESTINO': '', 'ID PROGRAMADO': '' });
}
/** Acciones de la API del banco. */
function bancoApi_(a, b) {
  if (a === 'pend_marcar') bancoMarcar_(b.id, !!b.si);
  else if (a === 'pend_estado') bancoEstado_(b.id, b.estado);
  else if (a === 'pend_propuesta') return { ok: true, propuesta: conMemo_(function () { return bancoPropuesta_(b); }) };
  else if (a === 'pend_programar') { var r = bancoProgramar_(b); return { ok: true, programado: r, banco: bancoLista_(), semana: semanaCompleta_(b.ver || r.iso) }; }
  return { ok: true, banco: bancoLista_() };
}

// ---------- 5 · utilidades compartidas ----------
var BANCO_SUCIO_ = false;
/** ¿Marcado para la semana que viene? */
function bancoSi_(p) { return /^S[IÍ]$/i.test(String((p && p['SEMANA QUE VIENE']) || '').trim()); }
/** Tras una escritura (API o Sheet): si entró algo en el banco, se reordena una vez. */
function bancoOrdenarSiToca_() { if (!BANCO_SUCIO_) return 0; BANCO_SUCIO_ = false; MEMO = null; return bancoOrdenar_(); }
