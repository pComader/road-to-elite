// ===================== v0.49 · AGARRE (SS) · POTENCIA / EXPLOSIVIDAD (S, absorbe la pliometría) · EMOM DE REFERENCIA (Pablo, 08/12/2026) =====================
/*
 * Principio: la mejora se garantiza por DOSIS suficiente (intensidad-volumen y progresión), no por % ni por número de apariciones. Fabrik manda.
 * 1 · AGARRE → SS (sale de A). Músculo pequeño y fácil de saturar: dosis con cabeza.
 *       · Carga de agarre (contable) por día y semana, leída del CONTENIDO de Fabrik y de tus extras: dominadas/C2B/T2B/RMU/BMU (reps),
 *         cuerda (×5 por subida), DL/clean/snatch a ≥75 % (×1,5 por rep), farmer/carries (1 por cada 5 m), KB swing y remo (×0,5), colgados (1 por cada 5″).
 *         Umbral de saturación por día: APP · CONFIG › agarre_umbral_dia (70). Si el día o la víspera lo pasan → el bloque dedicado es solo extensores/ligero.
 *       · Dedicado: 2 exposiciones/semana (F y R alternas), 6–10′, al final de la sesión, ≥48 h entre ellas, nunca la víspera de RMU/cuerda/tirón pesado
 *         ni el mismo día antes de ellos. Progresión semanal (F: +5″ o +2,5 kg · R: +15–20″ acumulados) y S4 de descarga. KPI en MOTOR · DOSIS.
 * 2 · POTENCIA / EXPLOSIVIDAD → S (S-POT): un solo estímulo que cuenta los saltos como parte suya (la antigua S-PLIO desaparece del catálogo).
 *       2 exposiciones/semana de 10–15′ AL INICIO de la sesión, en fresco (contactos 40–80/sesión, lanzamientos 15–30). Ciclo S de 3 semanas
 *       (S1 aprendizaje → S2 intención/carga → S3 complejos de contraste + test) con rotación de énfasis por ciclo: vertical y rotacional
 *       (prioritarios, alternos) + uno de bisagra/¼ de sentadilla, lateral/glúteo medio, tendón pie-rodilla, codo-hombro, unilateral y core.
 *       Modo operación: solo si hay op_fecha_* en APP · CONFIG (los saltos siguen el % de plioFase_; sin fechas, dosis completa).
 * 3 · EMOM DE REFERENCIA (Motor · Z6–Z8): benchmark con niveles (APP · BIBLIOTECA › EMR). El generador lo pone en el hueco Z6–Z8 cada 2–3 semanas
 *       desde la semana del 14/12 (no en S4 de descarga ni con rampa de modo operación): sustituye a la variante Z6–Z8, así que respeta los
 *       2 intensos/semana y las 48 h. Nivel vigente en APP · CONFIG › emom_ref_nivel; cada registro (rondas, minutos perdidos, RPE) en emom_ref_registro.
 * Repo público: sin datos personales ni de salud; marcas y registros se leen del Sheet.
 */

// ---------- 1 · AGARRE ----------
var AGR_RE_ = {
  gim: /PULL[- ]?UPS?\b|CHIN[- ]?UPS?\b|DOMINADA|\bC2B\b|CHEST[- ]TO[- ]BAR|\bT2B\b|\bTTB\b|TOES[- ]TO[- ]BAR|MUSCLE[- ]?UPS?\b|\bRMU\b|\bBMU\b|KNEES[- ]TO[- ]ELBOW|\bK2E\b/,
  noGim: /PULL ?OVER|PULLDOWN|JALON|BANDA ELASTICA/,
  cuerda: /ROPE CLIMB|LEGLESS|\bCUERDA\b/,
  carry: /FARMER|CARRY|SUITCASE|ACARREO/,
  swing: /KB SWING|KETTLEBELL SWING|\bSWINGS?\b/,
  remo: /\bROWS?\b|\bREMO\b/, remoErg: /\bCAL\b|CALORI|\d+\s*M\b|ERG|ROWER|C2\b|CONCEPT/,
  hang: /DEAD ?HANG|\bHANG HOLD|COLGAD|TOWEL HANG|PLATE PINCH|FALSE GRIP HANG/
};
var AGR_PESO_ = { gim: 1, cuerda: 5, pesado: 1.5, carry: 0.2, swing: 0.5, remo: 0.5, hang: 0.2 };   // unidades por rep, por metro o por segundo
var AGR_SNATCH_ = { re: /SNATCH/, no: /\bDB\b|\bKB\b|MUSCLE|BALANCE|DUAL|GRIP DEADLIFT/, rm: 'SNATCH', cods: /^$/ };
function agrUmbral_() { var c = {}; try { c = leerConfig_(); } catch (e) {} return dsNum_(c.agarre_umbral_dia, 70) || 70; }
/** Reps (o metros, o segundos) de una pieza de texto: «4 × 5», «4X30 M», «10», «MAX». */
function agrCant_(pz, mult, ud) {
  var xy = pz.match(/(\d+)(?:\s*-\s*\d+)?\s*[X×]\s*(\d+(?:[.,]\d+)?)/), uno = pz.match(/^(\d+(?:[.,]\d+)?)/);
  if (ud === 'm') { var m = pz.match(/(\d+(?:[.,]\d+)?)\s*(M|METROS?|METERS?)\b/); if (xy && m && pz.indexOf(xy[0]) <= pz.indexOf(m[0])) return (+xy[1]) * dsxNum_(xy[2]); return m ? dsxNum_(m[1]) * mult : 0; }
  if (ud === 's') { var sg = pz.match(/(\d+)\s*(″|"|S\b|SEG|SEC)/); if (xy && sg && pz.indexOf(xy[0]) <= pz.indexOf(sg[0])) return (+xy[1]) * (+xy[2]); return sg ? (+sg[1]) * mult : 0; }
  if (xy) return (+xy[1]) * (+xy[2]);
  if (uno) return dsxNum_(uno[1]) * mult;
  if (/\bMAX\b/.test(pz)) return 10 * mult;
  return 0;
}
/** Carga de agarre de una fila (Fabrik o tuya): { u, det }. El bloque dedicado de agarre (M59) no cuenta como carga. */
function agrCargaFila_(r) {
  var det = { gim: 0, cuerda: 0, pesado: 0, carry: 0, swing: 0, remo: 0, hang: 0 }, fab = dsEsFab_(r);
  if (DS_EXCL_.test(String(r.ESTADO || '')) || /^(MOVILIDAD|CLASE)$/.test(norm(r.ORIGEN).trim())) return { u: 0, det: det };
  if (fab && /PARA LA CLASE/.test(norm(String(r.CONTENIDO || '').slice(0, 60)))) return { u: 0, det: det };
  if (!fab && codigosDe_(r['CÓDIGOS']).indexOf('M59') >= 0) return { u: 0, det: det };
  dsxSecciones_(dsxLineas_(r)).forEach(function (s) {
    s.lineas.forEach(function (t0) {
      var t = dsxSinEtiqueta_(t0), mult = s.mult, inl = t.match(/^(\d+)(?:\s*-\s*\d+)?\s*[X×]\s*\(/);
      if (inl) { mult = +inl[1]; t = t.replace(/^\d+(?:\s*-\s*\d+)?\s*[X×]\s*\(/, '').replace(/\)\s*$/, ''); }
      t.split(/\s\+\s|\s·\s|,\s/).forEach(function (pz0) {
        var pz = dsxSinEtiqueta_(pz0.trim());
        if (AGR_RE_.hang.test(pz)) det.hang += agrCant_(pz, mult, 's') || 20 * mult;
        else if (AGR_RE_.cuerda.test(pz)) det.cuerda += agrCant_(pz, mult);
        else if (AGR_RE_.gim.test(pz) && !AGR_RE_.noGim.test(pz)) det.gim += agrCant_(pz, mult);
        else if (AGR_RE_.carry.test(pz)) det.carry += agrCant_(pz, mult, 'm');
        else if (AGR_RE_.swing.test(pz)) det.swing += agrCant_(pz, mult);
        else if (AGR_RE_.remo.test(pz) && !AGR_RE_.remoErg.test(pz)) det.remo += agrCant_(pz, mult);
      });
    });
  });
  try { [DSX_LIFT_.DL, DSX_LIFT_.CL, AGR_SNATCH_].forEach(function (L0) { det.pesado += dsxPesadas_(dsxCargaFila_(r, L0, false), 75); }); } catch (e) {}
  var u = Object.keys(det).reduce(function (a, k) { return a + det[k] * AGR_PESO_[k]; }, 0);
  return { u: Math.round(u), det: det };
}
/** Carga de agarre por día de la semana: { dias: {iso: u}, total, pico: {iso, u}, umbral, saturados: [iso] }. */
function agrCargaSemana_(filas, lunes) {
  var dias = {}, U = agrUmbral_(), fin = lunes ? sumarDias(lunes, 6) : '9999';
  (filas || []).forEach(function (r) { var d = celdaIso_(r.FECHA); if (!d || (lunes && (d < sumarDias(lunes, -1) || d > fin))) return; var x = agrCargaFila_(r).u; if (x) dias[d] = (dias[d] || 0) + x; });
  var pico = { iso: '', u: 0 }, total = 0;
  Object.keys(dias).forEach(function (d) { if (lunes && d < lunes) return; total += dias[d]; if (dias[d] > pico.u) pico = { iso: d, u: dias[d] }; });
  return { dias: dias, total: total, pico: pico, umbral: U, saturados: Object.keys(dias).filter(function (d) { return dias[d] >= U && (!lunes || d >= lunes); }).sort() };
}
function agrTextoCarga_(C) {
  return 'carga de agarre ' + C.total + ' u/sem' + (C.pico.iso ? ' (pico ' + diaDe_(C.pico.iso).slice(0, 3).toLowerCase() + ' ' + C.pico.u + ')' : '') + ' · umbral ' + C.umbral + '/día' + (C.saturados.length ? ' · saturado ' + C.saturados.map(function (d) { return diaDe_(d).slice(0, 3).toLowerCase(); }).join(', ') : '');
}
/** ¿La fila es RMU, cuerda o tirón pesado? (el agarre dedicado nunca va la víspera ni el mismo día antes). */
var AGR_CRIT_COD_ = /^(W13|M30|FB05|FB06|M49|M36|M37|FB03|FB04|M72|M47)$/, AGR_CRIT_TXT_ = /RING MUSCLE|\bRMU\b|ROPE CLIMB|LEGLESS|WEIGHTED (STRICT )?PULL|DOMINADA (ESTRICTA )?LASTRADA/;
function agrCritico_(r) {
  if (DS_EXCL_.test(String(r.ESTADO || ''))) return '';
  var fab = dsEsFab_(r);
  if (!fab && codigosDe_(r['CÓDIGOS']).some(function (c) { return AGR_CRIT_COD_.test(c); })) return 'RMU, cuerda o tirón pesado';
  var L = dsxLineas_(r);
  if (L.some(function (l) { return AGR_CRIT_TXT_.test(l); })) return /ROPE|LEGLESS|CUERDA/.test(L.join(' ')) && !/RMU|RING MUSCLE/.test(L.join(' ')) ? 'cuerda' : 'RMU o tirón pesado';
  try {
    if (dsxPesadas_(dsxCargaFila_(r, DSX_LIFT_.DL, false), 75) >= 5) return 'peso muerto pesado';
    if (dsxCargaFila_(r, DSX_LIFT_.PULL, false).some(function (e) { return e.pct >= 90; })) return 'pulls pesados';
  } catch (e) {}
  return '';
}
/** Días prohibidos para el agarre dedicado: víspera de un día crítico y el mismo día si lo crítico no es solo de mañana. */
function agrDiasProhibidos_(filas) {
  var ev = {}, por = {};
  (filas || []).forEach(function (r) {
    var q = agrCritico_(r); if (!q) return; var d = celdaIso_(r.FECHA), v = sumarDias(d, -1);
    ev[v] = 1; por[v] = 'víspera de ' + q;
    if (norm(r.TURNO) !== 'AM') { ev[d] = 1; por[d] = 'mismo día, antes de ' + q; }
  });
  return { ev: ev, por: por };
}
/** Día para el agarre dedicado (al final de la sesión de tarde, también tras el metcon de Fabrik): el permitido con menos extras esa tarde. */
function agrHueco_(E, perm) {
  var L = (E.ctx.dias || []).filter(function (d) { return perm[d.iso] && !d.descanso && !d.bloqPM; }).map(function (d) {
    var fabPM = false; try { fabPM = fbFabrikPM_(E, d.iso); } catch (e) {}
    return { iso: d.iso, dia: diaDe_(d.iso), turno: 'PM', puntos: ((d.nExtraX || {}).PM || 0) * 1.5, motivos: [fabPM ? 'al final de la sesión, tras la clase' : 'al final de tu sesión de tarde'], choques: [], sinManana: fabPM };
  }).sort(function (a, b) { return a.puntos - b.puntos || (a.iso < b.iso ? -1 : 1); });
  return L[0] || null;
}
/** Tipo de la exposición idx (0, 1) de la semana: F y R alternas; la que abre la semana cambia cada semana. */
function agrTipo_(lunes, idx) { var w = Math.max(0, Math.round((Date.parse(lunes) - Date.parse('2026-12-07')) / 6048e5)); return (w + idx) % 2 === 0 ? 'F' : 'R'; }
/** Contenido de la exposición: tipo F / R / L (ligero), semana k (1–4) del ciclo de 4 y número de ciclo. */
function agrContenido_(tipo, k, ciclo, motivoL) {
  var ext = 'Extensores con banda 2 × 20 (equilibrio). Sin fallo en el cierre de dedos (poleas).', c = Math.max(1, ciclo || 1), pl = c > 1 ? ' (ciclo ' + c + ': parte de la carga de la S3 anterior +2,5 kg)' : '';
  if (tipo === 'L') return { t: 'Agarre · solo extensores / ligero', min: 6, txt: 'AGARRE · LIGERO (carga alta de agarre ' + (motivoL || 'el día o la víspera') + ')\nExtensores con banda 3 × 20 + colgado pasivo 2 × 20″ sin carga + movilidad de muñeca 1′.\nNo se carga el cierre: el músculo ya va saturado y el objetivo es que el agarre llegue fresco a C2B, T2B, RMU y DL.' };
  if (tipo === 'F') {
    var F = [['Dead hang lastrado 4 × 10″ pesado (carga que deje 2–3″ en reserva)' + pl, 'plate pinch 3 × 15″'],
      ['Dead hang lastrado 4 × 15″ (+5″, misma carga)', 'colgado con falso agarre 3 × 10″'],
      ['Dead hang lastrado 4 × 15″ con +2,5 kg', 'plate pinch 3 × 20″'],
      ['DESCARGA (S4): dead hang lastrado 2 × 10″ con la carga de la S1', 'plate pinch 2 × 15″']][Math.min(4, Math.max(1, k)) - 1];
    return { t: 'Agarre · F (fuerza / isometría)', min: 8, txt: 'AGARRE · F · S' + k + ' de 4 (sube: +5″ o +2,5 kg por semana)\n' + F[0] + ' · 2′\n' + F[1] + ' · 90″\n' + ext };
  }
  var base = Math.min(180, 120 + 20 * (c - 1)), acc = [base, Math.min(180, base + 20), Math.min(180, base + 40), 90][Math.min(4, Math.max(1, k)) - 1];
  var seg = function (s) { return Math.floor(s / 60) + '′' + (s % 60 ? (s % 60) + '″' : ''); };
  var R = [['farmer pesado 3 × 30 m'], ['towel hang 2 × 20″'], ['farmer pesado 3 × 40 m'], ['farmer ligero 2 × 30 m']][Math.min(4, Math.max(1, k)) - 1];
  // v0.49.4 · Pablo 10/12: en R entra una progresión EXIGENTE de T2B (agarre en fatiga: mantenerse en la barra + core indirecto). Colgado acumulado más corto para no saturar.
  var kk = Math.min(4, Math.max(1, k)), r = c - 1, T2B = [
    'T2B · EMOM 6′ × ' + (5 + r) + ' sin soltar la barra (UB)',
    'T2B · EMOM 8′ × ' + (6 + r) + ' UB',
    'T2B en fatiga · 3 × (10 cal + máx. T2B UB) · 2′ entre rondas · no sueltes hasta perder el ritmo',
    'DESCARGA (S4): T2B · EMOM 4′ × ' + (5 + r) + ' UB'][kk - 1];
  var acc2 = Math.round(acc * 0.6);
  return { t: 'Agarre · R (resistencia WOD + T2B)', min: 10, txt: 'AGARRE · R · S' + k + ' de 4 (sube: +1 rep de T2B por minuto y +15–20″ de colgado por semana)\n' + T2B + '\nColgado acumulado ' + seg(acc2) + ' en series · 60″ entre series\n' + R[0] + '\n' + ext + '\nNota: la progresión de T2B trabaja el core de forma indirecta, pero el agarre es lo que más sufre al seguir en la barra con fatiga: es la parte clave de este bloque.' };
}
/**
 * Coloca las 2 exposiciones de agarre (lo llama infRellenar_ tras el resto de SS). X = { filasDe, cobDe, poner, item, F, P, est, sig, R }.
 * Fabrik manda: si un bloque de Fabrik ya trae agarre dedicado, cuenta. Devuelve { puestos, motivo }.
 */
function agrRellenar_(E, X) {
  var c = X.cobDe().filter(function (x) { return x.id === 'AGR-DED'; })[0]; if (!c) return null;
  var D = c.D, U = agrUmbral_(), F = X.F || { k: 1, desc: false }, obj = Math.max(D.min, dsNum_(c.obj, D.min));
  var dias = {}; c.fuentes.forEach(function (f) { if (f.v >= 1) dias[f.iso] = 1; });
  var n0 = Object.keys(dias).length, puestos = [], motivo = '', ciclo = Math.floor(Math.max(0, Math.round((Date.parse(E.lunes) - Date.parse('2026-12-07')) / 6048e5)) / 4) + 1;
  if (c.pFab >= 1) { X.item('AGR-DED', 'SS', 'sí', 'Fabrik lo cubre (no se apila)', ''); return { puestos: [], motivo: 'Fabrik' }; }
  for (var i = n0; i < obj; i++) {
    var s = X.est(); if (s.min + 8 > X.P.max) { motivo = 'tope presupuesto ' + X.P.max + '′'; break; }
    var proh = agrDiasProhibidos_(s.f), ev = Object.assign({}, proh.ev, infCerca_(dias));
    var por = 'Dosis SS · Agarre (' + (i + 1) + '.ª de ' + obj + ' exposiciones, ' + (F.desc ? 'S4 de descarga' : 'S' + F.k + '/4') + '): al final de la sesión, ≥48 h de la otra y nunca la víspera de RMU, cuerda o tirón pesado ni el mismo día antes de ellos. ' + D.fuente;
    var h = X.poner(E, 'M59', por, { propio: true, completo: true, evitar: ev, titulo: 'DOSIS SS · Agarre', etiqueta: 'dosis SS agarre' });
    if (!h || !h.o) { motivo = Object.keys(proh.ev).length ? 'víspera de RMU/cuerda/tirón pesado o ≥48 h' : 'sin hueco'; break; }
    var C = agrCargaSemana_(X.filasDe().filter(function (r) { return r !== h.o; }), E.lunes), hoyU = C.dias[h.iso] || 0, ayerU = C.dias[sumarDias(h.iso, -1)] || 0;
    var tipo = hoyU >= U || ayerU >= U ? 'L' : agrTipo_(E.lunes, i), K = agrContenido_(tipo, F.desc ? 4 : F.k, ciclo, hoyU >= U ? 'el mismo día (' + hoyU + ' ≥ ' + U + ')' : 'la víspera (' + ayerU + ' ≥ ' + U + ')');
    h.o['TÍTULO'] = 'DOSIS SS · ' + K.t; h.o.CONTENIDO = K.txt + '\n\nKPI: ' + D.kpi + '\n\nRegistra: segundos, kg y metros de cada serie'; h.o.MIN = K.min; h.o['CÓDIGOS'] = 'M59';
    h.o['POR QUÉ (cursiva)'] = por + ' Carga de agarre ese día ' + hoyU + ' y la víspera ' + ayerU + ' (umbral ' + U + ').'; h.o._inf = 'SS'; h.o._ds = true; h.o._agr = tipo;
    try { infAlFinal_(E, h.o); } catch (eF) {}
    dias[h.iso] = 1; puestos.push(tipo + ' ' + diaDe_(h.iso).slice(0, 3).toLowerCase()); X.R.anadidos.push(h.o);
    E.log.push('Dosis SS · agarre ' + tipo + ' → ' + diaDe_(h.iso).slice(0, 3).toLowerCase());
  }
  var nT = Object.keys(dias).length;
  X.item('AGR-DED', 'SS', nT >= obj ? 'sí' : nT ? 'parcial' : 'no', nT >= obj ? '' : motivo || 'sin hueco', nT >= obj ? '' : 'semana del ' + infDdmm_(X.sig), puestos.join(', '));
  return { puestos: puestos, motivo: motivo };
}

// ---------- 2 · POTENCIA / EXPLOSIVIDAD (S) ----------
var POT_RE_ = /BOX JUMP|BROAD JUMP|\bCMJ\b|COUNTERMOVEMENT|JUMP SQUAT|SQUAT JUMP|TRAP ?BAR JUMP|DEPTH JUMP|POGO|BOUNDS?\b|SKATER|SPLIT JUMP|MED(ICINE)? ?BALL (THROW|TOSS|SLAM|CHEST)|SCOOP TOSS|ROTATIONAL THROW|LANZAMIENTO|CHEST PASS|PLYO|PLIOMETR|CONTRASTE|FRENCH CONTRAST|HIP THRUST BAL/;
DOSIS_BASE_.push({ id: 'S-POT', tier: 'S', est: 'Potencia / explosividad', comp: 'Contactos y lanzamientos al inicio, en fresco', per: 'Semana', ud: 'exposición', min: 1, opt: 2, tope: 3, obj: 2, umb: 0, medida: 'potencia', cods: 'W07|W08|M52', acc: 'M73',
  intens: '2 exposiciones de 10–15′ al INICIO de la sesión, en fresco: reps bajas y recuperación completa (contactos 40–80, lanzamientos 15–30). Ejes vertical y rotacional prioritarios; también horizontal y lateral. Los saltos cuentan aquí (absorbe la pliometría).',
  fab: 'Sí si un bloque de Fabrik que no es metcon trae saltos, lanzamientos o contraste; los saltos del metcon son carga, no potencia.',
  kpi: 'CMJ (cm o app) · salto horizontal (cm) · lanzamiento rotacional (m) · RSI de pogo si se puede: test en la S3 de cada ciclo',
  fuente: 'Decisión de Pablo 08/12/2026 (potencia S; la pliometría queda dentro). Markovic 2007 (pliometría y salto vertical); Haff y Nimphius 2012 (potencia: intención y recuperación completa); Seitz y Haff 2016 (potenciación por contraste).' });
DS_OBJETIVOS_['S-POT'] = {};
var dsValorFilaV049_ = dsValorFila_;
dsValorFila_ = function (D, r) {
  if (D.medida !== 'potencia') return dsValorFilaV049_(D, r);
  var fab = dsEsFab_(r), cods = codigosDe_(r['CÓDIGOS']), out = function (v, nota) { return { v: v, nota: nota || '', conf: 1 }; }, sal = 0;
  try { sal = saltosDe_(r) || 0; } catch (e) {}
  if (fab && /PARA LA CLASE/.test(norm(String(r.CONTENIDO || '').slice(0, 60)))) return out(0);
  if (!fab) {
    var tiene = cods.some(function (c) { return D.codsL.indexOf(c) >= 0; }) || /POTENCIA \/ EXPLOSIV|CICLO S · POTENCIA/.test(norm(r['TÍTULO'] || ''));
    if (cods.some(function (c) { return /^(R01|R04)$/.test(c); })) return out(0);   // Z6–Z8: es Motor, no potencia
    return out(tiene ? 1 : 0, tiene && sal ? sal + ' contactos' : '');
  }
  if (dsFatiga_(r)) return out(0, sal ? sal + ' saltos en metcon (carga, no potencia)' : '');
  var L = [norm(r['TÍTULO'] || '')].concat(fbLineasUtiles_(r.CONTENIDO));
  return out(L.some(function (l) { return POT_RE_.test(l); }) ? 1 : 0, sal ? sal + ' contactos (Fabrik)' : 'potencia en Fabrik');
};
// Énfasis: el ciclo alterna vertical / rotacional y rota uno de los seis secundarios (6 ciclos = los 8 ejes en 18 semanas).
var POT_PRI_ = [
  { n: 'vertical', s: ['CMJ 4 × 3 (aterrizaje estable, 60″) + box jump 3 × 3 bajando con paso (≈21 contactos)', 'Jump squat ¼ @20–30 % 4 × 3 + trap bar jump 3 × 3, máxima intención (≈21 contactos)', 'Contraste: ¼ de sentadilla 3 × 2 @80 % → 3 CMJ (3 bloques) + TEST CMJ: mejor de 3 (cm o app)'] },
  { n: 'rotacional', s: ['Lanzamiento rotacional con balón medicinal 4–6 kg 3 × 5 por lado: la cadera antes que los brazos (30 lanzamientos)', 'Scoop toss 3 × 4 por lado + lanzamiento rotacional con paso 3 × 4 por lado, balón 6–8 kg (48 lanzamientos)', 'Contraste: landmine rotacional 3 × 3 por lado pesado → 3 lanzamientos rotacionales por lado + TEST lanzamiento rotacional (m, mejor de 3 por lado)'] }
];
var POT_SEC_ = [
  { n: 'bisagra de cadera y ¼ de sentadilla', s: ['KB swing explosivo 3 × 8 (pausa arriba 1″)', 'Hang power clean desde bloques 4 × 2 + hip thrust balístico 3 × 5', 'Contraste: hip thrust pesado 2 × 3 → broad jump 3 × 2 + TEST salto horizontal (cm)'] },
  { n: 'lateral y glúteo medio', s: ['Skater con pausa 2″ al caer 3 × 4+4 (24 contactos)', 'Lateral bounds 3 × 5+5 (30 contactos)', 'Contraste: monster walk con banda 2 × 10 m → lateral bounds continuos 3 × 4+4'] },
  { n: 'tendón pie-rodilla', s: ['Pogo suave 3 × 10 + saltos de tobillo 2 × 10 (50 contactos)', 'Pogo rápido 3 × 15 (45 contactos), contacto mínimo', 'Pogo 2 × 15 + TEST RSI: 10 pogos (altura / tiempo de contacto) si hay app'] },
  { n: 'codo-hombro', s: ['Chest pass contra la pared 3 × 6 + flexiones pliométricas a cajón 3 × 4', 'Flexiones pliométricas 3 × 5 + slam 3 × 6', 'Contraste: press estricto 2 × 3 pesado → 3 flexiones pliométricas (3 bloques) + slam 2 × 6'] },
  { n: 'unilateral de pierna', s: ['Salto unipodal a cajón bajo 3 × 3+3 (aterriza en la misma pierna)', 'Split jumps 3 × 4+4', 'Hop unipodal horizontal 3 × 3+3 + TEST: mejor hop por pierna (cm)'] },
  { n: 'core', s: ['Slam 3 × 6 + lanzamiento por encima de la cabeza hacia atrás 3 × 4', 'Lanzamiento frontal desde rodillas 3 × 5 + slam rotacional 3 × 4 por lado', 'Contraste: pallof press pesado 2 × 8 → lanzamiento rotacional 3 × 3 por lado']}
];
// v0.49.8 · Pablo 10/12: pliometría reabierta pero «muuuuy poco» (proteger la rodilla). APP · CONFIG › plio_contactos_max (20 por sesión).
// Con el modo bajo (por defecto) los énfasis de salto se sustituyen por versiones de baja amplitud; lanzamientos y balísticos sin impacto no cambian.
var POT_BAJO_ = {
  'vertical': ['CMJ 3 × 3 (aterrizaje estable, 60″) + box jump bajo 2 × 3 bajando con paso (15 contactos)', 'Jump squat ¼ @20–30 % 3 × 3 (9 contactos) + trap bar jump 2 × 3 sin rebote', 'Contraste: ¼ de sentadilla 3 × 2 @80 % → 2 CMJ (3 bloques, 6 contactos) + TEST CMJ: mejor de 3'],
  'lateral y glúteo medio': ['Skater con pausa 2″ al caer 2 × 3+3 (12 contactos) + monster walk 2 × 10 m', 'Skater con pausa 3 × 3+3 (18 contactos)', 'Monster walk con banda 2 × 10 m → skater con pausa 2 × 3+3'],
  'tendón pie-rodilla': ['Pogo suave 2 × 10 (20 contactos) + isométrico de gemelo a una pierna 3 × 30″', 'Pogo suave 2 × 10 + saltos de tobillo 1 × 10 (30 contactos máx.; si la rodilla avisa, solo 20)', 'Pogo 2 × 10 + TEST RSI: 10 pogos si hay app'],
  'unilateral de pierna': ['Step-down lateral 3″ 3 × 5+5 + salto unipodal a cajón bajo 2 × 2+2 (8 contactos)', 'Salto unipodal a cajón bajo 3 × 2+2 (12 contactos), aterrizaje en la misma pierna', 'Hop unipodal horizontal corto 2 × 2+2 + TEST: mejor hop por pierna (cm)']
};
function plioBajo_() { var c = {}; try { c = leerConfig_(); } catch (e) {} return !/^NO$/i.test(String(c.plio_bajo || 'Sí').trim()); }
function plioMax_() { var c = {}; try { c = leerConfig_(); } catch (e) {} return dsNum_(c.plio_contactos_max, 20) || 20; }
var POT_FASE_ = ['S1 aprendizaje (baja intensidad, técnica de aterrizaje y de lanzamiento)', 'S2 más intención / carga', 'S3 complejos de contraste + test'];
function potCiclo_(ini) { return Math.max(0, Math.floor(Math.round((Date.parse(ini || hoyIso_()) - Date.parse('2026-12-07')) / 6048e5) / 3)); }
function potEnfasis_(ini) { var c = potCiclo_(ini); return { pri: POT_PRI_[c % 2], sec: POT_SEC_[c % POT_SEC_.length], ciclo: c + 1 }; }
/** Semana k (0–2) del ciclo que empezó el lunes ini. */
function potSemana_(k, ini, sinOp) {
  var X = potEnfasis_(ini), op = '', bajo = sinOp ? true : plioBajo_(), mx = sinOp ? 20 : plioMax_();
  if (!sinOp) try {   // modo operación: solo si hay op_fecha_* (los saltos al % de la vuelta de la pliometría)
    if (opFechas_()) { var F = plioFase_(sumarDias(ini || hoyIso_(), 7 * k + 3)); if (F.pct < 1) op = '\nModo operación (' + F.txt + '): saltos al ' + Math.round(F.pct * 100) + ' % (' + (F.pct ? 'haz solo ese % de los contactos' : 'sin saltos') + '); lanzamientos y balísticos sin impacto sí, si la clínica permite el esfuerzo.'; }
  } catch (e) {}
  return 'Énfasis del ciclo ' + X.ciclo + ': ' + X.pri.n + ' + ' + X.sec.n + ' · ' + POT_FASE_[k] + '\n' +
    'Calentamiento: 3′ de saltos suaves y lanzamientos ligeros (no cuentan).\n' +
    'A) ' + (bajo && POT_BAJO_[X.pri.n] ? POT_BAJO_[X.pri.n][k] : X.pri.s[k]) + ' · recuperación completa (60–90″)\nB) ' + (bajo && POT_BAJO_[X.sec.n] ? POT_BAJO_[X.sec.n][k] : X.sec.s[k]) + ' · recuperación completa\n' +
    (bajo ? 'Pliometría al mínimo (proteger la rodilla): máx. ' + mx + ' contactos por sesión, solo baja amplitud; nada de depth jumps, bounds continuos ni split jumps. Los lanzamientos no cuentan. Rodilla >3/10 corta y la siguiente sesión va sin saltos.' : 'Dosis: contactos 40–80 y lanzamientos 15–30 por sesión, 10–15′.') + ' Corta si baja la altura o la distancia (calidad > volumen).' + op;
}
var CS_POT_ = { id: 'S-POT', n: 'Potencia', fam: 'potencia', c: 'W07', min: 13, op: ['impacto_carrera', 'ejercicio_intenso'], inicio: true, var: 'intención y carga (una variable por semana: S1 técnica → S2 carga/intención → S3 contraste)',
  kpi: 'CMJ (cm o app) · salto horizontal (cm) · lanzamiento rotacional (m) · RSI de pogo si se puede (test en la S3)',
  s: [0, 1, 2].map(function (k) { return potSemana_(k, '2026-12-07', true); }), sDe: function (k, ini) { return potSemana_(k, ini); },
  ciencia: 'Fisiología: ciclo estiramiento-acortamiento y rigidez tendinosa (Markovic 2007); la potencia mejora con intención máxima y recuperación completa, en fresco (Haff y Nimphius 2012). S3: potenciación por contraste (Seitz y Haff 2016). Biología: tendones pie-rodilla y codo-hombro con contactos y lanzamientos dosificados. Al inicio de la sesión, nunca tras el metcon.' };
CICLOS_S_.push(CS_POT_); CS_POR_['S-POT'] = CS_POT_;

// ---------- 3 · EMOM DE REFERENCIA ----------
var EMR_BASE_ = { thr: 42.5, bur: 15, kmh: 19, cal: 12 }, EMR_VARS_ = ['thr', 'bur', 'motor'];
function emomRefNivel_(n) {
  n = Math.max(1, parseInt(n, 10) || 1); var o = { n: n, thr: EMR_BASE_.thr, bur: EMR_BASE_.bur, kmh: EMR_BASE_.kmh, cal: EMR_BASE_.cal, cambio: 'nivel de partida' };
  for (var i = 2; i <= n; i++) {
    var v = EMR_VARS_[(i - 2) % 3];
    if (v === 'thr') { o.thr += 2.5; o.cambio = '+2,5 kg thruster'; } else if (v === 'bur') { o.bur += 1; o.cambio = '+1 burpee'; } else { o.kmh += 0.5; o.cal += 1; o.cambio = '+0,5 km/h (o +1 cal)'; }
  }
  return o;
}
function emomRefNum_(v) { return String(v).replace('.', ','); }
function emomRefContenido_(n) {
  var L = emomRefNivel_(n), sig = emomRefNivel_(L.n + 1);
  return 'EMOM DE REFERENCIA · nivel ' + L.n + ' (cambió: ' + L.cambio + ')\n4 RONDAS × (4′ trabajo + 2′ descanso) = 24′\nMIN 1: 15 THRUSTERS ' + emomRefNum_(L.thr) + ' kg\nMIN 2: ' + L.bur + ' BURPEES TO TARGET (o sobre la barra)\nMIN 3: carrera a ' + emomRefNum_(L.kmh) + ' km/h (o ' + L.cal + ' cal remo/ski)\nMIN 4: carrera a ' + emomRefNum_(L.kmh) + ' km/h (o ' + L.cal + ' cal remo/ski)\nDESCANSO 120″\n\n' +
    'Sube al nivel ' + sig.n + ' (' + sig.cambio + ') si completas las 4 rondas con RPE ≤8 sin perder un minuto.\nRegistra: rondas completas (0–4), minutos perdidos y RPE (p. ej. «4/4 · 0 perdidos»).';
}
/** ¿Sube de nivel? r = { rondas, rpe, perdidos }. Solo con las 4 rondas completas, RPE ≤8 y ningún minuto perdido. */
function emomRefEvaluar_(nivel, r) {
  nivel = Math.max(1, parseInt(nivel, 10) || 1); r = r || {};
  var ok = (+r.rondas || 0) >= 4 && (+r.rpe || 10) <= 8 && !(+r.perdidos || 0);
  return { sube: ok, nivel: ok ? nivel + 1 : nivel, motivo: ok ? 'sube al nivel ' + (nivel + 1) + ' (' + emomRefNivel_(nivel + 1).cambio + ')' : 'se repite el nivel ' + nivel + ' (' + ((+r.rondas || 0) < 4 ? (+r.rondas || 0) + '/4 rondas' : (+r.perdidos || 0) ? r.perdidos + ' min perdidos' : 'RPE ' + r.rpe + ' > 8') + ')' };
}
function emomRefCfg_(c) {
  c = c || (function () { try { return leerConfig_(); } catch (e) { return {}; } })();
  return { nivel: Math.max(1, parseInt(c.emom_ref_nivel, 10) || 1), desde: celdaIso_(c.emom_ref_desde) || '2026-12-14', cada: Math.max(2, Math.min(3, parseInt(c.emom_ref_cada, 10) || 2)) };
}
/** ¿Toca el EMOM de referencia la semana del lunes? (cada 2–3 semanas desde emom_ref_desde; no en S4 ni con rampa de modo operación). */
function emomRefToca_(lunes, plan, cfg, fase) {
  var C = emomRefCfg_(cfg);
  if (lunes < C.desde) return { toca: false, motivo: 'empieza la semana del ' + isoAFecha(C.desde).slice(0, 5) };
  if (fase && fase.desc) return { toca: false, motivo: 'S4 de descarga: se pasa a la semana siguiente' };
  try { if (opFechas_() && opRampa_(sumarDias(lunes, 3), ['intensidad']) < 1) return { toca: false, motivo: 'modo operación: rampa de intensidad' }; } catch (e) {}
  var ult = '';
  (plan || []).forEach(function (r) { var d = celdaIso_(r.FECHA); if (d && d < lunes && /EMOM DE REFERENCIA/.test(norm(r['TÍTULO'] || '')) && !DS_EXCL_.test(String(r.ESTADO || '')) && d > ult) ult = d; });
  if (ult && Date.parse(lunes) - Date.parse(lunesDe_(ult)) < C.cada * 6048e5) return { toca: false, motivo: 'el último fue el ' + isoAFecha(ult).slice(0, 5) + ' (cada ' + C.cada + '–3 semanas)', ultima: ult };
  return { toca: true, nivel: C.nivel, ultima: ult, motivo: ult ? 'último el ' + isoAFecha(ult).slice(0, 5) : 'primera vez' };
}
// El generador lo coloca en el hueco Z6–Z8 de la semana (sustituye a la variante P1–P4: mismos 2 intensos y 48 h).
var bloqueZ68V049_ = bloqueZ68_;
bloqueZ68_ = function (s, lunes) {
  try {
    if (!/V01/.test(s['CÓDIGOS'] || '')) {
      var fase = null; try { fase = infFase_(lunes); } catch (e) {}
      var T = emomRefToca_(lunes, listar_(HOJAS.PLAN), null, fase);
      if (T.toca) {
        var b = (biblioteca_().filter(function (r) { return r.ID === 'EMR'; })[0]) || {};
        return Object.assign({}, s, { 'TÍTULO': 'EMOM DE REFERENCIA · nivel ' + T.nivel, CONTENIDO: emomRefContenido_(T.nivel) + (b['DÓNDE VA EN LA SESIÓN'] ? '\n\nDónde va: ' + b['DÓNDE VA EN LA SESIÓN'] : ''),
          'CÓDIGOS': 'R01', MIN: 30, INTENSIDAD: '🔴 Z6–Z8', CANTIDAD: '',
          'POR QUÉ (cursiva)': 'Benchmark Z6–Z8 cada 2–3 semanas (' + T.motivo + '): ocupa el hueco Z6–Z8 de la semana, así que cuenta como uno de los 2 intensos y respeta las 48 h. Nivel ' + T.nivel + ' (APP · CONFIG › emom_ref_nivel).',
          'CIENCIA (técnica · fisiología · biología)': b['CIENCIA (fisiología · biología)'] || '', INTERFERENCIAS: 'Evitar: pierna cargada o calidad de carrera al día siguiente.', ALTERNATIVAS: '' });
      }
    }
  } catch (e) { Logger.log('EMOM de referencia: ' + e); }
  return bloqueZ68V049_(s, lunes);
};
/** Lee rondas y minutos perdidos de un texto de registro («4/4 · 0 perdidos», «3 rondas, perdí 1 minuto»). */
function emomRefLeer_(txt) {
  var t = norm(txt || ''), r = t.match(/(\d)\s*\/\s*4/) || t.match(/(\d)\s*RONDAS?/), p = t.match(/(\d+)\s*(MIN(UTOS?)?\s*)?PERDID/) || t.match(/PERD[IÍ]\s*(\d+)/);
  return { rondas: r ? +r[1] : null, perdidos: /SIN PERDER/.test(t) ? 0 : p ? +p[1] : /PERD/.test(t) ? 1 : 0 };
}
/** Guarda el registro (APP · CONFIG › emom_ref_registro, últimos 30) y sube el nivel si toca. x = { fecha, rondas, perdidos, rpe }. */
function emomRefRegistrar_(x) {
  var C = emomRefCfg_(), E = emomRefEvaluar_(C.nivel, x), L = [];
  try { L = JSON.parse(leerConfig_().emom_ref_registro || '[]'); } catch (e) { L = []; }
  L.push({ f: x.fecha || hoyIso_(), n: C.nivel, r: x.rondas, p: x.perdidos || 0, rpe: x.rpe || '' }); L = L.slice(-30);
  ponerConfig_('emom_ref_registro', JSON.stringify(L), 'v0.49 · EMOM de referencia: registro de nivel, rondas completas, minutos perdidos y RPE');
  if (E.sube) ponerConfig_('emom_ref_nivel', String(E.nivel), 'v0.49 · nivel vigente del EMOM de referencia (sube con 4 rondas, RPE ≤8 y sin perder un minuto)');
  return E;
}
var guardarRegistroV049_ = guardarRegistro_;
guardarRegistro_ = function (r) {
  var o = guardarRegistroV049_(r);
  try {
    var tit = String(o.BLOQUE || ''); if (!/EMOM DE REFERENCIA/.test(norm(tit)) && o.ID_PLAN) tit = (listar_(HOJAS.PLAN).filter(function (p) { return p.ID === o.ID_PLAN; })[0] || {})['TÍTULO'] || '';
    if (/EMOM DE REFERENCIA/.test(norm(tit)) && o.HECHO !== 'No') {
      var x = emomRefLeer_([o.RESULTADO, o.NOTAS, o.FEEDBACK].join(' · '));
      if (x.rondas != null) { var E = emomRefRegistrar_({ fecha: celdaIso_(o.FECHA), rondas: x.rondas, perdidos: x.perdidos, rpe: dsNum_(o.RPE, 10) }); o.emomRef = E.motivo; }
    }
  } catch (e) { Logger.log('EMOM de referencia · registro: ' + e); }
  return o;
};

// ---------- 4 · «configurar»: claves y filas antiguas de MOTOR · DOSIS ----------
var prepararDosisV049_ = prepararDosis_;
prepararDosis_ = function () {
  var c = leerConfig_(), n = 0, def = function (k, v, nota) { if (c[k] === undefined) { ponerConfig_(k, v, nota); n++; } };
  def('agarre_umbral_dia', '70', 'v0.49 · umbral de saturación de agarre por día (unidades: 1 por rep de tirón gimnástico, 5 por cuerda, 1,5 por rep ≥75 % de DL/clean/snatch, 1 por cada 5 m de farmer o 5″ de colgado, 0,5 por swing o remo). Si el día o la víspera lo pasan, el agarre dedicado es solo extensores/ligero');
  def('emom_ref_nivel', '1', 'v0.49 · nivel vigente del EMOM de referencia (sube con 4 rondas, RPE ≤8 y sin perder un minuto; una variable por nivel)');
  def('emom_ref_desde', "'2026-12-14", 'v0.49 · desde qué lunes se programa el EMOM de referencia en el hueco Z6–Z8');
  def('emom_ref_cada', '2', 'v0.49 · cada cuántas semanas (2 o 3) va el EMOM de referencia; la S4 de descarga lo pasa a la siguiente');
  var msg = prepararDosisV049_(), m2 = 0;
  try {   // agarre sale de A y la pliometría queda dentro de potencia: sus filas antiguas se desactivan (no se borran)
    listarHoja_(HOJAS.DOSIS).forEach(function (r) { var id = String(r.ID).trim(); if ((id === 'A-AGARRE' || id === 'S-PLIO') && !/^NO$/i.test(String(r.ACTIVA || '').trim())) { actualizarFila_(HOJAS.DOSIS, r._fila, { ACTIVA: 'No' }); m2++; } });
  } catch (e) {}
  return msg + (n ? ' · ' + n + ' claves v0.49 (agarre / EMOM)' : '') + (m2 ? ' · ' + m2 + ' filas antiguas desactivadas (A-AGARRE → AGR-DED, S-PLIO → S-POT)' : '');
};
