// ===================== v0.43 · PLIOMETRÍA EN S + REFUERZO GLÚTEO MEDIO / CADERA / TOBILLO-RODILLA · decisiones de Pablo del 01/12/2026 =====================
/*
 * 1 · Hasta la operación (D0 = APP · CONFIG › op_fecha, o la prevista): NO se añade pliometría (W07, W08, M52: bloques, partes de
 *     microbloque y relleno de saltos). En su lugar va el REFUERZO de glúteo medio + flexores de cadera + tobillo-rodilla (M73).
 *     Los saltos de Fabrik no se tocan (Fabrik manda) y los P1–P4 (motor) tampoco.
 * 2 · Desde la operación: cada bloque tuyo que lleve pliometría empieza por el refuerzo (glúteo medio-cadera + tobillo-rodilla +
 *     unilateral) y la pliometría gana un 20 % de protagonismo cada mes (mes 1 = 20 % de los saltos y del tiempo del bloque, mes 2 = 40 %…,
 *     mes 5 = 100 %). El mes cuenta desde la fecha en que la clínica deja el impacto (op_fecha_sudar) o, si falta, desde D0.
 *     La meta semanal de saltos y la dosis S de pliometría se escalan con el mismo %.
 * 3 · Tier S: «Glúteo medio + flexores de cadera + tobillo-rodilla» (S-GMED, bloque único). v0.49: la pliometría (antes S-PLIO) queda absorbida por
 *     «Potencia / explosividad» (S-POT, 37_agarre_potencia.gs): un solo estímulo S que cuenta los saltos como parte suya.
 * 4 · v0.44 · El bloque M73 es la CADENA PIE-CADERA (objetivo clave): dedo gordo, tobillo-rodilla, cadera y glúteo medio, isquios (Nordic) y split OH squat unilateral, en cada sesión.
 *     También entra aquí natación y bici como alternativas de endurance desde APP · CONFIG › natacion_bici_desde.
 * APP · CONFIG: plio_paso (20, % que sube cada semana; plio_unidad = semana | mes) · plio_inicio (fecha opcional que sustituye al inicio calculado).
 * Repo público: aquí no hay datos personales ni de salud.
 */
var PLIO_COD_ = /^(W07|W08|M52)$/, PLIO_TXT_ = /PLIOMETR|POGO|BOX JUMP|BROAD JUMP|DEPTH JUMP|SQUAT JUMP|CONTRASTE|FRENCH CONTRAST|SALTOS ASISTIDOS/;
// v0.44 · CADENA PIE-CADERA (objetivo clave de Pablo): cada sesión del bloque M73 cubre cinco partes, de abajo arriba:
//   1 pie (dedo gordo: flexor largo del dedo gordo) · 2 tobillo-rodilla · 3 cadera y glúteo medio (búlgara incluida) · 4 isquios (Nordic, hip extension, curl) · 5 split OH squat unilateral.
// Una cadena de resistencia máxima y movilidad con fuerza desde el dedo gordo hasta la cadera. Dosis eficaz: ≥2 sesiones por semana con 48 h entre ellas (S-GMED).
var M73_ = ['Cadena pie-cadera · glúteo medio, cadera y tobillo-rodilla', 18, '', '🟢 Calidad', 'EXTRA', 'Segundos y reps por lado, carga, lado más débil y cintilla (0–10)'];
// Progresión en ciclos de 3 semanas desde el 30/11/2026 (Pablo 01/12: «las progresiones de cada estímulo son clave»); en cada semana sube UNA variable en todo el bloque:
//   S1 base (patrón y rango, sin carga extra) → S2 carga (kg) → S3 control (pausas y una pierna). El ciclo siguiente repite con +1 escalón si el anterior salió con molestia ≤2/10.
// e[0] = el ejercicio principal de cada parte (versión corta del bloque, antes de la pliometría); el resto completa la parte.
var M73_NIV_ = [
  { v: 'base', sube: 'patrón y rango', P: [
    ['1) Pie · dedo gordo', ['elevación de talones con el dedo gordo cargado (empuja con la base del dedo gordo, rodillas rectas, pausa 2″ arriba, bajada 3″) 3 × 12', 'short foot 2 × 10″', 'toe yoga (dedo gordo solo / cuatro menores solos) 2 × 8']],
    ['2) Tobillo-rodilla', ['rodilla a la pared con pausa 2″ 2 × 10+10', 'elevación de talones con rodilla flexionada (sóleo) 2 × 12', 'tibial anterior contra la pared 2 × 15', 'step-down lento desde cajón bajo 2 × 6+6 (rodilla alineada con el 2.º dedo)']],
    ['3) Cadera y glúteo medio', ['búlgara sin carga, bajada 3″ 2 × 6+6', 'side plank con abducción 2 × 20″ por lado (o monster walk con banda 2 × 10 m)', 'Copenhague con rodilla apoyada 2 × 15″ por lado', 'psoas march con banda 2 × 8+8 (rodilla por encima de la cadera)']],
    ['4) Isquios', ['Nordic asistido (con banda o manos), bajada 4″ 3 × 4–5', 'hip extension en banco a 45° 2 × 10', 'curl con fitball o slider 2 × 8']],
    ['5) Split OH squat unilateral', ['split OH squat con barra vacía o 1 mancuerna ligera sobre la cabeza 3 × 5+5, bajada 3″ y recepción con las piernas «amortiguando» (rodilla delantera sobre el 2.º dedo, tronco vertical)']]] },
  { v: 'carga', sube: 'carga', P: [
    ['1) Pie · dedo gordo', ['elevación de talones con el dedo gordo cargado con 10–15 kg (mancuerna o barra en front rack), pausa 2″ arriba 3 × 10', 'short foot con elevación 2 × 8', 'toe yoga 2 × 10']],
    ['2) Tobillo-rodilla', ['rodilla a la pared con 5–10 kg en la mano 2 × 10+10', 'sóleo (rodilla flexionada) con 10 kg 3 × 12', 'tibial anterior con banda más fuerte 2 × 15', 'step-down desde cajón medio 2 × 6+6']],
    ['3) Cadera y glúteo medio', ['búlgara con 2 mancuernas (≈10–20 kg cada una) 3 × 6+6', 'side plank con abducción y tobillera de 1–2 kg 2 × 25″ por lado', 'Copenhague con la pierna recta 2 × 15″ por lado', 'psoas march con banda más fuerte 3 × 8+8']],
    ['4) Isquios', ['Nordic con menos ayuda (banda más floja) 3 × 5', 'hip extension con disco al pecho 3 × 10', 'curl con fitball o slider 3 × 8']],
    ['5) Split OH squat unilateral', ['split OH squat con barra ligera (≈30–40 % de tu press) o 2 mancuernas sobre la cabeza 3 × 5+5, bajada 3″ y recepción amortiguando']]] },
  { v: 'control', sube: 'control (pausas y una pierna)', P: [
    ['1) Pie · dedo gordo', ['elevación de talón a una pierna con el dedo gordo cargado, bajada 4″ 3 × 8 por pierna', 'short foot a una pierna 2 × 10″', 'toe yoga con carga ligera 2 × 10']],
    ['2) Tobillo-rodilla', ['rodilla a la pared a una pierna 2 × 8+8', 'sóleo a una pierna con pausa 2″ 3 × 8', 'tibial anterior a una pierna 2 × 12', 'step-down desde cajón medio con pausa 2″ abajo 3 × 6+6']],
    ['3) Cadera y glúteo medio', ['búlgara con pausa 2″ abajo y bajada 4″ 3 × 6+6', 'side plank con abducción y pausa 2″ arriba 3 × 8 por lado', 'Copenhague con la pierna recta 3 × 20″ por lado', 'psoas march de pie con pausa 2″ arriba 3 × 10+10']],
    ['4) Isquios', ['Nordic con bajada 5″ y ayuda solo para subir 3 × 5', 'hip extension a una pierna 2 × 8+8', 'curl a una pierna con fitball o slider 2 × 6+6']],
    ['5) Split OH squat unilateral', ['split OH squat con pausa 2″ en el fondo y subida controlada, carga de la semana anterior 3 × 4+4', 'recepción en split: de pie, paso al split con la barra arriba y amortigua 3 × 3+3 (sin salto)']]] }
];
/** Texto del bloque en la semana k (0–2) del ciclo; corto = solo el ejercicio principal de cada parte. Sin lecturas del Sheet. */
function m73Texto_(k, ciclo, corto) {
  var N = M73_NIV_[k];
  return 'CADENA PIE-CADERA · S' + (k + 1) + ' de 3 (sube: ' + N.sube + ') · ciclo ' + ciclo + ' · ' + (corto ? 'versión corta' : '≈' + M73_[1] + '′') + ', sin fallo, de abajo arriba (dedo gordo → cadera):\n' +
    N.P.map(function (p) { return p[0] + ': ' + (corto ? p[1][0] : p[1].join(' + ')); }).join('\n') +
    '\nSi la cintilla molesta (>2/10): búlgara, step-down y split OH squat a cajón (bajas hasta tocarlo, sin pasar de ese rango) y Copenhague con rodilla apoyada. Mínimo 48 h entre sesiones.';
}
M73_[2] = m73Texto_(0, 1, false);
MB_FALLBACK_.M73 = M73_; DS_COMP_.M73 = M73_;
function m73Contenido_(iso, corto) {
  var w = Math.max(0, Math.floor((Date.parse(iso || hoyIso_()) - Date.parse('2026-11-30')) / 6048e5)), k = w % 3, ciclo = Math.floor(w / 3) + 1, op = '';
  try { if (plioFase_(iso || hoyIso_()).fase !== 'normal') op = '\nSplit OH squat (modo operación): carga ligera (barra vacía o mancuerna ligera), respiración continua y sin Valsalva; solo si la clínica ya permite el ejercicio moderado.'; } catch (e) {}
  return m73Texto_(k, ciclo, !!corto) + op + (ciclo > 1 && k === 0 ? '\nCiclo ' + ciclo + ': si el anterior salió con molestia ≤2/10, sube un escalón (+1 kg, +5″ o una banda más fuerte) en una sola variable.' : '');
}
// Progresión de la pliometría tras la operación: el % del mes decide cuánto; el nivel decide qué saltos (de aterrizar a reactivo).
var PLIO_NIV_ = ['Nivel 1 · aterrizar: snap-down 3 × 3 + pogos suaves 2 × 10 + box jump bajo bajando con paso 3 × 3',
  'Nivel 2 · bilateral: box jump medio 3 × 3 + broad jump con pausa 2″ al caer 3 × 3 + pogos 2 × 15',
  'Nivel 3 · unilateral: hops a una pierna en el sitio 3 × 4+4 + skater con pausa 3 × 4+4 + box jump 3 × 3',
  'Nivel 4 · reactivo: depth jump desde cajón bajo (≈30 cm) 3 × 3 + broad jumps encadenados 3 × 3 + hops laterales 3 × 5+5',
  'Nivel 5 · completo: la pliometría de la programación normal (contraste francés incluido)'];
var GMED_RE_ = 'MONSTER WALK|CLAMSHELL|SIDE PLANK (CON )?ABDUC|LATERAL BAND WALK|HIP ABDUC|PSOAS MARCH|HIP FLEXOR|FLEXORES DE CADERA|SPANISH SQUAT|GLUTEO MEDIO|GLUTE MED|NORDIC|HIP EXTENSION|GLUTE.?HAM|NATURAL GHR|LEG CURL|HAMSTRING CURL|CURL (DE )?ISQUIO|SLIDER CURL|BIG TOE|DEDO GORDO|SHORT FOOT|TOE YOGA|HEEL RAISE|ELEVACION(ES)? DE (TALON|TALONES)|CALF RAISE|COPENHAG|BULGAR|SPLIT OH SQUAT|OH SPLIT SQUAT|STEP[- ]?DOWN';
var GMED_INTENS_ = 'Bloque único de ≈18′ «cadena pie-cadera», de abajo arriba y sin fallo: pie (elevación de talones con el dedo gordo cargado, short foot, toe yoga) + tobillo-rodilla (rodilla a la pared, sóleo, tibial, step-down) + cadera y glúteo medio (búlgara, abducción, Copenhague) + isquios (Nordic, hip extension, curl con fitball o slider) + split OH squat unilateral. ≥2 sesiones por semana con 48 h entre ellas. La cintilla manda: a cajón mientras moleste. El calentamiento diario no cuenta.';
var GMED_FUENTE_ = 'Decisión de Pablo (dic. 2026): cadena de resistencia máxima y movilidad con fuerza del dedo gordo a la cadera; Nordic e isquios dentro del bloque. Fredericson 2000 (abductores de cadera y cintilla iliotibial); Lack 2015 (refuerzo de cadera en dolor femoropatelar); Rio 2015 (isometría de cuádriceps y tendón rotuliano, efecto a corto plazo y discutido); Petersen 2011 (Nordic y lesiones de isquios).';
var GMED_INTENS_ANT_ = 'Bloque único de 10–15′: glúteo medio + flexores de cadera + movilidad de tobillo + refuerzo de rodilla, sin fallo. El calentamiento diario no cuenta.';
DOSIS_BASE_.push(
  { id: 'S-GMED', tier: 'S', est: 'Glúteo medio · cadera · tobillo-rodilla', comp: 'Bloque cadena pie-cadera', per: 'Semana', ud: 'exposición', min: 2, opt: 3, tope: 4, umb: 0, medida: 'presente',
    re: GMED_RE_, enMetcon: 0, cods: 'M73', acc: '',
    intens: GMED_INTENS_, fab: 'Sí si un bloque de accesorios de Fabrik trae Nordic, búlgara, elevación de talones, curl o hip extension de isquios, glúteo medio o Spanish squat (no el calentamiento ni un metcon).', fuente: GMED_FUENTE_ }
);

function plioCfg_() { var c = {}; try { c = leerConfig_(); } catch (e) {} var sem = !/^mes/i.test(String(c.plio_unidad || 'semana'));   // v0.56.2 · Pablo 29/12: la subida es por SEMANA (plio_unidad = semana | mes)
  return { paso: Math.max(5, Math.min(100, parseFloat(String(c.plio_paso || '').replace(',', '.')) || 20)) / 100, inicio: celdaIso_(c.plio_inicio) || '', dias: sem ? 7 : 30, ud: sem ? 'semana' : 'mes' }; }
/** Fase de la regla de pliometría para un día: { fase: 'previa' | 'post' | 'normal', pct (0–1), mes, txt }. */
function plioFase_(iso) {
  var c = {}, P = plioCfg_(), F0 = null; try { F0 = opFechas_(); } catch (e) {}
  try { c = opCfg_(); } catch (e) {}
  if (!F0 && !c.d0) return { fase: 'normal', pct: 1, mes: 0, txt: 'sin fecha de operación en APP · CONFIG: pliometría e impacto sin restricción' };   // v0.49 · Pablo 08/12: sin fechas no hay regla de operación
  F0 = F0 || {};
  var d0 = c.d0 || F0.deporte || F0.sudar || c.prevista;
  // v0.56.1 · Pablo 29/12: con plio_inicio ANTES de la operación, la pliometría vuelve desde esa fecha (+paso % cada mes) hasta D0
  if (iso < d0 && !(P.inicio && P.inicio < d0 && iso >= P.inicio)) return { fase: 'previa', pct: 0, mes: 0, txt: 'hasta la operación (' + isoAFecha(d0) + ') no se añade pliometría: va el refuerzo de glúteo medio, cadera y tobillo-rodilla' };
  var F = null; try { F = opFechas_(); } catch (e) {}
  var ini = iso < d0 ? P.inicio : ((P.inicio && P.inicio >= d0 ? P.inicio : '') || (F && F.sudar) || sumarDias(d0, 15));   // sin fecha de la clínica: desde D15 (regla de Pablo 26/12)
  if (iso < ini) return { fase: 'post', pct: 0, mes: 0, txt: 'tras la operación, sin permiso de impacto todavía: solo refuerzo' };
  var mes = Math.floor((Date.parse(iso) - Date.parse(ini)) / (P.dias * 864e5)) + 1, pct = Math.min(1, Math.round(P.paso * mes * 100) / 100);
  return { fase: pct >= 1 ? 'normal' : 'post', pct: pct, mes: mes, ud: P.ud, ini: ini,
    txt: pct >= 1 ? 'pliometría al 100 % (' + P.ud + ' ' + mes + ' desde el ' + isoAFecha(ini) + ')' : P.ud + ' ' + mes + ' desde el ' + isoAFecha(ini) + ': pliometría al ' + Math.round(pct * 100) + ' % del bloque, el resto refuerzo' };
}
function plioEsBloque_(o) {
  if (dsEsFab_(o)) return false;
  var cs = codigosDe_(o['CÓDIGOS']); if (cs.some(function (c) { return /^(R01|R04)$/.test(c); })) return false;   // P1–P4: motor, no se tocan
  return cs.some(function (c) { return PLIO_COD_.test(c); }) || /PLIOMETR/.test(norm(o['TÍTULO'] || '')) || /\+ PLIOMETR/.test(norm(o.CONTENIDO || ''));
}
/** Quita del contenido las partes de pliometría («A) Pliometría…», «+ PLIOMETRÍA: …», contraste). Devuelve { resto, quitado }. */
function plioQuitar_(txt) {
  var partes = String(txt || '').split(/\n\n/), quedan = [], quit = 0;
  partes.forEach(function (p) {
    var n = norm(p), cab = n.split('\n')[0];
    if (/^\+ ?PLIOMETR/.test(n) || (/^[A-J]\) |^\+ /.test(cab) && PLIO_TXT_.test(cab)) || (/^[A-J]\) /.test(cab) && PLIO_TXT_.test(n) && !/SNATCH|JERK|CLEAN|SQUAT \d/.test(cab))) { quit++; return; }
    quedan.push(p);
  });
  return { resto: quedan.join('\n\n'), quitado: quit };
}
/** Aplica la regla a un bloque tuyo con pliometría. Devuelve true si lo cambió. */
function plioAplicar_(o, F, log) {
  var iso = celdaIso_(o.FECHA), cs = codigosDe_(o['CÓDIGOS']), sinPlio = cs.filter(function (c) { return !PLIO_COD_.test(c); });
  if (F.pct >= 1) return false;
  var pura = !sinPlio.filter(function (c) { return c !== 'W10'; }).length || /^PLIOMETR/.test(norm(o['TÍTULO'] || ''));
  if (F.pct <= 0) {   // hasta la operación (o sin impacto): fuera la pliometría, entra el refuerzo
    if (pura) {
      o['TÍTULO'] = 'Refuerzo · ' + M73_[0]; o.CONTENIDO = m73Contenido_(iso) + '\n\nRegistra: ' + M73_[5]; o['CÓDIGOS'] = 'M73'; o.INTENSIDAD = M73_[3]; o.MIN = M73_[1]; o.CANTIDAD = '';
    } else {
      var q = plioQuitar_(o.CONTENIDO);
      o.CONTENIDO = q.resto + '\n\n+ REFUERZO (sustituye a la pliometría):\n' + m73Contenido_(iso);
      o['CÓDIGOS'] = sinPlio.concat(['M73']).join('|'); o.CANTIDAD = '';
    }
    o['POR QUÉ (cursiva)'] = 'Regla 01/12: ' + F.txt + '. ' + String(o['POR QUÉ (cursiva)'] || '');
    o['CIENCIA (técnica · fisiología · biología)'] = String(o['CIENCIA (técnica · fisiología · biología)'] || '') + ' Refuerzo: el glúteo medio débil se asocia a la cintilla iliotibial y su refuerzo mejora el dolor (Fredericson 2000); el refuerzo de cadera ayuda en el dolor de rodilla (Lack 2015); la isometría de cuádriceps alivia el tendón rotuliano a corto plazo (Rio 2015, efecto discutido).';
    log.push('Plio · ' + diaDe_(iso).slice(0, 3).toLowerCase() + ': «' + o['TÍTULO'] + '» → refuerzo (' + (F.fase === 'previa' ? 'hasta la operación' : 'sin impacto') + ')');
    return true;
  }
  // tras la operación: refuerzo primero y pliometría al pct
  var sal = parseFloat(o.CANTIDAD) || 0, min = pura ? (parseFloat(o.MIN) || 12) : Math.max(8, Math.min(20, Math.round((sal || 35) / 4)));   // tiempo de la pliometría: el bloque entero o, si es mixto, su parte (≈4 saltos/min)
  var mRef = Math.max(4, Math.round(min * (1 - F.pct))), mPlio = Math.max(3, min - mRef);
  o.CONTENIDO = '1.º REFUERZO (≈' + mRef + '′): cadena pie-cadera (versión corta)\n' + m73Contenido_(iso, true) +
    '\n\n2.º PLIOMETRÍA AL ' + Math.round(F.pct * 100) + ' % (≈' + mPlio + '′' + (sal ? ', ≈' + Math.round(sal * F.pct) + ' de ' + sal + ' saltos' : '') + '): haz solo ese % de los saltos, contacto corto y aterrizaje estable.\n' + PLIO_NIV_[Math.min(4, Math.max(0, F.mes - 1))] + ' (sustituye a los saltos de abajo si son más exigentes que este nivel).\n\n' + String(o.CONTENIDO || '');
  if (sal) o.CANTIDAD = Math.round(sal * F.pct);
  if (!pura) o.MIN = (parseFloat(o.MIN) || 0) + Math.max(0, mRef + mPlio - min);
  if (cs.indexOf('M73') < 0) o['CÓDIGOS'] = cs.concat(['M73']).join('|');
  o['POR QUÉ (cursiva)'] = 'Regla 01/12 (vuelta tras la operación): ' + F.txt + '. La pliometría gana un 20 % del bloque cada mes; antes, la cadera, el tobillo y la rodilla preparan el aterrizaje. ' + String(o['POR QUÉ (cursiva)'] || '');
  log.push('Plio · ' + diaDe_(iso).slice(0, 3).toLowerCase() + ': «' + o['TÍTULO'] + '» con refuerzo primero y saltos al ' + Math.round(F.pct * 100) + ' %');
  return true;
}

// ---------- dosis: saltos y escalado por fase ----------
var dsValorFilaV042_ = dsValorFila_;
dsValorFila_ = function (D, r) {
  if (D.medida !== 'saltos') return dsValorFilaV042_(D, r);
  var fab = dsEsFab_(r), cs = codigosDe_(r['CÓDIGOS']), tiene = cs.some(function (c) { return PLIO_COD_.test(c); });
  if (!fab && !tiene) return { v: 0, nota: '', conf: 1 };
  if (fab && /PARA LA CLASE/.test(norm(String(r.CONTENIDO || '').slice(0, 60)))) return { v: 0, nota: '', conf: 1 };
  var n = 0; try { n = saltosDe_(r) || 0; } catch (e) {}
  return { v: n, nota: n ? n + ' saltos' : '', conf: 1 };
};
var dsCoberturaV042_ = dsCobertura_;
dsCobertura_ = function (lunes, plan, reg, opts) {
  var cob = dsCoberturaV042_(lunes, plan, reg, opts), F = plioFase_(sumarDias(lunes, 3));
  cob.forEach(function (c) {
    if (c.id !== 'S-PLIO' || F.pct >= 1) return;
    var m = Math.round(c.minBase * F.pct), r1 = function (v) { return m > 0 ? Math.min(1, v / m) : 1; };
    c.min = m; c.pProg = r1(c.prog); c.pHecho = r1(c.hecho); c.pFab = r1(c.fab); c.intens = F.txt.charAt(0).toUpperCase() + F.txt.slice(1) + '. ' + c.intens;
  });
  return cob;
};
// La meta semanal de saltos (APP · METAS, tipo SALTOS / W07) se escala igual: 0 hasta la operación, 20 %, 40 %… después.
var factorMetaV042_ = factorMeta_;
factorMeta_ = function (m, desde, ambito) {
  var cods = String(m['CÓDIGOS'] || m.codigos || ''), saltos = String(m.TIPO || m.tipo || '').toUpperCase() === 'SALTOS' || /\b(W07|W08|M52)\b/.test(cods);
  if (saltos && ambito !== 'Mes') { var F = plioFase_(sumarDias(desde, 3)); if (F.pct < 1) return { f: F.pct, por: F.txt }; }
  return factorMetaV042_(m, desde, ambito);
};

// ---------- generador: aplica la regla y asegura el bloque S de refuerzo ----------
var dosisSemanaV042_ = dosisSemana_;
dosisSemana_ = function (E) {
  var lunes = E.lunes, fin = sumarDias(lunes, 6), cambios = 0;
  try {
    (E.nuevos || []).forEach(function (o) {
      var d = celdaIso_(o.FECHA); if (!d || d < lunes || d > fin || o.ESTADO === 'SIN HUECO' || !plioEsBloque_(o)) return;
      if (plioAplicar_(o, plioFase_(d), E.log)) cambios++;
    });
  } catch (eP) { Logger.log('Regla plio: ' + eP); }
  var out = dosisSemanaV042_(E);
  // S · glúteo medio + cadera + tobillo-rodilla: mínimo 2 bloques por semana (el refuerzo que sustituye a la plio ya cuenta)
  try {
    if (dsActiva_() && !E.EXC) {
      var cat = dsCatalogo_(), D = cat.filter(function (x) { return x.id === 'S-GMED'; })[0];
      if (D) {
        var filas = function () { return dsFilas_(E.plan, lunes, fin).concat(E.nuevos.filter(function (o) { return o.ESTADO !== 'SIN HUECO' && celdaIso_(o.FECHA) >= lunes && celdaIso_(o.FECHA) <= fin; })); };
        var expo = function () { var k = {}; filas().forEach(function (r) { if (dsValorFila_(D, r).v >= 0.5) k[celdaIso_(r.FECHA)] = 1; }); return k; };
        for (var i = 0, ya = expo(); Object.keys(ya).length < D.min && i < 3; i++, ya = expo()) {
          var ev = {}; Object.keys(ya).forEach(function (d0) { ev[d0] = 1; ev[sumarDias(d0, 1)] = 1; ev[sumarDias(d0, -1)] = 1; });   // repartidos, 48 h entre bloques
          var h = dsPoner_(E, 'M73', 'Dosis S · ' + D.est + ': ' + Object.keys(ya).length + ' de ' + D.min + ' bloques esta semana. ' + D.intens + ' Fuente: ' + D.fuente, { completo: true, propio: true, evitar: ev, titulo: 'S · ' + M73_[0], etiqueta: 'dosis S refuerzo' });
          if (!h) { (out.avisos || []).push('S · ' + D.est + ': sin hueco para el bloque de refuerzo'); break; }
          if (h.o && codigosDe_(h.o['CÓDIGOS']).join('|') === 'M73') h.o.CONTENIDO = m73Contenido_(h.iso) + '\n\nRegistra: ' + M73_[5];
          (out.anadidos || []).push({ comp: 'S-GMED', como: 'bloque M73 → ' + diaDe_(h.iso).slice(0, 3).toLowerCase() });
          E.log.push('Dosis S · refuerzo glúteo medio/cadera/tobillo-rodilla → ' + diaDe_(h.iso).slice(0, 3).toLowerCase());
        }
      }
    }
  } catch (eG) { Logger.log('S-GMED: ' + eG); }
  if (cambios) out.plio = plioFase_(sumarDias(lunes, 3));
  return out;
};
var prepararDosisV042_ = prepararDosis_;
prepararDosis_ = function () {
  var c = leerConfig_(), n = 0, def2 = function (k, v, nota) { if (c[k] === undefined) { ponerConfig_(k, v, nota); n++; } };
  if (c.plio_paso === undefined) { ponerConfig_('plio_paso', '20', 'v0.43 · % de protagonismo que gana la pliometría cada mes tras la operación (el resto del bloque es refuerzo)'); n++; }
  if (c.plio_inicio === undefined) { ponerConfig_('plio_inicio', '', 'v0.43 · fecha de inicio de la vuelta de la pliometría (vacío = permiso de impacto de la clínica o D0)'); n++; }
  def2('natacion_bici_desde', "'2027-04-15", 'Desde abril–mayo: plantear natación y bici');   // v0.44 · desde esta fecha el generador puede proponer natación (W05) y bici (W06) como alternativas de endurance
  var msg2 = '';
  try { msg2 = gmedSembrar_(); } catch (eS) { msg2 = 'cadena pie-cadera: ' + eS; }
  return prepararDosisV042_() + (n ? ' · ' + n + ' claves de pliometría' : '') + (msg2 ? ' · ' + msg2 : '');
};

// ---------- v0.44 · siembra de la cadena pie-cadera: MOTOR · DOSIS (si sigue con el texto de fábrica) y APP · CARENCIAS (una fila si no hay ninguna que enlace con S-GMED) ----------
function gmedSembrar_() {
  var out = [], D = DOSIS_BASE_.filter(function (x) { return x.id === 'S-GMED'; })[0];
  try {
    hojaMotorUso_(HOJAS.DOSIS);
    var f = listarHoja_(HOJAS.DOSIS).filter(function (r) { return String(r.ID).trim() === 'S-GMED'; })[0];
    if (f && D) {
      var cambios = {}, ini = String(f['INTENSIDAD MÍNIMA'] || '').trim();
      if (ini === GMED_INTENS_ANT_ || !ini) cambios['INTENSIDAD MÍNIMA'] = D.intens;
      if (String(f.COMPONENTE || '').trim() === 'Bloque de refuerzo') cambios.COMPONENTE = D.comp;
      if (/^Fredericson 2000/.test(String(f.FUENTE || '').trim()) && String(f.FUENTE).indexOf('Petersen') < 0) cambios.FUENTE = D.fuente;
      if (Object.keys(cambios).length) { actualizarFila_(HOJAS.DOSIS, f._fila, cambios); out.push('MOTOR · DOSIS: S-GMED actualizada (' + Object.keys(cambios).length + ' celdas; el mínimo y el óptimo no se tocan)'); }
    }
  } catch (e) { out.push('dosis S-GMED: ' + e); }
  try {
    focoHoja_(); var filas = listar_(HOJAS.CARENCIAS);
    if (filas.length && D && !filas.some(function (r) { return String(r['ESTÍMULO'] || '').split('|').some(function (x) { return x.trim() === D.est; }) || /PIE|CADERA|GL[UÚ]TEO MEDIO/i.test(String(r.CARENCIA || '')); })) {
      var o = { ORDEN: String(filas.length + 1), TIER: 'S', CARENCIA: 'Cadena pie-cadera · dedo gordo, tobillo-rodilla, glúteo medio e isquios', 'ESTÍMULO': D.est, MARCA: '', HOY: 'Cintilla: a cajón mientras moleste',
        'RX 2027': '≥2 sesiones por semana de la cadena (bloque M73) sin molestia ≥3/10', 'ELITE 2028': 'Nordic completo, búlgara y split OH squat con carga estable y sin molestia', ACTIVA: 'Sí', CORTO: 'Cadena pie-cadera' };
      bloqueo_(function () { anadirFila_(HOJAS.CARENCIAS, o); }); out.push('APP · CARENCIAS: fila de la cadena pie-cadera añadida (editable)');
    }
  } catch (e2) { out.push('carencias S-GMED: ' + e2); }
  return out.join(' · ');
}

// ---------- v0.44 · natación y bici como alternativas de endurance (desde APP · CONFIG › natacion_bici_desde, 15/04/2027 por defecto) ----------
EST_BASE.push(
  ['W05', 'Natación Z2 · alternativa de endurance', 'NATACION|SWIM', 'CARRERA', 'AM', 40, '🔵 Z2', '40′ de natación continua en Z2 (RPE 2–3): 200 m de técnica + series largas de 200–400 m con 20″ de pausa, respiración bilateral y brazada larga.', 'Volumen aeróbico sin impacto: cuida tendones y rodilla y suma a la base de endurance.', 'Fisiología: mismo estímulo central que la carrera (gasto cardiaco, mitocondria) con muy poca carga mecánica. Técnica: eficiencia de brazada antes que ritmo.', 'Hombro y dorsal: no la víspera de HSPU, pino o dominadas estrictas pesadas.', 'AERO HOMBRO', 'HOMBRO', 'Metros, tiempo, ritmo por 100 m y FC'],
  ['W06', 'Bici Z2 · alternativa de endurance (carretera o rodillo)', 'BICI Z2|BICICLETA|CICLISMO|ROAD BIKE|RODILLO', 'CARRERA', 'AM', 60, '🔵 Z2', '60′ de bici (carretera llana o rodillo) en Z2 (RPE 2–3), cadencia 85–95 rpm, sin cuestas.', 'Volumen aeróbico sin impacto, alternativa a la carrera Z2 cuando toque cuidar rodilla y tendones.', 'Fisiología: gasto cardiaco y mitocondria con carga excéntrica baja. Biología: recuperación rápida; interfiere poco con la fuerza.', 'Cuádriceps: no antes de sentadilla pesada ni de pliometría.', 'AERO PIERNA', 'PIERNA', 'Minutos, vatios o FC media y rodilla (0–10)']
);
MB_CARRERA_ = /^(W0[1-6]|R0[23]|V01|W40)$/;
var catalogoV044_ = catalogo_;
catalogo_ = function () {
  var out = catalogoV044_(), d = ''; try { d = celdaIso_(leerConfig_().natacion_bici_desde) || '2027-04-15'; } catch (e) { d = '2027-04-15'; }
  if (hoyIso_() < d) { delete out.W05; delete out.W06; }   // hasta esa fecha no se proponen
  return out;
};
