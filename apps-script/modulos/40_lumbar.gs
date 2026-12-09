// ===================== v0.49.2 · LOW BACK / LUMBAR (SS) · Pablo 09/12/2026 =====================
/*
 * «Clave de la transferencia total y de la estabilidad de la fuerza. Hay que trabajarlo con mucho cuidado.»
 * Mismo esquema que el agarre (37): la mejora se garantiza por dosis suficiente y progresión, con control de saturación.
 *   · Carga lumbar (contable) por día, leída del CONTENIDO de Fabrik y de los extras: peso muerto ≥75 % (×1,5 por rep), clean/snatch ≥75 % (×1),
 *     back squat ≥75 % (×1), front squat ≥75 % (×0,5), good morning (×1), sandbag (×1), back/hip extension ajena (×0,5), GHD sit-up y KB swing (×0,3).
 *     Umbral por día: APP · CONFIG › lumbar_umbral_dia (40). Si el día o la víspera lo pasan → el bloque es solo isométrico suave / McGill (L).
 *   · Dedicado: 2 exposiciones/semana de 8–10′, AL FINAL de la sesión (los erectores nunca llegan fatigados a la barra), ≥48 h entre ellas,
 *     nunca la víspera de peso muerto pesado / haltero pesado ni el mismo día antes de ellos. R (resistencia isométrica) y F (fuerza dinámica sin
 *     flexión cargada) alternas; progresión semanal y S4 de descarga. Sin flexión lumbar cargada (Jefferson curl) hasta tener línea base sin dolor.
 *   · Seguridad: columna neutra; dolor >3/10 corta y la siguiente exposición pasa a L.
 *   · v0.49.3 (Pablo 09/12): incluye TODA la musculatura que rodea la columna. Cada exposición = parte de extensores (R/F) + 1 complemento
 *     rotatorio: lateral (cuadrado lumbar, oblicuos), antirrotación, antiextensión (transverso, recto) y torácica (extensores torácicos).
 *     El core de la capa A (A-CORE) queda absorbido aquí.
 *   · KPI: Sorensen (isométrico de extensores en banco) 2027 ≥150″ · 2028 ≥180″; back extension con +20 kg × 10 controlada. Línea base: test en la S1.
 * Repo público: sin datos de salud; marcas y registros se leen del Sheet.
 */
var LUM_RE_ = {
  gm: /GOOD ?MORNINGS?|BUENOS D[IÍ]AS/,
  ext: /BACK EXTENSIONS?|HIP EXTENSIONS?|REVERSE HYPER|HIPEREXTENSI|EXTENSI[OÓ]N LUMBAR/,
  sandbag: /SANDBAG/,
  ghd: /GHD SIT[- ]?UPS?|\bGHD\b/,
  swing: /KB SWING|KETTLEBELL SWING|\bSWINGS?\b/
};
var LUM_PESO_ = { pesado: 1, gm: 1, sandbag: 1, ext: 0.5, ghd: 0.3, swing: 0.3 };
function lumUmbral_() { var c = {}; try { c = leerConfig_(); } catch (e) {} return dsNum_(c.lumbar_umbral_dia, 40) || 40; }
/** Carga lumbar de una fila: { u, det }. El bloque dedicado (M75) no cuenta como carga. */
function lumCargaFila_(r) {
  var det = { pesado: 0, gm: 0, sandbag: 0, ext: 0, ghd: 0, swing: 0 }, fab = dsEsFab_(r);
  if (DS_EXCL_.test(String(r.ESTADO || '')) || /^(MOVILIDAD|CLASE)$/.test(norm(r.ORIGEN).trim())) return { u: 0, det: det };
  if (fab && /PARA LA CLASE/.test(norm(String(r.CONTENIDO || '').slice(0, 60)))) return { u: 0, det: det };
  if (!fab && codigosDe_(r['CÓDIGOS']).indexOf('M75') >= 0) return { u: 0, det: det };
  dsxSecciones_(dsxLineas_(r)).forEach(function (s) {
    s.lineas.forEach(function (t0) {
      var t = dsxSinEtiqueta_(t0), mult = s.mult, inl = t.match(/^(\d+)(?:\s*-\s*\d+)?\s*[X×]\s*\(/);
      if (inl) { mult = +inl[1]; t = t.replace(/^\d+(?:\s*-\s*\d+)?\s*[X×]\s*\(/, '').replace(/\)\s*$/, ''); }
      t.split(/\s\+\s|\s·\s|,\s/).forEach(function (pz0) {
        var pz = dsxSinEtiqueta_(pz0.trim());
        if (LUM_RE_.gm.test(pz)) det.gm += agrCant_(pz, mult);
        else if (LUM_RE_.ext.test(pz)) det.ext += agrCant_(pz, mult);
        else if (LUM_RE_.sandbag.test(pz)) det.sandbag += agrCant_(pz, mult);
        else if (LUM_RE_.ghd.test(pz)) det.ghd += agrCant_(pz, mult);
        else if (LUM_RE_.swing.test(pz)) det.swing += agrCant_(pz, mult);
      });
    });
  });
  try {
    det.pesado += 1.5 * dsxPesadas_(dsxCargaFila_(r, DSX_LIFT_.DL, false), 75);
    det.pesado += dsxPesadas_(dsxCargaFila_(r, DSX_LIFT_.CL, false), 75) + dsxPesadas_(dsxCargaFila_(r, AGR_SNATCH_, false), 75) + dsxPesadas_(dsxCargaFila_(r, DSX_LIFT_.BS, false), 75);
    det.pesado += 0.5 * dsxPesadas_(dsxCargaFila_(r, DSX_LIFT_.FS, false), 75);
  } catch (e) {}
  var u = Object.keys(det).reduce(function (a, k) { return a + det[k] * LUM_PESO_[k]; }, 0);
  return { u: Math.round(u), det: det };
}
function lumCargaSemana_(filas, lunes) {
  var dias = {}, U = lumUmbral_(), fin = lunes ? sumarDias(lunes, 6) : '9999';
  (filas || []).forEach(function (r) { var d = celdaIso_(r.FECHA); if (!d || (lunes && (d < sumarDias(lunes, -1) || d > fin))) return; var x = lumCargaFila_(r).u; if (x) dias[d] = (dias[d] || 0) + x; });
  var pico = { iso: '', u: 0 }, total = 0;
  Object.keys(dias).forEach(function (d) { if (lunes && d < lunes) return; total += dias[d]; if (dias[d] > pico.u) pico = { iso: d, u: dias[d] }; });
  return { dias: dias, total: total, pico: pico, umbral: U, saturados: Object.keys(dias).filter(function (d) { return dias[d] >= U && (!lunes || d >= lunes); }).sort() };
}
function lumTextoCarga_(C) {
  return 'carga lumbar ' + C.total + ' u/sem' + (C.pico.iso ? ' (pico ' + diaDe_(C.pico.iso).slice(0, 3).toLowerCase() + ' ' + C.pico.u + ')' : '') + ' · umbral ' + C.umbral + '/día' + (C.saturados.length ? ' · saturado ' + C.saturados.map(function (d) { return diaDe_(d).slice(0, 3).toLowerCase(); }).join(', ') : '');
}
/** ¿Bisagra o haltero pesado? (el lumbar dedicado nunca va la víspera ni el mismo día antes). */
function lumCritico_(r) {
  if (DS_EXCL_.test(String(r.ESTADO || ''))) return '';
  try {
    if (dsxPesadas_(dsxCargaFila_(r, DSX_LIFT_.DL, false), 75) >= 5) return 'peso muerto pesado';
    if (dsxPesadas_(dsxCargaFila_(r, DSX_LIFT_.CL, false), 80) + dsxPesadas_(dsxCargaFila_(r, AGR_SNATCH_, false), 80) >= 6) return 'haltero pesado';
    if (dsxPesadas_(dsxCargaFila_(r, DSX_LIFT_.BS, false), 80) >= 8) return 'sentadilla pesada';
  } catch (e) {}
  if (!dsEsFab_(r) && codigosDe_(r['CÓDIGOS']).some(function (c) { return /^(FB01|FB02|FB03|M72|M70)$/.test(c); })) return 'fuerza pesada';
  return '';
}
function lumDiasProhibidos_(filas) {
  var ev = {}, por = {};
  (filas || []).forEach(function (r) {
    var q = lumCritico_(r); if (!q) return; var d = celdaIso_(r.FECHA), v = sumarDias(d, -1);
    ev[v] = 1; por[v] = 'víspera de ' + q;
    if (norm(r.TURNO) !== 'AM') { ev[d] = 1; por[d] = 'mismo día, antes de ' + q; }
  });
  return { ev: ev, por: por };
}
function lumTipo_(lunes, idx) { var w = Math.max(0, Math.round((Date.parse(lunes) - Date.parse('2026-12-14')) / 6048e5)); return (w + idx) % 2 === 0 ? 'R' : 'F'; }
/** Contenido: R (isométrico de resistencia) / F (fuerza dinámica sin flexión cargada) / L (ligero, McGill), semana k (1–4) y ciclo. */
/** v0.49.3 · Complemento de la musculatura que rodea la columna, rotatorio por semana y exposición. */
var LUM_COMP_ = [
  ['Lateral (cuadrado lumbar, oblicuos)', ['Plancha lateral 3 × 20″ por lado', 'Plancha lateral 3 × 30″ por lado', 'Suitcase carry 3 × 20 m por lado (KB pesada) + plancha lateral 2 × 30″', 'Plancha lateral 2 × 20″ por lado']],
  ['Antirrotación (oblicuos, transverso)', ['Pallof press 3 × 8+8 con banda', 'Pallof press 3 × 10+10, 2″ de pausa', 'Pallof hold 3 × 20″ por lado en media rodilla', 'Pallof press 2 × 8+8 ligero']],
  ['Antiextensión (transverso, recto abdominal)', ['Dead bug 3 × 6+6 lento', 'Dead bug con banda 3 × 8+8', 'Rueda abdominal de rodillas 3 × 6 (sin arquear)', 'Dead bug 2 × 6+6']],
  ['Torácica (extensores torácicos, escápula)', ['Y-T-W en banco inclinado 2 × 8 cada letra (discos ligeros)', 'Extensión torácica en banco 3 × 10 + Y-T 2 × 8', 'Y-T-W 3 × 8 con 1–2 kg', 'Y-T-W 2 × 8 sin carga']]
];
function lumComplemento_(lunes, idx, k) {
  var w = Math.max(0, Math.round((Date.parse(lunes || '2026-12-14') - Date.parse('2026-12-14')) / 6048e5)), C = LUM_COMP_[(w * 2 + (idx || 0)) % LUM_COMP_.length];
  return { foco: C[0], txt: C[1][Math.min(4, Math.max(1, k)) - 1] };
}
function lumContenido_(tipo, k, ciclo, motivoL, comp) {
  var c = Math.max(1, ciclo || 1), kk = Math.min(4, Math.max(1, k)), seg = ['Columna neutra, glúteo apretado, sin hiperextender. Dolor >3/10 corta y la siguiente exposición es ligera.'];
  if (tipo === 'L') return { t: 'Low back · ligero (McGill)', min: 8, txt: 'LOW BACK · LIGERO (carga lumbar alta ' + (motivoL || 'el día o la víspera') + ')\nMcGill: curl-up 3 × 10″ · plancha lateral 3 × 10″ por lado · bird dog 3 × 6+6 con 5″ de pausa (pirámide descendente 5-3-1 si va bien).\nNada de carga: el objetivo es resistencia del tronco sin sumar fatiga a los erectores.\n' + seg[0] };
  if (tipo === 'R') {
    var b = 30 + 10 * (c - 1), h = [b, b + 10, b + 20, 30][kk - 1];
    return { t: 'Low back · R (resistencia isométrica)', min: 8, txt: 'LOW BACK · R · S' + kk + ' de 4 (sube: +10″ por semana)\n' + (kk === 4 ? 'DESCARGA (S4): ' : '') + 'Isométrico de extensores en banco de back extension (o GHD) a 0° 3 × ' + h + '″ · 60″ entre series\nBird dog 2 × 6+6 con 5″ de pausa\n' + (comp ? 'Columna · ' + comp.foco + ': ' + comp.txt + '\n' : '') + seg[0] };
  }
  var F = [['Back extension 3 × 10 sin carga, 2″ arriba', 'reverse hyper ligero 2 × 12 (o hip thrust 2 × 10)'],
    ['Back extension 3 × 10 con +5 kg (disco al pecho)', 'reverse hyper 2 × 12'],
    ['Back extension 3 × 8 con +10 kg', 'good morning con barra ligera 2 × 8 @RPE 6, rango controlado'],
    ['DESCARGA (S4): back extension 2 × 10 sin carga', 'bird dog 2 × 6+6']][kk - 1];
  var pl = c > 1 ? ' (ciclo ' + c + ': parte de la carga de la S3 anterior +2,5–5 kg)' : '';
  return { t: 'Low back · F (fuerza sin flexión cargada)', min: 9, txt: 'LOW BACK · F · S' + kk + ' de 4 (sube: +5 kg por semana)' + pl + '\n' + F[0] + ' · 90″\n' + F[1] + ' · 60″\n' + (comp ? 'Columna · ' + comp.foco + ': ' + comp.txt + '\n' : '') + 'Tempo 2″ arriba / 2″ abajo. Sin flexión lumbar cargada (nada de Jefferson curl) hasta tener línea base sin dolor.\n' + seg[0] };
}
/** Coloca las 2 exposiciones de low back (lo llama infRellenar_ tras el agarre). Mismo X que agrRellenar_. */
function lumRellenar_(E, X) {
  var c = X.cobDe().filter(function (x) { return x.id === 'LUM-DED'; })[0]; if (!c) return null;
  var D = c.D, U = lumUmbral_(), F = X.F || { k: 1, desc: false }, obj = Math.max(D.min, dsNum_(c.obj, D.min));
  var dias = {}; c.fuentes.forEach(function (f) { if (f.v >= 1) dias[f.iso] = 1; });
  var n0 = Object.keys(dias).length, puestos = [], motivo = '', ciclo = Math.floor(Math.max(0, Math.round((Date.parse(E.lunes) - Date.parse('2026-12-14')) / 6048e5)) / 4) + 1;
  if (c.pFab >= 1) { X.item('LUM-DED', 'SS', 'sí', 'Fabrik lo cubre (no se apila)', ''); return { puestos: [], motivo: 'Fabrik' }; }
  for (var i = n0; i < obj; i++) {
    var s = X.est(); if (s.min + 8 > X.P.max) { motivo = 'tope presupuesto ' + X.P.max + '′'; break; }
    var proh = lumDiasProhibidos_(s.f), ev = Object.assign({}, proh.ev, infCerca_(dias));
    var por = 'Dosis SS · Low back (' + (i + 1) + '.ª de ' + obj + ', ' + (F.desc ? 'S4 de descarga' : 'S' + F.k + '/4') + '): al final de la sesión, ≥48 h de la otra y nunca la víspera de peso muerto, haltero o sentadilla pesados ni el mismo día antes. ' + D.fuente;
    var h = X.poner(E, 'M75', por, { propio: true, completo: true, evitar: ev, titulo: 'DOSIS SS · Low back', etiqueta: 'dosis SS low back' });
    if (!h || !h.o) { motivo = Object.keys(proh.ev).length ? 'víspera de bisagra/haltero pesado o ≥48 h' : 'sin hueco'; break; }
    var C = lumCargaSemana_(X.filasDe().filter(function (r) { return r !== h.o; }), E.lunes), hoyU = C.dias[h.iso] || 0, ayerU = C.dias[sumarDias(h.iso, -1)] || 0;
    var tipo = hoyU >= U || ayerU >= U ? 'L' : lumTipo_(E.lunes, i), K = lumContenido_(tipo, F.desc ? 4 : F.k, ciclo, hoyU >= U ? 'el mismo día (' + hoyU + ' ≥ ' + U + ')' : 'la víspera (' + ayerU + ' ≥ ' + U + ')', lumComplemento_(E.lunes, i, F.desc ? 4 : F.k));
    h.o['TÍTULO'] = 'DOSIS SS · ' + K.t; h.o.CONTENIDO = K.txt + '\n\nKPI: ' + D.kpi + '\n\nRegistra: segundos, kg y reps de cada serie y molestia lumbar (0 = nada · 10 = dolor máximo)'; h.o.MIN = K.min; h.o['CÓDIGOS'] = 'M75';
    h.o['POR QUÉ (cursiva)'] = por + ' Carga lumbar ese día ' + hoyU + ' y la víspera ' + ayerU + ' (umbral ' + U + ').'; h.o._inf = 'SS'; h.o._ds = true; h.o._lum = tipo;
    try { infAlFinal_(E, h.o); } catch (eF) {}
    dias[h.iso] = 1; puestos.push(tipo + ' ' + diaDe_(h.iso).slice(0, 3).toLowerCase()); X.R.anadidos.push(h.o);
    E.log.push('Dosis SS · low back ' + tipo + ' → ' + diaDe_(h.iso).slice(0, 3).toLowerCase());
  }
  var nT = Object.keys(dias).length;
  X.item('LUM-DED', 'SS', nT >= obj ? 'sí' : nT ? 'parcial' : 'no', nT >= obj ? '' : motivo || 'sin hueco', nT >= obj ? '' : 'semana del ' + infDdmm_(X.sig), puestos.join(', '));
  return { puestos: puestos, motivo: motivo };
}

// ---------- v0.49.3 · el core de la capa A queda dentro de Low back (SS) ----------
(function () { for (var i = DOSIS_BASE_.length - 1; i >= 0; i--) if (DOSIS_BASE_[i].id === 'A-CORE') DOSIS_BASE_.splice(i, 1); })();
var prepararDosisV0492_ = prepararDosis_;
prepararDosis_ = function () {
  var c = leerConfig_(), n = 0;
  if (c.lumbar_umbral_dia === undefined) { ponerConfig_('lumbar_umbral_dia', '40', 'v0.49.2 · umbral de carga lumbar por día (1,5 por rep ≥75 % de peso muerto; 1 por rep ≥75 % de clean, snatch o back squat, good morning y sandbag; 0,5 front squat y back extension; 0,3 GHD y swing). Si el día o la víspera lo pasan, el low back dedicado es ligero (McGill).'); n++; }
  var msg = prepararDosisV0492_(), m2 = 0;
  try { listarHoja_(HOJAS.DOSIS).forEach(function (r) { if (String(r.ID).trim() === 'A-CORE' && !/^NO$/i.test(String(r.ACTIVA || '').trim())) { actualizarFila_(HOJAS.DOSIS, r._fila, { ACTIVA: 'No' }); m2++; } }); } catch (e) {}
  return msg + (n ? ' · clave lumbar_umbral_dia' : '') + (m2 ? ' · A-CORE desactivada (el core va dentro de Low back, SS)' : '');
};
