// ===================== v0.51 · FLEXORES DE CADERA + ABDUCTORES (SS) =====================
/*
 * Bloque corto de fuerza de cadera que se cuela al final del warm-up o al final de la sesión: flexores en rango final (>90°) y abductores
 * (glúteo medio/menor, plano frontal y rotación). Copia el patrón de «Fuerza en fatiga» (46_fuerza_fatiga.gs).
 * Transferencia: T2B/GHD y compresión, profundidad del pistol, zancada de carrera (rodilla arriba), control del valgo de rodilla y recepción del split.
 * Dosis: 2 exposiciones/semana de ~8′, ≥48 h entre ellas, bajo coste de fatiga. Si va al final de la sesión, nunca la víspera ni el mismo día
 * antes de una calidad de carrera o de un P1–P4 / grabación. Si la rodilla pasa de 3/10 (0 = sin dolor · 10 = dolor máximo), quitar rango.
 * Ciclo de 4 semanas: S1 base (isométricos y control, RIR 3) · S2 carga (RIR 2) · S3 rango y velocidad (excéntrico 3″ + concéntrico rápido) · S4 KPI.
 * Repo público: sin datos personales; marcas y registros se leen del Sheet.
 */
var FCA_FOCOS_ = [
  { k: 'A', foco: 'Flexores de cadera (rango final > 90°)',
    S: ['3 series de 6 por lado · psoas march tumbado con banda (rodilla > 90°, 2″ arriba) · elevación de rodilla en pie con tobillera/banda, 3″ arriba · RIR 3',
        '3 series de 6 por lado · elevación de rodilla en pie con tobillera/banda más dura (3″ arriba) · 3 × 8–10″ tuck hold en paralelas · RIR 2',
        '3 series de 5 · compression / pike lift-off sentado (excéntrico 3″ + subida rápida) · hanging knee raise lento (3″ bajando)',
        'KPI (S4): pike lift-off sentado (reps limpias) · tuck / L-sit hold en paralelas (s) · elevación de rodilla en pie con 2,5 kg por encima de 90° (s)'] },
  { k: 'B', foco: 'Abductores (glúteo medio/menor, plano frontal y rotación)',
    S: ['3 series de 8 por lado · side-lying hip abduction con tobillera · plancha lateral 2 × 20″ por lado · RIR 3',
        '3 series de 8–10 por lado · side-lying hip abduction con tobillera más pesada · plancha lateral con abducción · monster walk lateral con banda más dura · RIR 2',
        '3 series de 6 por lado · hip airplane asistido (excéntrico 3″ + vuelta rápida) · monster walk lateral con banda · plancha lateral con abducción',
        'KPI (S4): plancha lateral con abducción (s por lado) · hip airplane asistido (control, reps limpias por lado)'] }
];
function fcaFoco_(idx) { return FCA_FOCOS_[(idx || 0) % FCA_FOCOS_.length]; }
function fcaContenido_(F, k) {
  var kk = Math.min(4, Math.max(1, k || 1));
  return 'FLEXORES DE CADERA + ABDUCTORES · ' + F.foco + ' · S' + kk + ' de 4 (' + ['base: isométricos y control', 'carga', 'rango y velocidad', 'KPI'][kk - 1] + ')\n' + F.S[kk - 1] + '\n' +
    'Reglas: al final del warm-up o de la sesión, bajo coste de fatiga; ≥48 h entre las 2 exposiciones. Si la rodilla pasa de 3/10 (0 = sin dolor · 10 = dolor máximo), quita rango.';
}
/** Coloca las 2 exposiciones (lo llama infRellenar_ tras fuerza en fatiga). Mismo X que ffRellenar_. */
function fcaRellenar_(E, X) {
  var c = X.cobDe().filter(function (x) { return x.id === 'FCA-DED'; })[0]; if (!c) return null;
  var D = c.D, F = X.F || { k: 1, desc: false }, obj = Math.max(D.min, dsNum_(c.obj, D.min)), dias = {}, puestos = [], motivo = '';
  c.fuentes.forEach(function (f) { if (f.v >= 1) dias[f.iso] = 1; });
  var n0 = Object.keys(dias).length;
  for (var i = n0; i < obj; i++) {
    var s = X.est(); if (s.min + 8 > X.P.max) { motivo = 'tope presupuesto ' + X.P.max + '′'; break; }
    var ev = Object.assign({}, infCerca_(dias));
    (s.f || []).forEach(function (r) {   // nunca la víspera ni el mismo día antes de una calidad de carrera o de un P1–P4 / grabación
      if (DS_EXCL_.test(String(r.ESTADO || ''))) return;
      if (codigosDe_(r['CÓDIGOS']).some(function (cd) { return /^(W04|R01|R04)$/.test(cd); })) { var d = celdaIso_(r.FECHA); ev[d] = 1; ev[sumarDias(d, -1)] = 1; }
    });
    var Fo = fcaFoco_(i), kk = F.desc ? 4 : F.k;
    var por = 'Dosis SS · Flexores de cadera + abductores (' + (i + 1) + '.ª de ' + obj + ', ' + (kk === 4 ? 'S4 · KPI' : 'S' + kk + '/4') + ' · foco ' + Fo.k + '): ~8′ al final del warm-up o de la sesión, ≥48 h de la otra y nunca la víspera de una calidad de carrera o un P1–P4. ' + D.fuente;
    var h = X.poner(E, 'M77', por, { propio: true, completo: true, evitar: ev, titulo: 'DOSIS SS · Flexores + abductores', etiqueta: 'dosis SS flexores de cadera y abductores' });
    if (!h || !h.o) { motivo = 'sin hueco a ≥48 h fuera de la víspera de calidad o P1–P4'; break; }
    h.o['TÍTULO'] = 'DOSIS SS · Flexores de cadera + abductores · ' + Fo.foco; h.o.CONTENIDO = fcaContenido_(Fo, kk) + '\n\nKPI: ' + D.kpi + '\n\nRegistra: series, reps o segundos, rango alcanzado, esfuerzo (1 = muy fácil · 10 = máximo) y molestia de rodilla (0 = sin dolor · 10 = dolor máximo)';
    h.o.MIN = 8; h.o['CÓDIGOS'] = 'M77'; h.o['POR QUÉ (cursiva)'] = por; h.o._inf = 'SS'; h.o._ds = true;
    try { infAlFinal_(E, h.o); } catch (eF) {}
    dias[h.iso] = 1; puestos.push(Fo.k + ' ' + diaDe_(h.iso).slice(0, 3).toLowerCase()); X.R.anadidos.push(h.o);
    E.log.push('Dosis SS · flexores + abductores ' + Fo.k + ' → ' + diaDe_(h.iso).slice(0, 3).toLowerCase());
  }
  var nT = Object.keys(dias).length;
  X.item('FCA-DED', 'SS', nT >= obj ? 'sí' : nT ? 'parcial' : 'no', nT >= obj ? '' : motivo || 'sin hueco', nT >= obj ? '' : 'semana del ' + infDdmm_(X.sig), puestos.join(', '));
  return { puestos: puestos, motivo: motivo };
}

// ---------- registro en dosis, catálogo, carencias y ciencia ----------
DOSIS_BASE_.push({ id: 'FCA-DED', tier: 'SS', est: 'Flexores de cadera + abductores', comp: 'Fuerza de cadera (8′): flexores en rango final > 90° y abductores (glúteo medio/menor)', per: 'Semana', ud: 'exposición', min: 2, opt: 2, tope: 2, obj: 2, umb: 0, medida: 'fca', propio: true, cods: 'M77', ded: 'M77', acc: 'M77',
  intens: '2 exposiciones de ~8′, ≥48 h entre ellas, al final del warm-up o de la sesión (bajo coste de fatiga). Foco A flexores de cadera en rango final (psoas march, elevación de rodilla con banda, compression, L-sit/tuck, hanging knee raise lento) y foco B abductores (side-lying con tobillera, plancha lateral con abducción, monster walk, hip airplane asistido). S1 isométricos y control (RIR 3) → S2 carga (RIR 2) → S3 rango y velocidad (excéntrico 3″) → S4 KPI. Si la rodilla pasa de 3/10, quitar rango.',
  fab: 'No: Fabrik no trabaja estos músculos de forma dedicada. Cuenta solo el bloque dedicado (M77).',
  kpi: 'Pike lift-off sentado (reps limpias) · tuck / L-sit hold en paralelas (s) · plancha lateral con abducción (s por lado) · elevación de rodilla en pie con 2,5 kg por encima de 90° (s) · línea base en la primera S4 · 2027: T2B y pistol sin pérdida de rango, rodilla estable en el split',
  fuente: 'Transferencia a T2B/GHD, compresión, pistol, zancada de carrera y control del valgo de rodilla. Ciencia: fuerza de flexores de cadera y sprint (Deane 2005), cadera + rodilla en dolor femoropatelar (Nascimento 2018; Khayambashi 2012), fuerza de cadera y mecánica en carrera y sentadilla unipodal (Willy y Davis 2011).' });
DS_COMP_.M77 = ['Flexores de cadera + abductores · dedicado (SS)', 8, 'Flexores en rango final (> 90°) o abductores (glúteo medio/menor) según el foco; ver el bloque.', '🟢 Bajo coste', 'EXTRA', 'Series, reps o segundos, esfuerzo (1 = muy fácil · 10 = máximo) y molestia de rodilla (0 = sin dolor · 10 = dolor máximo)'];
DS_FINAL_ = /^(M59|M69|M75|M76|M77)$/;
EST_BASE.push(['M77', 'Flexores de cadera + abductores · dedicado', 'FLEXORES DE CADERA + ABDUCTORES', 'EXTRA', 'PM', 8, '🟢 Bajo coste', 'Psoas march con banda / elevación de rodilla en pie · side-lying con tobillera / plancha lateral con abducción', 'Rango final de cadera y control frontal para T2B, pistol, zancada y valgo.', 'Fisiología: fuerza de flexores y abductores de cadera.', 'Nunca la víspera de calidad de carrera o P1–P4 si va al final; rodilla > 3/10: quitar rango.', 'FLEXORES ABDUCTORES', 'CADERA', 'Series, reps o segundos y molestia de rodilla']);
CARENCIAS_S49_.push({ tier: 'SS', est: 'Flexores de cadera + abductores', carencia: 'Flexión de cadera en rango final y control frontal de cadera · T2B/GHD, compresión, pistol, zancada y valgo de rodilla', hoy: 'Línea base: KPI de la primera S4', o27: 'T2B y pistol sin perder rango; rodilla estable en la recepción del split', o28: 'Cadera fuerte y estable en todo el rango bajo fatiga', corto: 'Flexores + abductores', re: /FLEXORES DE CADERA \+ ABDUCTORES/i });

(function () {
  var B = CIENCIA_BLOQUES_;
  B.fuentes.X36 = { c: 'Deane RS, Chow JW, Tillman MD, Fournier KA (2005). Effects of hip flexor training on sprint, shuttle run, and vertical jump performance. Journal of Strength and Conditioning Research 19(3):615–621.', u: 'https://pubmed.ncbi.nlm.nih.gov/16095411/', n: 'Directa en sprint, muestra pequeña' };
  B.fuentes.X37 = { c: 'Nascimento LR, Teixeira-Salmela LF, Souza RB, Resende RA (2018). Hip and knee strengthening is more effective than knee strengthening alone for reducing pain and improving activity in individuals with patellofemoral pain: a systematic review with meta-analysis. Journal of Orthopaedic & Sports Physical Therapy 48(1):19–31.', u: 'https://pubmed.ncbi.nlm.nih.gov/?term=Nascimento+hip+and+knee+strengthening+patellofemoral+meta-analysis', n: 'Metaanálisis: indirecta (dolor femoropatelar)' };
  B.fuentes.X38 = { c: 'Khayambashi K, Mohammadkhani Z, Ghaznavi K, Lyle MA, Powers CM (2012). The effects of isolated hip abductor and external rotator muscle strengthening on pain, health status, and hip strength in females with patellofemoral pain: a randomized controlled trial. Journal of Orthopaedic & Sports Physical Therapy 42(1):22–29.', u: 'https://doi.org/10.2519/jospt.2012.3704', n: 'Indirecta, ensayo aleatorizado en mujeres con dolor femoropatelar' };
  B.fuentes.X39 = { c: 'Willy RW, Davis IS (2011). The effect of a hip-strengthening program on mechanics during running and during a single-leg squat. Journal of Orthopaedic & Sports Physical Therapy 41(9):625–632.', u: 'https://pubmed.ncbi.nlm.nih.gov/21765220/', n: 'Indirecta, serie pequeña sin grupo control' };
  B.tipos.flexores_abductores = {
    nombre: 'Flexores de cadera + abductores (rango final y control frontal)',
    rendimiento: 'Más rango activo de cadera para T2B/GHD, compresión y pistol; zancada de carrera con la rodilla arriba; rodilla más estable (menos valgo) en la recepción del split y en el pistol.',
    porque: 'Los flexores de cadera trabajan poco en rango final (> 90°) en el entrenamiento habitual, y los abductores controlan el plano frontal de la rodilla. Dos bloques cortos y de bajo coste por semana añaden esa fuerza sin restar recuperación.',
    ciencia: 'Técnica: foco A en rango final con isométricos y excéntrico lento (psoas march, elevación de rodilla con banda, compression, L-sit/tuck); foco B en glúteo medio/menor (side-lying, plancha lateral con abducción, monster walk, hip airplane asistido); progresión de base a carga y a rango y velocidad. Fisiología: entrenar los flexores de cadera mejoró el sprint y el salto en atletas jóvenes [X36]; fortalecer cadera además de rodilla reduce más el dolor femoropatelar que solo la rodilla [X37], y el trabajo aislado de abductores y rotadores externos redujo el dolor y subió la fuerza de cadera [X38]. Un programa de fuerza de cadera mejoró la mecánica de la rodilla en carrera y en sentadilla unipodal [X39].',
    mejora: 'KPIs de la S4: pike lift-off sentado (reps limpias), tuck / L-sit hold en paralelas (s), plancha lateral con abducción (s por lado) y elevación de rodilla en pie con 2,5 kg por encima de 90° (s).',
    evidencia: 'Indirecta y limitada: los estudios son de dolor femoropatelar, corredores recreativos o atletas jóvenes, con muestras pequeñas; no hay estudios directos en CrossFit. Es una aplicación razonable de la fuerza de cadera, no una promesa de rendimiento.',
    f: ['X36', 'X37', 'X38', 'X39']
  };
  B.codigos.M77 = 'flexores_abductores';
})();
