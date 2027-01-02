// ===================== v0.62 · MÉTODO NUEVO (Pablo 30/12/2026) =====================
/**
 * Desde CONFIG `metodo_desde` (por defecto 04/01/2027), «Cargar extras» programa la semana así (el generador antiguo queda
 * para las semanas anteriores):
 *  1. Fabrik manda. El JUEVES lo sustituye la sesión propia (Gabi lo permite): sus bloques pasan a OCULTO.
 *  2. Lunes–sábado (menos jueves) con Fabrik: warm-up ≤8′ (dedo gordo → tobillo → rodilla → cadera → glúteo medio → escápula)
 *     + 1 SOLO bloque de UNO de: HSPU · HSPU estrictas · HSW con pirueta / flexión libre · RMU · estabilidad OH (split o snatch).
 *     Evolución de 3 semanas (sin fatiga → fatiga ligera → tipo competición). Warm-up + bloque (+ plio) ≤30′.
 *  3. Pliometría: 2 bloques/semana, ≥48 h entre ellos, en los días con menos pierna en Fabrik. Progresión de 4 semanas desde
 *     CONFIG `plio_inicio` (se reinicia cambiando la fecha tras un parón u operación).
 *  4. Jueves (≤45′, 50′ con transiciones; el endurance aparte): warm-up + práctica (8′) → técnico ≤10′ → fatiga ≤10′ → WOD P1–P4 ≤16′. Al mes, un P de cada.
 *  5. Endurance: Z2 de carrera objetivo 120′ (CONFIG `metodo_z2_obj`; mínimo 90′) · ergo 40′ con progresión de 4 semanas desde
 *     CONFIG `ergo_inicio` · 1 calidad (series / tempo / comprometida; del 01/02 al 20/03 siempre comprometida).
 *     Hasta el 24/02 Fabrik por la mañana y endurance por la tarde; desde el 24/02, al revés.
 *  6. Domingo: descanso (nada automático).
 * Lo que lleva candado (manual) no se toca. El reajuste de las 04:00 y el warm-up de v0.59 no actúan en estas semanas.
 */
var METODO_DESDE_DEF_ = '2027-01-04', METODO_CAMBIO_TURNO_ = '2027-02-24', METODO_COMP_ = ['2027-02-01', '2027-03-20'];
var METODO_EST_ = ['HSPU', 'HSPUE', 'HSW', 'RMU', 'OH'];
var METODO_NOMBRE_ = { HSPU: 'HSPU', HSPUE: 'HSPU estrictas', HSW: 'HSW con pirueta / flexión libre', RMU: 'RMU', OH: 'Estabilidad OH' };
var METODO_FASE_ = ['sin fatiga', 'fatiga ligera', 'fatiga tipo competición'];
var METODO_RE_ = {   // qué trae Fabrik ese día (para no repetir el estímulo y para la pierna)
  HSPU: /HSPU|HANDSTAND PUSH/, HSPUE: /STRICT HSPU|HSPU ESTRICT|DEFICIT HSPU/, HSW: /HANDSTAND WALK|HSW|HS WALK|WALL WALK|HANDSTAND HOLD/,
  RMU: /MUSCLE[- ]?UP|\bRMU\b/, OH: /SNATCH|JERK|OVERHEAD SQUAT|\bOHS\b/
};
var METODO_PIERNA_RE_ = /SQUAT|LUNGE|BOX JUMP|DEADLIFT|PISTOL|DOUBLE UNDER|\bDU\b|JUMP|CLEAN|RUN\b/;

function metodoCfg_() {
  var c = {}; try { c = leerConfig_(); } catch (e) {}
  var d = function (k, def) { return celdaIso_(c[k]) || def; };
  var desde = d('metodo_desde', METODO_DESDE_DEF_);
  return { desde: desde, ergo: d('ergo_inicio', desde), plio: d('plio_inicio', desde), op: d('op_fecha', ''),
    z2: Math.max(90, +String(c.metodo_z2_obj || '').replace(',', '.') || 120) };
}
function metodoActivo_(lunes) { var c = metodoCfg_(); return lunesDe_(lunes) >= c.desde && (!c.op || lunesDe_(lunes) < lunesDe_(c.op)); }
function metodoSemanaN_(lunes, inicio) { return Math.floor((new Date(lunes + 'T12:00:00Z') - new Date(lunesDe_(inicio) + 'T12:00:00Z')) / 864e5 / 7); }
function metodoTurnos_(iso) { return iso < METODO_CAMBIO_TURNO_ ? { fab: 'AM', end: 'PM' } : { fab: 'PM', end: 'AM' }; }

// ---------- plantillas ----------
var METODO_JUEVES_MAX_ = 45, METODO_JUEVES_BLOQUE_ = 10;   // v0.62.2 · clase del jueves ≤45′ (≤50′ con transiciones), sin contar el endurance
function metodoWarmup_() {
  return 'WARM-UP ≤8′ · 1 vuelta, sin prisa:\n' +
    '1) Dedo gordo y pie: 10 elevaciones de talones cargando el dedo gordo · 20″ short foot\n' +
    '2) Tobillo: 8+8 rodilla a la pared con pausa 2″\n' +
    '3) Rodilla (cruzado, cintilla, semitendinoso): 2 × 20″ Spanish squat isométrico con banda · 6+6 step-down lento a cajón bajo\n' +
    '4) Cadera y glúteo medio: 10+10 abducción con banda · 2 × 8 m monster walk\n' +
    '5) Transferencia y escápula: 8 face pull con banda · 8 wall slides · 2 × 15″ plancha con toque de hombro\n\n' +
    'Dolor >3/10: para y usa la versión anterior.';
}
/** Bloque del día: [título corto, contenido, min, códigos]. fase 0/1/2 · v = variante (OH: 0 split, 1 snatch). */
function metodoBloque_(est, fase, v) {
  var T = {
    HSPU: [
      ['técnica de kipping', 'EVERY 90″ × 6 SETS:\n3 kipping HSPU con pausa de 1″ arriba (bloqueo completo)\n+ 1 negativa de 3″\n\nSin fatiga: si una rep sale sin bloquear, corta el set.\nRegistra: reps limpias por set', 12, 'W17'],
      ['EMOM con bike', 'EMOM 10′:\nmin impar: 10 cal bike Z4 + kipping HSPU al 40 % de tu UB en fresco\nmin par: 20″ hollow hold\n\nRegistra: HSPU por ronda (no debe caer más de 1)', 12, 'W17|M76'],
      ['tipo competición', '3 RONDAS POR TIEMPO (cap 10′):\n12 cal assault\n9 kipping HSPU\n6 dual DB thruster (2 × 22,5)\n\nTandas antes del fallo: parte el 9 en 5+4 si hace falta.\nRegistra: tiempo y tandas de HSPU', 12, 'W17|M76|M59']],
    HSPUE: [
      ['estrictas con déficit', '5 SETS × 3 HSPU estrictas con déficit de 5 cm (RIR 2) · 2′ de descanso\n+ 2 × 2 negativas de 4″\n\nAbMat siempre. Registra: déficit en cm y reps limpias', 13, 'W15'],
      ['EMOM con remo', 'EMOM 10′:\nmin impar: 4–5 HSPU estrictas\nmin par: 12 cal remo Z3\n\nRegistra: estrictas por minuto', 12, 'W15|M76'],
      ['tipo competición', '4 RONDAS · 1′ de descanso entre rondas:\n10 cal ski\nmáx. HSPU estrictas en 30″ (para 1 antes del fallo)\n\nRegistra: estrictas por ronda', 12, 'W15|M76']],
    HSW: [
      ['pirueta y flexión libre', '6 × (5 m de HSW + pirueta de 180°, alternando lado) · 60″\n+ 4 intentos de flexión libre (free HSPU)\n\nSin fatiga: calidad. Registra: piruetas limpias y free HSPU', 13, 'W32|W33'],
      ['con bike', '5 RONDAS · 1′ de descanso:\n10 cal bike Z4\n10 m de HSW con pirueta en la mitad\n\nRegistra: tramos sin caída', 12, 'W32|W33'],
      ['tipo competición', 'POR TIEMPO (cap 10′) · 4 rondas:\n12 cal assault\n15 m de HSW (pirueta cada 5 m)\n6 burpees over DB\n\nRegistra: tiempo y caídas', 12, 'W32|W33|M59']],
    RMU: [
      ['fuerza y transición', '5 SETS × 2 RMU estrictos (kip mínimo) · 2′\n+ 3 × 5 ring rows con falso agarre\n\nRegistra: RMU limpios', 12, 'W13'],
      ['EMOM con remo', 'EMOM 10′:\nmin impar: 2–3 RMU\nmin par: 10 cal remo\n\nRegistra: RMU por minuto (sin perder el falso agarre)', 12, 'W13'],
      ['tipo competición', '4 RONDAS (cap 12′) · 1′ de descanso:\n30 DU\n3 RMU sin romper\n10 cal ski\n\nRegistra: rondas con los 3 RMU sin romper', 12, 'W13|M05']],
    OH: [
      [v ? 'snatch · recepción' : 'split · recepción', v ? 'EVERY 90″ × 6 SETS:\n1 snatch balance + 2 OHS con pausa de 3″ abajo (60 % del snatch)\n\nCorte: si la barra se va adelante, baja 5 kg.\nRegistra: carga y sets limpios' : 'EVERY 90″ × 6 SETS:\n2 split jerk desde rack al 60–65 % + pausa de 3″ en la recepción\n+ 5″ de split OH hold al acabar\n\nCorte: si la recepción no queda quieta 3″, baja 5 kg.\nRegistra: carga y sets limpios', 10, 'W20'],
      ['con ski', 'EMOM 8′:\nmin impar: 10 cal ski + ' + (v ? '3 OHS al 50 % con pausa 2″' : '3 split jerk T&G al 60 % con recepción quieta 2″') + '\nmin par: 20 m de OH carry a un brazo (DB 22,5) · 10 m por brazo\n\nRegistra: reps con recepción limpia', 10, 'W20|M59'],
      ['tipo competición', '3 RONDAS POR TIEMPO (cap 10′):\n12 cal assault\n6 STOH 60 kg\n20 m de OH walking lunge con DB (22,5)\n\nRegistra: tiempo y STOH sin romper', 12, 'W20|M59']]
  };
  var x = T[est][fase]; return { titulo: METODO_NOMBRE_[est] + ' · ' + x[0], cont: x[1], min: x[2], cod: x[3] };
}
function metodoPlio_(p) {
  var P = [
    ['S1 · aterrizaje', '2 × 10 pogo jumps\n3 × 3 countermovement jump con aterrizaje quieto 2″\n2 × 3+3 saltos laterales cortos\n≈40 contactos'],
    ['S2 · altura', '2 × 12 pogo jumps\n3 × 3 box jump (subir, bajar andando)\n3 × 2 broad jump con aterrizaje quieto\n≈50 contactos'],
    ['S3 · reactiva', '2 × 15 pogo jumps\n3 × 3 drop + salto (cajón 30 cm)\n2 × 3+3 bounds laterales\n≈60 contactos'],
    ['S4 · unilateral', '2 × 15 pogo jumps\n3 × 3 depth jump (cajón 30–40 cm)\n2 × 4+4 saltos a una pierna hacia delante\n≈70 contactos']];
  var x = P[Math.min(3, Math.max(0, p))];
  return { titulo: 'Pliometría · ' + x[0], cont: 'Tras el warm-up, en fresco, 5′:\n' + x[1] + '\n\nCalidad: cada salto explosivo y cada aterrizaje en silencio. Rodilla >3/10 → fuera.\nRegistra: contactos y rodilla (0–10)' };
}
function metodoErgo_(n) {   // sesiones de la semana n (0 = semana 1)
  var s = function (t, c) { return { t: t, c: c }; };
  if (n <= 1) return [0, 1, 2, 3].map(function () { return s('Ergo Z2 · 2 × (5′ + 1′)', '2 SETS: 5′ Z2 + 1′ de descanso\n(ski, remo o assault; cambia de máquina en cada set)'); });
  if (n === 2) return [s('Ergo Z2 · 3 × (5′ + 1′)', '3 SETS: 5′ Z2 + 1′ de descanso'), s('Ergo Z2 · 3 × (5′ + 1′)', '3 SETS: 5′ Z2 + 1′ de descanso'), s('Ergo Z2 · 5′ + 1′ + 5′', '5′ Z2 · 1′ descanso · 5′ Z2')];
  if (n === 3) return [s('Ergo Z2 · 10′ + 1′ + 5′', '10′ Z2 · 1′ descanso · 5′ Z2'), s('Ergo Z2 · 10′ + 1′ + 5′', '10′ Z2 · 1′ descanso · 5′ Z2'), s('Ergo · 10′ ondulante Z2↔Z5', '10′ ondulante: 1′ Z2 / 1′ Z4–5 alternando\n1′ de descanso tras el minuto 6')];
  return [s('Ergo Z2 · 20′ seguidos', '20′ Z2 continuos (meta de la progresión)'), s('Ergo Z2 · 20′ seguidos', '20′ Z2 continuos (o 15′ Z2 + 10′ ondulante Z2↔Z5)')];
}
function metodoCalidad_(iso, n) {
  var tipo = (iso >= METODO_COMP_[0] && iso <= METODO_COMP_[1]) ? 'comprometida' : ['series', 'tempo', 'comprometida'][((n % 3) + 3) % 3];
  var C = {
    series: ['CALIDAD · series', '12′ Z2 + 3 progresivos\n6 × 500 m a ritmo objetivo de 2 km (≤3:52/km) · 1′30″ trotando\n10′ Z2 de vuelta\n\nRegistra: tiempo de cada 500 m'],
    tempo: ['CALIDAD · tempo', '10′ Z2\n3 × 8′ a ritmo umbral (≈4:15/km, RPE 7) · 2′ trotando\n8′ Z2 de vuelta\n\nRegistra: ritmo medio de cada bloque'],
    comprometida: ['CALIDAD · carrera comprometida (HYROX)', '10′ Z2\n6 RONDAS: 1 km a ritmo HYROX objetivo + 1 estación corta (alterna: 20 wall balls · 15 cal ski · 20 m sandbag lunges · 12 burpee broad jumps · 15 cal remo · 25 m farmer)\nSin descanso entre carrera y estación; 1′ al acabar cada ronda\n8′ Z2 de vuelta\n\nRegistra: parcial de cada km y de cada estación']
  };
  var x = C[tipo]; return { titulo: x[0], cont: x[1], tipo: tipo };
}
/** WOD P del jueves con movimientos de interferencia.
 *  v0.62.3 · Pablo 02/01: lo que más le drena es sostener tandas largas con carga exigente en fatiga → cada P lleva un tramo de carga
 *  (rota por semana: thruster / wall balls · front squat / lunges en rack · DB snatch / devil press). Tandas planificadas antes del fallo.
 *  v0.62.4 · Pablo 02/01: la carga va combinada con gimnásticos en fatiga (C2B · BMU · RMU, rotan con otro paso para no repetir la pareja). */
var METODO_CARGA_ = [
  { n: 'thruster / wall balls', p1: '10 thruster 50 kg', p2: '15 wall balls 9 kg', p3: '8 thruster 50 kg', p4: '10 thruster 43 kg' },
  { n: 'front squat / lunges en rack', p1: '10 front squat 60 kg', p2: '10+10 front rack lunges 50 kg', p3: '8 front squat 60 kg', p4: '8 front squat 60 kg' },
  { n: 'DB snatch / devil press', p1: '16 DB snatch alternos 22,5 kg', p2: '8 devil press 2 × 22,5 kg', p3: '12 DB snatch alternos 22,5 kg', p4: '8 devil press 2 × 22,5 kg' }
];
var METODO_GIM_ = [
  { n: 'C2B', p1: '8 C2B', p2: '10 C2B', p3: '8 C2B', p4: '8 C2B' },
  { n: 'BMU', p1: '4 BMU', p2: '5 BMU', p3: '4 BMU', p4: '4 BMU' },
  { n: 'RMU', p1: '3 RMU', p2: '4 RMU', p3: '3 RMU', p4: '3 RMU' }
];
function metodoP_(p, n) {
  var k = ((n % 3) + 3) % 3, c = METODO_CARGA_[k], g = METODO_GIM_[(k + Math.floor(n / 3)) % 3];
  var ub = '\nCarga y gimnástico: tanda sin soltar si puedes; si no, 60 % + 40 % con 5″ de pausa. Nunca al fallo.', tag = ' · ' + c.n + ' + ' + g.n;
  var W = {
    P1: ['P1 · potencia con fatiga local (Z6)' + tag, 'EVERY 4′ × 4 SETS (16′):\n12 cal assault · ' + c.p1 + ' · ' + g.p1 + '\nCada set a tope: objetivo 60–75″; descansa el resto.' + ub + '\nCorte: un set >85″ o técnica rota.\nRegistra: tiempo de cada set y reps sin soltar de carga y de ' + g.n, 16, 'M59|M05|M76'],
    P2: ['P2 · sprints repetidos (Z7–Z8)' + tag, '7 × 20″ ALL-OUT (alterna assault y ski) · 1′40″ suave entre sprints (14′)\n+ al acabar, con el pulso arriba: 2 × (' + c.p2 + ' + ' + g.p2 + ') · 20″ entre rondas' + ub + '\nCorte: si 2 sprints caen un 10 % de calorías.\nRegistra: calorías de cada sprint y reps sin soltar de carga y de ' + g.n, 16, 'M59|M76'],
    P3: ['P3 · contraste potencia-velocidad (Z8)' + tag, '4 × (3 slamballs explosivos → 15 m de empuje de trineo a tope) · cada 2′30″ (10′)\n+ 2 × (' + c.p3 + ' + ' + g.p3 + ') a ritmo fuerte · cada 3′ (6′)' + ub + '\nCorte: si baja la velocidad del trineo.\nRegistra: tiempo de cada empuje y reps sin soltar de carga y de ' + g.n, 16, 'M59|M36|M76'],
    P4: ['P4 · modelado en metcon (VT2↔Z6)' + tag, 'EMOM 15′ (5 vueltas):\nmin 1: 6 T2B + 3 sandbag al hombro\nmin 2: ' + c.p4 + '\nmin 3: ' + g.p4 + ' + 10 cal ski\nObjetivo: el último minuto igual que el primero.' + ub + '\nRegistra: reps sin soltar de carga y de ' + g.n + ' en cada vuelta', 15, 'M59|M57|M76']
  };
  var x = W[p]; return { titulo: x[0], cont: x[1], min: x[2], cod: x[3] };
}

// ---------- la semana ----------
function metodoPlanSemana_(lunes) {
  var c = metodoCfg_(), plan = listar_(HOJAS.PLAN), fin = sumarDias(lunes, 6);
  var w = Math.max(0, metodoSemanaN_(lunes, c.desde)), fase = w % 3, varOH = Math.floor(w / 3) % 2;
  var vivo = function (r) { return !/^(CANCELADO|NO HACER|OCULTO)$/.test(norm(r.ESTADO)); };
  var dias = [0, 1, 2, 3, 4, 5, 6].map(function (k) {
    var iso = sumarDias(lunes, k), fab = plan.filter(function (r) { return celdaIso_(r.FECHA) === iso && norm(r.ORIGEN) === 'FABRIK' && vivo(r); });
    var txt = norm(fab.map(function (r) { return (r['TÍTULO'] || '') + ' ' + (r.CONTENIDO || ''); }).join(' '));
    return { k: k, iso: iso, fab: fab, txt: txt, tiene: fab.length > 0 && !/^REST\b/.test(txt.trim()), pierna: (txt.match(new RegExp(METODO_PIERNA_RE_.source, 'g')) || []).length };
  });
  var B = [], push = function (d, o) { var t = metodoTurnos_(d.iso); o.FECHA = isoAFecha(d.iso); o['DÍA'] = diaDe_(d.iso); o.TURNO = o.TURNO || t.fab; B.push(o); return o; };
  var cubre = {}; METODO_EST_.forEach(function (e) { cubre[e] = dias.filter(function (d) { return d.tiene && d.k !== 3 && METODO_RE_[e].test(d.txt); }).length; });
  // 1 · bloque del día (lun–sáb menos jueves, con Fabrik): rota por semana, sin repetir lo que trae Fabrik ese día, HSPU ≥48 h
  var slots = dias.filter(function (d) { return d.tiene && d.k !== 3 && d.k !== 6; });
  var orden = METODO_EST_.slice(w % 5).concat(METODO_EST_.slice(0, w % 5)), usados = {}, hspuDias = dias.filter(function (d) { return METODO_RE_.HSPU.test(d.txt); }).map(function (d) { return d.k; });
  var asign = {};
  slots.forEach(function (d) {
    var ok = orden.filter(function (e) { return !usados[e] && !METODO_RE_[e].test(d.txt) && (!/^HSPU/.test(e) || hspuDias.every(function (k) { return Math.abs(k - d.k) >= 2; })); });
    var e = ok[0] || orden.filter(function (x) { return !usados[x]; })[0]; if (!e) return;
    usados[e] = 1; asign[d.k] = e; if (/^HSPU/.test(e)) hspuDias.push(d.k);
  });
  // 2 · pliometría: 2 días con menos pierna, ≥48 h
  var pw = metodoSemanaN_(lunes, c.plio), plioDias = [];
  if (pw >= 0) { slots.slice().sort(function (a, b) { return a.pierna - b.pierna || a.k - b.k; }).forEach(function (d) { if (plioDias.length < 2 && plioDias.every(function (k) { return Math.abs(k - d.k) >= 2; })) plioDias.push(d.k); }); }
  slots.forEach(function (d) {
    var e = asign[d.k];
    push(d, { ORIGEN: 'MOVILIDAD', ORDEN: 47, 'TÍTULO': 'Warm-up · cadena pie → cadera + escápula', CONTENIDO: metodoWarmup_(), INTENSIDAD: '🟢 Movilidad + refuerzo', MIN: 8, 'CÓDIGOS': 'W41|W42',
      'POR QUÉ (cursiva)': 'Método 30/12: warm-up ≤8′ de la cadena dedo gordo → tobillo → rodilla → cadera → glúteo medio → escápula.' });
    var plio = plioDias.indexOf(d.k) >= 0;
    if (plio) { var pl = metodoPlio_(pw); push(d, { ORIGEN: 'EXTRA', ORDEN: 48, 'TÍTULO': pl.titulo, CONTENIDO: pl.cont, INTENSIDAD: '🟠 Potencia', MIN: 5, 'CÓDIGOS': 'M05',
      'POR QUÉ (cursiva)': 'Pliometría 2/semana, semana ' + (Math.min(pw, 3) + 1) + ' de 4. Va en el día con menos pierna en Fabrik.' }); }
    if (!e) return;
    var b = metodoBloque_(e, fase, varOH), tope = 30 - 8 - (plio ? 5 : 0);
    push(d, { ORIGEN: 'EXTRA', ORDEN: fase === 2 ? 60 : 49, 'TÍTULO': b.titulo, CONTENIDO: (fase === 2 ? 'Después de la sesión de Fabrik.\n' : 'Antes de la sesión de Fabrik.\n') + b.cont,
      INTENSIDAD: fase === 0 ? '🟢 Sin fatiga' : fase === 1 ? '🟠 Fatiga ligera' : '🔴 Tipo competición', MIN: Math.min(b.min, tope), 'CÓDIGOS': b.cod,
      'POR QUÉ (cursiva)': METODO_NOMBRE_[e] + ' · semana ' + (fase + 1) + ' de 3 (' + METODO_FASE_[fase] + ').' + (cubre[e] ? ' Fabrik ya lo toca otro día esta semana.' : '') });
  });
  // 3 · jueves: sesión propia (sustituye a Fabrik)
  var J = dias[3], mes = J.iso.slice(0, 7);
  var pUsados = plan.filter(function (r) { var i = celdaIso_(r.FECHA); return i.slice(0, 7) === mes && i < lunes && /^auto metodo/.test(r.GENERADO || '') && vivo(r); })
    .map(function (r) { var m = String(r['TÍTULO'] || '').match(/\bP([1-4]) ·/); return m ? 'P' + m[1] : ''; }).filter(Boolean);
  var pSel = ['P2', 'P1', 'P4', 'P3'].filter(function (p) { return pUsados.indexOf(p) < 0; })[0] || ['P2', 'P1', 'P4', 'P3'][w % 4];
  var vecinos = [dias[2], dias[4]], asignados = Object.keys(asign).map(function (k) { return asign[k]; });
  var limpio = function (e) { return vecinos.every(function (d) { return asign[d.k] !== e && !METODO_RE_[e].test(d.txt) && !(/^HSPU/.test(e) && (METODO_RE_.HSPU.test(d.txt) || /^HSPU/.test(asign[d.k] || ''))); }); };
  var eJ = orden.filter(function (e) { return asignados.indexOf(e) < 0 && limpio(e); })[0] || orden.filter(limpio)[0] || asign[0] || METODO_EST_[w % 5], bt = metodoBloque_(eJ, 0, varOH), bf = metodoBloque_(eJ, Math.max(1, fase), varOH), P = metodoP_(pSel, w);
  if (eJ === 'RMU' && /\+ RMU$/.test(P.titulo)) P = metodoP_(pSel, w + 3);   // v0.62.4 · sin triplicar RMU el mismo jueves: el WOD cambia de gimnástico
  // v0.62.2 · Pablo 31/12: la clase del jueves (sin endurance) ≤45′ (50′ con transiciones): 8′ + técnico ≤10′ + fatiga ≤10′ + P ≤16′.
  [bt, bf].forEach(function (b) { if (b.min > METODO_JUEVES_BLOQUE_) { b.min = METODO_JUEVES_BLOQUE_; b.cont += '\n\nJueves · tope ' + METODO_JUEVES_BLOQUE_ + '′: corta al llegar, aunque falte un set.'; } });
  push(J, { ORIGEN: 'MOVILIDAD', ORDEN: 50, 'TÍTULO': 'JUEVES · 1 · Warm-up + práctica', CONTENIDO: metodoWarmup_().replace('WARM-UP ≤8′', 'WARM-UP 4′') + '\n\nPRÁCTICA 4′ (sin fatiga):\n3 × 20″ dobles crossover (o intentos de triples)\n2 × 3 pullovers\n2 intentos de rampa de pino\n2 × 6 toques de hombro en pino', INTENSIDAD: '🟢 Movilidad + skill', MIN: 8, 'CÓDIGOS': 'W41|W42|M05',
    'POR QUÉ (cursiva)': 'Sesión propia del jueves (método 30/12; Gabi permite confeccionarla).' });
  push(J, { ORIGEN: 'TÉCNICA', ORDEN: 51, 'TÍTULO': 'JUEVES · 2 · Técnico · ' + bt.titulo, CONTENIDO: bt.cont, INTENSIDAD: '🟢 Técnico', MIN: bt.min, 'CÓDIGOS': bt.cod, 'POR QUÉ (cursiva)': 'Carencia del jueves: ' + METODO_NOMBRE_[eJ] + ' (2.ª exposición de la semana, ≥72 h de la 1.ª).' });
  push(J, { ORIGEN: 'EXTRA', ORDEN: 52, 'TÍTULO': 'JUEVES · 3 · En fatiga · ' + bf.titulo, CONTENIDO: bf.cont, INTENSIDAD: '🟠 Fatiga', MIN: bf.min, 'CÓDIGOS': bf.cod, 'POR QUÉ (cursiva)': 'La misma carencia en fatiga.' });
  push(J, { ORIGEN: 'EXTRA', ORDEN: 53, 'TÍTULO': 'JUEVES · 4 · 🔴 ' + P.titulo, CONTENIDO: P.cont, INTENSIDAD: '🔴 Z6–Z8 · ' + pSel, MIN: P.min, 'CÓDIGOS': P.cod,
    'POR QUÉ (cursiva)': 'WOD P de interferencia. Al mes, un P1, un P2, un P3 y un P4: este mes ya van ' + (pUsados.join(', ') || 'ninguno') + '.' });
  // 4 · endurance
  var calD = dias[0].tiene ? dias[0] : dias[1], cal = metodoCalidad_(calD.iso, w);
  push(calD, { ORIGEN: 'CARRERA', ORDEN: 60, TURNO: metodoTurnos_(calD.iso).end, 'TÍTULO': cal.titulo, CONTENIDO: cal.cont, INTENSIDAD: '🔴 Calidad', MIN: 45, 'CÓDIGOS': 'W04',
    'POR QUÉ (cursiva)': 'Calidad de la semana (' + cal.tipo + '), a ≥48 h del WOD P del jueves.' });
  var z2D = dias.filter(function (d) { return d.k !== 6 && d.k !== calD.k; }).sort(function (a, b) { return (a.tiene ? 1 : 0) - (b.tiene ? 1 : 0) || (a.k === 3 ? 1 : 0) - (b.k === 3 ? 1 : 0) || a.k - b.k; }).slice(0, 4);
  var libres = z2D.filter(function (d) { return !d.tiene; }).length, largo = libres ? 40 : 30, nF = Math.max(1, z2D.length - libres);
  var resto = Math.max(20, Math.floor((c.z2 - largo * libres) / nF / 5) * 5), extra = Math.max(0, c.z2 - largo * libres - resto * nF), extraN = Math.round(extra / 5);
  var ses = metodoErgo_(Math.max(0, metodoSemanaN_(lunes, c.ergo))), z2Tot = 0;
  z2D.sort(function (a, b) { return a.k - b.k; }).forEach(function (d, i) {
    var m = d.tiene ? resto + (extraN-- > 0 ? 5 : 0) : largo; z2Tot += m;
    push(d, { ORIGEN: 'CARRERA', ORDEN: 61, TURNO: metodoTurnos_(d.iso).end, 'TÍTULO': 'Z2 · carrera ' + m + '′', CONTENIDO: 'Carrera Z2 ' + m + '′ conversacional (60–70 % FCmáx, llano).\nRodilla >3/10: corta.', INTENSIDAD: '🟢 Z2', MIN: m, 'CÓDIGOS': 'W02',
      'POR QUÉ (cursiva)': 'Z2 de carrera: objetivo ' + c.z2 + '′/semana (mínimo 90′).' });
    var e = ses[i]; if (e) push(d, { ORIGEN: 'CARRERA', ORDEN: 62, TURNO: metodoTurnos_(d.iso).end, 'TÍTULO': e.t, CONTENIDO: e.c, INTENSIDAD: '🟢 Z2', MIN: /20′/.test(e.t) ? 20 : /10′ \+/.test(e.t) ? 16 : /3 ×/.test(e.t) ? 18 : /ondulante/.test(e.t) ? 11 : 12, 'CÓDIGOS': 'W01',
      'POR QUÉ (cursiva)': 'Ergo 40′/semana · progresión de 4 semanas (semana ' + Math.min(5, metodoSemanaN_(lunes, c.ergo) + 1) + ').' });
  });
  return { bloques: B, w: w, fase: fase, asign: asign, plioDias: plioDias, pSel: pSel, eJ: eJ, z2: z2Tot, calidad: cal.tipo + ' · ' + diaDe_(calD.iso), jueves: J };
}

function metodoGenerar_(lunes, opts) {
  opts = opts || {}; var sim = !!opts.simular; lunes = lunesDe_(lunes);
  var conf = filaSemana_(lunes);
  if (!conf || !/Confirmada|Programada/.test(conf.ESTADO)) throw new Error('semana_sin_confirmar');
  if (!sim && !listar_(HOJAS.PLAN).some(function (r) { var d = celdaIso_(r.FECHA); return norm(r.ORIGEN) === 'FABRIK' && d >= lunes && d <= sumarDias(lunes, 6); })) cargarFabrikSemana_(lunes);
  MEMO = null;
  var fin = sumarDias(lunes, 6), sello = 'auto metodo ' + ahora_();
  var esAuto = function (r) { var d = celdaIso_(r.FECHA); return d >= lunes && d <= fin && /^auto/.test(r.GENERADO || '') && /^(BORRADOR|SIN HUECO)$/.test(r.ESTADO); };
  if (!sim) bloqueo_(function () {
    var sh = hojaMia_(HOJAS.PLAN), f = []; listar_(HOJAS.PLAN).forEach(function (r) { if (esAuto(r)) f.push(r._fila); });
    f.sort(function (a, b) { return b - a; }).forEach(function (x) { sh.deleteRow(x); }); MEMO = null;
  });
  var R = metodoPlanSemana_(lunes), resumen = 'Método 30/12 · semana ' + (R.fase + 1) + '/3 · ' + R.bloques.length + ' bloques · Z2 ' + R.z2 + '′ · calidad ' + R.calidad + ' · jueves ' + R.pSel + ' + ' + METODO_NOMBRE_[R.eJ];
  var nuevos = R.bloques.map(function (o) { o.ID = nuevoId_(); o.BLOQUE = o['TÍTULO']; o.ESTADO = 'BORRADOR'; o.ACTUALIZADO = ahora_(); o.GENERADO = sello; return o; });
  var previa = { metodo: true, resumen: resumen, sinHueco: [], endurance: nuevos.filter(function (o) { return o.ORIGEN === 'CARRERA'; }).map(function (o) { return o['TÍTULO'] + ' → ' + o['DÍA'] + ' ' + o.TURNO; }),
    refuerzos: [], pendientes: [], mananas: [], bloques: nuevos.map(function (o) { return { titulo: o['TÍTULO'], dia: o['DÍA'], turno: o.TURNO, min: o.MIN, codigos: o['CÓDIGOS'], prio: 'metodo' }; }) };
  if (sim) return previa;
  bloqueo_(function () {
    var sh = hojaMia_(HOJAS.PLAN), cab = cabeceras_(sh);
    if (nuevos.length) sh.getRange(Math.max(1, sh.getLastRow()) + 1, 1, nuevos.length, cab.length).setValues(nuevos.map(function (o) { return filaDe_(cab, o); }));
    // Fabrik: el jueves lo sustituye la sesión propia · el turno de Fabrik sigue el calendario (AM hasta el 24/02)
    MEMO = null;
    listar_(HOJAS.PLAN).forEach(function (r) {
      var d = celdaIso_(r.FECHA); if (d < lunes || d > fin || norm(r.ORIGEN) !== 'FABRIK') return;
      var cam = {}, t = metodoTurnos_(d).fab;
      if (d === R.jueves.iso && !/^(OCULTO|CANCELADO)$/.test(r.ESTADO)) { cam.ESTADO = 'OCULTO'; }
      if (String(r.TURNO) !== t) cam.TURNO = t;
      if (Object.keys(cam).length) { cam.ACTUALIZADO = ahora_(); actualizarFila_(HOJAS.PLAN, r._fila, cam); }
    });
  });
  MEMO = null;
  ponerConfig_('extras_' + lunes, ahora_() + ' · ' + resumen, 'Último «Cargar extras» de esa semana');
  return { creados: nuevos.length, sinHueco: [], pctMes: null, resumen: resumen };
}

// ---------- enganches ----------
var generarExtrasV062_ = generarExtras_;
generarExtras_ = function (lunes, opts) { lunes = lunesDe_(lunes || hoyIso_()); return metodoActivo_(lunes) ? metodoGenerar_(lunes, opts) : generarExtrasV062_(lunes, opts); };
if (typeof flujoReajuste_ === 'function') {
  var flujoReajusteV062_ = flujoReajuste_;
  flujoReajuste_ = function (desdeIso, sim) { var l = lunesDe_(desdeIso || hoyIso_()); return metodoActivo_(l) ? { omitido: 'método 30/12: sin reajuste automático', cambios: [] } : flujoReajusteV062_(desdeIso, sim); };
}
if (typeof asegurarWarmupLunes_ === 'function') {
  var asegurarWarmupLunesV062_ = asegurarWarmupLunes_;
  asegurarWarmupLunes_ = function (lunes) { return metodoActivo_(lunesDe_(lunes)) ? 0 : asegurarWarmupLunesV062_(lunes); };
}
