'use strict';
// MÓDULO · Aprendizaje (deathnote y lo aprendido). Carga diferida: se descarga al abrirlo (antes vivía en m-menu.js).

  // v0.26 · Aprendizaje: preguntas (deathnote) sobre tus cambios y lo que ya se ha aprendido
  function renderAprendizaje() {
    var A = S.apr, html = cabeceraVista('Aprendizaje', 'Menú');
    if (!A) {
      $app.innerHTML = html + '<div class="hint">Cargando…</div>'; document.getElementById('atras').onclick = function () { abrirAjustes(); };
      api({ action: 'aprendizaje' }).then(ok).then(function (r) { S.apr = r; S.aprR = {}; if (S.vista === 'aprendizaje') render(); }).catch(function (e) { toast(mensajeError(e.message)); });
      return;
    }
    var R = S.aprR = S.aprR || {};
    html += '<div class="hint">Cada domingo comparo la semana que te propuse con la que hiciste. Tus respuestas pesan más que lo que yo observo: «solo esta vez» borra lo observado; «siempre» lo fija. Contesta todas y pulsa guardar.</div>';
    var totalDn = A.total != null ? A.total : A.preguntas.length;   // v0.41 · DNPM261205: se ven las 5 más importantes
    html += '<h3 class="sec-t">Deathnote · ' + totalDn + ' pendientes</h3>';
    if (totalDn > A.preguntas.length) html += '<div class="hint">Ves las ' + A.preguntas.length + ' más importantes. Al guardar salen las siguientes.</div>';
    if (!A.preguntas.length) html += '<div class="hint">No hay preguntas pendientes. Llegan el domingo por la noche si has cambiado algo de lo que te propuse.</div>';
    html += A.preguntas.map(function (q) { var r = R[q.id] || {};
      return '<section class="dn-q" data-q="' + esc(q.id) + '"><div class="hint">Semana del ' + esc(etqDia(q.lunes)) + ' · ' + esc(q.bloque || '') + '</div><b>' + esc(q.pregunta) + '</b>' +
        (q.opciones.length ? '<div class="zonas">' + q.opciones.map(function (o) { return '<button type="button" class="zona" data-op="' + esc(o) + '" aria-pressed="' + (r.respuesta === o) + '">' + esc(o) + '</button>'; }).join('') + '</div>' : '') +
        '<input type="text" data-com placeholder="' + (q.opciones.length ? 'Comentario (opcional): el porqué con tus palabras' : 'Tu respuesta') + '" value="' + esc(r.comentario || '') + '">' +
        '<button class="btn-ghost" type="button" data-desc>No preguntar esto</button></section>'; }).join('');
    if (A.preguntas.length) html += '<button class="btn btn-primary" type="button" id="dn-ok">Guardar respuestas</button>';
    html += '<h3 class="sec-t">Lo aprendido · ' + A.reglas.filter(function (x) { return x.firme; }).length + ' reglas firmes</h3><div class="hint">Peso positivo = lo prefieres; negativo = lo evitas. Las que aún no llegan a ±1,5 son observaciones sueltas y no mueven nada. Con el interruptor «activa» dejas de aplicar una regla sin borrarla.</div>' +
      (A.reglas.length ? A.reglas.map(function (x) { return '<div class="dn-r" style="opacity:' + (x.activa === false ? 0.4 : x.firme ? 1 : 0.55) + '"><b>' + (x.peso > 0 ? '+' : '') + esc(x.peso) + '</b><span>' + esc(x.texto) + (x.origen === 'respuesta' ? ' ✓' : '') + '</span>' +
        (x.clave ? '<label class="sw" title="Regla activa"><input type="checkbox" data-regla="' + esc(x.clave) + '"' + (x.activa === false ? '' : ' checked') + '><span>activa</span></label>' : '') + '</div>'; }).join('') : '<div class="hint">Todavía nada: hace falta al menos una semana comparada.</div>') +
      '<button class="btn" type="button" id="dn-an">Analizar ahora la semana en curso</button>';
    $app.innerHTML = html; document.getElementById('atras').onclick = function () { abrirAjustes(); };
    $app.querySelectorAll('.dn-q').forEach(function (sec) { var id = sec.dataset.q;
      sec.querySelectorAll('[data-op]').forEach(function (b) { b.onclick = function () { var ya = b.getAttribute('aria-pressed') === 'true'; sec.querySelectorAll('[data-op]').forEach(function (y) { y.setAttribute('aria-pressed', 'false'); }); if (!ya) b.setAttribute('aria-pressed', 'true'); R[id] = R[id] || {}; R[id].respuesta = ya ? '' : b.dataset.op; }; });
      sec.querySelector('[data-com]').oninput = function () { R[id] = R[id] || {}; R[id].comentario = this.value; };
      sec.querySelector('[data-desc]').onclick = function () { R[id] = { descartar: true }; sec.style.opacity = 0.35; };
    });
    $app.querySelectorAll('[data-regla]').forEach(function (c) { c.onchange = function () {
      c.disabled = true;
      api({ action: 'regla_activa', clave: c.dataset.regla, activa: c.checked }).then(ok).then(function (r) { S.apr = r; render(); toast(c.checked ? 'Regla activada' : 'Regla desactivada'); }).catch(function (e) { c.checked = !c.checked; c.disabled = false; toast(mensajeError(e.message)); });
    }; });
    var okb = document.getElementById('dn-ok');
    if (okb) okb.onclick = function () {
      var l = Object.keys(R).map(function (k) { return { id: k, respuesta: R[k].respuesta || '', comentario: R[k].comentario || '', descartar: !!R[k].descartar }; }).filter(function (x) { return x.respuesta || x.comentario || x.descartar; });
      if (!l.length) { toast('Contesta al menos una'); return; }
      okb.disabled = true; okb.textContent = 'Guardando…';
      api({ action: 'deathnote_responder', respuestas: l }).then(ok).then(function (r) { S.apr = r; S.aprR = {}; render(); toast(r.guardadas + ' respuestas aplicadas a la programación'); }).catch(falloApi(okb));
    };
    document.getElementById('dn-an').onclick = function () { var b = this; b.disabled = true; b.textContent = 'Analizando…';
      api({ action: 'aprendizaje_analizar' }).then(ok).then(function (r) { S.apr = r; render(); toast('Análisis: ' + r.resultado); }).catch(falloApi(b)); };
  }
