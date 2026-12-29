'use strict';
// v0.35 · Vista «Alimentación» (DN-29-28). Módulo diferido m-nutri.js.
// CONTRATO: window.RTE_NUTRI = { render(root, ctx) } con ctx = { api, S, toast, esc }.
// Los números vienen del servidor (18_nutricion.gs, sin IA). Sin conexión se pinta lo que trae la semana (combustible[iso].nutri).
(function () {
  var st = { iso: null, dia: null, semana: null, md: '', cargando: false, error: '', voto: {}, nota: null, ctx: null, root: null, pedido: {}, vista: 'dia', abierto: null, receta: null, menu: null, pesos: [] };
  var DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
  function hoyIso() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function sumar(iso, n) { var d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function lunes(iso) { var w = new Date(iso + 'T12:00:00Z').getUTCDay(); return sumar(iso, -((w + 6) % 7)); }
  function miles(n) { return String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function coma(n) { return String(n == null ? '' : n).replace('.', ','); }
  function esc(s) { return st.ctx && st.ctx.esc ? st.ctx.esc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function toast(t) { if (st.ctx && st.ctx.toast) st.ctx.toast(t); }
  function diasSemana() { var S = st.ctx && st.ctx.S, d = S && S.data; return d && d.dias ? d.dias : []; }
  /** Lo que ya trae la semana (sirve sin conexión). */
  function offline(iso) { var l = diasSemana().filter(function (x) { return x.iso === iso; })[0]; return l && l.combustible && l.combustible.nutri ? l.combustible.nutri : null; }
  function semanaOffline() { return diasSemana().map(function (x) { var n = x.combustible && x.combustible.nutri; return n ? { iso: n.iso, kcal: n.kcal, P: n.P, H: n.H, G: n.G, tipo: n.tipo, chip: n.chip } : { iso: x.iso, kcal: null, tipo: '' }; }); }
  function isoInicial() { var S = st.ctx.S, d = S && S.data; if (d && d.dias && d.dias[S.dia]) return d.dias[S.dia].iso; return hoyIso(); }

  function llamar(cuerpo) {
    return Promise.resolve(st.ctx.api(cuerpo)).then(function (r) { if (!r || !r.ok) throw new Error((r && (r.detalle || r.error)) || 'sin respuesta'); return r; });
  }
  function cargar(iso, accion, extra) {
    st.cargando = true; st.error = ''; pintar();
    var c = Object.assign({ action: accion || 'nutri', iso: iso }, extra || {});
    return llamar(c).then(function (r) {
      st.cargando = false;
      if (r.dia) { st.dia = r.dia; st.semana = r.semana || st.semana; st.md = r.md || st.md; }
      if (r.pesos) st.pesos = r.pesos;
      pintar(); return r;
    }).catch(function (e) { st.cargando = false; st.error = String(e && e.message || e); pintar(); throw e; });
  }

  // ---------- piezas ----------
  function anillo(d) {
    var tot = 4 * d.P + 4 * d.H + 9 * d.G || 1, R = 52, C = 2 * Math.PI * R, ini = 0;
    var seg = [['P', 4 * d.P, 'var(--nutri-p)'], ['H', 4 * d.H, 'var(--nutri-h)'], ['G', 9 * d.G, 'var(--nutri-g)']].map(function (s) {
      var l = s[1] / tot * C, o = '<circle cx="64" cy="64" r="' + R + '" fill="none" stroke="' + s[2] + '" stroke-width="12" stroke-dasharray="' + Math.max(0, l - 3).toFixed(1) + ' ' + C.toFixed(1) + '" stroke-dashoffset="' + (-ini).toFixed(1) + '" transform="rotate(-90 64 64)"/>';
      ini += l; return o;
    }).join('');
    return '<svg class="nutri-ring" viewBox="0 0 128 128" role="img" aria-label="' + miles(d.kcal) + ' kcal"><circle cx="64" cy="64" r="' + R + '" fill="none" stroke="var(--surface-2)" stroke-width="12"/>' + seg +
      '<text x="64" y="62" text-anchor="middle" class="nutri-ring-n">' + miles(d.kcal) + '</text><text x="64" y="80" text-anchor="middle" class="nutri-ring-u">kcal</text></svg>';
  }
  function barra(k, nom, g, gkg, rango, cls) {
    var max = Math.max(rango[1], g) * 1.1, pct = Math.min(100, g / max * 100), a = rango[0] / max * 100, b = rango[1] / max * 100;
    return '<div class="nutri-bar ' + cls + '"><div class="nutri-bar-t"><b>' + nom + '</b><span>' + g + ' g · ' + coma(gkg) + ' g/kg</span></div>' +
      '<div class="nutri-bar-r"><i style="width:' + pct.toFixed(1) + '%"></i><em style="left:' + a.toFixed(1) + '%;width:' + (b - a).toFixed(1) + '%"></em></div>' +
      '<div class="nutri-bar-h">rango ' + rango[0] + '–' + rango[1] + ' g</div></div>';
  }
  function tira(semana, iso) {
    if (!semana || !semana.length) return '';
    var max = Math.max.apply(null, semana.map(function (s) { return s.kcal || 0; })) || 1;
    return '<div class="nutri-strip" role="tablist" aria-label="Kcal de la semana">' + semana.map(function (s, i) {
      var h = s.kcal ? Math.max(18, s.kcal / max * 100) : 8;
      return '<button type="button" class="nutri-day t-' + esc(s.tipo || 'x') + '" data-n-dia="' + esc(s.iso) + '" aria-pressed="' + (s.iso === iso) + '"' + (s.iso === hoyIso() ? ' data-hoy="1"' : '') + '>' +
        '<span class="nutri-day-b"><i style="height:' + h.toFixed(0) + '%"></i></span><b>' + DIAS[i] + '</b><small>' + (s.kcal ? coma((s.kcal / 1000).toFixed(1)) + 'k' : '—') + '</small></button>';
    }).join('') + '</div>';
  }
  function pesoCard(d) {
    var p = d.peso && d.peso.estado; if (!p || !p.pedir) return '';
    return '<section class="nutri-card nutri-peso"><h3>⚖ Toca pesarte</h3><p class="hint">En ayunas, después de orinar y sin ropa. ' + (p.faltan ? 'Faltan ' + p.faltan + (p.faltan > 1 ? ' mediciones' : ' medición') + ' para el siguiente ajuste de kcal.' : '') +
      (p.ultima ? ' Última: ' + coma(p.ultima.kg) + ' kg (' + esc(p.ultima.iso.slice(8) + '/' + p.ultima.iso.slice(5, 7)) + ').' : '') + '</p>' +
      '<div class="nutri-row"><input id="nutri-kg" inputmode="decimal" placeholder="' + coma(d.peso.kg) + '" aria-label="Peso en kg"><span>kg</span><button class="btn btn-primary" type="button" data-n-act="peso">Guardar</button></div></section>';
  }
  function avisos(d) {
    var l = (d.avisos || []).slice(); (d.avisosCafe || []).forEach(function (t) { l.push({ n: 'aviso', t: '☕ ' + t }); });
    if (!l.length) return '';
    return '<div class="nutri-avisos">' + l.map(function (a) { return '<div class="nutri-aviso n-' + esc(a.n) + '">' + esc(a.t) + '</div>'; }).join('') + '</div>';
  }
  function agua(d) {
    var h = d.hidratacion, m = d.marcas || { agua: 0, cafes: 0, mg: 0 }, c = d.cafeina, v = '';
    for (var i = 0; i < h.vasos; i++) v += '<button type="button" class="nutri-vaso' + (i < m.agua ? ' on' : '') + '" data-n-vaso="' + (i + 1) + '" aria-label="Vaso ' + (i + 1) + '" aria-pressed="' + (i < m.agua) + '"></button>';
    return '<section class="nutri-card"><div class="nutri-card-h"><h3>💧 ' + coma(h.litros) + ' L</h3><span class="hint">' + m.agua + ' de ' + h.vasos + ' vasos de ' + h.vasoMl + ' ml</span></div>' +
      '<div class="nutri-vasos">' + v + '</div>' +
      (h.electrolitos ? '<p class="nutri-electro"><b>Electrolitos hoy.</b> ' + esc(h.casera) + '</p>' : '') + '<p class="hint">' + esc(h.reglas) + '</p>' +
      '<div class="nutri-cafe"><span>☕ <b>' + m.cafes + '</b> · ≈' + m.mg + ' / ' + c.max + ' mg</span><span class="hint">último antes de las ' + esc(c.hasta) + '</span>' +
      '<button type="button" class="btn sm" data-n-cafe="-1" aria-label="Quitar café">−</button><button type="button" class="btn sm" data-n-cafe="1" aria-label="Añadir café">＋ café</button></div>' +
      (c.pre || []).map(function (p) { return '<p class="hint">Pre ' + esc(p.turno) + ' (' + esc(p.hora) + '): ' + esc(p.texto) + '</p>'; }).join('') + '</section>';
  }
  function macros(o) { return o ? '<span class="nutri-mac">P ' + o.P + ' · H ' + o.H + ' · G ' + o.G + ' · ' + miles(o.kcal) + ' kcal</span>' : ''; }
  function mcHtml(m) { // v0.52.2 · receta oficial de Monsieur Cuisine (nombre exacto para buscarla en la máquina)
    if (!m || !m.nombre) return '';
    var n = '«' + esc(m.nombre) + '»';
    return '<span class="nutri-mc">🍲 Monsieur Cuisine: ' + (m.url ? '<a href="' + esc(m.url) + '" target="_blank" rel="noopener">' + n + '</a>' : n) + '</span>';
  }
  function loteHtml(l) { // v0.53.0 · cocinar para 2 días / congelador / nevera
    if (!l || !l.texto) return '';
    var ic = l.tipo === 'cocinar' ? '👨‍🍳' : l.tipo === 'congelador' ? '❄️' : '🥡';
    return '<span class="nutri-lote nutri-lote-' + esc(l.tipo) + '">' + ic + ' ' + esc(l.texto) + '</span>';
  }
  function linea(d) {
    return '<section class="nutri-tl" aria-label="Comidas del día">' + d.comidas.map(function (i) {
      var k = d.iso + '|' + i.clave, v = st.voto[k], pl = i.plato;
      var cuerpo = (i.obj ? macros(i.obj) : '') +
        (pl ? '<div class="nutri-plato"><b>' + esc(pl.nombre) + (pl.factor !== 1 ? ' <span class="kg">×' + coma(pl.factor) + '</span>' : '') + '</b><span>' + esc(pl.racion) + '</span>' + (pl.completa ? '<span class="nutri-mas">' + esc(pl.completa) + '</span>' : '') + mcHtml(pl.mc) + loteHtml(pl.lote) + (pl.ajuste ? '<span class="nutri-lote nutri-lote-ajuste">🔧 ' + esc(pl.ajuste) + '</span>' : '') + (pl.dulce ? '<span class="nutri-mas">🍯 Lleva azúcar (' + coma(pl.azucar) + ' g): va aquí porque es antes o después de entrenar</span>' : '') + '</div>' : '') +
        (i.receta ? '<div class="hint">📖 De tus recetas: ' + esc(i.receta.nombre) + mcHtml(i.receta.mc) + '</div>' : '') +
        (i.alternativa && !i.fuera ? '<div class="hint">o bien: ' + esc(i.alternativa.nombre) + '</div>' : '') + (i.picoteo ? '<div class="nutri-mas">🍿 Picoteo apuntado: ≈' + i.picoteo + ' kcal (se descuenta de lo que queda del día)</div>' : '') + (i.texto ? '<p>' + esc(i.texto) + '</p>' : '') +
        (i.tipo === 'comida' ? acciones(i) : '');
      var fb = i.tipo === 'comida' && pl ? '<div class="nutri-fb"><button type="button" data-n-voto="up" data-n-k="' + esc(i.clave) + '" aria-pressed="' + (v === 'up') + '" aria-label="Me gusta">👍</button>' +
        '<button type="button" data-n-voto="down" data-n-k="' + esc(i.clave) + '" aria-pressed="' + (v === 'down') + '" aria-label="No me gusta">👎</button></div>' : '';
      var nota = st.nota === k ? '<div class="nutri-row nutri-nota"><input id="nutri-nota" maxlength="300" placeholder="¿Qué cambiarías? (opcional)" aria-label="Nota"><button class="btn sm" type="button" data-n-act="nota" data-n-k="' + esc(i.clave) + '">Guardar nota</button></div>' : '';
      return '<article class="nutri-it k-' + esc(i.tipo) + (i.electrolitos ? ' electro' : '') + '"><time>' + esc(i.hora) + '</time><div class="nutri-it-b"><div class="nutri-it-h"><h4>' + esc(i.nombre) + '</h4>' + fb + '</div>' + cuerpo + nota + '</div></article>';
    }).join('') + '</section>';
  }
  // ---------- v0.56.0 · acciones del plato: receta, cambiar, comí fuera, picoteo, lote ----------
  function acciones(i) {
    var k = i.clave, pl = i.plato, ab = st.abierto && st.abierto.k === k ? st.abierto.que : '', h = '<div class="nutri-acts">';
    if (pl && pl.id !== 'fuera') h += '<button type="button" class="btn sm" data-n-rec="' + esc(k) + '">📖 Receta</button>';
    if (!i.fuera) h += '<button type="button" class="btn sm" data-n-abre="cambiar" data-n-k="' + esc(k) + '">🔄 Cambiar</button>';
    h += '<button type="button" class="btn sm" data-n-abre="fuera" data-n-k="' + esc(k) + '">🍽 Comí fuera</button><button type="button" class="btn sm" data-n-abre="picoteo" data-n-k="' + esc(k) + '">🍿 Picoteo</button>';
    if (pl && pl.lote && pl.lote.tipo === 'cocinar') h += '<button type="button" class="btn sm" data-n-lote="cocinado" data-n-k="' + esc(k) + '">✅ Cocinado</button><button type="button" class="btn sm" data-n-lote="no_cocinado" data-n-k="' + esc(k) + '">❌ No lo cociné</button>';
    if (i.fuera || i.picoteo || (pl && pl.cambiado)) h += '<button type="button" class="btn sm" data-n-deshacer="' + esc(k) + '">↩ Deshacer</button>';
    h += '</div>';
    if (ab === 'cambiar') h += '<div class="nutri-opc">' + ((i.opciones || []).length ? i.opciones.map(function (o) { return '<button type="button" class="nutri-opc-b" data-n-cambia="' + esc(o.id) + '" data-n-k="' + esc(k) + '"><b>' + esc(o.nombre) + '</b><small>×' + coma(o.factor) + ' · ' + miles(o.kcal) + ' kcal · P ' + o.P + ' · H ' + o.H + ' · G ' + o.G + (o.dulce ? ' · 🍯' : '') + '</small></button>'; }).join('') : '<p class="hint">No hay más platos que encajen en esta comida.</p>') + '</div>';
    if (ab === 'fuera') h += '<div class="nutri-opc">' + [['ligera', 'Ligera · ≈700 kcal', 'plato + agua'], ['normal', 'Normal · ≈1.000 kcal', 'primero + segundo o menú'], ['copiosa', 'Copiosa · ≈1.400 kcal', 'menú + postre o celebración']].map(function (o) { return '<button type="button" class="nutri-opc-b" data-n-fuera="' + o[0] + '" data-n-k="' + esc(k) + '"><b>' + o[1] + '</b><small>' + o[2] + '</small></button>'; }).join('') + '</div>';
    if (ab === 'picoteo') h += '<div class="nutri-opc">' + [['pequeno', 'Pequeño · ≈250 kcal', 'un puñado, unas aceitunas, un dulce'], ['grande', 'Grande · ≈500 kcal', 'aperitivo largo, varios dulces']].map(function (o) { return '<button type="button" class="nutri-opc-b" data-n-pico="' + o[0] + '" data-n-k="' + esc(k) + '"><b>' + o[1] + '</b><small>' + o[2] + '</small></button>'; }).join('') + '</div>';
    if (st.receta && st.receta.k === k) h += recetaHtml(st.receta);
    return h;
  }
  function cant(q, u, m) { var x = q * m; if (!(x > 0)) return ''; x = u === 'g' || u === 'ml' ? (x >= 1000 ? coma(Math.round(x / 100) / 10) + (u === 'g' ? ' kg' : ' L') : Math.round(x / 5) * 5 + ' ' + u) : coma(Math.round(x * 4) / 4) + ' ' + (u === 'ud' ? '' : u); return x; }
  function recetaHtml(r) {
    if (r.cargando) return '<div class="nutri-rec"><p class="hint">Cargando receta…</p></div>';
    if (r.error) return '<div class="nutri-rec"><p class="hint">No se pudo cargar: ' + esc(r.error) + '</p></div>';
    var lote = r.recetaLote > 0, cab = '<tr><th>Ingrediente</th><th>Hoy (×' + coma(r.factorHoy) + ')</th>' + (lote ? '<th>Lote (receta ×' + coma(r.recetaLote) + ')</th>' : '') + '<th>Receta entera</th></tr>';
    var filas = r.ingredientes.map(function (i) { return '<tr><td>' + esc(i.n) + '</td><td>' + (i.q ? cant(i.q, i.u, r.recetaHoy) : '—') + '</td>' + (lote ? '<td>' + (i.q ? cant(i.q, i.u, r.recetaLote) : '—') + '</td>' : '') + '<td>' + (i.q ? cant(i.q, i.u, 1) : 'al gusto') + '</td></tr>'; }).join('');
    return '<div class="nutri-rec"><h5>📖 ' + esc(r.nombre) + '</h5><p class="hint">Receta entera = ' + r.base + ' raciones · por ración (versión RTE): ' + miles(r.kcal) + ' kcal · P ' + r.P + ' · H ' + r.H + ' · G ' + r.G + (r.prep ? ' · ' + r.prep + ' min' : '') + '</p>' +
      (r.ajuste ? '<p class="nutri-lote nutri-lote-ajuste">🔧 ' + esc(r.ajuste) + '</p>' : '') +
      '<div class="nutri-rec-t"><table>' + cab + filas + '</table></div>' +
      (r.utensilios.length ? '<p><b>Utensilios:</b> ' + esc(r.utensilios.join(' · ')) + '</p>' : '') +
      (r.pasos.length ? '<ol class="nutri-pasos">' + r.pasos.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ol>' : '<p class="hint">Pasos: los guía la máquina en la receta oficial.</p>') +
      (r.conserva ? '<p class="hint">❄️ ' + esc(r.conserva) + '</p>' : '') + mcHtml(r.mc) +
      '<div class="nutri-row"><button type="button" class="btn sm" data-n-act="rec_cerrar">Cerrar receta</button></div></div>';
  }
  function verduraCard(d) {
    var v = d.verdura; if (!v) return '';
    var pct = Math.min(100, v.g / v.objetivo * 100);
    return '<section class="nutri-card"><div class="nutri-card-h"><h3>🥦 Fruta y verdura · ' + miles(v.g) + ' g</h3><span class="hint">mínimo ' + v.minimo + ' g · ideal ' + v.objetivo + ' g</span></div><div class="nutri-bar-r"><i style="width:' + pct.toFixed(0) + '%"></i></div><p class="hint">' + esc(v.texto) + ' La patata no cuenta.</p></section>';
  }
  function pesoGrafica() {
    var p = st.pesos || []; if (p.length < 2) return '';
    var W = 320, Hh = 110, min = Math.min.apply(null, p.map(function (x) { return x.kg; })) - 0.5, max = Math.max.apply(null, p.map(function (x) { return x.kg; })) + 0.5;
    var X = function (i) { return 10 + i * (W - 20) / (p.length - 1); }, Y = function (kg) { return Hh - 12 - (kg - min) / (max - min) * (Hh - 24); };
    var med = p.map(function (x, i) { var a = p.slice(Math.max(0, i - 2), i + 1); return a.reduce(function (s, y) { return s + y.kg; }, 0) / a.length; });
    var lin = p.map(function (x, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(x.kg).toFixed(1); }).join(' '), tend = med.map(function (m, i) { return (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(m).toFixed(1); }).join(' ');
    var u = p[p.length - 1], dif = Math.round((med[med.length - 1] - med[0]) * 10) / 10;
    return '<section class="nutri-card"><div class="nutri-card-h"><h3>⚖ Peso · ' + coma(u.kg) + ' kg</h3><span class="hint">tendencia ' + (dif > 0 ? '+' : '') + coma(dif) + ' kg en ' + p.length + ' pesadas</span></div>' +
      '<svg viewBox="0 0 ' + W + ' ' + Hh + '" class="nutri-peso-g" role="img" aria-label="Evolución del peso"><path d="' + lin + '" fill="none" stroke="var(--muted,#888)" stroke-width="1.5"/><path d="' + tend + '" fill="none" stroke="var(--nutri-p,#4caf50)" stroke-width="2.5"/>' +
      p.map(function (x, i) { return '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(x.kg).toFixed(1) + '" r="2.5" fill="var(--muted,#888)"/>'; }).join('') + '</svg><p class="hint">Gris: cada pesada en ayunas · verde: media de las 3 últimas (la que usa el ajuste de kcal cada 3 pesadas).</p></section>';
  }
  function semanaHtml() {
    var m = st.menu; if (!m) return '<p class="hint">Cargando la semana…</p>';
    if (m.error) return '<div class="nutri-aviso n-aviso">No se pudo cargar la semana: ' + esc(m.error) + '</div>';
    var ic = function (l) { return !l ? '' : l.tipo === 'cocinar' ? '👨‍🍳' : l.tipo === 'congelador' ? '❄️' : '🥡'; };
    var h = '<div class="nutri-sem">' + m.dias.map(function (d) {
      return '<section class="nutri-card nutri-sem-d' + (d.iso === hoyIso() ? ' hoy' : '') + '"><div class="nutri-card-h"><h3>' + esc(d.dia) + ' ' + d.iso.slice(8) + '/' + d.iso.slice(5, 7) + '</h3><span class="hint">' + esc(d.chip || '') + (d.kcal ? ' · ' + miles(d.kcal) + ' kcal' : '') + '</span></div>' +
        (d.comidas ? '<ul class="nutri-sem-l">' + d.comidas.map(function (c) { return '<li><span class="hint">' + esc(c.hora) + '</span> ' + ic(c.lote) + ' <b>' + esc(c.plato) + '</b> <span class="kg">×' + coma(c.factor) + '</span>' + (c.lote && c.lote.tipo === 'cocinar' ? ' <small>· haz receta ×' + coma(c.lote.k) + '</small>' : '') + (c.cambiado ? ' <small>· cambiado</small>' : '') + '</li>'; }).join('') + '</ul>' : '<p class="hint">Sin datos.</p>') +
        (d.verdura != null ? '<p class="hint">🥦 ' + miles(d.verdura) + ' g de fruta y verdura</p>' : '') + '<button type="button" class="btn sm" data-n-ver="' + esc(d.iso) + '">Ver el día</button></section>';
    }).join('') + '</div>';
    var c = m.congelador || [];
    h += '<section class="nutri-card"><h3>❄️ Congelador</h3>' + (c.length ? '<ul class="nutri-sup">' + c.map(function (t) { return '<li><b>' + esc(t.nombre) + '</b> <span class="hint">cocinado el ' + t.cocinado.slice(8) + '/' + t.cocinado.slice(5, 7) + ' · ' + esc(t.estado) + (t.sale ? ' (cena del ' + t.sale.slice(8) + '/' + t.sale.slice(5, 7) + ')' : '') + '</span></li>'; }).join('') + '</ul>' : '<p class="hint">Vacío.</p>') +
      '<p class="hint">Si un día no cocinas, márcalo con «❌ No lo cociné» en el plato: el tupper desaparece y la semana siguiente se reajusta.</p></section>';
    return h;
  }
  function suplementos(d) {
    if (!d.suplementos || !d.suplementos.length) return '';
    return '<section class="nutri-card"><h3>Suplementos</h3><ul class="nutri-sup">' + d.suplementos.map(function (s) { return '<li><b>' + esc(s.nombre) + '</b> <span class="kg">' + esc(s.dosis) + '</span>' + (s.nota ? '<br><span class="hint">' + esc(s.nota) + '</span>' : '') + '</li>'; }).join('') + '</ul></section>';
  }
  function interruptores(d) {
    var sw = function (clave, on, nom, txt) { return '<label class="nutri-sw"><input type="checkbox" data-n-sw="' + clave + '"' + (on ? ' checked' : '') + '><span></span><b>' + nom + '</b><small>' + txt + '</small></label>'; };
    return '<section class="nutri-card nutri-sws">' + sw('nut_modo_viaje', d.modos.viaje, 'Modo viaje', 'Sin batido ni creatina') + sw('nut_recomposicion', d.modos.recomp, 'Recomposición', '−10 % solo en días suaves') + '</section>';
  }
  function porque(d) {
    return '<details class="nutri-why"><summary>Por qué estos números</summary><div class="exp-body"><ul>' + d.porque.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' +
      '<p class="hint">Estimaciones (±10–15 %): por eso la base se corrige con tu peso cada 3 mediciones. No sustituye a un dietista-nutricionista ni a tu clínica.</p>' +
      '<ol class="nutri-src">' + (d.fuentes || []).map(function (f) { return '<li><a href="' + esc(f[1]) + '" target="_blank" rel="noopener">' + esc(f[0]) + '</a></li>'; }).join('') + '</ol></div></details>';
  }

  // v0.54.0 · lista de la compra de la semana (lo que toca cocinar; lo del congelador y la nevera no se compra)
  function compraMarcas(l) { try { return JSON.parse(localStorage.getItem('rte_compra_' + l) || '{}'); } catch (e) { return {}; } }
  function compraHtml() {
    var c = st.compra; if (!c) return '';
    if (c.cargando) return '<section class="nutri-card"><h3>🛒 Lista de la compra</h3><p class="hint">Sumando las recetas de la semana…</p></section>';
    var mk = compraMarcas(c.lunes), fecha = function (i) { return i.slice(8) + '/' + i.slice(5, 7); };
    var fila = function (id, txt, sub) { return '<label class="nutri-compra-it"><input type="checkbox" data-n-compra="' + esc(id) + '"' + (mk[id] ? ' checked' : '') + '><span><b>' + txt + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span></label>'; };
    return '<section class="nutri-card nutri-compra"><h3>🛒 Compra · semana ' + fecha(c.lunes) + '–' + fecha(c.domingo) + '</h3>' +
      '<div class="nutri-row"><button type="button" class="btn sm" data-n-act="compra" data-n-sig="0">Esta semana</button><button type="button" class="btn sm" data-n-act="compra" data-n-sig="1">Semana que viene</button><button type="button" class="btn sm" data-n-act="compra_cerrar">Cerrar</button></div>' +
      (c.items.length ? (function () { var sec = '', out = ''; c.items.forEach(function (i) { if (i.seccion && i.seccion !== sec) { sec = i.seccion; out += '<h4 class="nutri-sec">' + esc(sec) + '</h4>'; } out += fila(i.nombre + '|' + i.unidad, esc(i.nombre) + ' · ' + coma(i.cantidad) + ' ' + esc(i.unidad), i.recetas.join(', ')); }); return out; })() : '<p class="hint">No hay nada que cocinar esa semana todavía.</p>') +
      (c.despensa.length ? '<details><summary>Despensa: revisa que tienes (' + c.despensa.length + ')</summary>' + c.despensa.map(function (x) { return fila('d|' + x, esc(x)); }).join('') + '</details>' : '') +
      '<details><summary>Qué se cocina (' + c.recetas.length + ')</summary><ul class="nutri-sup">' + c.recetas.map(function (r) { return '<li>' + esc(r.dia) + ' ' + fecha(r.iso) + ' · ' + esc(r.nombre) + ' <span class="kg">receta ×' + coma(r.k) + '</span></li>'; }).join('') + '</ul></details>' +
      (c.archivo ? '<p class="hint">Copia en Drive: ' + esc(c.archivo) + '</p>' : '') + '</section>';
  }
  function pintar() {
    var root = st.root; if (!root) return;
    var d = st.dia || offline(st.iso), sem = st.semana || semanaOffline();
    var h = '<div class="nutri">';
    h += '<header class="nutri-h"><div><h2>Alimentación</h2><span class="hint">' + esc(d ? d.dia + ' ' + d.iso.slice(8) + '/' + d.iso.slice(5, 7) : st.iso) + (st.cargando ? ' · actualizando…' : '') + '</span></div>' + (d ? '<span class="nutri-chip t-' + esc(d.tipo) + '">' + esc(d.chip) + '</span>' : '') + '</header>';
    if (st.error && !d) h += '<div class="nutri-aviso n-aviso">No se pudo cargar: ' + esc(st.error) + '</div>';
    h += '<div class="nutri-tabs" role="tablist"><button type="button" class="btn sm" data-n-vista="dia" aria-pressed="' + (st.vista === 'dia') + '">Día</button><button type="button" class="btn sm" data-n-vista="semana" aria-pressed="' + (st.vista === 'semana') + '">Semana</button></div>';
    if (st.vista === 'semana') { root.innerHTML = h + semanaHtml() + compraHtml() + '<div class="nutri-acc"><button type="button" class="btn" data-n-act="compra">🛒 Lista de la compra</button></div></div>'; return; }
    if (!d) { root.innerHTML = h + '<p class="hint">' + (st.cargando ? 'Calculando…' : 'Sin datos de este día.') + '</p></div>'; return; }
    h += pesoCard(d);
    h += '<section class="nutri-sum">' + anillo(d) + '<div class="nutri-bars">' + barra('P', 'Proteína', d.P, d.gkg.P, d.rangos.P, 'b-p') + barra('H', 'Hidratos', d.H, d.gkg.H, d.rangos.H, 'b-h') + barra('G', 'Grasa', d.G, d.gkg.G, d.rangos.G, 'b-g') + '</div></section>';
    h += tira(sem, d.iso) + avisos(d) + linea(d) + verduraCard(d) + agua(d) + pesoGrafica() + suplementos(d) + interruptores(d);
    h += compraHtml();
    h += '<div class="nutri-acc"><button type="button" class="btn" data-n-act="compra">🛒 Lista de la compra</button><button type="button" class="btn" data-n-act="md">Copiar .md</button><button type="button" class="btn" data-n-act="recalc">Recalcular</button></div>';
    h += porque(d) + '</div>';
    root.innerHTML = h;
  }

  function copiar(txt) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(txt);
    return new Promise(function (ok) { var ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} ta.remove(); ok(); });
  }
  function alClic(e) {
    var t = e.target, b;
    if ((b = t.closest('[data-n-dia]'))) { st.iso = b.dataset.nDia; st.dia = offline(st.iso); st.md = ''; pintar(); cargar(st.iso).catch(function () {}); return; }
    if ((b = t.closest('[data-n-vista]'))) { st.vista = b.dataset.nVista; pintar(); if (st.vista === 'semana') cargarSemana(); return; }
    if ((b = t.closest('[data-n-ver]'))) { st.vista = 'dia'; st.iso = b.dataset.nVer; st.dia = offline(st.iso); pintar(); cargar(st.iso).catch(function () {}); return; }
    if ((b = t.closest('[data-n-abre]'))) { var q = b.dataset.nAbre, kk0 = b.dataset.nK; st.abierto = st.abierto && st.abierto.k === kk0 && st.abierto.que === q ? null : { k: kk0, que: q }; pintar(); return; }
    if ((b = t.closest('[data-n-rec]'))) {
      var kr = b.dataset.nRec, ir = it_(kr); if (!ir || !ir.plato) return;
      if (st.receta && st.receta.k === kr) { st.receta = null; pintar(); return; }
      st.receta = { k: kr, cargando: true }; pintar();
      llamar({ action: 'nutri_receta', iso: st.iso, id: ir.plato.id, factor: ir.plato.factor, k: ir.plato.lote && ir.plato.lote.k || 0 }).then(function (r) { r.k = kr; st.receta = r; pintar(); }).catch(function (er) { st.receta = { k: kr, error: er.message }; pintar(); }); return;
    }
    if ((b = t.closest('[data-n-cambia]'))) { var ic = it_(b.dataset.nK), op = (ic && ic.opciones || []).filter(function (o) { return o.id === b.dataset.nCambia; })[0]; cambio({ tipo: 'cambio', comida: b.dataset.nK, plato_id: b.dataset.nCambia, plato: op ? op.nombre : '' }, 'Plato cambiado'); return; }
    if ((b = t.closest('[data-n-fuera]'))) { cambio({ tipo: 'fuera', comida: b.dataset.nK, nivel: b.dataset.nFuera }, 'Apuntado: el resto del día se ajusta'); return; }
    if ((b = t.closest('[data-n-pico]'))) { cambio({ tipo: 'picoteo', comida: b.dataset.nK, nivel: b.dataset.nPico === 'grande' ? 'grande' : 'pequeno' }, 'Picoteo apuntado: se descuenta de lo que queda'); return; }
    if ((b = t.closest('[data-n-lote]'))) { var il = it_(b.dataset.nK); if (!il || !il.plato) return; cambio({ tipo: b.dataset.nLote, comida: b.dataset.nK, plato_id: il.plato.id, plato: il.plato.nombre }, b.dataset.nLote === 'cocinado' ? 'Hecho: tupper al congelador' : 'Apuntado: sin tupper, la semana siguiente se reajusta'); return; }
    if ((b = t.closest('[data-n-deshacer]'))) { cambio({ tipo: 'deshacer', comida: b.dataset.nDeshacer }, 'Deshecho'); return; }
    if ((b = t.closest('[data-n-vaso]'))) {
      var n = +b.dataset.nVaso, m = st.dia.marcas = st.dia.marcas || { agua: 0, cafes: 0, mg: 0 }; m.agua = m.agua === n ? n - 1 : n; pintar();
      clearTimeout(st.tAgua); st.tAgua = setTimeout(function () { llamar({ action: 'nutri_marcar', iso: st.iso, agua: m.agua }).catch(function () { toast('Sin conexión: el agua se guardará al volver'); }); }, 600); return;
    }
    if ((b = t.closest('[data-n-cafe]'))) {
      var hh = new Date(), hora = ('0' + hh.getHours()).slice(-2) + ':' + ('0' + hh.getMinutes()).slice(-2); b.disabled = true;
      llamar({ action: 'nutri_marcar', iso: st.iso, cafe: +b.dataset.nCafe, hora: hora }).then(function (r) { st.dia.marcas = r.marcas; st.dia.avisosCafe = r.avisosCafe; pintar(); if (r.avisosCafe && r.avisosCafe.length) toast(r.avisosCafe[0]); })
        .catch(function (er) { b.disabled = false; toast('No se pudo guardar: ' + er.message); }); return;
    }
    if ((b = t.closest('[data-n-voto]'))) {
      var k = b.dataset.nK, it = st.dia.comidas.filter(function (x) { return x.clave === k; })[0]; if (!it || !it.plato) return;
      st.voto[st.iso + '|' + k] = b.dataset.nVoto; st.nota = st.iso + '|' + k; pintar();
      llamar({ action: 'nutri_feedback', iso: st.iso, comida: k, plato_id: it.plato.id, plato: it.plato.nombre, voto: b.dataset.nVoto }).then(function () { toast(b.dataset.nVoto === 'up' ? 'Apuntado: lo propondré más' : 'Apuntado: lo propondré menos'); })
        .catch(function () { toast('No se pudo guardar el voto'); }); return;
    }
    if ((b = t.closest('[data-n-act]'))) {
      var a = b.dataset.nAct;
      if (a === 'peso') {
        var inp = st.root.querySelector('#nutri-kg'), kg = parseFloat(String(inp && inp.value || '').replace(',', '.'));
        if (!(kg > 35 && kg < 250)) { toast('Escribe tu peso en kg (p. ej. 89,6)'); return; }
        b.disabled = true; cargar(st.iso, 'nutri_peso', { peso: kg, tipo: 'Ayunas' }).then(function (r) { var c = r.registro && r.registro.ciclo; toast(c && c.cerrado ? 'Ciclo ' + c.ciclo + ' cerrado: ' + (c.kcal > 0 ? '+' : '') + c.kcal + ' kcal desde el lunes' : 'Peso guardado' + (c && c.faltan ? ' · faltan ' + c.faltan + ' para el ajuste' : '')); })
          .catch(function (er) { b.disabled = false; toast('No se pudo guardar: ' + er.message); });
      }
      if (a === 'nota') {
        var nt = st.root.querySelector('#nutri-nota'), kk = b.dataset.nK, it2 = st.dia.comidas.filter(function (x) { return x.clave === kk; })[0];
        if (nt && nt.value.trim() && it2 && it2.plato) llamar({ action: 'nutri_feedback', iso: st.iso, comida: kk, plato_id: it2.plato.id, plato: it2.plato.nombre, voto: st.voto[st.iso + '|' + kk] || 'up', nota: nt.value.trim() }).then(function () { toast('Nota guardada'); }).catch(function () { toast('No se pudo guardar la nota'); });
        st.nota = null; pintar();
      }
      if (a === 'md') {
        var hecho = function (md) { copiar(md).then(function () { toast('.md copiado: pégalo en Gemini o ChatGPT'); }); };
        if (st.md) hecho(st.md); else cargar(st.iso).then(function (r) { if (r.md) hecho(r.md); }).catch(function () { toast('Sin conexión: el .md necesita el servidor'); });
      }
      if (a === 'compra') {
        var sig = b.dataset.nSig === '1'; st.compra = { cargando: true }; pintar();
        llamar({ action: 'nutri_compra', iso: st.iso, siguiente: sig }).then(function (r) { st.compra = r; pintar(); }).catch(function (er) { st.compra = null; pintar(); toast('No se pudo sacar la lista: ' + er.message); });
      }
      if (a === 'compra_cerrar') { st.compra = null; pintar(); }
      if (a === 'rec_cerrar') { st.receta = null; pintar(); }
      if (a === 'recalc') { b.disabled = true; cargar(st.iso, 'nutri_aprobar').then(function () { toast('Recalculado'); }).catch(function (er) { toast('No se pudo: ' + er.message); }); }
    }
  }
  function it_(k) { return st.dia && st.dia.comidas.filter(function (x) { return x.clave === k; })[0]; }
  function cambio(cuerpo, ok) { st.abierto = null; st.receta = null; cargar(st.iso, 'nutri_cambio', cuerpo).then(function () { toast(ok); st.menu = null; }).catch(function (er) { toast('No se pudo guardar: ' + er.message); }); }
  function cargarSemana() { st.menu = null; pintar(); llamar({ action: 'nutri_semana', iso: st.iso }).then(function (r) { st.menu = r; pintar(); }).catch(function (er) { st.menu = { error: er.message }; pintar(); }); }
  function alCambio(e) {
    var cc = e.target.closest && e.target.closest('[data-n-compra]');
    if (cc && st.compra) { var mk = compraMarcas(st.compra.lunes); if (cc.checked) mk[cc.dataset.nCompra] = 1; else delete mk[cc.dataset.nCompra]; try { localStorage.setItem('rte_compra_' + st.compra.lunes, JSON.stringify(mk)); } catch (er) {} return; }
    var c = e.target.closest && e.target.closest('[data-n-sw]'); if (!c) return;
    cargar(st.iso, 'nutri_config', { clave: c.dataset.nSw, valor: c.checked }).catch(function (er) { c.checked = !c.checked; toast('No se pudo cambiar: ' + er.message); });
  }

  window.RTE_NUTRI = {
    render: function (root, ctx) {
      st.ctx = ctx || {}; st.root = root;
      var iso = st.iso || isoInicial(), nueva = iso !== st.iso || !st.dia;
      st.iso = iso; if (nueva) st.dia = offline(iso) || null;
      root.onclick = alClic; root.onchange = alCambio;
      pintar();
      if (nueva || !st.pedido[iso]) { st.pedido[iso] = 1; cargar(iso).catch(function () {}); }
    },
    _estado: st
  };
})();
