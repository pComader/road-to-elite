'use strict';
// MÓDULO · Rendimiento, modo sesión, resumen del lunes, feedback de ayer y salud de la app. Carga diferida (antes vivía en m-menu.js).


  // =====================================================================
  //  v0.29 · MODO SESIÓN, RENDIMIENTO, RESUMEN DEL LUNES, FICHAS, SALUD, FEEDBACK DE AYER
  // =====================================================================
  /** Modo sesión: pantalla completa, un bloque cada vez, crono, lb↔kg discreto y valoración al final. */
  function abrirSesion(i) {
    var x = S.data.dias[i]; if (!x) return;
    var lista = bloquesCompartibles(x); if (!lista.length) { toast('Este día no tiene bloques'); return; }
    var st = { k: 0, t0: 0, acum: 0, corre: false, uni: leer('rte-uni') || 'kg', iv: null };
    var conv = function (txt) {
      return esc(txt).replace(/(\d+(?:[.,]\d+)?)(\s?)(kg|lb|lbs)\b/gi, function (m, n, sp, u) {
        var v = parseFloat(n.replace(',', '.')), es = /kg/i.test(u) ? 'kg' : 'lb';
        if (es === st.uni) return m;
        var r = es === 'kg' ? v * 2.20462 : v / 2.20462; return '<b class="conv" title="' + m + '">' + (Math.round(r * 2) / 2) + sp + st.uni + '</b>';
      });
    };
    var mmss = function (s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); };
    var t = function () { return st.acum + (st.corre ? (Date.now() - st.t0) / 1000 : 0); };
    var el = document.createElement('div'); el.className = 'ses-full'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Modo sesión');
    document.body.appendChild(el); document.body.classList.add('ses-on');
    try { if (el.requestFullscreen) el.requestFullscreen().catch(function () {}); } catch (e) {}
    var wake = null; try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (w) { wake = w; }).catch(function () {}); } catch (e) {}
    var cerrar = function () { clearInterval(st.iv); try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) {} try { if (wake) wake.release(); } catch (e) {} el.remove(); document.body.classList.remove('ses-on'); };
    var pintar = function () {
      var fin = st.k >= lista.length, b = lista[st.k] || {};
      var cuerpo = fin ? '<h2>¿Cómo ha ido la sesión?</h2><div class="hint">Se guarda en cada bloque del día que no tenga registro.</div>' +
          '<div class="seg" role="group" id="ses-res">' + ['Completado', 'A medias', 'No salió'].map(function (r, j) { return '<button type="button" data-sr="' + r + '" aria-pressed="' + (j === 0) + '">' + r + '</button>'; }).join('') + '</div>' +
          '<label>' + escalaTxt('rpe') + '</label><div class="chips" id="ses-rpe">' + [5, 6, 7, 8, 9, 10].map(function (k) { return '<button type="button" class="rpe-chip" style="--c:' + rpeColor(String(k)) + '" data-srp="' + k + '">' + k + '</button>'; }).join('') + '</div>' +
          '<textarea class="inp" id="ses-not" rows="3" placeholder="Cargas, parciales, sensaciones (opcional)"></textarea>' +
          '<button class="btn btn-primary" type="button" id="ses-ok">Guardar y salir</button>'
        : '<div class="ses-n">' + (st.k + 1) + ' / ' + lista.length + (b.turno === 'AM' ? ' · ☀️ mañana' : '') + '</div><h2>' + esc((b.n ? b.n + ' · ' : '') + b.titulo) + '</h2>' +
          ejerciciosDe(b, true).map(function (p) { return (p.etiqueta ? '<h3>' + esc(p.etiqueta) + '</h3>' : '') + '<div class="ses-txt">' + p.lineas.map(conv).join('<br>') + '</div>'; }).join('');
      el.innerHTML = '<div class="ses-top"><button class="btn-ghost" type="button" id="ses-x">✕ Salir</button><button class="ses-uni" type="button" id="ses-uni" aria-label="Cambiar unidades">' + (st.uni === 'kg' ? 'kg' : 'lb') + '</button></div>' +
        '<div class="ses-body">' + cuerpo + '</div>' +
        '<div class="ses-crono"><span id="ses-t">' + mmss(t()) + '</span><button class="btn sm" type="button" id="ses-go">' + (st.corre ? '⏸' : '▶') + '</button><button class="btn sm" type="button" id="ses-0">↺</button></div>' +
        '<div class="ses-nav"><button class="btn" type="button" id="ses-a"' + (st.k ? '' : ' disabled') + '>‹ Anterior</button><button class="btn btn-primary" type="button" id="ses-s"' + (fin ? ' disabled' : '') + '>' + (st.k === lista.length - 1 ? 'Terminar ›' : 'Siguiente ›') + '</button></div>';
      document.getElementById('ses-x').onclick = cerrar;
      document.getElementById('ses-uni').onclick = function () { st.uni = st.uni === 'kg' ? 'lb' : 'kg'; guardar('rte-uni', st.uni); pintar(); };
      document.getElementById('ses-go').onclick = function () { if (st.corre) { st.acum = t(); st.corre = false; } else { st.t0 = Date.now(); st.corre = true; } pintar(); };
      document.getElementById('ses-0').onclick = function () { st.acum = 0; st.t0 = Date.now(); pintar(); };
      document.getElementById('ses-a').onclick = function () { st.k = Math.max(0, st.k - 1); pintar(); };
      document.getElementById('ses-s').onclick = function () { st.k++; pintar(); };
      if (fin) {
        el.querySelectorAll('[data-sr]').forEach(function (bb) { bb.onclick = function () { el.querySelectorAll('[data-sr]').forEach(function (y) { y.setAttribute('aria-pressed', String(y === bb)); }); }; });
        el.querySelectorAll('[data-srp]').forEach(function (bb) { bb.onclick = function () { el.querySelectorAll('[data-srp]').forEach(function (y) { y.classList.toggle('on', y === bb); }); }; });
        document.getElementById('ses-ok').onclick = function () {
          var bt = this; bt.disabled = true; bt.textContent = 'Guardando…';
          var res = (el.querySelector('[data-sr][aria-pressed="true"]') || {}).dataset || {}, rp = (el.querySelector('[data-srp].on') || {}).dataset || {}, nota = document.getElementById('ses-not').value.trim();
          var hechos = {}; (S.data.registro || []).forEach(function (y) { if (y.FECHA === aTxt(x.iso)) hechos[y.ID_PLAN] = 1; });
          var pend = lista.filter(function (b) { var id = b.idPlan || b.id; return id && !hechos[id]; });
          var minutos = Math.round(t() / 60);
          // v0.40 · optimista: se cierra el modo sesión y los bloques se guardan en segundo plano
          var regs = pend.map(function (b) { return { FECHA: aTxt(x.iso), ID_PLAN: b.idPlan || b.id, BLOQUE: b.titulo, HECHO: res.sr === 'A medias' ? 'Parcial' : res.sr === 'No salió' ? 'Parcial' : 'Sí', RESULTADO: res.sr || 'Completado', RPE: rp.srp || '', FEEDBACK: nota, NOTAS: minutos ? 'Modo sesión · ' + minutos + '′' : 'Modo sesión' }; });
          var antesS = (S.data.registro || []).slice();
          S.data.registro = (S.data.registro || []).concat(regs);
          cerrar(); render(); toast(pend.length ? 'Sesión guardada en ' + pend.length + ' bloques' : 'Todo estaba ya registrado');
          guardarFondo(regs.map(function (reg) { return { action: 'registrar', registro: reg }; }), null, function () { S.data.registro = antesS; render(); });
        };
      }
    };
    st.iv = setInterval(function () { var s = document.getElementById('ses-t'); if (s && st.corre) s.textContent = mmss(t()); }, 500);
    pintar();
  }


  function guardarFeedbackAyer(btn) {
    var F = S.fbAy || {}, L = (S.data.feedbackAyer || []).filter(function (e) { return F[e.id] && (F[e.id].res || F[e.id].txt); });
    if (!L.length) { toast('Marca al menos un resultado'); return; }
    // v0.40 · optimista: el feedback desaparece del aviso al instante y se envía en segundo plano (reintento + cola)
    var ids = L.map(function (e) { return e.id; }), antes = S.data.feedbackAyer.slice(), F0 = S.fbAy;
    S.data.feedbackAyer = S.data.feedbackAyer.filter(function (e) { return ids.indexOf(e.id) < 0; }); S.fbAy = {}; render();
    toast(navigator.onLine ? 'Gracias · la próxima dosis se ajusta con esto' : 'Gracias · se enviará al volver la conexión');
    guardarFondo(L.map(function (e) { var v = F0[e.id]; return { action: 'feedback_extra', id: e.id, fecha: e.fecha, resultado: v.res || '', rpe: v.rpe || '', feedback: v.txt || '' }; }), function (rs) {
      var sug = null; rs.forEach(function (r) { if (r && r.pool) sug = r.pool; });
      if (sug) toast('Del pool para «' + sug.carencia + '»: prueba ' + sug.movimiento);
    }, function () { S.data.feedbackAyer = antes; S.fbAy = F0; render(); });
  }


  /** v0.36 · DN-27-30 · panel de 10 indicadores de resultado: valor, tendencia y, si faltan datos, cómo medirlo. */
  function htmlPanel10(P, editable) {
    var fl = { mejora: '↑ mejora', empeora: '↓ empeora', igual: '= igual' };
    return '<section class="card"><h2>Panel de resultados · 10 indicadores</h2><div class="panel10">' + (P || []).map(function (i) {
      var u = i.ultimo;
      return '<div class="p10-i' + (u ? '' : ' vacio') + '"><b>' + esc(i.nombre) + '</b>' +
        (u ? '<span class="p10-v">' + esc(u.txt || u.v) + (i.unidad ? ' <small>' + esc(i.unidad) + '</small>' : '') + '</span><span class="hint">' + esc(u.fecha ? fechaCorta(u.fecha) : '') + (i.mejor ? ' · mejor ' + esc(i.mejor.txt || i.mejor.v) : '') + '</span>' +
          (i.tendencia ? '<span class="tend ' + esc(i.tendencia) + '">' + (fl[i.tendencia] || '') + '</span>' : '<span class="hint">sin tendencia aún (hace falta otro dato)</span>')
          : '<span class="p10-v">sin dato</span><span class="how">Cómo medirlo: ' + esc(i.medir || '') + '</span>') +
        (i.nota ? '<span class="hint">' + esc(i.nota) + '</span>' : '') +
        (editable && i.manual ? '<div class="rend-f"><input class="inp" data-rv="' + esc(i.clave) + '" placeholder="Nuevo (' + esc(i.unidad || '') + ')"><button class="btn sm" type="button" data-rg="' + esc(i.clave) + '">Guardar</button></div>' : '') + '</div>';
    }).join('') + '</div></section>';
  }
  // =====================================================================
  //  v0.49 · EVOLUCIÓN DE CICLOS (acción «evolucion»): por estímulo, línea de tiempo con ciclos pasados, ciclo actual y próximos previstos
  // =====================================================================
  function evF(i) { return i ? fechaCorta(i) : '?'; }
  function cargarEvolucion() {
    var l = S.data.semana;
    return api({ action: 'evolucion', lunes: l }).then(ok).then(function (r) { S.evol = { lunes: l, d: r.evolucion }; if (S.vista === 'evolucion') render(); })
      .catch(function (e) { S._evolErr = e && e.message; if (S.vista === 'evolucion') render(); });
  }
  function evNodoPasado(c) {
    var pasos = (c.pasos || []).map(function (p) { return '<span class="ev-p' + (p.hecho ? ' ok' : '') + '" title="' + esc(p.que || '') + '">' + esc(p.k) + (p.semana ? ' ' + esc(p.semana) : '') + (p.hecho ? ' ✓' : p.espera ? ' ⏸' : '') + '</span>'; }).join('');
    return '<div class="ev-n"><span class="ev-t">' + esc(evF(c.inicio)) + ' – ' + esc(evF(c.fin)) + ' · ' + esc(c.estado || '') + '</span><div class="ev-pasos">' + pasos + '</div>' +
      (c.variable ? '<div>Subía: ' + esc(c.variable) + '</div>' : '') + (c.kpi ? '<div>KPI de cierre: ' + esc(c.kpi) + '</div>' : '') +
      '<div>' + (c.resultado ? '<b>Resultado:</b> ' + esc(c.resultado) : '<span class="hint">Sin resultado registrado</span>') + '</div></div>';
  }
  function evNodoActual(a) {
    var barra = '';
    if (a.total) { barra = '<div class="ev-bar" aria-hidden="true">'; for (var k = 1; k <= a.total; k++) barra += '<i class="' + (k < a.semana ? 'ok' : k === a.semana ? 'on' : '') + '"></i>'; barra += '</div>'; }
    return '<div class="ev-n act"><span class="ev-t">Ahora · ' + (a.total ? (a.semana ? 'semana ' + a.semana + ' de ' + a.total : 'sin sesión esta semana') + (a.fin ? ' · hasta el ' + esc(evF(a.fin)) : '') : esc(a.paso)) + '</span>' + barra +
      '<div>Toca: ' + esc(a.que || '—') + '</div>' + (a.variable ? '<div>Sube: ' + esc(a.variable) + '</div>' : '') + (a.kpi ? '<div>KPI de cierre: ' + esc(a.kpi) + '</div>' : '') +
      (a.total && a.quedanTxt ? '<div class="hint">' + esc(a.quedanTxt) + '</div>' : '') + (a.despues ? '<div class="hint">Después: ' + esc(a.despues) + '</div>' : '') + '</div>';
  }
  function evNodoProximo(x) {
    return '<div class="ev-n prox"><span class="ev-t">Previsto · puesto ' + x.puesto + ' · desde la semana del ' + esc(evF(x.desde)) + '</span><div>' + esc(x.txt) + (x.fabCubre ? ' (Fabrik lo cubre esta semana)' : '') + '</div>' +
      (x.variable ? '<div>Subirá: ' + esc(x.variable) + '</div>' : '') + (x.kpi ? '<div>KPI de cierre: ' + esc(x.kpi) + '</div>' : '') + '</div>';
  }
  function evItem(e) {
    var tag = e.tier === 'FB' ? 'Fuerza base' : e.tier || e.tipo, estado = e.actual ? (e.actual.total ? 'S' + (e.actual.semana || '–') + ' / ' + e.actual.total : 'bloque fijo') : e.proximo ? 'previsto #' + e.proximo.puesto : 'sin abrir';
    var nodos = (e.pasados || []).slice().reverse().map(evNodoPasado).join('') + (e.actual ? evNodoActual(e.actual) : '') + (e.proximo ? evNodoProximo(e.proximo) : '');
    if (!(e.pasados || []).length && !e.actual) nodos = '<div class="ev-n"><span class="hint">Aún sin ciclos anteriores</span></div>' + nodos;
    return '<article class="ev-i"><div class="ev-h"><span class="tag">' + esc(tag) + '</span><b>' + esc(e.nombre) + '</b><span class="cc-paso' + (e.actual ? '' : ' fab') + '">' + esc(estado) + '</span></div><div class="ev-tl">' + nodos + '</div></article>';
  }
  function renderEvolucion() {
    var d = S.data, html = cabeceraVista('Evolución de ciclos', 'Menú'), X = S.evol && S.evol.lunes === d.semana ? S.evol.d : null;
    var atras = function () { document.getElementById('atras').onclick = function () { abrirAjustes(); }; };
    if (!X) {
      $app.innerHTML = html + '<div class="hint">' + (S._evolErr ? esc(mensajeError(S._evolErr)) : 'Leyendo los ciclos del libro Motor…') + '</div>'; atras();
      if (!S._evolP) { S._evolErr = null; S._evolP = cargarEvolucion().then(function () { S._evolP = null; }); }
      return;
    }
    var L = X.estimulos || [], grupos = [['SS', 'SS · lo que te separa del RX'], ['S', 'S · top 5'], ['FB', 'Fuerza base']];
    html += '<div class="hint cc-cab">Semana ' + evF(X.lunes) + (X.fase && X.fase !== '—' ? ' · Fabrik: ' + esc(X.fase) : '') + (X.op && X.op !== '—' ? '<br>' + esc(X.op) : '') + '<br>Pasado → ahora → previsto por la fórmula de prioridad (distancia al objetivo × tier × días sin estímulo × feedback).</div>';
    grupos.forEach(function (g) { var l = L.filter(function (e) { return e.tier === g[0]; }); if (l.length) html += '<div class="part-lbl">' + g[1] + '</div>' + l.map(evItem).join(''); });
    var otros = L.filter(function (e) { return !/^(SS|S|FB)$/.test(e.tier); }); if (otros.length) html += '<div class="part-lbl">Otros</div>' + otros.map(evItem).join('');
    if (!L.length) html += '<div class="hint">No hay ciclos en MOTOR · CICLOS S ni en MOTOR · FUERZA BASE todavía.</div>';
    html += '<button class="btn" type="button" id="ev-re">Actualizar</button>';
    $app.innerHTML = html; atras();
    document.getElementById('ev-re').onclick = function () { S.evol = null; render(); };
  }

  function renderRendimiento() {
    var R = S.rend, html = cabeceraVista('Rendimiento', 'Menú');
    var vuelta = function () { document.getElementById('atras').onclick = function () { abrirAjustes(); }; };
    if (!R) { $app.innerHTML = html + '<div class="hint">Cargando…</div>'; vuelta(); api({ action: 'rendimiento' }).then(ok).then(function (r) { S.rend = r; if (S.vista === 'rendimiento') render(); }).catch(function (e) { toast(mensajeError(e.message)); }); return; }
    var fl = { mejora: '↑', empeora: '↓', igual: '=' };
    html += htmlPanel10(R.panel, true);
    var enPanel = {}; (R.panel || []).forEach(function (i) { enPanel[i.clave] = 1; });
    html += '<section class="card"><h2>Otros indicadores</h2>' + (R.indicadores || []).filter(function (i) { return !enPanel[i.clave]; }).map(function (i) {
      return '<div class="rend-i"><div><b>' + esc(i.nombre) + '</b>' + (i.ultimo ? ' · ' + esc(i.ultimo.txt || i.ultimo.v) + ' <span class="hint">' + esc(i.ultimo.fecha ? diaMes(i.ultimo.fecha) : '') + '</span>' : ' <span class="hint">sin datos</span>') +
        (i.tendencia ? ' <span class="tend ' + esc(i.tendencia) + '">' + (fl[i.tendencia] || '') + '</span>' : '') + (i.mejor ? ' <span class="hint">· mejor ' + esc(i.mejor.txt || i.mejor.v) + '</span>' : '') + '</div>' +
        (i.alerta ? '<div class="warn">⚠ ' + esc(i.alerta) + '</div>' : '') +
        '<div class="rend-f"><input class="inp" data-rv="' + esc(i.clave) + '" placeholder="Nuevo (' + esc(i.unidad || '') + ')"><button class="btn sm" type="button" data-rg="' + esc(i.clave) + '">Guardar</button></div></div>';
    }).join('') + '</section>';
    var rt = R.ritmos || {};
    html += '<section class="card"><h2>Ritmos de carrera</h2><div>' + esc(rt.texto || 'Aún sin ritmos: haz el test de 2 km.') + '</div>' +
      (rt.propuesta ? '<div class="warn">Propuesta nueva desde tu último test: Z2 ' + esc((rt.propuesta.z2 || []).join('–')) + ' · Z4 ' + esc(rt.propuesta.z4 || '') + ' · Z5 ' + esc(rt.propuesta.z5 || '') + ' /km</div><button class="btn btn-primary sm" type="button" id="rt-ok">Confirmar ritmos</button>' : '') + '</section>';
    var mu = R.murph || {};
    html += '<section class="card"><h2>Murph con chaleco</h2><label for="mu-f">Fecha del Murph</label><input type="date" id="mu-f" value="' + esc(mu.fecha || '') + '"><button class="btn sm" type="button" id="mu-ok">Guardar fecha</button>' +
      (mu.sesiones && mu.sesiones.length ? '<ul>' + mu.sesiones.map(function (s) { return '<li>' + esc(s.fecha ? diaMes(s.fecha) : '') + ' · ' + esc(s.titulo || s.texto || '') + '</li>'; }).join('') + '</ul>' : '<div class="hint">Con la fecha, la app reparte 3 ensayos con chaleco separados por semanas.</div>') + '</section>';
    html += '<section class="card"><h2>Metcons de referencia</h2>' + ((R.metconsRef || []).length ? (R.metconsRef || []).map(function (m, k) {
      return '<div class="rend-i"><b>' + esc(m.titulo) + '</b> <span class="hint">' + esc(m.motivo || m.fuente || '') + '</span><div class="rend-f"><input type="date" class="inp" data-rfd="' + k + '"><button class="btn sm" type="button" data-rf="' + k + '">Programar</button></div></div>'; }).join('') : '<div class="hint">Aún no hay referencias.</div>') + '</section>';
    if ((R.residuo || []).length) html += '<section class="card"><h2>Lo que más cansancio te deja al día siguiente</h2><ul>' + R.residuo.map(function (x) { return '<li>' + esc(x.nombre || x.codigo || '') + (x.delta != null ? ' · +' + esc(x.delta) : '') + '</li>'; }).join('') + '</ul></section>';
    var gm = R.garmin || {};
    html += '<section class="card"><h2>Garmin</h2>' + (gm.configurado ? '<div class="hint">Cada mañana trae solo los días con carrera o ergómetro: las carreras a tu registro de carrera y el ergómetro a los datos del bloque.</div>' +
        (gm.estado ? '<div>' + esc(gm.estado) + '</div>' : '<div class="hint">Aún sin sincronizar.</div>') +
        '<div class="rend-f"><input type="date" class="inp" id="gm-d" value="' + esc(S.data.hoy) + '"><button class="btn sm" type="button" id="gm-ok">Traer ese día</button></div>'
      : '<div class="hint">Falta la clave personal de Garmin (gratis): créala en Garmin Connect › Ajustes › Personal API y guárdala en Apps Script › Propiedades del script como GARMIN_KEY.</div>') + '</section>';
    var sv = R.strava || {};
    if (sv.configurado || sv.conectado) html += '<section class="card"><h2>Strava</h2>' + (sv.conectado ? '<div>Conectado' + (sv.ultima ? ' · última ' + esc(sv.ultima) : '') + '</div><button class="btn sm" type="button" id="sv-sync">Sincronizar ahora</button>' :
      sv.url ? '<a class="btn btn-primary sm" target="_blank" rel="noopener" href="' + esc(sv.url) + '">Conectar Strava</a><div class="hint">Requiere la suscripción de Strava. Se abre Strava, autorizas y vuelves.</div>' : '<div class="hint">' + esc(sv.motivo || 'Falta configurar la app de Strava (Client ID y secreto).') + '</div>') + '</section>';
    $app.innerHTML = html; vuelta();
    var re = function (p) { return p.then(ok).then(function (r) { if (r.indicadores) S.rend = r; else S.rend = null; render(); return r; }); };
    $app.querySelectorAll('[data-rg]').forEach(function (b) { b.onclick = function () { var v = $app.querySelector('[data-rv="' + b.dataset.rg + '"]').value.trim(); if (!v) return; b.disabled = true; re(api({ action: 'rendimiento_guardar', clave: b.dataset.rg, valor: v, fecha: aTxt(S.data.hoy) })).then(function () { toast('Guardado'); }).catch(falloApi(b)); }; });
    var q = function (id) { return document.getElementById(id); };
    if (q('rt-ok')) q('rt-ok').onclick = function () { var b = this; b.disabled = true; api({ action: 'ritmos_confirmar' }).then(ok).then(function () { S.rend = null; render(); toast('Ritmos confirmados: irán en tus carreras'); }).catch(falloApi(b)); };
    q('mu-ok').onclick = function () { var b = this; b.disabled = true; api({ action: 'murph_fecha', fecha: q('mu-f').value }).then(ok).then(function () { S.rend = null; render(); toast('Fecha del Murph guardada'); }).catch(falloApi(b)); };
    $app.querySelectorAll('[data-rf]').forEach(function (b) { b.onclick = function () { var m = R.metconsRef[+b.dataset.rf], iso = $app.querySelector('[data-rfd="' + b.dataset.rf + '"]').value; if (!iso) { toast('Elige el día'); return; } b.disabled = true;
      api({ action: 'referencia_programar', titulo: m.titulo, texto: m.texto || '', iso: iso, turno: 'PM' }).then(ok).then(function (r) { if (r.semana) aplicarSemana(r.semana); toast('En borrador para el ' + diaMes(iso) + ': apruébalo en Reorganizar/Extras'); }).catch(falloApi(b)); }; });
    if (q('gm-ok')) q('gm-ok').onclick = function () { var b = this; b.disabled = true; b.textContent = 'Trayendo…'; api({ action: 'garmin_sync', iso: q('gm-d').value }).then(ok).then(function (r) { if (r.ok === false) { toast('Garmin: ' + (r.motivo || 'error')); b.disabled = false; b.textContent = 'Traer ese día'; return; } var d0 = (r.dias || [])[0] || {}; toast(d0.saltado ? 'Ese día no había carrera ni ergómetro en el plan' : (r.carrera || 0) + ' carreras · ' + (r.erg || 0) + ' ergómetro'); S.rend = null; render(); }).catch(falloApi(b)); };
    if (q('sv-sync')) q('sv-sync').onclick = function () { var b = this; b.disabled = true; api({ action: 'strava_sync' }).then(ok).then(function (r) { toast((r.nuevas || 0) + ' nuevas · ' + (r.actualizadas || 0) + ' actualizadas'); S.rend = null; render(); }).catch(falloApi(b)); };
  }


  function renderResumenLunes() {
    var R = S.res, html = cabeceraVista('Resumen del lunes', 'Menú');
    if (!R) { $app.innerHTML = html + '<div class="hint">Cargando…</div>'; document.getElementById('atras').onclick = function () { abrirAjustes(); }; api({ action: 'resumen_lunes', lunes: S.data.semana }).then(ok).then(function (r) { S.res = r.resumen || {}; if (S.vista === 'resumen') render(); }).catch(function (e) { toast(mensajeError(e.message)); }); return; }
    var lis = function (l) { return (l || []).length ? '<ul>' + l.map(function (t) { return '<li>' + esc(typeof t === 'string' ? t : (t.nombre ? t.nombre + ' · ' + (t.txt || '') + (t.tendencia ? ' (' + t.tendencia + ')' : '') : JSON.stringify(t))) + '</li>'; }).join('') + '</ul>' : '<div class="hint">—</div>'; };
    var c = R.cumplimiento || {};
    var su = R.sueno;
    html += (su ? '<section class="card"><h2>Sueño ≥8 h</h2><div class="big">' + esc(su.n) + ' / 7</div><div class="hint">' + esc(su.texto || 'noches de la semana pasada con ≥8 h (' + (su.registradas || 0) + ' registradas)') + '</div></section>' : '') + htmlPanel10(R.panel, false) +
      '<section class="card"><h2>Semana pasada</h2>' + (c.pct != null ? '<div class="big">' + esc(c.pct) + ' %</div><div class="hint">' + esc((c.hechos || 0) + ' de ' + (c.total || 0) + ' bloques') + '</div>' : '') + '</section>' +
      '<section class="card"><h2>Decisiones de esta semana</h2>' + lis(R.decisiones) + '</section>' +
      '<section class="card"><h2>Rendimiento</h2>' + lis(R.rendimiento) + '</section>' +
      ((R.reglas || []).length ? '<section class="card"><h2>Reglas a revisar este mes</h2>' + lis(R.reglas.map(function (r) { return r.texto || r; })) + '<div class="hint">Actívalas o desactívalas en Aprendizaje.</div></section>' : '') +
      (R.informe ? '<section class="card"><h2>Informe mensual</h2><div class="pre">' + esc(R.informe.texto || R.informe) + '</div></section>' : '') +
      ((R.listaPreguntas || []).length ? '<section class="card"><h2>Preguntas de la semana</h2>' + lis(R.listaPreguntas) + '</section>' : '');
    $app.innerHTML = html; document.getElementById('atras').onclick = function () { abrirAjustes(); };
  }


  function cargarSalud() {
    var el = document.getElementById('salud-body'); if (!el) return;
    api({ action: 'salud' }).then(ok).then(function (r) {
      var s = r.salud || {}, L = s.tareas || s.lista || [];
      el.innerHTML = (L.length ? L.map(function (t) { return '<div class="salud-i">' + (t.ok === false || t.atrasada ? '🔴' : t.ok === true ? '🟢' : '⚪') + ' <b>' + esc(t.nombre || t.tarea) + '</b> <span class="hint">' + esc([t.ultima, t.atrasada ? 'atrasada' : '', t.msg].filter(Boolean).join(' · ')) + '</span></div>'; }).join('') : '<div class="hint">Sin datos de tareas aún.</div>') +
        (s.backup && (s.backup.fecha || s.backup.msg) ? '<div class="salud-i">' + (s.backup.ok ? '🟢' : '🔴') + ' <b>Copia de seguridad</b> <span class="hint">' + esc([s.backup.fecha, s.backup.kb != null ? s.backup.kb + ' KB' : '', s.backup.msg].filter(Boolean).join(' · ')) + '</span></div>' : '');
    }).catch(function () { el.innerHTML = '<div class="err">No se pudo cargar.</div>'; });
  }


  // =====================================================================
  //  v0.48 · «SS / S DE LA SEMANA»: tabla compacta (✅/⚠️/❌ + la línea del porqué). Acción «informe_semana».
  // =====================================================================
  function infCargar(el) {
    var d = S.data, l = el && el.dataset.lunes, body = el && el.querySelector('.inf-body'); if (!body || !l) return;
    S.inf = S.inf || {};
    var c = S.inf[l], v = S.verDatos || 0, rev = d && d.rev;
    if (c && c.rev === rev && c.v === v) { body.innerHTML = infTabla(c.i); return; }
    api({ action: 'informe_semana', lunes: l }).then(ok).then(function (r) {
      S.inf[l] = { rev: rev, v: v, i: r.informe };
      var k = document.getElementById('inf-card'), b = k && k.querySelector('.inf-body');
      if (b && k.dataset.lunes === l) b.innerHTML = infTabla(r.informe);
    }).catch(function (e) { body.innerHTML = '<div class="err">' + esc(mensajeError(e && e.message)) + '</div>'; });
  }
  function infTabla(I) {
    if (!I || !(I.filas || []).length) return '<div class="hint">Sin dosis SS ni ciclos S esta semana.</div>';
    // v0.51.3 · Pablo 14/12: sin % (no dicen nada). Por estímulo: estado, cuánto y DE DÓNDE sale (Fabrik incluido).
    var cab = I.nSS != null ? '<div class="inf-res">SS con la dosis completa: <b>' + I.nSSok + ' de ' + I.nSS + '</b>' + (I.nSSfab ? ' · Fabrik aporta en ' + I.nSSfab : '') + ' · ' + esc(I.fase && I.fase.txt) + ' · HSPU ' + esc(I.hspu) + '/' + esc(I.hspuTope) + ' · intensos ' + esc(I.intensos) + '/2</div>' : '';
    var donde = function (r) {
      var l = (r.donde || []).filter(function (q) { return q && (q.dia || q.t); }); if (!l.length) return '<span class="falta">sin bloques esta semana</span>';
      return l.map(function (q) { return '<span class="inf-d' + (q.fab ? ' fab' : '') + '">' + (q.fab ? '🏋️ Fabrik · ' : '➕ ') + esc([q.dia, q.turno].filter(Boolean).join(' ')) + (q.t ? ' · ' + esc(q.t) : '') + '</span>'; }).join('');
    };
    return cab + '<div class="inf-l">' + I.filas.map(function (r) {
      return '<details class="inf-i"><summary><span aria-label="' + esc(r.prog) + '">' + esc(r.icono) + '</span> <b>' + esc(r.tier + ' · ' + r.est) + '</b><div class="hint">' + esc(r.vol) + '</div></summary>' +
        '<div class="exp-body"><div class="inf-ds">' + donde(r) + '</div><div class="hint">' + esc(r.porque) + '</div><div class="hint">🎯 ' + esc(r.objetivo) + '</div></div></details>';
    }).join('') + '</div>';
  }

