// ===================== v0.59.0 · WARM-UP POR LESIONES Y CADENAS (Pablo 19/12/2026, 15:18) =====================
/**
 * «Todas las lesiones o molestias que te indique, apúntalas y recuérdalas. Busca la mejor forma de tratarlas y prevenirlas: normalmente no
 *  las provoca la zona afectada sino varios grupos articulares-musculares asociados (rodilla → movilidad de pie y tobillo + cadera). Con
 *  eso, refuerza la zona y mejora su movilidad usando el bloque de warm-up según lo que se trabaje en la sesión. Máximo 8–12′. Pistols
 *  y sus adaptaciones + TGU, importantes como refuerzo.»
 *
 * · Registro: libro Motor › «LESIONES · REGISTRO» (ZONA, LADO, DESDE, ESTADO Activa/Vigilancia/Resuelta, DOLOR 0–10, CADENA, NOTAS).
 *   Si la pestaña aún no existe, se usa la semilla de abajo. La acción «molestia» de la app añade o reactiva la zona.
 *   Documento de referencia: proyecto › claude/rendimiento/lesiones-y-cadenas.md.
 * · Un warm-up por día con sesión (no en días «solo Fabrik» ni de descanso), antes de la primera sesión de fuerza/CrossFit del día
 *   (si solo hay motor, antes de esa). Sustituye al warm-up diario de 6 zonas y al warm-up OH/snatch.
 * · Contenido (8–12′), según lo que carga la sesión de ese día y el estado de cada zona:
 *   1) Movilidad de la CADENA de la zona prioritaria (la lesión activa que hoy se carga; si no, la vigilada más cargada).
 *   2) Fuerza/control de la zona (fase activa: isométrico analgésico y control; vigilancia: fuerza sin dolor).
 *   3) Refuerzo fijo: pistol (adaptación según rodilla/isquios) + TGU (adaptación según hombro/cuello).
 *   4) Específico del patrón principal de hoy (OH, pino/HSPU, tirón, bisagra, sentadilla o impacto).
 *   Regla de dolor: >3/10 corta el ejercicio y pasa a la versión anterior de la escalera.
 */
HOJAS.LES_REG = 'LESIONES · REGISTRO';
ESQ_BD_[HOJAS.LES_REG] = { cab: ['ZONA', 'LADO', 'DESDE', 'ESTADO', 'DOLOR (0-10)', 'QUÉ ES', 'CADENA (de dónde suele venir)', 'NOTAS', 'ACTUALIZADO'],
  anchos: [140, 60, 95, 100, 80, 260, 320, 320, 130], negrita: 'ZONA', color: '#dc2626', fechas: ['DESDE'],
  colores: [['ESTADO', 'Activa', '#fee2e2'], ['ESTADO', 'Vigilancia', '#fef9c3'], ['ESTADO', 'Resuelta', '#f3f4f6', '#9ca3af']],
  listas: { ESTADO: ['Activa', 'Vigilancia', 'Resuelta'], LADO: ['Izq', 'Der', 'Ambos', '—'], ZONA: ['HOMBRO', 'CODO / MUÑECA', 'LUMBAR', 'RODILLA', 'CADERA / ISQUIOS', 'TOBILLO / AQUILES', 'CUELLO / TRAPECIO'] } };

var LES_SEMILLA_ = [
  { ZONA: 'CADERA / ISQUIOS', LADO: 'Izq', DESDE: '17/12/2026', ESTADO: 'Activa', 'QUÉ ES': 'Semitendinoso izquierdo, hueco poplíteo irritado',
    'CADENA (de dónde suele venir)': 'Control lumbopélvico (core, glúteo mayor) + flexores de cadera; la recaída baja con agilidad y estabilización del tronco',
    NOTAS: 'Nada desde el suelo (haltero desde colgado). Sin nórdico ni deslizamiento neural hasta 0–2/10. >3/10 corta.' },
  { ZONA: 'RODILLA', LADO: 'Izq', DESDE: '', ESTADO: 'Vigilancia', 'QUÉ ES': 'Cintilla iliotibial (dolor lateral), recurrente',
    'CADENA (de dónde suele venir)': 'Abductores y rotadores de cadera (glúteo medio) + pie-tobillo (dorsiflexión, dedo gordo)',
    NOTAS: 'Se entrena con dolor ≤3/10 que vuelve a la base en 24 h. Si molesta: pistols, búlgara y step-down a cajón.' },
  { ZONA: 'CUELLO / TRAPECIO', LADO: '—', DESDE: '19/11/2026', ESTADO: 'Vigilancia', 'QUÉ ES': 'Tirón de cuello y trapecio con pérdida de fuerza (19/11), recurrente',
    'CADENA (de dónde suele venir)': 'Columna torácica + escápula (trapecio inferior, serrato) + flexores cervicales profundos',
    NOTAS: 'AbMat siempre en HSPU. Ejercicios de cuello solo en rango sin dolor.' },
  { ZONA: 'HOMBRO', LADO: 'Der', DESDE: '', ESTADO: 'Vigilancia', 'QUÉ ES': 'Bursitis subacromial previa',
    'CADENA (de dónde suele venir)': 'Torácica (cifosis, extensión) + control escapular (serrato, trapecio inferior) + manguito; pectoral menor corto',
    NOTAS: '≥48 h entre días de HSPU; tope 70 HSPU extra/semana.' },
  { ZONA: 'LUMBAR', LADO: '—', DESDE: '', ESTADO: 'Vigilancia', 'QUÉ ES': 'Recupera lento tras peso muerto, sandbag y trineo',
    'CADENA (de dónde suele venir)': 'Cadera (rotación interna, extensión, abductores y extensores débiles) + control del tronco',
    NOTAS: 'Respuesta a 24–48 h ≤3/10; nunca DL, trineo y sandbag pesados en 48 h.' }];

/** Lesiones vigentes en `iso` (no resueltas, con DESDE ≤ iso o sin fecha). */
function lesionesVigentes_(iso) {
  var filas = null; try { filas = listar_(HOJAS.LES_REG); } catch (e) { filas = null; }
  if (!filas || !filas.length) filas = LES_SEMILLA_;
  return filas.filter(function (r) {
    var e = norm(r.ESTADO || ''); if (/RESUELTA/.test(e) || !r.ZONA) return false;
    var d = celdaIso_(r.DESDE); return !d || !iso || d <= iso;
  }).map(function (r) { return { zona: String(r.ZONA).toUpperCase().trim(), lado: r.LADO || '', activa: /ACTIVA/.test(norm(r.ESTADO || '')), dolor: parseFloat(r['DOLOR (0-10)']) || 0, que: r['QUÉ ES'] || '' }; });
}

// --- biblioteca por zona: movilidad de la cadena (mob) y fuerza/control (fza: [activa, vigilancia]) ---
var WUL_ = {
  'RODILLA': { cadena: 'pie-tobillo + cadera',
    mob: ['Rodilla a la pared (dorsiflexión) con pausa 2″ · 10+10', 'Movilización de tobillo con goma (astrágalo hacia atrás) · 10+10', 'Short foot 5 × 5″ + elevación de talones cargando el dedo gordo · 8', '90/90 de cadera con transiciones · 6+6', 'Couch stretch (flexor de cadera y recto femoral) · 30″ por lado'],
    fza: [['Plancha lateral con abducción, pierna de arriba · 2 × 6+6', 'Abducción isométrica contra la pared en apoyo unipodal · 3 × 15″ por lado', 'Clamshell con banda fuerte · 2 × 12+12'],
          ['Monster walk lateral con banda · 2 × 10 pasos por lado', 'Hip hike en escalón · 2 × 10+10', 'Step-down lateral con bajada de 3″ · 2 × 6+6', 'Plancha lateral con abducción · 2 × 8+8']] },
  'CADERA / ISQUIOS': { cadena: 'control lumbopélvico + glúteo mayor + flexores de cadera',
    mob: ['Couch stretch suave (flexor de cadera) · 30″ por lado', '90/90 de cadera con transiciones · 6+6', 'Cat-camel · 8', 'Hip flexor march con banda (psoas) · 8+8'],
    fza: [['Isométrico de isquios: puente a 2 piernas, rodillas a 90°, al 50 % · 3 × 20″ (el dolor no debe subir)', 'Dead bug · 2 × 6+6', 'Pallof press · 2 × 8+8', 'TKE (extensión terminal de rodilla) con banda · 12 por lado'],
          ['Puente de glúteo a una pierna con pausa 2″ · 2 × 8+8', 'Single-leg RDL sin peso con pausa 2″ · 2 × 6+6', 'Bird dog con pausa 5″ · 6+6', 'Pallof press · 2 × 8+8']] },
  'HOMBRO': { cadena: 'torácica + escápula + manguito',
    mob: ['Open book tumbado de lado · 8+8', 'Extensiones torácicas sobre foam roller · 10 respiraciones', 'Thread the needle en cuadrupedia · 8+8', 'Estiramiento de pectoral menor en la pared · 30″ por lado'],
    fza: [['Rotación externa con banda, codo pegado · 2 × 15', 'Wall slides de serrato con antebrazos · 8', 'Isometría de rotación externa a 90° con banda · 3 × 15″'],
          ['Y-raise boca abajo (trapecio inferior) · 2 × 10', 'Face pull con banda ligera · 12', 'Rotación externa a 90° con banda, bajada de 3″ · 2 × 10', 'Band pull-apart · 15']] },
  'CUELLO / TRAPECIO': { cadena: 'torácica + escápula + flexores cervicales profundos',
    mob: ['Extensiones torácicas sobre foam roller · 10 respiraciones', 'Rotación torácica en cuadrupedia con mano en la nuca · 8+8', 'Open book tumbado de lado · 8+8'],
    fza: [['Chin tuck tumbado, cabeza a 2 cm del suelo · 5 × 10″', 'Retracción + depresión escapular · 10 × 3″', 'Wall slides de serrato · 8'],
          ['Y-T boca abajo (trapecio inferior y medio) · 2 × 8 de cada', 'Chin tuck de pie contra la pared · 10 × 3″', 'Face pull con banda ligera · 12']] },
  'LUMBAR': { cadena: 'cadera (rotación interna y extensión) + glúteo + tronco',
    mob: ['90/90 de cadera con rotación interna activa · 6+6', 'Couch stretch · 30″ por lado', 'Cat-camel · 8', 'Rock-back en cuadrupedia · 10'],
    fza: [['McGill curl-up · 3 × 10″', 'Bird dog con pausa 5″ · 6+6', 'Plancha lateral · 20″ por lado'],
          ['Puente de glúteo con pausa 2″ · 2 × 10', 'Plancha lateral · 2 × 25″ por lado', 'Bird dog con pausa 5″ · 6+6', 'Good morning con banda · 2 × 10']] },
  'TOBILLO / AQUILES': { cadena: 'pie + sóleo/gemelo + cadera',
    mob: ['Rodilla a la pared (dorsiflexión) con pausa 2″ · 10+10', 'Short foot · 5 × 5″'],
    fza: [['Isometría de sóleo en la pared (rodilla flexionada) · 3 × 30″', 'Tibialis raise contra la pared · 15'], ['Elevación de talones a una pierna, bajada 3″ · 2 × 10', 'Tibialis raise · 2 × 15']] },
  'CODO / MUÑECA': { cadena: 'muñeca + antebrazo + hombro',
    mob: ['Movilidad de muñecas en cuadrupedia (palmas y dorsos) · 10 cada', 'Estiramiento de flexores y extensores de muñeca · 20″ cada'],
    fza: [['Isometría de extensores de muñeca con banda · 3 × 20″'], ['Excéntricos de muñeca con mancuerna ligera · 2 × 12']] }
};
// patrones del día → específico (en orden de prioridad)
var WUL_PATRON_ = [
  { k: 'oh', re: /SNATCH|JERK|\bSTOH\b|OVERHEAD|\bOHS\b|PUSH PRESS|THRUSTER|WALL BALL/, txt: 'Lu raises con discos de 1–2,5 kg · 8 + Sots press con PVC · 5 · 2 series', cod: 'W10' },
  { k: 'pino', re: /HSPU|HANDSTAND|PINO|\bHSW\b|WALL WALK/, txt: 'Pino de cara a la pared con empuje escapular (shrug) · 2 × 20″', cod: 'W10' },
  { k: 'tiron', re: /MUSCLE.?UP|\bBMU\b|\bRMU\b|PULL.?UP|CHEST TO BAR|\bC2B\b|T2B|TOES TO BAR|ROPE|CUERDA|LEGLESS/, txt: 'Scap pull-ups · 2 × 6 + colgado con falso agarre · 2 × 10″', cod: '' },
  { k: 'bisagra', re: /DEADLIFT|PESO MUERTO|\bRDL\b|CLEAN|SWING|GOOD MORNING|\bGHD\b|SANDBAG/, txt: 'Good morning con banda · 2 × 10 + hip hinge con PVC en la espalda · 8', cod: '' },
  { k: 'pierna', re: /SQUAT|SENTADILLA|LUNGE|ZANCADA|PISTOL|STEP/, txt: 'Goblet squat ligero con pausa 3″ abajo · 2 × 5', cod: '' },
  { k: 'impacto', re: /\bRUN\b|CARRERA|SPRINT|JUMP|SALTO|DOUBLE UNDER|\bDU\b|BURPEE|BOX/, txt: 'Pogos suaves · 2 × 15 + skip A · 2 × 10 m', cod: '' }];

function wulPick_(L, n) { return L[((n % L.length) + L.length) % L.length]; }
/** Escalera de pistol según rodilla e isquios. */
function wulPistol_(les) {
  var r = les.filter(function (l) { return l.zona === 'RODILLA' || l.zona === 'CADERA / ISQUIOS'; });
  var act = r.some(function (l) { return l.activa; }), vig = r.length > 0, isq = r.some(function (l) { return l.zona === 'CADERA / ISQUIOS' && l.activa; });
  if (act) return 'Pistol al banco alto, bajada 3″ · 3+3 (RIR 3)' + (isq ? ' · solo si no tira detrás de la rodilla; si tira → wall sit 2 × 30″' : '');
  if (vig) return 'Pistol a cajón bajo, bajada 3″ · 3+3 (o con contrapeso de 5 kg al frente)';
  return 'Pistol libre con tempo 3″ abajo · 3+3 (avanzado: disco de 5 kg al frente)';
}
/** Escalera de TGU según hombro y cuello. */
function wulTgu_(les) {
  var h = les.filter(function (l) { return l.zona === 'HOMBRO' || l.zona === 'CUELLO / TRAPECIO'; });
  if (h.some(function (l) { return l.activa; })) return 'Half TGU (hasta la mano) con KB 8 kg o sin peso · 2+2, mirada a la KB';
  if (h.length) return 'TGU completo lento con KB 12 kg · 1+1 (hombro empaquetado, mirada a la KB)';
  return 'TGU completo con KB 16 kg · 1+1';
}

/** Warm-up del día `iso` a partir de lo que carga la sesión. Devuelve { texto, min, codigos, titulo, prioridad }. */
function contenidoWarmupLesion_(iso, ses) {
  var txt = norm(ses.map(function (r) { return (r['TÍTULO'] || '') + ' ' + (r.BLOQUE || '') + ' ' + (r.CONTENIDO || ''); }).join(' \n '));
  var carga = {}; Object.keys(MOLESTIA_CLAVES_).forEach(function (z) { var m = txt.match(new RegExp(MOLESTIA_CLAVES_[z], 'g')); carga[z] = m ? m.length : 0; });
  var les = lesionesVigentes_(iso), d = Math.round(new Date(iso + 'T12:00:00Z').getTime() / 864e5);
  // prioridad: activa cargada hoy > activa > vigilada más cargada hoy
  var orden = les.slice().sort(function (a, b) { return (b.activa ? 100 : 0) + (carga[b.zona] || 0) * 3 - ((a.activa ? 100 : 0) + (carga[a.zona] || 0) * 3); });
  var p1 = orden[0], p2 = orden.filter(function (l) { return l !== p1 && (carga[l.zona] || 0) > 0; })[0] || orden[1];
  var L = function (l) { return WUL_[l.zona] || WUL_['RODILLA']; };
  var lineas = [], min = 0;
  // 1) movilidad de la cadena
  if (p1) { lineas.push('1) Movilidad · cadena ' + L(p1).cadena + ' (' + p1.zona.toLowerCase() + (p1.lado && p1.lado !== '—' ? ' ' + p1.lado.toLowerCase() : '') + '): ' + wulPick_(L(p1).mob, d) + ' · ' + wulPick_(L(p1).mob, d + 1)); min += 2.5; }
  if (p2) { lineas.push('   + ' + L(p2).cadena + ': ' + wulPick_(L(p2).mob, d + 2)); min += 1; }
  // 2) fuerza / control de la zona
  if (p1) { var f = L(p1).fza[p1.activa ? 0 : 1]; lineas.push('2) ' + (p1.activa ? 'Zona activa (control y analgesia, ≤3/10): ' + f[0] + ' · ' + wulPick_(f.slice(1), d) : 'Refuerzo de la zona: ' + wulPick_(f, d) + ' · ' + wulPick_(f, d + 1))); min += 3; }   // activa: el isométrico/analgésico va siempre
  if (p2 && min < 6.5) { lineas.push('   + ' + wulPick_(L(p2).fza[p2.activa ? 0 : 1], d + 3)); min += 1; }
  // 3) refuerzo fijo: pistol + TGU
  lineas.push('3) Refuerzo: ' + wulPistol_(les) + '\n   ' + wulTgu_(les)); min += 3.5;
  // 4) específico del patrón principal
  var pat = WUL_PATRON_.filter(function (p) { return p.re.test(txt); })[0];
  var kneeAct = les.some(function (l) { return (l.zona === 'RODILLA' || l.zona === 'CADERA / ISQUIOS') && l.activa; });
  if (pat && pat.k === 'impacto' && kneeAct) pat = { k: 'impacto', txt: 'Skip A suave · 2 × 10 m (sin pogos mientras la pierna esté activa)', cod: '' };
  if (pat && min <= 10.5) { lineas.push('4) Específico de hoy (' + pat.k + '): ' + pat.txt); min += 1.5; }
  if (min < 8 && p1) { lineas.push('   + ' + wulPick_(L(p1).mob, d + 3)); min += 1; }
  min = Math.max(8, Math.min(12, Math.round(min)));
  var cods = ['W41', 'W42', 'M19'].concat(pat && pat.cod ? [pat.cod] : []);
  var cab = 'Antes de la sesión, ' + min + '′ · 1 vuelta, sin prisa (tu calentamiento general lo haces tú).\nHoy cargas: ' +
    (Object.keys(carga).filter(function (z) { return carga[z] > 0; }).sort(function (a, b) { return carga[b] - carga[a]; }).slice(0, 3).map(function (z) { return z.toLowerCase(); }).join(' · ') || 'poca carga') +
    (p1 ? '\nPrioridad: ' + p1.zona.toLowerCase() + (p1.lado && p1.lado !== '—' ? ' ' + p1.lado.toLowerCase() : '') + (p1.activa ? ' (ACTIVA)' : ' (vigilancia)') + (p1.que ? ' · ' + p1.que : '') : '');
  return { texto: cab + '\n\n' + lineas.join('\n') + '\n\nDolor >3/10 en cualquier ejercicio: para y usa la versión anterior.\nRegistra: zona más cargada (0–10) y si el pistol/TGU salió limpio',
    min: min, codigos: cods.join('|'), titulo: 'Warm-up · ' + (p1 ? L(p1).cadena : 'movilidad') + ' + pistol + TGU', prioridad: p1 ? p1.zona : '' };
}

// --- sustituye al generador de warm-up (6 zonas + OH/snatch) ---
warmupLunes_ = function (lunes, nuevos, sello, permitidos, log) {
  if (permitidos && !permitidos[lunes]) return;
  var act = function (r) { return !/NO HACER|CANCELADO|SUSTITUIDO|SIN HUECO|OCULTO/.test(norm(r.ESTADO)); };
  var todo = listar_(HOJAS.PLAN).concat(nuevos), DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
  var FL = null; try { FL = flujoSemana_(lunes); } catch (e) {}
  for (var i = 0; i < 7; i++) {
    var iso = sumarDias(lunes, i);
    if (FL && FL.dias[i] && FL.dias[i].flujo === 'descanso') continue;   // descanso o «solo Fabrik»: nada extra
    var ses = todo.filter(function (r) { return celdaIso_(r.FECHA) === iso && act(r) && !/CLASE/.test(norm(r.ORIGEN)); });
    if (!ses.length || ses.some(function (r) { return codigosDe_(r['CÓDIGOS']).indexOf('W41') >= 0; })) continue;
    var fuerza = ses.filter(function (r) { return !infEsMotor_(r); });
    var tu = (function () { var base = fuerza.length ? fuerza : ses; return base.some(function (r) { return r.TURNO === 'AM'; }) ? 'AM' : 'PM'; })();
    var del = ses.filter(function (r) { return (r.TURNO === 'AM' ? 'AM' : 'PM') === tu; });
    var delF = del.filter(function (r) { return !infEsMotor_(r); });
    var orden = Math.min.apply(null, (delF.length ? delF : del).map(function (r) { return ordenNum_(r.ORDEN) || 50; })) - 1;
    var c = contenidoWarmupLesion_(iso, ses);
    nuevos.push({ ID: nuevoId_(), FECHA: isoAFecha(iso), 'DÍA': DIAS[i], TURNO: tu, ORDEN: orden, ORIGEN: 'MOVILIDAD', BLOQUE: c.titulo, 'TÍTULO': c.titulo,
      CONTENIDO: c.texto, INTENSIDAD: '🟢 Movilidad + refuerzo', MIN: c.min, 'CÓDIGOS': c.codigos,
      'POR QUÉ (cursiva)': 'Pablo 19/12/2026: el warm-up refuerza las lesiones y molestias registradas trabajando su CADENA (la zona que duele no suele ser el origen: rodilla ← pie-tobillo + cadera; isquio ← control lumbopélvico; hombro y cuello ← torácica + escápula; lumbar ← cadera). Se elige según lo que carga la sesión de hoy. Pistol y TGU como refuerzo fijo. 8–12′.',
      'CIENCIA (técnica · fisiología · biología)': 'Calentamientos neuromusculares estructurados reducen ~30 % las lesiones de miembro inferior (FIFA 11+). Isquios: agilidad + estabilización del tronco reduce la recaída frente a estiramiento y fuerza aislada (Sherry y Best 2004). Cintilla: fuerza de abductores de cadera como base del tratamiento conservador (revisión 2024). Dorsiflexión limitada se asocia a más valgo de rodilla. Dolor de hombro y cuello: ejercicio escapular y torácico (revisiones 2016–2024).',
      ESTADO: 'BORRADOR', GENERADO: sello, ACTUALIZADO: ahora_() });
    if (log) log.push('Warm-up ' + iso + ' · ' + (c.prioridad || 'general') + ' · ' + c.min + '′');
  }
};

// --- la acción «molestia» de la app apunta la zona en el registro (o la reactiva) ---
var molestiaV059_ = molestia_;
molestia_ = function (b) {
  var r = molestiaV059_(b);
  try { if (!(b && b.simular)) lesionRegistrar_(String(b.zona || ''), celdaIso_(b.desde) || hoyIso_(), b.lado || '', b.notas || 'Desde la app (molestia)'); } catch (e) { Logger.log('Registro de lesión: ' + e); }
  return r;
};
function lesionRegistrar_(zona, desde, lado, notas) {
  if (!zona) return false;
  var filas = []; try { filas = listar_(HOJAS.LES_REG); } catch (e) { return false; }
  var Z = zona.toUpperCase(), ya = filas.filter(function (r) { return String(r.ZONA).toUpperCase() === Z && (!lado || !r.LADO || r.LADO === lado || r.LADO === '—'); })[0];
  if (ya) { actualizarFila_(HOJAS.LES_REG, ya._fila, { ESTADO: 'Activa', DESDE: isoAFecha(desde), NOTAS: String(ya.NOTAS || '') + ' · ' + isoAFecha(desde) + ': ' + notas, ACTUALIZADO: ahora_() }); }
  else filasEnHoja_(HOJAS.LES_REG, [{ ZONA: Z, LADO: lado || '—', DESDE: isoAFecha(desde), ESTADO: 'Activa', 'DOLOR (0-10)': '', 'QUÉ ES': notas, 'CADENA (de dónde suele venir)': (WUL_[Z] || {}).cadena || '', NOTAS: '', ACTUALIZADO: ahora_() }]);
  MEMO = null; return true;
}
function prepararLesionesV059_() {
  try {
    var filas = listar_(HOJAS.LES_REG);
    if (!filas.length) filasEnHoja_(HOJAS.LES_REG, LES_SEMILLA_.map(function (x) { return Object.assign({ 'DOLOR (0-10)': '', ACTUALIZADO: ahora_() }, x); }));
    return 'v0.59 · LESIONES · REGISTRO (' + (filas.length || LES_SEMILLA_.length) + ' zonas) · warm-up por lesión y cadena 8–12′ con pistol + TGU';
  } catch (e) { return 'v0.59 · LESIONES · REGISTRO pendiente (' + e.message + ')'; }
}
