// ===================== v0.49 · EVOLUCIÓN DE CICLOS (Pablo, 08/12/2026) =====================
/*
 * Vista por estímulo, en línea de tiempo y compacta:
 *   · ciclos PASADOS: fechas, pasos S1–S3 (con lo hecho), KPI de cierre y resultado;
 *   · ciclo ACTUAL: semana k de n y qué toca;
 *   · ciclos PREVISTOS: por la fórmula de prioridad que ya usa el generador (dsPrioridad_ vía cicloCarencias_: distancia al objetivo × tier ×
 *     días sin estímulo × feedback), con la semana desde la que podrían abrirse.
 * Fuentes: MOTOR · CICLOS S (ciclos S), MOTOR · FUERZA BASE (progresiones de fuerza) y el bloque M73 de la cadena pie-cadera.
 * Los estímulos se leen por código del catálogo (CICLOS_S_ / MOTOR · DOSIS): lo que se añada al catálogo aparece solo.
 * Repo público: sin datos personales; todo sale del Sheet y del libro Motor.
 */
function evFecha_(iso) { return iso ? isoAFecha(iso).slice(0, 5) : ''; }
function evCorto_(t, n) { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).trim() + '…' : t; }
/** Un ciclo de una fila (CICLOS S o FUERZA BASE) como entrada de la línea de tiempo. */
function evCiclo_(row, tipo, porId, H, hoy) {
  var n = Math.max(1, parseInt(row.SEMANAS, 10) || 3), pasos = [], ini = celdaIso_(row.INICIO), fin = celdaIso_(row['SE COMPLETA']) || (ini ? sumarDias(ini, 7 * n - 1) : '');
  for (var k = 0; k < n; k++) { var p = ccPaso_(row['S' + (k + 1)], k, row, porId, H, hoy); pasos.push({ k: 'S' + (k + 1), semana: p.lunes ? evFecha_(p.lunes) : '', que: evCorto_(row['SEMANA ' + (k + 1)] || row['S' + (k + 1)], 110), hecho: p.hecho, espera: p.espera }); }
  var res = String(row['RESULTADO KPI'] || '').trim();
  if (!res && tipo === 'Fuerza base') res = [row['RPE REALIZACIÓN'] ? 'RPE ' + row['RPE REALIZACIÓN'] : '', row['AJUSTE SIGUIENTE'] || ''].filter(Boolean).join(' · ');
  return { tipo: tipo, inicio: ini, fin: fin, semanas: n, estado: String(row.ESTADO || '').trim(), pasos: pasos, variable: evCorto_(row.VARIABLE || (row.CICLO ? 'ciclo ' + row.CICLO : ''), 90),
    kpi: evCorto_(row['KPI DE CIERRE'] || (row['RM BASE (kg)'] ? 'RM base ' + row['RM BASE (kg)'] + ' kg' : ''), 140), resultado: evCorto_(res, 140), motivo: evCorto_(row.MOTIVO, 100) };
}
/**
 * { lunes, estimulos: [{ codigo, nombre, tier, tipo, pasados: [...], actual: {...} | null, proximo: {...} | null }], huecos }
 * actual = { semana, total, paso, que, variable, kpi, quedan, inicio, fin }; proximo = { puesto, txt, desde, kpi, variable }.
 */
function evolucionCiclos_(lunes) {
  lunes = lunesDe_(lunes || hoyIso_());
  return conMemo_(function () {
    var plan = listar_(HOJAS.PLAN), reg = listar_(HOJAS.REGISTRO), hoy = hoyIso_(), H = hiMapa_(reg), cat = dsCatalogo_(), porId = {};
    plan.forEach(function (r) { porId[r.ID] = r; });
    var CC = cicloCarencias_(lunes), catPor = {}; cat.forEach(function (D) { catPor[D.id] = D; });
    var ents = {}, orden = [];
    var ent = function (cod, nombre, tipo) {
      cod = String(cod || nombre || '').trim();
      if (!ents[cod]) { ents[cod] = { codigo: cod, nombre: nombre || cod, tier: '', tipo: tipo, pasados: [], actual: null, proximo: null }; orden.push(cod); }
      if (nombre && (ents[cod].nombre === cod || !ents[cod].nombre)) ents[cod].nombre = nombre;
      return ents[cod];
    };
    var tierDe = function (cod, tipo) { if (tipo === 'Fuerza base') return 'FB'; var c = ccCompsDe_(cod, cat)[0], D = c && catPor[c]; return D ? D.tier : ''; };
    var vivaEnSemana = function (row) { var e = String(row.ESTADO || '').trim(), ini = celdaIso_(row.INICIO), fin = celdaIso_(row['SE COMPLETA']); return /^Activa$/i.test(e) && ini && ini <= sumarDias(lunes, 6) && (!fin || fin >= lunes); };
    var cargar = function (filas, tipo, nombreDe) {
      filas.forEach(function (row) {
        var cod = String(row['CÓDIGO'] || '').trim(); if (!cod) return;
        var x = CS_POR_[cod], nom = nombreDe(row, x), e = ent(cod, nom, tipo), c = evCiclo_(row, tipo, porId, H, hoy);
        if (!e.tier) e.tier = tierDe(cod, tipo);
        if (vivaEnSemana(row)) e._fila = c; else if (!/^Activa$/i.test(c.estado) || c.fin < lunes) e.pasados.push(c);
      });
    };
    cargar(csFilas_(true), 'Ciclo S', function (row, x) { return String(row['ESTÍMULO'] || (x && x.n) || '').split(/\s+[·(]/)[0].trim(); });
    try { cargar(fbFilas_(true), 'Fuerza base', function (row) { return String(row.EJERCICIO || '').trim(); }); } catch (eF) { Logger.log('Evolución · fuerza base: ' + eF); }
    // catálogo de ciclos S: también los que aún no se han abierto nunca (incluye lo que se añada al catálogo)
    CICLOS_S_.forEach(function (x) { if (catPor[x.id]) { var e = ent(x.id, x.n, 'Ciclo S'); if (!e.tier) e.tier = catPor[x.id].tier; } });
    // ciclo actual (semana k de n y qué toca) desde ciclo y carencias; incluye el bloque M73 de la cadena pie-cadera
    (CC.progresiones || []).forEach(function (p) {
      var e = ent(p.codigo, p.corto || p.nombre, /Fuerza/i.test(p.tipo) ? 'Fuerza base' : /Bloque/i.test(p.tipo) ? 'Bloque S' : 'Ciclo S'), E = p.estaSemana || {}, f = e._fila || {};
      if (!e.tier) e.tier = tierDe(p.codigo, p.tipo) || (/Bloque/i.test(p.tipo) ? 'S' : '');
      e.actual = { semana: p.semana, total: p.total, paso: E.paso || '', que: evCorto_(E.que, 160), variable: evCorto_(p.variable, 90), kpi: evCorto_(p.kpi, 140), quedan: p.quedan, quedanTxt: evCorto_(p.quedanTxt, 140),
        inicio: f.inicio || '', fin: f.fin || '', hecho: !!E.hecho, despues: evCorto_(p.despues, 170), bloque: !p.total };
    });
    // próximos ciclos: orden de la fórmula de prioridad; se abren cuando cierre un ciclo en curso (huecos = ciclos S simultáneos)
    var cierres = []; Object.keys(ents).forEach(function (k) { var a = ents[k].actual; if (a && a.fin && a.total) cierres.push(a.fin); }); cierres.sort();
    var cand = CC.candidatosDet || [];
    cand.forEach(function (c, i) {
      var e = ents[c.id]; if (!e || e.actual) return;
      var ref = cierres.length ? cierres[i % cierres.length] : sumarDias(lunes, 6), desde = lunesDe_(sumarDias(ref, 1)); if (desde <= lunes) desde = sumarDias(lunes, 7);
      e.proximo = { puesto: i + 1, txt: evCorto_(c.txt, 170), desde: desde, kpi: evCorto_(c.kpi, 140), variable: evCorto_(c.variable, 90), fabCubre: !!c.fabCubre };
    });
    var rango = { SS: 0, S: 1, FB: 2 };
    var lista = orden.map(function (k) { var e = ents[k]; delete e._fila; e.pasados.sort(function (a, b) { return a.inicio < b.inicio ? 1 : -1; }); return e; })
      .filter(function (e) { return e.actual || e.proximo || e.pasados.length; })
      .sort(function (a, b) { return (a.actual ? 0 : 1) - (b.actual ? 0 : 1) || (rango[a.tier] == null ? 9 : rango[a.tier]) - (rango[b.tier] == null ? 9 : rango[b.tier]) || (a.proximo ? a.proximo.puesto : 99) - (b.proximo ? b.proximo.puesto : 99); });
    return { lunes: lunes, hoy: hoy, fase: CC.fase || '', op: CC.op || '', estimulos: lista };
  });
}
