'use strict';
// MÓDULO · Competis (seguimiento, fichas y plan del día). Carga diferida (antes vivía en m-menu.js).



  // ---------- v0.20 · Competis (copia de COMPETIS PROPUESTAS) con seguimiento en Google Calendar ----------
  /** v0.24 · texto para compartir una competi por WhatsApp (wa.me abre la app con el mensaje listo; eliges a quién). */
  function textoCompetiWa(x) {
    var url = x.WEB || x.WODBUSTER || x.INSTAGRAM || '', ins = x['FECHA INSCRIPCIÓN'] || x['APERTURA INSCRIPCIÓN'];
    return ['🏆 *' + x.NOMBRE + '*', '📅 ' + x.INICIO + (x.FIN && x.FIN !== x.INICIO ? ' – ' + x.FIN : ''), '📍 ' + [x.CIUDAD, x.PROVINCIA].filter(Boolean).join(', '),
      x['CATEGORÍAS'] ? '👥 ' + x['CATEGORÍAS'] : '', ins ? '📝 Inscripción: ' + ins : '', x.CLASIFICATORIO ? '🎯 Clasificatorio: ' + x.CLASIFICATORIO : '', x.PRECIO ? '💶 ' + x.PRECIO : '', url ? '🔗 ' + url : ''].filter(Boolean).join('\n');
  }

  function renderCompetis() {
    var html = cabeceraVista('Competis', 'Menú');
    if (!S.competis) {
      $app.innerHTML = html + '<div class="hint">Cargando competis…</div>';
      document.getElementById('atras').onclick = function () { abrirAjustes(); };
      api({ action: 'competis' }).then(ok).then(function (r) { S.competis = r.competis; S._compCopia = r.copia; if (S.vista === 'competis') render(); }).catch(function (e) { toast(mensajeError(e.message)); });
      return;
    }
    // v0.23 · filtros combinables (mismo criterio que la pestaña APP · COMPETIS del Sheet): fechas, ámbito, clasificatorio, niveles, formato, texto
    var F = S._cf || (S._cf = leer('rte-comp-filtros') || {});
    ['ambito', 'clasif', 'niveles', 'formatos'].forEach(function (k) { if (!Array.isArray(F[k])) F[k] = []; });
    var filtro = S._compFiltro || 'proximas', hoyC = (S.data && S.data.hoy) || hoyLocal();
    var en = function (v, l) { return !l.length || String(v || '').split(/\s*,\s*/).some(function (x) { return l.indexOf(x) >= 0; }); };
    var tx = norm(F.texto || '').trim();
    var L = S.competis.filter(function (x) {
      // v0.33 · ESTADO del buscador: Propuesta / Siguiendo / Inscrito / Descartada
      if (filtro === 'seguimiento' ? x.SEGUIMIENTO !== 'Sí' : filtro === 'inscritas' ? x.ESTADO !== 'Inscrito' : filtro === 'descartadas' ? x.ESTADO !== 'Descartada' : filtro === 'proximas' && (x._pasada || x.ESTADO === 'Descartada')) return false;
      if (F.desde && (!x._fin || x._fin < F.desde)) return false;
      if (F.hasta && (!x._iso || x._iso > F.hasta)) return false;
      if (F.insDesde && (!x._ins || x._ins < F.insDesde)) return false;
      if (F.insHasta && (!x._ins || x._ins > F.insHasta)) return false;
      if (!en(x['ÁMBITO'], F.ambito) || !en(x['CON CLASIFICATORIO'], F.clasif) || !en(x.NIVELES, F.niveles) || !en(x.FORMATO, F.formatos)) return false;
      if (tx && norm([x.NOMBRE, x.CIUDAD, x.PROVINCIA, x['CATEGORÍAS'], x.NOTAS].join(' ')).indexOf(tx) < 0) return false;
      return true;
    });
    var nAct = ['desde', 'hasta', 'insDesde', 'insHasta', 'texto'].filter(function (k) { return F[k]; }).length + ['ambito', 'clasif', 'niveles', 'formatos'].filter(function (k) { return F[k].length; }).length;
    var chips = function (k, ops) { return '<div class="dchips">' + ops.map(function (o) { return '<button type="button" data-cfk="' + k + '" data-cfv="' + esc(o) + '" aria-pressed="' + (F[k].indexOf(o) >= 0) + '">' + esc(o) + '</button>'; }).join('') + '</div>'; };
    var panel = '<details class="cf"' + (S._cfOpen ? ' open' : '') + '><summary>🔎 Filtros' + (nAct ? ' · <b>' + nAct + ' activos</b>' : '') + ' · ' + L.length + ' de ' + S.competis.length + '</summary><div class="exp-body">' +
      '<div class="two"><div><label for="cf-d">Competi desde</label><input type="date" id="cf-d" value="' + esc(F.desde || '') + '"></div><div><label for="cf-h">hasta</label><input type="date" id="cf-h" value="' + esc(F.hasta || '') + '"></div></div>' +
      '<div class="two"><div><label for="cf-id">Inscripción desde</label><input type="date" id="cf-id" value="' + esc(F.insDesde || '') + '"></div><div><label for="cf-ih">hasta</label><input type="date" id="cf-ih" value="' + esc(F.insHasta || '') + '"></div></div>' +
      '<label>Dónde</label>' + chips('ambito', ['Andalucía', 'España', 'Internacional']) +
      '<label>Clasificatorio</label>' + chips('clasif', ['Sí', 'No', 'Sin dato']) +
      '<label>Niveles (cualquiera de los marcados)</label>' + chips('niveles', ['Elite', 'RX', 'Advance', 'Intermedio', 'Escalado', 'Rookie', 'Open', 'Máster', 'Teens']) +
      '<label>Formato</label>' + chips('formatos', ['Individual', 'Parejas', 'Tríos', 'Equipos']) +
      '<label for="cf-t">Texto</label><input id="cf-t" placeholder="nombre, ciudad, categoría…" value="' + esc(F.texto || '') + '">' +
      '<div class="hint">Se combinan todos (Y). Dentro de cada grupo de botones vale cualquiera (O). Con fecha de inscripción, solo salen las que tienen fecha.</div>' +
      '<button class="btn-ghost sm" type="button" id="cf-x">Limpiar filtros</button></div></details>';
    var lnk = function (u, t) { u = urlSegura(u); return u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + t + '</a>' : ''; };
    html += '<details class="set fichas" id="fichas-d"' + (S._fichasOpen ? ' open' : '') + '><summary>🗂 Mis fichas</summary><div class="set-body" id="fichas-body"><div class="hint">Cargando…</div></div></details>';
    html += '<section class="me" style="display:block"><div class="seg" id="cp-f">' + [['proximas', 'Próximas'], ['seguimiento', 'Siguiendo'], ['inscritas', 'Inscrito'], ['descartadas', 'Descartadas'], ['todas', 'Todas']].map(function (o) { return '<button type="button" data-cpf="' + o[0] + '" aria-pressed="' + (filtro === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>' +
      '<div class="hint">Las busca cada lunes la app de Gabi (España y Europa) y el buscador de Road To Elite (lunes 15:00): copia las de Gabi, añade las de sus EVENTOS y de calendarios públicos, y completa cada ficha con su web y WODBuster (Gemini gratis). ' + esc(S._compCopia || '') + '</div>' +
      '<div class="comp-b"><button class="btn-ghost sm" type="button" id="cp-copiar">↻ Actualizar desde la app de Gabi</button><button class="btn-ghost sm" type="button" id="cp-buscar">🔎 Buscar competis ahora</button></div>' + panel + '</section>';
    html += L.length ? L.map(function (x) {
      var seg = x.SEGUIMIENTO === 'Sí', est = x.ESTADO || (seg ? 'Siguiendo' : 'Propuesta'), ins = est === 'Inscrito', desc = est === 'Descartada';
      var fecha = x._porConfirmar ? 'Por confirmar' + (x['ÚLTIMA CONOCIDA'] ? ' · última conocida: ' + x['ÚLTIMA CONOCIDA'] : '') : (x.FECHA || (x.INICIO + (x.FIN && x.FIN !== x.INICIO ? ' – ' + x.FIN : '')));
      var insI = x['INSCRIPCIÓN INICIO'] || x['FECHA INSCRIPCIÓN'] || x['APERTURA INSCRIPCIÓN'], insF = x['INSCRIPCIÓN FIN'];
      var fila = function (t, v, pre) { return v ? '<div class="comp-f"><span class="part-lbl">' + t + '</span><div' + (pre ? ' class="pre"' : '') + '>' + esc(v) + '</div></div>' : ''; };
      var grupos = {}; (x._est || []).forEach(function (e) { (grupos[e.bloque || 'Otros'] = grupos[e.bloque || 'Otros'] || []).push(e); });
      var estHtml = (x._est || []).length ? '<div class="comp-f"><span class="part-lbl">Bloques por estímulos · marca los que quieras preparar</span>' + Object.keys(grupos).map(function (g) {
        return '<div class="hint"><b>' + esc(g) + '</b></div>' + grupos[g].map(function (e) { return '<label class="sh-b"><input type="checkbox" data-cest="' + esc(x.ID) + '" value="' + esc(e.c) + '" checked><span>' + esc(e.nombre) + '</span></label>'; }).join('');
      }).join('') + '<button class="btn sm" type="button" data-cbloq="' + esc(x.ID) + '">⊕ Preparar bloques (semana que viene)</button></div>' : '<div class="hint">Estímulos: sin WODs ni estándares conocidos todavía.</div>';
      var ficha = '<details class="cf"><summary>🗂 Ficha completa</summary><div class="exp-body">' +
        fila('Lugar', x.LUGAR || [x.CIUDAD, x.PROVINCIA].filter(Boolean).join(', ')) + fila('Categorías', x['CATEGORÍAS']) + fila('Precios', x.PRECIOS || x.PRECIO) +
        fila('Estándares', x['ESTÁNDARES'], true) + fila('WODs de ediciones pasadas', x['WODS PASADOS'], true) + estHtml +
        '<div class="comp-l">' + [lnk(x.WEB, 'Web oficial'), lnk(x.WODBUSTER, 'WODBuster'), lnk(x.INSTAGRAM, 'Instagram'), lnk(x.FUENTE, 'Fuente')].filter(Boolean).join(' · ') + '</div>' +
        (x.ACTUALIZADO ? '<div class="hint">Ficha actualizada ' + esc(x.ACTUALIZADO) + (x.BUSCADOR ? ' · ' + esc(String(x.BUSCADOR).split(' · ')[0]) : '') + '</div>' : '') +
        '<button class="btn-ghost sm" type="button" data-cficha="' + esc(x.ID) + '">↻ Completar ficha ahora</button></div></details>';
      return '<div class="comp' + (seg ? ' on' : '') + (x._pasada || desc ? ' pasada' : '') + '"><div class="comp-h"><b>' + esc(x.NOMBRE) + '</b><span class="tag">' + esc(ins ? '✅ Inscrito' : est) + '</span></div>' +
        '<div class="comp-tags">' + [x['ÁMBITO'], x['CON CLASIFICATORIO'] === 'Sí' ? '🎯 Clasificatorio' : '', x.NIVELES, x.FORMATO].filter(Boolean).map(function (t) { return '<span class="ctag' + (t === 'Andalucía' ? ' and' : '') + '">' + esc(t) + '</span>'; }).join('') + '</div>' +
        '<div class="hint">📅 ' + esc(fecha) + ' · 📍 ' + esc(x.LUGAR || [x.CIUDAD, x.PROVINCIA].filter(Boolean).join(', ')) + '</div>' +
        (insI || insF ? '<div class="hint">📝 Inscripción: ' + esc(insI || '¿?') + (insF ? ' → ' + esc(insF) : '') + (x['INSCRIPCIÓN'] ? ' · ' + esc(x['INSCRIPCIÓN']) : '') + '</div>' : '') +
        (x.CLASIFICATORIO ? '<div class="hint">🎯 Clasificatorio: ' + esc(x.CLASIFICATORIO) + (x['FECHA CLASIFICATORIO'] ? ' · ' + esc(x['FECHA CLASIFICATORIO']) : '') + (x['CLASIFICATORIO (hecho)'] ? ' · ' + esc(x['CLASIFICATORIO (hecho)']) : '') + '</div>' : '') +
        (ins && x['GABI INSCRIPCIÓN'] ? '<div class="hint">App de Gabi: ' + esc(x['GABI INSCRIPCIÓN']) + (x['CATEGORÍA ELEGIDA'] ? ' · categoría ' + esc(x['CATEGORÍA ELEGIDA']) : '') + '</div>' : '') +
        (x.NOTAS ? '<div class="hint"><i>' + esc(x.NOTAS) + '</i></div>' : '') +
        '<div class="comp-l">' + [lnk(x.WEB, 'Web'), lnk(x.WODBUSTER, 'WODBuster'), lnk(x.INSTAGRAM, 'Instagram')].filter(Boolean).join(' · ') + '</div>' + ficha +
        '<div class="comp-b">' + (desc ? '<button class="btn sm" type="button" data-cestado="' + esc(x.ID) + '" data-v="Propuesta">↺ Recuperar</button>' :
          (ins ? '' : '<button class="btn ' + (seg ? '' : 'btn-primary ') + 'sm" type="button" data-cseg="' + esc(x.ID) + '">' + (seg ? 'Quitar seguimiento' : '★ Seguir (al calendario)') + '</button>') +
          '<button class="btn ' + (ins ? '' : 'btn-primary ') + 'sm" type="button" data-cins="' + esc(x.ID) + '">' + (ins ? '✅ Inscrito · repasar' : '✍ Me inscribo') + '</button>' +
          '<button class="btn-ghost sm" type="button" data-cestado="' + esc(x.ID) + '" data-v="Descartada">✕ Descartar</button>') +
        '<a class="btn sm wa" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(textoCompetiWa(x)) + '">🟢 WhatsApp</a></div></div>';
    }).join('') : '<div class="empty">No hay competis en esta vista.</div>';
    $app.innerHTML = html;
    document.getElementById('atras').onclick = function () { abrirAjustes(); };
    document.getElementById('fichas-d').addEventListener('toggle', function () { S._fichasOpen = this.open; if (this.open) cargarFichas(); });
    if (S._fichasOpen) cargarFichas();
    $app.querySelectorAll('[data-cpf]').forEach(function (b) { b.onclick = function () { S._compFiltro = b.dataset.cpf; render(); }; });
    var guardaF = function () { guardar('rte-comp-filtros', F); S._cfOpen = true; render(); };
    $app.querySelector('details.cf').addEventListener('toggle', function () { S._cfOpen = this.open; });
    $app.querySelectorAll('[data-cfk]').forEach(function (b) { b.onclick = function () { var l = F[b.dataset.cfk], k = l.indexOf(b.dataset.cfv); if (k >= 0) l.splice(k, 1); else l.push(b.dataset.cfv); guardaF(); }; });
    [['cf-d', 'desde'], ['cf-h', 'hasta'], ['cf-id', 'insDesde'], ['cf-ih', 'insHasta']].forEach(function (p) { document.getElementById(p[0]).onchange = function () { F[p[1]] = this.value || ''; guardaF(); }; });
    document.getElementById('cf-t').onchange = function () { F.texto = this.value.trim(); guardaF(); };
    document.getElementById('cf-x').onclick = function () { S._cf = { ambito: [], clasif: [], niveles: [], formatos: [] }; F = S._cf; guardaF(); };
    document.getElementById('cp-copiar').onclick = function () { var b = this; b.disabled = true; api({ action: 'competis_copiar' }).then(ok).then(function (r) { S.competis = r.competis; S._compCopia = r.copia; render(); toast('Competis actualizadas desde la app de Gabi'); }).catch(falloApi(b)); };
    // v0.33 · buscador: buscar ahora, completar ficha, descartar/recuperar, «Me inscribo» y preparar bloques por estímulos
    var trasCompetis = function (r) { S.competis = r.competis; if (r.preguntas) S.data.competisPreguntas = r.preguntas; render(); };
    document.getElementById('cp-buscar').onclick = function () { var b = this; b.disabled = true; b.textContent = 'Buscando…'; api({ action: 'competis_buscar' }).then(ok).then(function (r) { S._compCopia = r.copia; trasCompetis(r); var x = r.resultado || {}; toast('Buscador: +' + ((x.gabi || 0) + (x.eventos || 0) + (x.calendarios || 0)) + ' nuevas · ' + (x.fichas || 0) + ' fichas'); }).catch(falloApi(b)); };
    $app.querySelectorAll('[data-cficha]').forEach(function (b) { b.onclick = function () { b.disabled = true; b.textContent = 'Leyendo su web…'; api({ action: 'competi_ficha', id: b.dataset.cficha }).then(ok).then(function (r) { trasCompetis(r); toast('Ficha actualizada'); }).catch(falloApi(b)); }; });
    $app.querySelectorAll('[data-cestado]').forEach(function (b) { b.onclick = function () { var v = b.dataset.v; b.disabled = true; api({ action: 'competi_estado', id: b.dataset.cestado, estado: v }).then(ok).then(function (r) { trasCompetis(r); toast(v === 'Descartada' ? 'Descartada · fuera de tu calendario' : 'Recuperada como propuesta'); }).catch(falloApi(b)); }; });
    $app.querySelectorAll('[data-cbloq]').forEach(function (b) { b.onclick = function () {
      var cods = Array.prototype.slice.call($app.querySelectorAll('[data-cest="' + b.dataset.cbloq + '"]')).filter(function (c) { return c.checked; }).map(function (c) { return c.value; });
      if (!cods.length) { toast('Marca al menos un estímulo'); return; }
      b.disabled = true; api({ action: 'competi_bloques', id: b.dataset.cbloq, codigos: cods }).then(ok).then(function (r) { b.disabled = false; toast(r.n ? r.n + ' bloques pedidos para la semana del ' + etqDia(r.lunes) + ' (refuerzos)' : 'Ya estaban pedidos para esa semana'); }).catch(falloApi(b)); }; });
    $app.querySelectorAll('[data-cins]').forEach(function (b) { b.onclick = function () {
      var x = S.competis.filter(function (c) { return c.ID === b.dataset.cins; })[0]; if (!x) return;
      var cats = String(x['CATEGORÍAS'] || '').split(/\s*[,;\/]\s*/).map(function (c) { return c.replace(/\(.*?\)/g, '').trim(); }).filter(Boolean);
      abrirHoja('<div class="row"><h2>Me inscribo · ' + esc(x.NOMBRE) + '</h2><button class="btn-ghost" data-close type="button">Cerrar</button></div>' +
        '<form id="cif" class="avf"><div class="hint">Se añade a tu Google Calendar (la competi' + (x._porConfirmar ? ', cuando haya fecha,' : '') + ' y la inscripción de hoy) y a la app de Gabi: la competi entra en tus EVENTOS (solo tu perfil). Si Gabi aún no la ha aprobado en su app, queda pendiente y se reintenta cada lunes. La categoría o el equipo los eliges luego en su app.</div>' +
        '<label for="ci-cat">Categoría</label>' + (cats.length ? '<select id="ci-cat"><option value="">—</option>' + cats.map(function (c) { return '<option' + (c === x['CATEGORÍA ELEGIDA'] ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select>' : '<input id="ci-cat" maxlength="60" placeholder="RX, Elite, parejas…" value="' + esc(x['CATEGORÍA ELEGIDA'] || '') + '">') +
        '<label for="ci-f">Día de la inscripción</label><input type="date" id="ci-f" value="' + esc((S.data && S.data.hoy) || hoyLocal()) + '">' +
        '<button class="btn btn-primary" type="submit" id="ci-ok">' + (x.ESTADO === 'Inscrito' ? 'Volver a comprobar' : 'Me inscribo') + '</button></form>');
      document.getElementById('cif').onsubmit = function (ev) { ev.preventDefault(); var bb = document.getElementById('ci-ok'); bb.disabled = true; bb.textContent = 'Inscribiendo…';
        api({ action: 'competi_inscribir', id: x.ID, categoria: val('ci-cat'), fecha: val('ci-f') }).then(ok).then(function (r) { cerrarHoja(); trasCompetis(r); toast('Inscrito · calendario ✓ · app de Gabi: ' + String(r.gabi || '').split(' · ')[0]); }).catch(falloApi(bb)); };
    }; });
    $app.querySelectorAll('[data-cseg]').forEach(function (b) { b.onclick = function () {
      var x = S.competis.filter(function (c) { return c.ID === b.dataset.cseg; })[0];
      if (x.SEGUIMIENTO === 'Sí') { b.disabled = true; api({ action: 'competi_seguir', id: x.ID, seguir: false }).then(ok).then(function (r) { S.competis = r.competis; S.data.competisPreguntas = r.preguntas; render(); toast('Quitada del seguimiento y del calendario'); }).catch(falloApi(b)); return; }
      var aIn = function (v) { var i = aIso(v); return i || ''; };
      abrirHoja('<div class="row"><h2>Seguir · ' + esc(x.NOMBRE) + '</h2><button class="btn-ghost" data-close type="button">Cerrar</button></div>' +
        '<form id="cpf" class="avf"><div class="hint">Van a tu Google Calendar: la competi (' + esc(x.INICIO) + '), la apertura de inscripción y el clasificatorio. Cuando llegue cada fecha te preguntaré si lo hiciste; si dices que no, se quita todo.</div>' +
        '<label for="cp-ins">Apertura de inscripción</label><input type="date" id="cp-ins" value="' + esc(aIn(x['FECHA INSCRIPCIÓN'] || x['APERTURA INSCRIPCIÓN'])) + '">' +
        '<label for="cp-cla">Clasificatorio' + (x.CLASIFICATORIO ? ' (' + esc(x.CLASIFICATORIO) + ')' : '') + '</label><input type="date" id="cp-cla" value="' + esc(aIn(x['FECHA CLASIFICATORIO'])) + '">' +
        '<div class="hint">Déjalo vacío si no hay o no se sabe aún.</div><button class="btn btn-primary" type="submit" id="cp-ok">Seguir y añadir al calendario</button></form>');
      document.getElementById('cpf').onsubmit = function (ev) { ev.preventDefault(); var bb = document.getElementById('cp-ok'); bb.disabled = true; bb.textContent = 'Añadiendo…';
        api({ action: 'competi_seguir', id: x.ID, seguir: true, inscripcion: val('cp-ins'), clasificatorio: val('cp-cla') }).then(ok).then(function (r) { S.competis = r.competis; S.data.competisPreguntas = r.preguntas; cerrarHoja(); render(); toast('En seguimiento · añadida a tu calendario'); }).catch(falloApi(bb)); };
    }; });
  }


  function cargarFichas() {
    var el = document.getElementById('fichas-body'); if (!el) return;
    api({ action: 'fichas' }).then(ok).then(function (r) { S.fichas = r.fichas || []; pintarFichas(); }).catch(function () { el.innerHTML = '<div class="err">No se pudieron cargar.</div>'; });
  }

  function pintarFichas() {
    var el = document.getElementById('fichas-body'); if (!el) return;
    el.innerHTML = '<button class="btn btn-primary sm" type="button" id="fi-nueva">+ Ficha de un WOD de competición</button>' + (S.fichas || []).map(function (f) {
      return '<div class="ficha"><b>' + esc(f.EVENTO || '') + '</b> <span class="hint">' + esc(f.FECHA || '') + (f['VALORACIÓN'] ? ' · ' + esc(f['VALORACIÓN']) : '') + (f.REFERENCIA === 'Sí' ? ' · ★ referencia' : '') + '</span>' +
        '<div class="pre">' + esc(String(f.WOD || '').slice(0, 300)) + '</div>' + (f.RESULTADO ? '<div>Resultado: ' + esc(f.RESULTADO) + (f.PUESTO ? ' · puesto ' + esc(f.PUESTO) : '') + '</div>' : '') +
        (f['ESTÍMULO QUE SALE'] ? '<div class="hint">➜ ' + esc(f['ESTÍMULO QUE SALE']) + '</div>' : '') + '</div>';
    }).join('');
    document.getElementById('fi-nueva').onclick = function () { abrirFichaCompeti(null); };
  }

  function abrirFichaCompeti(ev) {
    ev = ev || {};
    {
      abrirHoja('<div class="row"><h2>Ficha de competición</h2><button class="btn-ghost" data-close type="button">Cerrar</button></div><form id="fif" class="avf">' +
        '<label for="fi-e">Competición</label><input id="fi-e" required value="' + esc(ev.EVENTO || '') + '"><label for="fi-f">Fecha</label><input type="date" id="fi-f" value="' + esc(aIso(ev.INICIO) || S.data.hoy) + '">' +
        '<label for="fi-w">WOD</label><textarea id="fi-w" rows="4" required></textarea><label for="fi-r">Resultado</label><input id="fi-r"><label for="fi-p">Puesto</label><input id="fi-p" inputmode="numeric">' +
        '<label>Valoración</label>' + segHtml('fi-v', [['Bien', 'Bien'], ['Regular', 'Regular'], ['Mal', 'Mal']], 'Regular') +
        '<label>Qué falló</label>' + segHtml('fi-fa', [['Motor', 'Motor'], ['Skill', 'Skill'], ['Fuerza', 'Fuerza'], ['Estrategia', 'Estrategia'], ['Ninguno', 'Nada']], 'Ninguno') +
        '<label for="fi-q">Detalle</label><textarea id="fi-q" rows="2" placeholder="Ej.: C2B se rompieron en la ronda 3"></textarea>' +
        '<div class="hint">Si la valoras «Mal», pasa a ser WOD de referencia y la app programa el estímulo que sale.</div><button class="btn btn-primary" type="submit" id="fi-ok">Guardar ficha</button></form>');
      enlazarSeg('fi-v'); enlazarSeg('fi-fa');
      document.getElementById('fif').onsubmit = function (ev) { ev.preventDefault(); var b = document.getElementById('fi-ok'); b.disabled = true;
        api({ action: 'ficha_guardar', ficha: { EVENTO: val('fi-e'), FECHA: aTxt(val('fi-f')), WOD: val('fi-w'), RESULTADO: val('fi-r'), PUESTO: val('fi-p'), 'VALORACIÓN': valSeg('fi-v'), FALLO: valSeg('fi-fa'), 'QUÉ FALLÓ': val('fi-q') } })
          .then(ok).then(function (r) { S.fichas = r.fichas; cerrarHoja(); pintarFichas(); toast(r.ficha && r.ficha.REFERENCIA === 'Sí' ? 'Ficha guardada · pasa a WOD de referencia' : 'Ficha guardada'); }).catch(falloApi(b)); };
    }
  }

  function abrirPlanCompeti(id, b) {
    if (b) b.disabled = true;
    api({ action: 'plan_competi', id: id }).then(ok).then(function (r) { if (b) b.disabled = false;
      var p = r.plan || {}, txt = typeof p === 'string' ? p : (p.texto || JSON.stringify(p, null, 1));
      abrirHoja('<div class="row"><h2>Plan del día</h2><button class="btn-ghost" data-close type="button">Cerrar</button></div><div class="pre">' + esc(txt) + '</div><a class="btn sm wa" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(txt) + '">Enviar a WhatsApp</a>');
    }).catch(falloApi(b));
  }
