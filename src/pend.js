'use strict';
// MÓDULO · v0.44 · Banco de pendientes (Menú › Pendientes) y cambio de estímulo de un bloque. Carga diferida (usa segHtml/enlazarSeg del menú).
//   Servidor: 29_banco_pendientes.gs (pendientes_banco, pend_marcar, pend_estado, pend_propuesta, pend_programar) y 30_cambio_estimulo.gs (estimulos_cambio).

  var PB_TIER = { SS: 'SS · lo que te separa del RX', S: 'S · top 5', A: 'A · calidad del WOD', '—': 'Sin carencia asignada' };
  function abrirBanco() { cerrarHoja(); S.vista = 'pendientes'; S.banco = null; render(); window.scrollTo({ top: 0 }); }
  function pbCargar() {
    return api({ action: 'pendientes_banco' }).then(ok).then(function (r) { S.banco = r.banco || []; if (S.vista === 'pendientes') render(); })
      .catch(function (e) { S.banco = { error: mensajeError(e.message) }; if (S.vista === 'pendientes') render(); });
  }
  function pbFecha(iso) { return iso ? fechaCorta(iso) : ''; }
  function pbTarjeta(p) {
    var pend = /^Pendiente/i.test(p.estado), desc = /^Descartado/i.test(p.estado);
    return '<article class="pb-c' + (pend ? '' : ' pb-off') + '" data-pb="' + esc(p.id) + '">' +
      '<div class="pb-h"><b class="pb-t">' + esc(p.titulo || 'Bloque') + '</b>' + (p.min ? '<span class="tag">⏱ ' + esc(p.min) + '′</span>' : '') + '</div>' +
      '<div class="pb-m"><span class="tag pb-tier t-' + esc(p.tier === '—' ? 'no' : p.tier) + '">' + esc(p.clase === 'METCON' ? 'Metcon' : p.tier) + '</span>' +
        '<span>' + esc(p.carencia || '') + '</span></div>' +
      '<div class="pb-o">' + esc([p.origen, p.fecha ? 'del ' + pbFecha(p.fecha) : ''].filter(Boolean).join(' · ')) + (pend ? '' : ' · <b>' + esc(p.estado) + '</b>') + '</div>' +
      (p.contenido ? '<details class="pb-det"><summary>Ver bloque</summary><div class="board">' + esc(p.contenido) + '</div>' + (p.motivo ? '<div class="hint">' + esc(p.motivo) + '</div>' : '') + '</details>' : '') +
      '<div class="pb-acc">' + (pend ?
        '<button type="button" class="btn-ghost sm pb-sig" data-pb-sig="' + esc(p.id) + '" aria-pressed="' + !!p.sig + '">' + (p.sig ? '✓ ' : '') + 'Semana que viene</button>' +
        '<button type="button" class="btn btn-primary sm" data-pb-prog="' + esc(p.id) + '">Programar ahora</button>' +
        '<button type="button" class="btn-ghost sm" data-pb-desc="' + esc(p.id) + '">Descartar</button>' :
        (desc ? '<button type="button" class="btn-ghost sm" data-pb-vuelve="' + esc(p.id) + '">↺ Devolver al banco</button>' : '')) + '</div></article>';
  }
  function renderPendientes() {
    var html = cabeceraVista('Pendientes', 'Menú'), L = S.banco;
    if (!L) {
      $app.innerHTML = html + '<div class="hint pb-pad">Cargando el banco…</div>';
      document.getElementById('atras').onclick = function () { abrirAjustes(); };
      pbCargar(); return;
    }
    if (L.error) { $app.innerHTML = html + '<div class="pos-act warn pb-pad"><b>No se pudo cargar</b><span>' + esc(L.error) + '</span></div>'; document.getElementById('atras').onclick = function () { abrirAjustes(); }; return; }
    var abiertos = L.filter(function (p) { return /^Pendiente/i.test(p.estado); }), resto = L.filter(function (p) { return !/^Pendiente/i.test(p.estado); });
    var bloques = abiertos.filter(function (p) { return p.clase !== 'METCON'; }), metcons = abiertos.filter(function (p) { return p.clase === 'METCON'; }), nSig = abiertos.filter(function (p) { return p.sig; }).length;
    html += '<section class="me pb-intro"><div><b>' + abiertos.length + ' bloque' + (abiertos.length === 1 ? '' : 's') + ' en el banco</b>' + (nSig ? ' · ' + nSig + ' para la semana que viene' : '') +
      '<div class="hint">No se programan solos. <b>Semana que viene</b>: entra en «Cargar extras» del lunes. <b>Programar ahora</b>: busco el mejor hueco; si la semana está cargada, te propongo qué cambiar.</div></div></section>';
    if (!abiertos.length) html += '<div class="empty">El banco está vacío: lo que canceles o no hagas (con «Guardar en el banco») aparecerá aquí.</div>';
    ['SS', 'S', 'A', '—'].forEach(function (t) {
      var g = bloques.filter(function (p) { return (p.tier || '—') === t; }); if (!g.length) return;
      html += '<h3 class="sec-t pb-g">' + esc(PB_TIER[t]) + '</h3>' + g.map(pbTarjeta).join('');
    });
    if (metcons.length) html += '<h3 class="sec-t pb-g">Metcons</h3>' + metcons.map(pbTarjeta).join('');
    if (resto.length) html += '<details class="avp-grupo pb-hist"><summary>Programados y descartados · últimas 3 semanas (' + resto.length + ')</summary>' + resto.map(pbTarjeta).join('') + '</details>';
    $app.innerHTML = html;
    document.getElementById('atras').onclick = function () { abrirAjustes(); };
    $app.querySelectorAll('[data-pb-sig]').forEach(function (b) { b.onclick = function () {
      var id = b.dataset.pbSig, si = b.getAttribute('aria-pressed') !== 'true', p = S.banco.filter(function (x) { return x.id === id; })[0];
      if (p) p.sig = si; render(); toast(si ? 'Entrará en «Cargar extras» de la semana que viene' : 'Ya no se programa la semana que viene');
      apiGuardar({ action: 'pend_marcar', id: id, si: si }).then(ok).then(function (r) { S.banco = r.banco; if (S.vista === 'pendientes') render(); })
        .catch(function (e) { if (p) p.sig = !si; render(); toast(mensajeError(e.message)); });
    }; });
    $app.querySelectorAll('[data-pb-desc],[data-pb-vuelve]').forEach(function (b) { b.onclick = function () {
      var vuelve = !!b.dataset.pbVuelve; if (!vuelve && !confirmar(b, '¿Descartar?')) return; b.disabled = true;
      api({ action: 'pend_estado', id: b.dataset.pbDesc || b.dataset.pbVuelve, estado: vuelve ? 'Pendiente' : 'Descartado' }).then(ok)
        .then(function (r) { S.banco = r.banco; render(); toast(vuelve ? 'De vuelta en el banco' : 'Descartado'); }).catch(falloApi(b));
    }; });
    $app.querySelectorAll('[data-pb-prog]').forEach(function (b) { b.onclick = function () { abrirProgramarPend(b.dataset.pbProg); }; });
  }

  // ---------- «Programar ahora» ----------
  function ppHueco(h) { return '<b>' + esc(h.dia) + ' ' + diaMes(h.iso) + ' · ' + (h.turno === 'AM' ? '☀️ mañana' : '🌙 tarde') + '</b>'; }
  function ppLista(l, cls) { return (l || []).length ? '<ul class="pp-l' + (cls ? ' ' + cls : '') + '">' + l.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ul>' : ''; }
  function abrirProgramarPend(id) {
    var p = (S.banco || []).filter(function (x) { return x.id === id; })[0] || { id: id, titulo: '' }, hoyL = lunesIso(hoyLocal()), q = { lunes: S.data && S.data.semana > hoyL ? S.data.semana : hoyL, P: null, dia: null, tu: 'PM', sus: null };
    var cab = '<div class="row"><h2>Programar ahora</h2><button class="btn-ghost" data-close type="button">Cerrar</button></div>' +
      '<div class="hint">' + esc(p.titulo) + (p.carencia ? ' · ' + esc(p.carencia) : '') + (p.min ? ' · ' + esc(p.min) + '′' : '') + '</div>';
    var semSeg = function () { var s2 = sumarDias(hoyL, 7); return '<div class="seg" role="group" id="pp-sem">' + [[hoyL, 'Esta semana'], [s2, 'Semana que viene']].map(function (o) { return '<button type="button" data-sv="' + o[0] + '" aria-pressed="' + (q.lunes === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>'; };
    var enviar = function (b, cuerpo, msg) {
      b.disabled = true;
      api(Object.assign({ action: 'pend_programar', id: id, ver: S.data.semana }, cuerpo)).then(ok).then(function (r) {
        if (r.semana && r.semana.lunes === S.data.semana) aplicarSemana(r.semana);
        S.banco = r.banco; cerrarHoja(); render(); toast(msg(r.programado));
      }).catch(falloApi(b));
    };
    var pinta = function () {
      var P = q.P, h = cab + semSeg();
      if (!P) { abrirHoja(h + '<div class="hint">Buscando el mejor hueco…</div>'); enlazar(); return; }
      if (P.error) { abrirHoja(h + '<div class="pos-act warn"><b>No se pudo calcular</b><span>' + esc(P.error) + '</span></div>'); enlazar(); return; }
      if (P.hueco) {
        h += '<div class="pos-act ok"><span class="pp-k">Mejor hueco</span>' + ppHueco(P.hueco) + ppLista(P.hueco.motivos) + ppLista(P.hueco.choques, 'warn') +
          '<button type="button" class="btn btn-primary" data-pp-h="' + P.hueco.iso + '|' + P.hueco.turno + '">Colocar aquí</button></div>';
        if (P.alternativas.length) h += '<div class="pp-alt">' + P.alternativas.map(function (a) { return '<button type="button" class="btn-ghost sm" data-pp-h="' + a.iso + '|' + a.turno + '">' + esc(a.dia) + ' ' + diaMes(a.iso) + ' ' + a.turno + '</button>'; }).join('') + '</div>';
      } else {
        h += '<details class="avp-grupo pp-carga"><summary>⚠ Semana cargada: no hay hueco razonable</summary>' + ppLista(P.motivoCarga) + '</details>';
        h += P.sustituciones.length ? '<h3 class="sec-t">Propuesta: cambiarlo por un extra de la app</h3>' + P.sustituciones.map(function (x) {
          return '<div class="pos-act' + (x.recomendado ? ' ok' : '') + '">' + (x.recomendado ? '<span class="pp-k">★ Recomendado</span>' : '') + '<b>' + esc(x.dia) + ' ' + diaMes(x.iso) + ' ' + x.turno + ' · en lugar de «' + esc(x.titulo) + '»</b>' +
            '<span>' + esc(x.motivo) + '</span><button type="button" class="btn' + (x.recomendado ? ' btn-primary' : '') + '" data-pp-s="' + esc(x.id) + '">Sustituir</button></div>'; }).join('') :
          '<div class="pos-act warn"><b>Ningún extra de la app se puede cambiar</b><span>Elige tú el hueco o el bloque a sustituir.</span></div>';
      }
      // a mano: día y turno
      var dias = []; P.todos.forEach(function (t) { if (dias.indexOf(t.iso) < 0) dias.push(t.iso); }); dias.sort();
      if (!q.dia || dias.indexOf(q.dia) < 0) q.dia = (P.hueco && P.hueco.iso) || dias[0];
      var sel = P.todos.filter(function (t) { return t.iso === q.dia && t.turno === q.tu; })[0];
      h += '<details class="pp-man"' + (q.abrir === 'man' ? ' open' : '') + '><summary>Elegir a mano el día y el turno</summary>' +
        '<div class="dchips">' + dias.map(function (x) { return '<button type="button" data-pp-dia="' + x + '" aria-pressed="' + (q.dia === x) + '">' + diaCortoIso(x) + ' ' + diaMes(x) + '</button>'; }).join('') + '</div>' +
        segHtml('pp-tu', [['AM', '☀️ Mañana'], ['PM', '🌙 Tarde']], q.tu) +
        (sel ? (sel.choques.length ? ppLista(sel.choques, 'warn') : '<div class="hint">Sin choques en ese hueco.</div>') : '') +
        (q.dia ? '<button type="button" class="btn" data-pp-h="' + q.dia + '|' + q.tu + '">Colocar ahí</button>' : '') + '</details>';
      // a mano: sustituir cualquier bloque
      h += '<details class="pp-man"' + (q.abrir === 'sus' ? ' open' : '') + '><summary>Sustituir a mano un bloque de la semana</summary>' +
        (P.bloques.length ? '<div class="pp-bl">' + P.bloques.map(function (b) {
          return '<button type="button" class="ce-i' + (q.sus === b.id ? ' fam' : '') + '" data-pp-b="' + esc(b.id) + '" aria-pressed="' + (q.sus === b.id) + '"><b>' + esc(b.titulo) + '</b><span>' +
            esc([b.dia + ' ' + diaMes(b.iso) + ' ' + b.turno, b.fabrik ? 'Fabrik' : b.auto ? 'extra de la app' : 'tuyo', b.min ? b.min + '′' : '', b.estado === 'BORRADOR' ? 'borrador' : ''].filter(Boolean).join(' · ')) + '</span></button>'; }).join('') + '</div>' +
          '<label class="chk"><input type="checkbox" id="pp-banco"' + (q.alBanco ? ' checked' : '') + '> Guardar el sustituido en el banco</label>' +
          '<button type="button" class="btn" id="pp-sus"' + (q.sus ? '' : ' disabled') + '>Sustituir el elegido</button>' : '<div class="hint">No quedan bloques esta semana.</div>') + '</details>';
      abrirHoja(h); enlazar();
    };
    var cargarP = function () {
      q.P = null; pinta();
      api({ action: 'pend_propuesta', id: id, lunes: q.lunes }).then(ok).then(function (r) { q.P = r.propuesta; pinta(); })
        .catch(function (e) { q.P = { error: mensajeError(e.message) }; pinta(); });
    };
    var enlazar = function () {
      $scrim.querySelectorAll('#pp-sem [data-sv]').forEach(function (b) { b.onclick = function () { if (q.lunes === b.dataset.sv) return; q.lunes = b.dataset.sv; q.dia = null; q.sus = null; cargarP(); }; });
      $scrim.querySelectorAll('[data-pp-h]').forEach(function (b) { b.onclick = function () { var x = b.dataset.ppH.split('|');
        enviar(b, { modo: 'hueco', iso: x[0], turno: x[1] }, function (r) { return 'Programado ' + diaCortoIso(r.iso) + ' ' + diaMes(r.iso) + ' ' + r.turno; }); }; });
      $scrim.querySelectorAll('[data-pp-s]').forEach(function (b) { b.onclick = function () {
        enviar(b, { modo: 'sustituir', sustituye: b.dataset.ppS }, function (r) { return 'Programado en lugar de «' + (r.sustituido ? r.sustituido.titulo : '') + '»'; }); }; });
      $scrim.querySelectorAll('[data-pp-dia]').forEach(function (b) { b.onclick = function () { q.dia = b.dataset.ppDia; q.abrir = 'man'; pinta(); }; });
      enlazarSeg('pp-tu', function (v) { q.tu = v; q.abrir = 'man'; pinta(); });
      $scrim.querySelectorAll('[data-pp-b]').forEach(function (b) { b.onclick = function () { q.sus = b.dataset.ppB; q.abrir = 'sus'; var cb = document.getElementById('pp-banco'); q.alBanco = !!(cb && cb.checked); pinta(); }; });
      var cb = document.getElementById('pp-banco'); if (cb) cb.onchange = function () { q.alBanco = cb.checked; };
      var bs = document.getElementById('pp-sus'); if (bs) bs.onclick = function () {
        var x = (q.P.bloques || []).filter(function (y) { return y.id === q.sus; })[0]; if (!x) return;
        if (x.fabrik && !confirmar(bs, '¿Sustituir un bloque de Fabrik?')) return;
        enviar(bs, { modo: 'sustituir', sustituye: q.sus, alBanco: q.alBanco }, function () { return 'Programado en lugar de «' + x.titulo + '»' + (q.alBanco ? ' · el sustituido, al banco' : ''); });
      };
    };
    cargarP();
  }

  // ---------- cambiar el estímulo de un bloque (todos, por nombre; los más relacionados primero) ----------
  function abrirCambioEstimulo(id) {
    var tit = '<div class="row"><h2>⇄ Cambiar estímulo</h2><button class="btn-ghost" data-close type="button">Cerrar</button></div>';
    abrirHoja(tit + '<div class="hint">Cargando los estímulos…</div>');
    api({ action: 'estimulos_cambio', id: id, lunes: S.data.semana }).then(ok).then(function (r) {
      var L = r.lista || [], q = '';
      var item = function (x) { return '<button type="button" class="ce-i' + (x.rel ? ' fam' : '') + '" data-ce="' + esc(x.c) + '"><b>' + esc(x.nombre) + '</b><span>' +
        esc([x.grupo, x.min ? x.min + '′' : '', x.falta > 0 ? 'faltan ' + x.falta : ''].filter(Boolean).join(' · ')) + '</span></button>'; };
      var pinta = function () {
        var nq = norm(q), V = L.filter(function (x) { return !nq || norm(x.nombre + ' ' + x.grupo).indexOf(nq) >= 0; }), rel = V.filter(function (x) { return x.rel; }), otros = V.filter(function (x) { return !x.rel; }), h = '', g = '';
        if (rel.length) h += '<div class="ce-g">Más relacionados</div>' + rel.map(item).join('');
        if (otros.length) { h += '<div class="ce-g">Todos los estímulos</div>'; otros.forEach(function (x) { if (x.grupo !== g) { g = x.grupo; h += '<div class="ce-sg">' + esc(g) + '</div>'; } h += item(x); }); }
        document.getElementById('ce-l').innerHTML = h || '<div class="empty">Nada con ese texto.</div>';
        $scrim.querySelectorAll('[data-ce]').forEach(function (b) { b.onclick = function () {
          b.disabled = true;
          var nom = (L.filter(function (z) { return z.c === b.dataset.ce; })[0] || {}).nombre || 'el nuevo estímulo';
          api({ action: 'cambiar_estimulo', id: id, codigo: b.dataset.ce, ver: S.data.semana }).then(ok).then(function (r2) { aplicarSemana(r2.semana); cerrarHoja(); render(); toast('Cambiado a ' + nom + ' (mismo día y turno) · cuenta en semana y mes'); }).catch(falloApi(b));
        }; });
      };
      abrirHoja(tit + '<input id="ce-q" placeholder="Buscar estímulo…" autocomplete="off"><div class="hint">Arriba, los más relacionados con el bloque. Se conserva el día, el turno y el orden; entre estímulos de minutos (ergo, carrera Z2) también los minutos.</div><div id="ce-l" class="ce-l"></div>');
      document.getElementById('ce-q').oninput = function () { q = this.value; pinta(); };
      pinta();
    }).catch(function (e) { abrirHoja(tit + '<div class="pos-act warn"><b>No se pudo cargar</b><span>' + esc(mensajeError(e.message)) + '</span></div>'); });
  }

  // =====================================================================
  //  v0.49 · NOTAS POR BLOQUE e «INTENCIÓN vs REALIDAD»
  //   · nota (action nota_bloque → columna NOTA de APP · PLAN): se ve en azul dentro del bloque; guardado optimista (guardarFondo: reintenta y, sin red, a la cola).
  //   · valoración (action nota_valorar → INTENCIÓN_VS_REAL y COMENTARIO_REAL de APP · REGISTRO): se pide cuando el bloque ya pasó o está registrado.
  //   · Telemetría: solo cuenta que se usó la acción (UL_ACC); el texto de la nota nunca va a rte.uso.
  // =====================================================================
  // =====================================================================
  //  v0.50 · «RENDIMIENTO DE LA SESIÓN»: una sola ventana con, por bloque (con su etiqueta «Bloque 3 · Split jerk»):
  //   rendimiento y mejora (recomendación editable), por qué va ahí, ciencia (+ fuentes si el servidor manda b.cienciaFuentes = [{cita, url}]), interferencias.
  // =====================================================================
  function rsEtiqueta(b) { return b.extra ? 'Extra · ' + b.titulo : 'Bloque ' + b.n + ' · ' + b.titulo; }
  function rsFuentes(b) {
    var l = (Array.isArray(b.cienciaFuentes) ? b.cienciaFuentes : []).filter(function (f) { return f && f.cita; });
    if (!l.length) return '';
    return '<div class="part-lbl">Fuentes</div><ul class="rs-fuentes">' + l.map(function (f) {
      return '<li>' + (/^https?:\/\//i.test(String(f.url || '')) ? '<a href="' + esc(f.url) + '" target="_blank" rel="noopener noreferrer">' + esc(f.cita) + '</a>' : esc(f.cita)) + '</li>';
    }).join('') + '</ul>';
  }
  // v0.51.3 · Pablo 14/12: sin cortar nada, pero esquemático: cada apartado en viñetas de una idea (frase a frase),
  //   sin coletillas «Pablo dd/mm:», sin repetir; solo las fuentes y la edición del foco quedan plegadas.
  function rsPuntos(t) {
    var vistos = {};
    return String(t || '').replace(/\r/g, '').split(/\n+|(?<=[.;])\s+(?=[A-ZÁÉÍÓÚÑ¿¡0-9«(])/)
      .map(function (f) { return f.replace(/^\s*[-·•*]\s*/, '').replace(/^(Pablo|Regla[^:]{0,40}|DN-[\d-]+)\s*[\d/]*\s*:\s*/i, '').replace(/[;.]\s*$/, '').trim(); })
      .filter(function (f) { var k = f.toLowerCase(); if (f.length < 3 || vistos[k]) return false; vistos[k] = 1; return true; });
  }
  function rsLista(etq, t) {
    var l = Array.isArray(t) ? t : rsPuntos(t); if (!l.length) return '';
    return '<div class="rs-sec"><div class="rs-etq">' + etq + '</div><ul class="rs-pt">' + l.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul></div>';
  }
  function rsBloque(d, x, b) {
    var pP = protocoloP(b), cie = String(b.ciencia || '');
    var id = idPlanDe(x, b), n = notaBloqueDe(d, x.iso, id), rec = n && n['RECOMENDACIÓN'] ? n['RECOMENDACIÓN'] : recomendar(b, x);
    var mq = cie.match(/Qu[ée] mejora:\s*([^\n]+)/), ms = cie.match(/C[óo]mo saber si funciona:\s*([^\n]+)/), ev = cie.match(/Nivel de evidencia:\s*([^\n]+)/);
    var cieBase = cie.replace(/\n?(Qu[ée] mejora|C[óo]mo saber si funciona|Nivel de evidencia):[^\n]*/g, '').trim();
    return '<section class="rend rs-bloque"><h3 class="rs-t">' + esc(rsEtiqueta(b)) + '</h3>' +
      (b.notaP ? '<div class="b-nota"><div class="b-nota-t"><span class="b-nota-l">Mi nota</span> ' + esc(b.notaP) + '</div></div>' : '') +
      rsLista('🎯 En qué centrarte', rec) +
      rsLista('📈 Qué mejora', (mq ? mq[1] : '') + (pP ? '\n' + CIENCIA_P[pP] : '')) +
      rsLista('📍 Por qué va aquí', b.porque) +
      rsLista('⚠️ Ojo · interferencias', b.interf) +
      rsLista('🔬 Ciencia', cieBase) +
      rsLista('✅ Señal de que funciona', ms ? ms[1] : '') +
      (ev ? rsLista('📚 Evidencia', ev[1]) : '') +
      (b.explic ? rsLista('ℹ️ Del coach', b.explic) : '') +
      '<details class="rs-mas"><summary>Fuentes y editar el foco</summary>' + rsFuentes(b) + htmlRendBloque(d, x, b) + '</details></section>';
  }
  function abrirRendSesion(ref) {
    var p = String(ref).split('|'), iso = p[0], tk = p[1] === 'AM' ? 'AM' : 'PM', d = S.data, x = d && d.dias.filter(function (y) { return y.iso === iso; })[0]; if (!x) return;
    var bl = x.bloques.filter(function (b) { return turnoDe(b) === tk && nsActivo(b); }), nota = notaSesionDe(d, iso, tk);
    abrirHoja('<div class="row"><h2>Rendimiento de la sesión</h2><button class="btn-ghost" data-close type="button">Cerrar</button></div>' +
      '<div class="hint">' + fechaCorta(iso) + (x.doble ? ' · ' + (tk === 'AM' ? 'Mañana' : 'Tarde') : '') + ' · ' + bl.length + ' bloque' + (bl.length === 1 ? '' : 's') + '</div>' +
      (nota ? '<div class="b-nota nota-ses"><div class="nota-ses-t"><span class="b-nota-l">Nota de la sesión</span> ' + esc(nota).replace(/\n/g, '<br>') + '</div></div>' : '') +
      (bl.length ? bl.map(function (b) { return rsBloque(d, x, b); }).join('') : '<div class="empty">Esta sesión no tiene bloques activos.</div>'));
  }
  function ntBloque(iso, id) {
    var x = S.data && S.data.dias.filter(function (d) { return d.iso === iso; })[0];
    var b = x && x.bloques.filter(function (y) { return (y.extra ? y.id : y.idPlan) === id; })[0];
    return b ? { x: x, b: b } : null;
  }
  /** Pone la nota en la fila del plan y en el bloque ya montado (lo pintado manda hasta que el servidor confirme). */
  function ntAplicar(id, texto) {
    (S.data.plan || []).forEach(function (r) { if (r.ID === id) r.NOTA = texto; });
    (S.data.dias || []).forEach(function (x) { (x.bloques || []).forEach(function (b) { if ((b.extra ? b.id : b.idPlan) === id) b.notaP = texto; }); });
  }
  function ntLimpia(t) { return String(t || '').replace(/\s+/g, ' ').trim().slice(0, 600); }
  function abrirNota(ref) {
    var o = ntBloque(ref.iso, ref.id), antes = o ? o.b.notaP || '' : '';
    abrirHoja('<div class="row"><h2>Nota del bloque</h2><button class="btn-ghost" data-close type="button">Cerrar</button></div>' +
      '<div class="hint">' + esc(ref.t || '') + ' · ' + fechaCorta(ref.iso) + '</div>' +
      '<form id="ntf" class="avf"><label for="nt-t">Tu intención: cómo afrontarlo, cómo partir las series…</label>' +
      '<textarea id="nt-t" rows="4" maxlength="600" placeholder="Ej. 5 × 3 sin soltar la barra; tirar el 1.º set al 70 %">' + esc(antes) + '</textarea>' +
      '<div class="hint">La verás en azul dentro del bloque. Cuando pase, te preguntaré cómo fue.</div>' +
      '<div class="two-btn">' + (antes ? '<button class="btn" type="button" id="nt-q">Quitar nota</button>' : '') + '<button class="btn btn-primary" type="submit">Guardar</button></div></form>');
    var t = document.getElementById('nt-t'); t.focus();
    var guardarNota = function (texto) {
      texto = ntLimpia(texto);
      if (texto === antes) { cerrarHoja(); return; }
      ntAplicar(ref.id, texto); cerrarHoja(); repintarDia(true);
      toast(!texto ? 'Nota quitada' : navigator.onLine ? 'Nota guardada' : 'Nota guardada · se enviará al volver la conexión');
      guardarFondo({ action: 'nota_plan', id: ref.id, nota: texto }, null, function () { ntAplicar(ref.id, antes); repintarDia(true); });
    };
    document.getElementById('ntf').onsubmit = function (ev) { ev.preventDefault(); guardarNota(t.value); };
    var q = document.getElementById('nt-q'); if (q) q.onclick = function () { guardarNota(''); };
  }
  /** «¿Cómo fue respecto a tu intención?» 1–10 + comentario opcional. */
  function abrirNotaValor(ref) {
    var o = ntBloque(ref.iso, ref.id); if (!o) return;
    var prev = valNota(ref.iso, ref.id) || {}, v = prev.v || 0, chips = '<div class="chips nt-chips" role="group" aria-label="De 1 a 10" id="nv-ch">';
    for (var k = 1; k <= 10; k++) chips += '<button type="button" class="rpe-chip nt-chip' + (k === v ? ' on' : '') + '" data-nv="' + k + '" aria-pressed="' + (k === v) + '">' + k + '</button>';
    chips += '</div>';
    abrirHoja('<div class="row"><h2>Intención vs real</h2><button class="btn-ghost" data-close type="button">Más tarde</button></div>' +
      '<div class="hint">' + esc(ref.t || o.b.titulo || '') + ' · ' + fechaCorta(ref.iso) + '</div>' +
      '<div class="b-nota-t nt-eco"><span class="b-nota-l">Tu nota</span> ' + esc(o.b.notaP || '') + '</div>' +
      '<form id="nvf" class="avf"><label>¿Cómo fue respecto a tu intención?</label><div class="hint">1 = nada que ver · 10 = exactamente lo planeado</div>' + chips +
      '<label for="nv-c">Comentario (opcional)</label><textarea id="nv-c" rows="3" maxlength="600" placeholder="Qué cambió y por qué">' + esc(prev.c || '') + '</textarea>' +
      '<button class="btn btn-primary" type="submit" id="nv-ok"' + (v ? '' : ' disabled') + '>Guardar</button></form>');
    $scrim.querySelectorAll('[data-nv]').forEach(function (bt) { bt.onclick = function () {
      v = +bt.dataset.nv;
      $scrim.querySelectorAll('[data-nv]').forEach(function (y) { var on = y === bt; y.classList.toggle('on', on); y.setAttribute('aria-pressed', String(on)); });
      document.getElementById('nv-ok').disabled = false;
    }; });
    document.getElementById('nvf').onsubmit = function (ev) {
      ev.preventDefault(); if (!(v >= 1)) return;
      var com = ntLimpia(val('nv-c')), clave = ref.iso + '|' + ref.id, nvAntes = (S._nv || {})[clave], r = registroDe(ref.iso, ref.id), rAntes = r ? { v: r['INTENCIÓN_VS_REAL'], c: r['COMENTARIO_REAL'] } : null;
      S._nv = S._nv || {}; S._nv[clave] = { v: v, c: com };
      if (r) { r['INTENCIÓN_VS_REAL'] = String(v); r['COMENTARIO_REAL'] = com; }
      cerrarHoja(); repintarFila(ref.iso, ref.id);
      toast(navigator.onLine ? 'Guardado: ' + v + '/10' : 'Guardado · se enviará al volver la conexión');
      guardarFondo({ action: 'nota_valorar', id: ref.id, fecha: ref.iso, bloque: (o.b.extra ? 'EXTRA · ' : o.b.n + ': ') + o.b.titulo, valor: v, comentario: com }, null, function () {
        if (nvAntes) S._nv[clave] = nvAntes; else delete S._nv[clave];
        if (r && rAntes) { r['INTENCIÓN_VS_REAL'] = rAntes.v; r['COMENTARIO_REAL'] = rAntes.c; }
        repintarFila(ref.iso, ref.id);
      });
    };
  }
