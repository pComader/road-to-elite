// ===================== v0.54.0 · S = 3 ESTÍMULOS (Pablo 19/12/2026) =====================
/**
 * Pablo 19/12/2026: «S se queda solamente con:
 *   1. gimnásticos en fatiga (C2B, BMU y T2B)
 *   2. acumular metros + flexión libre + pirueta + rampa
 *   3. sandbag + rope climb
 * Resto en A, que queda para rellenar y soporte complementario.»
 *
 * - Cada S es UN ciclo de 3 semanas de una familia distinta (tirón · invertido · metabólico): con ciclos_s_max = 3
 *   van los tres a la vez, siempre, y al cerrar uno se abre el siguiente con su progresión.
 * - Todo lo demás que era S (jerk, snatch, FS, DL, OHS agarre cerrado, pistol, DU·WB·thruster, potencia, cadena
 *   pie-cadera) y el soporte (agarre + low back + cadera) pasa a A: relleno y soporte complementario, solo si sobra
 *   presupuesto (orden de corte: A cae primero). El soporte conserva sus reglas de colocación.
 * - SS sin cambios (v0.53): Motor · HSPU · RMU · Transferencia de potencia en fatiga. Fabrik no se toca.
 */
var S3_EST_ = { gim: 'Gimnásticos en fatiga · C2B · BMU · T2B', pino: 'Pino · metros HSW + free HSPU + pirueta + rampa', sb: 'Sandbag + rope climb' };
var S3_IDS_ = { 'S-C2B': S3_EST_.gim, 'S-PINO': S3_EST_.pino, 'S-HSWVOL': S3_EST_.pino, 'S-HSWFAT': S3_EST_.pino, 'S-SANDBAG': S3_EST_.sb, 'S-CUERDA': S3_EST_.sb };
var S3_CICLOS_ = ['S-C2B', 'S-PINO', 'S-SANDBAG'];
SOP_TIER_ = 'A';

(function () {
  // 1 · tiers y nombres
  DOSIS_BASE_.forEach(function (b) {
    if (S3_IDS_[b.id]) { b.tier = 'S'; b.est = S3_IDS_[b.id]; }
    else if (b.tier === 'S') { b.tier = 'A'; b.fuente = (b.fuente || '') + ' Pablo 19/12/2026: pasa a A (relleno y soporte complementario).'; }
  });
  var c2b = DOSIS_BASE_.filter(function (b) { return b.id === 'S-C2B'; })[0];
  if (c2b) { c2b.cods = 'M01|M48|M62'; c2b.comp = 'C2B · BMU · T2B en fatiga de WOD'; }
  var sb = DOSIS_BASE_.filter(function (b) { return b.id === 'S-SANDBAG'; })[0];
  if (sb) sb.cods = 'M57|M36|M37';
  // 2 · los 3 ciclos S (familias distintas: van los 3 a la vez)
  var def = {
    'S-C2B': { n: S3_EST_.gim, fam: 'tiron', c: 'M01|M48|M62', min: 14, fat: true, var: 'reps sin romper en fatiga (misma calidad, descanso real entre tandas)',
      kpi: '2027: 2 × 20 C2B con 6–8″ de descanso, BMU y T2B sin soltar la barra tras metcon · 2028: 2 × 30 C2B · registra reps por tanda y descanso real',
      s: ['Tras 10 cal bike/remo RPE 8: 4 rondas de 8 C2B UB + 3 BMU UB + 8 T2B UB / 2′30″ · tandas fijas; corta si el kip se rompe.',
          '3 × (12 cal RPE 8 + 12 C2B UB + 4 BMU UB + 10 T2B UB) / 3′ · más reps por tanda con la misma calidad.',
          'KPI: tras 12–15 cal RPE 8 → 2 × 15–20 C2B con 6–8″ + máx. BMU UB + máx. T2B UB (reps por tanda y descanso real).'],
      ciencia: 'Especificidad del WOD: tirón y agarre con pulsaciones altas, en tandas planificadas antes del fallo y cortadas por calidad (Pareja-Blanco 2017; Latella 2019). Una sola variable sube cada vez (reps por tanda).' },
    'S-PINO': { n: S3_EST_.pino, fam: 'invertido', c: 'W32|W33|W35|M56', min: 15, op: ['inversiones'], var: 'metros sin caída y aciertos (pirueta, free HSPU, rampa)',
      kpi: '2027: 40 m de HSW en fatiga en tramos de 10 m ≤1′, pirueta 360° y free HSPU 3–5 · 2028: 60 m en fatiga, pirueta y rampa en WOD, free HSPU 10',
      s: ['Wall climbs 3 × 3 · HSW EMOM 10′: 10–15 m/min respirando (100–150 m) · free HSPU 3 intentos · pirueta 3 + 3 por lado.',
          'Wall climbs 3 × 4 · HSW 5 × 15 m (uno con pirueta) · rampa: 3 subidas y bajadas · free HSPU 4 intentos · 4 × (10 cal + 10 m HSW UB) en fatiga.',
          'KPI: tras erg, 40 m en tramos de 10 m (≤1′ cada uno) + aciertos de pirueta por lado + free HSPU limpias + rampa sin caída.'],
      ciencia: 'Automatizar con mucho volumen y frecuencia libera atención para respirar (Fitts y Posner); la fatiga entra cuando los metros cómodos salen (Branscheidt 2019). El equilibrio lo llevan las muñecas (Blenkinsop 2017). Wall climbs siempre: entrada al pino y bloqueo en fatiga.' },
    'S-SANDBAG': { n: S3_EST_.sb, fam: 'metabolico', c: 'M57|M36|M37', min: 12, op: ['ejercicio_intenso'], anillas: true, var: 'reps touch and go con control y legless sin agotarse',
      kpi: '2027: 10 sandbag al hombro touch and go con 70 kg y 2 legless + 3 J-hook en WOD · 2028: 90 kg y 5 legless + 3 J-hook · lumbar a 24–48 h ≤3/10',
      s: ['Sandbag al hombro 5 × 3 alternando hombros (≈60–70 kg) / 90″ · J-hook 5 × 1 con bajada controlada + 3 negativas legless.',
          'EMOM 10′: impares 4 sandbag touch and go (70 kg) · pares 1 legless (o 2 J-hook rápidos si el legless no sale limpio).',
          'KPI: 12 cal + 10 sandbag touch and go (70 kg) + 2 legless + 3 J-hook seguidos (tiempo total).'],
      ciencia: 'Lumbar por respuesta a 24–48 h; nunca junto a peso muerto o trineo pesados en 48 h. J-hook primero y legless nunca agotado. Con el semitendinoso sensible: sandbag recogido desde cajón.' }
  };
  S3_CICLOS_.forEach(function (id) { var x = CS_POR_[id]; if (x) Object.keys(def[id]).forEach(function (k) { x[k] = def[id][k]; }); });
  for (var i = CICLOS_S_.length - 1; i >= 0; i--) if (S3_CICLOS_.indexOf(CICLOS_S_[i].id) < 0) CICLOS_S_.splice(i, 1);
  // 3 · carencias (semilla de APP · CARENCIAS)
  try {
    CARENCIAS_S49_.forEach(function (c) { if (c.tier === 'S') c.tier = 'A'; });
  } catch (e) {}
})();
