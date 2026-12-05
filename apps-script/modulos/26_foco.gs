// ===================== v0.41.2 · FOCO · CARENCIAS Y OBJETIVOS 2027–2028 (Pablo, 01/12/2026) =====================
/*
 * Un solo resumen, esquemático, de las carencias SS, S y A y de cómo se atacan ESTA semana, con los objetivos RX 2027 y Elite 2028.
 * Sustituye y simplifica dos piezas anteriores: «Objetivos de la semana (máx. 3)» y la tabla «carencias por tier» de INICIO §2.
 *  · Primera opción del menú de la app (acción «foco»).
 *  · Primer bloque de la hoja INICIO (pintarInicio_ lo pinta arriba del todo).
 * Fuentes:
 *  · Carencias y objetivos: pestaña «APP · CARENCIAS» (editable; una fila por carencia). La columna ESTÍMULO enlaza con los estímulos
 *    de MOTOR · DOSIS (varios separados por «|»). MARCA = movimiento de APP · MARCAS cuya marca vigente se enseña como «hoy».
 *  · Cómo se ataca: dosis de la semana (metasDe_ → dosis.semana: componentes, semáforo y días) + ciclos S activos (MOTOR · CICLOS S).
 * Repo público: aquí no hay marcas ni objetivos personales; se leen del Sheet.
 */
HOJAS.CARENCIAS = 'APP · CARENCIAS';
ESQUEMA[HOJAS.CARENCIAS] = {
  cab: ['ORDEN', 'TIER', 'CARENCIA', 'ESTÍMULO', 'MARCA', 'HOY', 'RX 2027', 'ELITE 2028', 'ACTIVA'],
  anchos: [55, 50, 220, 200, 120, 260, 300, 260, 60],
  listas: { TIER: ['SS', 'S', 'A'], ACTIVA: ['Sí', 'No'] }
};
if (typeof VISIBLES_ !== 'undefined' && VISIBLES_.indexOf(HOJAS.CARENCIAS) < 0) VISIBLES_.push(HOJAS.CARENCIAS);
var FOCO_SEM_ = { verde: '🟢', ambar: '🟠', rojo: '🔴' };
var FOCO_TIER_ = { SS: 'SS · lo que te separa del RX', S: 'S · top 5', A: 'A · calidad del WOD' };

function focoHoja_() {
  try { return hojaMia_(HOJAS.CARENCIAS); }
  catch (e) { olvidarCabeceras_(); var esq = {}; esq[HOJAS.CARENCIAS] = ESQUEMA[HOJAS.CARENCIAS]; prepararEsquema_(miLibro_(), esq); return hojaMia_(HOJAS.CARENCIAS); }
}
/** Filas de APP · CARENCIAS. Si la pestaña está vacía, una fila por estímulo del catálogo de dosis (sin objetivos: se rellenan en el Sheet). */
function focoCarencias_() {
  var filas = []; try { focoHoja_(); filas = listar_(HOJAS.CARENCIAS); } catch (e) {}
  filas = filas.filter(function (r) { return String(r.CARENCIA || '').trim() && !/^NO$/i.test(String(r.ACTIVA || '').trim()); });
  if (filas.length) return filas.map(function (r, i) {
    return { orden: parseFloat(String(r.ORDEN).replace(',', '.')) || i + 1, tier: String(r.TIER || '').trim().toUpperCase(), carencia: String(r.CARENCIA).trim(),
      est: String(r['ESTÍMULO'] || '').split('|').map(function (s) { return s.trim(); }).filter(Boolean), marca: String(r.MARCA || '').trim(),
      hoy: String(r.HOY || '').trim(), o27: String(r['RX 2027'] || '').trim(), o28: String(r['ELITE 2028'] || '').trim() };
  }).sort(function (a, b) { return inicioRangoTier_(b.tier) - inicioRangoTier_(a.tier) || a.orden - b.orden; });
  var vistos = {}, out = [];
  DOSIS_BASE_.forEach(function (d, i) { if (vistos[d.est]) return; vistos[d.est] = 1; out.push({ orden: i + 1, tier: d.tier, carencia: d.est, est: [d.est], marca: '', hoy: '', o27: '', o28: '' }); });
  return out;
}
function focoDias_(fuentes) {
  return (fuentes || []).filter(function (f) { return f.v > 0; }).map(function (f) { return DIAS_CORTO_[(new Date(f.iso + 'T12:00:00Z').getUTCDay() + 6) % 7] + ' ' + f.turno + (f.origen === 'FABRIK' ? ' (Fabrik)' : ''); })
    .filter(function (x, i, a) { return a.indexOf(x) === i; });
}
function focoNum_(v) { return String(Math.round(v * 10) / 10).replace('.', ','); }

/**
 * Foco de la semana: { lunes, ss: {prog, hecho}, tiers: [{ tier, titulo, items: [...] }], sinAtacar: {S: [...], A: [...]}, pendientes: [...] }.
 * item = { tier, carencia, hoy, o27, o28, atacada, pct, hecho, semaforo, dias: [...], como: [...], ciclo }.
 */
function focoSemana_(lunes) {
  lunes = lunesDe_(lunes || hoyIso_());
  return conMemo_(function () {
    var M = metasDe_(lunes), D = M.dosis && M.dosis.semana, comps = D ? D.componentes : [];
    var vig = {}; try { vig = marcasVigentes_(listar_(HOJAS.MARCAS)); } catch (e) {}
    var ciclos = []; try { ciclos = csFilas_(true).filter(function (r) { return r.ESTADO === 'Activa' && celdaIso_(r.INICIO) <= lunes && celdaIso_(r['SE COMPLETA']) >= lunes; }); } catch (e) {}
    var cfg = {}; try { cfg = leerConfig_(); } catch (e) {}
    var items = focoCarencias_().map(function (c) {
      var mis = comps.filter(function (x) { return c.est.indexOf(x.est) >= 0; });
      var ids = mis.map(function (x) { return x.id; }), cic = ciclos.filter(function (r) { return ids.indexOf(String(r['CÓDIGO'])) >= 0; })[0];
      var hoy = c.hoy;
      if (c.marca) { var kg = 0; try { kg = rmVigente_(c.marca, vig); } catch (e) {} if (kg) hoy = kg + ' kg' + (hoy && !/^\d/.test(hoy) ? ' · ' + hoy : ''); }
      var media = function (k) { return mis.length ? mis.reduce(function (a, x) { return a + x[k]; }, 0) / mis.length : 0; };
      var sem = !mis.length ? '' : mis.some(function (x) { return x.semaforo === 'rojo'; }) ? 'rojo' : mis.every(function (x) { return x.semaforo === 'verde'; }) ? 'verde' : 'ambar';
      var como = mis.filter(function (x) { return x.prog > 0; }).map(function (x) { return x.comp + ' ' + focoNum_(x.prog) + '/' + focoNum_(x.min) + ' ' + x.ud + (x.per === 'Mes' ? ' (mes)' : ''); });
      var falta = mis.filter(function (x) { return x.pProg < 1; }).map(function (x) { return x.comp + ' (' + focoNum_(x.prog) + '/' + focoNum_(x.min) + ' ' + x.ud + ')'; });
      var dias = []; mis.forEach(function (x) { focoDias_(x.fuentes).forEach(function (d) { if (dias.indexOf(d) < 0) dias.push(d); }); });
      var ciclo = '';
      if (cic) { var n = parseInt(cic.SEMANAS, 10) || 3, w = Math.round((Date.parse(lunes) - Date.parse(celdaIso_(cic.INICIO))) / 6048e5) + 1; ciclo = 'Ciclo S · semana ' + Math.min(w, n) + ' de ' + n + (cic.VARIABLE ? ' · sube: ' + cic.VARIABLE : ''); }
      return { tier: c.tier, carencia: c.carencia, hoy: hoy, o27: c.o27, o28: c.o28, atacada: como.length > 0 || !!cic, pct: media('pProg'), hecho: media('pHecho'),
        semaforo: sem, dias: dias, como: como, falta: falta, ciclo: ciclo, sinDosis: !mis.length };
    });
    var tiers = ['SS', 'S', 'A'].map(function (t) {
      var L = items.filter(function (x) { return x.tier === t; });
      return { tier: t, titulo: FOCO_TIER_[t], items: t === 'SS' ? L : L.filter(function (x) { return x.atacada; }), resto: t === 'SS' ? [] : L.filter(function (x) { return !x.atacada; }).map(function (x) { return x.carencia; }) };
    });
    // lo que falta para cerrar la dosis: SS primero (antes «Objetivos de la semana»)
    var pend = items.filter(function (x) { return x.tier !== 'A' && x.falta.length; }).sort(function (a, b) { return inicioRangoTier_(b.tier) - inicioRangoTier_(a.tier) || a.pct - b.pct; })
      .slice(0, 3).map(function (x) { return x.tier + ' · ' + x.carencia + ': ' + x.falta.join(', '); });
    var metas = [];
    if (cfg.objetivo_2km) metas.push('2 km < ' + cfg.objetivo_2km); if (cfg.objetivo_10km) metas.push('10 km < ' + cfg.objetivo_10km); if (cfg.objetivo_hyrox_pro) metas.push('HYROX Pro ≤ ' + cfg.objetivo_hyrox_pro);
    return { lunes: lunes, ss: D ? { prog: D.ss.prog, hecho: D.ss.hecho } : null, s: D ? D.s.prog : null, a: D ? D.a.prog : null, tiers: tiers, pendientes: pend, metasCarrera: metas,
      editable: HOJAS.CARENCIAS };
  });
}

/** Filas del bloque FOCO para INICIO (7 columnas): Tier · Carencia · Hoy · RX 2027 · Elite 2028 · Esta semana · Estado. */
function focoInicioFilas_(F) {
  var out = [];
  F.tiers.forEach(function (T) {
    T.items.forEach(function (x) {
      var semana = [x.como.length ? x.como.join(' · ') : (x.sinDosis ? 'sin estímulo en el catálogo de dosis' : 'sin dosis programada'), x.ciclo, x.dias.length ? 'Días: ' + x.dias.join(', ') : ''].filter(Boolean).join('\n');
      var estado = x.sinDosis ? '—' : (FOCO_SEM_[x.semaforo] || '') + ' ' + Math.round(x.pct * 100) + ' % · hecho ' + Math.round(x.hecho * 100) + ' %';
      out.push({ cel: [x.tier, x.carencia, x.hoy || '—', x.o27 || '—', x.o28 || '—', semana, estado], ok: x.pct >= 1, tier: x.tier });
    });
    if (T.resto.length) out.push({ cel: [T.tier, 'No se atacan esta semana', T.resto.join(' · '), '', '', '', ''], resto: true, tier: T.tier });
  });
  return out;
}
