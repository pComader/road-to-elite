// ===================== v0.42 · S NUEVOS: HSW (metros) · FRONT SQUAT (RM + fatiga) · PESO MUERTO · decisiones de Pablo del 01/12/2026 =====================
/*
 * 1 · HSW · volumen y fatiga (W35): dos cálculos que SUMAN metros en la semana (no exposiciones):
 *       S-HSWVOL = metros de HSW totales (mín. 100, óptimo 200) · S-HSWFAT = metros con interferencia (mín. 40, tramos de 10 m ≤1′).
 *     Lee el texto de Fabrik y de tus bloques: «30 M HANDSTAND WALK» × «3 SETS», «EVERY 2'30" X 4 SETS / 20M HSWALK», «EMOM 12' / 2X10 M HSWALK»,
 *     «4–5 × (10 cal + 10 m HSW)». Rango («10–15 m», «4–5 rondas») = el valor bajo. AMRAP sin rondas = 3 rondas estimadas (cuenta al 70 %).
 *     Fatiga = metcon o interferencia, o la misma serie lleva otro movimiento (cal de ergo, DL, HSPU, burpees…).
 * 2 · Front squat (S-FS-RM, S-FS-FAT) y peso muerto (S-DL): la dosis se mide en REPS PESADAS (≥75 % del RM vigente de APP · MARCAS), leyendo
 *     % («(75/80%)» → 80: Fabrik cuenta por arriba, criterio conservador), kg («(100/60 KG)» → 100/RM) o RPE/RIR. El FS en fatiga cuenta reps
 *     de FS dentro del metcon (squat clean 1, thruster 0,5).
 * 3 · Compuerta de carga (Pablo 01/12: «hay que ser conservador; el SNC se sobrecarga rápido y la cadena posterior arrastra molestias hasta 48 h»):
 *     antes de colocar un ciclo S de fuerza se mira la semana de Fabrik:
 *       · día pesado de pierna = FS/BS ≥75 % con ≥6 reps, o clean/squat clean ≥75 % con ≥5 · día pesado de cadena posterior = DL ≥75 % con ≥5,
 *         pulls ≥90 % o trineo/prowler;
 *       · ≥3 días pesados en la semana → no se añade fuerza (la semana cuenta: «Fabrik manda · semana cargada»);
 *       · los días pesados y su víspera/día siguiente (48 h) quedan prohibidos; el DL tampoco va el día ni la víspera del haltero pesado
 *         (las 72 h se puntúan en la colocación);
 *       · tope semanal de reps pesadas: FS+BS ≥30 o DL ≥15 de Fabrik → no se añade;
 *       · si esa semana ya va una progresión de fuerza base de pierna o bisagra (FB01–FB04), tampoco (una sola dosis pesada extra de pierna).
 *     Los tres ciclos son de la misma familia («fuerza»): nunca van dos a la vez.
 * Repo público: aquí no hay datos personales; las marcas se leen del Sheet.
 */
var HSW_RE_ = /HSW|HS ?WALK|HANDSTAND WALK|HSWALK/, HSW_NO_ = /PIRUETA|PIROUETTE|HOLD\b|PINO ESTATICO|SKILL PRACTICE/;
var DSX_OTRO_ = /\bCAL\b|CALORI|ECHO|BIKE|\bROW\b|SKI|BURPEE|DEADLIFT|SQUAT|THRUSTER|WALL ?BALL|\bRUN\b|CARRERA|HSPU|HANDSTAND PUSH|DEVIL|FARMER|SNATCH|CLEAN|T2B|TOES|PULL[- ]?UP|C2B|DU\b|DOUBLE UNDER|FATIGA|FATIGUE|INTERFER/;
var DSX_FIN_ = /^(\+ ?COMPLEMENTO|REGISTRA|AUTORREGULACI|KPI|POR QUE|SE CORTA|REGLA)/;
var DSX_LIFT_ = {
  FS: { re: /FRONT SQUAT|SENTADILLA (FRONTAL|DELANTERA)/, no: /\bISO(METRIC[OA]?)?\b|\bDB\b|\bKB\b|GOMAS?|BANDS?|PVC|SLOW|AIR SQUAT/, rm: 'FRONT SQUAT', cods: /^(FB01|M70)$/ },
  BS: { re: /BACK SQUAT|SENTADILLA TRASERA/, no: /\bISO(METRIC[OA]?)?\b|AIR SQUAT/, rm: 'BACK SQUAT', cods: /^FB02$/ },
  DL: { re: /\bDEADLIFT\b|PESO MUERTO/, no: /SNATCH[- ]?GRIP|AGARRE (DE )?SNATCH|ROMANIAN|\bRDL\b|\bKB\b|\bDB\b|SINGLE[- ]ARM|SUITCASE|SINGLE[- ]LEG|STIFF|CLEAN DEADLIFT|SUMO DEADLIFT HIGH PULL/, rm: 'DEADLIFT', cods: /^(FB03|M72)$/ },
  CL: { re: /SQUAT CLEAN|POWER CLEAN|\bCLEAN\b(?! (PULL|DEADLIFT))/, no: /\bDB\b|\bKB\b|HIGH HANG|DUAL|SANDBAG/, rm: 'CLEAN', cods: /^$/ },
  PULL: { re: /(SNATCH|CLEAN) PULL/, no: /SEGMENT|^$/, rm: 'SNATCH', cods: /^$/ }
};
var DSX_RM_ = null;
function dsxRm_(mov) {
  if (!DSX_RM_) { DSX_RM_ = {}; try { var v = marcasVigentes_(listar_(HOJAS.MARCAS)); Object.keys(v).forEach(function (k) { DSX_RM_[k] = v[k].kg; }); } catch (e) {} }
  return DSX_RM_[normMov_(mov)] || 0;
}
function dsxNum_(s) { return parseFloat(String(s).replace(',', '.')); }
/** Quita etiquetas de estación al principio («A) », «B) KPI: », «MIN 1: », «IMPAR: »). */
function dsxSinEtiqueta_(t) { var a; do { a = t; t = t.replace(/^([A-Z]\)|\d+\)|KPI\s*:|MIN(UTO)?\s*\d+\s*:|ODD\s*:|EVEN\s*:|IMPAR\s*:|PAR\s*:)\s*/, ''); } while (t !== a); return t; }
/** Multiplicador de una línea de cabecera de series (null si no lo es). «4–5 RONDAS» → 4 · «EVERY 3' X 4 SETS» → 4 · «EMOM 12'» → {emom: 12}. */
function dsxMult_(t) {
  var m = t.match(/^(\d+)(?:\s*[-–\/]\s*\d+)?\s*(SETS|ROUNDS|RONDAS|SERIES|RDS|VUELTAS)\b/) || t.match(/\bX\s*(\d+)\s*(SETS|SERIES|RONDAS|ROUNDS)\b/) || t.match(/^(\d+)\s*ROUNDS? OF/);
  if (m) return { n: +m[1] };
  var e = t.match(/\bEMOM\s*(\d+)/); if (e) return { n: +e[1], emom: true };
  if (/\bAMRAP\b/.test(t)) return { n: 3, est: true };
  return null;
}
function dsxEsCabecera_(t) { return /^[A-Z](\.\d)?\s*·/.test(t) || /^METCON\b/.test(t) || /^(CICLO S|PROGRESI[OÓ]N|DOSIS( SS)?\s*·|FUERZA BASE)\b/.test(t); }
/** Líneas útiles de una fila: Fabrik sin calentamiento/activación ni versiones escaladas; las tuyas hasta «Registra / Complemento / KPI». */
function dsxLineas_(r) {
  var fab = dsEsFab_(r), L = fab ? [norm(r['TÍTULO'] || '')].concat(fbLineasUtiles_(r.CONTENIDO)) : [norm(r['TÍTULO'] || '')].concat(String(r.CONTENIDO || '').split('\n').map(norm));
  var out = [], fuera = false, fin = false;
  L.forEach(function (l) {
    var t = String(l || '').replace(/[–—]/g, '-').trim(); if (!t || fin) return;
    if (!fab && DSX_FIN_.test(t)) { fin = true; return; }
    if (/^(ADAPTACI|ADAPTATION|INT\s*:|SCL\s*:|SCALED|ESCALAD)/.test(t)) { fuera = true; return; }
    if (/^OPCI[OÓ]N INDIVIDUAL|^INDIVIDUAL/.test(t) || dsxEsCabecera_(t)) fuera = false;
    if (!fuera) out.push(t);
  });
  return out;
}
/** Secciones de una lista de líneas: cada una con su multiplicador y sus líneas. */
function dsxSecciones_(L) {
  var S = [], cur = { mult: 1, est: false, emom: false, lineas: [] };
  var cerrar = function () { if (cur.lineas.length) S.push(cur); };
  L.forEach(function (t) {
    if (dsxEsCabecera_(t)) { cerrar(); cur = { mult: 1, est: false, emom: false, lineas: [], cab: t }; return; }
    var m = dsxMult_(t);
    if (m && !/\d+\s*(M|METER|METROS?)\b/.test(t)) { cerrar(); cur = { mult: m.n, est: !!m.est, emom: !!m.emom, lineas: [], cab: t }; return; }
    cur.lineas.push(t);
  });
  cerrar();
  S.forEach(function (s) {   // EMOM: los minutos se reparten entre las estaciones (líneas con cifra o MAX)
    if (!s.emom) return; var k = s.lineas.filter(function (t) { return /^(\d|MAX|MIN|MINUTO|ODD|EVEN|IMPAR|PAR)/.test(t) || HSW_RE_.test(t); }).length;
    s.mult = Math.max(1, Math.floor(s.mult / Math.max(1, k)));
  });
  return S;
}

// ---------- HSW ----------
function dsxMetrosLinea_(t) {
  if (!HSW_RE_.test(t) || HSW_NO_.test(t)) return null;
  t = t.replace(/\bEMOM\s*\d+(?:\s*-\s*\d+)?\s*['′]?\s*:?/, '');
  var xy = t.match(/(\d+)\s*[X×]\s*(\d+(?:[.,]\d+)?)\s*(M|METER|METERS|METROS?)\b/), rg = t.match(/(\d+(?:[.,]\d+)?)\s*-\s*\d+(?:[.,]\d+)?\s*(M|METER|METERS|METROS?)\b/), uno = t.match(/(\d+(?:[.,]\d+)?)\s*(M|METER|METERS|METROS?)\b/);
  if (xy && t.indexOf(xy[0]) < (uno ? t.indexOf(uno[0]) + 1 : 1e9)) return { m: (+xy[1]) * dsxNum_(xy[2]) };
  if (rg) return { m: dsxNum_(rg[1]) };
  if (uno) return { m: dsxNum_(uno[1]) };
  if (/\bMAX\b/.test(t)) return { m: 10, est: true };
  return { m: 0 };
}
/** Metros de HSW de una fila: { tot, fat, est }. */
function dsxHswFila_(r) {
  var L = dsxLineas_(r), fab = dsEsFab_(r), filaFat = dsFatiga_(r), tot = 0, fat = 0, est = false;
  dsxSecciones_(L).forEach(function (s) {
    var hay = s.lineas.some(function (t) { return HSW_RE_.test(t); }); if (!hay) return;
    var otro = fab && (s.lineas.some(function (t) { return !HSW_RE_.test(t) && DSX_OTRO_.test(t); }) || DSX_OTRO_.test(s.cab || '') && !HSW_RE_.test(s.cab || ''));
    s.lineas.forEach(function (t0) {
      var t = dsxSinEtiqueta_(t0), mult = s.mult, inl = t.match(/^(\d+)(?:\s*-\s*\d+)?\s*[X×]\s*\(/), em = t.match(/\bEMOM\s*(\d+)/);
      if (inl) mult = +inl[1]; else if (em) mult = +em[1];
      var piezas = t.replace(/^\d+(?:\s*-\s*\d+)?\s*[X×]\s*\(/, '').split(/\s\+\s/);
      piezas.forEach(function (pz, j) {
        var x = dsxMetrosLinea_(pz); if (!x || !x.m) return;
        var enLinea = piezas.some(function (q, k) { return k !== j && DSX_OTRO_.test(q) && !HSW_RE_.test(q); }) || DSX_OTRO_.test(pz.replace(HSW_RE_, ''));
        var m = x.m * mult; tot += m; if (filaFat || otro || enLinea) fat += m; if (x.est || s.est) est = true;
      });
    });
  });
  if (!tot && !dsEsFab_(r) && codigosDe_(r['CÓDIGOS']).indexOf('W35') >= 0) { tot = 100; fat = 40; est = true; }   // bloque W35 sin cifras: dosis tipo
  var k = est ? 0.7 : 1;
  return { tot: Math.round(tot * k), fat: Math.round(fat * k), est: est };
}

// ---------- fuerza: reps pesadas ----------
/** Entradas {reps, pct} de un levantamiento en una fila. liftCtx = bloque tuyo de ese levantamiento (cada línea con «series × reps» cuenta). */
function dsxCargaFila_(r, L0, liftCtx) {
  var L = dsxLineas_(r), rm = dsxRm_(L0.rm), out = [];
  var pctDe = function (t) {
    var p = t.match(/(\d{2,3})(?:\s*\/\s*(\d{2,3}))?\s*%/); if (p) return Math.max(+p[1], +(p[2] || 0));
    var kg = t.match(/\(?(\d{2,3}(?:[.,]5)?)\s*\/\s*\d{2,3}(?:[.,]5)?\s*(KG)?\)/); if (kg && rm && (kg[2] || +kg[1] >= 40)) return Math.round(dsxNum_(kg[1]) / rm * 100);
    var rpe = t.match(/RPE\s*(\d+(?:[.,]5)?)/); if (rpe) { var v = dsxNum_(rpe[1]); return v >= 9 ? 88 : v >= 8 ? 82 : v >= 7 ? 76 : 70; }
    var rir = t.match(/RIR\s*(\d)/); if (rir) return +rir[1] <= 1 ? 85 : +rir[1] === 2 ? 80 : 75;
    if (/PESO (DEL )?BACK SQUAT/.test(t)) return 90;   // v0.49.8 · «1 FRONT SQUAT (PESO BACK SQUAT)»: el FS con el kilo del BS ≈ 90 % del FS
    if (/\bHEAVY\b|\bPESAD[OA]S?\b|\bHEAVIEST\b/.test(t)) return 80;   // v0.49.8 · «5 HEAVY DEADLIFT» (Gabi) sin % = pesado (≈80 %)
    return null;
  };
  dsxSecciones_(L).forEach(function (s) {
    var pend = [];
    s.lineas.forEach(function (t) {
      var piezas = t.split(/\s\+\s|\s·\s/), propia = false;
      piezas.forEach(function (pz) {
        pz = dsxSinEtiqueta_(pz.trim());
        if (liftCtx && (/ENTRE SERIES|\bSI EL\b|APUNTA|CICLO SIGUIENTE/.test(pz) || /\bSI\b|CORTA LA SERIE|MISMA REGLA/.test(pz) && !/\d\s*[X×]\s*\d|SINGLE/.test(pz))) return;
        var esLift = liftCtx ? /(\d+\s*[X×]\s*\d+|SINGLE|\bTOP\b)/.test(pz) && !/\bCAL\b|\d\s*M\b/.test(pz) : (L0.re.test(pz) && !L0.no.test(pz));
        if (!esLift) return; propia = true;
        var setsN = (pz.match(/^SETS?\s*([\d\/]+)\s*:/) || [])[1], body = pz.replace(/^SETS?\s*[\d\/]+\s*:\s*/, '').replace(/^(FRONT SQUAT|PESO MUERTO|DEADLIFT)\s+/, '');
        var xy = body.match(/(\d+)(?:\s*-\s*\d+)?\s*[X×]\s*(\d+)/), uno = body.match(/^(\d+)\b/), reps = 0;
        if (xy) reps = (+xy[1]) * (+xy[2]);
        else if (/SINGLE|\bTOP\b/.test(body)) reps = 1;
        else if (uno) reps = (+uno[1]) * (setsN ? setsN.split('/').length : s.mult);
        else if (/\bMAX\b/.test(body)) reps = 5 * s.mult;
        var p = pctDe(pz) || pctDe(t); var e = { reps: reps, pct: p, est: s.est || /\bMAX\b/.test(body) }; out.push(e); if (p == null) pend.push(e);
      });
      if (!propia && /%|PESO (DEL )?BACK SQUAT/.test(t)) { var p2 = pctDe(t); if (p2 != null && pend.length) { pend.forEach(function (e) { e.pct = p2; }); pend = []; } }
    });
  });
  return out;
}
function dsxPesadas_(entradas, umb) { return entradas.reduce(function (a, e) { return a + (e.pct != null && e.pct >= umb ? e.reps * (e.est ? 0.7 : 1) : 0); }, 0); }

// ---------- catálogo: dosis nuevas ----------
DOSIS_BASE_.push(
  { id: 'S-HSWVOL', tier: 'S', est: 'HSW · volumen y fatiga', comp: 'Metros de HSW (total)', per: 'Semana', ud: 'm', min: 100, opt: 200, tope: 250, umb: 0, medida: 'hswM', suma: true, cods: 'W35|W32', acc: 'M56',
    intens: '≥100 m por semana (200 m en semana de acumulación), respirando en cada tramo; cuenta todo el HSW de Fabrik y tuyo.', fab: 'Sí: suma los metros de cualquier bloque o metcon de Fabrik con HSW.', fuente: 'BIBLIA §10 (01/12/2026): volumen alto y frecuente para automatizar (Fitts y Posner); Blenkinsop 2017 (equilibrio en pino: muñeca).' },
  { id: 'S-HSWFAT', tier: 'S', est: 'HSW · volumen y fatiga', comp: 'Metros de HSW en fatiga', per: 'Semana', ud: 'm', min: 40, opt: 60, tope: 80, umb: 0, medida: 'hswFat', suma: true, cods: 'W35', acc: 'M56',
    intens: '≥40 m con interferencia (tras erg, en metcon o junto a HSPU/DL) en tramos de 10 m de ≤1′.', fab: 'Sí: metros de HSW dentro de un metcon o en la misma serie que otro movimiento.', fuente: 'Branscheidt 2019 (la fatiga frena el aprendizaje: primero metros cómodos, luego fatiga); BIBLIA §10 (01/12/2026).' },
  { id: 'S-FS-RM', tier: 'S', est: 'Front squat', comp: 'Fuerza (RM) · reps pesadas', per: 'Semana', ud: 'reps ≥75 %', min: 8, opt: 15, tope: 30, umb: 75, medida: 'cargaRM', suma: true, lift: 'FS', cods: 'FB01|M70', acc: '',
    intens: '≥8 reps a ≥75 % del FS (2–4 series de 2–4 a RPE 7–8,5, RIR 1–3), cortando la serie si la barra se frena claramente (pérdida de velocidad ≈20 %). Tope 30 (FS+BS de Fabrik incluidos).', fab: 'Sí: suma las reps de FS a ≥75 % de los bloques de fuerza de Fabrik (con «75/80 %» cuenta el 80).', fuente: 'Androulakis-Korakakis 2020 (dosis mínima: 6–12 reps al 70–85 %, 2–3/sem); Pareja-Blanco 2017 (pérdida de velocidad 20 %); Morán-Navarro 2017 (sin fallo se recupera antes, 24–48 h).' },
  { id: 'S-FS-FAT', tier: 'S', est: 'Front squat', comp: 'Front squat en fatiga', per: 'Mes', ud: 'exposición', min: 2, opt: 2, tope: 3, umb: 12, medida: 'cargaFat', lift: 'FS', cods: 'M71', acc: '',
    intens: '≥12 FS al 55–70 % con interferencia (EMOM con erg o dentro del metcon), RPE 7: la técnica del rack se mantiene en todas las reps.', fab: 'Sí: reps de FS dentro de un metcon (squat clean cuenta 1, thruster 0,5).', fuente: 'Especificidad del WOD; Pareja-Blanco 2017 (sin fallo); BIBLIA §4.3.' },
  { id: 'S-DL', tier: 'S', est: 'Peso muerto', comp: 'Fuerza · reps pesadas', per: 'Mes', ud: 'reps ≥75 %', min: 12, opt: 20, tope: 40, umb: 75, medida: 'cargaRM', suma: true, lift: 'DL', cods: 'FB03|M72', acc: '',
    intens: '≥12 reps al mes a ≥75 % del DL (≈3 sesiones de 2–3 series de 1–3 a RPE 7–8,5), nunca al fallo; respuesta lumbar a 24–48 h ≤3/10. Tope 15/semana con Fabrik.', fab: 'Sí: reps de DL a ≥75 % en bloques de fuerza de Fabrik; los pulls ≥90 % y el trineo cuentan como carga (no como dosis).', fuente: 'Belcher 2019 (recuperación similar de sentadilla, banca y peso muerto en entrenados); Morán-Navarro 2017; Androulakis-Korakakis 2020; BIBLIA §4.3.' }
);
DS_OBJETIVOS_['S-HSWVOL'] = { cfg: 'hsw_metros_fatiga', o27: 40, o28: 60 }; DS_OBJETIVOS_['S-HSWFAT'] = { cfg: 'hsw_metros_fatiga', o27: 40, o28: 60 };
DS_OBJETIVOS_['S-FS-RM'] = { mov: 'FRONT SQUAT', o27: 160, o28: 180 }; DS_OBJETIVOS_['S-FS-FAT'] = { mov: 'FRONT SQUAT', o27: 160, o28: 180 };
DS_OBJETIVOS_['S-DL'] = { mov: 'DEADLIFT', o27: 235, o28: 250 };
DS_FATIGA_ = /^(W31|M49|M48|M01|C0\d|M54|M55|M71)$/;
DS_KPI_MOV_ = /^(SNATCH|SPLIT JERK|CLEAN|CLEAN & JERK|FRONT SQUAT|DEADLIFT|PUSH PRESS|STRICT PRESS|HSPU|STRICT HSPU|RMU|RING MUSCLE UP|2 ?KM|10 ?KM|HSW)/;

// ---------- valor de una fila para las medidas nuevas ----------
var dsValorFilaV041_ = dsValorFila_;
dsValorFila_ = function (D, r) {
  if (!/^(hswM|hswFat|cargaRM|cargaFat)$/.test(D.medida)) return dsValorFilaV041_(D, r);
  var out = function (v, nota, conf) { return { v: v, nota: nota || '', conf: conf == null ? 1 : conf }; }, fab = dsEsFab_(r);
  if (fab && /PARA LA CLASE/.test(norm(String(r.CONTENIDO || '').slice(0, 60)))) return out(0);
  if (D.medida === 'hswM' || D.medida === 'hswFat') {
    var h = dsxHswFila_(r), v = D.medida === 'hswM' ? h.tot : h.fat;
    return out(v, v ? v + ' m de HSW' + (D.medida === 'hswFat' ? ' en fatiga' : '') + (h.est ? ' (estimados al 70 %)' : '') : '', h.est ? 0.7 : 1);
  }
  var L0 = DSX_LIFT_[D.lift], cods = codigosDe_(r['CÓDIGOS']), propio = !fab && cods.some(function (c) { return L0.cods.test(c); }), fat = dsFatiga_(r);
  if (D.medida === 'cargaRM') {
    if (fat) return out(0);
    if (!fab && !propio) return out(0);
    var E = dsxCargaFila_(r, L0, propio), p = dsxPesadas_(E, D.umb);
    return out(Math.round(p * 10) / 10, p ? Math.round(p) + ' reps a ≥' + D.umb + ' %' : '');
  }
  // cargaFat
  if (!fab) return out(cods.indexOf('M71') >= 0 ? 1 : 0);
  if (!fat) return out(0);
  var sum = function (L1) { return dsxCargaFila_(r, L1, false).reduce(function (a, e) { return a + e.reps; }, 0); };
  var reps = sum(L0) + sum({ re: /SQUAT CLEAN|CLUSTER/, no: /\bDB\b|\bKB\b|HIGH HANG/, rm: 'CLEAN', cods: /^$/ }) + 0.5 * sum({ re: /THRUSTER/, no: /\bDB\b|\bKB\b/, rm: 'FRONT SQUAT', cods: /^$/ });
  return out(Math.min(1, reps / D.umb), reps ? Math.round(reps) + ' reps de FS (o equivalentes) en fatiga' : '');
};

// ---------- compuerta de carga de la semana de Fabrik ----------
/** Días pesados de pierna o cadena posterior de Fabrik en la semana y reps pesadas por levantamiento. */
function dsxCargaSemana_(E) {
  var lunes = E.lunes, fin = sumarDias(lunes, 6), dias = {}, reps = { FS: 0, BS: 0, DL: 0 }, txt = [];
  (E.plan || []).forEach(function (r) {
    var d = celdaIso_(r.FECHA); if (!d || d < lunes || d > fin || !dsEsFab_(r) || DS_EXCL_.test(String(r.ESTADO || '')) || dsFatiga_(r)) return;
    var p = {}; ['FS', 'BS', 'DL', 'CL'].forEach(function (k) { p[k] = dsxPesadas_(dsxCargaFila_(r, DSX_LIFT_[k], false), 75); });
    var pull = dsxCargaFila_(r, DSX_LIFT_.PULL, false).some(function (e) { return e.pct >= 90; }), sled = /SLED|TRINEO|PROWLER/.test(norm(r['TÍTULO'] + ' ' + r.CONTENIDO));
    reps.FS += p.FS; reps.BS += p.BS; reps.DL += p.DL;
    var pierna = p.FS + p.BS >= 6 || p.CL >= 5, post = p.DL >= 5 || pull || sled;
    if (pierna || post) { var x = dias[d] || (dias[d] = { pierna: false, post: false, que: [] }); x.pierna = x.pierna || pierna; x.post = x.post || post; x.que.push(r['TÍTULO'] || ''); }
  });
  Object.keys(dias).sort().forEach(function (d) { txt.push(diaDe_(d).slice(0, 3).toLowerCase() + ' (' + dias[d].que.join(', ') + ')'); });
  return { dias: dias, n: Object.keys(dias).length, reps: reps, txt: txt.join(' · ') };
}
/**
 * Lo llama csSemana_ (23_dosis) antes de colocar un ciclo S. Para la familia «fuerza» devuelve
 * { salta: 'motivo' } (no se añade: la semana cuenta para un ciclo activo y no abre uno nuevo) o { perm: {iso: 1} } con los días permitidos.
 */
function csGate_(E, x) {
  if (x.fam !== 'fuerza') return null;
  var C = E._cargaPierna || (E._cargaPierna = dsxCargaSemana_(E)), perm = {};
  var fbPierna = (E.nuevos || []).some(function (o) { return o.ESTADO !== 'SIN HUECO' && codigosDe_(o['CÓDIGOS']).some(function (c) { return /^FB0[1-4]$/.test(c); }); });
  if (fbPierna) return { salta: 'Fuerza base manda · ya va una progresión de pierna o bisagra esta semana (una sola dosis pesada extra de pierna)' };
  if (C.n >= 3) return { salta: 'Fabrik manda · semana cargada (' + C.n + ' días pesados de pierna o cadena posterior: ' + C.txt + ')' };
  if (x.lift === 'FS' && !x.fat && C.reps.FS + C.reps.BS >= 30) return { salta: 'Fabrik manda · ya trae ' + Math.round(C.reps.FS + C.reps.BS) + ' reps de sentadilla a ≥75 % (tope 30)' };
  if (x.lift === 'DL' && C.reps.DL >= 15) return { salta: 'Fabrik manda · ya trae ' + Math.round(C.reps.DL) + ' reps de DL a ≥75 % (tope 15)' };
  E.ctx.dias.forEach(function (d) {
    var iso = d.iso, malo = [-1, 0, 1].some(function (k) { var o = C.dias[sumarDias(iso, k)]; return o && (o.pierna || o.post); });
    if (x.lift === 'DL') {   // ni el mismo día ni la víspera del haltero pesado (las 72 h siguen puntuando en fbHueco_)
      if ([0, 1].some(function (k) { var o = E.ctx.dias.filter(function (z) { return z.iso === sumarDias(iso, k); })[0]; return o && o.codigos.some(function (c) { return /^(W20|M50|M51|W34|W23)$/.test(c); }); })) malo = true;
      if ((E.plan || []).some(function (r) { var dd = celdaIso_(r.FECHA), k = (Date.parse(dd) - Date.parse(iso)) / 864e5; return dsEsFab_(r) && FB_HALTERO_.test(norm(r['TÍTULO'])) && k >= 0 && k <= 1 && dsxPesadas_(dsxCargaFila_(r, DSX_LIFT_.CL, false), 80) + dsxPesadas_(dsxCargaFila_(r, { re: /SNATCH/, no: /\bDB\b|\bKB\b|MUSCLE|BALANCE/, rm: 'SNATCH', cods: /^$/ }, false), 80) >= 3; })) malo = true;
    }
    if (!malo) perm[iso] = 1;
  });
  return { perm: perm, carga: C };
}

// ---------- ciclos S nuevos ----------
var CICLOS_S_V042_ = [
  { id: 'S-HSWFAT', n: 'HSW · volumen y fatiga', fam: 'hsw', c: 'W35', min: 15, op: ['inversiones'], cerca: 'hspu', var: 'metros en fatiga (tramos de 10 m ≤1′)',
    kpi: '40 m de HSW en fatiga en tramos de 10 m (≤1′ cada uno) · metros totales sin caída · tramos sin poder respirar',
    s: ['A) EMOM 10′: 10 m HSW por minuto (100 m), respirando: exhala corto cada 2 apoyos.\nB) 4 × (10 cal echo/remo RPE 7 + 10 m HSW UB) / 1′30″ (40 m en fatiga).',
        'A) EMOM 10′: 15 m HSW por minuto (150 m), respirando.\nB) 5 × (10 cal echo/remo RPE 7 + 10 m HSW UB) / 1′30″ (50 m en fatiga).',
        'A) EMOM 8′: 15 m HSW por minuto (120 m).\nB) KPI: 4 × (12 cal echo/remo + 10 m HSW UB) / 1′15″ → 40 m en fatiga, cada tramo ≤1′.'],
    ciencia: 'Aprendizaje motor: con mucho volumen cómodo el gesto se automatiza y libera atención para respirar y llevar el ritmo; la fatiga frena el aprendizaje (Branscheidt 2019), así que A va antes que B. Fisiología: resistencia isométrica de hombro y antebrazo; el equilibrio lo lleva sobre todo la muñeca (Blenkinsop 2017). Que la apnea acelere la fatiga es práctica de coaches (hipótesis): se valida con tus metros y tiempos.' },
  { id: 'S-FS-RM', n: 'Front squat · RM', fam: 'fuerza', lift: 'FS', c: 'M70', min: 15, op: ['ejercicio_intenso'], pierna: true, var: 'carga del top set (RPE)',
    kpi: 'e1RM de FS por el single a RPE 8–9 (y velocidad de la última rep)',
    s: ['FRONT SQUAT 4 × 3 @RPE 7 (≈75–78 %) · 2′30″ · corta la serie si la 3.ª rep se frena claramente (pérdida de velocidad ≈20 %).',
        'FRONT SQUAT 4 × 2 @RPE 8 (≈82–85 %) · 3′ · misma regla de corte.',
        'FRONT SQUAT single @RPE 8–9 (≈88–90 %) + 4 × 2 @RPE 8 (≈83 %) · 3′ (KPI: e1RM).'],
    ciencia: 'Fisiología: el FS es el techo de clean y snatch (clean al 97 % del FS); 8–15 reps a ≥75 % por semana sin fallo bastan para progresar en entrenados (Androulakis-Korakakis 2020). Cortar al perder ~20 % de velocidad da la misma fuerza con menos fatiga (Pareja-Blanco 2017) y se recupera en 24–48 h (Morán-Navarro 2017). Biología: tendón rotuliano y cuádriceps con carga pesada y descanso completo.' },
  { id: 'S-FS-FAT', n: 'Front squat · fatiga', fam: 'fuerza', lift: 'FS', fat: true, c: 'M71', min: 12, op: ['ejercicio_intenso'], pierna: true, var: 'carga con la misma densidad',
    kpi: 'Todas las reps de FS sin pausa en el rack y con la misma velocidad en el último minuto (RPE del bloque ≤8)',
    s: ['EMOM 8′ · impar: 4 FRONT SQUAT @60 % · par: 10/8 cal bike RPE 7.',
        'EMOM 10′ · impar: 4 FRONT SQUAT @65 % · par: 10/8 cal bike RPE 7.',
        'EMOM 10′ · impar: 5 FRONT SQUAT @65 % · par: 10/8 cal bike (KPI).'],
    ciencia: 'Especificidad del WOD: sostener el rack y la sentadilla con pulsaciones altas (fatiga de cuádriceps y core). Carga submáxima y sin fallo: poco coste neural. Interferencia: cuádriceps, no la víspera de la calidad de carrera.' },
  { id: 'S-DL', n: 'Peso muerto', fam: 'fuerza', lift: 'DL', c: 'M72', min: 15, op: ['ejercicio_intenso'], pierna: true, bisagra: true, var: 'carga (RPE), pocas reps',
    kpi: 'e1RM de DL por el single a RPE 8–9 y lumbar a 24–48 h ≤3/10',
    s: ['PESO MUERTO 3 × 3 @RPE 7 (≈78 %) · reset en cada rep · 3′.',
        'PESO MUERTO 3 × 2 @RPE 8 (≈85 %) · 3′.',
        'PESO MUERTO single @RPE 8–9 (≈90 %) + 2 × 2 @RPE 8 (≈85 %) · 3′ (KPI).'],
    ciencia: 'Fisiología: pocas reps pesadas mantienen y suben la fuerza de cadena posterior con el mínimo coste; el DL no se recupera más lento que la sentadilla en entrenados (Belcher 2019), pero tu lumbar sí arrastra molestias: manda la respuesta a 24–48 h. Sin fallo: recuperación en 24–48 h (Morán-Navarro 2017). A ≥72 h del haltero pesado y nunca junto a trineo o sandbag pesados.' }
];
CICLOS_S_V042_.forEach(function (x) { CICLOS_S_.push(x); CS_POR_[x.id] = x; });
