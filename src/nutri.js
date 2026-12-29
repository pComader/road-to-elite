'use strict';
// v0.35 · Vista «Alimentación» (DN-29-28). Módulo diferido m-nutri.js.
// CONTRATO: window.RTE_NUTRI = { render(root, ctx) } con ctx = { api, S, toast, esc }.
// Los números vienen del servidor (18_nutricion.gs, sin IA). Sin conexión se pinta lo que trae la semana (combustible[iso].nutri).
(function () {
  var st = { iso: null, dia: null, semana: null, md: '', cargando: false, error: '', voto: {}, nota: null, ctx: null, root: null, pedido: {} };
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
        (i.alternativa ? '<div class="hint">o bien: ' + esc(i.alternativa.nombre) + '</div>' : '') + (i.texto ? '<p>' + esc(i.texto) + '</p>' : '');
      var fb = i.tipo === 'comida' && pl ? '<div class="nutri-fb"><button type="button" data-n-voto="up" data-n-k="' + esc(i.clave) + '" aria-pressed="' + (v === 'up') + '" aria-label="Me gusta">👍</button>' +
        '<button type="button" data-n-voto="down" data-n-k="' + esc(i.clave) + '" aria-pressed="' + (v === 'down') + '" aria-label="No me gusta">👎</button></div>' : '';
      var nota = st.nota === k ? '<div class="nutri-row nutri-nota"><input id="nutri-nota" maxlength="300" placeholder="¿Qué cambiarías? (opcional)" aria-label="Nota"><button class="btn sm" type="button" data-n-act="nota" data-n-k="' + esc(i.clave) + '">Guardar nota</button></div>' : '';
      return '<article class="nutri-it k-' + esc(i.tipo) + (i.electrolitos ? ' electro' : '') + '"><time>' + esc(i.hora) + '</time><div class="nutri-it-b"><div class="nutri-it-h"><h4>' + esc(i.nombre) + '</h4>' + fb + '</div>' + cuerpo + nota + '</div></article>';
    }).join('') + '</section>';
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
      (c.items.length ? c.items.map(function (i) { return fila(i.nombre + '|' + i.unidad, esc(i.nombre) + ' · ' + coma(i.cantidad) + ' ' + esc(i.unidad), i.recetas.join(', ')); }).join('') : '<p class="hint">No hay nada que cocinar esa semana todavía.</p>') +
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
    if (!d) { root.innerHTML = h + '<p class="hint">' + (st.cargando ? 'Calculando…' : 'Sin datos de este día.') + '</p></div>'; return; }
    h += pesoCard(d);
    h += '<section class="nutri-sum">' + anillo(d) + '<div class="nutri-bars">' + barra('P', 'Proteína', d.P, d.gkg.P, d.rangos.P, 'b-p') + barra('H', 'Hidratos', d.H, d.gkg.H, d.rangos.H, 'b-h') + barra('G', 'Grasa', d.G, d.gkg.G, d.rangos.G, 'b-g') + '</div></section>';
    h += tira(sem, d.iso) + avisos(d) + linea(d) + agua(d) + suplementos(d) + interruptores(d);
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
      if (a === 'recalc') { b.disabled = true; cargar(st.iso, 'nutri_aprobar').then(function () { toast('Recalculado'); }).catch(function (er) { toast('No se pudo: ' + er.message); }); }
    }
  }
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
