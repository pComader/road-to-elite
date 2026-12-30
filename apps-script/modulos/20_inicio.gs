// ===================== v0.35 · HOJA «INICIO» AUTOMÁTICA (deathnote 29/11: DN-29-01 a 06, 27 y 32) =====================
/**
 * Pestaña «INICIO» (primera del libro) pintada por el servidor:
 *   1 · Día a día  — Día · Turno/hora · Sesión esquematizada · Intensidad a buscar · Objetivo · Claves para exprimirla · Combustible
 *   0 · FOCO · carencias SS/S/A y objetivos 2027–2028: cómo se atacan esta semana (v0.41.2 · 26_foco.gs; sustituye a «objetivos» y «carencias por tier»)
 *   2 · Carga de la semana — % SS y carga sRPE por día y total vs media de 4 semanas
 *   3 · Feedback de la semana — análisis breve de Gemini (o resumen numérico si falla)
 *   4 · Previsión +1 y +2 semanas («previsto»)
 * Cuándo se pinta (Pablo 29/11, con cambio): al aprobar la semana (plan_aprobar), al «Cargar extras» (generar_extras) y al cargar Fabrik.
 * NO en cada cambio de bloque: para eso está «Aprobar día» (dia_aprobar), que recalcula SOLO la fila de ese día y la nutrición del día.
 * Cada día guarda una huella (APP · CONFIG › inicio_huellas_<lunes>); el botón solo sale si el día cambió desde la última aprobación.
 * Claves (DN-29-04): base fija por reglas + INTERFERENCIAS/POR QUÉ del bloque. Estímulos de tier SS/S: SIN Gemini, la celda queda «⟳ Claude»
 *   (Claude las escribe al programar la semana). El resto: Gemini gratis en UNA llamada por semana; si falla, quedan las fijas.
 */
HOJAS.INICIO = 'INICIO';
var INICIO_MARCA_CLAUDE_ = '⟳ Claude';
var INICIO_DESDE_ = '2026-11-30';   // APP · CONFIG › inicio_semanal_desde manda si existe
function inicioDesde_() { var v = ''; try { v = celdaIso_(leerConfig_().inicio_semanal_desde); } catch (e) {} return v || INICIO_DESDE_; }
var INICIO_VISTAZO_FILAS_ = 14;   // v0.61 · filas reservadas por día en «Semana de un vistazo»
/** v0.61 · fórmula de una columna (día k) del vistazo: bloques del día ordenados por turno y orden. Sintaxis inglesa (setFormula). */
function inicioVistazoFormula_(filaLunes, k) {
  var P = "'" + HOJAS.PLAN + "'!", c = function (l) { return P + '$' + l + '$2:$' + l; };
  return '=ARRAYFORMULA(LET(d,TEXT($B$' + filaLunes + '+' + k + ',"dd/mm/yyyy"),f,' + c('B') + ',fx,IF(ISNUMBER(f),TEXT(f,"dd/mm/yyyy"),TRIM(f&"")),' +
    'e,' + c('Q') + ',ti,' + c('I') + ',tu,' + c('D') + ',o,' + c('E') + ',ori,' + c('F') + ',mi,' + c('L') + ',' +
    'ok,(fx=d)*(ti<>"")*(e<>"CANCELADO")*(e<>"NO HACER")*(e<>"OCULTO")>0,' +
    'IFERROR(SORT(FILTER(tu&" · "&IF(ori="FABRIK","Fabrik · ","")&ti&IF(mi<>""," · "&mi&"′",""),ok),FILTER(tu,ok),TRUE,FILTER(o,ok),TRUE),"Descanso")))';
}
function inicioVistazoPintar_(sh, lunes, fLun, fVis) {
  var p = lunes.split('-');
  sh.getRange(fLun, 2).setFormula('=DATE(' + (+p[0]) + ',' + (+p[1]) + ',' + (+p[2]) + ')').setNumberFormat('dd/mm/yyyy');
  sh.getRange(fLun, 3, 1, INICIO_COLS_ - 2).mergeAcross();
  for (var k = 0; k < 7; k++) sh.getRange(fVis, k + 1).setFormula(inicioVistazoFormula_(fLun, k));
  sh.getRange(fVis, 1, INICIO_VISTAZO_FILAS_, 7).setBackground('#ffffff').setFontWeight('normal').setWrap(true).setVerticalAlignment('top')
    .setBorder(true, true, true, true, true, false, '#cccccc', SpreadsheetApp.BorderStyle.SOLID);
  sh.getRange(fVis - 1, 1, 1, 7).setHorizontalAlignment('center');
}
var INICIO_F_DIAS_ = 6, INICIO_COLS_ = 7;   // primera fila de los 7 días (A6) y columnas visibles (A–G); H = ISO del día, I = huella/estado de claves
if (typeof VISIBLES_ !== 'undefined' && VISIBLES_.indexOf(HOJAS.INICIO) < 0) VISIBLES_.unshift(HOJAS.INICIO);
if (typeof SALUD_PERIODOS_ !== 'undefined') SALUD_PERIODOS_.feedbackSemanalDomingo = 168;

// ---------- tiers (BIBLIA: SS > S > A) ----------
/** Palabras → carencia y tier. La BIBLIA manda: Motor, HSPU, RMU = SS; jerk, snatch, pino/HSW, DU+WB/thruster, sandbag, cuerda = S. */
var INICIO_TIER_PALABRAS_ = [
  [/\bHSPU\b|HANDSTAND PUSH|STRICT PRESS|PUSH PRESS|PRESS OH|\bSTOH\b|OH SQUAT|OVERHEAD SQUAT/, 'SS', 'HSPU + OH'],
  [/MUSCLE[- ]?UP|\bRMU\b|\bBMU\b|ANILLAS/, 'SS', 'RMU'],
  [/\bZ[2-8]\b|UMBRAL|VO2|VO₂|\bERG\b|SPRINT|\bRSA\b|\bP[1-4]\b|CARRERA/, 'SS', 'Motor'],
  [/JERK/, 'S', 'Jerk'],
  [/SNATCH/, 'S', 'Snatch'],
  [/PINO|HANDSTAND WALK|\bHSW\b|HANDSTAND/, 'S', 'Pino / HSW'],
  [/DOUBLE UNDER|\bDU\b|WALL BALL|\bWB\b|THRUSTER/, 'S', 'DU + WB / thruster'],
  [/SANDBAG|SLAMBALL|SLAM BALL/, 'S', 'Sandbag'],
  [/ROPE CLIMB|CUERDA|\bROPE\b/, 'S', 'Cuerda']
];
var INICIO_TIER_COD_ = { W17: 'SS', W15: 'SS', W16: 'SS', W31: 'SS', M44: 'SS', M53: 'SS', M55: 'SS', M58: 'SS', W13: 'SS', M30: 'SS', M31: 'SS', M48: 'SS', M49: 'SS',
  W01: 'SS', W02: 'SS', W03: 'SS', W04: 'SS', R01: 'SS', R02: 'SS', R03: 'SS', R04: 'SS', V01: 'SS', W40: 'SS',
  W20: 'S', W23: 'S', W24: 'S', W34: 'S', M17: 'S', M05: 'S', M10: 'S', M11: 'S', M50: 'S', M51: 'S', M52: 'S', M61: 'S', M63: 'S', M68: 'S', W07: 'S',
  W32: 'S', W33: 'S', W25: 'S', W26: 'S', W27: 'S', W28: 'S', M56: 'S', T01: 'S', T02: 'S', T03: 'S', C01: 'S', M57: 'S', M36: 'S', M37: 'S' };
function inicioRangoTier_(t) { return t === 'SS' ? 3 : t === 'S' ? 2 : t === 'A' ? 1 : 0; }
/** Tier de una prioridad de APP · METAS («P2 · HSPU + OH · SS» → SS; «Soporte · unilateral» → ''). */
function inicioTierPrioridad_(p) { var m = String(p || '').match(/·\s*(SS|S|A)\s*$/); return m ? m[1] : ''; }
function inicioMejorTier_(a, b) { return inicioRangoTier_(b) > inicioRangoTier_(a) ? b : a; }
/** Mapa código → tier a partir de APP · METAS (lo que Pablo marca en la hoja manda), con el mapa fijo de reserva. */
function inicioTiersCodigos_(metasLista) {
  var m = {}; Object.keys(INICIO_TIER_COD_).forEach(function (k) { m[k] = INICIO_TIER_COD_[k]; });
  (metasLista || []).forEach(function (x) { var t = inicioTierPrioridad_(x.prioridad || x.PRIORIDAD); if (!t) return;
    codigosDe_(x.codigos || x['CÓDIGOS']).forEach(function (c) { m[c] = inicioMejorTier_(m[c] || '', t); }); });
  return m;
}
/** Tier y carencias de un bloque: por sus códigos y por las palabras de su título y contenido. */
function inicioTierBloque_(r, tiersCod) {
  var t = '', car = [];
  codigosDe_(r['CÓDIGOS']).forEach(function (c) { if (tiersCod[c]) t = inicioMejorTier_(t, tiersCod[c]); });
  var txt = norm((r['TÍTULO'] || '') + ' ' + (r.BLOQUE || '') + ' ' + String(r.CONTENIDO || '').slice(0, 900));
  INICIO_TIER_PALABRAS_.forEach(function (p) { if (p[0].test(txt)) { t = inicioMejorTier_(t, p[1]); if (car.indexOf(p[2]) < 0) car.push(p[2]); } });
  return { tier: t, carencias: car };
}

// ---------- tipo de bloque ----------
function inicioTipo_(r) {
  var c = String(r['CÓDIGOS'] || ''), o = norm(r.ORIGEN), t = norm((r['TÍTULO'] || '') + ' ' + (r.BLOQUE || ''));
  if (o === 'MOVILIDAD' || (/W41|W42/.test(c) && !/W0[1-4]|R0/.test(c) && /WARM/.test(t))) return 'mov';
  if (/Z6/.test(o) || /\b(R01|R04)\b/.test(c)) return 'z68';
  if (/\bR03\b/.test(c) || /\bZ5\b/.test(t)) return 'z5';
  if (/\bR02\b/.test(c) || /\bZ4\b/.test(t)) return 'z4';
  if (/\bW03\b/.test(c) || /\bERG\b/.test(t)) return 'erg';
  if (/\b(W01|W02)\b/.test(c) || (o === 'CARRERA')) return 'z2c';
  if (o === 'TECNICA') return 'tec';
  if (o === 'FABRIK') return 'fab';
  return 'extra';
}
function inicioEsFabrik_(r) { return norm(r.ORIGEN) === 'FABRIK'; }
function inicioNorm1_(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
function inicioPrimeraFrase_(s, max) {
  var t = inicioNorm1_(s), m = t.match(/^(.+?[.!?])(\s|$)/); t = m ? m[1] : t; max = max || 140;
  return t.length > max ? t.slice(0, max - 1).replace(/\s+\S*$/, '') + '…' : t;
}
/** «HSPU ESTRICTO / FACING» → «HSPU estricto / facing» (siglas de hasta 4 letras en mayúsculas). */
function inicioBonito_(s) { return inicioCapital_(String(s || '').split(/(\s+)/).map(function (w, i) { return /^[A-ZÁÉÍÓÚÑ0-9]{2,4}$/.test(w) && /[A-Z]/.test(w) && !/^(DE|LA|EL|EN|Y|O|A)$/.test(w) ? w : w.toLowerCase(); }).join('')); }
function inicioCapital_(s) { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); }

// ---------- DN-29-02 · Fabrik en una línea por parte, con nombres de ejercicio ----------
/** Secciones «C · WEIGHTLIFTING: SQUAT SNATCH», «METCON: TIME CAP 16'», «ACCESSORIES: 8 SETS»… de un bloque de Fabrik. */
function inicioSecciones_(contenido) {
  var sec = [], cur = null;
  String(contenido || '').split('\n').forEach(function (ln) {
    var l = ln.trim(); if (!l) { return; }
    var m = l.match(/^([A-Z](?:\.\d)?)\s*·\s*(.*)$/), mc = l.match(/^(METCON|WOD|ACCESSORIES|ACCESORIOS|SKILLS|GYMNASTICS|STRENGTH|WEIGHTLIFTING)\s*:\s*(.*)$/i);
    if (m) { cur = { letra: m[1], titulo: m[2], lineas: [] }; sec.push(cur); }
    else if (mc) { var met = /^(METCON|WOD)$/i.test(mc[1]); cur = { letra: met ? 'M' : 'X', titulo: met ? 'METCON' : mc[1].toUpperCase(), metcon: met, lineas: mc[2] ? [mc[2]] : [] }; sec.push(cur); }
    else if (cur) cur.lineas.push(l);
    else { cur = { letra: '', titulo: '', lineas: [l] }; sec.push(cur); }
  });
  return sec;
}
var INICIO_PALABRAS_FRASE_ = /\b(PUEDES|PUEDE|QUE|CADA|PARA|CON|LOS|LAS|DEL|ESTE|OJO|AQUI|AQUÍ|SE|TE|ES|SI|NO|DE|LA|EL|UN|UNA|Y|O|EN|POR|HAY|LO|SIN|TU|SU|MAS|MÁS|DEDICA|ENTRE|HASTA|SOLO)\b/i;
function inicioMovimientos_(lineas) {
  var out = [], vistos = {};
  for (var i = 0; i < lineas.length; i++) {
    var l = String(lineas[i]).trim(); if (!l) continue;
    if (/^(EXPLICACI|NOTA|\*|ADAPTATION|INT:|SCL:)/i.test(l)) break;   // lo que sigue es texto explicativo o escalados
    if (/^(REST|DESCANSO|THEN|SET\s*\d|EVERY|EMOM|\d+\s*SETS?|TIME CAP|AMRAP|FOR TIME|\d+\s*ROUNDS?|REPS?|\d+['′"]\s*[:\/])/i.test(l)) { if (!/^\d+['′]\s*:\s*\d/.test(l)) continue; }
    var n = '', m = l.replace(/^[A-Z]\)\s*/, '').replace(/^\d+['′]\s*:\s*/, '').match(/^(?:\d+(?:[.,]\d+)?(?:[\/\-]\d+)*["'′]?\s*(?:\+\s*\d+["'′]?\s*)?(?:X\s*)?(?:M\b|KG\b|CAL(?:ORIES)?\b)?\s*)(.+)$/i);
    if (m) n = m[1]; else if (/^[A-ZÁÉÍÓÚÑ][A-ZÁÉÍÓÚÑ .\-()\/0-9+]+$/.test(l) && l.split(/\s+/).length <= 4 && l.length <= 30 && !INICIO_PALABRAS_FRASE_.test(l)) n = l;
    n = n.replace(/\([^)]*\)/g, '').replace(/^[^A-Za-zÁÉÍÓÚÑ]+/, '').replace(/\s+/g, ' ').trim().toLowerCase();
    if (!/[a-zñ]{3}/.test(n) || n.length > 40 || /^(then|rest|max)\b/.test(n)) continue;
    if (!vistos[n]) { vistos[n] = 1; out.push(n); }
  }
  return out;
}
function inicioPct_(txt) {
  var p = (String(txt || '').match(/(\d{2,3})\s*%/g) || []).map(function (x) { return parseInt(x, 10); }).filter(function (x) { return x >= 20 && x <= 120; });
  if (!p.length) return null; return { min: Math.min.apply(null, p), max: Math.max.apply(null, p) };
}
function inicioFormatoMetcon_(lineas) {
  var f = (lineas[0] || '').replace(/\s+/g, ' ').trim();
  var m = f.match(/(TIME CAP\/AMRAP|TIME CAP|AMRAP|EMOM|FOR TIME|\d+\s*ROUNDS?)\s*(?:OF)?:?\s*(\d+['′"]?)?/i);
  if (!m) return '';
  return (m[1] + (m[2] ? ' ' + m[2] : '')).toLowerCase().replace(/'/g, '′').replace(/\s+/g, ' ');
}
/** Formato de una parte: «cada 90″ ×8», «emom 12′»… */
function inicioFormato_(txt) {
  var t = String(txt || ''), ev = t.match(/EVERY\s*(\d+)\s*(['′"″]?)\s*(?:X\s*(\d+)\s*SETS?)?/i), em = t.match(/EMOM\s*(\d+)\s*['′]?/i), sets = t.match(/(\d+)\s*SETS?/i);
  if (em) return 'emom ' + em[1] + '′';
  if (ev) return 'cada ' + ev[1] + (ev[2] === '"' || ev[2] === '″' ? '″' : '′') + (ev[3] ? ' ×' + ev[3] : '');
  return sets && +sets[1] > 1 ? sets[1] + ' sets' : '';
}
var INICIO_SKIP_SEC_ = /MEJORA|RANGO|ACTIVA|WARM|MOVILIDAD|DINAMICA|ISOMETR/;
/** «Fuerza: squat snatch cada 2′ ×8 75–90 % · Metcon: time cap 16′ run, wall climb, hspu» (sin códigos internos). */
function inicioEsquemaFabrik_(r) {
  var sec = inicioSecciones_(r.CONTENIDO), partes = [], titulo = inicioNorm1_(r['TÍTULO'] || r.BLOQUE).toLowerCase(), metcon = null, hubo = false;
  sec.forEach(function (s, i) {
    var T = norm(s.titulo);
    if (s.metcon) { var mv = inicioMovimientos_(s.lineas), fm = inicioFormatoMetcon_(s.lineas); metcon = 'Metcon: ' + [fm, mv.slice(0, 6).join(', ')].filter(Boolean).join(' · '); hubo = true; return; }
    if (/^[A-Z]\.\d$/.test(s.letra) && !/SKILL|GYMNAST|GIMNAST|ACCESS|ACCESORIO/.test(T)) return;   // C.2, C.3… se suman a su sección C (los skills B.2 cuentan aparte)
    if (INICIO_SKIP_SEC_.test(T) && !/SKILL/.test(T)) return;
    var extra = sec.filter(function (x, j) { return j > i && new RegExp('^' + s.letra + '\\.\\d').test(x.letra); }), bloque = s.lineas.join('\n') + '\n' + extra.map(function (x) { return x.titulo + '\n' + x.lineas.join('\n'); }).join('\n');
    var pc = inicioPct_(bloque), fmt = inicioFormato_(s.titulo + '\n' + bloque), nombre = ((s.titulo.split(':')[1] || '').trim() || (s.lineas[0] || '')).trim();
    if (s.titulo.split(':')[1] && s.lineas[0] && !/\d/.test(s.lineas[0]) && s.lineas[0].length < 24 && /^[A-Z ]+$/.test(s.lineas[0].trim())) nombre += ' ' + s.lineas[0].trim();   // título partido en dos líneas
    if (/G[IY]MNAST|SKILL|ACCESSOR|ACCESORIO/.test(T) || (/^X$/.test(s.letra))) {
      var lab = /SKILL/.test(T) ? 'Skills' : /ACCESS|ACCESORIO/.test(T) ? 'Accesorios' : 'Gimnásticos', mv2 = inicioMovimientos_(s.lineas);
      if (/G[IY]MNAST/.test(T) && s.lineas[0] && !/\d/.test(s.lineas[0]) && s.lineas[0].length < 32) mv2 = [s.lineas[0].toLowerCase()].concat(mv2.slice(0, 2));
      if (mv2.length || fmt) { partes.push(lab + ': ' + [mv2.slice(0, 4).join(', '), fmt].filter(Boolean).join(' · ')); hubo = true; }
      return;
    }
    if (/WEIGHTLIFTING|STRENGTH|FUERZA|OLYMPIC/.test(T) || s.letra === 'C' || s.letra === 'A') {
      var ln = nombre.toLowerCase().replace(/\s+/g, ' ');
      partes.push('Fuerza: ' + [ln, fmt, pc ? (pc.min === pc.max ? pc.max + ' %' : pc.min + '–' + pc.max + ' %') : ''].filter(Boolean).join(' ')); hubo = true; return;
    }
    var mv3 = inicioMovimientos_(s.lineas); if (mv3.length) { partes.push(inicioCapital_(s.titulo.toLowerCase().split(':')[0] || 'bloque') + ': ' + mv3.slice(0, 4).join(', ')); hubo = true; }
  });
  if (metcon) partes.push(metcon);
  if (!hubo) {   // sin estructura A/B/C
    var mv4 = inicioMovimientos_(String(r.CONTENIDO || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean));
    if (!mv4.length && /^[^\d]*$/.test(String(r.CONTENIDO || '').slice(0, 400)) && /,|^Y\b/i.test(titulo)) return 'Continuación del bloque anterior (indicaciones de descanso)';
    partes.unshift(inicioCapital_(titulo) + (mv4.length ? ': ' + mv4.slice(0, 4).join(', ') : ''));
  }
  return partes.join(' · ').replace(/\s+/g, ' ');
}
/** Una línea por bloque: Fabrik con su esquema; los extras con su título y duración. */
function inicioEsquemaBloque_(r) {
  var min = parseFloat(String(r.MIN || '').replace(',', '.')) || 0;
  if (inicioEsFabrik_(r)) return inicioEsquemaFabrik_(r);
  var t = inicioNorm1_(r['TÍTULO'] || r.BLOQUE).replace(/\s*·\s*$/, '');
  return t + (min && !/\d+\s*[′']/.test(t) ? ' (' + min + '′)' : '');
}

// ---------- DN-29-03 · intensidad por regla fija ----------
function inicioRitmos_() {
  var v = null; try { v = typeof v29CfgJson_ === 'function' ? v29CfgJson_('ritmos_zonas') : null; } catch (e) {}
  return v && v.z2 && v.z4 && v.z5 ? v : null;
}
function inicioRitmoDeTexto_(r) { var m = String(r.CONTENIDO || '').match(/(\d:\d{2})\s*\/\s*km/); return m ? m[1] : ''; }
/** Texto de intensidad de un bloque. Devuelve { txt, why } (why = Z6–Z8: por qué va en ese hueco y qué mejora, en cursiva). */
var INICIO_Z68_ = {
  P1: ['Z6 híbrido: potencia aeróbica con fatiga local', 'sube VO₂ y la potencia que sostienes cuando las piernas ya están cargadas.'],
  P2: ['RSA: sprints repetidos con pausas cortas', 'mejora repetir esfuerzos máximos sin caer (recuperación entre sprints).'],
  P3: ['aláctico: velocidad pura con pausa completa', 'sube la potencia máxima y la velocidad sin acumular fatiga.'],
  P4: ['modelado de competición dentro de un metcon', 'entrena los picos por encima del umbral con trabajo controlado, como en una competi.']
};
function inicioProtocoloZ68_(r) {
  var t = norm((r['TÍTULO'] || '') + ' ' + (r.BLOQUE || '') + ' ' + String(r.CONTENIDO || '').slice(0, 200)), m = t.match(/\bP([1-4])\b/);
  if (m) return 'P' + m[1];
  if (/RSA|SPRINT/.test(t)) return 'P2'; if (/ALACT|CONTRASTE|VELOCIDAD/.test(t)) return 'P3'; if (/MODELAD|WOD|COMPETI|LEAGUE/.test(t)) return 'P4';
  return 'P1';
}
function inicioIntensidad_(r, ritmos) {
  var tipo = inicioTipo_(r), txt = '', why = '', rpe = String(r.INTENSIDAD || '').replace(/[^\wÀ-ſ\s\/≈≤≥.,–-]/g, '').trim();
  var rit = ritmos || inicioRitmos_(), de = inicioRitmoDeTexto_(r);
  if (tipo === 'mov') return { txt: 'Suave, sin fatiga', why: '' };
  if (tipo === 'z68') {
    var p = inicioProtocoloZ68_(r), d = INICIO_Z68_[p];
    txt = 'Z6–Z8 · por encima del umbral 2, pausas completas';
    var porque = inicioNorm1_(r['POR QUÉ (cursiva)']);
    why = 'Por qué aquí: ' + (porque ? inicioPrimeraFrase_(porque, 150).replace(/[.\s]+$/, '') : 'va con ≥48 h de la calidad de carrera y del otro P de la semana') + '. Qué mejora: ' + d[0] + ' · ' + d[1];
    return { txt: txt, why: why };
  }
  if (tipo === 'z5') return { txt: 'Z5 · RPE 8–9' + (rit ? ' · ' + rit.z5 + '/km' : de ? ' · ' + de + '/km' : ''), why: '' };
  if (tipo === 'z4') return { txt: 'Z4 umbral · RPE 7' + (rit ? ' · ' + rit.z4 + '/km' : de ? ' · ' + de + '/km' : ''), why: '' };
  if (tipo === 'z2c') return { txt: 'Z2 · RPE 2–3' + (rit ? ' · ' + rit.z2[0] + '–' + rit.z2[1] + '/km' : ''), why: '' };
  if (tipo === 'erg') return { txt: 'Z2 · RPE 2–3 · sin impacto', why: '' };
  if (tipo === 'tec') return { txt: 'RPE ≤6, calidad', why: '' };
  if (tipo === 'fab') {
    var sec = inicioSecciones_(r.CONTENIDO), pc = null, hayMetcon = sec.some(function (s) { return s.metcon; }), hayFuerza = false, skill = /SKILL|ACCESSOR/.test(norm(r['TÍTULO'] || ''));
    sec.forEach(function (s) { if (s.metcon || /^B/.test(s.letra)) return; if (/WEIGHTLIFTING|STRENGTH|FUERZA|OLYMPIC/.test(norm(s.titulo)) || s.letra === 'C') { hayFuerza = true; var q = inicioPct_(s.lineas.join('\n') + ' ' + sec.filter(function (x) { return new RegExp('^' + s.letra + '\\.\\d').test(x.letra); }).map(function (x) { return x.titulo + x.lineas.join('\n'); }).join('\n')); if (q) pc = pc ? { min: Math.min(pc.min, q.min), max: Math.max(pc.max, q.max) } : q; } });
    var partes = [];
    if (pc) partes.push((hayMetcon ? 'Fuerza ' : '') + (pc.min === pc.max ? pc.max : pc.min + '–' + pc.max) + ' % RM');
    else if (hayFuerza) partes.push('Fuerza: carga exigente, sin fallo (RIR ≥1)');
    var rr = String(r.INTENSIDAD || '').match(/RPE\s*([\d≈/–-]+|Z2)/i);
    if (rr) partes.push((hayMetcon || pc ? 'Metcon ' : '') + 'RPE ' + rr[1]);
    if (!partes.length) partes.push('RPE ≤6, calidad');
    if (skill && !rr && !pc) partes = ['RPE ≤6, calidad'];
    return { txt: partes.join(' · '), why: '' };
  }
  // extras sin tipo claro: lo que dice la fila, limpio
  if (/Z2/i.test(rpe)) return { txt: 'Z2 · RPE 2–3', why: '' };
  if (/T[ée]cnic|Calidad/i.test(rpe)) return { txt: 'RPE ≤6, calidad', why: '' };
  return { txt: rpe || 'RPE ≤6, calidad', why: '' };
}

// ---------- DN-29-04 · claves para exprimir la sesión ----------
var INICIO_CLAVE1_ = {
  z68: 'Pausas completas: cada serie al mismo nivel que la primera; si cae la potencia, para.',
  z5: 'Ritmo de vVO₂ constante: la última repetición igual de rápida que la primera; si cae, para.',
  z4: 'Ritmo de umbral estable, respirando controlado; sin salir rápido.',
  z2c: 'Conversación fluida: si no puedes hablar, baja el ritmo.',
  erg: 'Cadencia estable y respiración nasal: Z2 de verdad, sin picos.',
  tec: 'Calidad sobre cantidad: para antes de que la técnica se rompa.',
  fab: 'Reparte el esfuerzo: series y rondas parejas, sin gastarlo todo al principio.',
  extra: 'Dosis breve y limpia: técnica primero, sin buscar fallo.',
  mov: ''
};
/** Dos claves base por sesión: la regla fija del tipo + lo más útil de INTERFERENCIAS / POR QUÉ del bloque. */
function inicioClavesBase_(bloques) {
  var c1 = '', c2 = '';
  var principal = bloques.filter(function (b) { return b.tipo !== 'mov'; })[0]; if (!principal) return [];
  c1 = INICIO_CLAVE1_[principal.tipo] || INICIO_CLAVE1_.extra;
  if (principal.tipo === 'fab') {
    var c = inicioNorm1_(principal.r.CONTENIDO).toLowerCase();
    if (/metcon/.test(c) && /\d+\s*%/.test(c)) c1 = 'Fuerza: sube carga con recepción sólida; el metcon, ritmo sostenible desde la primera ronda.';
    else if (/metcon/.test(c)) c1 = 'Metcon: ritmo sostenible desde la primera ronda y descansos cortos pero planificados.';
    else if (/\d+\s*%/.test(c)) c1 = 'Fuerza: cada serie con recepción sólida y descansos completos; sin fallo.';
  }
  for (var i = 0; i < bloques.length && !c2; i++) {
    var r = bloques[i].r;
    if (bloques[i].tipo === 'mov') continue;
    c2 = inicioPrimeraFrase_(r.INTERFERENCIAS || '', 150) || inicioPrimeraFrase_(r['POR QUÉ (cursiva)'] || '', 150);
  }
  if (!c2) c2 = 'Llega descansado: calienta el patrón antes de subir carga o ritmo.';
  return [c1, c2];
}
function inicioClavesIA_(items) {
  // items: [{k, titulo, esquema, intensidad, base:[c1,c2]}] → { k: [c1,c2] } con UNA llamada a Gemini (gratis); si falla, {}
  var out = {}; if (!items.length || String(leerConfig_().inicio_gemini || 'Sí') === 'No' || typeof geminiLlamar_ !== 'function') return out;
  var lista = items.map(function (x) { return x.k + ' | ' + x.titulo + ' | ' + x.esquema + ' | ' + x.intensidad + ' | base: ' + x.base.join(' / '); }).join('\n');
  var g = null;
  try {
    g = geminiLlamar_('Eres entrenador de CrossFit y HYROX. Para cada sesión de abajo escribe EXACTAMENTE 2 claves breves (máx. 110 caracteres cada una), concretas y accionables, para exprimirla (ritmo, ejecución, descanso, qué cuidar). ' +
      'Parte de la base dada, mejórala sin inventar cargas ni datos que no estén. Responde SOLO un JSON {"clave":["clave 1","clave 2"]} usando las claves k exactas, sin markdown.\n\n' + lista, 900, 0.3);
  } catch (e) { g = { ok: false }; }
  if (!g || !g.ok || !String(g.texto || '').trim()) return out;
  try {
    var t = String(g.texto).replace(/```json|```/g, ''), j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
    Object.keys(j).forEach(function (k) { var a = j[k]; if (a && a.length >= 2 && String(a[0]).trim() && String(a[1]).trim()) out[k] = [String(a[0]).trim().slice(0, 160), String(a[1]).trim().slice(0, 160)]; });
  } catch (e2) { Logger.log('INICIO claves IA: ' + e2); }
  return out;
}

// ---------- combustible ----------
function inicioNutriSemana_(lunes) {
  var out = {};
  try {
    if (typeof nutriSemana_ === 'function') {
      var r = nutriSemana_(lunes) || {}, d = r.dias || r;
      Object.keys(d).forEach(function (k) { if (/^\d{4}-\d{2}-\d{2}$/.test(k) && d[k] && d[k].kcal != null) out[k] = d[k]; });
    }
  } catch (e) { Logger.log('INICIO nutri: ' + e); }
  return out;
}
function inicioCombustibleTxt_(iso, nutri) {
  var n = nutri && nutri[iso];
  if (n) return Math.round(n.kcal) + ' kcal · H ' + Math.round(n.H) + ' g · P ' + Math.round(n.P) + ' g · G ' + Math.round(n.G) + ' g' + (n.tipo ? ' (' + n.tipo + ')' : '');
  try {
    var c = combustibleDia_(iso, pesoKg_()), t = (c.items[0] || {}).t || '', h = (t.match(/Hidratos [^·(]+\(([^)]*)\)/) || [])[0];
    return (c.titulo ? String(c.titulo).split(' · ')[0] + ' · ' : '') + (h ? h.replace(/\s+/g, ' ').trim() : 'hidratos según el día') + ' · hidrátate y recupera';
  } catch (e) { return '—'; }
}

// ---------- carga sRPE ----------
function inicioRpeDe_(r, tipo) {
  var m = String(r.INTENSIDAD || '').match(/RPE\s*[≈~]?\s*(\d+(?:[.,]\d+)?)(?:\s*\/\s*(\d+))?/i);
  if (m) { var a = parseFloat(m[1].replace(',', '.')), b = m[2] ? parseFloat(m[2]) : a; return (a + b) / 2; }
  if (/Z2/i.test(String(r.INTENSIDAD || '')) && tipo !== 'z68') return 3;
  return { mov: 2, z2c: 3, erg: 3, tec: 4.5, z4: 7, z5: 8.5, z68: 9, fab: 6.5, extra: 5 }[tipo] || 5;
}
function inicioMinDe_(r, tipo) {
  var m = parseFloat(String(r.MIN || '').replace(',', '.')); if (m > 0) return m;
  var t = String(r.CONTENIDO || ''), cap = (t.match(/(?:TIME CAP|AMRAP|EMOM)[^\d]{0,12}(\d+)\s*['′]/i) || [])[1];
  if (tipo === 'fab') { var fuerza = /WEIGHTLIFTING|STRENGTH|\d+\s*%/i.test(t), metcon = /METCON/i.test(t); return (fuerza ? 25 : 0) + (metcon ? (cap ? +cap + 3 : 15) : 0) || 15; }
  return 20;
}
/** sRPE (RPE × min, UA) de una semana: lo hecho (registro) manda sobre lo previsto. */
function inicioCargaSemana_(lunes, plan, registro) {
  var fin = sumarDias(lunes, 6), reg = {}, dias = {};
  (registro || []).forEach(function (x) { if (x.ID_PLAN && x.HECHO !== 'No') reg[x.ID_PLAN] = x; });
  (plan || []).forEach(function (r) {
    var d = celdaIso_(r.FECHA); if (!d || d < lunes || d > fin || !/^(PROGRAMADO|BORRADOR)$/.test(r.ESTADO)) return;
    var tipo = inicioTipo_(r), x = reg[r.ID], rpe = x && parseFloat(String(x.RPE || '').replace(',', '.')) > 0 ? parseFloat(String(x.RPE).replace(',', '.')) : inicioRpeDe_(r, tipo),
      min = x && parseFloat(String(x.MIN_REAL || '').replace(',', '.')) > 0 ? parseFloat(String(x.MIN_REAL).replace(',', '.')) : inicioMinDe_(r, tipo);
    var o = dias[d] = dias[d] || { ua: 0, min: 0 }; o.ua += rpe * min; o.min += min;
  });
  var tot = 0, min = 0; Object.keys(dias).forEach(function (k) { tot += dias[k].ua; min += dias[k].min; });
  return { dias: dias, total: Math.round(tot), min: Math.round(min) };
}
function inicioSemaforo_(total, media) {
  if (!(media > 0) || !(total > 0)) return { txt: '— sin referencia', pct: null };
  var p = (total - media) / media, pct = Math.round(p * 100);
  return { pct: pct, txt: (p > 0.15 ? '🔴 ' : p > 0.05 ? '🟡 ' : '🟢 ') + (pct > 0 ? '+' : '') + pct + ' % vs media 4 sem.' + (p > 0.15 ? ' (sube >15 %: vigila la recuperación)' : '') };
}

// ---------- huellas por día (botón «Aprobar día» solo si el día cambió) ----------
function inicioMd5_(s) { return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, s)).slice(0, 12); }
function inicioFilasDia_(plan, iso) {
  return plan.filter(function (r) { return celdaIso_(r.FECHA) === iso && !/^(SUSTITUIDO|OCULTO|PROPUESTA|PROPUESTA · NO HACER|NO HACER|CANCELADO|SIN HUECO)$/.test(r.ESTADO); })
    .sort(function (a, b) { var ta = a.TURNO === 'AM' ? 0 : 1, tb = b.TURNO === 'AM' ? 0 : 1; return ta !== tb ? ta - tb : ordenNum_(a.ORDEN) - ordenNum_(b.ORDEN); });
}
/** Huella del contenido de un día (BORRADOR y PROGRAMADO cuentan igual: aprobar la semana no «cambia» los días). */
function inicioHuellaDia_(plan, iso) {
  return inicioMd5_(inicioFilasDia_(plan, iso).map(function (r) { return [r.ID, r.TURNO, ordenNum_(r.ORDEN), r['TÍTULO'], r.CONTENIDO, r.INTENSIDAD, r.MIN, r['CÓDIGOS']].join('~'); }).join('|'));
}
function inicioHuellasLeer_(lunes) { try { return JSON.parse(String(leerConfig_()['inicio_huellas_' + lunes] || '{}')) || {}; } catch (e) { return {}; } }
/** Lo que necesita la app para el botón «Aprobar día»: días cambiados desde la última aprobación. null si INICIO aún no aplica a esa semana. */
function inicioEstado_(lunes) {
  if (lunes < inicioDesde_()) return null;
  var h = inicioHuellasLeer_(lunes);
  if (!Object.keys(h).length) return { aprobada: false, cambiados: {} };
  var plan = listar_(HOJAS.PLAN), cam = {};
  for (var k = 0; k < 7; k++) { var iso = sumarDias(lunes, k); if (h[iso] !== undefined && h[iso] !== inicioHuellaDia_(plan, iso)) cam[iso] = 1; }
  return { aprobada: true, cambiados: cam };
}

// ---------- una fila de día ----------
function inicioSegs_(t, i) { return { t: String(t), i: !!i }; }
/** Sesiones (AM / PM) de un día con todo lo calculado. */
function inicioSesionesDia_(iso, ctx) {
  var filas = inicioFilasDia_(ctx.plan, iso), out = [];
  ['AM', 'PM'].forEach(function (tu) {
    var bl = filas.filter(function (r) { return (r.TURNO === 'AM' ? 'AM' : 'PM') === tu; }).map(function (r) {
      var tipo = inicioTipo_(r), tr = inicioTierBloque_(r, ctx.tiersCod);
      return { r: r, tipo: tipo, esq: tipo === 'mov' ? 'Warm-up diario' + (r.MIN ? ' (' + r.MIN + '′)' : '') : inicioEsquemaBloque_(r), inten: inicioIntensidad_(r, ctx.ritmos), tier: tr.tier, carencias: tr.carencias };
    });
    if (!bl.length) return;
    var tier = ''; bl.forEach(function (b) { if (b.tipo !== 'mov') tier = inicioMejorTier_(tier, b.tier); });
    var princ = bl.filter(function (b) { return b.tipo !== 'mov'; });
    var cods = {}; bl.forEach(function (b) { codigosDe_(b.r['CÓDIGOS']).forEach(function (c) { cods[c] = 1; }); });
    out.push({ k: tu, bloques: bl, tier: tier, solo_mov: !princ.length, cods: Object.keys(cods),
      titulo: princ.map(function (b) { return inicioNorm1_(b.r['TÍTULO'] || b.r.BLOQUE).slice(0, 40); }).join(' + ') });
  });
  return out;
}
/** Objetivos de una sesión: metas (semana y mes) que cubre, con su tier. */
function inicioObjetivoSesion_(s, ctx) {
  var cods = {}; s.bloques.forEach(function (b) { if (b.tipo !== 'mov') codigosDe_(b.r['CÓDIGOS']).forEach(function (c) { cods[c] = 1; }); });
  var vistos = {}, lista = [];
  ctx.metasTodas.forEach(function (m) {
    if (!codigosDe_(m.codigos).some(function (c) { return cods[c]; })) return;
    var t = inicioTierPrioridad_(m.prioridad), k = m.estimulo; if (vistos[k]) return; vistos[k] = 1;
    lista.push({ t: t, txt: m.estimulo, falta: !m.cubierta });
  });
  lista.sort(function (a, b) { return inicioRangoTier_(b.t) - inicioRangoTier_(a.t) || (b.falta - a.falta); });
  var txt = lista.slice(0, 3).map(function (x) { return '• ' + inicioBonito_(x.txt).replace(/\s*·.*$/, '') + (x.t ? ' (' + x.t + ')' : ''); });
  if (!txt.length) { var b0 = s.bloques.filter(function (b) { return b.tipo !== 'mov'; })[0]; var p = b0 && inicioPrimeraFrase_(b0.r['POR QUÉ (cursiva)'], 110); if (p) txt = ['• ' + p]; }
  return txt;
}
/**
 * Calcula la fila de un día. Devuelve celdas como listas de segmentos {t,i} (i = cursiva) para A–G, el ISO y el estado de claves.
 * opts.ia: tabla ya calculada { 'iso|AM': [c1,c2] } de Gemini (se pide en pintarInicio_, una sola llamada para toda la semana).
 */
function inicioFilaDia_(iso, ctx, opts) {
  opts = opts || {};
  var ses = inicioSesionesDia_(iso, ctx), dn = diaDe_(iso), cabDia = dn + ' ' + isoAFecha(iso).slice(0, 5);
  var hz = (typeof horarioEntreno_ === 'function') ? horarioEntreno_(iso) : null;   // v0.35.1 · horarios por temporada
  var hAM = String((hz && hz.am) || ctx.cfg.hora_am || ctx.cfg.nut_hora_am || '').trim(), hPM = String((hz && hz.pm) || ctx.cfg.hora_pm || ctx.cfg.nut_hora_pm || '').trim();
  var A = [inicioSegs_(cabDia)];
  if (!ses.length) return { iso: iso, cel: [A, [inicioSegs_('—')], [inicioSegs_('Descanso')], [inicioSegs_('—')], [inicioSegs_('Recuperación: sueño, movilidad suave y comida de recuperación')], [inicioSegs_('—')], [inicioSegs_(inicioCombustibleTxt_(iso, ctx.nutri))]], claves: { pend: false, orig: [] }, sesiones: [] };
  var B = [], C = [], D = [], E = [], F = [], pend = false, orig = [];
  ses.forEach(function (s, idx) {
    var et = s.k === 'AM' ? '☀️ AM' : '🌙 PM', hora = s.k === 'AM' ? hAM : hPM, sep = idx ? '\n\n' : '';
    B.push(inicioSegs_(sep + et + (hora ? ' · ' + hora : '')));
    C.push(inicioSegs_(sep + et)); D.push(inicioSegs_(sep + et)); E.push(inicioSegs_(sep + et)); F.push(inicioSegs_(sep + et));
    s.bloques.forEach(function (b) { C.push(inicioSegs_('\n• ' + b.esq));
      D.push(inicioSegs_('\n• ' + b.inten.txt));
      if (b.inten.why) D.push(inicioSegs_('\n   ↳ ' + b.inten.why, true)); });
    E.push(inicioSegs_('\n' + (s.solo_mov ? '• Preparar el cuerpo' : inicioObjetivoSesion_(s, ctx).join('\n') || '• Sesión de apoyo')));
    if (s.solo_mov) { F.push(inicioSegs_('\n—')); orig.push(s.k + ':nada'); return; }
    var base = inicioClavesBase_(s.bloques), ss = s.tier === 'SS' || s.tier === 'S', clave = (opts.ia || {})[iso + '|' + s.k];
    if (ss) {
      pend = true; orig.push(s.k + ':claude');
      F.push(inicioSegs_('\n' + INICIO_MARCA_CLAUDE_ + ' · tier ' + s.tier + ': las escribe Claude al programar la semana\n   base: 1) ' + base[0] + ' 2) ' + base[1]));
    } else if (clave) { orig.push(s.k + ':ia'); F.push(inicioSegs_('\n1) ' + clave[0] + '\n2) ' + clave[1])); }
    else { orig.push(s.k + ':fija'); F.push(inicioSegs_('\n1) ' + base[0] + '\n2) ' + base[1])); }
  });
  return { iso: iso, cel: [A, B, C, D, E, F, [inicioSegs_(inicioCombustibleTxt_(iso, ctx.nutri))]], claves: { pend: pend, cl: pend, orig: orig }, sesiones: ses };
}
function inicioTextoPlano_(segs) { return segs.map(function (s) { return s.t; }).join(''); }
function inicioRico_(segs) {
  var txt = inicioTextoPlano_(segs), b = SpreadsheetApp.newRichTextValue().setText(txt), pos = 0, hay = false;
  var it = SpreadsheetApp.newTextStyle().setItalic(true).build();
  segs.forEach(function (s) { if (s.i && s.t) { b.setTextStyle(pos, pos + s.t.length, it); hay = true; } pos += s.t.length; });
  return b.build();
}

// ---------- contexto y lecturas ----------
function inicioCtx_(lunes) {
  var cfg = leerConfig_(), plan = listar_(HOJAS.PLAN), M = metasDe_(lunes), metasTodas = M.semana.metas.concat(M.mes.metas);
  return { lunes: lunes, cfg: cfg, plan: plan, M: M, metasTodas: metasTodas, tiersCod: inicioTiersCodigos_(metasTodas.map(function (m) { return { prioridad: m.prioridad, codigos: m.codigos }; })),
    ritmos: inicioRitmos_(), nutri: inicioNutriSemana_(lunes) };
}
/** Una sola llamada a Gemini por semana para las sesiones que NO son de tier SS/S. */
function inicioClavesSemanaIA_(ctx, isos) {
  var items = [];
  isos.forEach(function (iso) { inicioSesionesDia_(iso, ctx).forEach(function (s) {
    if (s.solo_mov || s.tier === 'SS' || s.tier === 'S') return;
    var base = inicioClavesBase_(s.bloques);
    items.push({ k: iso + '|' + s.k, titulo: s.titulo, esquema: s.bloques.filter(function (b) { return b.tipo !== 'mov'; }).map(function (b) { return b.esq; }).join(' ; ').slice(0, 220), intensidad: s.bloques.map(function (b) { return b.inten.txt; }).join(' ; ').slice(0, 120), base: base });
  }); });
  return inicioClavesIA_(items);
}

// ---------- bloques 2, 3 y 4 ----------
function inicioFaseCiclo_(lunes) {
  try { var c = fabrikSemana_(lunes).fabrik; c = c && c.ciclo; if (c && c.actual >= 0) { var f = c.fases[c.actual]; return String(f.nombre || '').replace(/\s+/g, ' ').trim() + (c.semana ? ' · semana ' + c.semana + ' de ' + f.semanas : ''); } } catch (e) {}
  return '—';
}
function inicioFaseOp_(lunes) {
  try {
    var op = opSemana_(lunes); if (!op || !op.cfg || !op.cfg.activo) return 'Modo operación inactivo';
    var nom = []; Object.keys(op.dias).sort().forEach(function (iso) { var f = op.dias[iso]; var n = f.clave === 'NORMAL' ? 'Normal' : (f.nombre || f.clave); if (nom.indexOf(n) < 0) nom.push(n); });
    var d0 = op.cfg.d0 || op.cfg.prevista, dif = d0 ? opDif_(d0, lunes) : null;
    return nom.join(' → ') + (d0 ? ' · operación ' + isoAFecha(d0) + (op.cfg.d0 ? '' : ' (prevista)') + (dif != null ? ' · ' + (dif > 0 ? 'faltan ' + dif + ' d desde el lunes' : dif === 0 ? 'D0 el lunes' : 'D+' + (-dif)) : '') : '');
  } catch (e) { return '—'; }
}
function inicioDiasMeta_(m) {
  return (m.dias || []).map(function (x) { var k = (new Date(x.iso + 'T12:00:00Z').getUTCDay() + 6) % 7; return DIAS_CORTO_[k] + ' ' + x.turno; }).filter(function (x, i, a) { return a.indexOf(x) === i; }).join(', ');
}
function inicioCarencias_(ctx) {
  if (ctx.M.dosis) return dsInicioFilas_(ctx.M.dosis.semana);   // v0.39 · dosis eficaz por componente (SS > S > A)
  var filas = [];
  ctx.M.semana.metas.concat(ctx.M.mes.metas.filter(function (m) { return !m.cubierta; })).forEach(function (m) {
    var t = inicioTierPrioridad_(m.prioridad); if (t !== 'SS' && t !== 'S') return;
    var amb = ctx.M.semana.metas.indexOf(m) >= 0 ? 'sem' : 'mes', n = Math.round(m.programado * 10) / 10;
    filas.push({ t: t, car: String(m.prioridad || '').replace(/\s*·\s*(SS|S|A)\s*$/, ''), est: m.estimulo + ' [' + amb + ']', dias: inicioDiasMeta_(m) || '—', est2: (m.cubierta ? '✓ programado ' : '✗ falta · ') + n + '/' + m.meta, cubierta: m.cubierta, orden: m.orden });
  });
  return filas.sort(function (a, b) { return inicioRangoTier_(b.t) - inicioRangoTier_(a.t) || (a.cubierta - b.cubierta) || a.orden - b.orden; }).slice(0, 30);
}
function inicioObjetivos_(ctx) {
  if (ctx.M.dosis) {   // v0.39 · lo que falta de dosis SS primero, luego S
    var S = ctx.M.dosis.semana, f = S.componentes.filter(function (c) { return c.tier !== 'A' && c.pProg < 1; }).sort(function (a, b) { return (a.tier === 'SS' ? 0 : 1) - (b.tier === 'SS' ? 0 : 1) || a.pProg - b.pProg; });
    var o = f.slice(0, 3).map(function (c) { return c.est + ' · ' + c.comp + ' (' + c.prog + '/' + c.min + ' ' + c.ud + ') · ' + c.tier; });
    return o.length ? o : ['% SS ' + Math.round(S.ss.prog * 100) + ' %: dosis completa; mantener la calidad y recuperar bien'];
  }
  var pend = ctx.M.semana.metas.filter(function (m) { return !m.cubierta; }).sort(function (a, b) { return inicioRangoTier_(inicioTierPrioridad_(b.prioridad)) - inicioRangoTier_(inicioTierPrioridad_(a.prioridad)) || a.orden - b.orden; });
  var out = pend.slice(0, 3).map(function (m) { var t = inicioTierPrioridad_(m.prioridad); return m.estimulo + ' (' + Math.round(m.programado * 10) / 10 + '/' + m.meta + ')' + (t ? ' · ' + t : ''); });
  if (out.length < 3) { var men = ctx.M.mes.metas.filter(function (m) { return !m.cubierta && ['SS', 'S'].indexOf(inicioTierPrioridad_(m.prioridad)) >= 0; }).sort(function (a, b) { return a.pProg - b.pProg; });
    men.slice(0, 3 - out.length).forEach(function (m) { out.push(m.estimulo + ' (mes ' + Math.round(m.programado * 10) / 10 + '/' + m.meta + ')'); }); }
  return out.length ? out : ['Semana cubierta: mantener la calidad y recuperar bien'];
}
function inicioCargaBloque_(ctx) {
  var reg = listar_(HOJAS.REGISTRO), semana = inicioCargaSemana_(ctx.lunes, ctx.plan, reg), prev = [];
  for (var k = 1; k <= 4; k++) { var c = inicioCargaSemana_(sumarDias(ctx.lunes, -7 * k), ctx.plan, reg); if (c.total > 0) prev.push(c.total); }
  var media = prev.length ? prev.reduce(function (a, b) { return a + b; }, 0) / prev.length : 0;
  return { semana: semana, media: Math.round(media), sem: inicioSemaforo_(semana.total, media) };
}
function inicioPrevision_(ctx) {
  var out = [], d0 = ''; try { var oc = opCfg_(); d0 = oc.d0 || oc.prevista || ''; } catch (e) {}
  var focos = String(ctx.cfg['biblia_focos_' + ctx.lunes.slice(0, 7)] || ctx.cfg.biblia_focos || '').trim();
  [1, 2].forEach(function (n) {
    var l = sumarDias(ctx.lunes, 7 * n), fin = sumarDias(l, 6), lin = [], fab = ctx.plan.filter(function (r) { var d = celdaIso_(r.FECHA); return d >= l && d <= fin && inicioEsFabrik_(r) && !/^(SUSTITUIDO|OCULTO)$/.test(r.ESTADO); }).length, fsub = null;
    try { fsub = fabrikSemana_(l).fabrik; } catch (e) {}
    lin.push('Fabrik: ' + (fab ? fab + ' bloques ya en el plan' : fsub ? 'subido, aún sin cargar en el plan' : 'aún no subido · previsto'));
    var M = metasDe_(l);
    if (M.dosis) { var Sd = M.dosis.semana, rk = Sd.componentes.filter(function (c) { return c.tier !== 'A' && c.pProg < 1; });
      lin.push('Dosis prevista: ' + dsTexto_(Sd) + (rk.length ? ' · falta: ' + rk.slice(0, 4).map(function (c) { return c.est + ' · ' + c.comp.toLowerCase(); }).join(', ') : ''));
    }
    var pend = M.dosis ? [] : M.mes.metas.filter(function (m) { return !m.cubierta && inicioRangoTier_(inicioTierPrioridad_(m.prioridad)) >= 2; }).sort(function (a, b) { return inicioRangoTier_(inicioTierPrioridad_(b.prioridad)) - inicioRangoTier_(inicioTierPrioridad_(a.prioridad)) || a.pProg - b.pProg; });
    if (!M.dosis) lin.push('Carencias a trabajar (mes · previsto): ' + (pend.slice(0, 4).map(function (m) { return inicioBonito_(m.estimulo) + ' ' + inicioTierPrioridad_(m.prioridad) + ' (falta ' + Math.max(0, Math.round((m.meta - m.programado) * 10) / 10) + ')'; }).join(' · ') || 'mes cubierto'));
    if (focos) lin.push('Foco de la BIBLIA del mes: ' + focos);
    var evs = eventosEntre_(l, fin).map(function (e) { return e.EVENTO + ' (' + String(e.INICIO).slice(0, 5) + ')'; });
    if (evs.length) lin.push('Eventos: ' + evs.join(' · '));
    try { var op = opSemana_(l); if (op && op.enModo) lin.push('Modo operación: ' + inicioFaseOp_(l)); } catch (e) {}
    if (d0) { var dif = opDif_(d0, l);   // días desde el lunes de esa semana hasta la operación
      if (dif >= 7 && dif <= 13) lin.push('⚠ Semana PREVIA a la operación (' + isoAFecha(d0) + '): cierra lo pendiente y llega fresco; nada que arriesgue la fecha');
      else if (dif >= 0 && dif <= 6) lin.push('⚠ Semana de la operación (' + isoAFecha(d0) + '): entra en el modo operación, solo lo autorizado');
      else if (dif < 0 && dif >= -13) lin.push('Modo operación (D+' + (-dif) + ' al empezar la semana): solo lo autorizado por la clínica'); }
    out.push({ etiqueta: 'Semana +' + n + ' · ' + isoAFecha(l).slice(0, 5) + '–' + isoAFecha(fin).slice(0, 5) + ' · PREVISTO', lineas: lin });
  });
  return out;
}

// ---------- feedback de la semana (DN-29-27) ----------
function inicioNum_(v) { var n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isNaN(n) ? 0 : n; }
function inicioDatosFeedback_(lunes) {
  var fin = sumarDias(lunes, 6), enS = function (r) { var d = celdaIso_(r.FECHA); return d && d >= lunes && d <= fin; };
  var plan = listar_(HOJAS.PLAN).filter(function (r) { var d = celdaIso_(r.FECHA); return d >= lunes && d <= fin && r.ESTADO === 'PROGRAMADO'; }), reg = listar_(HOJAS.REGISTRO).filter(enS), car = [], notas = [], chq = [];
  try { car = listar_(HOJAS.CARRERA).filter(enS); } catch (e) {}
  try { notas = listar_(HOJAS.NOTAS).filter(enS); } catch (e) {}
  try { chq = listar_(HOJAS.CHEQUEO).filter(enS); } catch (e) {}
  var Hi = hiMapa_(listar_(HOJAS.REGISTRO)), implicitos = plan.filter(function (r) { return hiImplicito_(r, Hi); });   // v0.45 · pasado sin registro = hecho
  var hechos = reg.filter(function (r) { return r.HECHO === 'Sí' || r.HECHO === 'Parcial'; }).concat(implicitos), no = reg.filter(function (r) { return r.HECHO === 'No'; }), rpes = reg.map(function (r) { return inicioNum_(r.RPE); }).filter(Boolean);
  var carga = inicioCargaSemana_(lunes, listar_(HOJAS.PLAN), listar_(HOJAS.REGISTRO)), M = metasDe_(lunes);
  return { plan: plan, reg: reg, car: car, notas: notas, chq: chq, hechos: hechos, implicitos: implicitos, no: no, rpeMedio: rpes.length ? Math.round(rpes.reduce(function (a, b) { return a + b; }, 0) / rpes.length * 10) / 10 : 0, carga: carga, M: M };
}
/** Resumen numérico sin IA (siempre disponible). */
function inicioResumenNumerico_(lunes, D) {
  var km = D.car.reduce(function (a, r) { return a + inicioNum_(r['DISTANCIA (km)']); }, 0), cub = D.M.dosis ? dsTexto_(D.M.dosis.semana, 'hecho') : Math.round(D.M.semana.pctReal * 100) + ' %';
  var l = ['Hechos: ' + D.hechos.length + ' bloques' + ((D.implicitos || []).length ? ' (' + D.implicitos.length + ' por defecto, sin registro)' : '') + (D.no.length ? ' · ' + D.no.length + ' sin hacer' : '') + ' de ' + D.plan.length + ' programados.'];
  if (D.rpeMedio) l.push('RPE medio ' + D.rpeMedio + ' · carga ' + D.carga.total + ' UA (' + D.carga.min + '′).');
  if (D.car.length) l.push('Carrera: ' + D.car.length + ' sesiones · ' + Math.round(km * 10) / 10 + ' km.');
  l.push('Dosis hecha: ' + cub + '.');
  var cm = D.reg.filter(function (r) { return String(r.FEEDBACK || r.NOTAS || '').trim(); }).slice(0, 3).map(function (r) { return '«' + String(r.FEEDBACK || r.NOTAS).slice(0, 80) + '»'; });
  if (cm.length) l.push('Tus comentarios: ' + cm.join(' · '));
  return l.join(' ');
}
/** Gemini analiza feedback y resultados y deja un texto breve y útil; si falla, el resumen numérico. Guarda en CONFIG y en Motor › INFORMES. */
function inicioFeedbackSemana_(lunes, opts) {
  lunes = lunesDe_(lunes); opts = opts || {};
  var D = inicioDatosFeedback_(lunes), num = inicioResumenNumerico_(lunes, D), texto = '', modelo = 'sin IA', g = null;
  var detalle = D.reg.slice(0, 40).map(function (r) { return [r.FECHA, r.BLOQUE, r.HECHO, r.RPE ? 'RPE ' + r.RPE : '', r.MIN_REAL ? r.MIN_REAL + '′' : '', r.RESULTADO || '', String(r.FEEDBACK || r.NOTAS || '').slice(0, 160)].filter(Boolean).join(' · '); }).join('\n');
  var carr = D.car.slice(0, 10).map(function (r) { return [r.FECHA, r['SESIÓN'], r.TIPO, r['DISTANCIA (km)'] ? r['DISTANCIA (km)'] + ' km' : '', r['RITMO MEDIO (/km)'], r['FC MEDIA'] ? 'FC ' + r['FC MEDIA'] : '', r.RPE ? 'RPE ' + r.RPE : '', String(r.SENSACIONES || '').slice(0, 100)].filter(Boolean).join(' · '); }).join('\n');
  var nb = D.notas.slice(0, 10).map(function (r) { return r.BLOQUE + ': ' + String(r['MIS NOTAS'] || '').slice(0, 120); }).join('\n');
  if (opts.ia !== false && typeof geminiLlamar_ === 'function' && String(leerConfig_().inicio_gemini || 'Sí') !== 'No' && (D.reg.length || D.car.length)) {
    try {
      g = geminiLlamar_('Eres entrenador de CrossFit y HYROX de un atleta RX. Analiza SOLO los datos de su semana (' + isoAFecha(lunes) + ') y escribe un feedback breve, útil y de calidad en español, texto plano sin markdown, máximo 110 palabras, en 3 frases: ' +
        '1) lo mejor de la semana, 2) lo que hay que vigilar (fatiga, bloques no hechos, resultados flojos), 3) un ajuste concreto para la semana que viene. No inventes datos que no estén abajo.\n\n' +
        'RESUMEN NUMÉRICO: ' + num + '\nBLOQUES REGISTRADOS Y FEEDBACK:\n' + (detalle || '—') + '\nCARRERA:\n' + (carr || '—') + '\nNOTAS DE BLOQUE:\n' + (nb || '—'), 700, 0.4);
    } catch (e) { g = { ok: false }; }
  }
  if (g && g.ok && String(g.texto || '').trim()) { texto = String(g.texto).replace(/[*#`]/g, '').replace(/\s*\n\s*/g, ' ').trim(); modelo = g.modelo || 'Gemini'; }
  else { texto = 'Resumen sin IA: ' + num; if (g && !g.ok && typeof geminiPendiente_ === 'function' && !/sin clave/.test(String(g.error || ''))) geminiPendiente_('feedback_semana', lunes); }
  var rec = { t: ahora_(), texto: texto.slice(0, 1500), modelo: modelo };
  MEMO = null;
  ponerConfig_('inicio_feedback_' + lunes, JSON.stringify(rec), 'Feedback semanal (INICIO y Motor › INFORMES)');
  try { var mes = 'semana ' + lunes; if (!listar_(HOJAS.INFORMES).some(function (r) { return String(r.MES) === mes; })) anadirFila_(HOJAS.INFORMES, { FECHA: isoAFecha(hoyIso_()), MES: mes, TEXTO: texto.slice(0, 40000), MODELO: modelo }); } catch (eI) { Logger.log('INFORMES: ' + eI); }
  MEMO = null;
  return rec;
}
function inicioFeedbackLeer_(lunes) { try { return JSON.parse(String(leerConfig_()['inicio_feedback_' + lunes] || 'null')); } catch (e) { return null; } }
/** Domingo 21:30: feedback de la semana en curso → Motor › INFORMES y bloque 3 de INICIO. */
function feedbackSemanalDomingo() { return conSalud_('feedbackSemanalDomingo', function () { var l = lunesDe_(hoyIso_()), r = inicioFeedbackSemana_(l); try { inicioPintarFeedback_(l, r); } catch (e) { Logger.log('INICIO feedback: ' + e); } return r; }); }
function inicioPintarFeedback_(lunes, rec) {
  var sh = miLibro_().getSheetByName(HOJAS.INICIO); if (!sh) return false;
  if (String(leerConfig_().inicio_semana || '') !== lunes) return false;
  var col = sh.getRange(1, 1, Math.max(1, sh.getLastRow()), 1).getValues(), fila = 0;
  for (var i = 0; i < col.length; i++) if (/^3 · FEEDBACK/.test(String(col[i][0]))) { fila = i + 2; break; }
  if (!fila) return false;
  sh.getRange(fila, 1).setValue(inicioFeedbackTexto_(rec, lunes)); return true;
}
function inicioFeedbackTexto_(rec, lunes) { return rec && rec.texto ? rec.texto + '  — ' + (rec.modelo || '') + ' · ' + rec.t : 'Aún sin feedback: se genera el domingo a las 21:30 con lo que hayas registrado esta semana (' + isoAFecha(lunes).slice(0, 5) + ').'; }

// ---------- pintar la hoja ----------
function inicioHoja_() {
  var ss = miLibro_(), sh = ss.getSheetByName(HOJAS.INICIO);
  if (!sh) { sh = ss.insertSheet(HOJAS.INICIO, 0); }
  return sh;
}
function inicioEscribirDia_(sh, fila, f) {
  var plano = f.cel.map(inicioTextoPlano_);
  sh.getRange(fila, 1, 1, INICIO_COLS_).setValues([plano]);
  [3, 4, 5, 6].forEach(function (c) { var segs = f.cel[c - 1]; sh.getRange(fila, c).setRichTextValue(inicioRico_(segs)); });
}
function inicioFormatoDia_(sh, fila0, n) {
  var rg = sh.getRange(fila0, 1, n, INICIO_COLS_);
  rg.setWrap(true).setVerticalAlignment('top').setBorder(true, true, true, true, true, true, '#d0d3d9', SpreadsheetApp.BorderStyle.SOLID);
  sh.getRange(fila0, 1, n, 1).setFontWeight('bold').setBackground('#fff7e0');
  sh.getRange(fila0, 2, n, 1).setBackground('#f4f5f7');
  sh.getRange(fila0, 6, n, 1).setBackground('#eef7ee');
  sh.getRange(fila0, 7, n, 1).setBackground('#fff2e6');
}
/** Pinta la semana completa. forzar=true ignora la comprobación de «revisión sin cambios» (DN-29-32). */
function pintarInicio_(lunes, opts) {
  opts = opts || {}; lunes = lunesDe_(lunes || hoyIso_());
  if (lunes < inicioDesde_() && !opts.forzar) return { ok: true, omitido: 'anterior a ' + inicioDesde_() };
  return conMemo_(function () {
    var ctx = inicioCtx_(lunes), isos = [], huellas = {}, k;
    for (k = 0; k < 7; k++) { isos.push(sumarDias(lunes, k)); huellas[isos[k]] = inicioHuellaDia_(ctx.plan, isos[k]); }
    var F = null; try { F = focoSemana_(lunes); } catch (eF) { Logger.log('INICIO foco: ' + eF); }
    var rev = inicioMd5_(JSON.stringify(huellas) + '|' + JSON.stringify(ctx.metasTodas.map(function (m) { return [m.id, m.programado, m.realizado, m.meta]; })) + '|' + JSON.stringify(ctx.nutri) + '|' + JSON.stringify(F) + '|v2');
    var cfg = ctx.cfg, sh0 = miLibro_().getSheetByName(HOJAS.INICIO);
    if (!opts.forzar && sh0 && String(cfg.inicio_semana || '') === lunes && String(cfg['inicio_rev_' + lunes] || '') === rev) return { ok: true, omitido: 'sin cambios (revisión igual)' };   // DN-29-32
    var ia = {}; if (opts.ia !== false) { try { ia = inicioClavesSemanaIA_(ctx, isos); } catch (e) { Logger.log('INICIO IA: ' + e); } }
    // claves que Claude ya escribió a mano: si el día no cambió, se respetan
    var prev = {}; if (sh0 && String(cfg.inicio_semana || '') === lunes) { try { prev = inicioLeerClavesPrevias_(sh0); } catch (e) {} }
    var sh = inicioHoja_(), Fo = F ? focoInicioFilas_(F) : [], obj = F ? F.pendientes : inicioObjetivos_(ctx), carga = inicioCargaBloque_(ctx), prevn = inicioPrevision_(ctx);
    var fb = inicioFeedbackLeer_(lunes), fbTxt = fb ? inicioFeedbackTexto_(fb, lunes) : (inicioFeedbackLeer_(sumarDias(lunes, -7)) ? 'Semana pasada · ' + inicioFeedbackTexto_(inicioFeedbackLeer_(sumarDias(lunes, -7)), sumarDias(lunes, -7)) : inicioFeedbackTexto_(null, lunes));
    try { sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).breakApart(); } catch (eB) {}
    sh.clear(); sh.setConditionalFormatRules([]);
    var W = INICIO_COLS_, filas = [], tipos = {}, fila = function (r, t) { r = r.slice(0, W); while (r.length < W) r.push(''); filas.push(r); if (t) tipos[filas.length] = t; return filas.length; };
    var fin = sumarDias(lunes, 6);
    fila(['INICIO · SEMANA ' + isoAFecha(lunes).slice(0, 5) + '–' + isoAFecha(fin).slice(0, 5) + ' · S' + numSemana_(lunes), '', '', '', '', '', 'Pintado ' + ahora_()], 'titulo');
    fila(['Semana', isoAFecha(lunes) + ' – ' + isoAFecha(fin), 'Fase del ciclo Fabrik', inicioFaseCiclo_(lunes), 'Modo operación', inicioFaseOp_(lunes), ''], 'info');
    fila(['']);
    // v0.61 · Pablo 27/12: la semana DE UN VISTAZO en horizontal (columnas = días, hacia abajo = bloques). Fórmulas vivas sobre APP · PLAN.
    fila(['SEMANA DE UN VISTAZO'], 'seccion');
    var fVisLun = fila(['Lunes', '', 'Se actualiza sola con lo que haya en el plan (sin cancelados, «no hacer» ni ocultos). Cambia la fecha de la columna B para ver otra semana.'], 'info');
    fila(isos.map(function (iso) { return diaDe_(iso).toUpperCase() + ' ' + isoAFecha(iso).slice(0, 5); }), 'cab');
    var fVis = filas.length + 1; for (k = 0; k < INICIO_VISTAZO_FILAS_; k++) fila([''], 'vis');
    fila(['']);
    // v0.41.2 · FOCO arriba del todo: carencias SS/S/A, objetivos 2027–2028 y cómo se atacan esta semana (lo mismo que la 1.ª opción del menú)
    fila(['FOCO · CARENCIAS Y OBJETIVOS 2027–2028 · cómo se atacan esta semana'], 'seccion');
    var fFocoRes = fila([F ? 'Dosis real hecha en el ciclo, lo que toca esta semana, lo previsto y el avance a 2027 / 2028 (lo pasado sin registro cuenta como hecho)' +
      (F.metasCarrera.length ? '   ·   Carrera 2027: ' + F.metasCarrera.join(' · ') : '') : 'Dosis no disponible'], 'info');
    fila(['Tier', 'Carencia', 'Acumulado en el ciclo', 'Semana en curso', 'Próximas semanas', 'Avance a 2027 / 2028', 'Ciclo'], 'cab');
    var fFoco = [];
    if (!Fo.length) fila(['—', 'Rellena la pestaña ' + HOJAS.CARENCIAS]);
    Fo.forEach(function (x) { fFoco.push(fila(x.cel, x.resto ? 'sub' : x.ok ? 'ok' : 'falta')); });
    var fObj = fila(['Para cerrar la dosis (SS primero)', obj.length ? obj.map(function (x, i) { return (i + 1) + ') ' + x; }).join('\n') : 'Dosis SS y S completa: mantener la calidad y recuperar bien'], 'obj');
    fila(['']);
    // v0.44 · RADAR de carencias justo debajo del FOCO: datos en rango auxiliar (B, D, E) + gráfico de radar si Apps Script lo soporta; si no, barras (SPARKLINE) en F–G
    var Rd = F && F.radar ? F.radar : null, fRad = [], fRadGraf = 0;
    // v0.45 · Pablo 07/12: semana = solo lo PROGRAMADO; mes = lo que llevamos hecho en el mes (lo pasado sin registro cuenta como hecho)
    var Mi = F && F.mes;
    fila(['GRÁFICO DEL MES' + (Mi ? ' · ' + Mi.etiqueta + ' hasta el domingo ' + (Mi.domingo ? isoAFecha(Mi.domingo).slice(0, 5) : '') : '') + ' · capa 1: acumulado hecho · capa 2: hecho + lo ya programado de la semana que falta por hacer (sobre la dosis del mes hasta el domingo)'], 'seccion');
    fila(['Tier', 'Carencia', 'Detalle', 'Acumulado hecho', 'Hecho + semana programada', 'Hecho', 'Con la semana'], 'cab');
    if (!Rd || !Rd.ejes.length) fila(['—', 'Sin dosis disponible: el radar se rellena con la dosis de la semana']);
    else Rd.ejes.forEach(function (e) { fRad.push(fila([e.tier, e.corto, (FOCO_SEM_[e.sem] || '') + ' ' + e.n + (e.mesTxt ? '\nMes: ' + e.mesTxt : ''), e.mes, e.mesProg, '', ''], e.mesProg >= 100 ? 'ok' : 'falta')); });
    if (fRad.length >= 3 && focoRadarSoporta_()) { fRadGraf = filas.length + 1; for (k = 0; k < 18; k++) fila(['']); }
    fila(['']);
    fila(['1 · DÍA A DÍA'], 'seccion');
    fila(['Día', 'Turno / hora', 'Sesión esquematizada', 'Intensidad a buscar', 'Objetivo', 'Claves para exprimirla (2 por sesión)', 'Combustible'], 'cab');
    var filaDias = filas.length + 1, filasDia = [];
    isos.forEach(function (iso) {
      var f = inicioFilaDia_(iso, ctx, { ia: ia }), pv = prev[iso];
      if (pv && f.claves.pend && pv.h === huellas[iso] && pv.cl && pv.txt && pv.txt.indexOf('⟳') < 0) { f.cel[5] = [inicioSegs_(pv.txt)]; f.claves.pend = false; f.claves.respetadas = true; }   // Claude ya las escribió
      f.huella = huellas[iso]; filasDia.push(f); fila(f.cel.map(inicioTextoPlano_).concat([]), 'dia');
    });
    fila(['']);
    fila(['2 · CARGA DE LA SEMANA'], 'seccion');
    if (ctx.M.dosis && !F) fila(['% SS', Math.round(ctx.M.dosis.semana.ss.prog * 100) + ' % programado · ' + Math.round(ctx.M.dosis.semana.ss.hecho * 100) + ' % hecho', dsTexto_(ctx.M.dosis.semana), 'HSPU EXTRA ' + ctx.M.dosis.semana.hspuExtra + '/' + ctx.M.dosis.semana.hspuTope, 'Mes ' + Math.round(ctx.M.dosis.mes.prog * 100) + ' %'], 'total');
    fila(['']);
    fila(['Carga sRPE (RPE × min)', 'UA', 'Min', '', 'Semáforo'], 'cab');
    isos.forEach(function (iso) { var c = carga.semana.dias[iso]; fila([diaDe_(iso), c ? Math.round(c.ua) : 0, c ? Math.round(c.min) : 0]); });
    fila(['TOTAL SEMANA', carga.semana.total, carga.semana.min, 'media 4 sem.: ' + (carga.media || '—'), carga.sem.txt], 'total');
    fila(['']);
    var fFb = fila(['3 · FEEDBACK DE LA SEMANA'], 'seccion'); fila([fbTxt], 'fb');
    fila(['']);
    fila(['4 · PREVISIÓN +1 Y +2 SEMANAS (lo no programado va como «previsto»)'], 'seccion');
    var fPrev = []; prevn.forEach(function (p) { fila([p.etiqueta], 'sub'); fPrev.push(fila([p.lineas.map(function (x) { return '• ' + x; }).join('\n')], 'prev')); });
    if (sh.getMaxRows() < filas.length + 5) sh.insertRowsAfter(sh.getMaxRows(), filas.length + 5 - sh.getMaxRows());
    if (sh.getMaxColumns() < 9) sh.insertColumnsAfter(sh.getMaxColumns(), 9 - sh.getMaxColumns());
    sh.getRange(1, 1, filas.length, W).setValues(filas.map(function (r) { return r.map(celdaSegura_); }));
    // formato por tipo de fila
    var col = { titulo: ['#121212', '#ffffff', 'bold'], seccion: ['#ff7a1a', '#ffffff', 'bold'], cab: ['#2b2b2b', '#ffffff', 'bold'], sub: ['#f4f5f7', '#000000', 'bold'], info: ['#fff7e0', '#000000', 'bold'], total: ['#f4f5f7', '#000000', 'bold'], ok: ['#e0f5e6', '#000000', 'normal'], falta: ['#ffe6d9', '#000000', 'normal'], obj: ['#fff7e0', '#000000', 'normal'], fb: ['#eef4ff', '#000000', 'normal'], prev: ['#f3eefe', '#000000', 'normal'] };
    var bg = [], fc = [], fw = [];
    for (var f = 1; f <= filas.length; f++) { var kk = col[tipos[f]] || ['#ffffff', '#000000', 'normal']; bg.push(new Array(W).fill(kk[0])); fc.push(new Array(W).fill(kk[1])); fw.push(new Array(W).fill(kk[2])); }
    sh.getRange(1, 1, filas.length, W).setBackgrounds(bg).setFontColors(fc).setFontWeights(fw).setVerticalAlignment('top').setWrap(true);
    sh.getRange(1, 1).setFontSize(14).setWrap(false);
    [215, 215, 215, 215, 215, 215, 215].forEach(function (w, j) { sh.setColumnWidth(j + 1, w); });   // v0.61: 7 columnas iguales (una por día en el vistazo)
    try { inicioVistazoPintar_(sh, lunes, fVisLun, fVis); } catch (eV) { Logger.log('INICIO vistazo: ' + eV); }
    sh.getRange(fObj, 2, 1, W - 1).mergeAcross(); sh.getRange(fFb + 1, 1, 1, W).mergeAcross(); sh.getRange(fFocoRes, 1, 1, W).mergeAcross();
    fFoco.forEach(function (r, i) { if (Fo[i].resto) sh.getRange(r, 3, 1, W - 2).mergeAcross(); });
    try { if (fRad.length) focoRadarPintar_(sh, fRad, fRadGraf); } catch (eRd) { Logger.log('INICIO radar: ' + eRd); }
    fPrev.forEach(function (r) { sh.getRange(r, 1, 1, W).mergeAcross(); });
    var alto = function (txt, ancho) { return Math.max(1, String(txt).split('\n').reduce(function (a, l) { return a + Math.ceil((l.length || 1) / ancho); }, 0)) * 16 + 6; };   // las celdas combinadas no se autoajustan
    sh.setRowHeight(fObj, alto((obj.length ? obj : ['x']).map(function (x, i) { return (i + 1) + ') ' + x; }).join('\n'), 150)); sh.setRowHeight(fFb + 1, alto(fbTxt, 190));
    fPrev.forEach(function (r, i) { sh.setRowHeight(r, alto(prevn[i].lineas.map(function (x) { return '• ' + x; }).join('\n'), 190)); });
    // días: rich text (cursiva en el porqué de Z6–Z8), bordes y marcas internas H (ISO) e I (huella y estado de claves)
    filasDia.forEach(function (f, i) {
      var r = filaDias + i; inicioEscribirDia_(sh, r, f);
      sh.getRange(r, 8, 1, 2).setValues([[f.iso, JSON.stringify({ h: f.huella, pend: f.claves.pend, cl: f.claves.cl, o: f.claves.orig })]]);
    });
    inicioFormatoDia_(sh, filaDias, 7);
    sh.getRange(filaDias, 6, 7, 1).setWrap(true);
    sh.setFrozenRows(2); sh.setTabColor('#ff7a1a');
    try { sh.hideColumns(8, 2); } catch (e) {}
    // estado
    MEMO = null;   // la caché de lecturas no debe ocultar claves recién creadas (ponerConfig_ duplicaría la fila)
    ponerConfig_('inicio_semana', lunes, 'Semana que muestra la pestaña INICIO');
    ponerConfig_('inicio_rev_' + lunes, rev, 'Revisión de la semana con la que se pintó INICIO (si no cambia, no se repinta)');
    ponerConfig_('inicio_huellas_' + lunes, JSON.stringify(huellas), 'Huella de cada día en la última aprobación de INICIO (botón «Aprobar día»)');
    try { var ss = miLibro_(); if (ss.getSheets()[0] !== sh) { ss.setActiveSheet(sh); ss.moveActiveSheet(1); } } catch (e) {}
    var pend = filasDia.filter(function (f) { return f.claves.pend; }).map(function (f) { return f.iso; });
    return { ok: true, lunes: lunes, filas: filas.length, claudePendiente: pend, ia: Object.keys(ia).length };
  });
}
/** Lee las claves que hay ahora en INICIO (por día) para no pisar lo que escribió Claude. */
/** v0.41.2 · el bloque FOCO va encima de los días: las filas de los días se buscan por la columna H (ISO), no por posición fija. */
function inicioFilasIso_(sh) {
  var n = Math.min(Math.max(sh.getLastRow(), 1), 200), v = sh.getRange(1, 8, n, 1).getValues(), out = {};
  v.forEach(function (r, i) { var t = String(r[0] || ''); if (/^\d{4}-\d{2}-\d{2}$/.test(t)) out[t] = i + 1; });
  return out;
}
function inicioLeerClavesPrevias_(sh) {
  var pos = inicioFilasIso_(sh), filas = Object.keys(pos).map(function (k) { return pos[k]; }), f0 = filas.length ? Math.min.apply(null, filas) : INICIO_F_DIAS_;
  var out = {}, v = sh.getRange(f0, 1, 7, 9).getValues();
  v.forEach(function (r) { var iso = String(r[7] || ''); if (!iso) return; var j = {}; try { j = JSON.parse(String(r[8] || '{}')); } catch (e) {} out[iso] = { h: j.h, pend: j.pend, cl: j.cl, txt: String(r[5] || '') }; });
  return out;
}
/** Tras aprobar la semana / cargar extras / cargar Fabrik: pinta INICIO sin romper la acción que lo llama. */
function inicioTras_(lunes, forzar) {
  try { var r = pintarInicio_(lunes, { forzar: !!forzar }); return r; } catch (e) { Logger.log('INICIO: ' + e); return { ok: false, error: String(e && e.message || e) }; }
}

// ---------- «Aprobar día»: recalcula SOLO la fila de ese día (DN-29-01 con cambio) ----------
function diaAprobar_(iso) {
  iso = celdaIso_(iso); if (!iso) throw new Error('fecha_no_valida');
  var lunes = lunesDe_(iso), cfg = leerConfig_(), sh = miLibro_().getSheetByName(HOJAS.INICIO);
  if (!sh || String(cfg.inicio_semana || '') !== lunes) { var rp = pintarInicio_(lunes, { forzar: true }); return { ok: true, repintada: true, pintado: rp, iso: iso }; }
  var fila = inicioFilasIso_(sh)[iso] || 0;
  if (!fila) { var rp2 = pintarInicio_(lunes, { forzar: true }); return { ok: true, repintada: true, pintado: rp2, iso: iso }; }
  return conMemo_(function () {
    var ctx = inicioCtx_(lunes), plan = ctx.plan, huella = inicioHuellaDia_(plan, iso), ia = {};
    try { ia = inicioClavesSemanaIA_(ctx, [iso]); } catch (e) { Logger.log('INICIO IA día: ' + e); }
    var f = inicioFilaDia_(iso, ctx, { ia: ia }); f.huella = huella;
    var viejo = {}; try { viejo = JSON.parse(String(sh.getRange(fila, 9).getValue() || '{}')); } catch (eV) {}
    var textoViejo = String(sh.getRange(fila, 6).getValue() || '');
    if (f.claves.pend && viejo.h === huella && viejo.cl && textoViejo && textoViejo.indexOf('⟳') < 0) { f.cel[5] = [inicioSegs_(textoViejo)]; f.claves.pend = false; f.claves.respetadas = true; }   // el día no cambió y Claude ya escribió las claves
    inicioEscribirDia_(sh, fila, f);
    sh.getRange(fila, 8, 1, 2).setValues([[iso, JSON.stringify({ h: huella, pend: f.claves.pend, cl: f.claves.cl, o: f.claves.orig })]]);
    var h = inicioHuellasLeer_(lunes); h[iso] = huella; MEMO = null; ponerConfig_('inicio_huellas_' + lunes, JSON.stringify(h), 'Huella de cada día en la última aprobación de INICIO (botón «Aprobar día»)');
    var nutri = null;
    try { if (typeof nutriRecalcDia_ === 'function') { nutri = nutriRecalcDia_(iso); if (nutri && nutri.kcal != null) sh.getRange(fila, 7).setValue(inicioCombustibleTxt_(iso, (function () { var o = {}; o[iso] = nutri; return o; })())); } } catch (eN) { Logger.log('nutriRecalcDia_: ' + eN); }
    return { ok: true, iso: iso, fila: fila, claudePendiente: f.claves.pend, nutri: nutri };
  });
}
