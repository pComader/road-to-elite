// ===================== v0.51 · FUERZA EN FATIGA (SS) · Pablo 13/12/2026 =====================
/*
 * «Me corta las tiradas de repeticiones largas cuando estoy en fatiga; los front y los OH también se me complican. Es clave.»
 * Transferencia de fuerza en fatiga para HSPU, C2B, T2B, BMU, split jerk + STOH, front squat y OHS.
 * Metodología (ver fichas de ciencia «fuerza_fatiga»):
 *   1) Reserva de fuerza: la fuerza máxima la siguen trabajando Fabrik, la fuerza base y los S (cuanto más fuerte, menor % por rep del WOD).
 *   2) Resistencia ESPECÍFICA en el gesto: series submáximas repetidas con recuperación incompleta (densidad), progresando UNA variable por semana.
 *   3) Pre-fatiga de WOD justo antes de cada tanda (cal de bike, DU o burpees): el gesto se entrena con la respiración alta, como en competición.
 *   4) Tandas planificadas ANTES del fallo (cluster / pausas de 5–8″): mantienen la calidad y la velocidad con menos fatiga.
 *   5) Corte por calidad: la tanda acaba cuando la rep se frena o aparece un no-rep (la pérdida de velocidad grande no aporta).
 *   6) Isométricos en el punto de bloqueo (fondo del HSPU, transición del RMU, rack y OH) y anillas inestables para RMU.
 * Dosis: 2 exposiciones/semana de ~12′, al final de la sesión, ≥48 h entre ellas; nunca la víspera ni el mismo día antes de una calidad de carrera
 * o de un P1–P4 / grabación. 3 focos rotan: A empuje (HSPU + STOH/jerk) · B tirón (C2B/T2B/BMU) · C pierna en rack/OH (front squat + OHS).
 * Ciclo de 4 semanas: S1 base · S2 +reps · S3 más densidad · S4 KPI (UB máximo en fatiga) con poco volumen.
 * Las reps se expresan en % de tu UB máximo en fatiga (se registra en la S4 de cada ciclo; la primera vez, en la S1).
 * Repo público: sin datos personales; marcas y registros se leen del Sheet.
 */
var FF_FOCOS_ = [
  { k: 'A', foco: 'Empuje: HSPU + STOH / split jerk', pre: '12/9 cal bike',
    S: ['EMOM 10′ · impar: 12 cal bike + HSPU al 40 % de tu UB en fatiga (≈ 5 × 4 HSPU) · par: 8 STOH 60 kg (sin romper)',
        'EMOM 12′ · impar: 12 cal bike + HSPU al 50 % (≈ 6 × 5 HSPU) · par: 10 STOH 60 kg',
        '4 rondas / cada 3′: 12 cal bike → HSPU en 2 tandas fijas (60 % + 30 %, 5–8″ entre ellas; ≈ 4 × 9 HSPU) → 10 STOH 60 kg en 1 tanda',
        'KPI (S4): 15 cal bike → máx. HSPU UB (≈ 1 × 15 HSPU) · 3′ · 15 cal bike → máx. STOH 60 kg UB'],
    iso: 'Isométrico de bloqueo: 3 × 8″ abajo en la flexión en pino (cabeza a 2 cm del suelo) · fresco, antes de la parte en fatiga' },
  { k: 'B', foco: 'Tirón: C2B · T2B · BMU', pre: '30 DU',
    S: ['EMOM 10′ · impar: 30 DU + C2B al 40 % de tu UB en fatiga · par: T2B al 40 %',
        'EMOM 12′ · impar: 30 DU + C2B al 50 % · par: T2B al 50 %',
        '4 rondas / cada 3′: 30 DU → C2B en 2 tandas fijas (60 % + 30 %, 5–8″) → BMU 2–3 limpios → T2B 1 tanda al 50 %',
        'KPI (S4): 30 DU → máx. C2B UB · 3′ · 30 DU → máx. T2B UB · 3′ · máx. BMU UB'],
    iso: 'Isométricos: false grip hang 3 × 10″ en anillas + RMU transición en anillas bajas 3 × 3 lentos (anillas inestables = menos coactivación antagonista)' },
  { k: 'C', foco: 'Pierna en rack y OH: front squat + OHS', pre: '8 burpees',
    S: ['4 rondas / cada 2′30″: 8 burpees → 8 front squat 60 kg sin soltar (rack alto, codos arriba)',
        '4 rondas / cada 2′30″: 8 burpees → 10 front squat 60 kg → 5 OHS 43 kg',
        '5 rondas / cada 2′30″: 10 burpees → 10 front squat 60 kg → 8 OHS 43 kg (tandas fijas si hace falta: 5+3)',
        'KPI (S4): 10 burpees → máx. front squat 60 kg UB · 3′ · 10 burpees → máx. OHS 43 kg UB'],
    iso: 'Isométricos: front rack hold 2 × 20″ con 80 % del front squat + OH hold en sentadilla 2 × 15″ (agarre de snatch, ligero)' }
];
function ffSemana_(lunes) { return Math.max(0, Math.round((Date.parse(lunes || '2026-12-14') - Date.parse('2026-12-14')) / 6048e5)); }
function ffFoco_(lunes, idx) { return FF_FOCOS_[(ffSemana_(lunes) * 2 + (idx || 0)) % FF_FOCOS_.length]; }
function ffContenido_(F, k) {
  var kk = Math.min(4, Math.max(1, k || 1));
  return 'FUERZA EN FATIGA · ' + F.foco + ' · S' + kk + ' de 4 (sube una sola variable por semana)\n' +
    (kk < 4 ? 'A) ' + F.iso + '\n' : '') +
    (kk < 4 ? 'B) ' : '') + F.S[kk - 1] + '\n' +
    'Reglas: cada tanda planificada ANTES del fallo (pausas de 5–8″ con las manos fuera); la tanda acaba si la rep se frena o hay un no-rep. Pre-fatiga (' + F.pre + ') a ritmo de WOD, no a tope.\n' +
    'El % es de tu UB máximo en fatiga (KPI de la S4; si aún no lo tienes, hazlo en la primera sesión).';
}
/** Coloca las 2 exposiciones (lo llama infRellenar_ tras el low back). Mismo X que lumRellenar_. */
function ffRellenar_(E, X) {
  var c = X.cobDe().filter(function (x) { return x.id === 'FF-DED'; })[0]; if (!c) return null;
  var D = c.D, F = X.F || { k: 1, desc: false }, obj = Math.max(D.min, dsNum_(c.obj, D.min)), dias = {}, puestos = [], motivo = '';
  c.fuentes.forEach(function (f) { if (f.v >= 1) dias[f.iso] = 1; });
  var n0 = Object.keys(dias).length;
  for (var i = n0; i < obj; i++) {
    var s = X.est(); if (s.min + 12 > X.P.max) { motivo = 'tope presupuesto ' + X.P.max + '′'; break; }
    var ev = Object.assign({}, infCerca_(dias));
    (s.f || []).forEach(function (r) {   // nunca la víspera ni el mismo día antes de una calidad de carrera o de un P1–P4 / grabación
      if (DS_EXCL_.test(String(r.ESTADO || ''))) return;
      if (codigosDe_(r['CÓDIGOS']).some(function (cd) { return /^(W04|R01|R04)$/.test(cd); })) { var d = celdaIso_(r.FECHA); ev[d] = 1; ev[sumarDias(d, -1)] = 1; }
    });
    var Fo = ffFoco_(E.lunes, i), kk = F.desc ? 4 : F.k;
    if (Fo.k === 'A') {   // el foco de empuje suma HSPU EXTRA: si pasaría del tope semanal, se usa el siguiente foco
      var hsp = 0; try { hsp = dsHspuSemana_(X.filasDe()) + [20, 30, 36, 15][kk - 1]; } catch (eH) {}
      if (hsp > dsHspuTope_()) Fo = FF_FOCOS_[1 + (i % 2)];
    }
    var por = 'Dosis SS · Fuerza en fatiga (' + (i + 1) + '.ª de ' + obj + ', ' + (kk === 4 ? 'S4 · KPI' : 'S' + kk + '/4') + ' · foco ' + Fo.k + '): al final de la sesión, ≥48 h de la otra y nunca la víspera de una calidad de carrera o un P1–P4. ' + D.fuente;
    var h = X.poner(E, 'M76', por, { propio: true, completo: true, evitar: ev, titulo: 'DOSIS SS · Fuerza en fatiga', etiqueta: 'dosis SS fuerza en fatiga' });
    if (!h || !h.o) { motivo = 'sin hueco a ≥48 h fuera de la víspera de calidad o P1–P4'; break; }
    h.o['TÍTULO'] = 'DOSIS SS · Fuerza en fatiga · ' + Fo.foco; h.o.CONTENIDO = ffContenido_(Fo, kk) + '\n\nKPI: ' + D.kpi + '\n\nRegistra: reps por tanda, dónde se rompió (aire, hombro, agarre, rack, técnica) y esfuerzo (1 = muy fácil · 10 = máximo)';
    h.o.MIN = 12; h.o['CÓDIGOS'] = 'M76'; h.o['POR QUÉ (cursiva)'] = por; h.o._inf = 'SS'; h.o._ds = true;
    try { infAlFinal_(E, h.o); } catch (eF) {}
    dias[h.iso] = 1; puestos.push(Fo.k + ' ' + diaDe_(h.iso).slice(0, 3).toLowerCase()); X.R.anadidos.push(h.o);
    E.log.push('Dosis SS · fuerza en fatiga ' + Fo.k + ' → ' + diaDe_(h.iso).slice(0, 3).toLowerCase());
  }
  var nT = Object.keys(dias).length;
  X.item('FF-DED', 'SS', nT >= obj ? 'sí' : nT ? 'parcial' : 'no', nT >= obj ? '' : motivo || 'sin hueco', nT >= obj ? '' : 'semana del ' + infDdmm_(X.sig), puestos.join(', '));
  return { puestos: puestos, motivo: motivo };
}

// ---------- registro en dosis, catálogo, carencias y ciencia ----------
DOSIS_BASE_.push({ id: 'FF-DED', tier: 'SS', est: 'Fuerza en fatiga', comp: 'Transferencia de fuerza en fatiga (12′): HSPU · C2B · T2B · BMU · split jerk/STOH · front squat · OHS', per: 'Semana', ud: 'exposición', min: 2, opt: 2, tope: 2, obj: 2, umb: 0, medida: 'ffat', propio: true, cods: 'M76', ded: 'M76', acc: 'M76',
  intens: '2 exposiciones de ~12′ al final de la sesión, ≥48 h entre ellas: pre-fatiga de WOD (cal, DU o burpees) + series submáximas repetidas del gesto con recuperación incompleta, en tandas planificadas antes del fallo y corte por calidad; isométrico en el punto de bloqueo en fresco. Focos rotatorios: empuje (HSPU + STOH/jerk), tirón (C2B/T2B/BMU), pierna en rack/OH (front squat + OHS). Progresa una variable por semana; S4 = KPI.',
  fab: 'No: los metcons de Fabrik son CARGA en fatiga, no la dosis. Cuenta solo el bloque dedicado (M76).',
  kpi: 'UB máximo en fatiga (tras 15 cal bike, 30 DU o 10 burpees) de HSPU, C2B, T2B, BMU, STOH 60 kg, front squat 60 kg y OHS 43 kg · línea base en la primera S4 · objetivo +15–20 % por ciclo de 4 semanas · 2027: que la fatiga deje de cortar las tandas largas en los WODs',
  fuente: 'Decisión de Pablo 13/12/2026 (SS: «me corta las tiradas largas en fatiga; es clave»). Ciencia: resistencia local específica del gesto (Schoenfeld 2021), tandas planificadas / cluster (Jukic 2020; Latella 2019), corte por pérdida de velocidad (Pareja-Blanco 2017), pacing (Ribeiro 2024), anillas e inestabilidad (Walker 2023; Li 2024).' });
DS_COMP_.M76 = ['Fuerza en fatiga · dedicado (SS)', 12, 'Pre-fatiga de WOD + series submáximas repetidas del gesto en tandas planificadas antes del fallo; ver el foco del bloque.', '🟠 Interferencia', 'EXTRA', 'Reps por tanda, dónde se rompió y esfuerzo (1 = muy fácil · 10 = máximo)'];
DS_FINAL_ = /^(M59|M69|M75|M76)$/;
EST_BASE.push(['M76', 'Fuerza en fatiga · dedicado', 'FUERZA EN FATIGA', 'EXTRA', 'PM', 12, '🟠 Interferencia', 'EMOM 10′: 12 cal bike + HSPU al 40 % del UB en fatiga / 8 STOH', 'Transferencia de fuerza en fatiga: tandas largas en WOD.', 'Fisiología: resistencia local específica con recuperación incompleta.', 'Nunca la víspera de calidad de carrera o P1–P4.', 'FUERZA FATIGA', 'HOMBRO', 'Reps por tanda y dónde se rompió']);
CARENCIAS_S49_.push({ tier: 'SS', est: 'Fuerza en fatiga', carencia: 'Transferencia de fuerza en fatiga · tandas largas de HSPU, C2B, T2B, BMU, STOH/jerk, front squat y OHS', hoy: 'Línea base: UB máximo en fatiga en la primera S4', o27: 'La fatiga deja de cortar las tandas largas en WOD · +15–20 % de UB en fatiga por ciclo', o28: 'Tandas de competición Elite sin romper', corto: 'Fuerza en fatiga', re: /FUERZA EN FATIGA/i });

(function () {
  var B = CIENCIA_BLOQUES_;
  B.fuentes.X30 = { c: 'Schoenfeld BJ, Grgic J, Van Every DW, Plotkin DL (2021). Loading recommendations for muscle strength, hypertrophy, and local endurance: a re-examination of the repetition continuum. Sports 9(2):32.', u: 'https://doi.org/10.3390/sports9020032', n: 'Revisión: indirecta' };
  B.fuentes.X31 = { c: 'Jukic I, García-Ramos A, Helms ER, McGuigan MR, Tufano JJ (2020). Acute effects of cluster and rest redistribution set structures on mechanical, metabolic, and perceptual fatigue during and after resistance training: a systematic review and meta-analysis. Sports Medicine 50:2209–2236.', u: 'https://doi.org/10.1007/s40279-020-01344-2', n: 'Metaanálisis: indirecta' };
  B.fuentes.X32 = { c: 'Latella C, et al. (2019). The acute neuromuscular responses to cluster set resistance training: a systematic review and meta-analysis. Sports Medicine.', u: 'https://doi.org/10.1007/s40279-019-01172-z', n: 'Metaanálisis: indirecta (25 estudios)' };
  B.fuentes.X33 = { c: 'Walker CW, Bruenger AJ, Tucker WS, Lee HR (2023). Comparison of muscle activity during a ring muscle up and a bar muscle up. International Journal of Exercise Science 16(1):1451–1460.', u: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10824315/', n: 'Directa en el gesto, n = 10 (EMG)' };
  B.fuentes.X34 = { c: 'Li Q, et al. (2024). Eight-week lat pull-down resistance training with joint instability leads to superior pull-up endurance performance and reduced antagonist coactivation. European Journal of Sport Science 25(1):e12243.', u: 'https://doi.org/10.1002/ejsc.12243', n: 'Indirecta, ensayo aleatorizado n = 34' };
  B.fuentes.X35 = { c: 'Tibana RA, et al. (2021). Local muscle endurance and strength are the best predictors of CrossFit Open 2020 in amateur athletes. Preprints 202106.0034 (sin revisión por pares).', u: 'https://doi.org/10.20944/preprints202106.0034.v1', n: 'Directa CrossFit, n = 17, preprint' };
  B.tipos.fuerza_fatiga = {
    nombre: 'Fuerza en fatiga (transferencia a tandas largas)',
    rendimiento: 'Tandas más largas y estables de HSPU, C2B, T2B, BMU, STOH/jerk, front squat y OHS cuando el WOD ya ha subido las pulsaciones; menos singles y menos no-reps al final.',
    porque: 'En los WODs no falla la fuerza máxima sino la capacidad de repetirla con la respiración alta y el músculo ya cargado. Se entrena el gesto exacto, después de una pre-fatiga de WOD, en tandas planificadas antes del fallo, y se progresa una sola variable por semana.',
    ciencia: 'Técnica: tandas fijas decididas antes de empezar y cortadas por calidad; el isométrico en el punto de bloqueo (fondo del HSPU, transición del RMU, rack, OH) refuerza la posición donde se rompe la serie. Fisiología: la resistencia local mejora sobre todo con trabajo específico de muchas repeticiones, y la fuerza ayuda porque una carga fija pasa a ser un % menor del máximo [X30]; en CrossFit, la resistencia local y la fuerza relativa fueron los mejores predictores del Open en amateurs [X35] y la fuerza predice los WODs cortos con barra [R13] [R12]. Las tandas con pausas intra-serie (cluster) mantienen la velocidad y la potencia y reducen la fatiga mecánica, metabólica y percibida frente a series continuas [X31] [X32]; perder mucha velocidad dentro de la serie no añade fuerza y cuesta más fatiga [R06]. Anillas: el RMU exige más bíceps y antebrazo (false grip) en el tirón y más tríceps en el empuje que el BMU [X33], y el trabajo con inestabilidad redujo la coactivación antagonista y aumentó las dominadas máximas [X34]. Biología: la habilidad se aprende en fresco y se consolida con fatiga moderada [R18]; el pacing controlado conserva la producción en las rondas finales [R19].',
    mejora: 'UB máximo en fatiga (KPI de la S4) de cada gesto, tiempo de pausa entre tandas y dónde se rompe (aire, hombro, agarre, rack, técnica); objetivo +15–20 % por ciclo.',
    evidencia: 'Directa limitada en CrossFit (Tibana 2021 es preprint, n = 17; Butcher y Dexheimer, muestras pequeñas); RMU con EMG directo (n = 10); para HSPU no hay estudios directos: es aplicación de los principios de resistencia local, cluster y corte por velocidad.',
    f: ['X30', 'X31', 'X32', 'R06', 'X33', 'X34', 'X35', 'R12', 'R13', 'R18', 'R19']
  };
  // RMU y HSPU, los dos grandes limitantes: fuentes directas añadidas a sus fichas
  if (B.tipos.gimnastico_tiron && B.tipos.gimnastico_tiron.f.indexOf('X33') < 0) B.tipos.gimnastico_tiron.f.push('X33', 'X34');
  if (B.tipos.empuje_invertido && B.tipos.empuje_invertido.f.indexOf('X31') < 0) B.tipos.empuje_invertido.f.push('X31', 'R06');
  B.codigos.M76 = 'fuerza_fatiga';
})();
