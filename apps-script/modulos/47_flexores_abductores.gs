// ===================== v0.52 · CADERA (flexores + abductores) dentro del SS «Low back + cadera» =====================
// v0.52.1 · Pablo 16/12: ya no es un SS propio; sus focos y la ciencia se usan dentro de low back (40_lumbar.gs).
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
// ---------- v0.52.1 · Pablo 16/12: flexores de cadera + abductores se UNIFICAN con low back en un solo SS («Low back + cadera», LUM-DED) ----------
// Cada exposición de low back (2/semana, ≥48 h) añade ~4′ de cadera: la 1.ª foco A (flexores > 90°), la 2.ª foco B (abductores), misma semana k (S1–S4).
(function () {
  var L = DOSIS_BASE_.filter(function (x) { return x.id === 'LUM-DED'; })[0]; if (!L) return;
  L.est = 'Low back + cadera';
  L.comp = 'Columna completa + cadera R/F (10–12′): extensores, multífidos, cuadrado lumbar, oblicuos, transverso, torácica, flexores de cadera (> 90°) y abductores';
  L.cods = 'M75|M77'; L.ded = 'M75|M77';
  L.intens += ' + ~4′ de cadera por exposición (1.ª: flexores de cadera en rango final > 90° · 2.ª: abductores, glúteo medio/menor), S1 base → S2 carga → S3 rango y velocidad → S4 KPI. Rodilla > 3/10: quitar rango.';
  L.kpi += ' · Cadera: pike lift-off sentado (reps limpias), tuck/L-sit hold en paralelas (s), plancha lateral con abducción (s por lado) y elevación de rodilla en pie con 2,5 kg por encima de 90° (s)';
  L.fuente += ' Pablo 16/12/2026: se le suman flexores de cadera y abductores en el mismo SS (T2B/GHD, compresión, pistol, zancada y valgo de rodilla).';
  CARENCIAS_S49_.forEach(function (c) { if (c.tier === 'SS' && c.est === 'Low back') { c.est = 'Low back + cadera'; c.carencia += ' · flexión de cadera en rango final y control frontal de cadera (T2B/GHD, pistol, zancada, valgo de rodilla)'; } });
})();
var lumComplementoV052_ = lumComplemento_;
lumComplemento_ = function (lunes, idx, k) { var c = lumComplementoV052_(lunes, idx, k); c.cad = { F: fcaFoco_(idx), k: Math.min(4, Math.max(1, k || 1)) }; return c; };
var lumContenidoV052_ = lumContenido_;
lumContenido_ = function (tipo, k, ciclo, motivoL, comp) {
  var K = lumContenidoV052_(tipo, k, ciclo, motivoL, comp); if (!K || !comp || !comp.cad) return K;
  var F = comp.cad.F, kk = tipo === 'L' ? 1 : comp.cad.k;
  K.t = K.t.replace(/^Low back/, 'Low back + cadera');
  K.txt = K.txt.replace(/^LOW BACK/, 'LOW BACK + CADERA') + '\nCadera · ' + F.foco + ' (S' + kk + ' de 4, ~4′): ' + F.S[kk - 1] + '. Rodilla > 3/10: quita rango.';
  K.min = (K.min || 8) + 4; return K;
};
DS_COMP_.M77 = ['Low back + cadera · parte de cadera (SS)', 4, 'Flexores en rango final (> 90°) o abductores (glúteo medio/menor); cuenta dentro de «Low back + cadera».', '🟢 Bajo coste', 'EXTRA', 'Series, reps o segundos, esfuerzo (1 = muy fácil · 10 = máximo) y rodilla (0 = sin dolor · 10 = dolor máximo)'];
DS_FINAL_ = /^(M59|M69|M75|M76|M77)$/;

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
