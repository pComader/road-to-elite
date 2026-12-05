// ===================== v0.43 · PLIOMETRÍA EN S + REFUERZO GLÚTEO MEDIO / CADERA / TOBILLO-RODILLA · decisiones de Pablo del 01/12/2026 =====================
/*
 * 1 · Hasta la operación (D0 = APP · CONFIG › op_fecha, o la prevista): NO se añade pliometría (W07, W08, M52: bloques, partes de
 *     microbloque y relleno de saltos). En su lugar va el REFUERZO de glúteo medio + flexores de cadera + tobillo-rodilla (M73).
 *     Los saltos de Fabrik no se tocan (Fabrik manda) y los P1–P4 (motor) tampoco.
 * 2 · Desde la operación: cada bloque tuyo que lleve pliometría empieza por el refuerzo (glúteo medio-cadera + tobillo-rodilla +
 *     unilateral) y la pliometría gana un 20 % de protagonismo cada mes (mes 1 = 20 % de los saltos y del tiempo del bloque, mes 2 = 40 %…,
 *     mes 5 = 100 %). El mes cuenta desde la fecha en que la clínica deja el impacto (op_fecha_sudar) o, si falta, desde D0.
 *     La meta semanal de saltos y la dosis S de pliometría se escalan con el mismo %.
 * 3 · Tier S: «Pliometría» (S-PLIO, saltos de calidad por semana) y «Glúteo medio + flexores de cadera + tobillo-rodilla» (S-GMED, bloque único).
 * APP · CONFIG: plio_paso (20, % que sube cada mes) · plio_inicio (fecha opcional que sustituye al inicio calculado).
 * Repo público: aquí no hay datos personales ni de salud.
 */
var PLIO_COD_ = /^(W07|W08|M52)$/, PLIO_TXT_ = /PLIOMETR|POGO|BOX JUMP|BROAD JUMP|DEPTH JUMP|SQUAT JUMP|CONTRASTE|FRENCH CONTRAST|SALTOS ASISTIDOS/;
var M73_ = ['Glúteo medio + flexores de cadera + tobillo-rodilla', 12,
  'BLOQUE DE REFUERZO (2 vueltas, sin fallo, ≈12′):\n' +
  '1) Glúteo medio: side plank con abducción de la pierna de arriba 2 × 20″ por lado (o monster walk con banda 2 × 10 m)\n' +
  '2) Flexores de cadera: psoas march con banda en los pies 2 × 8+8 (rodilla por encima de la cadera, tronco quieto)\n' +
  '3) Tobillo: rodilla a la pared 2 × 10+10 con pausa 2″ + elevación de talón excéntrica en escalón (bajada 3″) 2 × 10 por pierna\n' +
  '4) Rodilla: Spanish squat isométrico con banda 3 × 30–45″ (o step-down lento desde cajón bajo 2 × 6+6, rodilla alineada con el 2.º dedo)',
  '🟢 Calidad', 'EXTRA', 'Segundos y reps por lado, lado más débil y cintilla (0–10)'];
var M73_UNI_ = '5) Unilateral: búlgara sin carga o step-up a cajón medio 2 × 6+6 lento (3″ de bajada)';
MB_FALLBACK_.M73 = M73_; DS_COMP_.M73 = M73_;
// Progresión del bloque de refuerzo (Pablo 01/12: «las progresiones de cada estímulo son clave»): ciclos de 3 semanas desde el 30/11/2026;
// S1 base → S2 sube la carga → S3 sube el control (más segundos, una pierna). El ciclo siguiente repite con +1 escalón si el anterior salió con molestia ≤2/10.
var M73_NIV_ = [
  { v: 'base', L: ['1) Glúteo medio: side plank con abducción 2 × 20″ por lado (o monster walk con banda 2 × 10 m)', '2) Flexores de cadera: psoas march con banda 2 × 8+8 (rodilla por encima de la cadera)', '3) Tobillo: rodilla a la pared 2 × 10+10 con pausa 2″ + elevación de talón excéntrica en escalón 2 × 10 por pierna', '4) Rodilla: Spanish squat isométrico con banda 3 × 30″'] },
  { v: 'carga', L: ['1) Glúteo medio: side plank con abducción con tobillera (1–2 kg) 2 × 25″ por lado (o monster walk con banda más fuerte 3 × 10 m)', '2) Flexores de cadera: psoas march con banda más fuerte 3 × 8+8', '3) Tobillo: rodilla a la pared 2 × 10+10 + elevación de talón excéntrica con 10 kg 3 × 10 por pierna', '4) Rodilla: Spanish squat 3 × 45″ + step-down lento desde cajón bajo 2 × 6+6'] },
  { v: 'control', L: ['1) Glúteo medio: side plank con abducción y pausa 2″ arriba 3 × 8 por lado + peso muerto a una pierna sin carga con alcance 2 × 6+6', '2) Flexores de cadera: psoas march de pie con pausa 2″ arriba 3 × 10+10', '3) Tobillo: elevación de talón a una pierna con 15–20 kg 3 × 8 (bajada 3″) + rodilla a la pared con carga ligera 2 × 8+8', '4) Rodilla: Spanish squat 4 × 45″ + step-down desde cajón medio 3 × 6+6 (rodilla alineada con el 2.º dedo)'] }
];
function m73Contenido_(iso, conUni) {
  var w = Math.max(0, Math.floor((Date.parse(iso || hoyIso_()) - Date.parse('2026-11-30')) / 6048e5)), k = w % 3, ciclo = Math.floor(w / 3) + 1, N = M73_NIV_[k];
  return 'BLOQUE DE REFUERZO · S' + (k + 1) + ' de 3 (sube: ' + N.v + ') · ciclo ' + ciclo + ' · 2 vueltas, sin fallo, ≈12′:\n' + N.L.join('\n') + (conUni ? '\n' + M73_UNI_ : '') +
    (ciclo > 1 && k === 0 ? '\nCiclo ' + ciclo + ': si el anterior salió con molestia ≤2/10, sube un escalón (+1 kg, +5″ o una banda más fuerte) en una sola variable.' : '');
}
// Progresión de la pliometría tras la operación: el % del mes decide cuánto; el nivel decide qué saltos (de aterrizar a reactivo).
var PLIO_NIV_ = ['Nivel 1 · aterrizar: snap-down 3 × 3 + pogos suaves 2 × 10 + box jump bajo bajando con paso 3 × 3',
  'Nivel 2 · bilateral: box jump medio 3 × 3 + broad jump con pausa 2″ al caer 3 × 3 + pogos 2 × 15',
  'Nivel 3 · unilateral: hops a una pierna en el sitio 3 × 4+4 + skater con pausa 3 × 4+4 + box jump 3 × 3',
  'Nivel 4 · reactivo: depth jump desde cajón bajo (≈30 cm) 3 × 3 + broad jumps encadenados 3 × 3 + hops laterales 3 × 5+5',
  'Nivel 5 · completo: la pliometría de la programación normal (contraste francés incluido)'];
DOSIS_BASE_.push(
  { id: 'S-PLIO', tier: 'S', est: 'Pliometría', comp: 'Saltos de calidad', per: 'Semana', ud: 'saltos', min: 150, opt: 200, tope: 250, umb: 0, medida: 'saltos', suma: true, cods: 'W07|W08|M52', acc: 'M73',
    intens: '150–200 saltos de calidad por semana (contacto corto, aterrizaje estable; cuentan los del metcon, no los del calentamiento). Hasta la operación: 0 (va el refuerzo). Desde la operación: +20 % cada mes.', fab: 'Sí: saltos del trabajo principal y del metcon de Fabrik.', fuente: 'BIBLIA §10 (01/12/2026); regla de saltos de Pablo (17/11).' },
  { id: 'S-GMED', tier: 'S', est: 'Glúteo medio · cadera · tobillo-rodilla', comp: 'Bloque de refuerzo', per: 'Semana', ud: 'exposición', min: 2, opt: 3, tope: 4, umb: 0, medida: 'presente',
    re: 'MONSTER WALK|CLAMSHELL|SIDE PLANK (CON )?ABDUC|LATERAL BAND WALK|HIP ABDUC|PSOAS MARCH|HIP FLEXOR|FLEXORES DE CADERA|SPANISH SQUAT|GLUTEO MEDIO|GLUTE MED', enMetcon: 0, cods: 'M73', acc: '',
    intens: 'Bloque único de 10–15′: glúteo medio + flexores de cadera + movilidad de tobillo + refuerzo de rodilla, sin fallo. El calentamiento diario no cuenta.', fab: 'Sí si un bloque de accesorios de Fabrik trae glúteo medio, flexores o Spanish squat (no el calentamiento).', fuente: 'Fredericson 2000 (abductores de cadera y cintilla iliotibial); Lack 2015 (refuerzo de cadera en dolor femoropatelar); Rio 2015 (isometría de cuádriceps y tendón rotuliano, efecto a corto plazo y discutido).' }
);

function plioCfg_() { var c = {}; try { c = leerConfig_(); } catch (e) {} return { paso: Math.max(5, Math.min(100, parseFloat(String(c.plio_paso || '').replace(',', '.')) || 20)) / 100, inicio: celdaIso_(c.plio_inicio) || '' }; }
/** Fase de la regla de pliometría para un día: { fase: 'previa' | 'post' | 'normal', pct (0–1), mes, txt }. */
function plioFase_(iso) {
  var c = {}, P = plioCfg_(); try { c = opCfg_(); } catch (e) {}
  var d0 = c.d0 || c.prevista || '2026-12-22';
  if (iso < d0) return { fase: 'previa', pct: 0, mes: 0, txt: 'hasta la operación (' + isoAFecha(d0) + ') no se añade pliometría: va el refuerzo de glúteo medio, cadera y tobillo-rodilla' };
  var F = null; try { F = opFechas_(); } catch (e) {}
  var ini = P.inicio || (F && F.sudar) || d0;
  if (iso < ini) return { fase: 'post', pct: 0, mes: 0, txt: 'tras la operación, sin permiso de impacto todavía: solo refuerzo' };
  var mes = Math.floor((Date.parse(iso) - Date.parse(ini)) / (30 * 864e5)) + 1, pct = Math.min(1, Math.round(P.paso * mes * 100) / 100);
  return { fase: pct >= 1 ? 'normal' : 'post', pct: pct, mes: mes, ini: ini,
    txt: pct >= 1 ? 'pliometría al 100 % (mes ' + mes + ' desde el ' + isoAFecha(ini) + ')' : 'mes ' + mes + ' desde el ' + isoAFecha(ini) + ': pliometría al ' + Math.round(pct * 100) + ' % del bloque, el resto refuerzo' };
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
  o.CONTENIDO = '1.º REFUERZO (≈' + mRef + '′): glúteo medio-cadera + tobillo-rodilla + unilateral\n' + m73Contenido_(iso, true).replace(/^BLOQUE DE REFUERZO[^\n]*\n/, '') +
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
          if (h.o && codigosDe_(h.o['CÓDIGOS']).join('|') === 'M73') h.o.CONTENIDO = m73Contenido_(h.iso, plioFase_(h.iso).fase !== 'previa') + '\n\nRegistra: ' + M73_[5];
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
  var c = leerConfig_(), n = 0;
  if (c.plio_paso === undefined) { ponerConfig_('plio_paso', '20', 'v0.43 · % de protagonismo que gana la pliometría cada mes tras la operación (el resto del bloque es refuerzo)'); n++; }
  if (c.plio_inicio === undefined) { ponerConfig_('plio_inicio', '', 'v0.43 · fecha de inicio de la vuelta de la pliometría (vacío = permiso de impacto de la clínica o D0)'); n++; }
  return prepararDosisV042_() + (n ? ' · ' + n + ' claves de pliometría' : '');
};
