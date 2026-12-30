// ===================== v0.48 · DOSIS OBJETIVO POR FASE + RELLENO HASTA EL OBJETIVO + INFORME SS / S DE LA SEMANA (Pablo, 07/12/2026) =====================
/*
 * 1 · Dosis OBJETIVO por fase (columna «OBJETIVO FASE» de MOTOR · DOSIS; «MÍNIMO» se queda como suelo):
 *       Motor: Z2 carrera 110′ (hasta 150′) + ergo Z2 40′ (hasta 60′) + 1 calidad + 1 Z6–Z8 · HSPU: 2 de calidad + 1 en fatiga · RMU: técnica + estricto/lastrado + fatiga.
 *       Volumen de Motor: +10 % por semana del ciclo de 4 (cicloExtras_: S1 → S3) y S4 de descarga (−35 %, también baja el suelo esa semana).
 *       En S4 el resto de SS vuelve al mínimo. Rampa del modo operación solo si hay op_fecha_* en APP · CONFIG (opRampa_ ya devuelve 1 sin fechas).
 *     % SS = media de Motor, HSPU y RMU medidos contra el OBJETIVO (cada componente y cada pilar con tope 100 %).
 * 2 · Relleno del generador (tras dosisSemana_, que ya asegura el mínimo): añade en los días con hueco hasta el objetivo, en orden SS > S > A.
 *       Fabrik manda (si su sesión ya da la dosis, no se apila: el accesorio ya lo pone 23_dosis) · máx. 2 intensos añadidos · ≥48 h entre intensos
 *       y entre días de HSPU · tope HSPU EXTRA (70) · presupuesto de extras 2,5–3,5 h/semana sin contar el Motor (recorte A → S → SS) ·
 *       S = 2 exposiciones por ciclo abierto · A = 3 microdosis de 5–8′ al final de la sesión.
 *       Solo toca filas nuevas del generador: nunca Fabrik, nada con candado (GENERADO «manual…» / «(candado)» o fila de una REESTRUCTURA)
 *       ni filas OCULTO / CANCELADO.
 * 3 · Informe SS / S de la semana: una fila por componente SS y por ciclo S abierto (Estímulo | Programado | Volumen·intensidad | Por qué | Objetivo),
 *     una línea por celda. Pestaña «APP · INFORME SEMANA» del Sheet principal (al cargar extras, al editar el plan, el domingo, por menú) y acción
 *     «informe_semana» para la app.
 * Repo público: sin datos personales ni de salud; las cifras salen de MOTOR · DOSIS y del plan.
 */
HOJAS.INFORME = 'APP · INFORME SEMANA';

// ---------- 1 · objetivo por fase ----------
var INF_OBJ_FASE_ = { 'MOT-Z2': 110, 'MOT-LARGA': 1, 'MOT-ERG': 40, 'MOT-CAL': 1, 'MOT-P': 1, 'HSPU-EST': 2, 'HSPU-FAT': 1, 'RMU-TEC': 1, 'RMU-COMP': 1, 'RMU-FAT': 1, 'AGR-DED': 2, 'LUM-DED': 2 };
var INF_TOPE_ = { 'MOT-Z2': 150, 'MOT-ERG': 60 };            // techo del objetivo con la progresión (+10 %/semana)
var INF_VOL_ = /^(MOT-Z2|MOT-ERG)$/, INF_PROG_ = [1, 1.1, 1.21, 0.65];   // S1 · S2 +10 % · S3 +21 % · S4 descarga −35 %
var INF_CAP_ = { W01: 90, W02: 50, W03: 45 };                 // minutos máximos de un bloque al alargarlo
DOSIS_BASE_.forEach(function (b) { if (b.obj == null) b.obj = INF_OBJ_FASE_[b.id] != null ? INF_OBJ_FASE_[b.id] : b.min; });
try { var esqD_ = ESQ_BD_[HOJAS.DOSIS]; if (esqD_.cab.indexOf('OBJETIVO FASE') < 0) { esqD_.cab.push('OBJETIVO FASE'); esqD_.anchos.push(95); } } catch (e) {}

/** Semana del ciclo de 4 (la de cicloExtras_: Fabrik o contador propio). */
function infFase_(lunes) {
  var k = 1; try { k = cicloExtras_(lunes).k || 1; } catch (e) {}
  return { k: k, desc: k === 4, txt: k === 4 ? 'S4/4 descarga −35 %' : 'S' + k + '/4' + (k > 1 ? ' +' + Math.round((INF_PROG_[k - 1] - 1) * 100) + ' %' : ' base') };
}
var INF_HOJA_OBJ_ = null;
function infObjHoja_() {
  if (INF_HOJA_OBJ_) return INF_HOJA_OBJ_;
  var o = {}; try { var sh = motorLibro_().getSheetByName(HOJAS.DOSIS); if (sh && sh.getLastRow() > 1) listarHoja_(HOJAS.DOSIS).forEach(function (r) { var v = dsNum_(r['OBJETIVO FASE'], NaN); if (!isNaN(v)) o[String(r.ID).trim()] = v; }); } catch (e) {}
  return (INF_HOJA_OBJ_ = o);
}
var dsCatalogoV047_ = dsCatalogo_;
dsCatalogo_ = function () {
  var H = infObjHoja_();
  return dsCatalogoV047_().map(function (o) { o.obj = H[o.id] != null ? H[o.id] : (o.obj != null ? o.obj : o.min); return o; });
};
var dsCoberturaV047_ = dsCobertura_;
dsCobertura_ = function (lunes, plan, reg, opts) {
  var cob = dsCoberturaV047_(lunes, plan, reg, opts), F = infFase_(lunes), rampa = 1;
  try { rampa = opRampa_(sumarDias(lunes, 3), ['deporte']); } catch (e) {}
  var r1 = function (v, m) { return m > 0 ? Math.min(1, v / m) : 1; }, r2 = function (v) { return Math.round(v * 100) / 100; };
  cob.forEach(function (c) {
    var D = c.D || {};
    if (c.tier === 'SS' && c.per !== 'Mes' && D.id) {
      var vol = INF_VOL_.test(D.id), base = Math.max(D.min, dsNum_(D.obj, D.min));
      var o = (vol ? Math.min(INF_TOPE_[D.id] || 1e9, base * INF_PROG_[F.k - 1]) : (F.desc ? D.min : base)) * rampa;
      if (vol && F.desc && o < c.min) { c.min = r2(o); c.pProg = r1(c.prog, c.min); c.pHecho = r1(c.hecho, c.min); c.pFab = r1(c.fab, c.min); c.descarga = true; }   // la descarga baja también el suelo
      c.obj = Math.round(o * 100) / 100;
    } else c.obj = c.min;
    c.fase = F.k; c.pObjProg = r1(c.prog, c.obj); c.pObjHecho = r1(c.hecho, c.obj); c.pObjFab = r1(c.fab, c.obj);
  });
  return cob;
};
// % SS y semáforo de SS contra el objetivo (S y A siguen contra su mínimo)
// El bloque dedicado de fuerza de componentes (M30C, que se guarda como M30) contaba como técnica y no como componentes: se reconoce por su contenido.
var dsValorFilaV047_ = dsValorFila_;
dsValorFila_ = function (D, r) {
  var x = dsValorFilaV047_(D, r);
  if (D.medida === 'rmuComp' && !x.v && !dsEsFab_(r) && /DOMINADA ESTRICTA LASTRADA|FONDOS? EN ANILLAS LASTRAD|WEIGHTED (STRICT )?PULL/.test(norm(r.CONTENIDO))) return { v: 1, nota: 'bloque de fuerza de componentes', conf: 1 };
  return x;
};
var dsResumenV047_ = dsResumen_;
dsResumen_ = function (cob, prev, lunes, ciclos) {
  var g = [];
  (cob || []).forEach(function (c) { if (c.tier === 'SS' && c.pObjProg != null) { g.push([c, c.pProg, c.pHecho]); c.pProg = c.pObjProg; c.pHecho = c.pObjHecho; } });
  var R; try { R = dsResumenV047_(cob, prev, lunes, ciclos); } finally { g.forEach(function (x) { x[0].pProg = x[1]; x[0].pHecho = x[2]; }); }
  R.ss.contraObjetivo = true;
  return R;
};
// «configurar»: columna OBJETIVO FASE en MOTOR · DOSIS (las celdas vacías se rellenan con la cifra de la fase; lo que hayas escrito no se toca)
var prepararDosisV047_ = prepararDosis_;
prepararDosis_ = function () {
  var msg = prepararDosisV047_(), n = 0, c = leerConfig_();
  if (c.extras_presupuesto_min === undefined) ponerConfig_('extras_presupuesto_min', '150', 'v0.48 · presupuesto de extras por semana encima de Fabrik (min, sin contar el Motor: carrera/ergo/Z6–Z8)');
  if (c.extras_presupuesto_max === undefined) ponerConfig_('extras_presupuesto_max', '240', 'v0.48.1 · tope semanal de extras (min, sin Motor) = 6 sesiones × 40′. Recorte: A → S → SS');
  if (c.extras_sesion_min === undefined) ponerConfig_('extras_sesion_min', '25', 'v0.48.1 · Pablo 07/12: extras por sesión 25–40′ contando transiciones y descansos (el Motor va aparte)');
  if (c.extras_sesion_max === undefined) ponerConfig_('extras_sesion_max', '40', 'v0.48.1 · tope de extras por sesión (min) contando transiciones; el Motor no cuenta');
  if (c.extras_transicion_min === undefined) ponerConfig_('extras_transicion_min', '2', 'v0.48.1 · minutos de transición por bloque extra (se suman al tope por sesión)');
  try {
    hojaMotorUso_(HOJAS.DOSIS); asegurarColumna_(HOJAS.DOSIS, 'OBJETIVO FASE');
    var por = {}; DOSIS_BASE_.forEach(function (b) { por[b.id] = b; });
    var filas = listarHoja_(HOJAS.DOSIS);
    bloqueo_(function () { filas.forEach(function (r) { var b = por[String(r.ID).trim()]; if (b && !String(r['OBJETIVO FASE'] || '').trim()) { actualizarFila_(HOJAS.DOSIS, r._fila, { 'OBJETIVO FASE': String(b.obj) }); n++; } }); });
    INF_HOJA_OBJ_ = null;
  } catch (e) { return msg + ' · objetivo fase: ' + e; }
  return msg + ' · ' + n + ' objetivos de fase en «' + HOJAS.DOSIS + '»';
};

// ---------- 2 · relleno hasta el objetivo ----------
var INF_MOTOR_ = /^(W0[1-6]|R0[1-4]|V01)$/;
function infPresupuesto_() { var c = {}; try { c = leerConfig_(); } catch (e) {} var a = dsNum_(c.extras_presupuesto_min, 150), b = dsNum_(c.extras_presupuesto_max, 240); return { min: a, max: Math.max(a, b), sesMin: dsNum_(c.extras_sesion_min, 25), sesMax: dsNum_(c.extras_sesion_max, 40), trans: dsNum_(c.extras_transicion_min, 2) }; }
/** Minutos de extras por sesión (fecha|turno), sin Fabrik ni Motor, + transición por bloque. Pablo 07/12: 25–40′ por sesión. */
function infSesMin_(filas, trans) {
  var m = {}; (filas || []).forEach(function (r) { if (dsEsFab_(r) || infEsMotor_(r) || infEsClase_(r) || infFueraComputo_(r) || norm(r.ORIGEN) === 'OPERACION') return; var mn = dsNum_(r.MIN, 0); if (!mn) return;
    var k = celdaIso_(r.FECHA) + '|' + (norm(r.TURNO) === 'AM' ? 'AM' : 'PM'); m[k] = (m[k] || 0) + mn + (trans || 0); }); return m;
}
/** Días en los que añadir mm′ (+ transición) pasaría alguna sesión del tope por sesión. */
function infDiasLlenos_(filas, mm, P) { var m = infSesMin_(filas, P.trans), ev = {}; Object.keys(m).forEach(function (k) { if (m[k] + mm + P.trans > P.sesMax) ev[k.split('|')[0]] = 1; }); return ev; }
function infEsMotor_(r) { var cs = codigosDe_(r['CÓDIGOS']); return /CARRERA|Z6/.test(norm(r.ORIGEN)) || (cs.length > 0 && cs.every(function (c) { return INF_MOTOR_.test(c); })); }
/** Minutos de extras de la semana: todo lo que no es Fabrik, ni Motor (carrera, ergo, Z6–Z8), ni modo operación. */
/** v0.48.2 · El metcon Z2 interpretado del jueves SUSTITUYE al de Gabi: es la clase, no un extra. */
function infEsClase_(r) { return /^METCON Z2 \(INTERPRETACION/.test(norm(r['TÍTULO'] || '')); }
/** v0.51.1 · Excepción de Pablo (13/12): bloques marcados «fuera de cómputo» (título) no cuentan para el tope de extras por sesión ni el de la semana. */
function infFueraComputo_(r) { return /FUERA DE COMPUTO/.test(norm((r && (r['TÍTULO'] || r.BLOQUE)) || '')) || infEsWarmup_(r); }
/** v0.59.1 · Pablo 19/12: el warm-up (8–12′) NO cuenta en el tiempo de extras; por eso tiene su propio límite. */
function infEsWarmup_(r) { return !!r && (norm(r.ORIGEN) === 'MOVILIDAD' || codigosDe_(r['CÓDIGOS']).indexOf('W41') >= 0); }
function infMinExtras_(filas) { return filas.reduce(function (a, r) { return a + (dsEsFab_(r) || infEsMotor_(r) || infEsClase_(r) || infFueraComputo_(r) || norm(r.ORIGEN) === 'OPERACION' ? 0 : dsNum_(r.MIN, 0)); }, 0); }
/** Filas que el generador nunca toca: Fabrik, con candado (a mano o de una reestructura) y ocultas o canceladas. */
function infIntocable_(r) {
  return !r || dsEsFab_(r) || /^MANUAL|CANDADO/.test(norm(r.GENERADO)) || !!String(r.REESTRUCTURA || '').trim() || /OCULTO|CANCELADO/.test(norm(r.ESTADO));
}
function infCerca_(dias) { var ev = {}; Object.keys(dias).forEach(function (d) { ev[d] = 1; ev[sumarDias(d, 1)] = 1; ev[sumarDias(d, -1)] = 1; }); return ev; }
function infDiasIntensos_(filas) {
  var k = {}; filas.forEach(function (r) { if (dsEsFab_(r)) return; if (codigosDe_(r['CÓDIGOS']).some(function (x) { return /^(W04|R01|R04|R02|R03)$/.test(x); })) k[celdaIso_(r.FECHA)] = 1; }); return k;
}
function infDiasHspu_(filas) { var k = {}; filas.forEach(function (r) { if (/HSPU|HANDSTAND PUSH/.test(norm((r['TÍTULO'] || '') + ' ' + String(r.CONTENIDO || '').slice(0, 300)))) k[celdaIso_(r.FECHA)] = 1; }); return k; }
/** Días con exposición de un ciclo S (bloque propio, bloque que lo lleva dentro o el código del ciclo fuera de Fabrik). */
function infExposCiclo_(filas, x) {
  var cs = codigosDe_(x.c), t = norm('CICLO S · ' + x.n), d = {};
  filas.forEach(function (r) { if (dsEsFab_(r)) return; var txt = norm((r['TÍTULO'] || '') + ' ' + String(r.CONTENIDO || ''));
    if (txt.indexOf(t) >= 0 || codigosDe_(r['CÓDIGOS']).some(function (c) { return cs.indexOf(c) >= 0; })) d[celdaIso_(r.FECHA)] = 1; });
  return d;
}
function infDdmm_(iso) { return isoAFecha(iso).slice(0, 5); }
/** Coloca la 2.ª exposición de un ciclo S (mismo patrón que csSemana_: fbHueco_ + fbColocar_). */
function infPonerCiclo_(E, x, k, n, por, ev) {
  var G = null; try { if (typeof csGate_ === 'function') G = csGate_(E, x); } catch (e) { G = null; }
  if (G && G.salta) return null;
  var e = csE_(x), perm = {};
  E.ctx.dias.forEach(function (d, i) { if ((!E.permitidos || E.permitidos[d.iso]) && !ev[d.iso] && !((x.fam === 'metabolico' || x.fat) && !flujoExigentePermitido_(d.iso)) && (!G || !G.perm || G.perm[d.iso])) perm[d.iso] = 1; });
  var hh = null; try { hh = fbHueco_(Object.assign({}, E, { permitidos: perm }), e, 'prog', null, E.yaFB || []); } catch (eh) { hh = null; }
  if (!hh) return null;
  var o = { ORIGEN: x.fam === 'metabolico' || x.fam === 'fuerza' ? 'EXTRA' : 'TÉCNICA', 'TÍTULO': 'CICLO S · ' + x.n + ' · S' + (k + 1) + ' · 2.ª exposición',
    CONTENIDO: '2.ª EXPOSICIÓN DE LA SEMANA (misma S: calidad antes que carga)\n\n' + csContenido_(x, k, n, sumarDias(E.lunes, -7 * k)), INTENSIDAD: x.fam === 'metabolico' || x.fat ? '🟠 Interferencia RPE 7' : x.fam === 'fuerza' ? '🟠 Fuerza · RPE 7–8,5' : '🟢 Técnico',
    MIN: x.min, 'CÓDIGOS': x.c, 'POR QUÉ (cursiva)': por, 'CIENCIA (técnica · fisiología · biología)': x.ciencia || '', INTERFERENCIAS: '', CANTIDAD: '', _ds: true };
  fbColocar_(E, o, e, hh); (E.yaFB = E.yaFB || []).push({ iso: hh.iso, pierna: !!x.pierna }); if (x.inicio) csAlInicio_(E, o);
  return { o: o, iso: hh.iso };
}
/** Microdosis A al final de la sesión de ese día y turno. */
function infAlFinal_(E, o) {
  var ords = (E.plan || []).concat(E.nuevos).filter(function (r) { return r !== o && celdaIso_(r.FECHA) === celdaIso_(o.FECHA) && r.TURNO === o.TURNO && !DS_EXCL_.test(String(r.ESTADO || '')); }).map(function (r) { return ordenNum_(r.ORDEN); });
  if (ords.length) o.ORDEN = Math.round((Math.max.apply(null, ords) + 0.6) * 100) / 100;
}
/**
 * Rellena hasta el objetivo (SS > S > A) lo que dosisSemana_ dejó en el mínimo. Devuelve { items: {id: {t, e, m, c, como}}, presupuesto, recortes, fase }.
 * E.poner / E.ponerS (opcionales) sustituyen a dsPoner_ / infPonerCiclo_ (pruebas).
 */
function infRellenar_(E, out) {
  var R = { items: {}, recortes: [], anadidos: [] };
  if (!dsActiva_() || E.EXC) return R;
  var lunes = E.lunes, fin = sumarDias(lunes, 6), cat = dsCatalogo_(), reg = []; try { reg = E.reg || listar_(HOJAS.REGISTRO); } catch (e) {}
  var oc = {}; ((E.MBE && E.MBE.mb && E.MBE.mb.ocultos) || []).forEach(function (r) { oc[r.ID] = 1; });
  var semana = function (o) { var d = celdaIso_(o.FECHA); return o.ESTADO !== 'SIN HUECO' && d >= lunes && d <= fin; };
  var filasDe = function () { return dsFilas_(E.plan, lunes, fin, function (r) { return (E.esAuto && E.sim && E.esAuto(r)) || oc[r.ID]; }).concat(E.nuevos.filter(semana)); };
  var cobDe = function () { var per = periodoMes_(lunes); return dsCobertura_(lunes, E.plan, reg, { cat: cat, filas: filasDe(), mesFilas: dsFilas_(E.plan, per.desde, sumarDias(lunes, -1)).concat(filasDe()) }); };
  var tocable = function (o) { return E.nuevos.indexOf(o) >= 0 && !infIntocable_(o); };
  var poner0 = E.poner || dsPoner_, ponerS0 = E.ponerS || infPonerCiclo_;
  var F = infFase_(lunes), P = infPresupuesto_(), tope = dsHspuTope_(), sig = sumarDias(lunes, 7);
  // v0.48.1 · tope por sesión (25–40′ con transiciones, sin Motor): los días cuya sesión no admite el bloque se evitan
  var llenos = function (mm) { return infDiasLlenos_(filasDe(), mm, P); };
  var poner = function (E2, c, por, opts) { opts = opts || {}; var mm = (dsComp_(c, E2.cat) || {}).min || 12; opts.evitar = Object.assign({}, opts.evitar || {}, llenos(mm)); return poner0(E2, c, por, opts); };
  var ponerS = function (E2, x, k, n, por, ev) { return ponerS0(E2, x, k, n, por, Object.assign({}, ev || {}, llenos(x.min || 12))); };
  var est = function () { var f = filasDe(); return { f: f, hspu: dsHspuSemana_(f), intensos: dsIntensos_(f), min: infMinExtras_(f) }; };
  var item = function (id, t, e, m, c, como) { R.items[id] = { t: t, e: e, m: m || '', c: c || '', como: como || '' }; };
  R.fase = F; R.presupuesto = P;
  // 2.1 · SS
  var porId = function (id) { return cobDe().filter(function (x) { return x.id === id; })[0]; };
  cobDe().filter(function (c) { return c.tier === 'SS'; }).sort(function (a, b) { return (a.D.medida === 'larga' ? 0 : 1) - (b.D.medida === 'larga' ? 0 : 1); }).forEach(function (c0) {   // la larga primero: sus minutos ya cuentan como Z2
    var c = porId(c0.id), D = c.D, vol = D.medida === 'z2' || D.medida === 'erg';
    if (D.propio) return;   // agarre: sus propias reglas de colocación (2.1b)
    if (c.pObjProg >= 1) { item(c.id, 'SS', 'sí'); return; }
    var por = 'Dosis OBJETIVO SS ' + c.est + ' · ' + c.comp + ' (' + F.txt + '): programado ' + c.prog + ' de ' + c.obj + ' ' + c.ud + ' (suelo ' + c.min + '). ' + D.intens;
    if (c.fab > 0 && c.pFab >= 1) { item(c.id, 'SS', 'parcial', 'Fabrik lo cubre (no se apila)', 'cuando Fabrik no lo traiga'); return; }
    if (vol) {   // minutos: primero se alargan los bloques del generador; si no basta, uno nuevo
      var falta = Math.ceil(c.obj - c.prog), como = [];
      E.nuevos.filter(function (o) { return tocable(o) && semana(o) && codigosDe_(o['CÓDIGOS']).some(function (k) { return D.codsL.indexOf(k) >= 0; }) && !codigosDe_(o['CÓDIGOS']).some(function (k) { return /^(W04|R0\d)$/.test(k); }); })
        .sort(function (a, b) { return dsNum_(a.MIN, 0) - dsNum_(b.MIN, 0); }).forEach(function (o) {
          if (falta < 5) return;
          var cap = INF_CAP_[codigosDe_(o['CÓDIGOS']).filter(function (k) { return INF_CAP_[k]; })[0]] || 60, room = cap - dsNum_(o.MIN, 0); if (room < 5) return;
          var add = Math.min(room, falta); o.MIN = dsNum_(o.MIN, 0) + add; falta -= add; o._ds = true; o._infMas = (o._infMas || 0) + add;
          o.CONTENIDO = String(o.CONTENIDO || '') + '\n\n+ ' + add + '′ más en la misma zona (objetivo de fase ' + c.obj + '′ de ' + c.comp.toLowerCase() + ', ' + F.txt + ').';
          como.push('+' + add + '′ ' + diaDe_(celdaIso_(o.FECHA)).slice(0, 3).toLowerCase());
        });
      if (falta >= 15 && D.ded) {
        var h = poner(E, D.ded, por, { completo: true, titulo: 'DOSIS SS · ' + c.est + ' · ' + c.comp, etiqueta: 'objetivo SS ' + c.comp.toLowerCase() });
        if (h && h.o && !h.dentro) { var cap2 = INF_CAP_[D.ded] || 45; h.o.MIN = Math.max(20, Math.min(cap2, falta)); falta -= h.o.MIN; h.o._inf = 'SS'; R.anadidos.push(h.o); como.push('bloque ' + D.ded + ' ' + diaDe_(h.iso).slice(0, 3).toLowerCase()); }
      }
      item(c.id, 'SS', falta < 5 ? 'sí' : como.length || c.prog > 0 ? 'parcial' : 'no', falta < 5 ? '' : 'sin hueco', falta < 5 ? '' : 'semana del ' + infDdmm_(sig), como.join(', '));
      if (como.length) E.log.push('Objetivo SS · ' + c.comp + ': ' + como.join(', '));
      return;
    }
    var need = Math.ceil(c.obj - c.prog - 1e-9), puestos = 0, motivo = '', esH = /^HSPU/.test(c.id);
    for (var i = 0; i < need; i++) {
      var s = est();
      if (F.desc) { motivo = 'descarga (S4)'; break; }
      if (D.intenso && s.intensos >= 2) { motivo = 'tope 2 intensos'; break; }
      var reps = esH ? DS_HSPU_REPS_[D.ded] || 18 : 0;
      if (esH && s.hspu + reps > tope) { motivo = 'tope HSPU ' + tope; break; }
      var mm = (dsComp_(D.ded, E.cat) || {}).min || 12;
      if (s.min + mm > P.max) { motivo = 'tope presupuesto ' + P.max + '′'; break; }
      var ev = {}; if (D.intenso) Object.assign(ev, infCerca_(infDiasIntensos_(s.f))); if (esH) Object.assign(ev, infCerca_(infDiasHspu_(s.f)));
      Object.keys(infExposCiclo_(s.f, { c: D.ded, n: '§' })).forEach(function (d) { ev[d] = 1; });   // dos del mismo componente nunca el mismo día
      var h2 = poner(E, D.ded, por, { completo: true, evitar: ev, titulo: 'DOSIS SS · ' + c.est + ' · ' + c.comp, etiqueta: 'objetivo SS ' + c.est + ' · ' + c.comp.toLowerCase() });
      if (!h2 || !h2.o) { motivo = Object.keys(ev).length >= 4 ? '≥48 h' : 'sin hueco'; break; }
      if (!h2.dentro) h2.o._inf = 'SS'; R.anadidos.push(h2.o); puestos++;   // dentro de un microbloque: el bloque no es solo de la dosis (no se recorta)
      E.log.push('Objetivo SS · ' + c.comp + ' → ' + diaDe_(h2.iso).slice(0, 3).toLowerCase());
    }
    var c2 = porId(c.id);
    item(c.id, 'SS', c2.pObjProg >= 1 ? 'sí' : c2.prog > 0 ? 'parcial' : 'no', c2.pObjProg >= 1 ? '' : motivo || 'sin hueco', c2.pObjProg >= 1 ? '' : (motivo === 'descarga (S4)' ? 'vuelve el lun ' : 'semana del ') + infDdmm_(sig), puestos ? puestos + ' bloque(s) añadidos' : '');
  });
  // v0.53 · la fuerza en fatiga (SS) se coloca ANTES que el soporte S (agarre + low back + cadera)
  // 2.1d · v0.51 · fuerza en fatiga SS (46_fuerza_fatiga.gs): 2 exposiciones de ~12′ al final de la sesión, focos rotatorios
  try { ffRellenar_(E, { filasDe: filasDe, cobDe: cobDe, poner: poner, item: item, F: F, P: P, est: est, sig: sig, R: R }); } catch (eFF) { Logger.log('Fuerza en fatiga: ' + eFF); item('FF-DED', 'SS', 'no', 'error: ' + eFF, ''); }
  // 2.1b · v0.49 · agarre SS (37_agarre_potencia.gs): 2 exposiciones F/R al final de la sesión con la carga de agarre de la semana
  try { agrRellenar_(E, { filasDe: filasDe, cobDe: cobDe, poner: poner, item: item, F: F, P: P, est: est, sig: sig, R: R }); } catch (eA) { Logger.log('Agarre: ' + eA); item('AGR-DED', 'SS', 'no', 'error: ' + eA, ''); }
  // 2.1c · v0.49.2 · low back SS (40_lumbar.gs): 2 exposiciones R/F al final de la sesión con la carga lumbar de la semana
  try { lumRellenar_(E, { filasDe: filasDe, cobDe: cobDe, poner: poner, item: item, F: F, P: P, est: est, sig: sig, R: R }); } catch (eL) { Logger.log('Low back: ' + eL); item('LUM-DED', 'SS', 'no', 'error: ' + eL, ''); }
  // 2.1e · v0.51 · flexores de cadera + abductores SS (47_flexores_abductores.gs): 2 exposiciones de ~8′, focos A/B
  // 2.2 · S: 2 exposiciones por ciclo abierto
  var C = out && out.ciclos ? (out.ciclos.activas || []).map(function (a) { return { id: a.id, k: a.semana - 1, n: a.de, hecho: a.hecho }; }).concat((out.ciclos.nuevas || []).map(function (a) { return { id: a.id, k: 0, n: a.semanas, hecho: a.hecho }; })) : (E.ciclos || []);
  C.forEach(function (a) {
    var x = CS_POR_[a.id]; if (!x) return;
    var h0 = String(a.hecho || '');
    if (/^(Fabrik manda|Fuerza base manda)/.test(h0)) { item(x.id, 'S', 'sí', 'Fabrik lo cubre (no se apila)', ''); return; }
    if (/^Sin hueco/.test(h0)) { item(x.id, 'S', 'no', 'sin hueco', 'semana del ' + infDdmm_(sig)); return; }
    if (h0 && !/^Plan/.test(h0)) { item(x.id, 'S', 'no', h0.split('·')[0].trim().slice(0, 40), 'semana del ' + infDdmm_(sig)); return; }
    var s = est(), dias = infExposCiclo_(s.f, x), n = Object.keys(dias).length;
    if (n >= 2) { item(x.id, 'S', 'sí'); return; }
    if (F.desc) { item(x.id, 'S', n ? 'parcial' : 'no', 'descarga (S4)', 'vuelve el lun ' + infDdmm_(sig)); return; }
    if (s.min + x.min > P.max) { item(x.id, 'S', n ? 'parcial' : 'no', 'tope presupuesto ' + P.max + '′', 'semana del ' + infDdmm_(sig)); return; }
    var por = 'Ciclo S ' + x.n + ' · S' + (a.k + 1) + ' de ' + a.n + ': 2.ª exposición de la semana (objetivo: 2 por ciclo abierto). Sube ' + x.var + '.';
    var h = ponerS(E, x, a.k, a.n, por, infCerca_(dias));
    if (h && h.o) { h.o._inf = 'S'; R.anadidos.push(h.o); item(x.id, 'S', 'sí', '', '', '2.ª exposición ' + diaDe_(h.iso).slice(0, 3).toLowerCase()); E.log.push('Ciclo S · ' + x.n + ' · 2.ª exposición → ' + diaDe_(h.iso).slice(0, 3).toLowerCase()); }
    else item(x.id, 'S', n ? 'parcial' : 'no', n ? '≥48 h / sin hueco' : 'sin hueco', 'semana del ' + infDdmm_(sig));
  });
  // 2.3 · A: 3 microdosis por semana al final de la sesión
  var A = cobDe().filter(function (c) { return c.tier === 'A'; }), codsA = {};
  A.forEach(function (c) { c.D.codsL.forEach(function (k) { codsA[k] = c.id; }); });
  var hayA = function () { return est().f.filter(function (r) { return !dsEsFab_(r) && codigosDe_(r['CÓDIGOS']).some(function (k) { return codsA[k]; }); }).length; };
  var usadosA = {}, nA = hayA();
  A.sort(function (a, b) { return a.pProg - b.pProg; }).forEach(function (c) {
    if (nA >= 3) return;
    var s = est();
    if (s.min + 8 > P.max) { R.items.A = { t: 'A', e: nA ? 'parcial' : 'no', m: 'tope presupuesto ' + P.max + '′', c: 'semana del ' + infDdmm_(sig), como: '' }; return; }
    var cod = c.D.codsL.filter(function (k) { return !usadosA[k] && dsComp_(k, E.cat) && !(/^(M69|M53)$/.test(k) && s.hspu >= tope); })[0]; if (!cod) return;
    var h = poner(E, cod, 'Microdosis A · ' + c.est + ' (3 por semana, 5–8′, al final de la sesión; se comparan cada 8 semanas). ' + (c.D.intens || ''), { propio: true, titulo: 'A · microdosis · ' + c.est, etiqueta: 'microdosis A' });
    if (!h || !h.o) return;
    usadosA[cod] = 1; h.o.MIN = Math.max(5, Math.min(8, dsNum_(h.o.MIN, 8))); h.o._inf = 'A'; infAlFinal_(E, h.o); R.anadidos.push(h.o); nA = hayA();
  });
  if (!R.items.A) R.items.A = { t: 'A', e: nA >= 3 ? 'sí' : nA ? 'parcial' : 'no', m: nA >= 3 ? '' : 'sin hueco', c: nA >= 3 ? '' : 'semana del ' + infDdmm_(sig), como: nA + '/3 microdosis' };
  // 2.4 · presupuesto: recorte A → S → SS (solo lo que añade la dosis; nunca por debajo del mínimo SS)
  var tot = est().min;
  ['A', 'S', 'SS'].forEach(function (t) {
    E.nuevos.filter(function (o) { return tocable(o) && (o._inf === t || (t === 'A' && !o._inf && o._ds && /^DOSIS · /.test(o['TÍTULO'] || ''))); }).reverse().forEach(function (o) {
      if (tot <= P.max) return;
      var ix = E.nuevos.indexOf(o); E.nuevos.splice(ix, 1);
      if (t === 'SS' && cobDe().some(function (c) { return c.tier === 'SS' && c.pProg < 1; })) { E.nuevos.splice(ix, 0, o); return; }
      var t1 = est().min; R.recortes.push(t + ' «' + o['TÍTULO'] + '» (−' + Math.round(tot - t1) + '′)'); tot = t1;
    });
  });
  // 2.5 · tope por sesión (v0.48.1): si alguna sesión pasa de sesMax′, se recorta A → S → SS en esa sesión
  ['A', 'S', 'SS'].forEach(function (t) {
    E.nuevos.filter(function (o) { return tocable(o) && o._inf === t; }).reverse().forEach(function (o) {
      var k = celdaIso_(o.FECHA) + '|' + (norm(o.TURNO) === 'AM' ? 'AM' : 'PM'), m = infSesMin_(filasDe(), P.trans);
      if (!(m[k] > P.sesMax)) return;
      var ix = E.nuevos.indexOf(o); E.nuevos.splice(ix, 1);
      if (t === 'SS' && cobDe().some(function (c) { return c.tier === 'SS' && c.pProg < 1; })) { E.nuevos.splice(ix, 0, o); return; }
      R.recortes.push(t + ' «' + o['TÍTULO'] + '» (sesión ' + infDdmm_(celdaIso_(o.FECHA)) + ' > ' + P.sesMax + '′)');
    });
  });
  if (R.recortes.length) E.log.push('Presupuesto de extras ' + P.min + '–' + P.max + '′/semana y tope por día (35′ duro · 40′ resto): recortado ' + R.recortes.join(', '));
  var fin2 = est(); R.presupuesto = { min: P.min, max: P.max, total: Math.round(fin2.min) }; R.hspu = fin2.hspu; R.intensos = fin2.intensos; R.cob = cobDe();
  return R;
}
var dosisSemanaV047_ = dosisSemana_;
dosisSemana_ = function (E) {
  var out = dosisSemanaV047_(E);
  try {
    var I = conMemo_(function () { return infRellenar_(E, out); }); out.relleno = I;   // lecturas (CONFIG, REGISTRO, banco) una sola vez
    if (out.ss && I.cob) { var R = dsResumen_(I.cob, null, E.lunes); out.ss = R.ss; out.s = R.s; out.a = R.a; delete I.cob; }
    out.hspu = I.hspu != null ? I.hspu : out.hspu; out.intensos = I.intensos != null ? I.intensos : out.intensos;
    if (!E.sim) { var m = {}; Object.keys(I.items).forEach(function (k) { var x = I.items[k]; m[k] = [x.e, x.m, x.c, x.como]; });
      ponerConfig_('informe_' + E.lunes, JSON.stringify({ k: I.fase ? I.fase.k : 0, p: I.presupuesto, i: m }), 'v0.48 · motivos del generador por estímulo (informe SS / S de la semana)'); }
  } catch (e) { Logger.log('Relleno objetivo: ' + e); (out.avisos = out.avisos || []).push('Relleno hasta el objetivo: ' + e); }
  return out;
};

// ---------- 3 · informe SS / S de la semana ----------
var INF_FASE_S_ = ['acumulación', 'intensificación', 'test'];
function infUna_(s, max) { s = String(s == null ? '' : s).replace(/\s*\n+\s*/g, ' · ').replace(/\s{2,}/g, ' ').trim(); max = max || 140; return s.length > max ? s.slice(0, max - 1) + '…' : s; }
function infNum_(v) { return String(Math.round(v * 10) / 10).replace('.', ','); }
function infMotivosLeer_(lunes) { try { var j = JSON.parse(leerConfig_()['informe_' + lunes] || '{}'); return j.i || {}; } catch (e) { return {}; } }
function infIntensCorta_(t) { t = String(t || '').split(/[.;]/)[0].trim(); return t.length > 60 ? t.slice(0, 59) + '…' : t; }
/**
 * Informe de una semana. P (opcional, pruebas): { plan, reg, ciclos (filas de MOTOR · CICLOS S), motivos ({ id: [estado, motivo, cuándo, cómo] }) }.
 * Devuelve { lunes, fase, pctSS, hspu, intensos, filas: [{ tier, id, est, prog, icono, vol, porque, objetivo }] }.
 */
function infInforme_(lunes, P) {
  P = P || {}; lunes = lunesDe_(lunes || hoyIso_());
  var fin = sumarDias(lunes, 6), sig = sumarDias(lunes, 7), plan = P.plan || listar_(HOJAS.PLAN), reg = P.reg; if (!reg) { try { reg = listar_(HOJAS.REGISTRO); } catch (e) { reg = []; } }
  var cat = dsCatalogo_(), cob = dsCobertura_(lunes, plan, reg, { cat: cat });
  var prev = [1, 2, 3].map(function (k) { var m = {}; dsCobertura_(sumarDias(lunes, -7 * k), plan, reg, { cat: cat }).forEach(function (c) { m[c.id] = c.prog; }); return m; });
  var M = P.motivos || infMotivosLeer_(lunes), F = infFase_(lunes), filas = dsFilas_(plan, lunes, fin), hspu = dsHspuSemana_(filas), tope = dsHspuTope_(), intensos = dsIntensos_(filas);
  var R = dsResumen_(cob, null, lunes), out = [], ico = { 'sí': '✅', parcial: '⚠️', no: '❌' };
  var motivoDe = function (c, D) {
    var g = M[c.id]; if (g && g[1]) return [g[1], g[2]];
    if (c.fab > 0 && c.pFab >= 1) return ['Fabrik lo cubre (no se apila)', 'cuando Fabrik no lo traiga'];
    if (F.desc) return ['descarga (S4)', 'vuelve el lun ' + infDdmm_(sig)];
    if (/^HSPU/.test(c.id) && hspu + (DS_HSPU_REPS_[D.ded] || 18) > tope) return ['tope HSPU ' + tope, 'semana del ' + infDdmm_(sig)];
    if (D.intenso && intensos >= 2) return ['tope 2 intensos', 'semana del ' + infDdmm_(sig)];
    return ['sin hueco', 'semana del ' + infDdmm_(sig)];
  };
  cob.filter(function (c) { return c.tier === 'SS' || /^(AGR|LUM)-DED$/.test(c.id); }).forEach(function (c) {   // v0.53 · el soporte S (agarre + low back + cadera) sigue en el informe
    var D = c.D || {}, prog = c.pObjProg >= 1 ? 'sí' : c.prog > 0 ? 'parcial' : 'no', ant = prev[0][c.id] || 0, vol = INF_VOL_.test(c.id);
    var media = (prev[0][c.id] + prev[1][c.id] + prev[2][c.id]) / 3 || 0, tend = !media && !c.prog ? '=' : c.prog > media * 1.05 ? '↑' : c.prog < media * 0.95 ? '↓' : '=';
    var dif = ant ? (c.prog >= ant ? '+' : '') + infNum_(c.prog - ant) + ' ' + c.ud : c.prog ? 'nuevo' : '0';   // v0.51.3 · Pablo 14/12: sin % (no dice nada)
    var porque = 'vs sem. ant. ' + infNum_(ant) + '→' + infNum_(c.prog) + ' (' + dif + ') · tendencia 3 sem. ' + tend + (vol ? ' · ' + F.txt : F.desc ? ' · S4: al mínimo' : '');
    if (prog !== 'sí') { var mo = motivoDe(c, D); porque = mo[0] + ' → ' + mo[1] + ' · ' + porque; }
    var nB = c.fuentes.length, nF = c.fuentes.filter(function (f) { return f.origen === 'FABRIK'; }).length;
    var extraVol = D.medida === 'agarre' ? ' · ' + agrTextoCarga_(agrCargaSemana_(filas, lunes)) : D.medida === 'lumbar' ? ' · ' + lumTextoCarga_(lumCargaSemana_(filas, lunes)) : '';   // v0.49 · carga de agarre de la semana (contable)
    out.push({ tier: c.tier, id: c.id, est: c.est + ' · ' + c.comp, prog: prog, icono: ico[prog],
      vol: infUna_(infNum_(c.prog) + ' ' + c.ud + (nB ? ' en ' + nB + ' bloque' + (nB > 1 ? 's' : '') + (nF ? ' (' + nF + ' Fabrik)' : '') : '') + (extraVol || ' · ' + infIntensCorta_(D.intens)), extraVol ? 140 : 110),
      donde: c.fuentes.map(function (f) { return { dia: diaDe_(f.iso).slice(0, 3), turno: f.turno || '', fab: f.origen === 'FABRIK', t: infUna_(String(f.titulo || ''), 70), v: f.v, nota: f.nota || '' }; }),   // v0.51.3 · de dónde sale (Fabrik incluido)
      porque: infUna_(porque), objetivo: D.kpi ? infUna_(infNum_(c.obj) + ' ' + c.ud + '/sem · KPI ' + D.kpi, 140) : infUna_(infNum_(c.obj) + ' ' + c.ud + '/sem' + (vol ? ' (' + F.txt + ')' : '') + ' · suelo ' + infNum_(c.min) + ' · RX 2027 → Elite 2028', 110) });
  });
  // ciclos S abiertos esta semana
  var C = P.ciclos; if (!C) { try { C = csFilas_(true); } catch (e) { C = []; } }
  C.filter(function (r) { var i = celdaIso_(r.INICIO), f = celdaIso_(r['SE COMPLETA']); return r.ESTADO === 'Activa' && i && i <= lunes && (!f || f >= lunes); }).forEach(function (r) {
    var x = CS_POR_[r['CÓDIGO']]; if (!x) return;
    var n = parseInt(r.SEMANAS, 10) || 3, k = Math.max(0, Math.min(n - 1, Math.round((Date.parse(lunes) - Date.parse(celdaIso_(r.INICIO))) / 6048e5))), s = String(r['S' + (k + 1)] || '');
    var e = Object.keys(infExposCiclo_(filas, x)).length, fab = /^(Fabrik manda|Fuerza base manda)/.test(s);
    var prog = fab || e >= 2 ? 'sí' : e === 1 ? 'parcial' : 'no', ks = n === 2 && k === 1 ? 2 : k;
    var porque = 'S' + (k + 1) + '/' + n + ' ' + INF_FASE_S_[Math.min(2, ks)] + ' · sube ' + x.var + (k ? ' (vs S' + k + ')' : ' · arranque') + ' · ' + (fab ? 'Fabrik manda' : e + '/2 exposiciones');
    if (prog !== 'sí') {
      var g = M[x.id], mo = g && g[1] ? [g[1], g[2]] : /^Sin hueco/.test(s) ? ['sin hueco', 'semana del ' + infDdmm_(sig)] : F.desc ? ['descarga (S4)', 'vuelve el lun ' + infDdmm_(sig)] : s && !/^Plan/.test(s) ? [s.split('·')[0].trim(), 'cuando se levante'] : ['sin hueco', 'semana del ' + infDdmm_(sig)];
      porque = mo[0] + ' → ' + mo[1] + ' · ' + porque;
    }
    var dS = []; Object.keys(infExposCiclo_(filas, x)).sort().forEach(function (k) { dS.push({ dia: /^\d{4}-/.test(k) ? diaDe_(k).slice(0, 3) : String(k), turno: '', fab: false, t: '', v: 1 }); });
    if (fab) dS.unshift({ dia: '', turno: '', fab: true, t: 'Fabrik manda esta semana', v: 1 });
    out.push({ tier: 'S', id: x.id, est: 'Ciclo S · ' + x.n, prog: prog, icono: ico[prog], donde: dS, vol: infUna_(String(x.s[ks] || '').split('\n')[0], 110), porque: infUna_(porque), objetivo: infUna_('KPI: ' + x.kpi, 110) });
  });
  var g = M.A;
  var ssF = out.filter(function (r) { return r.tier === 'SS'; });
  return { lunes: lunes, hasta: fin, fase: F, nSS: ssF.length, nSSok: ssF.filter(function (r) { return r.prog === 'sí'; }).length, nSSfab: ssF.filter(function (r) { return (r.donde || []).some(function (q) { return q.fab; }); }).length, pctSS: Math.round(R.ss.prog * 100), pilares: R.ss.pilares.map(function (p) { return { est: p.est, pct: Math.round(p.prog * 100), semaforo: p.semaforo }; }),
    hspu: hspu, hspuTope: tope, intensos: intensos, extrasMin: Math.round(infMinExtras_(filas)), presupuesto: infPresupuesto_(), a: g ? { estado: g[0], motivo: g[1], como: g[3] } : null, filas: out, generado: ahora_() };
}
/** Filas de la pestaña (5 columnas). */
function infFilasHoja_(I) {
  var W = 5, filas = [], tipos = {}, f = function (r, t) { r = r.slice(0, W); while (r.length < W) r.push(''); filas.push(r); if (t) tipos[filas.length] = t; };
  f(['INFORME SS / S · semana ' + infDdmm_(I.lunes) + '–' + infDdmm_(I.hasta), '', '', '', 'Actualizado ' + I.generado], 'titulo');
  f(['% SS contra el objetivo de fase ' + I.pctSS + ' % (' + I.pilares.map(function (p) { return p.est + ' ' + p.pct; }).join(' · ') + ') · ' + I.fase.txt + (function () { try { var t = faseTexto_(faseFabrik_(I.lunes || lunes)); return t ? ' · ' + t : ''; } catch (e) { return ''; } })() + ' · HSPU EXTRA ' + I.hspu + '/' + I.hspuTope + ' · intensos ' + I.intensos + '/2 · extras ' + I.extrasMin + '′ (presupuesto ' + I.presupuesto.min + '–' + I.presupuesto.max + '′)' + (I.a ? ' · A ' + (I.a.como || I.a.estado) : '')], 'nota');
  f(['Estímulo', 'Programado', 'Volumen · intensidad', 'Por qué esa dosis', 'Objetivo'], 'cab');
  I.filas.forEach(function (r) { f([r.tier + ' · ' + r.est, r.icono + ' ' + r.prog, r.vol, r.porque, r.objetivo]); });
  return { filas: filas, tipos: tipos, W: W };
}
/** Escribe la pestaña «APP · INFORME SEMANA» (se regenera entera). Recuerda la semana pintada (APP · CONFIG › informe_lunes). */
function infPintar_(lunes) {
  lunes = lunesDe_(lunes || hoyIso_());
  var I = conMemo_(function () { return infInforme_(lunes); }), T = infFilasHoja_(I), ss = miLibro_(), sh = ss.getSheetByName(HOJAS.INFORME);
  if (!sh) sh = ss.insertSheet(HOJAS.INFORME);
  try { sh.getDataRange().breakApart(); } catch (e) {}
  sh.clear();
  if (sh.getMaxRows() < T.filas.length + 3) sh.insertRowsAfter(sh.getMaxRows(), T.filas.length + 3 - sh.getMaxRows());
  if (sh.getMaxColumns() < T.W) sh.insertColumnsAfter(sh.getMaxColumns(), T.W - sh.getMaxColumns());
  sh.getRange(1, 1, T.filas.length, T.W).setValues(T.filas.map(function (r) { return r.map(celdaSegura_); }));
  var col = { titulo: ['#121212', '#ffffff', 'bold'], cab: ['#2b2b2b', '#ffffff', 'bold'], nota: ['#f4f5f7', '#444444', 'normal'] }, bg = [], fc = [], fw = [];
  for (var i = 1; i <= T.filas.length; i++) { var k = col[T.tipos[i]] || ['#ffffff', '#000000', 'normal']; bg.push(new Array(T.W).fill(k[0])); fc.push(new Array(T.W).fill(k[1])); fw.push(new Array(T.W).fill(k[2])); }
  sh.getRange(1, 1, T.filas.length, T.W).setBackgrounds(bg).setFontColors(fc).setFontWeights(fw).setVerticalAlignment('top').setWrap(true);
  Object.keys(T.tipos).forEach(function (n) { if (T.tipos[n] === 'nota') sh.getRange(+n, 1, 1, T.W).merge(); });
  sh.getRange(1, 1).setFontSize(14);
  [230, 100, 320, 380, 260].forEach(function (w, j) { sh.setColumnWidth(j + 1, w); });
  sh.setFrozenRows(3); sh.setTabColor('#0f766e');
  if (celdaIso_(leerConfig_().informe_lunes) !== lunes) ponerConfig_('informe_lunes', "'" + lunes, 'v0.48 · semana que muestra la pestaña APP · INFORME SEMANA');
  return { ok: true, filas: I.filas.length, lunes: lunes };
}
function infPintarSeguro_(lunes) { try { return infPintar_(lunes); } catch (e) { Logger.log('Informe semana: ' + e); return { ok: false, error: String(e && e.message || e) }; } }
/** Marca el informe para regenerarlo en diferido (24_diferido.gs): lunes concreto o '1' = la semana que ya muestra la pestaña. */
function infMarcar_(lunes) { try { marcarSucio_('informe', isoOk_(lunes) ? lunesDe_(lunes) : '1'); } catch (e) { Logger.log('Informe · marcar: ' + e); } }

// ---------- 4 · cuándo se regenera ----------
var procesarDiferidoV047_ = procesarDiferido_;
procesarDiferido_ = function () {
  var out = procesarDiferidoV047_(), p = PROPS.getProperties(), ks = Object.keys(p).filter(function (k) { return k.indexOf(SUCIO_ + 'informe|') === 0; });
  if (!ks.length) return out;
  var ls = ks.map(function (k) { return k.split('|')[2]; }).filter(isoOk_).sort(), l = ls.length ? ls[ls.length - 1] : (celdaIso_(leerConfig_().informe_lunes) || lunesDe_(hoyIso_()));
  var r = infPintarSeguro_(l);
  if (r.ok) ks.forEach(function (k) { if (PROPS.getProperty(k) === p[k]) PROPS.deleteProperty(k); }); else if (out) (out.errores = out.errores || []).push('informe: ' + r.error);
  if (out) out.informe = r.ok;
  return out;
};
var generarExtrasV047_ = generarExtras_;
generarExtras_ = function (lunes, opts) { var r = generarExtrasV047_(lunes, opts); if (!(opts && opts.simular)) infMarcar_(lunes); return r; };
var inicioTrasV047_ = inicioTras_;
inicioTras_ = function (lunes, forzar) { var r = inicioTrasV047_(lunes, forzar); infMarcar_(lunes); return r; };
['editarBloque_', 'noHacer_', 'crearBloque_', 'borrarBloque_', 'quitarBloque_', 'cambiarEstimulo_', 'intercambiarSesion_', 'reactivarBloque_', 'fusionarBloques_', 'desfusionar_'].forEach(function (n) {
  var f = this[n]; if (typeof f !== 'function') return;
  this[n] = function () { var r = f.apply(this, arguments); infMarcar_('1'); return r; };
}, this);
var alEditarHojaSinV047_ = alEditarHojaSin_;
alEditarHojaSin_ = function (e) { var r = alEditarHojaSinV047_(e); try { if (e && e.range && e.range.getSheet().getName() === HOJAS.PLAN) infMarcar_('1'); } catch (x) {} return r; };
// Domingo (cierre): la semana que viene si ya tiene plan; si no, la que se cierra.
var cierreSemanalV047_ = cierreSemanal;
cierreSemanal = function () {
  var r = cierreSemanalV047_.apply(this, arguments);
  try { var h = hoyIso_(), sig = new Date(h + 'T12:00:00Z').getUTCDay() === 1 ? h : sumarDias(lunesDe_(h), 7);   // pasada la medianoche del domingo, «la que viene» es la de hoy
    var tiene = listar_(HOJAS.PLAN).some(function (x) { var d = celdaIso_(x.FECHA); return d >= sig && d <= sumarDias(sig, 6); });
    infPintarSeguro_(tiene ? sig : lunesDe_(sumarDias(sig, -7))); } catch (e) { Logger.log('Informe · domingo: ' + e); }
  return r;
};
function menuInformeSemana() {
  var l = celdaIso_(leerConfig_().informe_lunes) || lunesDe_(hoyIso_()), r = infPintar_(lunesDe_(hoyIso_()) > l ? lunesDe_(hoyIso_()) : l);
  SpreadsheetApp.getActive().toast('Informe SS / S · semana ' + infDdmm_(r.lunes) + ': ' + r.filas + ' filas', 'Road To Elite', 5);
}
