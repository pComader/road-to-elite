// ===================== v0.45 · RADAR «SEMANA · MES» Y VISTA «CICLO Y CARENCIAS» (Pablo, 07/12/2026) =====================
/*
 * 1 · Radar del mes: lo que llevamos en el mes en curso, por componente de dosis (MOTOR · DOSIS):
 *       hecho en el mes (registro o, sin registro, lo programado de los días pasados: 32_hecho_implicito.gs)
 *       frente a la dosis mensual = dosis semanal × semanas transcurridas del mes (hasta ayer), tope 100 %.
 *     Los componentes mensuales (DU + WB, sandbag…) se comparan con su mínimo del mes × la fracción del mes transcurrida.
 * 2 · «Ciclo y carencias» (sustituye a la vista de «% cobertura», que Pablo retira: «el porcentaje de cobertura no tiene sentido»):
 *     a) progresiones en curso: ciclos S (MOTOR · CICLOS S), fuerza base (MOTOR · FUERZA BASE) y el bloque S de la cadena pie-cadera
 *        (M73): semana actual / total, qué toca esta semana, cuánto queda y qué se pretende programar después;
 *     b) qué estímulos cubre Fabrik esta semana con margen (lógica de dosis de 23_dosis.gs);
 *     c) lo que no cubre ni Fabrik ni los extras: última vez que se trabajó (con la regla del hecho por defecto) y cuándo se prevé.
 * Repo público: sin datos personales; todo sale del Sheet y del libro Motor.
 */

// ---------- 1 · acumulado del mes ----------
/**
 * v0.49 · dos capas por componente (misma escala = dosis del mes hasta el domingo de la semana vista):
 *   hecho  = acumulado hecho del mes (registro o, sin registro, lo programado de los días pasados) → pm
 *   pend   = lo YA PROGRAMADO de la semana vista que aún no está hecho → pmProg = (hecho + pend) / dosis del mes hasta el domingo
 * (p / objetivo siguen siendo «hecho frente a la dosis hasta ayer».)
 */
function dsMesComp_(lunes, plan, reg) {
  lunes = lunesDe_(lunes || hoyIso_()); plan = plan || listar_(HOJAS.PLAN); reg = reg || listar_(HOJAS.REGISTRO);
  var per = periodoMes_(lunes), hoy = hoyIso_(), cat = dsCatalogo_();
  var tope = sumarDias(hoy, -1); if (tope > per.hasta) tope = per.hasta;
  var diasMes = Math.round((Date.parse(per.hasta) - Date.parse(per.desde)) / 864e5) + 1;
  var dias = tope < per.desde ? 0 : Math.round((Date.parse(tope) - Date.parse(per.desde)) / 864e5) + 1;
  var domingo = sumarDias(lunes, 6); if (domingo > per.hasta) domingo = per.hasta;
  var diasDom = Math.max(0, Math.round((Date.parse(domingo) - Date.parse(per.desde)) / 864e5) + 1);
  var acc = {}, orden = [];
  cat.forEach(function (D) { acc[D.id] = { c: null, hecho: 0, objetivo: 0, objDom: 0, pend: 0 }; orden.push(D.id); });
  for (var l = lunesDe_(per.desde); l <= lunes; l = sumarDias(l, 7)) {
    var fr = dias > 0 && l <= tope ? Math.max(0, Math.min(7, Math.round((Date.parse(tope) - Date.parse(l)) / 864e5) + 1)) / 7 : 0;
    dsCobertura_(l, plan, reg, { cat: cat }).forEach(function (c) {
      var a = acc[c.id] || (acc[c.id] = { c: null, hecho: 0, objetivo: 0, objDom: 0, pend: 0 }); a.c = c;
      if (c.per === 'Mes') { if (fr > 0 || l === lunes) a.hecho = c.hecho; }           // la semana trae ya todo el mes hasta su domingo
      else { if (fr > 0) { a.hecho += c.hecho; a.objetivo += c.min * fr; } a.objDom += c.min; }
      if (l === lunes) a.pend = Math.max(0, c.prog - c.hecho);
    });
  }
  var r2 = function (v) { return Math.round(v * 100) / 100; };
  var comps = orden.map(function (id) {
    var a = acc[id], c = a.c, D = cat.filter(function (x) { return x.id === id; })[0]; if (!D) return null;
    var objetivo = D.per === 'Mes' ? D.min * dias / diasMes : a.objetivo, objDom = D.per === 'Mes' ? D.min * diasDom / diasMes : a.objDom;
    return { id: id, tier: D.tier, est: D.est, comp: D.comp, ud: D.ud, per: D.per, hecho: r2(a.hecho), objetivo: r2(objetivo), p: objetivo > 0 ? Math.min(1, a.hecho / objetivo) : 0,
      objDom: r2(objDom), pend: r2(a.pend), pm: objDom > 0 ? Math.min(1, a.hecho / objDom) : 0, pmProg: objDom > 0 ? Math.min(1, (a.hecho + a.pend) / objDom) : 0 };
  }).filter(Boolean);
  return { etiqueta: per.etiqueta, desde: per.desde, hasta: per.hasta, tope: tope, dias: dias, semanas: Math.round(dias / 7 * 10) / 10, semanasMes: Math.round(diasMes / 7), domingo: domingo, comps: comps };
}

// ---------- 2 · ciclo y carencias ----------
function ccDia_(iso) { return iso ? DIAS_CORTO_[(new Date(iso + 'T12:00:00Z').getUTCDay() + 6) % 7].toLowerCase() + ' ' + isoAFecha(iso).slice(0, 5) : ''; }
/** «dd/mm» → ISO con el año más cercano a la fecha de referencia (cruza bien diciembre → enero). */
function ccDdmm_(d, m, ref) {
  var y = +String(ref || hoyIso_()).slice(0, 4), rm = +String(ref || hoyIso_()).slice(5, 7);
  if (m < rm - 6) y++; else if (m > rm + 6) y--;
  return y + '-' + ('0' + m).slice(-2) + '-' + ('0' + d).slice(-2);
}
/** Un paso (celda S1/S2/S3) de una progresión: fecha, ID del bloque, hecho y si está en espera. */
function ccPaso_(txt, k, row, porId, H, hoy) {
  var t = String(txt || '').trim(), ref = celdaIso_(row.INICIO) || hoy;
  var id = (t.match(/\bID ([\w-]+)/) || t.match(/\(([a-z]{1,3}\d{5,7}|[0-9a-f]{8})\)/i) || [])[1] || '', r = id ? porId[id] : null;
  var sem = t.match(/Semana (?:del )?(\d{1,2})\/(\d{1,2})/i), fc = t.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/), f1 = t.match(/(\d{1,2})\/(\d{1,2})(?![\d\/])/);
  var iso = r ? celdaIso_(r.FECHA) : sem ? ccDdmm_(+sem[1], +sem[2], ref) : fc ? fechaIso(fc[0]) : f1 ? ccDdmm_(+f1[1], +f1[2], ref) : '';
  if (!t && celdaIso_(row.INICIO)) iso = sumarDias(lunesDe_(celdaIso_(row.INICIO)), 7 * k);   // celda vacía: la semana que le toca por calendario
  var espera = !iso && /no cabe|tras la operaci|permiso|en espera|pausa/i.test(t);
  var fabrik = /Fabrik manda/i.test(t);
  var hecho = /^hech/i.test(t) || (r && hiValor_(r, H) > 0) || (!r && iso && iso < hoy && /^(Fabrik manda|Plan)/i.test(t));
  return { k: k, txt: t, id: id, iso: iso, lunes: iso ? lunesDe_(iso) : '', espera: espera, hecho: !!hecho, fabrik: fabrik, bloque: r ? (r['TÍTULO'] || r.BLOQUE || '') : '' };
}
/** Progresión (fila de CICLOS S o FUERZA BASE) vista desde una semana. */
function ccProgresion_(row, tipo, lunes, porId, H, hoy) {
  var n = Math.max(1, parseInt(row.SEMANAS, 10) || 3), pasos = [];
  for (var k = 0; k < n; k++) pasos.push(ccPaso_(row['S' + (k + 1)], k, row, porId, H, hoy));
  var act = pasos.filter(function (p) { return p.lunes === lunes; })[0] || null;
  var hechos = pasos.filter(function (p) { return p.hecho; }).length;
  var desde = act ? act.k + 1 : pasos.reduce(function (m, p) { return p.hecho || (p.lunes && p.lunes < lunes) ? Math.max(m, p.k + 1) : m; }, 0);
  var resto = pasos.slice(desde).filter(function (p) { return !p.hecho; });
  var cuando = function (p) { return 'S' + (p.k + 1) + ': ' + (p.espera ? 'en espera (' + p.txt.replace(/^(No cabe[^:]*:\s*)/i, '').slice(0, 70) + ')' : p.lunes ? 'semana del ' + isoAFecha(p.lunes).slice(0, 5) : 'sin fecha'); };
  var sig = pasos.filter(function (p) { return !p.hecho && p.lunes && p.lunes > lunes; })[0];
  var nombre = String(row['ESTÍMULO'] || row.EJERCICIO || row['CÓDIGO'] || '').trim();
  var esta = act ? String(row['SEMANA ' + (act.k + 1)] || '').trim() : '';
  var ultimo = pasos.filter(function (p) { return p.lunes; }).map(function (p) { return p.lunes; }).sort().pop() || '';
  return {
    tipo: tipo, nombre: nombre, corto: nombre.split(/\s+[·(]/)[0], codigo: String(row['CÓDIGO'] || ''), familia: String(row.FAMILIA || row['PATRÓN'] || ''),
    semana: act ? act.k + 1 : 0, total: n, hechas: hechos,
    estaSemana: act ? { paso: 'S' + (act.k + 1) + ' de ' + n, que: esta, estado: act.txt, fabrik: act.fabrik, dia: act.iso ? ccDia_(act.iso) : '', hecho: act.hecho, bloque: act.bloque }
      : { paso: 'Sin sesión esta semana', que: sig ? 'Toca la S' + (sig.k + 1) + ' la semana del ' + isoAFecha(sig.lunes).slice(0, 5) + '.' : (resto.some(function (p) { return p.espera; }) ? 'En espera: ' + resto.filter(function (p) { return p.espera; }).map(cuando).join(' · ') : 'Hecho todo lo previsto.'), estado: '', fabrik: false, dia: '', hecho: false, bloque: '' },
    quedan: resto.length, quedanTxt: resto.length ? resto.map(cuando).join(' · ') : 'Nada: se completa esta semana',
    completa: resto.some(function (p) { return p.espera; }) ? 'pendiente de permiso (modo operación)' : ultimo ? 'semana del ' + isoAFecha(ultimo).slice(0, 5) : '',
    variable: String(row.VARIABLE || row.CICLO && ('ciclo ' + row.CICLO) || ''), kpi: String(row['KPI DE CIERRE'] || ''), motivo: String(row.MOTIVO || ''), despues: ''
  };
}
/** ¿Sigue viva la progresión en esta semana (o en las siguientes)? */
function ccViva_(row, P, lunes) {
  var e = String(row.ESTADO || '').trim();
  if (/^(Completada|Cancelada)$/i.test(e)) return false;
  if (e && !/^(Activa|En pausa)$/i.test(e)) return false;
  return !!P.semana || P.quedan > 0;
}
/** Componentes de dosis (MOTOR · DOSIS) que mueve una progresión: por código (CICLOS_S_ o códigos del catálogo). */
function ccCompsDe_(codigo, cat) {
  var cs = CS_POR_[codigo]; if (cs) return [cs.id];
  var c = String(codigo || '').toUpperCase();
  return cat.filter(function (D) { return D.tier !== 'SS' && D.codsL.indexOf(c) >= 0; }).map(function (D) { return D.id; });
}

/**
 * Vista «Ciclo y carencias» de una semana:
 * { lunes, fase, op, progresiones: [...], candidatos: [...], tiers: [{ tier, titulo, fabrik: [...], extras: [...], sinCubrir: [...] }] }
 */
function cicloCarencias_(lunes) {
  lunes = lunesDe_(lunes || hoyIso_());
  return conMemo_(function () {
    var plan = listar_(HOJAS.PLAN), reg = listar_(HOJAS.REGISTRO), hoy = hoyIso_(), H = hiMapa_(reg), cat = dsCatalogo_(), fin = sumarDias(lunes, 6);
    var porId = {}; plan.forEach(function (r) { porId[r.ID] = r; });
    var cob = dsCobertura_(lunes, plan, reg, { cat: cat }), cobPor = {}; cob.forEach(function (c) { cobPor[c.id] = c; });
    // a) progresiones
    var prog = [], activos = {};
    csFilas_(true).forEach(function (row) {
      var P = ccProgresion_(row, 'Ciclo S', lunes, porId, H, hoy); if (!ccViva_(row, P, lunes)) return;
      P.comps = ccCompsDe_(row['CÓDIGO'], cat); P.comps.forEach(function (id) { activos[id] = 1; });
      if (/^M73$/i.test(P.codigo)) P.tipo = 'Bloque S · cadena pie-cadera';
      prog.push(P);
    });
    try { fbFilas_(true).forEach(function (row) {
      var P = ccProgresion_(row, 'Fuerza base', lunes, porId, H, hoy); if (!ccViva_(row, P, lunes)) return;
      P.despues = 'Ciclo ' + ((parseInt(row.CICLO, 10) || 1) + 1) + ' de ' + (row.EJERCICIO || 'este ejercicio').toLowerCase() + ' con la base ajustada por el RPE del último paso (+2,5–5 %), o el siguiente patrón de fuerza que lleve 10–15 días sin tocarse.';
      prog.push(P);
    }); } catch (eF) { Logger.log('Ciclo · fuerza base: ' + eF); }
    // bloque S cadena pie-cadera (M73): si no está como fila de ciclo, se enseña su dosis semanal
    if (!prog.some(function (p) { return /^M73$/i.test(p.codigo); }) && cobPor['S-GMED']) {
      var g = cobPor['S-GMED'];
      prog.push({ tipo: 'Bloque S · cadena pie-cadera', nombre: 'Cadena pie-cadera (glúteo medio, cadera, tobillo-rodilla)', corto: 'Cadena pie-cadera', codigo: 'M73', semana: 0, total: 0, hechas: 0,
        estaSemana: { paso: 'Bloque semanal (' + g.minBase + ' por semana)', que: g.fuentes.length ? g.fuentes.map(function (f) { return ccDia_(f.iso) + ' «' + f.titulo + '»'; }).join(' · ') : 'Sin bloque esta semana', estado: '', fabrik: false, dia: '', hecho: false, bloque: '' },
        quedan: 0, quedanTxt: 'Bloque fijo cada semana', completa: '', variable: '', kpi: '', motivo: '', despues: 'Se mantiene 2 por semana hasta la operación; después, con permiso, pasa a progresión con carga.', comps: ['S-GMED'] });
      activos['S-GMED'] = 1;
    }
    // candidatos para después (ciclos S por prioridad de carencia, sin los activos ni lo que ya cubre Fabrik)
    var vig = {}, cfg = {}; try { vig = marcasVigentes_(listar_(HOJAS.MARCAS)); } catch (e) {} try { cfg = leerConfig_(); } catch (e) {}
    var catPor = {}; cat.forEach(function (D) { catPor[D.id] = D; });
    var cand = CICLOS_S_.filter(function (x) { return catPor[x.id] && !activos[x.id]; }).map(function (x) {
      var pr = dsPrioridad_(catPor[x.id], lunes, plan, reg, vig, cfg, cobPor[x.id]);
      return { id: x.id, nombre: x.n, p: pr.p, dias: pr.dias, ult: pr.ult, fabCubre: pr.fabCubre, kpi: x.kpi, variable: x['var'],
        txt: x.n + ' · ' + (pr.dias >= 35 ? 'más de 5 semanas' : pr.dias + ' días') + ' sin estímulo de calidad' + (pr.fb.f ? ' · tu feedback pide trabajarlo' : '') + (pr.fabCubre ? ' · Fabrik lo cubre esta semana' : '') };
    }).sort(function (a, b) { return (a.fabCubre ? 1 : 0) - (b.fabCubre ? 1 : 0) || b.p - a.p; });
    var ic = 0;
    prog.filter(function (p) { return p.tipo === 'Ciclo S' && !p.despues; }).sort(function (a, b) { return a.quedan - b.quedan; }).forEach(function (p) {
      var c = cand[ic++]; p.despues = c ? 'Siguiente ciclo S por carencia: ' + c.txt + '.' : 'Se decide al cerrar el ciclo con el KPI.';
    });
    prog.forEach(function (p) { if (/cadena/i.test(p.tipo) && !p.despues) p.despues = 'Tras la operación, con permiso de esfuerzo: progresión con carga (rampa 60 → 80 → 100 %).'; });
    // b) y c) por tier
    var desde = sumarDias(hoy, -120), pasadas = dsFilas_(plan, desde, sumarDias(hoy, -1)), futuras = dsFilas_(plan, hoy, sumarDias(hoy, 42));
    var ultimaDe = function (D) {
      var best = null; pasadas.forEach(function (r) { var x = dsValorFila_(D, r); if (!(x.v > 0) || hiValor_(r, H) <= 0) return; var d = celdaIso_(r.FECHA); if (!best || d > best.iso) best = { iso: d, titulo: r['TÍTULO'] || r.BLOQUE || '', implicito: !H.ex[r.ID], fabrik: dsEsFab_(r) }; });
      return best;
    };
    var previstaDe = function (D) {
      var best = null; futuras.forEach(function (r) { var x = dsValorFila_(D, r); if (!(x.v > 0)) return; var d = celdaIso_(r.FECHA); if (!best || d < best.iso) best = { iso: d, titulo: r['TÍTULO'] || r.BLOQUE || '', borrador: r.ESTADO === 'BORRADOR', fabrik: dsEsFab_(r) }; });
      return best;
    };
    var sigL = sumarDias(lunes, 7), per = periodoMes_(lunes);
    var fuenteTxt = function (f) { return ccDia_(f.iso) + ' ' + f.turno + ' · «' + f.titulo + '»' + (f.nota ? ' (' + f.nota + ')' : ''); };
    var tiers = ['SS', 'S', 'A'].map(function (t) {
      var L = cob.filter(function (c) { return c.tier === t; }), fabrik = [], extras = [], sin = [];
      L.forEach(function (c) {
        var base = { id: c.id, est: c.est, comp: c.comp, ud: c.ud, per: c.per, min: c.min, prog: c.prog, fab: c.fab };
        if (c.pFab >= 1) { fabrik.push(Object.assign(base, { como: c.fuentes.filter(function (f) { return f.origen === 'FABRIK' && f.v > 0; }).map(fuenteTxt) })); return; }
        if (c.pProg >= 1) { extras.push(Object.assign(base, { como: c.fuentes.filter(function (f) { return f.v > 0; }).map(function (f) { return (f.origen === 'FABRIK' ? 'Fabrik · ' : '') + fuenteTxt(f); }) })); return; }
        var u = ultimaDe(c.D), pv = previstaDe(c.D), cnd = cand.filter(function (x) { return x.id === c.id; })[0], prevista;
        if (pv && pv.iso <= fin) prevista = 'Esta semana: ' + ccDia_(pv.iso) + ' «' + pv.titulo + '»' + (pv.borrador ? ' (borrador)' : '') + ' — no llega a la dosis mínima';
        else if (pv) prevista = 'Programado: ' + ccDia_(pv.iso) + ' «' + pv.titulo + '»' + (pv.borrador ? ' (borrador)' : '') + (pv.fabrik ? ' (Fabrik)' : '');
        else if (t === 'SS') prevista = 'Se añade al «Cargar extras» de la semana del ' + isoAFecha(sigL).slice(0, 5) + ' (lo SS va al 100 % cada semana).';
        else if (activos[c.id]) prevista = 'Lo lleva un ciclo en curso: ver arriba.';
        else if (cnd) prevista = 'Candidato a ciclo S (puesto ' + (cand.indexOf(cnd) + 1) + ' por carencia): se abre cuando cierre un ciclo en curso.';
        else if (c.per === 'Mes') prevista = 'Dosis mensual: entra en las próximas semanas de ' + per.etiqueta + ' según prioridad.';
        else prevista = t === 'A' ? 'Accesorio del pool cuando haya hueco (máx. 3 por semana; primero lo que más tiempo lleva sin salir).' : 'Por prioridad de carencia en el próximo «Cargar extras» (semana del ' + isoAFecha(sigL).slice(0, 5) + ').';
        sin.push(Object.assign(base, { parcial: c.prog > 0, como: c.fuentes.filter(function (f) { return f.v > 0; }).map(fuenteTxt),
          ultima: u ? ccDia_(u.iso) + ' · «' + u.titulo + '»' + (u.fabrik ? ' (Fabrik)' : '') + (u.implicito ? ' · hecho por defecto' : '') : 'Sin estímulo en los últimos 4 meses', ultimaIso: u ? u.iso : '', prevista: prevista }));
      });
      return { tier: t, titulo: FOCO_TIER_[t] || t, fabrik: fabrik, extras: extras, sinCubrir: sin };
    });
    var fase = '', op = ''; try { fase = inicioFaseCiclo_(lunes); } catch (e) {} try { op = inicioFaseOp_(lunes); } catch (e) {}
    return { lunes: lunes, hoy: hoy, fase: fase, op: op, progresiones: prog, candidatos: cand.slice(0, 4).map(function (c) { return c.txt; }), candidatosDet: cand.map(function (c) { return { id: c.id, nombre: c.nombre, txt: c.txt, kpi: c.kpi, variable: c.variable, fabCubre: !!c.fabCubre }; }), tiers: tiers };
  });
}
