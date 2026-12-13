/* Road To Elite · web · misma estructura que la app de Gabi (Fabrik Program), solo para Pablo.
 * Fabrik (solo lectura) + EXTRA de APP · PLAN + registro de lo realizado + marcas + cobertura + eventos + propuestas + timer y calculadora.
 * Partes reutilizadas de pComader/programapp: utilidades, %→kg, vídeos, variantes, marcas, calculadora, instalar, timer y hojas. */
'use strict';
  var CFG = window.APP_CONFIG;
  firebase.initializeApp(CFG.firebase);
  var auth = firebase.auth();
  auth.languageCode = 'es';

  var LEVANTAMIENTOS = ['SNATCH', 'POWER SNATCH', 'CLEAN', 'POWER CLEAN', 'SPLIT JERK', 'BACK SQUAT', 'FRONT SQUAT', 'DEADLIFT', 'BENCH PRESS'];
  var NOMBRE_DIA = { LUNES: 'Lunes', MARTES: 'Martes', MIERCOLES: 'Miércoles', JUEVES: 'Jueves', VIERNES: 'Viernes', SABADO: 'Sábado', DOMINGO: 'Domingo' };
  var CORTO_DIA = { LUNES: 'Lun', MARTES: 'Mar', MIERCOLES: 'Mié', JUEVES: 'Jue', VIERNES: 'Vie', SABADO: 'Sáb', DOMINGO: 'Dom' };
  var MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  var SIGLAS = ['RPE', 'RIR', 'WOD', 'WODS', 'BMU', 'RMU', 'HSPU', 'SHSPU', 'C2B', 'T2B', 'DB', 'DBS', 'KB', 'ERG', 'ERGS', 'OH', 'OHS', 'DL',
    'HS', 'HSWALK', 'Z2', 'Z3', 'AMRAP', 'EMOM', 'GHD', 'PVC', 'RX', 'RM', 'BMUS', 'RMUS', 'SCL', 'INT'];

  var $app = document.getElementById('app');
  var $scrim = document.getElementById('scrim');

  var UL = { q: [], tok: '', env: false, vista: '', vt: 0, t: 0 };   // v0.48 · telemetría de uso (rte.uso): cola en memoria, copia en localStorage solo al enviar/ocultar
  var S = { user: null, email: null, data: null, dia: 0, cargando: false, ultimaCarga: 0, aviso: '', config: null, focos: {}, revSrv: '', objetivo: null };

  // ---------- utilidades ----------
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // v0.46 · norm() se llama miles de veces por pintado (kilos, vídeos, P1–P4…): memo acotado (los textos del plan se repiten entre días y renders)
  var NORM_M = Object.create(null), NORM_N = 0;
  function norm(s) {
    s = String(s || '');
    if (s.length > 400) return s.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    var r = NORM_M[s];
    if (r === undefined) { if (++NORM_N > 8000) { NORM_M = Object.create(null); NORM_N = 1; } r = NORM_M[s] = s.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
    return r;
  }
  function guardar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function leer(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function fechaCorta(iso) { var p = iso.split('-'); return Number(p[2]) + ' ' + MESES[Number(p[1]) - 1]; }
  function diaMes(iso) { return Number(iso.slice(8)); }

  function rpeNum(r) { if (!r) return null; if (/z\s*2/i.test(r)) return 4; var m = String(r).match(/\d+/g); return m ? Math.max.apply(null, m.map(Number)) : null; }
  /** v0.47 · Escalas de feedback: siempre se dice qué es el extremo bajo y cuál el alto (el usuario no sabía si 1 era lo máximo). */
  var ESCALA_TXT = {
    rpe: ['RPE', '1 = muy fácil · 10 = máximo esfuerzo'], piernas: ['Piernas', 'frescas → muy cargadas'], respiracion: ['Respiración', 'cómoda → al límite'],
    margen: ['¿Podías más?', 'de «sí, más» a «me pasé»'], sensaciones: ['Sensaciones', '1 = muy malas · 10 = excelentes'], rodilla: ['Rodilla', '0 = sin dolor · 10 = dolor máximo'],
    cansancio: ['Cansancio', '1 = fresco · 10 = reventado'], agujetas: ['Agujetas', '1 = ninguna · 10 = muchísimas'], fatiga: ['Fatiga', '1 = ninguna · 10 = reventado']
  };
  function escalaTxt(k, conNombre) { var e = ESCALA_TXT[k]; if (!e) return ''; return (conNombre === false ? '' : e[0] + ' ') + '(' + e[1] + ')'; }
  function rpeColor(r) { var n = rpeNum(r); if (n == null) return 'var(--muted)'; return n >= 8 ? 'var(--rpe-high)' : n >= 7 ? 'var(--rpe-mid)' : 'var(--rpe-low)'; }

  /** Texto en mayúsculas con saltos de línea manuales → párrafos legibles en minúscula. */
  function prosa(texto) {
    return String(texto || '').split(/\n\s*\n/).map(function (par) {
      var t = par.split('\n').map(function (l) { return l.trim(); }).filter(Boolean).join(' ').replace(/\s+/g, ' ');
      if (!t) return '';
      var bajo = t.toLowerCase().replace(/(^|[.!?:]\s+)([a-záéíóúñ])/g, function (m, a, b) { return a + b.toUpperCase(); });
      bajo = bajo.replace(/\b[\wáéíóúñ]+\b/gi, function (w) {
        var u = w.toUpperCase();
        return SIGLAS.indexOf(u) >= 0 || /\d/.test(w) ? u : w;
      });
      return '<p>' + esc(bajo) + '</p>';
    }).join('');
  }

  // ---------- vídeos ----------
  var reVideos = null, listaVideos = [];
  var VID_CLAVE = null;
  function prepararVideos(videos) {
    // v0.46 · la lista de vídeos casi nunca cambia: no se recompila la expresión gigante en cada carga de semana
    var n = videos ? videos.length : 0, clave = n + '|' + (n ? String(videos[0] && videos[0].nombre) + '|' + String(videos[n - 1] && videos[n - 1].nombre) : '');
    if (videos && videos === listaVideos && clave === VID_CLAVE && (reVideos || !videos.length)) return;
    VID_CLAVE = clave;
    listaVideos = videos || [];
    var pats = [];
    listaVideos.forEach(function (v, i) {
      [v.nombre].concat(v.alias || []).forEach(function (n) { if (n && n.trim().length >= 3) pats.push({ p: n.trim(), i: i }); });
    });
    pats.sort(function (a, b) { return b.p.length - a.p.length; });
    var clase = { A: '[AÁ]', E: '[EÉ]', I: '[IÍ]', O: '[OÓ]', U: '[UÚÜ]', N: '[NÑ]' };
    var mapa = {};
    var alt = pats.map(function (x) {
      mapa[norm(x.p)] = x.i;
      return norm(x.p).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[AEIOUN]/g, function (c) { return clase[c]; }).replace(/\s+/g, '\\s+');
    });
    reVideos = alt.length ? { re: new RegExp('(' + alt.join('|') + ')', 'gi'), mapa: mapa } : null;
  }
  function conVideos(html) {
    if (!reVideos) return html;
    return html.replace(reVideos.re, function (m) {
      var i = reVideos.mapa[norm(m).replace(/\s+/g, ' ')];
      return i == null ? m : '<button class="vid" type="button" data-v="' + i + '">' + m + '</button>';
    });
  }
  function idVideo(url) { var m = String(url).match(/(?:shorts\/|v=|youtu\.be\/|embed\/)([\w-]{11})/); return m ? m[1] : ''; }

  // ---------- porcentajes → kilos ----------
  var RE_LEV = [
    [/POWER\s+SNATCH|MUSCLE\s+SNATCH|MUSTLE\s+SNATCH/, 'POWER SNATCH'],
    [/POWER\s+CLEAN/, 'POWER CLEAN'],
    [/SPLIT\s+JERK/, 'SPLIT JERK'],
    [/BACK\s+SQUAT/, 'BACK SQUAT'],
    [/FRONT\s+SQUAT/, 'FRONT SQUAT'],
    [/DEADLIFT|\bDL\b/, 'DEADLIFT'],
    [/BENCH\s+PRESS|PRESS\s+BANCA/, 'BENCH PRESS'],
    [/(?<!DB |KB |DUAL DB )SNATCH/, 'SNATCH'],
    [/(?<!DB |KB |DUAL DB )CLEAN/, 'CLEAN']
  ];
  /** Fabrik en español o en inglés: los nombres de los levantamientos se pasan al inglés para calcular los kilos. */
  var ES_LEV = [[/ARRANCADA DE POTENCIA|ARRANCADA POWER/g, 'POWER SNATCH'], [/CARGADA DE POTENCIA|CARGADA POWER/g, 'POWER CLEAN'], [/ARRANCADA/g, 'SNATCH'], [/CARGADA/g, 'CLEAN'],
    [/ENVION (PARTIDO|EN TIJERA)|JERK PARTIDO/g, 'SPLIT JERK'], [/ENVION/g, 'JERK'], [/SENTADILLA TRASERA/g, 'BACK SQUAT'], [/SENTADILLA (FRONTAL|DELANTERA)/g, 'FRONT SQUAT'],
    [/SENTADILLA (POR )?ENCIMA DE LA CABEZA|SENTADILLA OVERHEAD/g, 'OVERHEAD SQUAT'], [/PESO MUERTO/g, 'DEADLIFT'], [/PRESS (DE )?BANCA/g, 'BENCH PRESS'], [/MANCUERNAS?/g, 'DB'], [/PESAS RUSAS?|KETTLEBELLS?/g, 'KB']];
  var ING_M = Object.create(null), ING_N = 0;
  function enIngles(t) {
    var k = String(t || ''), r = k.length <= 400 ? ING_M[k] : undefined;
    if (r !== undefined) return r;
    var n = norm(t); ES_LEV.forEach(function (x) { n = n.replace(x[0], x[1]); });
    if (k.length <= 400) { if (++ING_N > 6000) { ING_M = Object.create(null); ING_N = 1; } ING_M[k] = n; }
    return n;
  }
  function levantamiento(texto) {
    var n = enIngles(texto);
    for (var i = 0; i < RE_LEV.length; i++) if (RE_LEV[i][0].test(n)) return RE_LEV[i][1];
    return null;
  }
  // ---------- porcentajes → kilos (v17) ----------
  //  · Cada movimiento usa SU marca: no hace falta tener todos los RM rellenos.
  //  · Vale cualquier marca en kilos que el atleta haya registrado (Push Press, Overhead Squat…).
  //  · «sobre tu / respecto a / considerando tu / basándote en / de tu / se cogen del» + movimiento
  //    = el % se calcula sobre ESE movimiento (en esa línea, o en toda la parte si esa frase va en una línea sin cifras).
  var ALIAS_MOV = [
    [/\bHPC\b|HANG\s+POWER\s+CLEAN/, 'POWER CLEAN'],
    [/\bHPS\b|HANG\s+POWER\s+SNATCH/, 'POWER SNATCH'],
    [/\bOHS\b/, 'OVERHEAD SQUAT'],
    [/\bBS\b/, 'BACK SQUAT'],
    [/\bFS\b/, 'FRONT SQUAT']
  ];
  // derivados olímpicos: el % es del olímpico (snatch deadlift, clean pull, snatch balance…)
  var RE_DERIVADO = /\b(POWER\s+SNATCH|POWER\s+CLEAN|SNATCH|CLEAN)\s+(?:HIGH\s+)?(?:DEADLIFT|DL|PULL|BALANCE|SHRUG|SEGMENT)/;
  var RE_BASE = /(?:SOBRE|RESPECTO\s+(?:A|AL|DE)|CONSIDERANDO|BASANDOTE\s+EN|BASANDOSE\s+EN|BASADO\s+EN|EN\s+BASE\s+A(?:L)?|DE\s+TU|SE\s+COGEN?\s+DE(?:L)?|SE\s+CALCULAN?\s+(?:SOBRE|DE(?:L)?))\s+(.+)/;

  /** Marcas del atleta en kilos: el RM VIGENTE (la marca más reciente, v0.36) de cada movimiento de «Mis marcas» + los 1RM. */
  function marcasKilos() {
    var m = {}, rm = (S.user && S.user.marcas) || {};
    (S.misMarcas || (S.data && S.data.misMarcas) || []).forEach(function (x) {   // ya vienen de la más reciente a la más antigua
      if (x.tipo !== 'Kilos' || x.rep) return;
      var v = parseFloat(String(x.valor).replace(',', '.')), k = nomMarca(x.marca);
      if (v > 0 && !(k in m)) m[k] = v;
    });
    Object.keys(rm).forEach(function (k) { var n = nomMarca(k); if (rm[k] > 0 && !(n in m)) m[n] = Number(rm[k]); });
    return m;
  }
  /** Fecha del RM vigente de un movimiento (para el título del %). */
  function fechaRm(mov) { var x = (S.misMarcas || []).filter(function (y) { return y.tipo === 'Kilos' && !y.rep && nomMarca(y.marca) === mov; })[0]; return x ? x.fecha : ''; }
  function reNombre(nom) { return new RegExp('(?:^|[^A-Z])' + nom.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+') + '(?![A-Z])'); }

  /** El movimiento que aparece en un texto (o null): marcas propias (la más larga primero), derivados, abreviaturas y los básicos. */
  function movimientoEn(texto, marcas) {
    marcas = marcas || marcasKilos();
    var n = enIngles(texto).replace(/\s+/g, ' ');
    var propias = Object.keys(marcas).filter(function (k) { return LEVANTAMIENTOS.indexOf(k) < 0; }).sort(function (a, b) { return b.length - a.length; });
    var d = n.match(RE_DERIVADO);
    if (d) return d[1].replace(/\s+/g, ' ');
    for (var i = 0; i < propias.length; i++) if (reNombre(propias[i]).test(n)) return propias[i];
    for (var j = 0; j < ALIAS_MOV.length; j++) if (ALIAS_MOV[j][0].test(n)) return ALIAS_MOV[j][1];
    return levantamiento(n);
  }
  /** Si el texto dice «sobre tu X» (o similar), el movimiento X; si no, null. */
  function baseExplicita(texto, marcas) {
    var m = norm(texto).replace(/\s+/g, ' ').match(RE_BASE);
    return m ? movimientoEn(m[1].replace(/^(?:TU|TUS|EL|LA|SU|LOS|DE)\s+/, ''), marcas) : null;
  }
  /** Base para toda una parte: una línea con «sobre tu X» sin cifras de % (p. ej. «*% SOBRE TU POWER CLEAN»). */
  function baseDeParte(texto, marcas) {
    var lin = String(texto || '').split('\n');
    for (var i = 0; i < lin.length; i++) {
      if (/\d\s*%/.test(lin[i])) continue;
      var b = baseExplicita(lin[i], marcas);
      if (b) return b;
    }
    return null;
  }
  /** Movimiento base de una línea. Prioridad: frase en la línea › frase en la parte › movimiento de la línea › de la parte › del bloque. */
  /** Movimiento base de una línea. Prioridad: elegido en el bloque (v0.36) › frase en la línea › complejo de la línea › frase en la parte › movimiento de la línea ›
   *  complejo de la parte › movimiento de la parte › complejo del bloque › movimiento del bloque. */
  function baseLinea(lineaTxt, ctx, marcas) {
    var mov = ctx.forzado || baseExplicita(lineaTxt, marcas) || limitante(lineaTxt, marcas) || ctx.baseParte || movimientoEn(lineaTxt, marcas) || ctx.limParte || ctx.parte || ctx.limBloque || ctx.bloque || null;
    if (ctx.desdePower && mov === 'SNATCH' && !ctx.forzado) mov = 'POWER SNATCH';
    return mov;
  }
  // ---------- v0.36 · complejos: el % va sobre el movimiento LIMITANTE (el de RM más bajo), como hacen los coaches ----------
  /** Movimientos de un complejo «A + B (+ C)» (o [] si no lo es). */
  function movsComplejo(texto, marcas) {
    var seg = enIngles(texto).split('+'), out = [];
    if (seg.length < 2) return out;
    seg.forEach(function (x) { var m = movimientoEn(x, marcas); if (m && out.indexOf(m) < 0) out.push(m); });
    return out.length >= 2 ? out : [];
  }
  /** En un complejo, el movimiento con marca de RM más bajo; null si no es un complejo o ninguno tiene marca. */
  function limitante(texto, marcas) {
    marcas = marcas || marcasKilos();
    var l = movsComplejo(texto, marcas).filter(function (m) { return marcas[m] > 0; });
    if (!l.length) return null;
    return l.reduce(function (a, b) { return marcas[b] < marcas[a] ? b : a; });
  }
  /** Primer complejo de una parte (etiqueta o líneas sin cifras de %). */
  function limiteDeParte(p, marcas) {
    var lin = [p.etiqueta || ''].concat(String(p.texto || '').split('\n').filter(function (l) { return !/\d\s*%/.test(l); }));
    for (var i = 0; i < lin.length; i++) { var m = limitante(lin[i], marcas); if (m) return m; }
    return null;
  }
  var RE_PCT = /(\d+(?:[.,]\d+)?(?:\s*%?\s*\/\s*\d+(?:[.,]\d+)?)*)\s*%/g;
  /** v0.36 · los % de Gabi en naranja; al lado, en rojo, el % que propone la IA (ctx.ia = { delta, aceptada, visible }). Fabrik manda: el texto no cambia, solo se añade. */
  function conKilos(lineaHtml, lineaTxt, ctx) {
    if (!/\d\s*%/.test(lineaTxt)) return lineaHtml;
    var marcas = ctx.marcas || marcasKilos(), mov = baseLinea(lineaTxt, ctx, marcas), rm = mov && marcas[mov], ia = ctx.ia && ctx.ia.delta && ctx.ia.visible ? ctx.ia : null;
    return lineaHtml.replace(RE_PCT, function (todo, nums) {
      var vals = nums.replace(/%/g, '').split('/').map(function (x) { return parseFloat(x.replace(',', '.')); });
      if (vals.some(function (x) { return !(x > 0 && x <= 150); })) return todo;
      var g = '<span class="pct-g' + (ia && ia.aceptada ? ' pct-off' : '') + '" title="% de Gabi (Fabrik)">' + todo + '</span>';
      var vIa = ia ? vals.map(function (x) { return Math.max(0, Math.round((x + ia.delta) * 2) / 2); }) : null;
      var r = ia ? '<span class="pct-ia" title="% que propone la IA (' + (ia.delta > 0 ? '+' : '') + fmtPct(ia.delta) + ' %)">' + vIa.map(fmtPct).join('/') + '%</span>' : '';
      if (!rm) return g + r;
      var usa = ia && ia.aceptada ? vIa : vals, kg = usa.map(function (x) { return Math.round(rm * x / 100 * 2) / 2; });
      return g + r + '<span class="kg' + (ia && ia.aceptada ? ' kg-ia' : '') + '" title="' + esc(cap(mov)) + ' ' + rm + ' kg">' + (enLb() ? kg.map(aLb).join('/') + ' lb' : kg.join('/') + ' kg') + '</span>';
    });
  }
  function fmtPct(x) { return String(Math.round(x * 10) / 10).replace('.', ','); }
  // ---------- unidades (kg / lb) y discos por lado ----------
  function enLb() { return leer('rte-unidad') === 'lb'; }
  function aLb(kg) { return Math.round(kg * 2.20462 / 5) * 5; }
  /** Discos por lado para una carga en kg (barra 20 kg) o en lb (barra 45 lb). */
  function discosLado(kg) {
    if (!(kg > 0)) return '';
    var lb = enLb(), total = lb ? aLb(kg) : kg, barra = lb ? 45 : 20, discos = lb ? [45, 35, 25, 10, 5, 2.5] : [25, 20, 15, 10, 5, 2.5, 1.25];
    var lado = (total - barra) / 2; if (lado <= 0) return 'solo barra (' + barra + ')';
    var out = [];
    discos.forEach(function (d) { while (lado >= d - 0.001) { out.push(d); lado -= d; } });
    return out.map(function (x) { return String(x).replace('.', ','); }).join(' + ') + ' por lado' + (lado > 0.01 ? ' (+' + String(Math.round(lado * 100) / 100).replace('.', ',') + ')' : '');
  }
  /** Carga de barra de una línea: % de tus RM o la carga escrita «(42,5/30)» (la primera es la tuya). */
  function cargaLinea(l, ctx) {
    var n = norm(l), marcas = marcasKilos();
    if (/\b(DB|DBS|KB|KBS|DUMBBELL|KETTLEBELL|SANDBAG|WALL ?BALL|MED ?BALL|SLAM)\b/.test(n)) return null;
    var pc = n.match(/(\d+(?:[.,]\d+)?)\s*%/);
    if (pc) { var mov = baseLinea(l, ctx || {}, marcas), rm = mov && marcas[mov]; return rm ? Math.round(rm * parseFloat(pc[1].replace(',', '.')) / 100 * 2) / 2 : null; }
    if (!/SNATCH|CLEAN|JERK|THRUSTER|DEADLIFT|SQUAT|PRESS|LUNGE|OVERHEAD|ROW\b/.test(n)) return null;
    var w = n.match(/\((\d+(?:[.,]\d+)?)\s*\/\s*\d+(?:[.,]\d+)?\)/);
    return w ? parseFloat(w[1].replace(',', '.')) : null;
  }
  function pizarra(texto, ctx) {
    var marcas = marcasKilos(), c = {};
    Object.keys(ctx || {}).forEach(function (k) { c[k] = ctx[k]; });
    c.marcas = marcas;
    c.baseParte = baseDeParte(texto, marcas) || c.baseBloque || null;
    return String(texto || '').split('\n').map(function (l) {
      return conKilos(conVideos(esc(l)), l, c);
    }).join('\n');
  }

  // ---------- servidor ----------
  var CARGAS = 0;
  function barraCarga(d) {
    CARGAS = Math.max(0, CARGAS + d);
    var el = document.getElementById('carga');
    if (!el) { el = document.createElement('div'); el.id = 'carga'; el.innerHTML = '<i></i>'; el.setAttribute('role', 'progressbar'); el.setAttribute('aria-label', 'Guardando'); document.body.appendChild(el); }
    el.classList.toggle('on', CARGAS > 0);
  }
  function api(cuerpo, reintento) {
    var u = auth.currentUser;
    if (!u) return Promise.reject(new Error('sin_sesion'));
    if (!reintento) ulAccion(cuerpo.action);
    if (cuerpo.action !== 'uso') usoVolcar();      // v0.35 · el uso contado viaja agrupado con la siguiente llamada
    var mostrar = !reintento && !/^(semana|inicio|marcas|videos|eventos|plantillas|wods|metas|cobertura|analisis|carrera_lista|chequeos|descuentos|webs|uso_log)$/.test(cuerpo.action);
    if (mostrar) barraCarga(1);
    var fin = function (x) { if (mostrar) barraCarga(-1); return x; }, mal = function (e) { if (mostrar) barraCarga(-1); throw e; };
    return apiSin(cuerpo, reintento, u).then(fin, mal);
  }
  function apiSin(cuerpo, reintento, u) {
    return u.getIdToken(!!reintento).then(function (tok) {
      cuerpo.idToken = tok; UL.tok = tok;
      return fetch(CFG.apiUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(cuerpo) });
    }).then(function (r) {
      return r.text().then(function (t) {
        try { return JSON.parse(t); }
        catch (e) { throw new Error('respuesta no válida del servidor (HTTP ' + r.status + '): ' + t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160)); }
      });
    }).then(function (res) {
      if (!res.ok && res.error === 'sesion_caducada' && !reintento) return api(cuerpo, true);
      return res;
    });
  }

  // =====================================================================
  //  ROAD TO ELITE · carga de datos: Fabrik (solo lectura) + APP · PLAN + APP · REGISTRO + marcas
  // =====================================================================
  var DIAS7 = ['LUNES', 'MARTES', 'MIERCOLES', 'JUEVES', 'VIERNES', 'SABADO', 'DOMINGO'];
  function sumarDias(iso, n) { var dt = new Date(iso + 'T12:00:00Z'); dt.setUTCDate(dt.getUTCDate() + n); return dt.toISOString().slice(0, 10); }
  function aIso(txt) {
    var s = String(txt || '').trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
    var m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
    if (!m) return '';
    var y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
    return y + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  }
  function aTxt(iso) { return iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : ''; }

  /** Ciclo de Fabrik para un lunes cualquiera (aunque esa semana aún no esté subida). */
  function cicloPara(c, lunes) {
    if (!c || !c.fases) return null;
    var out = { fases: c.fases, actual: -1, semana: null };
    c.fases.forEach(function (f, i) {
      if (f.inicio && f.fin && lunes >= f.inicio && lunes <= f.fin) { out.actual = i; out.semana = Math.floor((Date.parse(lunes) - Date.parse(f.inicio)) / 864e5 / 7) + 1; }
    });
    return out;
  }

  /** Marcas de la hoja → formato de la app de Gabi ({marca, tipo, valor, fecha}) + 1RM por levantamiento. */
  var UNIDAD_TIPO = { kg: 'Kilos', 'min:seg': 'Tiempo', reps: 'Reps', cal: 'Calorías', m: 'Distancia', km: 'Distancia', w: 'Kilos' };
  var TIPO_UNIDAD = { Kilos: 'kg', Tiempo: 'min:seg', Reps: 'reps', 'Calorías': 'cal', Distancia: 'm' };
  // v0.33.2 · el tipo manda cuando falta la unidad (marcas que vienen de la app de Gabi o del importador: UNIDAD vacía → antes un tiempo salía como «kg»);
  //   3RM/5RM son marcas aparte («SNATCH 3RM»): no cuentan como 1RM ni para los % de Fabrik; nombres con espacios sobrantes se unifican.
  var TIPO_NOMBRE = { KILOS: 'Kilos', '1RM': 'Kilos', TIEMPO: 'Tiempo', REPS: 'Reps', DISTANCIA: 'Distancia', CALORIAS: 'Calorías' };
  // v0.36 · RM VIGENTE = LA MARCA MÁS RECIENTE de cada movimiento (BIBLIA §1), no la más alta: por fecha y, a igualdad de fecha, la última fila.
  //   · Las copias del perfil ATLETAS («sin fecha de logro») y las filas sin fecha quedan por debajo de cualquier marca fechada.
  //   · Una marca aún en la cola sin conexión (sin fila) cuenta como la última. Nombres unificados (SQUAT SNATCH = SNATCH…), igual que el servidor.
  //   · Cada lista nueva de marcas se guarda también en la copia local (rte-cache): antes la copia se quedaba con las marcas viejas.
  var ALIAS_MARCA = [[/^(?:SQUAT|FULL)\s+SNATCH$/, 'SNATCH'], [/^(?:SQUAT|FULL)\s+CLEAN$/, 'CLEAN'], [/^(?:C\s*&\s*J|C\s*Y\s*J|CLEAN\s+AND\s+JERK|CLEAN\s+Y\s+JERK)$/, 'CLEAN & JERK'],
    [/^ARRANCADA$/, 'SNATCH'], [/^CARGADA$/, 'CLEAN'], [/^(?:JERK PARTIDO|ENVION PARTIDO)$/, 'SPLIT JERK']];
  function nomMarca(s) { var n = norm(s).replace(/\s+/g, ' ').trim(); for (var i = 0; i < ALIAS_MARCA.length; i++) if (ALIAS_MARCA[i][0].test(n)) return ALIAS_MARCA[i][1]; return n; }
  function prepararMarcas(filas) {
    S.marcasFilas = filas || [];
    S.misMarcas = (filas || []).filter(function (r) { return r.MOVIMIENTO && r.VALOR; }).map(function (r) {
      var u = String(r.UNIDAD || '').toLowerCase(), t = norm(r.TIPO).replace(/\s/g, ''), rep = /^[35]RM$/.test(t), nom = String(r.MOVIMIENTO).toUpperCase().replace(/\s+/g, ' ').trim(), al = nomMarca(nom);
      if (al !== norm(nom)) nom = al;   // alias (SQUAT SNATCH → SNATCH); si no, el nombre tal cual (con sus tildes)
      var f = aIso(r.FECHA) || '';
      return { marca: nom + (rep ? ' ' + t : ''), tipo: UNIDAD_TIPO[u] || TIPO_NOMBRE[t] || (rep ? 'Kilos' : r.TIPO === 'Tiempo' ? 'Tiempo' : 'Kilos'), valor: String(r.VALOR), rep: rep,
        fecha: f, conFecha: !!f && !/SIN FECHA DE LOGRO/.test(norm(r.NOTAS)), notas: r.NOTAS || '', fuente: r.FUENTE || '', fila: r._fila, raw: { FECHA: r.FECHA, MOVIMIENTO: r.MOVIMIENTO, VALOR: r.VALOR } };
    }).sort(ordenMarcas);
    var rm = {};
    S.misMarcas.forEach(function (x) {   // ordenadas de la más reciente a la más antigua: la primera de cada movimiento es la vigente
      if (x.tipo !== 'Kilos' || x.rep || LEVANTAMIENTOS.indexOf(x.marca) < 0 || x.marca in rm) return;
      var v = parseFloat(String(x.valor).replace(',', '.'));
      if (v > 0) rm[x.marca] = v;
    });
    S.user = S.user || { marcas: {} };
    S.user.marcas = rm;
    if (S.data) S.data.misMarcas = S.misMarcas;
    S.pctIA = {}; S.pctIAPedido = {};   // los % de la IA dependen de las marcas: se recalculan
    if (filas) guardarCacheDif();   // v0.46 · diferido (antes: leer + escribir toda la copia local en cada lista de marcas)
  }
  /** Más reciente primero: fechada antes que sin fecha › fecha › fila (sin fila = en cola = la última). */
  function ordenMarcas(a, b) {
    if (a.conFecha !== b.conFecha) return a.conFecha ? -1 : 1;
    if (a.fecha !== b.fecha) return a.fecha < b.fecha ? 1 : -1;
    var fa = a.fila == null ? 1e9 : a.fila, fb = b.fila == null ? 1e9 : b.fila;
    return fb - fa;
  }

  /**
   * Une Fabrik, el plan y lo registrado en la estructura de días que pinta la app (lunes → domingo).
   * APP · PLAN manda: una fila ORIGEN=FABRIK con FABRIK_REF «LUNES» coloca ese día entero y «LUNES·2» solo el bloque 2
   * (fecha, turno y orden de la fila), y además aporta su «por qué», ciencia e interferencias. Sin fila, cada día de Fabrik va a su fecha.
   * Estados: SUSTITUIDO no se pinta · NO HACER se pinta tachado · PROPUESTA / PROPUESTA · NO HACER se ven como propuesta.
   */
  function refFabrik(r) { var m = norm(r.FABRIK_REF || r['FABRIK_DÍA'] || '').replace(/\s+/g, ' ').trim().match(/^([A-Z]+)(?:\s*[·.:\- ]\s*(\d+))?$/); return m ? { dia: m[1], n: m[2] ? Number(m[2]) : null } : null; }
  /** v0.49.8 · Pablo 10/12: el feedback solo se pide en bloques de estímulos SS o S (nunca en warm-ups ni en la capa A). */
  function pideFb(b) {
    if (b.tierFb != null) return /^(SS|S)$/.test(b.tierFb);
    return !/WARM[- ]?UP|CALENTAMIENTO|ACTIVACI/i.test(String(b.titulo || b.bloque || '')) && !/MOVILIDAD/i.test(String(b.origen || ''));
  }
  function infoPlan(b, r) {
    if (!r) return b;
    b.porque = r['POR QUÉ (cursiva)'] || b.porque || ''; b.ciencia = r['CIENCIA (técnica · fisiología · biología)'] || b.ciencia || '';
    // v0.50 · la ficha de ciencia (44_ciencia_bloques) trae «Fuentes:» al final: se separan en enlaces para la ventana de la sesión
    (function () { var k = b.ciencia.indexOf('\nFuentes:'); if (k < 0) return; var fl = b.ciencia.slice(k + 9).split('\n'); b.ciencia = b.ciencia.slice(0, k).trim();
      b.cienciaFuentes = fl.map(function (l) { l = l.trim(); if (!l) return null; var u = (l.match(/https?:\/\/\S+/) || [''])[0]; return { cita: l.replace(u, '').trim(), url: u }; }).filter(Boolean); })();
    b.interf = r.INTERFERENCIAS || b.interf || ''; b.estado = r.ESTADO || ''; b.cambio = r.CAMBIO_ID || ''; b.filaPlan = r._fila;
    if (r.ID) b.idPlan = r.ID;
    b.alternativas = r.ALTERNATIVAS || ''; b.editado = /editado/.test(r.GENERADO || '');
    b.tierFb = r._tier != null ? String(r._tier) : null;   // v0.49.8 · SS / S / A / '' (warm-up): solo SS y S piden feedback
    b.notaP = r.NOTA || '';   // v0.49 · nota de Pablo en el bloque (columna NOTA de APP · PLAN); b.nota es la del coach
    return b;
  }
  /** v0.40 · bloques EXTRA: separa la pizarra (líneas «1)», «a)» o «- ») de lo explicativo («Registra: …», introducciones, notas tras los ejercicios).
   *  No cambia ni una palabra: solo decide qué se ve (pizarra) y qué va al desplegable «Por qué y ciencia». Sin líneas de ejercicio, todo queda a la vista. */
  var RE_EJ = /^\s*(?:\d{1,2}|[A-Za-z])\)\s|^\s*[-–•]\s+\S/;
  var RE_EXPL = /^\s*(?:registra|nota|notas|antes de|despu[eé]s de|sustituye|por qu[eé]|ojo|importante|objetivo|recuerda|tip|ciencia)\b/i;
  function partirExtra(texto) {
    var lin = String(texto || '').split('\n'), idx = [];
    lin.forEach(function (l, i) { if (RE_EJ.test(l)) idx.push(i); });
    if (!idx.length) return { main: String(texto || ''), explic: '' };
    var ult = idx[idx.length - 1], main = [], ex = [];
    lin.forEach(function (l, i) {
      var t = l.trim();
      if (!t) { (i < ult && main.length ? main : ex).push(l); return; }
      if (RE_EJ.test(l)) main.push(l);
      else if (RE_EXPL.test(l) || i > ult || t.length > 70 || /[.:]$/.test(t) && t.length > 40) ex.push(l);
      else main.push(l);
    });
    var lim = function (a) { return a.join('\n').replace(/^\s*\n+|\n\s*$/g, '').replace(/\n{3,}/g, '\n\n'); };
    return { main: lim(main), explic: lim(ex) };
  }
  /** v0.11 · Bloque de Fabrik editado por ti (Sheet o app): manda tu versión. Las cabeceras «A · …» vuelven a ser apartados. */
  var RE_PREP = /RANGO|MOVILIDAD|MOBILITY|ACTIVACI|ACTIVATION|WARM|CALENTAMIENTO|LOADING PROGRESSION|PROGRESION DE CARGAS|APROXIMACI/;
  function partesDeTexto(txt) {
    var partes = [], p = null;
    String(txt || '').split('\n').forEach(function (l) {
      var m = l.match(/^\s*([A-Z](?:\.\d)?)\s*·\s*(.+)$/);
      if (m) { p = { etiqueta: m[1] + ' · ' + m[2].trim(), tipo: RE_PREP.test(norm(m[2])) ? 'prep' : 'main', lineas: [] }; partes.push(p); return; }
      if (/^\s*ADAPTACIONES\s*:?\s*$/i.test(l)) { p = { etiqueta: 'Adaptaciones', tipo: 'adapt', lineas: [] }; partes.push(p); return; }
      if (!p) { p = { etiqueta: '', tipo: 'main', lineas: [] }; partes.push(p); }
      p.lineas.push(l);
    });
    return partes.map(function (x) { return { etiqueta: x.etiqueta, tipo: x.tipo, texto: x.lineas.join('\n').replace(/^\s*\n+|\s+$/g, '') }; }).filter(function (x) { return x.texto || x.etiqueta; });
  }
  /** v0.14 · Reestructurar: la semana adaptada por defecto y la original para el selector «Original | Adaptada». */
  function construirDatos(sem) {
    var d = construirDatos0(sem);
    d.rev = (sem && sem._rev) || '';   // v0.44 · revisión de los datos (Sheet o app) con la que se montó
    d.activacion = (sem && sem.activacion) || {}; d.feedbackAyer = (sem && sem.feedbackAyer) || []; d.inicio = (sem && sem.inicio) || null; d.sueno = (sem && sem.sueno) || {};   // v0.29 · activación 6–8′ por turno · feedback de los extras de ayer
    return d;
  }
  function construirDatos0(sem) {
    var re = (sem && sem.plan || []).filter(function (r) { return r.REESTRUCTURA; });
    if (!re.length) return construirDatosBase(sem);
    var ocultos = {}; re.forEach(function (r) { if (norm(r.ESTADO) === 'SUSTITUIDO' && norm(r.ORIGEN) === 'FABRIK') { var f = refFabrik(r); if (f) ocultos[f.dia + '·' + f.n] = 1; } });
    var orig = Object.assign({}, sem, { plan: sem.plan.filter(function (r) { return !(r.REESTRUCTURA && norm(r.ESTADO) !== 'SUSTITUIDO'); }).map(function (r) { return r.REESTRUCTURA ? Object.assign({}, r, { ESTADO: r['ESTADO PREVIO'] || 'PROGRAMADO' }) : r; }) });
    var d = construirDatosBase(Object.assign({}, sem, { _ocultos: ocultos }));
    d.diasOrig = construirDatosBase(orig).dias; d.reest = sem.reest || [];
    d.diasCambiados = {}; re.forEach(function (r) { d.diasCambiados[aIso(r.FECHA)] = 1; });
    return d;
  }
  // v0.31.2 · ORDEN llega con coma decimal (libro en es_ES: «50,5») → Number() daba NaN y el bloque se pintaba fuera de sitio
  function ordenNum(v) { var n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isNaN(n) ? 0 : n; }
  /** v0.31.2 · «lo último manda»: de dos filas con el mismo ID (o la misma referencia de Fabrik) vale la modificada más tarde. */
  function selloAct(r) { var m = String(r.ACTUALIZADO || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/); return m ? m[3] + ('0' + m[2]).slice(-2) + ('0' + m[1]).slice(-2) + ('0' + (m[4] || 0)).slice(-2) + (m[5] || '00') : ''; }
  function masNueva(a, b) { if (!a) return true; var sa = selloAct(a), sb = selloAct(b); return sb !== sa ? sb > sa : (b._fila || 0) > (a._fila || 0); }
  function construirDatosBase(sem) {
    var fab = sem.fabrik, porNombre = {}, plan0 = (sem.plan || []).filter(function (r) { return norm(r.ESTADO) !== 'SUSTITUIDO' && norm(r.ESTADO) !== 'SIN HUECO'; });
    var vig = {}; plan0.forEach(function (r) { if (r.ID && masNueva(vig[r.ID], r)) vig[r.ID] = r; });
    var plan = plan0.filter(function (r) { return !r.ID || vig[r.ID] === r; });   // v0.31.2 · una sola fila por ID (la vigente)
    if (fab) { fab.dias.forEach(function (fd) { porNombre[fd.nombre] = fd; }); S.ciclo = fab.ciclo; guardar('rte-ciclo', fab.ciclo); }
    var dias = DIAS7.map(function (nom, i) { return { nombre: nom, iso: sumarDias(sem.lunes, i), foco: [], bloques: [], rpe: null, notasDia: [] }; });
    var porIso = {}; dias.forEach(function (x) { porIso[x.iso] = x; });
    var refDia = {}, refBloque = {};
    // v0.44 · un bloque de Fabrik de OTRA semana movido aquí (p. ej. un pendiente: «VIERNES·2 (pendiente 23/11)») no es de la Fabrik de esta semana:
    //   antes no salía (su referencia no se leía) o tapaba al bloque con la misma referencia. Ahora se pinta solo, con su propio contenido.
    var ajeno = function (r) { var m = String(r.ID || '').match(/^F(\d{2})(\d{2})(\d{2})-/); return norm(r.ORIGEN) === 'FABRIK' && (!refFabrik(r) || (m && '20' + m[1] + '-' + m[2] + '-' + m[3] !== sem.lunes)); };
    plan.forEach(function (r) {
      if (norm(r.ORIGEN) !== 'FABRIK' || ajeno(r)) return;
      var f = refFabrik(r); if (!f) return;
      if (f.n == null) { if (masNueva(refDia[f.dia], r)) refDia[f.dia] = r; } else if (masNueva(refBloque[f.dia + '·' + f.n], r)) refBloque[f.dia + '·' + f.n] = r;   // v0.31.2 · la más reciente
    });
    function datosDia(dia, fd, nota) {
      if (dia.fabrik && dia.fabrik !== fd.nombre) return;
      dia.fabrik = fd.nombre; dia.foco = fd.foco || []; dia.rpe = dia.rpe || fd.rpe; dia.notasDia = fd.notasDia || [];
      dia.variantesNombres = fd.variantesNombres; dia.variantesExtra = fd.variantesExtra;
      if (nota) dia.notaPlan = nota;
    }
    if (fab) fab.dias.forEach(function (fd) {
      var rd = refDia[fd.nombre], destino = rd ? porIso[aIso(rd.FECHA)] : porIso[fd.iso];
      fd.bloques.forEach(function (b, k) {
        if (sem._ocultos && sem._ocultos[fd.nombre + '·' + b.n]) return;   // reestructurado: va su versión adaptada
        var rb = refBloque[fd.nombre + '·' + b.n], d2 = rb ? porIso[aIso(rb.FECHA)] : destino;
        if (!d2) return;
        var r = rb || rd;
        if (rb && /editado/.test(rb.GENERADO || '') && rb.CONTENIDO) b = Object.assign({}, b, { titulo: rb['TÍTULO'] || b.titulo, partes: partesDeTexto(rb.CONTENIDO) });
        b.turno = r && norm(r.TURNO) === 'AM' ? 'AM' : 'PM';
        b.orden = rb && rb.ORDEN !== '' ? ordenNum(rb.ORDEN) : (rd && rd.ORDEN !== '' ? ordenNum(rd.ORDEN) + k / 100 : 50 + k / 100);   // v0.31.2
        b.fabrikDia = fd.nombre;
        infoPlan(b, r);
        if (rd && !rb) { b.porque = b.porque || ''; }
        if (rb && !/editado/.test(rb.GENERADO || '') && rb['TÍTULO'] && norm(rb['TÍTULO']).replace(/\W+/g, '') !== norm(b.titulo).replace(/\W+/g, '')) b.refCambio = rb['TÍTULO'];
        d2.bloques.push(b);
        datosDia(d2, fd, rd && !rb ? rd.CONTENIDO : '');
      });
    });
    plan.forEach(function (r, k) {
      if (norm(r.ORIGEN) === 'FABRIK' && !ajeno(r)) return;
      var dd = porIso[aIso(r.FECHA)];
      if (!dd) return;
      if (norm(r.ORIGEN) === 'FABRIK') {   // v0.44 · Fabrik de otra semana: su texto, como bloque propio (se registra con su ID)
        dd.bloques.push(infoPlan({ n: 'F' + (k + 1), titulo: r['TÍTULO'] || r.BLOQUE || 'FABRIK', partes: partesDeTexto(r.CONTENIDO), extra: true, fabrikAjeno: true, origen: 'FABRIK', turno: norm(r.TURNO) === 'AM' ? 'AM' : 'PM',
          orden: ordenNum(r.ORDEN), intensidad: r.INTENSIDAD || '', min: r.MIN || '', codigos: r['CÓDIGOS'] || '', id: r.ID || ('X-' + r._fila) }, r));
        return;
      }
      var pe = partirExtra(r.CONTENIDO);
      dd.bloques.push(infoPlan({ n: 'E' + (k + 1), titulo: r['TÍTULO'] || r.BLOQUE || 'EXTRA', partes: [{ etiqueta: '', tipo: 'main', texto: pe.main }], explic: pe.explic,
        extra: true, origen: r.ORIGEN || 'EXTRA', turno: norm(r.TURNO) === 'AM' ? 'AM' : 'PM', orden: ordenNum(r.ORDEN), intensidad: r.INTENSIDAD || '', min: r.MIN || '',
        codigos: r['CÓDIGOS'] || '', id: r.ID || ('X-' + r._fila) }, r));
    });
    var clave = sem.clave || {};
    dias.forEach(function (dd) {
      dd.bloques.forEach(function (b) { var idc = b.extra ? b.id : b.idPlan; if (idc && clave[idc]) b.clave = clave[idc]; });
      dd.combustible = (sem.combustible || {})[dd.iso] || null;
      dd.bloques.sort(function (a, b) { return (a.turno === 'AM' ? 0 : 1) - (b.turno === 'AM' ? 0 : 1) || a.orden - b.orden; });
      var activos = dd.bloques.filter(function (b) { return !/^PROPUESTA$/.test(norm(b.estado)); });
      dd.doble = activos.some(function (b) { return b.turno === 'AM'; }) && activos.some(function (b) { return b.turno === 'PM'; });
      dd.eventos = (sem.eventos || []).filter(function (e) { var i = aIso(e.INICIO), f = aIso(e.FIN) || i; return i && dd.iso >= i && dd.iso <= f; });
      // Días «antes» (bajar volumen) y «después» (recuperación) de cada evento: solo se señalan, no cambian el plan ni las metas.
      dd.fases = [];
      (sem.eventos || []).forEach(function (e) {
        var i = aIso(e.INICIO), f = aIso(e.FIN) || i, an = +e['ANTES (días bajar volumen)'] || 0, de = +e['DESPUÉS (días recuperación)'] || 0;
        if (!i) return;
        if (an && dd.iso < i && dd.iso >= sumarDias(i, -an)) { var n = Math.round((Date.parse(i) - Date.parse(dd.iso)) / 864e5); dd.fases.push({ tipo: 'Bajar volumen', txt: n + (n > 1 ? ' días' : ' día') + ' para ' + e.EVENTO + '. Calidad sí, volumen y fatiga accesoria no.' }); }
        if (de && dd.iso > f && dd.iso <= sumarDias(f, de)) dd.fases.push({ tipo: 'Recuperación', txt: 'Tras ' + e.EVENTO + ': suave, movilidad y Z2 corta.' });
      });
    });
    var propuestas = {};
    (sem.plan || []).forEach(function (r) { if (/^PROPUESTA/.test(norm(r.ESTADO)) && r.CAMBIO_ID) (propuestas[r.CAMBIO_ID] = propuestas[r.CAMBIO_ID] || []).push(r); });
    return { semana: sem.lunes, hoy: sem.hoy, ciclo: fab ? fab.ciclo : cicloPara(S.ciclo || leer('rte-ciclo'), sem.lunes), dias: dias,
      erratas: sem.erratasFabrik || [], registro: sem.registro || [], plan: sem.plan || [], borrador: plan.some(function (r) { return norm(r.ESTADO) === 'BORRADOR'; }),
      misMarcas: S.misMarcas || [], hayFabrik: !!fab, eventos: sem.eventos || [], conf: sem.conf, confSiguiente: sem.confSiguiente,
      pendientes: sem.pendientes || [], cambios: sem.cambios || [], propuestas: propuestas, carrera: sem.carrera || [], metas: sem.metas || null, chequeos: sem.chequeos || [], op: sem.op || null, push: !!sem.push, fabrikCambios: sem.fabrikCambios || [],
      refuerzos: sem.refuerzos || [], refuerzosSig: sem.refuerzosSig || [], notasBloque: sem.notasBloque || [], notasSesion: sem.notasSesion || [], grabacion: sem.grabacion || {}, avisosVistos: sem.avisosVistos || [],
      fabrikCargado: !!sem.fabrikCargado, porAprobar: sem.eventosPorAprobar || [], enduranceManana: !!sem.enduranceManana,
      sinHueco: (sem.plan || []).filter(function (r) { return norm(r.ESTADO) === 'SIN HUECO'; }), extrasTxt: sem.extras || '', extrasParcial: sem.extrasParcial || null, videosVer: sem.videosVer || '', competisPreguntas: sem.competisPreguntas || [], fabrikDias: sem.fabrikDias || [], rpeEst: fab ? fab.dias.reduce(function (o, fd) { if (fd.rpeEstimado) o[fd.nombre] = 1; return o; }, {}) : {} };
  }
  /** Aplica la respuesta del servidor (acciones que devuelven la semana) sin perder el día abierto. */
  // v0.31.2 · verDatos cuenta las semanas aplicadas desde respuestas de cambios: ver cargar()
  function aplicarSemana(sem) {
    if (!sem) return;
    S.verDatos = (S.verDatos || 0) + 1; var dia = S.dia; S.cobertura = null; S.cicloCar = null;
    CS.t = Date.now(); csGuardar(sem);                 // v0.46 · la caché de la semana se actualiza con lo que devuelve el servidor
    S.data = construirDatos(clonar(sem)); S.dia = dia; guardarCacheDif();
  }

  // ---------- sin conexión: copia de cada semana en el móvil y cola de lo que guardas ----------
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function hoyLocal() { var t = new Date(); return t.getFullYear() + '-' + pad2(t.getMonth() + 1) + '-' + pad2(t.getDate()); }
  function lunesIso(iso) { var dow = new Date(iso + 'T12:00:00Z').getUTCDay(); return sumarDias(iso, -((dow + 6) % 7)); }
  // =====================================================================
  //  v0.46 · CACHÉ POR SEMANA (memoria + IndexedDB, clave = lunes ISO). Antes: cada cambio de semana esperaba al Apps Script (2–3 s) y pintaba varias veces.
  //  Ahora se pinta al instante lo guardado y, si ya no está «fresco», se revalida en segundo plano (con «version»: si no cambió nada, el servidor
  //  contesta {sinCambios:true} y no se repinta). Registro: { lunes, t, rev, hoyServ, sem, foco, ciclo, sucio, tam }.
  //  Se limpia solo: semanas de hace > 3 o de > 2 por delante, y tope de tamaño (por semana y total).
  // =====================================================================
  var CS_TTL_ACTUAL = 10 * 60e3, CS_TTL_OTRAS = 30 * 60e3, CS_ATRAS = 3, CS_ADELANTE = 2, CS_MAX_TOTAL = 6e6, CS_MAX_UNO = 2e6;
  var CS = { mem: {}, db: null, dbP: null, esc: {}, t: 0, lim: 0 };
  function clonar(o) { try { if (typeof structuredClone === 'function') return structuredClone(o); } catch (e) {} return JSON.parse(JSON.stringify(o)); }
  function enReposo(f, ms) { if (window.requestIdleCallback) requestIdleCallback(f, { timeout: ms || 3000 }); else setTimeout(f, 200); }
  function noteRev(r) { r = String(r || ''); if (r && (!S.revSrv || (+r || 0) > (+S.revSrv || 0))) S.revSrv = r; }
  function csAbrir() {
    if (CS.dbP) return CS.dbP;
    CS.dbP = new Promise(function (res) {
      try {
        if (!window.indexedDB) return res(null);
        var rq = indexedDB.open('rte-semanas', 1);
        rq.onupgradeneeded = function () { try { rq.result.createObjectStore('sem', { keyPath: 'lunes' }); } catch (e) {} };
        rq.onsuccess = function () { CS.db = rq.result; CS.db.onclose = function () { CS.db = null; CS.dbP = null; }; res(CS.db); };
        rq.onerror = rq.onblocked = function () { res(null); };
      } catch (e) { res(null); }
    });
    return CS.dbP;
  }
  /** Una transacción sobre el almacén: f(store) devuelve la petición; resuelve con su resultado (o null si IndexedDB no está o falla → solo memoria). */
  function csTx(modo, f) {
    return csAbrir().then(function (db) {
      if (!db) return null;
      return new Promise(function (res) {
        try { var tx = db.transaction('sem', modo), rq = f(tx.objectStore('sem')); tx.oncomplete = function () { res(rq && rq.result !== undefined ? rq.result : true); }; tx.onerror = tx.onabort = function () { res(null); }; }
        catch (e) { res(null); }
      });
    }).catch(function () { return null; });
  }
  function csMem(lunes) { return CS.mem[lunes] || null; }
  function csLeer(lunes) {
    if (CS.mem[lunes]) return Promise.resolve(CS.mem[lunes]);
    return csTx('readonly', function (st) { return st.get(lunes); }).then(function (r) {
      if (r && r !== true && r.sem) { if (!CS.mem[lunes]) CS.mem[lunes] = r; return CS.mem[lunes]; }
      return null;
    });
  }
  /** ¿Se puede pintar sin pedir nada? Semana actual 10 min, el resto 30; nunca si hay cambios propios sin confirmar o si la revisión del servidor ya es otra. */
  function csFresca(r) {
    if (!r || r.sucio) return false;
    var ttl = r.lunes === lunesIso(hoyLocal()) ? CS_TTL_ACTUAL : CS_TTL_OTRAS;
    return Date.now() - r.t < ttl && r.t >= CS.t && (!S.revSrv || !r.rev || r.rev === S.revSrv);
  }
  /** Guarda la semana tal como la manda el servidor (sin tocar: quien la pinta usa una copia). */
  function csGuardar(sem) {
    if (!sem || !sem.lunes) return null;
    var rev = String(sem._rev || ''), ant = CS.mem[sem.lunes];
    var r = { lunes: sem.lunes, t: Date.now(), rev: rev, hoyServ: sem.hoy || '', sem: sem, sucio: false, ciclo: (sem.fabrik && sem.fabrik.ciclo) || null,
      foco: ant && ant.foco && ant.foco.rev === rev ? ant.foco : null };
    CS.mem[sem.lunes] = r; noteRev(rev); csPersistir(sem.lunes);
    return r;
  }
  function csPersistir(lunes) {
    if (CS.esc[lunes]) return;
    CS.esc[lunes] = setTimeout(function () {
      delete CS.esc[lunes];
      enReposo(function () {
        var r = CS.mem[lunes]; if (!r) return;
        var txt = ''; try { txt = JSON.stringify(r.sem); } catch (e) { return; }
        r.tam = txt.length + (r.foco ? JSON.stringify(r.foco).length : 0);
        if (r.tam > CS_MAX_UNO) return;                                    // tope por semana: no se guarda (se pide siempre)
        csTx('readwrite', function (st) { return st.put(r); }).then(function () { csLimpiar(); });
        if (lunes === lunesIso(hoyLocal())) guardarSeguro('rte-sem-' + lunes, { t: r.t, rev: r.rev, hoyServ: r.hoyServ, sem: r.sem, foco: r.foco || null });   // copia síncrona SOLO de la semana actual: arranque instantáneo
      });
    }, 600);
  }
  /** Limpieza automática: fuera de [-3, +2] semanas, y si el total pasa del tope se borran las más lejanas a la actual. Como mucho cada 5 min. */
  function csLimpiar(forzar) {
    if (!forzar && Date.now() - CS.lim < 300000) return;
    CS.lim = Date.now();
    var h = lunesIso(hoyLocal()), min = sumarDias(h, -7 * CS_ATRAS), max = sumarDias(h, 7 * CS_ADELANTE);
    Object.keys(CS.mem).forEach(function (l) { if (l < min || l > max) delete CS.mem[l]; });
    try { Object.keys(localStorage).forEach(function (k) { if (/^rte-sem-\d/.test(k) && k !== 'rte-sem-' + h) localStorage.removeItem(k); }); localStorage.removeItem('rte-semidx'); } catch (e) {}
    csTx('readonly', function (st) { return st.getAll(); }).then(function (todos) {
      if (!Array.isArray(todos)) return;
      var fuera = todos.filter(function (r) { return r.lunes < min || r.lunes > max; }).map(function (r) { return r.lunes; });
      var dentro = todos.filter(function (r) { return fuera.indexOf(r.lunes) < 0; }).sort(function (a, b) { return Math.abs(Date.parse(b.lunes) - Date.parse(h)) - Math.abs(Date.parse(a.lunes) - Date.parse(h)); });
      var total = dentro.reduce(function (a, r) { return a + (r.tam || 0); }, 0);
      while (total > CS_MAX_TOTAL && dentro.length > 1) { var x = dentro.shift(); total -= x.tam || 0; fuera.push(x.lunes); delete CS.mem[x.lunes]; }
      if (fuera.length) csTx('readwrite', function (st) { fuera.forEach(function (l) { st.delete(l); }); return null; });
    });
  }
  /** Lo pintado de forma optimista (registro, carrera, chequeo…) pasa a la caché de la semana abierta; queda «sucia» hasta que el servidor confirme y se revalide. */
  var CS_CAMPOS = ['registro', 'carrera', 'chequeos', 'notasBloque', 'notasSesion', 'pendientes', 'sueno', 'feedbackAyer', 'avisosVistos', 'plan'];   // v0.49 · «plan»: las notas por bloque pintadas ya
  function csSincronizar() {
    var d = S.data, r = d && CS.mem[d.semana]; if (!r) return;
    CS_CAMPOS.forEach(function (k) { if (d[k] !== undefined) r.sem[k] = d[k]; });
    r.sucio = true; CS.t = Date.now(); csPersistir(d.semana);
  }
  /** Copia de arranque en localStorage (config + marcas); la semana actual va aparte (rte-sem-<lunes>). Diferido: nunca en medio de un pintado. */
  var CACHE_T = 0;
  function guardarCacheDif() {
    if (CACHE_T) return;
    CACHE_T = setTimeout(function () { CACHE_T = 0; var c0 = leer('rte-cache') || {}; guardar('rte-cache', { config: S.config || c0.config || null, marcas: S.marcasFilas || c0.marcas || null }); }, 400);
  }
  /** Semana guardada de forma síncrona en localStorage (solo la actual): para pintar en el arranque antes de que Firebase confirme quién eres. */
  function semanaLocal(lunes) {
    var c = leer('rte-sem-' + lunes); if (!c || !c.sem) return null;
    if (!CS.mem[lunes]) CS.mem[lunes] = { lunes: lunes, t: c.t || 0, rev: String(c.rev || c.sem._rev || ''), hoyServ: c.hoyServ || c.sem.hoy || '', sem: c.sem, sucio: false, foco: c.foco || null, ciclo: null };
    return CS.mem[lunes];
  }
  function conHoyLocal(sem) { var h = hoyLocal(); if (!sem.hoy || h > sem.hoy) sem.hoy = h; return sem; }
  function horaCorta(t) { var d = new Date(t); return d.getDate() + '/' + (d.getMonth() + 1) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
  /** Pinta una semana guardada (sin conexión o mientras llega la versión nueva). */
  function pintarRec(r, aviso) {
    var dia = S.data && S.data.semana === r.lunes ? S.dia : null;
    S.data = construirDatos(conHoyLocal(clonar(r.sem)));
    S.dia = dia == null ? diaInicial() : dia;
    S.aviso = aviso ? aviso + ' · copia del ' + horaCorta(r.t) : '';
    focoDeRec(r);
    render();
  }
  /** Copia guardada de esa semana (memoria › IndexedDB › localStorage) → pintarRec; si no hay, false. */
  function pintarCopia(lunes, aviso) {
    var r = csMem(lunes) || semanaLocal(lunes);
    if (r) { pintarRec(r, aviso); return Promise.resolve(true); }
    return csLeer(lunes).then(function (r2) { if (!r2) return false; pintarRec(r2, aviso); return true; });
  }
  function esFalloRed(e) { return !navigator.onLine || /Failed to fetch|NetworkError|Load failed|network|internet/i.test(String(e && e.message || e)); }
  /** Guardar con red si hay; sin red, a la cola (se envía sola al volver la conexión). */
  function uid() { return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10); }
  /** Guarda en el navegador; si la memoria está llena, borra copias de semanas antiguas y lo reintenta. */
  function guardarSeguro(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) {}
    var actual = lunesIso(hoyLocal());
    try { Object.keys(localStorage).forEach(function (k) { if (/^rte-sem-\d/.test(k) && k !== 'rte-sem-' + actual) localStorage.removeItem(k); }); } catch (x) {}
    try { localStorage.removeItem('rte-videos'); localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; }
  }
  /**
   * Guardar con red si hay; sin red, a la cola. Cada operación lleva un «op» único que se conserva en los reintentos:
   * el servidor no repite una operación que ya procesó (aunque el móvil no recibiera la respuesta).
   */
  function apiGuardar(cuerpo) {
    if (!cuerpo.op) cuerpo.op = uid();
    var limpio = JSON.parse(JSON.stringify(cuerpo));
    var aCola = function () {
      var c = leer('rte-cola') || []; delete limpio.idToken; c.push({ t: Date.now(), cuerpo: limpio });
      if (!guardarSeguro('rte-cola', c)) throw new Error('memoria_llena');
      pintarPendientes();
      return { ok: true, cola: true, registro: limpio.registro, chequeo: limpio.chequeo };
    };
    if (!navigator.onLine) return Promise.resolve().then(aCola);
    return api(cuerpo).catch(function (e) { if (esFalloRed(e)) return aCola(); throw e; });
  }
  /**
   * v0.40 · guardado optimista. El llamador ya ha pintado el resultado; esto lo manda en segundo plano:
   * hasta 3 intentos (1,5 s y 3 s de espera) si el fallo es de red o del servidor; sin red, apiGuardar ya lo deja en la cola.
   * Si tras reintentar sigue fallando, pasa a la cola «pendientes de enviar» (⟳, discreto) y NO se pierde; solo si el servidor
   * rechaza los datos (error de validación) se deshace lo pintado con revertir().
   * cuerpos = una acción o varias en orden; alOk(resultados) recibe las respuestas.
   */
  var ERR_DATOS = /^(nota_|registro_incompleto|hecho_no_valido|rpe_no_valido|falta_fecha|faltan_datos|marca_|fecha_no_valida|resultado_)/;
  function guardarFondo(cuerpos, alOk, revertir) {
    cuerpos = [].concat(cuerpos); cuerpos.forEach(function (c) { if (!c.op) c.op = uid(); });
    csSincronizar();   // v0.46 · lo que ya está pintado (optimista) entra en la caché de la semana
    var res = [];
    function uno(c, intento) {
      return apiGuardar(c).then(ok).catch(function (e) {
        var m = String(e && e.message || e);
        if (ERR_DATOS.test(m) || ERR_SESION[m]) throw e;
        if (intento >= 2) throw e;
        return new Promise(function (r) { setTimeout(r, 1500 * (intento + 1)); }).then(function () { return uno(c, intento + 1); });
      });
    }
    var pend = cuerpos.slice();
    return cuerpos.reduce(function (p, c) { return p.then(function () { return uno(c, 0).then(function (r) { res.push(r); pend.shift(); }); }); }, Promise.resolve())
      .then(function () { if (alOk) try { alOk(res); } catch (e) {} csSincronizar(); return true; })
      .catch(function (e) {
        var m = String(e && e.message || e);
        if (ERR_DATOS.test(m)) { if (revertir) try { revertir(); } catch (x) {} toast(mensajeError(m)); return false; }
        var cola = leer('rte-cola') || [];   // sin red tras reintentos, servidor caído o sesión caducada: a la cola, sin perderlo
        pend.forEach(function (c) { var l = JSON.parse(JSON.stringify(c)); delete l.idToken; cola.push({ t: Date.now(), cuerpo: l }); });
        guardarSeguro('rte-cola', cola); pintarPendientes();
        toast('No se pudo guardar ahora · queda en pendientes ⟳ y se envía solo');
        return false;
      });
  }
  var ERR_SESION = { sesion_caducada: 1, sin_sesion: 1, no_autorizado: 1 };
  /**
   * Envía la cola en orden. Sin red o con la sesión caducada se para y CONSERVA lo pendiente.
   * Si el servidor rechaza los datos, la operación pasa a «con error» (visible para corregirla o descartarla), nunca se borra en silencio.
   */
  function vaciarCola() {
    if (S._vaciando || !navigator.onLine || !auth.currentUser || !(leer('rte-cola') || []).length) return;
    S._vaciando = true;
    var n = 0, fallos = 0;
    var fin = function () {
      S._vaciando = false; pintarPendientes();
      if (n || fallos) { toast((n ? n + ' enviado' + (n > 1 ? 's' : '') : '') + (fallos ? (n ? ' · ' : '') + fallos + ' con error: revísalo en «pendientes de enviar»' : '')); if (n) cargar(S.data && S.data.semana); }
    };
    (function sig() {
      var c = leer('rte-cola') || [];
      if (!c.length) return fin();
      api(JSON.parse(JSON.stringify(c[0].cuerpo))).then(function (r) {
        if (!r.ok && ERR_SESION[r.error]) return fin();            // se queda en la cola: se envía al volver a entrar
        var c2 = leer('rte-cola') || [], x = c2.shift();
        if (r.ok) { if (x.cuerpo.action !== 'uso') n++; }
        else if (x.cuerpo.action === 'uso') { /* el uso es opcional: si el servidor no lo acepta (aún sin la versión nueva) se descarta */ }
        else { fallos++; var er = leer('rte-cola-err') || []; er.push({ t: x.t, cuerpo: x.cuerpo, error: r.detalle || r.error }); guardarSeguro('rte-cola-err', er); }
        guardarSeguro('rte-cola', c2); sig();
      }).catch(function () { fin(); });                             // sigue sin red: se reintenta luego
    })();
  }
  function nPendientes() { return (leer('rte-cola') || []).filter(function (x) { return x.cuerpo.action !== 'uso'; }).length + (leer('rte-cola-err') || []).length; }
  function pintarPendientes() { var b = document.getElementById('cola-btn'), n = nPendientes(); if (b) { b.hidden = !n; b.querySelector('b').textContent = n; b.classList.toggle('err', !!(leer('rte-cola-err') || []).length); } }
  var NOMBRE_OP = { registrar: 'Registro', carrera: 'Carrera', chequeo: 'Chequeo', marca: 'Marca' };
  function abrirCola() {
    var c = (leer('rte-cola') || []).filter(function (x) { return x.cuerpo.action !== 'uso'; }), er = leer('rte-cola-err') || [];
    var fila = function (x, i, conError) {
      var b = x.cuerpo, q = b.registro || b.carrera || b.chequeo || b.marca || {};
      return '<div class="pr-row cola-row"><span>' + horaCorta(x.t) + '</span><b>' + esc(NOMBRE_OP[b.action] || b.action) + ' · ' + esc(q.BLOQUE || q['SESIÓN'] || q.MOVIMIENTO || q.FECHA || '') + '</b>' +
        (conError ? '<span class="hint err">' + esc(x.error || '') + '</span><span class="grow"></span><button class="btn-ghost sm" type="button" data-cola-re="' + i + '">Reintentar</button><button class="btn-ghost sm" type="button" data-cola-del="' + i + '">Descartar</button>' : '') + '</div>';
    };
    abrirHoja('<div class="row"><h2>Pendientes de enviar</h2><button class="btn-ghost" data-close type="button">Cerrar</button></div>' +
      (c.length ? '<div class="part-lbl">En cola (' + c.length + ')</div><div class="hint">Se envían solos cuando hay conexión y sesión abierta.</div><div class="pr-list">' + c.map(function (x, i) { return fila(x, i, false); }).join('') + '</div>' +
        '<button class="btn btn-primary" type="button" id="cola-ya">Enviar ahora</button>' : '') +
      (er.length ? '<div class="part-lbl">Con error (' + er.length + ')</div><div class="hint">El servidor no los aceptó. Reintenta o descártalos; nada se borra solo.</div><div class="pr-list">' + er.map(function (x, i) { return fila(x, i, true); }).join('') + '</div>' : '') +
      (!c.length && !er.length ? '<div class="hint">Nada pendiente.</div>' : ''));
    var ya = document.getElementById('cola-ya'); if (ya) ya.onclick = function () { cerrarHoja(); vaciarCola(); };
    $scrim.querySelectorAll('[data-cola-re],[data-cola-del]').forEach(function (b) {
      b.onclick = function () {
        var l = leer('rte-cola-err') || [], i = +(b.dataset.colaRe || b.dataset.colaDel), x = l.splice(i, 1)[0];
        guardarSeguro('rte-cola-err', l);
        if (x && b.dataset.colaRe != null) { var c2 = leer('rte-cola') || []; c2.push({ t: x.t, cuerpo: x.cuerpo }); guardarSeguro('rte-cola', c2); vaciarCola(); }
        cerrarHoja(); pintarPendientes(); if (nPendientes()) abrirCola();
      };
    });
  }
  window.addEventListener('online', function () { vaciarCola(); if (S.email) cargar(S.data && S.data.semana); });
  /** v0.46 · en reposo y de una en una: la semana siguiente y la anterior (y su foco), para que «‹ ›» sea instantáneo. Nunca compite con lo que haces. */
  var PRE = { id: 0, n: 0 };
  function precargarVecinas() {
    var d = S.data; if (!d || !d.semana) return;
    var id = ++PRE.id, centro = d.semana, sig = sumarDias(centro, 7), ant = sumarDias(centro, -7);
    var libre = function () { return id === PRE.id && S.data && S.data.semana === centro && navigator.onLine && auth.currentUser && !(navigator.connection && navigator.connection.saveData); };
    var semanaDe = function (l) {
      return csLeer(l).then(function (r) {
        if (csFresca(r)) return;
        var cuerpo = { action: 'semana', semana: l };
        if (r && !r.sucio && r.rev && r.hoyServ) { cuerpo.version = r.rev; cuerpo.hoy = r.hoyServ; }
        return api(cuerpo).then(function (res) {
          if (!res || !res.ok) return;
          if (res.sinCambios) { noteRev(res.rev); if (r && CS.mem[l] === r) { r.t = Date.now(); csPersistir(l); } }
          else if (res.semana && res.semana.lunes === l && !(CS.mem[l] && CS.mem[l].sucio)) csGuardar(res.semana);
        });
      });
    };
    var focoDe = function (l) {
      var r = CS.mem[l]; if (!r || (r.foco && r.foco.rev === r.rev && Date.now() - r.foco.t < CS_TTL_ACTUAL)) return Promise.resolve();
      return apiSin({ action: 'foco', lunes: l }, false, auth.currentUser).then(ok).then(function (x) {
        var c = CS.mem[l]; if (c && c.rev === r.rev) { c.foco = { d: x.foco, rev: c.rev, t: Date.now() }; csPersistir(l); }
      });
    };
    var pasos = [function () { return semanaDe(sig); }, function () { return semanaDe(ant); }, function () { return focoDe(sig); }, function () { return focoDe(ant); }];
    (function sig2(i, intentos) {
      if (i >= pasos.length || !libre()) return;
      if (S.cargando || CARGAS > 0 || document.visibilityState !== 'visible') { if (intentos < 8) setTimeout(function () { sig2(i, intentos + 1); }, 2500); return; }
      enReposo(function () { if (!libre()) return; pasos[i]().catch(function () {}).then(function () { sig2(i + 1, 0); }); }, 4000);
    })(0, 0);
  }
  /** Borra del navegador todo lo de la app (al cerrar sesión). Solo se queda el tema elegido. */
  function salir() { borrarLocal(); auth.signOut(); }
  function borrarLocal() {
    try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('rte-') === 0 && k !== 'rte-tema') localStorage.removeItem(k); }); } catch (e) {}
  }

  // v0.41 · DNPM261201: si ya hay una carga en marcha de la misma semana, se reutiliza (antes salían dos «inicio» a la vez)
  var CARGA_EN_CURSO = {};
  function cargar(semana) {
    var kc = String(semana || '');
    if (CARGA_EN_CURSO[kc]) return CARGA_EN_CURSO[kc];
    var p = cargarSin(semana);
    CARGA_EN_CURSO[kc] = p;
    var fin = function () { delete CARGA_EN_CURSO[kc]; };
    p.then(fin, fin);
    return p;
  }
  /** v0.46 · cuando una carga confirma que no hay nada nuevo y no se repinta, lo que el pintado pedía al servidor sin sesión todavía (avisos, foco, % de la IA) se pide ahora. */
  function refrescoSinPintar() {
    var d = S.data; if (!d || S.vista) return;
    try { if (!S._evObj || !Array.isArray(S._gabi)) avisosArriba(d); } catch (e) {}
    radarMontar(d); S._pctPrec = null; pctPrecalentar(d);
  }
  function quitarAviso() { var e = document.querySelector('#app .stale'); if (e) e.remove(); }
  /** v0.46 · los vídeos se releen cuando el servidor los ha leído de la Base de datos Vídeos (martes 06:00, tras la copia de la app de Gabi). */
  function revisarVideos(vv) {
    if (!S.videos || !S.videos.length || (vv && leer('rte-videos-ver') !== vv)) api({ action: 'videos' }).then(function (r) { if (r.ok) { S.videos = r.videos; guardar('rte-videos', r.videos); guardar('rte-videos-ver', vv); prepararVideos(S.videos); if (!S.vista) render(); } });
  }
  function cargarSin(semana) {
    S.cargando = true;
    var primera = !S.config, ver0 = S.verDatos || 0, cuerpo = { action: primera ? 'arranque' : 'semana', semana: semana || null };
    if (primera) usoContar('app:abrir');   // v0.41 · DNPM261204: cada apertura cuenta, aunque no se toque el menú
    // v0.46 · con copia guardada se manda su revisión y el «hoy» del servidor: si siguen vigentes, la respuesta es mínima ({sinCambios:true})
    var rec = csMem(semana || lunesIso(hoyLocal()));
    if (rec && !rec.sucio && rec.rev && rec.hoyServ && (semana || lunesIso(rec.hoyServ) === rec.lunes) && (!primera || Array.isArray(S.marcasFilas))) {
      cuerpo.version = rec.rev; cuerpo.hoy = rec.hoyServ; if (primera) cuerpo.conMarcas = true;
    }
    return api(cuerpo).then(function (res) {
      // v0.41 · servidor anterior sin «arranque»: se pide «inicio» como siempre
      if (primera && res && !res.ok && res.error === 'accion_desconocida') return api({ action: 'inicio', semana: semana || null });
      return res;
    }).then(function (res) {
      S.cargando = false;
      // v0.41 · el arranque trae también los avisos de Gabi y las marcas: no hacen falta otras dos llamadas
      if (res && res.ok && res.gabi && Array.isArray(res.gabi.avisos)) S._gabi = res.gabi.avisos;
      // v0.46 · nada ha cambiado desde la copia: se da por fresca y no se repinta
      if (res && res.ok && res.sinCambios) {
        noteRev(res.rev); if (res.config) S.config = res.config;
        if ((S.verDatos || 0) !== ver0) return;
        if (rec && CS.mem[rec.lunes] === rec) { rec.t = Date.now(); csPersistir(rec.lunes); }
        if (S.aviso) { S.aviso = ''; quitarAviso(); }
        vaciarCola(); refrescoSinPintar(); precargarVecinas();
        if (rec) revisarVideos((rec.sem && rec.sem.videosVer) || '');
        return;
      }
      var marcasYa = !!(res && res.ok && Array.isArray(res.marcas));
      if (marcasYa) { if (res.pctBloque) prepararPctBloque(res.pctBloque); if (JSON.stringify(res.marcas) !== JSON.stringify(S.marcasFilas)) prepararMarcas(res.marcas); S._marcasRev = String(res.semana && res.semana._rev || ''); S._marcasT = Date.now(); }
      // v0.31.2 · lo último manda: si mientras llegaba esta recarga se aplicó la respuesta de un cambio (no hacer, volver a programar, mover…),
      //   esta copia es anterior a ese cambio y no debe pisarlo: se pide otra vez.
      if (res.ok && (S.verDatos || 0) !== ver0 && S.data && (!semana || semana === S.data.semana)) { if (res.config) S.config = res.config; S.cargando = true; return cargar(semana); }
      if (!res.ok) {
        if (res.error === 'no_autorizado' || res.error === 'sesion_caducada' || res.error === 'sin_sesion') { salir(); return; }
        S.aviso = 'No se pudo cargar (' + (res.detalle || res.error) + ').';
        return render();
      }
      if (res.config) S.config = res.config;
      var sem = res.semana, rev = String(sem._rev || '');
      csGuardar(sem);                                                       // v0.46 · la copia de esa semana se renueva siempre (aunque no se pinte)
      // v0.46 · si mientras tanto has ido a otra semana, esta solo se guarda
      if (S.objetivo && S.objetivo !== sem.lunes) { vaciarCola(); return; }
      var antes = S.data && S.data.semana;
      var igual = !!(S.data && antes === sem.lunes && rev && S.data.rev === rev && !(sem.hoy > S.data.hoy));   // misma revisión: no hay nada nuevo que pintar (y no se pisa lo pintado de forma optimista)
      if (!igual) {
        S.data = construirDatos(clonar(sem)); S.ultimaCarga = Date.now(); S.aviso = '';
        prepararVideos(S.videos);
        if (antes !== S.data.semana || !semana) S.dia = diaInicial();
        focoDeRec(CS.mem[sem.lunes]);
        guardarCacheDif();
        render();
      } else { if (S.aviso) { S.aviso = ''; quitarAviso(); } refrescoSinPintar(); }
      S.ultimaCarga = Date.now();
      vaciarCola();
      precargarVecinas();
      // v0.36 · las marcas se releen (las de otro dispositivo, de la app de Gabi o del Sheet), pero ya no en cada cambio de semana: solo si la revisión cambió y hace > 2 min
      if (!marcasYa && (!Array.isArray(S.marcasFilas) || (S._marcasRev !== rev && Date.now() - (S._marcasT || 0) > 120000))) {
        S._marcasRev = rev; S._marcasT = Date.now();
        api({ action: 'marcas' }).then(function (r) { if (r.ok) { if (r.pctBloque) prepararPctBloque(r.pctBloque); if (JSON.stringify(r.marcas) !== JSON.stringify(S.marcasFilas)) { prepararMarcas(r.marcas); guardarCacheDif(); render(); } } });
      }
      revisarVideos(sem.videosVer || '');
    }).catch(function (e) {
      S.cargando = false;
      var l0 = semana || lunesIso(hoyLocal());
      if (esFalloRed(e)) {
        if (S.data && S.data.semana === l0) { var rr = csMem(l0); S.aviso = 'Sin conexión' + (rr ? ' · copia del ' + horaCorta(rr.t) : ''); render(); return; }
        return pintarCopia(l0, 'Sin conexión').then(function (hay) { if (!hay) { S.aviso = 'No se pudo cargar: el dispositivo no tiene internet'; render(); } });
      }
      var det = e && e.message ? e.message : String(e);
      if (!navigator.onLine) det = 'el dispositivo no tiene internet';
      else if (/Failed to fetch|NetworkError|Load failed/i.test(det)) det = 'el servidor no respondió o bloqueó la petición';
      S.aviso = (S.data ? 'No se pudo actualizar: ' : 'No se pudo cargar: ') + det;
      render();
    });
  }

  function diaInicial() {
    var d = S.data, i = d.dias.findIndex(function (x) { return x.iso === d.hoy; });
    if (i >= 0) return i;
    return d.hoy < (d.dias[0] && d.dias[0].iso) ? 0 : Math.max(0, d.dias.length - 1);
  }

  // ---------- acceso: solo Google y solo tu cuenta ----------
  function pantallaLogin(msg) {
    pintarBarra(true);
    $app.innerHTML = '<section class="login"><div class="logo-e">E</div><div class="brand">Road To Elite</div>' +
      '<p>Fabrik + extras + carrera.</p>' +
      '<button class="btn btn-primary" id="gbtn" type="button">Entrar con Google</button>' +
      (msg ? '<div class="err" role="status">' + esc(msg) + '</div>' : '') + '</section>';
    document.getElementById('gbtn').onclick = function () {
      var p = new firebase.auth.GoogleAuthProvider();
      p.setCustomParameters({ prompt: 'select_account', login_hint: CFG.emailPermitido });
      auth.signInWithPopup(p).catch(function (e) {
        if (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment') return auth.signInWithRedirect(p);
        if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') pantallaLogin('No se pudo entrar con Google (' + e.code + ').');
      });
    };
  }

  // ---------- vista principal ----------
  function render() {
    var d = S.data;
    pintarBarra();
    var abiertos = [].map.call(document.querySelectorAll('#app details'), function (x) { return x.open; });
    var claveP = (S.vista || 'semana') + '|' + (d && d.semana) + '|' + S.dia;
    if (d && S._vistaUso !== (S.vista || 'semana')) { S._vistaUso = S.vista || 'semana'; ulVista(S._vistaUso); usoContar('vista:' + String(S._vistaUso).toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 40)); }   // v0.41 · DNPM261204
    var mismoDia = S._pintado === claveP && !S._abrir;
    S._pintado = claveP;
    setTimeout(function () {
      if (!mismoDia) return;
      [].forEach.call(document.querySelectorAll('#app details'), function (x, i) { if (abiertos[i]) x.open = true; });
    }, 0);
    if (!d) {
      var fallo = S.aviso && !S.cargando;
      $app.innerHTML = '<div class="splash"><div class="logo-e">E</div><div class="' + (fallo ? 'err' : 'hint') + '">' + esc(S.aviso || 'Cargando la semana…') + '</div>' +
        (fallo ? '<div style="display:flex;gap:8px;margin-top:12px"><button class="btn-ghost" id="reint" type="button">Reintentar</button><button class="btn-ghost" id="salir2" type="button">Cerrar sesión</button></div>' : '') + '</div>';
      if (fallo) {
        document.getElementById('reint').onclick = function () { S.aviso = ''; S.objetivo = null; render(); cargar(); };
        document.getElementById('salir2').onclick = function () { salir(); };
      }
      return;
    }
    if (S.vista === 'ajustes') return renderAjustes();
    if (S.vista === 'ciclo' || S.vista === 'cobertura') return renderCiclo();   // v0.45 · «Ciclo y carencias» sustituye al «% cobertura»
    if (S.vista === 'evolucion') return renderEvolucion();   // v0.49 · «Evolución de ciclos» (m-rend.js)
    if (S.vista === 'calendario') return renderCalendario();
    if (S.vista === 'propuesta') return renderPropuesta();
    if (S.vista === 'hoja') return renderHoja();
    if (S.vista === 'extras') return renderExtras();
    if (S.vista === 'reest') return renderReest();
    if (S.vista === 'reorg') return renderReorg();   // v0.49
    if (S.vista === 'competis') return renderCompetis();
    if (S.vista === 'aprendizaje') return renderAprendizaje();
    if (S.vista === 'operacion') return renderOperacion();
    if (S.vista === 'rendimiento') return renderRendimiento();
    if (S.vista === 'resumen') return renderResumenLunes();
    if (S.vista === 'nutri') return renderNutri();
    if (S.vista === 'pendientes') return renderPendientes();
    TM.reg = [];
    var aviso = avisosArriba(d);
    radarPrepara(d);
    $app.innerHTML = cabecera(d) + bannerInstalar() + aviso + ciclo(d) + radarHtml(d) + infSlot(d) + semana(d) + '<main class="day" id="day">' + dia(d, d.dias[S.dia]) + '</main>' +
      (S.aviso ? '<div class="stale">' + esc(S.aviso) + '</div>' : '');
    S._semPintada = d.semana; S._verPintada = S.verDatos || 0;
    enlazarCabecera();
    radarMontar(d);
    pctPrecalentar(d);
  }
  /** v0.46 · CAMBIO DE DÍA LOCAL: solo se repinta la zona del día (+ el día marcado y el botón «Hoy»). Cabecera, ciclo, radar y barra de días no se tocan
   *  ni se recalculan (antes render() reconstruía toda la app, y el radar volvía a pedir el foco al servidor pasado 1 min). Sin llamadas al servidor.
   *  mismo = true: es el mismo día (p. ej. llegó el % de la IA): se conservan los desplegables abiertos. */
  function repintarDia(mismo) {
    var d = S.data, el = document.getElementById('day');
    if (!d || S.vista || !el || S._semPintada !== d.semana || S._verPintada !== (S.verDatos || 0) || !d.dias[S.dia]) return render();
    var abiertos = mismo ? [].map.call(el.querySelectorAll('details'), function (x) { return x.open; }) : null;
    TM.reg = [];
    el.innerHTML = dia(d, d.dias[S.dia]);
    if (abiertos) [].forEach.call(el.querySelectorAll('details'), function (x, i) { if (abiertos[i]) x.open = true; });
    [].forEach.call(document.querySelectorAll('#app .day-btn'), function (b, i) { b.setAttribute('aria-pressed', String(i === S.dia)); });
    var nav = document.querySelector('#app .weeknav'), hoyB = document.getElementById('ir-hoy'), hace = d.semana !== lunesIso(d.hoy) || d.dias[S.dia].iso !== d.hoy;
    if (nav && hace && !hoyB) { hoyB = document.createElement('button'); hoyB.className = 'hoy-btn'; hoyB.id = 'ir-hoy'; hoyB.type = 'button'; hoyB.textContent = 'Hoy'; hoyB.onclick = irHoy; nav.appendChild(hoyB); }
    else if (hoyB && !hace) hoyB.remove();
    S._pintado = 'semana|' + d.semana + '|' + S.dia;
  }
  /** v0.46 · los % de la IA de los días próximos se piden de una vez (una sola llamada) cuando la app está en reposo, no uno a uno al cambiar de día. */
  function pctPrecalentar(d) {
    var clave = d.semana + '|' + (S.verDatos || 0);
    if (S._pctPrec === clave || d.semana !== lunesIso(d.hoy) || !navigator.onLine) return;
    S._pctPrec = clave;
    var dias = d.dias.map(function (x, i) { return i; }).filter(function (i) { var x = d.dias[i]; return x.iso >= d.hoy && x.iso <= sumarDias(d.hoy, 7) && x.bloques.length; });
    if (!dias.length) return;
    var run = S._pctRun = {};   // un solo recorrido a la vez (el nuevo anula al anterior)
    S._pctRetener = true;
    (function sig() {
      var i = dias.shift();
      if (S._pctRun !== run) return;
      if (i == null || !S.data || S.data.semana !== d.semana || S.vista) { S._pctRetener = false; programarPct(); return; }
      enReposo(function () {
        if (S._pctRun !== run) return;
        var n = TM.reg.length;
        try { if (S.data === d) dia(d, d.dias[i]); } catch (e) {}   // pintar el día (sin ponerlo en pantalla) deja en cola los % de la IA de sus bloques
        TM.reg.length = n; sig();
      }, 5000);
    })();
  }

  // =====================================================================
  //  v0.44 · FOCO y RADAR de carencias (acción «foco» del servidor: una sola llamada para el radar de inicio y la tarjeta del Menú)
  // =====================================================================
  /** Foco de la semana en pantalla. v0.46 · una entrada por semana (S.focos), vigente mientras no cambie la revisión de los datos ni los cambios propios
   *  y pasen < 10 min (antes: una sola y solo 1 min → el radar volvía a pedirlo al servidor al cambiar de día o de semana). Se guarda también en la caché de la semana. */
  var FOCO_TTL = 10 * 60e3;
  function focoVigente(f, d) { return !!(f && d && f.lunes === d.semana && f.v === (S.verDatos || 0) && f.rev === d.rev && Date.now() - f.t < FOCO_TTL); }
  function focoCargar(forzar) {
    var d = S.data, u = auth.currentUser; if (!d || !u) return Promise.resolve(null);
    var l = d.semana, f = S.focos[l];
    if (!forzar && focoVigente(f, d)) { S.foco = f; return Promise.resolve(f.d); }
    if (S._focoP && S._focoP.l === l && S._focoP.v === S.verDatos) return S._focoP.p;
    var v = S.verDatos || 0, rev = d.rev, p = apiSin({ action: 'foco', lunes: l }, false, u).then(ok).then(function (r) {
      var e = S.focos[l] = { lunes: l, v: v, rev: rev, t: Date.now(), d: r.foco };
      if (S.data && S.data.semana === l) S.foco = e;
      guardar('rte-foco', { lunes: l, d: r.foco }); S._focoP = null;
      var rc = CS.mem[l]; if (rc && rc.rev === rev) { rc.foco = { d: r.foco, rev: rev, t: e.t }; csPersistir(l); }
      return r.foco;
    }).catch(function (e) { S._focoP = null; throw e; });
    S._focoP = { l: l, v: v, p: p }; return p;
  }
  /** Al pintar una semana desde su copia: el foco guardado con ella (si es de la misma revisión) se usa sin pedir nada. */
  function focoDeRec(r) {
    var d = S.data; if (!d || !r || !r.foco || r.foco.rev !== d.rev || focoVigente(S.focos[d.semana], d)) return;
    S.focos[d.semana] = { lunes: d.semana, v: S.verDatos || 0, rev: d.rev, t: r.foco.t, d: r.foco.d };
  }
  /** Antes de pintar: si no hay foco de esta semana en memoria, usa el de la copia o, si no, la última copia local (se marca como vieja para que se renueve). */
  function radarPrepara(d) {
    var f = S.focos[d.semana];
    if (!f) { focoDeRec(CS.mem[d.semana]); f = S.focos[d.semana]; }
    if (!f) { var c = leer('rte-foco'); if (c && c.lunes === d.semana && c.d) f = S.focos[d.semana] = { lunes: c.lunes, v: -1, rev: '', t: 0, d: c.d }; }
    S.foco = f || null;
  }
  var RD_NOMBRE = { SS: 'SS', S: 'S', A: 'A' };
  /** Parte la etiqueta en 2 líneas de ≤ n caracteres (si sobra, la corta con «…»). */
  function radarLineas(t, n) {
    var pal = String(t || '').split(/\s+/), lin = [''], i;
    for (i = 0; i < pal.length; i++) {
      var w = pal[i], a = lin[lin.length - 1];
      if ((a ? a.length + 1 : 0) + w.length <= n) lin[lin.length - 1] = a ? a + ' ' + w : w;
      else if (lin.length < 2) lin.push(w.length > n ? w.slice(0, n - 1) + '…' : w);
      else { lin[1] = (lin[1] + ' ' + w).length > n ? (lin[1] + ' ' + w).slice(0, n - 1) + '…' : lin[1] + ' ' + w; break; }
    }
    if (lin[0].length > n) lin[0] = lin[0].slice(0, n - 1) + '…';
    return lin;
  }
  /** SVG del radar (sin librerías): un vértice por carencia; el punto está más cerca del vértice cuanto más %.
   *  v0.45 · un solo polígono: k = 'prog' (semana: % de la dosis programada) o 'mes' (mes en curso: % de la dosis hecha). */
  function radarSvg(ej, sel, k) {
    k = k === 'mes' ? 'mes' : 'prog';
    var W = 340, H = 316, cx = 170, cy = 158, R = 86, n = ej.length, i, k, h = '';
    var ang = function (j) { return -Math.PI / 2 + 2 * Math.PI * j / n; };
    var xy = function (j, p, rr) { var r = (rr || R) * p / 100; return [cx + r * Math.cos(ang(j)), cy + r * Math.sin(ang(j))]; };
    var pts = function (arr, f) { return arr.map(function (e, j) { var q = xy(j, f(e)); return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' '); };
    [25, 50, 75, 100].forEach(function (p) { h += '<polygon class="rd-ring' + (p === 100 ? ' rd-out' : '') + '" points="' + pts(ej, function () { return p; }) + '"/>'; });
    ej.forEach(function (e, j) { var q = xy(j, 100); h += '<line class="rd-ax" x1="' + cx + '" y1="' + cy + '" x2="' + q[0].toFixed(1) + '" y2="' + q[1].toFixed(1) + '"/>'; });
    [25, 50, 75, 100].forEach(function (p) { h += '<text class="rd-num" x="' + (cx + 3) + '" y="' + (cy - R * p / 100 + 9).toFixed(1) + '">' + p + '</text>'; });
    if (k === 'mes') h += '<polygon class="rd-mesprog" points="' + pts(ej, function (e) { return Math.max(e.mes || 0, e.mesProg || 0); }) + '"/>';   // v0.49 · capa 2: hecho + lo ya programado de la semana que falta por hacer
    h += '<polygon class="' + (k === 'mes' ? 'rd-mes' : 'rd-prog') + '" points="' + pts(ej, function (e) { return e[k] || 0; }) + '"/>';
    ej.forEach(function (e, j) {
      var q = xy(j, e[k] || 0), on = j === sel;
      h += '<circle class="rd-dot t-' + e.tier + (on ? ' on' : '') + '" cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="' + (on ? 6 : 4) + '"/>';
    });
    ej.forEach(function (e, j) {
      var c = Math.cos(ang(j)), sn = Math.sin(ang(j)), lx = cx + (R + 9) * c, ly = cy + (R + 9) * sn, L = radarLineas(e.corto || e.n, 11), anc = c > 0.25 ? 'start' : c < -0.25 ? 'end' : 'middle';
      var y0 = ly + 4 - (sn < -0.45 ? (L.length - 1) * 12 : sn < 0.45 ? (L.length - 1) * 6 : 0) + (sn > 0.45 ? 5 : 0);
      h += '<g class="rd-lab' + (j === sel ? ' on' : '') + '" data-rd="' + j + '" tabindex="0" role="button" aria-label="' + esc(e.tier + ' · ' + e.n + ': ' + (k === 'mes' ? (e.mesTxt || 'acumulado del mes') : (e.semTxt || 'dosis de la semana'))) + '">' +
        '<rect class="rd-hit" x="' + (anc === 'start' ? lx - 4 : anc === 'end' ? lx - 74 : lx - 38).toFixed(1) + '" y="' + (y0 - 12).toFixed(1) + '" width="78" height="' + (L.length * 12 + 6) + '"/>' +
        '<text x="' + lx.toFixed(1) + '" y="' + y0.toFixed(1) + '" text-anchor="' + anc + '">' + L.map(function (t, m) {
          return '<tspan x="' + lx.toFixed(1) + '"' + (m ? ' dy="12"' : '') + '>' + (m === 0 ? '<tspan class="rd-pt t-' + e.tier + '">● </tspan>' : '') + esc(t) + '</tspan>'; }).join('') + '</text></g>';
    });
    var desc = ej.map(function (e) { return e.corto + ': ' + (k === 'mes' ? 'hecho ' + (e.mes || 0) + ', con la semana programada ' + (e.mesProg || 0) : 'programado ' + (e.prog || 0)); }).join('; ');
    return '<svg class="rd-svg' + (k === 'mes' ? ' rd-v-mes' : '') + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Radar de carencias ' + (k === 'mes' ? 'del mes' : 'de la semana') + '. ' + esc(desc) + '. Anillos al 25, 50, 75 y 100 %">' + h + '</svg>';
  }
  function radarCuerpo(F) {
    var R = F && F.radar, ej = R && R.ejes || [];
    if (!ej.length) return '';
    var min = leer('rte-radar-min') === true;
    var sel = S._radarSel >= 0 && S._radarSel < ej.length ? S._radarSel : -1;
    if (sel < 0) { var pr = 1e9; ej.forEach(function (e, j) { var v = (e.tier === 'A' ? 200 : 0) + e.prog; if (v < pr) { pr = v; sel = j; } }); }   // al abrir: la carencia SS/S con menos estímulo
    var SEM = { verde: '🟢', ambar: '🟠', rojo: '🔴' }, e = ej[sel];
    // v0.45 · Pablo 07/12: vista 1 = lo PROGRAMADO esta semana; vista 2 (botón) = lo que llevamos HECHO en el mes
    var Mi = F.mes, mes = leer('rte-radar-vista') === 'mes' && !!Mi, k = mes ? 'mes' : 'prog';
    var seg = '<div class="seg rd-seg" role="group" aria-label="Vista del radar"><button type="button" data-rdv="semana" aria-pressed="' + !mes + '">Semana</button><button type="button" data-rdv="mes" aria-pressed="' + mes + '"' + (Mi ? '' : ' disabled') + '>Mes</button></div>';
    var cab = '<div class="radar-h"><b>🎯 Carencias</b>' + (min ? '' : seg) + '<button type="button" class="icon-btn sm" id="radar-min" aria-expanded="' + !min + '" aria-label="' + (min ? 'Mostrar' : 'Ocultar') + ' el radar">' + (min ? '▸' : '▾') + '</button></div>';
    if (min) return cab;
    var mesTxt = Mi ? cap(Mi.etiqueta) + ' · ' + String(Mi.semanas).replace('.', ',') + ' de ' + Mi.semanasMes + ' semanas' : '';
    return cab + '<div class="radar-wrap">' + (ej.length >= 3 ? radarSvg(ej, sel, k) : '') + '</div>' +
      '<div class="radar-sel" aria-live="polite"><span class="rd-pt t-' + e.tier + '">●</span> <b>' + esc(e.tier + ' · ' + e.n) + '</b> ' + (mes ? '' : (SEM[e.sem] || '')) + '<br><span class="radar-n">' +
        (mes ? (e.mesTxt ? esc(e.mesTxt) : 'Sin dosis medible este mes') : (e.semTxt ? esc(e.semTxt) : 'Sin dosis programada esta semana')) + '</span></div>' +
      '<div class="hint radar-leg"><span><span class="rd-pt t-SS">●</span> SS</span><span><span class="rd-pt t-S">●</span> S</span><span><span class="rd-pt t-A">●</span> A</span><span class="rd-sep">·</span>' +
        (mes ? '<span><i class="lg real rd-lg"></i> acumulado hecho del mes</span><span><i class="lg rd-lg2"></i> + semana ya programada (por hacer)</span>' : '<span><i class="lg prog"></i> programado</span>') + '</div>' +
      '<div class="hint radar-leg">' + (mes ? mesTxt + ': capa verde = lo hecho (lo pasado sin registro cuenta como hecho); capa naranja = lo hecho más lo ya programado de esta semana que aún no está hecho; ambas frente a la dosis del mes hasta el domingo.' : 'Más lejos del centro = más dosis programada esta semana.') + ' Toca una carencia para ver sus cifras.</div>' +
      '<details class="radar-lista"><summary>Ver lista con cifras</summary><ul>' + ej.map(function (x) {
        return '<li><span class="rd-pt t-' + x.tier + '">●</span> ' + esc(x.tier + ' · ' + x.n) + ' <span class="hint">' + esc((mes ? x.mesTxt : x.semTxt) || '—') + '</span></li>'; }).join('') + '</ul>' +
      (R.omitidas ? '<div class="hint">' + R.omitidas + ' carencias más en la tarjeta Foco del Menú.</div>' : '') + '</details>';
  }
  function radarHtml(d) {
    var F = S.foco && S.foco.lunes === d.semana ? S.foco.d : null, c = radarCuerpo(F);
    return '<section class="radar-card" id="radar-card" aria-label="Radar de carencias de la semana"' + (c ? '' : ' hidden') + '>' + c + '</section>';
  }
  /** v0.48 · tarjeta plegable «SS / S de la semana»: se rellena al abrirla (m-rend.js › infCargar, acción «informe_semana»). */
  function infSlot(d) { return '<details class="inf-card" id="inf-card" data-lunes="' + esc(d.semana) + '"><summary>SS / S de la semana</summary><div class="inf-body hint">Cargando…</div></details>'; }
  document.addEventListener('toggle', function (e) { var t = e.target; if (t && t.id === 'inf-card' && t.open) infCargar(t); }, true);
  function radarPintar() {
    var d = S.data, el = document.getElementById('radar-card'); if (!d || !el || S.vista) return;
    var F = S.foco && S.foco.lunes === d.semana ? S.foco.d : null, c = radarCuerpo(F);
    var abierto = document.querySelector('#radar-card .radar-lista[open]'); el.innerHTML = c; el.hidden = !c;
    if (abierto) { var l = el.querySelector('.radar-lista'); if (l) l.open = true; }
  }
  /** Tras pintar la pantalla de inicio: pide el foco si está viejo y repinta solo el radar (sin tocar el resto). */
  function radarMontar(d) {
    if (navigator.onLine !== false && !focoVigente(S.focos[d.semana], d)) focoCargar().then(radarPintar).catch(function () {});
  }
  document.addEventListener('click', function (e) {
    var t = e.target, b;
    if (!t.closest) return;
    if ((b = t.closest('#radar-min'))) { guardar('rte-radar-min', leer('rte-radar-min') !== true); radarPintar(); return; }
    if ((b = t.closest('[data-rdv]'))) { guardar('rte-radar-vista', b.dataset.rdv); radarPintar(); return; }
    if ((b = t.closest('[data-rd]'))) { S._radarSel = +b.dataset.rd; radarPintar(); }
  });
  document.addEventListener('keydown', function (e) {
    var b = (e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('[data-rd]');
    if (b) { e.preventDefault(); S._radarSel = +b.dataset.rd; radarPintar(); var g = document.querySelector('#radar-card [data-rd="' + S._radarSel + '"]'); if (g) g.focus(); }
  });

  function cabecera(d) {
    var lbl = fechaCorta(d.dias[0].iso) + ' – ' + fechaCorta(d.dias[6].iso);
    return '<header class="top"><div class="weeknav">' +
      '<button class="icon-btn" id="prev" type="button" aria-label="Semana anterior">‹</button>' +
      '<span class="lbl">' + esc(lbl) + '</span>' +
      '<button class="icon-btn" id="next" type="button" aria-label="Semana siguiente">›</button>' +
      ((d.semana !== lunesIso(d.hoy) || d.dias[S.dia].iso !== d.hoy) ? '<button class="hoy-btn" id="ir-hoy" type="button">Hoy</button>' : '') +
      '</div>' + '<button class="cola-btn" id="cola-btn" type="button" aria-label="Pendientes de enviar"' + (nPendientes() ? '' : ' hidden') + '>⟳ <b>' + nPendientes() + '</b></button>' + miniAnillo(d) + '</header>';
  }

  /** v0.45 · Pablo 07/12: «el porcentaje de cobertura no tiene sentido» → en la cabecera, acceso directo a «Ciclo y carencias» (sin %). */
  function miniAnillo(d) {
    if (!d || !d.semana) return '';
    return '<button class="mini-ring ciclo-btn" id="cob-mini" type="button" aria-label="Ciclo y carencias de la semana" title="Ciclo y carencias">' +
      '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="12" class="ring-bg"/><path d="M16 4a12 12 0 0 1 12 12" class="ring-fg"/><path d="M16 10v6l4 3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button>';
  }
  /** Va a la semana de ese lunes. v0.46 · stale-while-revalidate: pinta al instante lo guardado (memoria › IndexedDB) y solo pide al servidor si ya no está fresco
   *  (con «version»: si no ha cambiado nada, respuesta mínima y no se repinta). Sin copia: «Cargando…» y red, como antes. */
  function irSemana(l) {
    rteUso('accion:semana_nav');
    S.objetivo = l;
    var r = csMem(l) || semanaLocal(l);
    if (r) return mostrarRec(r);
    csLeer(l).then(function (r2) {
      if (S.objetivo !== l) return;
      if (r2) return mostrarRec(r2);
      S.aviso = navigator.onLine ? 'Cargando…' : 'Sin conexión y sin copia de esa semana'; render();
      if (navigator.onLine) cargar(l);
    });
  }
  function mostrarRec(r) {
    var en = navigator.onLine !== false, fresca = csFresca(r);
    pintarRec(r, fresca ? '' : en ? 'Actualizando…' : 'Sin conexión');
    if (fresca) precargarVecinas(); else if (en) cargar(r.lunes);
  }
  function irHoy() { var d = S.data; if (!d) return; var l = lunesIso(d.hoy); if (l === d.semana) { S.dia = diaInicial(); repintarDia(); window.scrollTo({ top: 0 }); } else irSemana(l); }
  function enlazarCabecera() {
    var d = S.data;
    var ir = irSemana;
    document.getElementById('prev').onclick = function () { ir(sumarDias(d.semana, -7)); };
    document.getElementById('next').onclick = function () { ir(sumarDias(d.semana, 7)); };
    var hoyB = document.getElementById('ir-hoy');
    if (hoyB) hoyB.onclick = irHoy;
    var cb = document.getElementById('cola-btn'); if (cb) { cb.onclick = abrirCola; pintarPendientes(); }
    var mr = document.getElementById('cob-mini');
    if (mr) mr.onclick = function () { S.vista = 'ciclo'; S.cobTab = 'ciclo'; render(); window.scrollTo({ top: 0 }); };
  }

  function ciclo(d) {
    var c = d.ciclo;
    if (!c || !c.fases || !c.fases.length) return '';
    var fases = c.fases.map(function (f, i) {
      var celdas = '';
      for (var k = 1; k <= f.semanas; k++) {
        var cls = i < c.actual ? 'done' : i === c.actual ? (k < c.semana ? 'done' : k === c.semana ? 'now' : '') : '';
        celdas += '<i class="' + cls + '"></i>';
      }
      return '<button type="button" class="phase' + (i === c.actual ? ' cur' : '') + '" data-fase="' + i + '" aria-label="' + esc(f.nombre) + ': objetivos"><div class="bar">' + celdas + '</div><span>' + esc(f.nombre) + '</span></button>';
    }).join('');
    var fa = c.fases[c.actual];
    var linea = fa ? '<div class="cycle-line"><b>' + esc(cap(fa.nombre)) + '</b> · semana ' + c.semana + ' de ' + fa.semanas + '</div>' :
      '<div class="cycle-line">Fuera del ciclo de Fabrik cargado</div>';
    return '<section class="cycle" aria-label="Ciclo">' + '<div class="phases">' + fases + '</div>' + linea + '<div class="hint ph-hint">Toca una fase para ver sus objetivos.</div></section>';
  }
  function cap(s) { s = String(s || '').toLowerCase(); return s.charAt(0).toUpperCase() + s.slice(1); }

  /** Bloque de CARRERA (no ergómetro) que cuenta: sirve para marcar en azul los días en que corres. */
  function esBloqueCarrera(b) {
    if (/NO HACER|CANCELADO|OCULTO|SUSTITUIDO|SIN HUECO/.test(norm(b.estado || ''))) return false;
    var t = norm((b.titulo || '') + ' ' + (b.codigos || ''));
    if (/\b(ERG|ERGO|REMO|ROW|BIKE|BICI|SKI|ASSAULT|ECHO)\b/.test(norm(b.titulo || ''))) return false;
    return b.extra && (norm(b.origen) === 'CARRERA' || /\b(W01|W02|W04|R02|R03)\b/.test(t));
  }
  // ---------- v0.36 · marco del día (naranja = SNC · azul = carrera/Z2), P1–P4 y aviso de colocación ----------
  var NO_ACT = /NO HACER|CANCELADO|OCULTO|SUSTITUIDO|SIN HUECO|PROPUESTA/;
  /** DN-27-06 · bloque de «MOTOR · ESTÍMULOS IA» (códigos IA1/IA2). */
  function esIA(b) { return !!b.extra && /\bIA\d\b/.test(b.codigos || ''); }
  function htmlMotivoIA(b) {
    var q = String(b.porque || ''), el = q.match(/Elegido por:\s*([^|]*?)(?:\s*\|\s*Colocado:|$)/i), co = q.match(/Colocado:\s*(.*)$/i);
    var elegido = el ? el[1].trim() : '', colocado = co ? co[1].trim() : '';
    if (!elegido && !colocado) { elegido = q.replace(/^Estímulo IA \d\s*·?\s*/i, '').split(/\. Lo define/)[0].trim(); }
    return '<details class="b-ia"><summary><b>🧠 Estímulo IA</b></summary>' + (elegido ? '<span><i>Por qué este:</i> ' + esc(elegido) + '</span>' : '') + (colocado ? '<span><i>Por qué aquí:</i> ' + esc(colocado) + '</span>' : '') + '</details>';
  }
  function bloqueActivo(b) { return !b.opOculto && !NO_ACT.test(norm(b.estado || '')); }
  function textoBloque(b, soloMain) {
    return norm((b.titulo || '') + ' ' + (b.partes || []).filter(function (p) { return !soloMain || p.tipo === 'main'; }).map(function (p) { return (p.etiqueta || '') + ' ' + (p.texto || ''); }).join(' ') + (soloMain ? '' : ' ' + (b.explic || '')));
  }
  /** RPE del metcon de Fabrik (el de la sesión, DN-27-04): el del bloque o, si falta, el del día. */
  function rpeMetcon(b, x) { return b.extra || !esMetcon(b) ? null : rpeNum(b.rpe || (x && x.rpe)); }
  var MK_SNC = new WeakMap(), MK_P = new WeakMap();
  /** Motivo por el que el bloque fatiga mucho el SNC (cadena) o '' si no. */
  function motivoSNC(b, x) {
    var k = (b.estado || '') + '|' + (b.rpe || '') + '|' + (x && x.rpe || '') + '|' + (b.opOculto || '');
    var c = MK_SNC.get(b); if (c && c[0] === k) return c[1];   // caché por bloque: la semana se repinta a cada toque de día y los textos son largos
    var r = motivoSNC0(b, x); MK_SNC.set(b, [k, r]); return r;
  }
  function motivoSNC0(b, x) {
    if (!bloqueActivo(b)) return '';
    if (b.extra) {
      var c = b.codigos || '', t = norm((b.titulo || '') + ' ' + (b.origen || '') + ' ' + (b.intensidad || ''));
      if (/\bV01\b/.test(c) || /VELOCIDAD|SPRINTS? DE VELOC/.test(t)) return 'sprint de velocidad';
      if (/\b(R01|R04)\b/.test(c) || /Z6|Z7|Z8|\bP[1-4]\b/.test(t)) return 'Z6–Z8 / P1–P4';
      if (/COMPETICI|GRABA|WOD LEAGUE|WPD/.test(t)) return 'competición / grabación';
      return '';
    }
    var r = rpeMetcon(b, x);
    if (r != null) return r >= 8 ? 'metcon RPE ' + r : '';
    var tx = textoBloque(b, true), m, re = /(\d{2,3})\s*%/g;
    while ((m = re.exec(tx))) if (+m[1] >= 85 && +m[1] <= 110) return 'fuerza/haltero al ' + m[1] + ' %';
    if (/RPE\s*(9|10)\b/.test(tx)) return 'fuerza/haltero a RPE ≥9';
    return '';
  }
  /** ¿Bloque de carrera, ergo de calidad o Z2? (marco azul) */
  function esBloqueAzul(b) {
    if (!bloqueActivo(b)) return false;
    if (b.extra) {
      if (/\bV01\b/.test(b.codigos || '')) return false;
      return norm(b.origen) === 'CARRERA' || /\b(W01|W02|W03|W04|R02|R03)\b/.test(b.codigos || '') || /Z2|CALIDAD/.test(norm(b.intensidad || ''));
    }
    return /z\s*2/i.test(b.rpe || '') && esMetcon(b);
  }
  /** {snc: [motivos], run: bool} del día. */
  function marcoDia(x) {
    var snc = [], run = false;
    x.bloques.forEach(function (b) { var m = motivoSNC(b, x); if (m) snc.push(m); if (esBloqueAzul(b)) run = true; });
    return { snc: snc, run: run };
  }
  /** P1–P4 al que se asocia un metcon de Fabrik ('' si no encaja). P1 potencia con fatiga local · P2 sprints repetidos · P3 contraste · P4 umbral con picos. */
  function protocoloP(b) {
    var c = MK_P.get(b); if (c == null) { c = protocoloP0(b); MK_P.set(b, c); }
    return c;
  }
  function protocoloP0(b) {
    if (b.extra || !esMetcon(b)) return '';
    var t = textoBloque(b, true), rpe = rpeNum(b.rpe);
    var erg = /\bCALS?\b|CALORI|\bROW\b|SKI|BIKE|ECHO|ASSAULT/.test(t);
    var barra = /WALL ?BALLS?|\bWB\b|CLEAN|SNATCH|THRUSTER|LUNGE|STOH|SHOULDER TO|JERK/.test(t);
    var every = /EVERY\s*\d+\s*['′’]?\s*[X×]\s*[3-6]\b|E\s?\d\s?M\s?O?M\s*[X×]\s*[3-6]\b/.test(t);
    var alterna = /EMOM/.test(t) && /IMPAR|\bPAR\b|\bODD\b|\bEVEN\b|ALTERN/.test(t) && /SNATCH|CLEAN|THRUSTER|STOH|SHOULDER TO|JERK|MUSCLE|BURPEE/.test(t);
    var sprints = /\d+\s*[X×]\s*\d{1,2}\s*["″”]|ALL[- ]?OUT|SPRINTS?\b/.test(t) && erg && /\b(1|2|3)\s*['′’]\s*(Z1|REST|DESC|SUAVE)|REST|DESCANSO|\/\s*\d/.test(t);
    var contraste = /CONTRAST|CONTRASTE|JUMP|SALTO/.test(t) && /CLEAN|SNATCH|JERK|SQUAT/.test(t) && /SPRINT|JUMP|SALTO/.test(t) && !(rpe >= 8);
    var picos = /EVERY\s*\d+\s*['′’]\s*\d+(?:\/\d+)?\s*CAL/.test(t) && /AMRAP|EMOM|ROUNDS?/.test(t);   // trabajo controlado + pico de calorías cada N′
    if (every && erg && barra) return 'P1';
    if (alterna || picos) return 'P4';
    if (sprints) return 'P2';
    if (contraste) return 'P3';
    return '';
  }
  var CIENCIA_P = {
    P1: 'P1 · potencia con fatiga local. Biología: el ergómetro dispara la glucólisis y llena el músculo de H⁺ y lactato; la pausa larga recarga fosfocreatina, así que repites potencia con la fatiga local puesta (más transportadores MCT1/MCT4 y mejor tolerancia al ácido). Interferencia en CrossFit: dura poco, por eso interfiere poco con la fuerza, pero la fatiga local resta calidad al haltero o a la pierna pesada que vengan justo después (hipótesis, no dato).',
    P2: 'P2 · sprints repetidos. Biología: esfuerzos de 10–20″ con pausa incompleta vacían fosfocreatina y obligan a resintetizarla con metabolismo oxidativo (mejor RSA y recuperación entre picos). Interferencia en CrossFit: alta carga neuromuscular y metabólica; compite con el sprint de velocidad, el Z6–Z8 y la calidad de carrera, que piden ≥48 h de separación (hipótesis, no dato).',
    P3: 'P3 · contraste de potencia sin glucolítico. Biología: fuerza o salto seguido de un esfuerzo explosivo breve aprovecha la potenciación post-activación sin acumular ácido. Interferencia en CrossFit: mínima, es potencia con poca fatiga; encaja antes de la calidad de carrera o en fresco, nunca al final de una sesión agotadora (hipótesis, no dato).',
    P4: 'P4 · umbral con picos. Biología: alternar trabajo controlado a umbral con picos entrena a oxidar el lactato como combustible mientras sigues produciendo potencia. Interferencia en CrossFit: carga aeróbica y de técnica en fatiga relevante; cuenta como día duro y exige ≥48 h de otro intenso (hipótesis, no dato).'
  };
  var DIAS_ES = { LUNES: 'lunes', MARTES: 'martes', MIERCOLES: 'miércoles', JUEVES: 'jueves', VIERNES: 'viernes', SABADO: 'sábado', DOMINGO: 'domingo' };
  /** Tipo de lo que se coloca: 'V01' (sprint de velocidad), 'Z68' (Z6–Z8) o '' si no hay que avisar. */
  function tipoColocacion(c) {
    var t = norm((c.titulo || '') + ' ' + (c.origen || '') + ' ' + (c.intensidad || '')), cd = c.codigos || '';
    if (/\bV01\b/.test(cd) || /SPRINT.*VELOC|VELOCIDAD MAX/.test(t)) return 'V01';
    if (/\b(R01|R04)\b/.test(cd) || /Z6|Z7|Z8/.test(t)) return 'Z68';
    return '';
  }
  /** DN-27-13 · avisos si un sprint V01 o un Z6–Z8 cae donde perjudica. c = {titulo, origen, intensidad, codigos, id}; devuelve lista de frases. */
  function avisosColocacion(iso, c) {
    var tipo = tipoColocacion(c), dd = S.data && S.data.dias; if (!tipo || !dd) return [];
    var i = -1; dd.forEach(function (x, k) { if (x.iso === iso) i = k; }); if (i < 0) return [];
    var out = [], nom = tipo === 'V01' ? 'El sprint de velocidad' : 'El Z6–Z8';
    var otros = function (x) { return x.bloques.filter(function (b) { return bloqueActivo(b) && (b.extra ? b.id : b.idPlan) !== c.id; }); };
    var dia = function (x) { return DIAS_ES[x.nombre] || x.nombre.toLowerCase(); };
    if (i > 0) otros(dd[i - 1]).forEach(function (b) { var r = rpeMetcon(b, dd[i - 1]); if (r != null && r >= 8) out.push(nom + ' va el día después del metcon de RPE ' + r + ' del ' + dia(dd[i - 1]) + ': el SNC y los isquiotibiales no han recuperado.'); });
    if (i < 6) otros(dd[i + 1]).forEach(function (b) {
      var t = norm(b.titulo + ' ' + (b.codigos || ''));
      if (b.extra && (/\b(W04|R02|R03)\b/.test(b.codigos || '') || /CALIDAD/.test(norm(b.intensidad || '')))) out.push(nom + ' va la víspera de la calidad de carrera (' + dia(dd[i + 1]) + '): llegarías cansado a la sesión clave.');
      else if (b.extra && (/\bW01\b/.test(b.codigos || '') || /LARG/.test(t))) out.push(nom + ' va la víspera de la carrera larga (' + dia(dd[i + 1]) + '): piernas cargadas para la sesión más larga.');
    });
    var intenso = function (b, x) { return motivoSNC(b, x) || (b.extra && /\b(W04|R02|R03)\b/.test(b.codigos || '')); };
    var cerca = [];
    [i - 1, i, i + 1].forEach(function (k) { if (k < 0 || k > 6) return; otros(dd[k]).forEach(function (b) { var m = intenso(b, dd[k]); if (m) { var t = (typeof m === 'string' ? m : 'calidad de carrera') + ' · ' + (k === i ? 'ese día' : dia(dd[k])); if (cerca.indexOf(t) < 0) cerca.push(t); } }); });
    if (cerca.length) out.push(nom + ' queda a menos de 48 h de otro intenso: ' + cerca.join('; ') + '.');
    var p2 = dd.some(function (x) { return otros(x).some(function (b) { return protocoloP(b) === 'P2' || (b.extra && /\bP2\b/.test(norm(b.titulo))); }); });
    if (p2) out.push('Esta semana ya hay un P2 (sprints repetidos): sumarle ' + (tipo === 'V01' ? 'velocidad máxima' : 'otro Z6–Z8') + ' repite el mismo estímulo neuromuscular.');
    return out.filter(function (t, k, a) { return a.indexOf(t) === k; });
  }
  function htmlAvisoColocacion(lista) {   // v0.40 · título en una línea; el detalle, plegado
    return lista.length ? '<details class="aviso-coloc" role="alert"><summary><span aria-hidden="true">⚠</span> Cuidado con dónde lo pones <small>(' + lista.length + ')</small></summary><ul>' + lista.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul><span>Motivo: la velocidad máxima y el Z6–Z8 piden el SNC fresco; con fatiga previa baja la calidad del estímulo y sube el riesgo de lesión.</span></details>' : '';
  }
  function semana(d) {
    var hayMarco = false;
    var html = '<nav class="week" aria-label="Días">' + d.dias.map(function (x, i) {
      var vacio = !x.bloques.length, m = marcoDia(x), cls = m.snc.length && m.run ? ' ambos' : m.snc.length ? ' snc' : m.run ? ' carrera' : '';
      if (cls) hayMarco = true;
      return '<button class="day-btn' + (vacio ? ' rest' : '') + cls + '" type="button" data-dia="' + i + '" aria-pressed="' + (i === S.dia) + '" style="--c:' + rpeColor(x.rpe) + '"' + (m.snc.length ? ' title="' + esc(m.snc.join(' · ')) + '"' : '') + '>' +
        '<span class="d">' + CORTO_DIA[x.nombre] + '</span><span class="n">' + diaMes(x.iso) + '</span>' +
        (x.rpe ? '<span class="r">' + esc(x.rpe) + '</span>' : x.bloques.some(function (b) { return b.extra; }) && !x.fabrik ? '<span class="r ex">EX</span>' : '<span class="r" style="visibility:hidden">–</span>') +
        '<span class="dot' + (x.iso === d.hoy ? '' : ' off') + (x.doble ? ' doble' : '') + '"></span>' + ((x.eventos || []).length ? '<span class="evdot" title="Evento"></span>' : '') + '</button>';
    }).join('') + '</nav>';
    return html + (hayMarco ? '<div class="leyenda-sem"><i class="lg-snc"></i>Fatiga el SNC<i class="lg-run"></i>Carrera / Z2 / ergo<i class="lg-amb"></i>Ambos</div>' : '');
  }

  // ---------- chequeo de la mañana (APP · CHEQUEO) ----------
  function chequeoDe(d, iso) { return (d.chequeos || []).filter(function (c) { return aIso(c.FECHA) === iso; })[0] || null; }
  function htmlChequeo(d, x) {   // v0.28 · batería muda: sin semáforo ni recomendaciones, solo datos para el análisis
    var c = chequeoDe(d, x.iso);
    if (c) return x.iso === d.hoy ? '<button class="chq ok" type="button" data-chequeo="' + x.iso + '"><span class="chq-t"><b>🔋 Batería registrada</b><span class="chq-n">editar</span></span></button>' : '';
    if (x.iso !== d.hoy || !x.bloques.length) return '';
    return '<button class="chq pend" type="button" data-chequeo="' + x.iso + '"><span class="chq-t"><b>🔋 Batería de hoy</b><span class="chq-n">15 s</span></span></button>';
  }

  // ---------- cuenta atrás a los tests (APP · CONFIG) ----------
  /** Tests y competiciones próximos: salen de APP · EVENTOS (una sola fuente); si no están ahí, de APP · CONFIG. */
  // v0.27 · cabecera del modo operación en el día
  function htmlOperacion(d, x) {
    var o = d.op; if (!o || !o.activo) return '';
    var f = (o.dias || {})[x.iso]; if (!f || f.clave === 'NORMAL') return '';
    var dn = f.dn == null ? (o.faltan != null ? 'faltan ' + Math.round((Date.parse(o.fecha || o.prevista) - Date.parse(x.iso)) / 864e5) + ' días' + (o.fecha ? '' : ' (fecha prevista)') : '') : 'D' + (f.dn >= 0 ? '+' : '') + f.dn;
    return '<button type="button" class="unpub op-ban' + (o.alarma ? ' warn' : '') + '" data-irop>🩺 <b>' + esc(f.nombre || 'Modo operación') + '</b>' + (dn ? ' · ' + esc(dn) : '') +
      (o.alarma ? '<br>⛔ Alarma activa: detén la actividad y contacta con la clínica. Fase congelada.' : '') + (o.pendiente && f.pendiente !== false && x.iso >= d.hoy ? '<br>⚠ ' + esc(o.pendiente) : '') +
      ((o.tareas || []).length && x.iso === d.hoy ? '<br>📌 ' + esc(o.tareas.map(function (t) { return t.ref; }).join(' · ')) : '') + '</button>';
  }
  function htmlCuentaAtras(d) {
    var c = S.config || {}, out = '', vistos = {};
    (d.eventos || []).filter(function (e) { return /^test\b/i.test(e.EVENTO || '') || /Competición|HYROX/.test(e.TIPO || ''); }).forEach(function (e) {
      var ini = aIso(e.INICIO), fin = aIso(e.FIN) || ini;
      if (!ini || fin < d.hoy) return;
      vistos[norm(e.EVENTO)] = 1;
      var n = Math.round((Date.parse(ini) - Date.parse(d.hoy)) / 864e5);
      if (n > 35 || (d.avisosVistos || []).indexOf(e.ID) >= 0) return;
      out += '<div class="countdown"><button class="cd-x" type="button" data-visto="' + esc(e.ID) + '" aria-label="Visto: dejar solo en el calendario y en Avisos">✓</button><div class="cd-txt"><span class="lbl">' + esc(/^test/i.test(e.EVENTO) ? 'Test · semana del ' + fechaCorta(ini) : (e.TIPO || 'Evento') + ' · ' + fechaCorta(ini)) + '</span><b>' + esc(e.EVENTO) + '</b></div>' +
        '<span class="cd">' + (n > 1 ? 'faltan ' + n + ' días' : n === 1 ? 'mañana' : ini === d.hoy || fin !== ini ? 'esta semana' : 'hoy') + '</span></div>';
    });
    [['test_2km', 'Test 2 km'], ['test_10km', 'Test 10 km']].forEach(function (t) {
      if (vistos[norm(t[1])] || (d.avisosVistos || []).length) return;
      var ini = aIso(String(c[t[0]] || '').split(/[–-]\s*\d/)[0]);
      if (!ini || ini < d.hoy) return;
      var n = Math.round((Date.parse(ini) - Date.parse(d.hoy)) / 864e5);
      if (n > 35) return;
      out += '<div class="countdown"><div class="cd-txt"><span class="lbl">Test · semana del ' + fechaCorta(ini) + '</span><b>' + esc(t[1]) + '</b></div>' +
        '<span class="cd">' + (n > 1 ? 'faltan ' + n + ' días' : n === 1 ? 'mañana' : 'esta semana') + '</span></div>';
    });
    return out;
  }

  function dia(d, x) {
    var cambiado = d.diasCambiados && d.diasCambiados[x.iso], idx = d.dias.indexOf(x);
    if (cambiado && S.verOrig && S.verOrig[x.iso] && d.diasOrig) x = d.diasOrig[idx];
    var togRe = cambiado ? '<div class="seg reest-tog" role="group" aria-label="Ver plan"><button type="button" data-verorig="' + x.iso + '|0" aria-pressed="' + !(S.verOrig && S.verOrig[x.iso]) + '">🔀 Adaptada</button><button type="button" data-verorig="' + x.iso + '|1" aria-pressed="' + !!(S.verOrig && S.verOrig[x.iso]) + '">Original (Fabrik + extras)</button></div>' : '';
    var html = togRe + '<div class="day-title"><h1>' + NOMBRE_DIA[x.nombre] + ' ' + diaMes(x.iso) + '</h1>' +
      (x.bloques.length ? '<button class="share-btn" type="button" data-compartir="' + idx + '" aria-label="Compartir el día">⤴ Compartir</button>' +
        '<button class="share-btn ses-go" type="button" data-sesion="' + idx + '" aria-label="Modo sesión">▶ Sesión</button>' +
        (d.inicio && d.inicio.cambiados && d.inicio.cambiados[x.iso] ? '<button class="share-btn" type="button" data-dia-aprobar="' + x.iso + '" aria-label="Aprobar día: actualiza INICIO y la nutrición de este día">✔ Aprobar día</button>' : '') +
        (x.iso === d.hoy && hayPorRegistrar(d, x) ? '<button class="share-btn" type="button" data-todo-hecho="' + x.iso + '" aria-label="Marcar todo el día como hecho">✓ Todo hecho</button>' : '') : '') +
      (x.rpe ? '<div class="rpe-pill" style="--c:' + rpeColor(x.rpe) + '"><b>' + esc(x.rpe) + '</b><span>' + (x.rpe === 'Z2' ? 'Recovery' : /≈/.test(x.rpe) ? 'RPE estimado' : 'RPE del metcon') + '</span></div>' :
        x.doble ? '<div class="rpe-pill" style="--c:var(--accent)"><b>×2</b><span>Sesión doble</span></div>' : '') + '</div>';
    if (x.foco && x.foco.length) html += '<div class="focus">' + x.foco.map(function (f) { return '<span>' + esc(cap(f)) + '</span>'; }).join('') + '</div>';
    if (S.dia === diaInicial()) html += htmlCuentaAtras(d);
    html += htmlOperacion(d, x) + htmlChequeo(d, x) + htmlCombustible(x) + htmlSueno(d, x) + htmlFeedbackAyer(d, x);   // v0.28 · la batería vuelve, muda: solo recoge datos   // v0.26 · sin chequeo diario · v0.27 · modo operación
    if (cambiado && (d.reest || []).some(function (r) { return r.modo === 'Viaje'; }) && !(S.verOrig && S.verOrig[x.iso])) html += '<button class="btn-ghost sm reest-mat" type="button" data-matnuevo="' + x.iso + '">＋ Tengo material nuevo hoy</button>';
    var fc = (d.fabrikCambios || []).filter(function (c) { return x.fabrik && norm(c.dia) === norm(x.fabrik); })[0];
    if (fc) html += '<div class="unpub warn">⚠ Fabrik ' + (fc.nuevo ? 'ha subido este día' : 'ha cambiado este día') + ' después de aprobar la semana' + (fc.aprobado ? ' (' + esc(fc.aprobado) + ')' : '') + '. Revisa si choca con tus extras; si hace falta, «Ha surgido algo».</div>';
    html += (x.fases || []).map(function (f) { return '<div class="variant-note fase"><span class="v-tag">' + esc(f.tipo) + '</span><span>' + esc(f.txt) + '</span></div>'; }).join('');
    html += (x.eventos || []).map(function (e) {
      return '<button class="notice" type="button" data-evento="' + esc(e.ID) + '"><span class="lbl">' + esc(e.TIPO || 'Evento') + (e.HORA ? ' · ' + esc(e.HORA) : '') + ' · ' + esc(e.BLOQUEA || '') + '</span><b>' + esc(e.EVENTO) + '</b>' +
        (e['CÓMO PROCEDER'] ? '<span class="txt">' + esc(e['CÓMO PROCEDER']) + '</span>' : '<span class="txt">Sin decidir cómo proceder</span>') + '</button>';
    }).join('');
    if (x.iso >= d.hoy && x.iso <= sumarDias(d.hoy, 7)) html += '<button class="surge" type="button" data-surge="' + x.iso + '">⚡ Ha surgido algo · reestructurar</button>';
    if (x.notaPlan) html += '<div class="variant-note"><span class="v-tag">Plan</span><span>' + esc(x.notaPlan) + '</span></div>';
    if (x.variantesNombres && x.variantesNombres.length) html += '<div class="variant-note">' + x.variantesNombres.map(function (n) {
      return '<span class="v-tag">' + esc(nombreVersion(n)) + '</span>'; }).join('') + '<span>Si compites, abre los desplegables naranjas de cada bloque: ahí está lo que cambia.</span></div>';
    if (!x.bloques.length) html += '<div class="empty">' + (x.iso === d.hoy ? 'Hoy' : 'Este día') + ' no hay nada programado. Descanso.</div>';
    var turno = null, turnoAct = {};
    nsAplicar(d, x);
    html += '<div class="blocks">' + x.bloques.map(function (b) {
      var sep = '';
      if (x.doble && b.turno !== turno) { turno = b.turno; sep = '<div class="turno">' + (turno === 'AM' ? '☀️ Mañana' : '🌙 Tarde') + '</div>'; }
      var tk = b.turno === 'PM' ? 'PM' : 'AM';
      if (!turnoAct[tk] && !/CANCELADO/.test(norm(b.estado))) { turnoAct[tk] = 1; sep += htmlSesionBarra(d, x, tk) + htmlActivacion(d, x.iso, tk); }
      return sep + bloque(b, x, d);
    }).join('') + (x.variantesExtra || []).map(bloqueExtra).join('') + '</div>' +
      (x.iso >= sumarDias(d.hoy, -1) ? '<button class="add-blk" type="button" data-nuevo-bloque="' + x.iso + '">＋ Añadir bloque <span>(entra en borrador)</span></button>' : '');
    if (x.notasDia && x.notasDia.length) html += '<details class="daynotes"><summary class="coach-sum">Más notas del coach</summary><div class="exp-body prose">' +
      x.notasDia.map(function (n) { return (n.titulo ? '<div class="part-lbl coach-t">' + esc(n.titulo) + '</div>' : '') + prosa(n.texto); }).join('') + '</div></details>';
    return html;
  }

  /** v0.36 · DN-27-55 · meta de sueño ≥8 h: sí/no diario, opcional. */
  function htmlSueno(d, x) {
    if (x.iso > d.hoy) return '';
    var v = (d.sueno || {})[x.iso] || '';
    return '<div class="sueno-dia"><span>😴 ¿Dormiste ≥8 h?</span><div class="seg" role="group" aria-label="Sueño de 8 horas o más">' +
      ['Sí', 'No'].map(function (o) { return '<button type="button" data-sueno="' + x.iso + '|' + o + '" aria-pressed="' + (v === o) + '">' + o + '</button>'; }).join('') + '</div><span class="hint">opcional</span></div>';
  }
  function guardarSueno(iso, v) {
    var m = S.data.sueno = S.data.sueno || {}, antes = m[iso]; m[iso] = antes === v ? '' : v; render();
    apiGuardar({ action: 'sueno', iso: iso, ok: m[iso] }).then(ok).catch(function (er) { m[iso] = antes; render(); toast(mensajeError(er.message)); });
  }
  /** v0.11 · Combustible e hidratación del día: desplegable aparte de la sesión. */
  function htmlCombustible(x) {
    var c = x.combustible; if (!c || !c.items) return '';
    return '<details class="fuel"><summary>⛽ Combustible e hidratación · ' + esc(c.titulo) + '</summary><div class="exp-body">' +
      c.items.map(function (i) { return '<div class="fuel-i"><b>' + esc(i.m) + '</b><span>' + esc(i.t) + '</span></div>'; }).join('') +
      (c.recuperacion ? '<div class="fuel-i rec"><b>Recuperar para la siguiente</b><span>' + esc(c.recuperacion) + '</span></div>' : '') +
      '<div class="hint">Calculado con tu peso y la carga del día y del siguiente. ' + esc(c.fuentes || '') + '. No sustituye a un nutricionista.</div></div></details>';
  }
  /** v0.29 · bloques de hoy o anteriores aún sin registro (para «✓ Todo hecho»). */
  // ---------- v0.41 · DNPM261203 · «Cerrar día»: lo pasado sin registrar se cierra de un toque ----------
  function bloquesPorRegistrar(d, x) {
    return x.bloques.filter(function (b) { return !b.opOculto && !/NO HACER|CANCELADO|PROPUESTA|OCULTO|BORRADOR/.test(norm(b.estado)) && norm(b.origen || '') !== 'CLASE' && !registroDe(x.iso, idPlanDe(x, b)); });
  }
  /** El día más reciente (hasta 3 atrás; hoy desde las 21:00) con bloques sin registrar, salvo los que se hayan dejado para luego. */
  function diaPorCerrar(d) {
    if (!d || !d.dias) return null;
    var no = leer('rte-cerrar-no') || [], tarde = new Date().getHours() >= 21, lim = sumarDias(d.hoy, -3);
    return d.dias.filter(function (x) { return x.iso === d.hoy && tarde && x.iso >= lim && no.indexOf(x.iso) < 0 && bloquesPorRegistrar(d, x).length; })   // v0.45 · los días pasados ya cuentan como hechos por defecto
      .sort(function (a, b) { return a.iso < b.iso ? 1 : -1; })[0] || null;
  }
  function avisoCerrarDia(d, L, bt) {
    var x = diaPorCerrar(d); if (!x) return;
    var n = bloquesPorRegistrar(d, x).length, cuando = x.iso === d.hoy ? 'Hoy' : x.iso === sumarDias(d.hoy, -1) ? 'Ayer' : cap(NOMBRE_DIA[x.nombre] || x.iso);
    av(L, '✅', 'Cerrar día · ' + cuando, '<p>' + n + (n === 1 ? ' bloque sin registrar' : ' bloques sin registrar') + '. Todo va como hecho; quitas lo que no hiciste.</p>' +
      bt('', 'data-cerrar-luego="' + x.iso + '"', 'Luego') + ' ' + bt('btn-primary', 'data-cerrar-dia="' + x.iso + '"', 'Cerrar día'), 'cerrar-' + x.iso);
  }
  function abrirCerrarDia(iso) {
    var d = S.data, x = d && d.dias.filter(function (y) { return y.iso === iso; })[0]; if (!x) return;
    var bl = bloquesPorRegistrar(d, x), chips = '';
    for (var k = 1; k <= 10; k++) chips += '<button type="button" class="rpe-chip" style="--c:' + rpeColor(String(k)) + '" data-cd-rpe="' + k + '" aria-pressed="false">' + k + '</button>';
    abrirHoja('<div class="row"><h2>Cerrar ' + esc(NOMBRE_DIA[x.nombre] || '') + ' ' + esc(diaMes(iso)) + '</h2><button class="btn-ghost" data-close type="button">Cerrar</button></div>' +
      '<div class="hint">Todo va marcado como hecho. Quita solo lo que <b>no</b> hiciste.</div><div class="pr-list">' +
      bl.map(function (b) { return '<label class="pr-row"><input type="checkbox" checked data-cd-id="' + esc(idPlanDe(x, b)) + '"> <span>' + esc(b.titulo || b.bloque || 'Bloque') + '</span></label>'; }).join('') + '</div>' +
      '<div class="part-lbl">' + escalaTxt('rpe').replace('RPE ', 'RPE de la sesión ') + ' · opcional</div><div class="chips" role="group" aria-label="RPE del 1 al 10">' + chips + '</div>' +
      '<button class="btn btn-primary" type="button" id="cd-ok">Cerrar día</button>');
    var rpe = '';
    $scrim.querySelectorAll('[data-cd-rpe]').forEach(function (c) {
      c.onclick = function () { rpe = rpe === c.dataset.cdRpe ? '' : c.dataset.cdRpe; $scrim.querySelectorAll('[data-cd-rpe]').forEach(function (z) { var on = z.dataset.cdRpe === rpe; z.classList.toggle('on', on); z.setAttribute('aria-pressed', String(on)); }); };
    });
    document.getElementById('cd-ok').onclick = function () {
      var b = this, hechos = [], no = [];
      $scrim.querySelectorAll('[data-cd-id]').forEach(function (c) { (c.checked ? hechos : no).push(c.dataset.cdId); });
      b.disabled = true; b.textContent = 'Guardando…';
      api({ action: 'registrar_dia', iso: iso, hechos: hechos, no: no, rpe: rpe, ver: d.semana }).then(ok).then(function (r) {
        cerrarHoja(); aplicarSemana(r.semana); render();
        toast('Día cerrado · ' + hechos.length + ' hecho' + (hechos.length === 1 ? '' : 's') + (no.length ? ' · ' + no.length + ' no' : ''));
      }).catch(function (er) { b.disabled = false; b.textContent = 'Cerrar día'; toast(mensajeError(er.message)); });
    };
  }
  function hayPorRegistrar(d, x) {
    return x.bloques.some(function (b) { return !b.opOculto && !/NO HACER|CANCELADO|PROPUESTA/.test(norm(b.estado)) && !registroDe(x.iso, idPlanDe(x, b)); });
  }
  /** v0.29 · activación 6–8′ antes del primer bloque de cada turno (plegada). */
  function htmlActivacion(d, iso, tk) {
    return '';   // v0.31.5 · regla de Pablo (19/11): el calentamiento general lo hace él; solo existe el bloque «Warm-up diario»
    var l = (d.activacion || {})[iso + '|' + tk];
    if (!l || !l.length) return '';
    return '<details class="activ"><summary>🔥 Activación 6–8′</summary><ul>' + l.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></details>';
  }
  /** v0.29 · «¿Cómo salieron ayer tus extras?»: resultado, RPE opcional y texto por bloque. */
  function htmlFeedbackAyer(d, x) {
    var L = d.feedbackAyer || []; if (x.iso !== d.hoy || !L.length) return '';
    var F = S.fbAy = S.fbAy || {};
    return '<section class="fb-ayer" aria-label="Feedback de ayer"><h3>¿Cómo salieron ayer tus extras?</h3>' + L.map(function (e) {
      var v = F[e.id] || {};
      return '<div class="fb-i" data-fbi="' + esc(e.id) + '"><b>' + esc(e.titulo) + (e.codigos ? ' <span class="hint">' + esc(nombresCodigos(e.codigos)) + '</span>' : '') + '</b>' +
        '<div class="seg" role="group" aria-label="Resultado">' + ['Completado', 'A medias', 'No salió'].map(function (r) {
          return '<button type="button" data-fbr="' + esc(e.id) + '|' + r + '" aria-pressed="' + (v.res === r) + '">' + r + '</button>'; }).join('') + '</div>' +
        '<div class="chips fb-rpe" role="group" aria-label="RPE (opcional)">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (k) {
          return '<button type="button" class="rpe-chip' + (String(k) === String(v.rpe) ? ' on' : '') + '" style="--c:' + rpeColor(String(k)) + '" data-fbrpe="' + esc(e.id) + '|' + k + '">' + k + '</button>'; }).join('') + '</div><div class="hint">' + escalaTxt('rpe', false) + '</div>' +
        '<textarea class="inp" rows="2" data-fbtxt="' + esc(e.id) + '" placeholder="Qué pasó y por qué (opcional)">' + esc(v.txt || '') + '</textarea></div>';
    }).join('') + '<button class="btn btn-primary" type="button" data-fb-guardar>Guardar</button></section>';
  }
  function esMetcon(b) {
    return /METCON|\bWOD\b|ACONDICIONAMIENTO|CONDITIONING/.test(norm(b.titulo)) || b.partes.some(function (p) { return /^\s*METCON\s*:/.test(norm(p.texto)); });
  }

  function claseIntensidad(t) {
    t = String(t || ''); var n = norm(t);
    if (t.indexOf('🟢') >= 0 || /VERDE|TECNIC/.test(n)) return 'var(--z-tec)';
    if (t.indexOf('🔵') >= 0 || /AZUL/.test(n)) return 'var(--z-low)';
    if (t.indexOf('🟠') >= 0 || /NARANJA/.test(n)) return 'var(--rpe-mid)';
    if (t.indexOf('🔴') >= 0 || /ROJO/.test(n)) return 'var(--rpe-high)';
    return rpeColor(t);
  }

  /** v0.31.3 · los estímulos se enseñan por su nombre, nunca por el código interno. */
  function nombresCodigos(cods) { var N = (S.data && S.data.nombresEst) || {}; return String(cods || '').split(/[|,\s]+/).filter(Boolean).map(function (c) { return N[c] || c; }).join(' · '); }
  function bloque(b, x, d) {
    if (norm(b.estado) === 'CANCELADO') {   // v0.22 · cancelado: plegado y reactivable
      var idc = idPlanDe(x, b);
      return '<details class="block cancel' + (b.extra ? ' extra' : '') + '"><summary><span class="b-num' + (b.extra ? ' ex' : '') + '">✕</span><span class="b-title">' + esc(b.titulo) + '</span><span class="tag">Cancelado</span></summary>' +
        '<div class="exp-body"><div class="hint">No se hace y no cuenta para las metas. No está en pendientes.</div>' +
        b.partes.filter(function (p) { return p.tipo === 'main'; }).map(function (p) { return '<div class="board small">' + esc((p.etiqueta ? p.etiqueta + '\n' : '') + p.texto) + '</div>'; }).join('') +
        '<div class="b-acc"><button type="button" class="btn sm" data-reactivar="' + esc(idc) + '">↺ Reactivar</button></div></div></details>';
    }
    if (b.opOculto) {   // v0.27 · modo operación: lo de Fabrik que no aplica va plegado
      return '<details class="block cancel"><summary><span class="b-num">🩺</span><span class="b-title">' + esc(b.titulo) + '</span><span class="tag">' + esc(b.opOculto) + '</span></summary>' +
        '<div class="exp-body"><div class="hint">Modo operación: este bloque de Fabrik no se hace hoy. Se enseña solo como referencia; Fabrik no se modifica.</div>' +
        b.partes.filter(function (p) { return p.tipo === 'main'; }).map(function (p) { return '<div class="board small">' + esc((p.etiqueta ? p.etiqueta + '\n' : '') + p.texto) + '</div>'; }).join('') + '</div></details>';
    }
    var todo = b.partes.map(function (p) { return p.etiqueta + '\n' + p.texto; }).join('\n');
    var mk = marcasKilos();
    var ctxB = { bloque: movimientoEn(b.titulo, mk), desdePower: /DEL POWER SNATCH/.test(norm(todo)), baseBloque: baseDeParte(todo, mk), limBloque: limitante(b.titulo, mk) };
    var pctB = infoPctBloque(b, x, d, ctxB, mk);   // v0.36 · % sobre qué movimiento + % propuesto por la IA
    function parte(p) {
      var ctx = { bloque: ctxB.bloque, desdePower: ctxB.desdePower, baseBloque: ctxB.baseBloque, parte: movimientoEn(p.texto, mk) || movimientoEn(p.etiqueta, mk),
        limBloque: ctxB.limBloque, limParte: limiteDeParte(p, mk), forzado: ctxB.forzado, ia: p.tipo === 'main' ? pctB.ia : null };
      var etq = p.tipo === 'adapt' ? '' : p.etiqueta;
      var tm = tmBoton(p, b, x);
      return '<div class="part' + (tm ? ' has-tm' : '') + '">' + tm + (etq ? '<div class="part-lbl">' + esc(etq) + '</div>' : '') +
        (p.texto ? '<div class="board' + (p.tipo !== 'main' ? ' small' : '') + '">' + pizarra(p.texto, ctx) + '</div>' : '') + '</div>';
    }
    var prep = b.partes.filter(function (p) { return p.tipo === 'prep'; });
    var main = b.partes.filter(function (p) { return p.tipo === 'main'; });
    var adapt = b.partes.filter(function (p) { return p.tipo === 'adapt'; });
    var notas = '';
    if (b.wod) {
      var campos = [['material', 'Material'], ['carga', 'Carga'], ['intensidad', 'Intensidad'], ['formato', 'Formato'], ['modalidad', 'Modalidad'], ['notas', 'Estrategia'], ['objetivo', 'Objetivo'], ['limitantes', 'Limitantes']];
      notas += '<dl class="meta">' + campos.filter(function (c) { return b.wod[c[0]]; }).map(function (c) {
        return '<dt class="coach-t">' + c[1] + '</dt><dd class="prose">' + prosa(b.wod[c[0]]) + '</dd>';
      }).join('') + '</dl>';
    }
    if (b.nota) notas += '<div class="prose">' + prosa(b.nota) + '</div>';
    if (b.opNota) notas = '<div class="unpub op-nota">🩺 ' + esc(b.opNota) + '</div>' + notas;

    var gk = b.extra ? x.iso + '|' + b.id : sumarDias(d.semana, DIAS7.indexOf(b.fabrikDia || x.nombre)) + '|' + b.n, gr = (d.grabacion || {})[gk];
    var cam = gr && gr.reels && gr.reels.length ? '<span class="b-cam" title="Encaja en un reel">📷</span>' : '';
    var pP = protocoloP(b);
    var cab = b.extra ?
      '<div class="b-head"><span class="b-num ex">+</span><span class="b-title">' + esc(b.titulo) + '</span>' + cam +
        (b.intensidad ? '<span class="b-rpe" style="--c:' + claseIntensidad(b.intensidad) + '">' + esc(b.intensidad.replace(/[🟢🔵🟠🔴]\s*/gu, '') || '●') + '</span>' : '') + '</div>' +
        '<div class="b-tags"><span class="tag ex">' + (b.fabrikAjeno ? 'FABRIK · otra semana' : 'EXTRA') + '</span>' + (b.min ? '<span class="tag">⏱ ' + esc(b.min) + '′</span>' : '') +
        (esIA(b) ? '<span class="tag ia">Estímulo IA</span>' : '') + (b.codigos ? '<span class="tag">' + esc(nombresCodigos(b.codigos)) + '</span>' : '') + (norm(b.estado) === 'BORRADOR' ? '<span class="tag draft">Borrador</span>' : '') + '</div>' :
      '<div class="b-head"><span class="b-num">' + (b.n || '•') + '</span><span class="b-title">' + esc(b.titulo) + (pP ? ' <span class="b-p" title="Protocolo al que se asocia">(' + pP + ')</span>' : '') + '</span>' + cam +
        (b.rpe ? '<span class="b-rpe" style="--c:' + rpeColor(b.rpe) + '">RPE ' + esc(b.rpe) + '</span>' : '') + '</div>';

    var est = norm(b.estado), tagEst = est === 'NO HACER' ? '<div class="b-state no">No hacer · en el banco de pendientes <button type="button" class="btn-ghost sm" data-reactivar="' + esc(idPlanDe(x, b)) + '">↺ Volver a programar</button></div>' :
      est === 'PROPUESTA' ? '<div class="b-state prop">Propuesta de cambio · pendiente de tu aprobación</div>' :
      est === 'PROPUESTA · NO HACER' ? '<div class="b-state prop">Propuesta: no hacer este bloque</div>' : '';
    if (b.clave) tagEst += '<div class="b-clave">🎯 Clave para tus carencias · ' + esc(b.clave) + '</div>';
    if (esIA(b)) tagEst += htmlMotivoIA(b);
    if (b.editado && !b.extra) tagEst += '<div class="b-state">✎ Editado por ti: la recarga de Fabrik no lo cambia.</div>';
    if (b.refCambio) tagEst += '<div class="b-state warn">⚠ Este hueco de Fabrik era «' + esc(b.refCambio) + '» cuando se programó: el orden ha cambiado. Revisa el bloque antes de entrenar.</div>';
    var grab = gr ? '<details class="grab"><summary>📷 Grabación' + (gr.reels.length ? ' · ' + esc(gr.reels.map(function (r) { return r.idea; }).join(' · ')) : ' · story') + '</summary><div class="exp-body">' +
      gr.reels.map(function (r) { return '<div class="grab-i"><b>📷 Reel · ' + esc(r.idea) + '</b>' + (r.formato ? '<span class="hint">' + esc(r.formato) + '</span>' : '') + (r.hook ? '<span class="hint">Hook: ' + esc(r.hook) + '</span>' : '') + '<span>Ángulo: ' + esc(r.angulo) + '</span></div>'; }).join('') +
      (gr.story ? '<div class="grab-i"><b>' + esc(gr.story.tipo) + '</b><span>Ángulo: ' + esc(gr.story.angulo) + '</span><span>' + esc(gr.story.materiales) + '</span></div>' : '') + '</div></details>' : '';
    var accMet = esMetcon(b) && !b.extra ? '<div class="b-acc"><button type="button" class="btn-ghost sm" data-guardar-wod="' + esc(JSON.stringify({ iso: x.iso, n: b.n })) + '">☆ Guardar WOD</button></div>' : '';
    var idMov = b.extra ? b.id : b.idPlan, puedeMover = idMov && !/^PROPUESTA/.test(est) && !/NO HACER|CANCELADO|OCULTO/.test(est);
    var botonMover = puedeMover ? '<button type="button" class="btn-ghost sm" data-mover="' + esc(S.dia + '|' + idMov) + '">↔ Mover' + (b.extra && esBloqueCarrera(b) || /W03/.test(b.codigos || '') ? ' / intercambiar' : '') + '</button>' : '';
    var puedeCambiar = b.extra && !b.fabrikAjeno && /^(BORRADOR|PROGRAMADO)$/.test(est) && !/FUSION|COMPETI|FABRIK/.test(norm(b.origen || ''));   // v0.44 · también carrera y ergo (20′ de erg → carrera Z2)
    var accExtra = b.extra && !/^PROPUESTA/.test(est) ? '<div class="b-acc">' + botonMover + (puedeCambiar ? '<button type="button" class="btn-ghost sm" data-cambiar-est="' + esc(b.id) + '">⇄ Estímulo</button>' : '') + (norm(b.origen) === 'FUSION' ? '<button type="button" class="btn-ghost sm" data-desfusionar="' + esc(b.id) + '">↶ Deshacer fusión</button>' : '') + (est === 'BORRADOR' ? '<button type="button" class="btn-ghost sm" data-borrar-bloque="' + esc(b.id) + '">Quitar borrador</button>' : '') +
      '<button type="button" class="btn-ghost sm" data-plantilla="' + esc(b.id) + '">☆ Guardar como plantilla</button></div>' : (botonMover ? '<div class="b-acc">' + botonMover + '</div>' : '');
    if (norm(b.origen || '') === 'CLASE') tagEst = '<div class="b-state clase">👥 Para la clase · no es para ti (no cuenta en tus metas)</div>' + tagEst;   // v0.31.4
    return '<article class="block' + (b.extra ? ' extra' : '') + (norm(b.origen || '') === 'CLASE' ? ' clase' : '') + (b.clave ? ' clave' : '') + (est === 'NO HACER' ? ' off' : '') + (/^PROPUESTA/.test(est) ? ' prop' : '') + '" id="b-' + esc(b.n) + '">' + cab + tagEst + htmlNotaSesionBloque(b) +
      (prep.length ? '<details><summary>Calentamiento y activación</summary><div class="exp-body">' + prep.map(parte).join('') + '</div></details>' : '') +
      pctB.html + main.map(parte).join('') + (b.alternativas ? '<details class="alt"><summary>↔ Alternativas · elige según con quién entrenas</summary><div class="exp-body"><div class="prose-n pre">' + esc(b.alternativas) + '</div></div></details>' : '') +
      (adapt.length ? '<details><summary>Adaptaciones</summary><div class="exp-body">' + adapt.map(parte).join('') + '</div></details>' : '') +
      (notas ? '<details><summary class="coach-sum">Notas del coach</summary><div class="exp-body">' + notas + '</div></details>' : '') +
      (b.variantes || []).map(function (v) { return htmlVariante(v, parte); }).join('') +
      grab + accMet + accExtra + filaRegistro(d, x, b) +
      '</article>';
  }

  // ---------- v0.36 · % por bloque: movimiento elegido (APP · % BLOQUE) y % propuesto por la IA (MOTOR · % IA) ----------
  //  · Por defecto, el movimiento entrenado; en complejos («FRONT SQUAT + SPLIT JERK»), el limitante (RM más bajo).
  //  · «% sobre: Split jerk (110 kg) ▾» abre la lista de todos los movimientos con marca; la elección se guarda por bloque en el Sheet.
  //  · La IA propone un % (regla del servidor, pctIaApi_) y se acepta o se mantiene el de Gabi; la decisión también se guarda.
  function clavePct(x, b) { return x.iso + '|' + idPlanDe(x, b); }
  function prepararPctBloque(lista) {
    S.pctBloque = {};
    (lista || []).forEach(function (r) { if (r.CLAVE) S.pctBloque[r.CLAVE] = { mov: r.MOVIMIENTO || '', decision: r['DECISIÓN'] || '', pctIa: r.PCT_IA || '' }; });
    guardar('rte-pctb', lista || []);
  }
  function pctBloqueDe(k) { if (!S.pctBloque) prepararPctBloque(leer('rte-pctb') || []); return S.pctBloque[k] || {}; }
  /** Números de % de las líneas principales (≤150) y el mayor (el top set de Gabi). */
  function pctsDe(partes) {
    var out = [];
    partes.forEach(function (p) { String(p.texto || '').split('\n').forEach(function (l) { var m; RE_PCT.lastIndex = 0; while ((m = RE_PCT.exec(norm(l)))) m[1].replace(/%/g, '').split('/').forEach(function (v) { var n = parseFloat(v.replace(',', '.')); if (n > 0 && n <= 150) out.push(n); }); }); });
    RE_PCT.lastIndex = 0;
    return out;
  }
  function infoPctBloque(b, x, d, ctxB, mk) {
    var vacio = { html: '', ia: null };
    if (b.opOculto || /NO HACER|CANCELADO/.test(norm(b.estado))) return vacio;
    var main = b.partes.filter(function (p) { return p.tipo === 'main'; }), pcts = pctsDe(main);
    if (!pcts.length) return vacio;
    var k = clavePct(x, b), sel = pctBloqueDe(k), nombres = Object.keys(mk).sort();
    if (sel.mov && mk[sel.mov] > 0) ctxB.forzado = sel.mov;
    // movimiento efectivo: el de la primera línea con % (con la misma prioridad que los kilos)
    var mov = null, auto = '';
    main.some(function (p) {
      var ctx = { bloque: ctxB.bloque, desdePower: ctxB.desdePower, baseBloque: ctxB.baseBloque || baseDeParte(p.texto, mk), parte: movimientoEn(p.texto, mk) || movimientoEn(p.etiqueta, mk), limBloque: ctxB.limBloque, limParte: limiteDeParte(p, mk), forzado: ctxB.forzado };
      return String(p.texto || '').split('\n').some(function (l) { if (!/\d\s*%/.test(l)) return false; mov = baseLinea(l, ctx, mk); if (!ctxB.forzado && (limitante(l, mk) || ctx.limParte || ctxB.limBloque) === mov) auto = 'limitante del complejo'; return true; });
    });
    var rm = mov && mk[mov], top = Math.max.apply(null, pcts), rpeObj = Math.max.apply(null, (String(b.rpe || b.intensidad || '').match(/\d+(?:[.,]\d+)?/g) || ['0']).map(function (v) { return parseFloat(v.replace(',', '.')); })) || 0;
    var fr = mov ? fechaRm(mov) : '';
    var lista = '<div class="pct-menu" role="listbox" aria-label="Movimiento para el %">' +
      '<button type="button" role="option" aria-selected="' + !ctxB.forzado + '" data-pct-mov="' + esc(JSON.stringify({ k: k, mov: '', iso: x.iso, b: b.titulo })) + '">Automático <span class="hint">(lo detecta la app)</span></button>' +
      nombres.map(function (n) { return '<button type="button" role="option" aria-selected="' + (ctxB.forzado === n) + '" data-pct-mov="' + esc(JSON.stringify({ k: k, mov: n, iso: x.iso, b: b.titulo })) + '">' + esc(cap(n)) + ' <b>' + esc(fmtNum(mk[n])) + ' kg</b></button>'; }).join('') + '</div>';
    var chip = '<details class="pct-sel"><summary><span class="pct-lbl">% sobre:</span> <b>' + (mov ? esc(cap(mov)) + (rm ? ' (' + esc(fmtNum(rm)) + ' kg)' : ' (sin marca)') : 'elige movimiento') + '</b> ▾' +
      (ctxB.forzado ? ' <span class="tag">elegido</span>' : auto ? ' <span class="hint">' + auto + '</span>' : '') + (fr ? ' <span class="hint">· RM del ' + esc(aTxt(fr).slice(0, 5)) + '</span>' : '') + '</summary>' + lista + '</details>';
    // % de la IA
    var P = (S.pctIA || {})[k], ia = null, nota = '';
    if (!P && mov) pedirPctIA({ clave: k, fecha: x.iso, bloque: (b.extra ? 'EXTRA · ' : b.n + ': ') + b.titulo, movimiento: mov, pctGabi: top, rpeObj: rpeObj }, d);
    if (P && P.movimiento === nomMarca(mov)) {
      var dec = sel.decision !== undefined && sel.decision !== '' ? sel.decision : P.decision || '';
      var txtAj = (P.ajuste > 0 ? '+' : '−') + fmtPct(Math.abs(P.ajuste)) + ' %';
      var datos = esc(JSON.stringify({ k: k, iso: x.iso, b: (b.extra ? 'EXTRA · ' : b.n + ': ') + b.titulo, ia: P.pctIa, g: P.pctGabi }));
      if (P.ajuste) {
        ia = { delta: P.ajuste, aceptada: dec === 'IA', visible: dec !== 'GABI' };
        nota = dec === 'IA' ? '<div class="pct-ia-n ok" role="status"><span>✓ Usas el % de la IA: <b>' + fmtPct(P.pctIa) + ' %</b> (' + txtAj + ') · ' + esc(P.porque) + '</span><button type="button" class="btn-ghost sm" data-pct-dec="' + datos + '" data-v="">Deshacer</button></div>' :
          dec === 'GABI' ? '<div class="pct-ia-n off" role="status"><span>Mantienes el % de Gabi · la IA proponía ' + fmtPct(P.pctIa) + ' %</span><button type="button" class="btn-ghost sm" data-pct-dec="' + datos + '" data-v="">Cambiar</button></div>' :
          '<div class="pct-ia-n" role="status"><span><b>IA propone ' + fmtPct(P.pctIa) + ' %</b> (' + txtAj + '): ' + esc(P.porque) + '</span><span class="pct-acc"><button type="button" class="btn sm pct-ok" data-pct-dec="' + datos + '" data-v="IA">Aceptar</button>' +
            '<button type="button" class="btn-ghost sm" data-pct-dec="' + datos + '" data-v="GABI">Mantener Gabi</button></span></div>';
      } else nota = '<div class="pct-ia-n neutro"><span>IA: de acuerdo con el ' + fmtPct(P.pctGabi) + ' % de Gabi · ' + esc(P.porque) + '</span></div>';
    }
    return { html: '<div class="pct-bloque">' + chip + nota + '</div>', ia: ia };
  }
  /** Pide al servidor las propuestas de un día en una sola llamada (una vez por bloque y sesión). Solo de hoy en adelante (7 días). */
  function pedirPctIA(item, d) {
    if (!d || item.fecha < d.hoy || item.fecha > sumarDias(d.hoy, 7)) return;
    S.pctIAPedido = S.pctIAPedido || {};
    if (S.pctIAPedido[item.clave]) return;
    S.pctIAPedido[item.clave] = 1;
    (S._pctCola = S._pctCola || []).push(item);
    if (!S._pctRetener) programarPct();
  }
  function programarPct() {
    if (S._pctT || !(S._pctCola || []).length) return;
    S._pctT = setTimeout(function () {
      var cola = S._pctCola || []; S._pctCola = []; S._pctT = null;
      if (!cola.length || !navigator.onLine || !auth.currentUser) { cola.forEach(function (i) { delete S.pctIAPedido[i.clave]; }); S._pctPrec = null; return; }
      var c = S.data && S.data.ciclo, fase = c && c.fases && c.fases[c.actual] ? c.fases[c.actual].nombre : '';
      api({ action: 'pct_ia', bloques: cola, fase: fase }).then(function (r) {
        if (!r.ok) throw new Error(r.error);
        S.pctIA = S.pctIA || {};
        (r.propuestas || []).forEach(function (p) { S.pctIA[p.clave] = p; });
        if (!S.vista) repintarDia(true);   // v0.46 · solo el día (antes se reconstruía toda la app)
      }).catch(function () { cola.forEach(function (i) { delete S.pctIAPedido[i.clave]; }); S._pctPrec = null; });
    }, 60);
  }

  // ---------- rendimiento y mejora: mis notas + recomendación (editable, con «Restaurar») ----------
  function notaBloqueDe(d, iso, id) { return (d.notasBloque || []).filter(function (n) { return aIso(n.FECHA) === iso && n.ID_PLAN === id; })[0] || null; }
  /** v0.50 · «Rendimiento y mejora» de un bloque (recomendación editable con «Restaurar»); lo pinta la ventana «Rendimiento de la sesión» (pend.js). Sin «Mis notas»: la nota es de la sesión. */
  function htmlRendBloque(d, x, b) {
    var id = idPlanDe(x, b), n = notaBloqueDe(d, x.iso, id), auto = recomendar(b, x), rec = n && n['RECOMENDACIÓN'] ? n['RECOMENDACIÓN'] : auto;
    var ref = esc(JSON.stringify({ iso: x.iso, id: id, bloque: (b.extra ? 'EXTRA · ' : b.n + ': ') + b.titulo }));
    return '<div class="part-lbl">Rendimiento y mejora · en qué centrarte y cómo afrontarlo' + (n && n['RECOMENDACIÓN'] ? ' <span class="tag">editada</span>' : '') + '</div>' +
      '<textarea class="inp" rows="6" data-rend-rec>' + esc(rec) + '</textarea>' +
      '<div class="b-acc"><button type="button" class="btn-ghost sm" data-rend-restaurar="' + ref + '"' + (n && n['RECOMENDACIÓN'] ? '' : ' hidden') + '>↺ Restaurar recomendación</button>' +
      '<button type="button" class="btn sm" data-rend-guardar="' + ref + '">Guardar</button></div>';
  }
  var GIMN = /T2B|TOES TO|C2B|CHEST TO BAR|PULL[- ]?UPS?|HSPU|MUSCLE UP|BMU|RMU|DIPS?\b|K2E|V-UPS/, CARGA_M = /THRUSTER|WALL BALL|CLEAN|SNATCH|DEADLIFT|LUNGE|DEVIL|OVERHEAD SQUAT|OHS|DB /;
  function partir(n, gimn) {
    if (n < 10) return 'unbroken';
    if (gimn) { var a = Math.ceil(n * 0.4), b2 = Math.ceil((n - a) / 2); return a + '+' + b2 + '+' + (n - a - b2) + ' (para antes del fallo, 3–5″ de descanso)'; }
    var h = Math.ceil(n / 2); return n <= 15 ? 'unbroken o ' + h + '+' + (n - h) : h + '+' + (n - h) + ' (descanso de 3 respiraciones)';
  }
  /** Recomendación automática del bloque: foco + cómo partir series y repartir el ritmo. Siempre editable. */
  function recomendar(b, x) {
    var txt = b.partes.map(function (p) { return p.texto; }).join('\n'), T = norm(txt), out = [];
    var obj = b.wod && (b.wod.objetivo || b.wod.notas), foco = obj ? String(obj).split(/\n|\. /)[0] : String(b.nota || '').split(/\n\n|\. /)[0];
    if (esMetcon(b)) {
      var cap = T.match(/TIME\s*CAP\s*(\d+)/), sets = T.match(/(\d+)\s*SETS/), am = T.match(/AMRAP\s*(\d+)\s*'/g), ev = T.match(/EVERY\s*(\d+)\s*'\s*X\s*(\d+)/), on = T.match(/(\d+)\s*'\s*ON\s*X\s*(\d+)\s*'\s*OFF/);
      if (ev) out.push('Formato: cada ' + ev[1] + '′ × ' + ev[2] + '. Acaba cada ronda con 30–45″ de margen; si en la 1ª te sobran menos de 20″, parte antes las series largas.');
      else if (on) out.push('Formato: ' + on[1] + '′ de trabajo / ' + on[2] + '′ de descanso. Ritmo del 85–90 % en cada ventana: puedes apretar más que en un AMRAP continuo porque descansas.');
      else if (am && am.length > 1) out.push('Doble AMRAP: sal al 80–85 % en el primero y guarda un punto para el segundo; la diferencia de rondas entre ambos no debería pasar de 1.');
      else if (am) out.push('AMRAP: ritmo constante desde el minuto 1 (que la última ronda salga casi igual que la primera). Transiciones de menos de 5″.');
      else if (cap && sets) { var pr = Math.floor(+cap[1] * 60 / +sets[1]); out.push('Time cap ' + cap[1] + '′ con ' + sets[1] + ' sets: ~' + Math.floor(pr / 60) + '′' + ('0' + pr % 60).slice(-2) + '″ por set como mucho, contando transiciones. Si el primer set pasa de ahí, parte antes.'); }
      else if (cap) out.push('Time cap ' + cap[1] + '′: reparte el esfuerzo para no quedarte sin terminar; mejor un ritmo que puedas mantener que salir a tope.');
      txt.split('\n').forEach(function (l) {
        var m = norm(l).match(/^\s*(\d+)(?:\/(\d+))?\s+(?:M\s+)?([A-Z].{2,40})/); if (!m || /SETS|ROUNDS|RONDAS|REST|CAL|M\b/.test(m[3].slice(0, 5))) return;
        var n = +m[1], mov = m[3].trim(), gimn = GIMN.test(mov);
        if (/UNBROKEN/.test(mov)) { out.push(mov.replace(/\s*UNBROKEN/, '') + ': pide unbroken; si no salen, baja reps antes que romper.'); return; }
        if (/BURPEE/.test(mov)) { out.push(n + ' burpees: ritmo fijo (1 cada 4–5″), sin parar.'); return; }
        if (/DOUBLE UNDER|\bDU\b/.test(mov) && n >= 30) { out.push(n + ' DU: unbroken si las dominas; si no, ' + Math.ceil(n / 2) + '+' + Math.floor(n / 2) + '.'); return; }
        if ((gimn || CARGA_M.test(mov)) && n >= 10) out.push(n + ' ' + cap1(mov) + ': ' + partir(n, gimn) + '.');
      });
      if (/ROW|SKI|BIKE|CALORIES|CAL\b/.test(T)) out.push('Ergos: entra a un ritmo que te deje hablar con frases cortas; recupera ahí, no en la barra.');
      out.push('Respira antes de cada levantamiento y prioriza la técnica en la barra cuando suban las pulsaciones.');
    } else if (/SNATCH|CLEAN|JERK/.test(norm(b.titulo))) {
      out.push('Máxima intención de velocidad en cada repetición; recepción alta, estable y sólida.', 'Respeta los %: si una repetición sale lenta o te desplazas, repite la carga en vez de subir.', 'Entre series: 1 repetición visualizada del gesto y respiración nasal para bajar pulsaciones.');
    } else if (/SQUAT|DEADLIFT|PRESS|STRENG|FUERZA/.test(norm(b.titulo))) {
      out.push('Cada repetición con la misma trayectoria y bracing; intención de velocidad en la subida.', 'Deja el RIR que pide el bloque: la última repetición debe salir limpia.');
    } else if (/CARRERA|Z6|Z2|Z4|Z5/.test(norm((b.origen || '') + ' ' + b.titulo))) {
      out.push('Manda la referencia del plan (ritmo/FC/RPE), no las sensaciones del primer minuto.', 'Apunta al acabar los datos que pide el bloque: sirven para ajustar la semana siguiente.');
    } else out.push('Calidad antes que cantidad: para 1–2 repeticiones antes del fallo (RIR 2).');
    return (foco ? 'Foco: ' + foco.replace(/\s+/g, ' ').trim() + '\n' : '') + out.map(function (o) { return '• ' + o; }).join('\n');
  }
  function cap1(s) { s = String(s || '').toLowerCase(); return s.charAt(0).toUpperCase() + s.slice(1); }

  // ---------- registro de lo realizado (APP · REGISTRO) ----------
  function idPlanDe(x, b) { return b.extra ? b.id : (b.idPlan || 'F-' + (b.fabrikDia || x.nombre) + '-' + b.n); }
  function registroDe(iso, idPlan) {
    var f = aTxt(iso);
    return (S.data.registro || []).filter(function (r) { return (r.FECHA === f || aIso(r.FECHA) === iso) && r.ID_PLAN === idPlan; })[0] || null;
  }
  // ---------- v0.34 · valorar el bloque y apuntar el resultado: misma experiencia que la app de Gabi ----------
  //  · «Valora el bloque» (plegable): toca un RPE 1–10 y se guarda al instante (sin botón); el resumen enseña RPE y resultado.
  //  · Un metcon sin resultado abre «Tu resultado» solo tras el primer RPE. Si no, «＋ Apuntar mi resultado».
  //  · «Tu resultado»: nivel RX/Adaptado, tipo (for time · AMRAP · máx. · carga · cal/km) y campos a medida (tiempo mm:ss).
  //  · Contrato intacto: va a APP · REGISTRO › «DATOS (parciales/vatios)» con el formato que ya sincroniza con Gabi
  //    («12:10» · «CAP + 126 reps» · «7 rondas + 9 reps» · «26 reps», + « · Adaptado: qué cambiaste»).
  var TIPOS_RES = [['Tiempo', 'For time'], ['AMRAP', 'AMRAP'], ['Máximo', 'Máx. reps/cal/m'], ['Carga', 'Carga (kg)'], ['Máquina', 'Cal / km']];
  function tipoResultadoDe(b) {
    var t = norm((b.titulo || '') + '\n' + (b.partes || []).map(function (p) { return p.texto; }).join('\n'));
    if (/AMRAP/.test(t) && !/TIME CAP|FOR TIME/.test(t)) return 'AMRAP';
    if (/FOR TIME|TIME CAP|\bRFT\b|\d+\s*ROUNDS FOR/.test(t)) return 'Tiempo';
    if (!esMetcon(b)) return 'Carga';
    if (/\bRM\b|HEAVY|MAX LOAD|CARGA MAX/.test(t)) return 'Carga';
    if (/(EMOM|EVERY|INTERVAL)/.test(t) && /(CAL|ROW|SKI|BIKE|ERG|RUN|\bKM\b)/.test(t)) return 'Máquina';
    if (/\bMAX\b/.test(t)) return 'Máximo';
    return 'Tiempo';
  }
  /** Texto de DATOS → campos del formulario. null si no es un resultado reconocible (parciales, vatios…). */
  function leerResultado(txt) {
    var t = String(txt || '').trim(), m; if (!t) return null;
    var o = { nivel: 'RX', adapt: '' };
    if ((m = t.match(/^(.*?)\s*·\s*(RX|Adaptado)(?::\s*(.*))?$/i))) { t = m[1]; o.nivel = /^a/i.test(m[2]) ? 'Adaptado' : 'RX'; o.adapt = (m[3] || '').trim(); }
    if ((m = t.match(/^CAP \+ (\d+) reps$/i))) { o.tipo = 'Tiempo'; o.cap = true; o.reps = m[1]; }
    else if (/^\d{1,3}:\d{2}(?::\d{2})?$/.test(t)) { o.tipo = 'Tiempo'; o.tiempo = t; }
    else if ((m = t.match(/^(\d+) rondas?(?: \+ (\d+) reps)?$/i))) { o.tipo = 'AMRAP'; o.rondas = m[1]; o.reps = m[2] || ''; }
    else if ((m = t.match(/^([\d.,]+) (reps|cal|m)$/i))) { o.tipo = 'Máximo'; o.valor = m[1]; o.unidad = m[2].toLowerCase(); }
    else if ((m = t.match(/^([\d.,]+) kg$/i))) { o.tipo = 'Carga'; o.kg = m[1]; }
    else if ((m = t.match(/^(?:([\d.,]+) cal)?(?:\s*·\s*)?(?:([\d.,]+) km)?$/i)) && (m[1] || m[2])) { o.tipo = 'Máquina'; o.cal = m[1] || ''; o.km = m[2] || ''; }
    else return null;
    return o;
  }
  function segRes(id, opciones, sel) {
    return '<div class="seg" role="group" id="' + id + '">' + opciones.map(function (o) { return '<button type="button" data-val="' + esc(o[0]) + '" aria-pressed="' + (o[0] === sel) + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>';
  }
  function camposResultado(tipo, E) {
    E = E || {};
    if (tipo === 'Tiempo') return '<div class="rs-row"><div><label for="rs-t-m">Tiempo</label>' + campoTiempo('rs-t', E.tiempo) + '<div class="hint">Minutos y segundos. Las horas solo si pasas de 60 min.</div></div></div>' +
      '<label class="chk"><input type="checkbox" id="rs-cap"' + (E.cap ? ' checked' : '') + '> No terminé (time cap)</label>' +
      '<div id="rs-capw"' + (E.cap ? '' : ' hidden') + '><label for="rs-cr">Repeticiones hechas</label><input id="rs-cr" inputmode="numeric" placeholder="reps · ej. 152" value="' + esc(E.reps || '') + '"></div>';
    if (tipo === 'AMRAP') return '<div class="rs-row two"><div><label for="rs-ro">Rondas</label><input id="rs-ro" inputmode="numeric" placeholder="ej. 6" value="' + esc(E.rondas || '') + '"></div>' +
      '<div><label for="rs-re">Reps de la última ronda</label><input id="rs-re" inputmode="numeric" placeholder="ej. 14" value="' + esc(E.reps || '') + '"></div></div>';
    if (tipo === 'Máximo') return '<div class="rs-row two"><div><label for="rs-mv">Resultado</label><input id="rs-mv" inputmode="decimal" placeholder="ej. 85" value="' + esc(E.valor || '') + '"></div>' +
      '<div><label for="rs-mu">Unidad</label><select id="rs-mu">' + ['reps', 'cal', 'm'].map(function (u) { return '<option' + (E.unidad === u ? ' selected' : '') + '>' + u + '</option>'; }).join('') + '</select></div></div>';
    if (tipo === 'Carga') return '<div class="rs-row"><div><label for="rs-kg">Kilos</label><input id="rs-kg" inputmode="decimal" placeholder="kg · ej. 102.5" value="' + esc(E.kg || '') + '"></div></div>';
    return '<div class="rs-row two"><div><label for="rs-ca">Calorías</label><input id="rs-ca" inputmode="numeric" placeholder="cal · ej. 120" value="' + esc(E.cal || '') + '"></div>' +
      '<div><label for="rs-km">Distancia</label><input id="rs-km" inputmode="decimal" placeholder="km · ej. 4.2" value="' + esc(E.km || '') + '"></div></div><div class="hint">Rellena una de las dos o ambas.</div>';
  }
  function enlazarCamposResultado() {
    var cap = document.getElementById('rs-cap');
    var bloquear = function (v) { ['h', 'm', 's'].forEach(function (k) { var e = document.getElementById('rs-t-' + k); if (e) e.disabled = v; }); var w = document.getElementById('rs-t'); if (w) w.classList.toggle('off', v); };
    if (cap) { cap.onchange = function () { document.getElementById('rs-capw').hidden = !cap.checked; bloquear(cap.checked); }; if (cap.checked) bloquear(true); }
    enlazarTiempo('rs-t');
  }
  function num1(v) { return String(v || '').trim().replace(',', '.'); }
  /** Campos del formulario → texto de DATOS (o null si falta algo: ya avisa con un toast). */
  function textoResultado(y) {
    var t, m;
    if (y.tipo === 'Tiempo') {
      if (document.getElementById('rs-cap').checked) t = 'CAP + ' + (parseInt(val('rs-cr'), 10) || 0) + ' reps';
      else { m = leerTiempo('rs-t'); if (!m) { toast(m === null ? 'Revisa el tiempo: los segundos van de 0 a 59.' : 'Pon tu tiempo (minutos y segundos).'); return null; } t = m; }
    } else if (y.tipo === 'AMRAP') {
      var ro = parseInt(val('rs-ro'), 10); if (!(ro >= 0) || val('rs-ro') === '') { toast('Pon las rondas.'); return null; }
      var re = parseInt(val('rs-re'), 10) || 0; t = ro + ' rondas' + (re ? ' + ' + re + ' reps' : '');
    } else if (y.tipo === 'Máximo') {
      var v = num1(val('rs-mv')); if (!(parseFloat(v) >= 0) || v === '') { toast('Pon el resultado.'); return null; } t = v + ' ' + val('rs-mu');
    } else if (y.tipo === 'Carga') {
      var kg = num1(val('rs-kg')); if (!(parseFloat(kg) > 0)) { toast('Pon los kilos.'); return null; } t = kg + ' kg';
    } else {
      var ca = num1(val('rs-ca')), km = num1(val('rs-km')); if (!(parseFloat(ca) > 0) && !(parseFloat(km) > 0)) { toast('Pon calorías, distancia o las dos.'); return null; }
      t = [parseFloat(ca) > 0 ? ca + ' cal' : '', parseFloat(km) > 0 ? km + ' km' : ''].filter(Boolean).join(' · ');
    }
    if (y.nivel === 'Adaptado') { var ad = val('rs-ad'); if (!ad) { toast('Cuenta en una línea qué adaptaste.'); return null; } t += ' · Adaptado: ' + ad; }
    return t;
  }
  function abrirResultado(ref) {
    var r = registroDe(ref.iso, ref.id) || {}, prevDat = String(r['DATOS (parciales/vatios)'] || '').trim(), o = leerResultado(prevDat);
    var y = { tipo: o ? o.tipo : (ref.tp || 'Tiempo'), nivel: o ? o.nivel : 'RX' };
    abrirHoja('<div class="row"><h2>Tu resultado</h2><button class="btn-ghost" data-close type="button">Ahora no</button></div>' +
      '<div class="hint">' + esc(ref.bloque) + ' · ' + fechaCorta(ref.iso) + ' · se guarda en tu registro y se sincroniza con la app de Gabi</div>' +
      '<label>Nivel</label>' + segRes('rs-niv', [['RX', 'RX'], ['Adaptado', 'Adaptado']], y.nivel) +
      '<div id="rs-adw"' + (y.nivel === 'Adaptado' ? '' : ' hidden') + '><input id="rs-ad" maxlength="140" placeholder="Qué adaptaste · ej. T2B → knee raises, 40 kg" value="' + esc((o && o.adapt) || '') + '"></div>' +
      '<label>Tipo de resultado</label>' + segRes('rs-tipo', TIPOS_RES, y.tipo) +
      '<div id="rs-campos">' + camposResultado(y.tipo, o && o.tipo === y.tipo ? o : null) + '</div>' +
      '<button class="btn btn-primary" type="button" id="rs-ok">Guardar resultado</button>' +
      (o ? '<button class="btn" type="button" id="rs-del">Borrar mi resultado</button>' : ''));
    enlazarCamposResultado();
    $scrim.querySelectorAll('.seg').forEach(function (sg) {
      sg.onclick = function (ev) {
        var bt = ev.target.closest('button[data-val]'); if (!bt) return;
        sg.querySelectorAll('button').forEach(function (z) { z.setAttribute('aria-pressed', String(z === bt)); });
        if (sg.id === 'rs-tipo') { y.tipo = bt.dataset.val; document.getElementById('rs-campos').innerHTML = camposResultado(y.tipo, o && o.tipo === y.tipo ? o : null); enlazarCamposResultado(); }
        if (sg.id === 'rs-niv') { y.nivel = bt.dataset.val; document.getElementById('rs-adw').hidden = y.nivel !== 'Adaptado'; }
      };
    });
    var guardar = function (txt, boton, msg) {
      var reg = Object.assign({}, r, { FECHA: aTxt(ref.iso), ID_PLAN: ref.id, BLOQUE: r.BLOQUE || ref.bloque, HECHO: !r.HECHO || r.HECHO === 'No' ? 'Sí' : r.HECHO, 'DATOS (parciales/vatios)': txt });
      delete reg._fila; delete reg.REGISTRADO;
      // unos parciales/vatios que no eran un resultado no se pierden: pasan a NOTAS
      if (prevDat && !o && txt !== prevDat && String(r.NOTAS || '').indexOf(prevDat) < 0) reg.NOTAS = (r.NOTAS ? r.NOTAS + ' · ' : '') + 'Parciales: ' + prevDat;
      if (y.tipo === 'Carga' && txt && !reg.CARGAS) reg.CARGAS = txt.split(' · ')[0];
      // v0.40 · optimista: se pinta ya y se guarda en segundo plano (reintento + cola; si el servidor lo rechaza, se deshace)
      var antes = S.data.registro.slice();
      S.data.registro = S.data.registro.filter(function (z) { return !(z.FECHA === reg.FECHA && z.ID_PLAN === reg.ID_PLAN); }).concat([reg]);
      cerrarHoja(); repintarFila(ref.iso, ref.id); toast(msg + (navigator.onLine ? '' : ' · se enviará al volver la conexión'));
      guardarFondo({ action: 'registrar', registro: reg }, function (rs) {
        var res = rs[0] || {};
        if (res.registro) { S.data.registro = S.data.registro.filter(function (z) { return !(z.FECHA === reg.FECHA && z.ID_PLAN === reg.ID_PLAN); }).concat([res.registro]); }
      }, function () { S.data.registro = antes; repintarFila(ref.iso, ref.id); });
    };
    document.getElementById('rs-ok').onclick = function () { var txt = textoResultado(y); if (txt != null) guardar(txt, this, 'Resultado guardado'); };
    var del = document.getElementById('rs-del');
    if (del) del.onclick = function () { if (!confirmar(del, '¿Seguro? Pulsa otra vez')) return; guardar('', del, 'Resultado borrado'); };
  }
  /** Repinta solo la fila de un bloque (sin recargar el día), conservando «Valora el bloque» abierto. */
  function repintarFila(iso, id) {
    var w = [].filter.call(document.querySelectorAll('.reg-fila'), function (e) { return e.dataset.fila === iso + '|' + id; })[0];
    var x = S.data && S.data.dias.filter(function (d) { return d.iso === iso; })[0];
    var b = x && x.bloques.filter(function (y) { return idPlanDe(x, y) === id; })[0];
    if (!w || !b) { render(); return; }
    var abierto = !!(w.querySelector('details.rate-d') || {}).open, tmp = document.createElement('div');
    tmp.innerHTML = filaRegistro(S.data, x, b);
    var nuevo = tmp.firstElementChild, det = nuevo.querySelector('details.rate-d'); if (det && abierto) det.open = true;
    w.replaceWith(nuevo);
  }
  /** RPE del bloque al tocar: se pinta ya y se guarda; si falla, vuelve a lo de antes. */
  function guardarRpeBloque(rq, k) {
    var prev = registroDe(rq.iso, rq.id), base = prev || {};
    var tenia = !!(prev && String(prev['DATOS (parciales/vatios)'] || '').trim()), teniaRpe = !!(prev && String(prev.RPE || '').trim());
    var rg = Object.assign({}, base, { FECHA: aTxt(rq.iso), ID_PLAN: rq.id, BLOQUE: base.BLOQUE || rq.bloque, HECHO: !base.HECHO || base.HECHO === 'No' ? 'Sí' : base.HECHO, RPE: String(k) });
    delete rg._fila; delete rg.REGISTRADO;
    var lista = S.data.registro, antes = lista.slice();
    S.data.registro = lista.filter(function (y) { return !(y.FECHA === rg.FECHA && y.ID_PLAN === rg.ID_PLAN); }).concat([rg]);
    repintarFila(rq.iso, rq.id);
    apiGuardar({ action: 'registrar', registro: rg }).then(ok).then(function (res) {
      S.data.registro = S.data.registro.filter(function (y) { return !(y.FECHA === rg.FECHA && y.ID_PLAN === rg.ID_PLAN); }).concat([res.registro || rg]);
      toast(res.cola ? 'RPE ' + k + ' · se enviará al volver la conexión' : 'RPE guardado');
      if (rq.met && !teniaRpe && !tenia) setTimeout(function () { if ($scrim.hidden) abrirResultado(rq); }, 350);
    }).catch(function (er) { S.data.registro = antes; repintarFila(rq.iso, rq.id); toast(mensajeError(er.message)); });
  }

  /** v0.45 · Pablo 07/12: «si pasa el día y no se indica otra cosa, todos los bloques se han llevado a cabo» (mismo criterio que el servidor, 32_hecho_implicito.gs). */
  function hechoPorDefecto(d, x, b, r) {
    if (r && /^(Sí|Parcial|No)$/.test(r.HECHO || '')) return false;
    return x.iso < d.hoy && !b.opOculto && /^(PROGRAMADO)?$/.test(norm(b.estado || '').trim()) && norm(b.origen || '') !== 'CLASE';
  }
  function filaRegistro(d, x, b) {
    var id = idPlanDe(x, b), r = registroDe(x.iso, id), imp = hechoPorDefecto(d, x, b, r);
    var est = r && /^(Sí|Parcial|No)$/.test(r.HECHO || '') ? (r.HECHO === 'Sí' ? '<span class="reg-st ok">✔ Hecho</span>' : r.HECHO === 'Parcial' ? '<span class="reg-st part">◐ Parcial</span>' : '<span class="reg-st no">✕ No hecho</span>') :
      imp ? '<span class="reg-st imp" title="Sin registro: el día pasó y cuenta como hecho">✓ Hecho · por defecto</span>' : r ? '<span class="hint">Sin marcar</span>' : '<span class="hint">Sin registrar</span>';
    var run = esCarrera(b), met = esMetcon(b);
    var dato = esc(JSON.stringify({ iso: x.iso, id: id, bloque: (b.extra ? 'EXTRA · ' : b.n + ': ') + b.titulo, run: run, tipo: tipoCarrera(b.titulo + ' ' + (b.intensidad || '') + ' ' + (b.origen || '')), met: met, tp: tipoResultadoDe(b) }));
    var cr = carreraDe(x.iso, id);
    var off = /NO HACER|CANCELADO|PROPUESTA/.test(norm(b.estado));
    var nh = esc(JSON.stringify({ id: id, fecha: x.iso, titulo: b.titulo, turno: b.turno, orden: b.orden, ref: b.extra ? '' : (b.fabrikDia || x.nombre) + '·' + b.n }));
    if (cr) est += '<span class="vb-v run">🏃 ' + esc(cr['DISTANCIA (km)'] || '') + (cr['DISTANCIA (km)'] ? ' km' : '') + (cr['RITMO MEDIO (/km)'] ? ' · ' + esc(cr['RITMO MEDIO (/km)']) + '/km' : '') + (cr['FC MEDIA'] ? ' · ' + esc(cr['FC MEDIA']) + ' ppm' : '') + '</span>';
    var rapido = !r && !off && !imp && x.iso <= d.hoy ? '<button type="button" class="btn-ghost sm ok1" data-hecho="' + dato + '" aria-label="Marcar como hecho tal cual">✔ Hecho</button>' : '';
    if (rapido) est = '';
    // v0.45 · día pasado sin registro: cuenta como hecho; si no fue así, «No hecho» (fuera del cómputo) o «Pendiente» (al banco)
    var corregir = imp ? '<button type="button" class="btn-ghost sm" data-nohecho="' + nh + '" aria-label="No lo hice: no cuenta como hecho">✕ No hecho</button>' +
      '<button type="button" class="btn-ghost sm" data-apend="' + nh + '" aria-label="No lo hice: guardar en el banco de pendientes">📌 Pendiente</button>' : '';
    var fila = '<div class="reg-row' + (imp ? ' imp' : '') + '">' + est + '<span class="grow"></span>' + (off || r || imp ? '' : '<button type="button" class="btn-ghost sm" data-nohacer="' + nh + '">No hacer</button>') + corregir + rapido +
      '<button type="button" class="btn-ghost sm" data-reg="' + dato + '">' + (r ? 'Editar' : 'Registrar') + '</button></div>';
    var rate = '';
    if (!off && x.iso <= d.hoy && pideFb(b)) {   // como en la app de Gabi: solo se valora el día de hoy y los anteriores · v0.49.8: solo SS/S
      var rpe = r ? String(r.RPE || '') : '', dat = r ? String(r['DATOS (parciales/vatios)'] || '').trim() : '', tieneRes = !!leerResultado(dat);
      var chips = '<div class="chips" role="group" aria-label="RPE del 1 al 10">';
      for (var k = 1; k <= 10; k++) chips += '<button type="button" class="rpe-chip' + (String(k) === rpe ? ' on' : '') + '" style="--c:' + rpeColor(String(k)) + '" data-rpe-rap="' + k + '" aria-pressed="' + (String(k) === rpe) + '">' + k + '</button>';
      chips += '</div>';
      rate = '<details class="rate-d"><summary>Valora el bloque<span class="vb-sum">' + (rpe ? '<span class="vb-v" style="--c:' + rpeColor(rpe) + '">RPE ' + esc(rpe) + '</span>' : '') +
        (dat && r.HECHO !== 'No' ? '<span class="vb-r">' + esc(dat.length > 34 ? dat.slice(0, 33) + '…' : dat) + '</span>' : '') + '</span></summary>' +
        '<div class="exp-body" data-rpe-blq="' + dato + '"><div class="hint">' + escalaTxt('rpe', false).slice(1, -1) + '</div>' + chips +
        (run ? '' : '<div class="vb-acc"><button type="button" class="btn-ghost" data-resultado="' + dato + '">' + (tieneRes ? 'Cambiar mi resultado' : '＋ Apuntar mi resultado') + '</button></div>') + '</div></details>';
    }
    return '<div class="reg-fila" data-fila="' + esc(x.iso + '|' + id) + '">' + fila + rate + '</div>';
  }
  // ---------- v0.49 · notas por bloque (m-pend.js: abrirNota / abrirNotaValor) ----------
  //   La nota se ve en azul dentro del bloque (--nota-azul, legible en claro y oscuro). Cuando el bloque pasa (fecha < hoy) o se registra (Sí / Parcial),
  //   la app pregunta «¿Cómo fue respecto a tu intención?» (1–10) + comentario opcional; se guarda en APP · REGISTRO.
  function idNotaDe(b) { return b.extra ? b.id : b.idPlan || ''; }
  function datoNota(x, b) { return esc(JSON.stringify({ iso: x.iso, id: idNotaDe(b), t: b.titulo })); }
  function htmlNotaP(x, b) {
    if (!b.notaP || !idNotaDe(b)) return '';
    return '<div class="b-nota"><div class="b-nota-t"><span class="b-nota-l">Mi nota</span> ' + esc(b.notaP) + '</div></div>';
  }
  function botonNota(x, b) {
    if (!idNotaDe(b) || /^PROPUESTA/.test(norm(b.estado || ''))) return '';
    return '<button type="button" class="btn-ghost sm" data-nota="' + datoNota(x, b) + '" aria-label="' + (b.notaP ? 'Editar la nota del bloque' : 'Añadir una nota al bloque') + '">✎ Nota</button>';
  }
  /** Valoración 1–10 de lo hecho frente a la intención de la nota: del registro (INTENCIÓN_VS_REAL) o, mientras llega, de lo recién guardado. */
  function valNota(iso, id) {
    var r = registroDe(iso, id), nv = (S._nv || {})[iso + '|' + id], v = r ? parseFloat(String(r['INTENCIÓN_VS_REAL'] || '').replace(',', '.')) : 0;
    if (!(v >= 1) && nv) return { v: nv.v, c: nv.c || '' };
    return v >= 1 ? { v: v, c: String(r['COMENTARIO_REAL'] || (nv && nv.c) || '') } : null;
  }
  /** ¿Toca preguntar? Bloque con nota, sin valorar, que ya pasó (fecha < hoy) o está registrado como hecho / parcial. */
  function notaToca(d, x, b, r) {
    if (!b.notaP || !idNotaDe(b) || valNota(x.iso, idNotaDe(b)) || /NO HACER|CANCELADO|PROPUESTA|OCULTO|BORRADOR/.test(norm(b.estado || '')) || (r && r.HECHO === 'No')) return false;
    return x.iso < d.hoy || !!(r && /^(Sí|Parcial)$/.test(r.HECHO || ''));
  }
  function htmlNotaVal(d, x, b, r) {
    if (!b.notaP) return '';
    var id = idNotaDe(b), vn = valNota(x.iso, id), ref = datoNota(x, b);
    if (vn) return '<div class="nt-res"><span><span class="nt-l">Intención vs real</span> <b>' + vn.v + '/10</b>' + (vn.c ? ' · ' + esc(vn.c) : '') + '</span><button type="button" class="btn-ghost sm" data-nota-val="' + ref + '">Cambiar</button></div>';
    if (!notaToca(d, x, b, r)) return '';
    return '<div class="nt-pide"><span class="nt-q">¿Cómo fue respecto a tu intención?<span class="hint">1 = nada que ver · 10 = exactamente lo planeado</span></span><button type="button" class="btn sm" data-nota-val="' + ref + '">Valorar</button></div>';
  }
  /** Tras registrar un bloque con nota sin valorar, se abre la pregunta (si no hay otra ventana abierta). */
  function notaTrasRegistro(iso, id) {
    try {
      var x = S.data.dias.filter(function (y) { return y.iso === iso; })[0], b = x && x.bloques.filter(function (y) { return idNotaDe(y) === id; })[0];
      if (b && notaToca(S.data, x, b, registroDe(iso, id))) setTimeout(function () { if ($scrim.hidden) abrirNotaValor({ iso: iso, id: id, t: b.titulo }); }, 700);
    } catch (e) {}
  }
  // ---------- v0.50 · NOTA DE LA SESIÓN (día + turno) ----------
  //   Un único campo por sesión (APP · NOTAS SESIÓN). Si el texto menciona un bloque («B3», «bloque 3» o su nombre), ese fragmento sale también dentro del bloque, en azul (.nota-ses).
  //   Las notas por bloque que quedan son las del coach (b.nota → «Notas del coach»).
  function turnoDe(b) { return b.turno === 'AM' ? 'AM' : 'PM'; }
  function notaSesionDe(d, iso, turno) {
    var f = (d.notasSesion || []).filter(function (n) { return aIso(n.FECHA) === iso && (n.TURNO || 'PM') === turno; })[0];
    return f ? String(f.TEXTO || '') : '';
  }
  function nsPlano(s) { return norm(s).replace(/[^A-Z0-9]+/g, ' ').trim(); }
  /** ¿Menciona el fragmento a este bloque? Por número («B3», «bloque 3», «bloque nº 3») o por nombre (el título completo o dos palabras seguidas de él). */
  function nsMenciona(frag, b) {
    var T = norm(frag), n = /^\d{1,2}$/.test(String(b.n || '')) ? String(b.n) : '';
    if (n && new RegExp('(?:^|[^A-Z0-9])(?:BLOQUE|BLOQ|BLQ|B)\\s*\\.?\\s*(?:N[.º°O]*\\s*)?' + n + '(?![0-9])').test(T)) return true;
    var P = ' ' + nsPlano(frag) + ' ', w = nsPlano(String(b.titulo || '').replace(/\([^)]*\)/g, ' ')).split(' ').filter(Boolean);
    if (!w.length) return false;
    if (w.length === 1) return w[0].length >= 4 && P.indexOf(' ' + w[0] + ' ') >= 0;
    if (P.indexOf(' ' + w.join(' ') + ' ') >= 0) return true;
    for (var i = 0; i + 1 < w.length; i++) if ((w[i].length >= 4 || w[i + 1].length >= 4) && P.indexOf(' ' + w[i] + ' ' + w[i + 1] + ' ') >= 0) return true;
    return false;
  }
  /** Reparte la nota entre los bloques: devuelve un array (uno por bloque) con los fragmentos que lo mencionan. Si la línea empieza por la mención («B3: …»), va la línea entera; si no, solo la frase. */
  function nsFragmentos(texto, bloques) {
    var out = bloques.map(function () { return []; });
    String(texto || '').split('\n').forEach(function (lin) {
      lin = lin.trim(); if (!lin) return;
      var frases = lin.match(/[^\n]+?(?:[.;!?](?=\s|$)|$)/g) || [lin], cab = (lin.match(/^[^:]{1,60}:/) || [''])[0];
      bloques.forEach(function (b, i) {
        if (cab && nsMenciona(cab, b)) { out[i].push(lin); return; }   // «B3: …» / «Split jerk: …» → toda la línea
        frases.forEach(function (fr) { fr = fr.trim(); if (fr && nsMenciona(fr, b) && out[i].indexOf(fr) < 0) out[i].push(fr); });
      });
    });
    return out;
  }
  function nsActivo(b) { return !/NO HACER|CANCELADO|PROPUESTA|OCULTO|SUSTITUIDO/.test(norm(b.estado || '')); }
  /** Prepara los fragmentos azules de cada bloque del día (b._ns) antes de pintarlo. */
  function nsAplicar(d, x) {
    ['AM', 'PM'].forEach(function (tk) {
      var bl = x.bloques.filter(function (b) { return turnoDe(b) === tk && nsActivo(b); }), fr = nsFragmentos(notaSesionDe(d, x.iso, tk), bl);
      x.bloques.forEach(function (b) { if (turnoDe(b) === tk) b._ns = []; });
      bl.forEach(function (b, i) { b._ns = fr[i]; });
    });
  }
  function htmlNotaSesionBloque(b) {
    if (!b._ns || !b._ns.length) return '';
    return '<div class="b-nota nota-ses"><div class="nota-ses-t"><span class="b-nota-l">De tu nota de sesión</span> ' + b._ns.map(esc).join(' · ') + '</div></div>';
  }
  /** Barra al principio de cada sesión: botón «Rendimiento de la sesión» + la nota única de la sesión. */
  function htmlSesionBarra(d, x, tk) {
    var t = notaSesionDe(d, x.iso, tk), ref = x.iso + '|' + tk;
    return '<div class="ses-bar" data-ses="' + esc(ref) + '"><button type="button" class="btn-ghost sm" data-rend-ses="' + esc(ref) + '">📈 Rendimiento de la sesión</button>' +
      (t ? '<div class="b-nota nota-ses"><div class="nota-ses-t"><span class="b-nota-l">Nota de la sesión</span> ' + esc(t).replace(/\n/g, '<br>') + '</div></div>' : '') +
      '<details class="ses-nota"><summary>✎ ' + (t ? 'Editar la nota de la sesión' : 'Nota de la sesión') + '</summary><div class="exp-body">' +
      '<textarea class="inp" rows="4" maxlength="2000" data-ses-txt placeholder="Cómo afrontar la sesión, cargas, sensaciones… Si nombras un bloque («B3», «bloque 3» o su nombre) ese fragmento sale en azul dentro del bloque.">' + esc(t) + '</textarea>' +
      '<div class="b-acc"><button type="button" class="btn sm" data-ses-guardar="' + esc(ref) + '">Guardar</button></div></div></details></div>';
  }
  function guardarNotaSesion(btn) {
    var p = btn.dataset.sesGuardar.split('|'), iso = p[0], turno = p[1], d = S.data, ta = btn.closest('.ses-bar').querySelector('[data-ses-txt]');
    var texto = String(ta.value || '').replace(/\r\n?/g, '\n').split('\n').map(function (l) { return l.trim(); }).join('\n').trim().slice(0, 2000), antes = d.notasSesion || [];
    if (texto === notaSesionDe(d, iso, turno)) { toast('Sin cambios'); return; }
    d.notasSesion = antes.filter(function (n) { return !(aIso(n.FECHA) === iso && (n.TURNO || 'PM') === turno); }).concat(texto ? [{ FECHA: aTxt(iso), TURNO: turno, TEXTO: texto }] : []);
    repintarDia(true);
    toast(!texto ? 'Nota quitada' : navigator.onLine ? 'Nota guardada' : 'Nota guardada · se enviará al volver la conexión');
    guardarFondo({ action: 'nota_sesion', fecha: iso, turno: turno, texto: texto }, null, function () { d.notasSesion = antes; repintarDia(true); });
  }
  function abrirRegistro(ref) {
    var r = registroDe(ref.iso, ref.id) || {};
    var hecho = r.HECHO || 'Sí', rpe = String(r.RPE || '');
    var chipsH = '<div class="seg" role="group" aria-label="¿Hecho?" id="rg-hecho">' + ['Sí', 'Parcial', 'No'].map(function (h) {
      return '<button type="button" data-rh="' + h + '" aria-pressed="' + (h === hecho) + '">' + h + '</button>'; }).join('') + '</div>';
    var chipsR = '<div class="chips" role="group" aria-label="RPE del 1 al 10" id="rg-rpe">';
    for (var i = 1; i <= 10; i++) chipsR += '<button type="button" class="rpe-chip' + (String(i) === rpe ? ' on' : '') + '" style="--c:' + rpeColor(String(i)) + '" data-rr="' + i + '">' + i + '</button>';
    chipsR += '</div>';
    abrirHoja('<div class="row"><h2>Registrar</h2><button class="btn-ghost" data-close type="button">Cerrar</button></div>' +
      '<div class="hint">' + esc(ref.bloque) + ' · ' + fechaCorta(ref.iso) + '</div>' +
      '<form id="regf" class="avf">' + chipsH + '<label>' + escalaTxt('rpe') + '</label>' + chipsR +
      '<div class="two"><div><label for="rg-min">Minutos reales</label><input id="rg-min" inputmode="numeric" value="' + esc(r.MIN_REAL || '') + '"></div><div></div></div>' +
      '<label for="rg-dat">Parciales / vatios / tiempos / resultado</label><textarea id="rg-dat" rows="2" placeholder="Ej. 1:52 · 1:54 · 1:55 · 1050-980 W · 12:10">' + esc(r['DATOS (parciales/vatios)'] || '') + '</textarea>' +
      '<label for="rg-car">Cargas usadas</label><input id="rg-car" value="' + esc(r.CARGAS || '') + '">' +
      '<label for="rg-mol">Molestias · ' + escalaTxt('rodilla') + ' si es la rodilla</label><input id="rg-mol" value="' + esc(r.MOLESTIAS || '') + '">' +
      '<label for="rg-not">Notas</label><textarea id="rg-not" rows="2">' + esc(r.NOTAS || '') + '</textarea>' +
      (ref.run || carreraDe(ref.iso, ref.id) ? htmlCamposCarrera(carreraDe(ref.iso, ref.id) || {}, !!ref.run, ref.tipo) : '') +
      '<details class="run-f"><summary>🏆 Nueva marca en este bloque</summary><div class="exp-body">' +
        '<datalist id="rg-movs">' + LEVANTAMIENTOS.map(function (m) { return '<option value="' + esc(m) + '">'; }).join('') + '</datalist>' +
        '<label for="rg-pm">Movimiento o test</label><input id="rg-pm" list="rg-movs" maxlength="60" placeholder="Ej. SNATCH, Test 2 km">' +
        '<div class="two"><div><label for="rg-pt">Tipo</label><select id="rg-pt">' + ['1RM', '3RM', '5RM', 'Tiempo', 'Reps', 'Distancia'].map(function (t) { return '<option>' + t + '</option>'; }).join('') + '</select></div>' +
        '<div><label for="rg-pv">Valor</label><input id="rg-pv" maxlength="20" placeholder="kg · mm:ss · reps"></div></div>' +
        '<div class="hint">Se añade a tus marcas al guardar y los kilos de la pizarra se recalculan.</div></div></details>' +
      '<div class="two-btn">' + (r.FECHA ? '<button class="btn" type="button" id="rg-del">Borrar</button>' : '') +
      '<button class="btn btn-primary" type="submit" id="rg-ok">Guardar</button></div></form>');
    $scrim.querySelectorAll('[data-rh]').forEach(function (bt) { bt.onclick = function () { $scrim.querySelectorAll('[data-rh]').forEach(function (y) { y.setAttribute('aria-pressed', String(y === bt)); }); }; });
    enlazarCamposCarrera();
    $scrim.querySelectorAll('[data-rr]').forEach(function (bt) { bt.onclick = function () { var ya = bt.classList.contains('on'); $scrim.querySelectorAll('[data-rr]').forEach(function (y) { y.classList.remove('on'); }); if (!ya) bt.classList.add('on'); }; });
    var del = document.getElementById('rg-del');
    if (del) del.onclick = function () {
      if (!confirmar(del, '¿Borrar? Toca otra vez')) return;
      del.disabled = true;
      api({ action: 'registro_borrar', registro: { FECHA: r.FECHA, ID_PLAN: r.ID_PLAN, BLOQUE: r.BLOQUE } }).then(ok).then(function () {
        S.data.registro = S.data.registro.filter(function (y) { return y !== r; }); cerrarHoja(); render(); toast('Registro borrado');
      }).catch(falloApi(del));
    };
    document.getElementById('regf').onsubmit = function (ev) {
      ev.preventDefault();
      var h = $scrim.querySelector('[data-rh][aria-pressed="true"]'), rr = $scrim.querySelector('[data-rr].on');
      var reg = { FECHA: aTxt(ref.iso), ID_PLAN: ref.id, BLOQUE: ref.bloque, HECHO: h ? h.dataset.rh : 'Sí', RPE: rr ? rr.dataset.rr : '', MIN_REAL: val('rg-min'),
        'DATOS (parciales/vatios)': val('rg-dat'), CARGAS: val('rg-car'), 'SUEÑO': r['SUEÑO'] || '', MOLESTIAS: val('rg-mol'), NOTAS: val('rg-not') };
      var b = document.getElementById('rg-ok'); b.disabled = true; b.textContent = 'Guardando…';
      var car = leerCamposCarrera(); car.FECHA = reg.FECHA; car.ID_PLAN = ref.id; car['SESIÓN'] = ref.bloque.replace(/^EXTRA · /, ''); car.RPE = reg.RPE;
      var pm = val('rg-pm').toUpperCase(), pv = val('rg-pv'), pt = val('rg-pt');
      var marca = pm && pv ? { FECHA: reg.FECHA, MOVIMIENTO: pm, TIPO: pt, VALOR: pv.replace(',', '.'), UNIDAD: /RM$/.test(pt) ? 'kg' : { Tiempo: 'min:seg', Reps: 'reps', Distancia: 'm' }[pt], EVENTO: ref.bloque, NOTAS: 'Desde el registro del bloque' } : null;
      // v0.40 · optimista: registro, carrera y marca se pintan al instante y se envían en orden en segundo plano
      var antesR = S.data.registro.slice(), antesC = (S.data.carrera || []).slice(), conCar = hayDatosCarrera(car), antesM = S.marcasFilas;
      S.data.registro = S.data.registro.filter(function (y) { return !(y.FECHA === reg.FECHA && y.ID_PLAN === reg.ID_PLAN); }).concat([reg]);
      if (conCar) { S.data.carrera = (S.data.carrera || []).filter(function (y) { return !(y.FECHA === car.FECHA && (y.ID_PLAN || '') === (car.ID_PLAN || '')); }).concat([car]); }
      if (marca) { S.marcasFilas = (S.marcasFilas || []).concat([marca]); prepararMarcas(S.marcasFilas); }
      cerrarHoja(); render();
      toast(!navigator.onLine ? 'Guardado sin conexión: se enviará al volver' : marca ? '🏆 Guardado · marca añadida: ' + pm + ' ' + pv : 'Guardado');
      var cuerpos = [{ action: 'registrar', registro: reg }];
      if (conCar) cuerpos.push({ action: 'carrera', carrera: car });
      if (marca) cuerpos.push({ action: 'marca', marca: marca });
      guardarFondo(cuerpos, function (rs) {
        if (rs[0] && rs[0].registro) S.data.registro = S.data.registro.filter(function (y) { return !(y.FECHA === reg.FECHA && y.ID_PLAN === reg.ID_PLAN); }).concat([rs[0].registro]);
        var rm = rs[rs.length - 1]; if (marca && rm && rm.marcas) { S.marcasFilas = rm.marcas; prepararMarcas(rm.marcas); }
        if (conCar) S.analisis = null;   // el análisis se recalcula en el servidor en diferido: se pedirá al abrir Cobertura › Carrera
      }, function () { S.data.registro = antesR; S.data.carrera = antesC; if (marca) { S.marcasFilas = antesM; prepararMarcas(antesM || []); } render(); });
    };
  }


  // ---------- registro de carrera detallado (APP · CARRERA, datos del Garmin) ----------
  var TIPOS_CARRERA = ['Z2', 'Z2 larga', 'Z4 umbral', 'Z5 VO2max', 'Z6–Z8', 'Test 2 km', 'Test 10 km', 'Recuperación', 'HYROX', 'Otra'];
  function esCarrera(b) {
    var t = norm((b.titulo || '') + ' ' + (b.codigos || ''));
    return norm(b.origen) === 'CARRERA' || (b.extra && /\b(Z2|RODAJE|CARRERA|RUN|UMBRAL|FARTLEK|TEMPO|SERIES|TEST 2|TEST 10|PISTA)\b/.test(t));
  }
  function tipoCarrera(txt) {
    var t = norm(txt || '');
    if (/TEST 2/.test(t)) return 'Test 2 km'; if (/TEST 10/.test(t)) return 'Test 10 km';
    if (/Z6|Z7|Z8|RSA|SPRINT/.test(t)) return 'Z6–Z8'; if (/Z5|VO2/.test(t)) return 'Z5 VO2max'; if (/Z4|UMBRAL|TEMPO/.test(t)) return 'Z4 umbral';
    if (/LARGA|LONG/.test(t)) return 'Z2 larga'; if (/Z2|RODAJE/.test(t)) return 'Z2'; if (/HYROX/.test(t)) return 'HYROX'; if (/RECUP/.test(t)) return 'Recuperación';
    return '';
  }
  function carreraDe(iso, idPlan) {
    var f = aTxt(iso);
    return (S.data.carrera || []).filter(function (r) { return (r.FECHA === f || aIso(r.FECHA) === iso) && (idPlan ? r.ID_PLAN === idPlan : !r.ID_PLAN); })[0] || null;
  }
  function htmlCamposCarrera(c, abierto, tipoDef) {
    var sel = function (id, v, l) { return '<select id="' + id + '"><option value=""></option>' + l.map(function (x) { return '<option' + (x === v ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>'; };
    var cum = c['PARCIALES CUMPLIDOS'] || '';
    var fbg = function (k, l, v) { return '<div class="seg" role="group" data-fbg="' + k + '">' + l.map(function (x) { return '<button type="button" data-fb="' + esc(x) + '" aria-pressed="' + (x === v) + '">' + esc(x) + '</button>'; }).join('') + '</div>'; };
    return '<div class="run-fb"><div class="part-lbl">Tu feedback · ajusta las carreras de la semana que viene</div>' +
      '<label>' + escalaTxt('piernas') + '</label>' + fbg('PIERNAS', ['Frescas', 'Normales', 'Cargadas'], c.PIERNAS || '') +
      '<label>' + escalaTxt('respiracion') + '</label>' + fbg('RESPIRACIÓN', ['Cómoda', 'Justa', 'Ahogado'], c['RESPIRACIÓN'] || '') +
      '<label>' + escalaTxt('margen') + '</label>' + fbg('MARGEN', ['Sí, más ritmo', 'Sí, más volumen', 'Justo', 'Me pasé'], c.MARGEN || '') + '</div>' +
      '<details class="run-f"' + (abierto ? ' open' : '') + '><summary>🏃 Datos de carrera (Garmin)</summary><div class="exp-body">' +
      '<div class="two"><div><label for="ca-t">Tipo</label>' + sel('ca-t', c.TIPO || tipoDef || '', TIPOS_CARRERA) + '</div>' +
      '<div><label for="ca-km">Distancia (km)</label><input id="ca-km" inputmode="decimal" value="' + esc(c['DISTANCIA (km)'] || '') + '" placeholder="8,2"></div></div>' +
      '<div class="two"><div><label for="ca-ti">Tiempo</label><input id="ca-ti" value="' + esc(c.TIEMPO || '') + '" placeholder="45:30 o 1:02:10"></div>' +
      '<div><label for="ca-ri">Ritmo medio /km</label><input id="ca-ri" value="' + esc(c['RITMO MEDIO (/km)'] || '') + '" placeholder="se calcula solo"></div></div>' +
      '<div class="three"><div><label for="ca-fc">FC media</label><input id="ca-fc" inputmode="numeric" value="' + esc(c['FC MEDIA'] || '') + '"></div>' +
      '<div><label for="ca-fm">FC máx</label><input id="ca-fm" inputmode="numeric" value="' + esc(c['FC MÁX'] || '') + '"></div>' +
      '<div><label for="ca-fe">FC estable (min)</label><input id="ca-fe" inputmode="decimal" value="' + esc(c['FC ESTABLE (min)'] || '') + '" title="Minuto en que el pulso se estabiliza"></div></div>' +
      '<label for="ca-pk">Parciales por km</label><textarea id="ca-pk" rows="2" placeholder="5:32 · 5:30 · 5:28 · 5:29 …">' + esc(c['PARCIALES POR KM'] || '') + '</textarea>' +
      '<label for="ca-se">Series (tiempos y recuperaciones)</label><textarea id="ca-se" rows="2" placeholder="4×1 km: 4:28 · 4:26 · 4:27 · 4:25 (rec 2′)">' + esc(c['SERIES (tiempos)'] || '') + '</textarea>' +
      '<label>¿Parciales cumplidos?</label><div class="seg" role="group" id="ca-cu">' + ['Sí', 'Parcial', 'No'].map(function (h) {
        return '<button type="button" data-cu="' + h + '" aria-pressed="' + (h === cum) + '">' + h + '</button>'; }).join('') + '</div>' +
      '<div class="three"><div><label for="ca-cad">Cadencia</label><input id="ca-cad" inputmode="numeric" value="' + esc(c.CADENCIA || '') + '"></div>' +
      '<div><label for="ca-des">Desnivel (m)</label><input id="ca-des" inputmode="numeric" value="' + esc(c['DESNIVEL (m)'] || '') + '"></div>' +
      '<div><label for="ca-tem">Temp. (°C)</label><input id="ca-tem" inputmode="numeric" value="' + esc(c['TEMPERATURA (°C)'] || '') + '"></div></div>' +
      '<div class="two"><div><label for="ca-su">Superficie</label>' + sel('ca-su', c.SUPERFICIE || '', ['Asfalto', 'Pista', 'Tierra', 'Cinta', 'Mixta']) + '</div>' +
      '<div><label for="ca-hum">Humedad (%)</label><input id="ca-hum" inputmode="numeric" value="' + esc(c['HUMEDAD (%)'] || '') + '"></div></div>' +
      '<label for="ca-sen">' + escalaTxt('sensaciones') + ' · o texto libre</label><input id="ca-sen" maxlength="300" value="' + esc(c.SENSACIONES || '') + '" placeholder="Ej. 7 · piernas ligeras, pulso estable">' +
      '</div></details>';
  }
  function enlazarCamposCarrera() {
    $scrim.querySelectorAll('[data-fbg]').forEach(function (g) { g.querySelectorAll('[data-fb]').forEach(function (bt) { bt.onclick = function () {
      var ya = bt.getAttribute('aria-pressed') === 'true'; g.querySelectorAll('[data-fb]').forEach(function (y) { y.setAttribute('aria-pressed', 'false'); }); if (!ya) bt.setAttribute('aria-pressed', 'true'); }; }); });
    $scrim.querySelectorAll('[data-cu]').forEach(function (bt) { bt.onclick = function () {
      var ya = bt.getAttribute('aria-pressed') === 'true';
      $scrim.querySelectorAll('[data-cu]').forEach(function (y) { y.setAttribute('aria-pressed', 'false'); }); if (!ya) bt.setAttribute('aria-pressed', 'true'); }; });
  }
  function leerCamposCarrera() {
    var cu = $scrim.querySelector('[data-cu][aria-pressed="true"]');
    var fb = function (k) { var b = $scrim.querySelector('[data-fbg="' + k + '"] [aria-pressed="true"]'); return b ? b.dataset.fb : ''; };
    return { PIERNAS: fb('PIERNAS'), 'RESPIRACIÓN': fb('RESPIRACIÓN'), MARGEN: fb('MARGEN'), TIPO: val('ca-t'), 'DISTANCIA (km)': val('ca-km').replace('.', ','), TIEMPO: val('ca-ti'), 'RITMO MEDIO (/km)': val('ca-ri'), 'FC MEDIA': val('ca-fc'), 'FC MÁX': val('ca-fm'),
      'FC ESTABLE (min)': val('ca-fe'), 'PARCIALES POR KM': val('ca-pk'), 'SERIES (tiempos)': val('ca-se'), 'PARCIALES CUMPLIDOS': cu ? cu.dataset.cu : '', CADENCIA: val('ca-cad'),
      'DESNIVEL (m)': val('ca-des'), 'TEMPERATURA (°C)': val('ca-tem'), 'HUMEDAD (%)': val('ca-hum'), SUPERFICIE: val('ca-su'), SENSACIONES: val('ca-sen') };
  }
  function hayDatosCarrera(c) { return !!(c.PIERNAS || c['RESPIRACIÓN'] || c.MARGEN || c['DISTANCIA (km)'] || c.TIEMPO || c['FC MEDIA'] || c['SERIES (tiempos)'] || c['PARCIALES POR KM']); }
  function guardarCarreraApi(c) {
    return apiGuardar({ action: 'carrera', carrera: c }).then(ok).then(function (r) {
      S.analisis = r.analisis || null;
      S.data.carrera = (S.data.carrera || []).filter(function (y) { return !(y.FECHA === c.FECHA && (y.ID_PLAN || '') === (c.ID_PLAN || '')); }).concat([c]);
      return r;
    });
  }
  /** Carrera suelta (sin bloque del plan), desde Cobertura › Carrera. */
  function abrirCarrera(ref) {
    var c = ref.id ? (carreraDe(ref.iso, ref.id) || {}) : {};
    abrirHoja('<div class="row"><h2>Registrar carrera</h2><button class="btn-ghost" data-close type="button">Cerrar</button></div>' +
      '<form id="caf" class="avf"><div class="two"><div><label for="ca-f">Fecha</label><input id="ca-f" type="date" value="' + esc(ref.iso) + '"></div>' +
      '<div><label for="ca-n">Sesión</label><input id="ca-n" maxlength="120" value="' + esc(c['SESIÓN'] || ref.bloque || '') + '" placeholder="Z2 suave"></div></div>' +
      htmlCamposCarrera(c, true, '') + '<label for="ca-rpe">' + escalaTxt('rpe') + '</label><input id="ca-rpe" inputmode="numeric" value="' + esc(c.RPE || '') + '">' +
      '<button class="btn btn-primary" type="submit" id="ca-ok">Guardar</button></form>');
    enlazarCamposCarrera();
    document.getElementById('caf').onsubmit = function (ev) {
      ev.preventDefault();
      var o = leerCamposCarrera(); o.FECHA = aTxt(val('ca-f')); o['SESIÓN'] = val('ca-n'); o.ID_PLAN = ref.id || ''; o.RPE = val('ca-rpe');
      o.ID = c.ID || ref.idCarrera || (ref.idCarrera = 'c' + uid());          // mismo ID en cada reintento: no se duplica
      if (!hayDatosCarrera(o)) { toast('Pon al menos tu feedback, distancia, tiempo o FC'); return; }
      var b = document.getElementById('ca-ok'); b.disabled = true;
      var antesCa = (S.data.carrera || []).slice();   // v0.40 · optimista
      S.data.carrera = (S.data.carrera || []).filter(function (y) { return !(y.FECHA === o.FECHA && (y.ID_PLAN || '') === (o.ID_PLAN || '')); }).concat([o]);
      cerrarHoja(); render(); toast(navigator.onLine ? 'Carrera guardada' : 'Carrera guardada · se enviará al volver la conexión');
      guardarFondo({ action: 'carrera', carrera: o }, function () { S.analisis = null; }, function () { S.data.carrera = antesCa; render(); });
    };
  }

  // =====================================================================
  //  PLANIFICACIÓN: borrador, confirmar la semana, propuestas de cambio, ha surgido algo, no hacer
  // =====================================================================
  // ---------- v0.40 · avisos plegados: una línea de título (icono + pocas palabras) y el cuerpo en un desplegable, todos dentro de «Avisos (n)» ----------
  /** Un aviso: ic = icono, t = título corto, b = cuerpo (HTML con sus botones), k = clave estable para recordar si lo abriste. */
  function av(L, ic, t, b, k, cls) { L.push({ ic: ic, t: t, b: b, k: k || t, cls: cls || '' }); }
  function avAbierto(k) { return !!(S._avOpen && S._avOpen[k]); }
  function htmlAvisos(L) {
    if (!L.length) return '';
    return '<details class="avp-grupo" data-av="__grupo"' + (avAbierto('__grupo') ? ' open' : '') + '><summary><span class="avp-ic" aria-hidden="true">🔔</span><b>Avisos (' + L.length + ')</b>' +
      '<span class="avp-res">' + esc(L.slice(0, 2).map(function (x) { return x.t; }).join(' · ')) + (L.length > 2 ? '…' : '') + '</span></summary><div class="avp-lista">' +
      L.map(function (x) {
        return '<details class="avp-item ' + x.cls + '" data-av="' + esc(x.k) + '"' + (avAbierto(x.k) ? ' open' : '') + '><summary><span class="avp-ic" aria-hidden="true">' + x.ic + '</span>' + esc(x.t) + '</summary><div class="avp-cuerpo">' + x.b + '</div></details>';
      }).join('') + '</div></details>';
  }
  document.addEventListener('toggle', function (e) {
    var t = e.target; if (!t || !t.dataset || t.dataset.av == null || !t.matches || !t.matches('details')) return;
    (S._avOpen = S._avOpen || {})[t.dataset.av] = t.open;
  }, true);

  function avisosArriba(d) {
    var L = [], bt = function (cl, attr, txt) { return '<button class="btn ' + cl + ' sm" type="button" ' + attr + '>' + txt + '</button>'; };
    // v0.29 · pendiente: competiciones futuras sin objetivo A/B (se marca en Calendario › Editar)
    if (!S._evObj && navigator.onLine) { S._evObj = 'cargando'; api({ action: 'eventos' }).then(ok).then(function (r) { S._evObj = (r.eventos || []).filter(function (e) { return /^(Competición|HYROX)$/.test(e.TIPO || '') && !e.OBJETIVO && aIso(e.INICIO) >= d.hoy && !/Ignorado|Pendiente de aprobar/.test(e.ESTADO || ''); }); if (document.getElementById('day')) render(); }).catch(function () { S._evObj = null; }); }
    if ((d.pausa || []).length) av(L, '⏸', 'En pausa', '<p>Esperan en pendientes, no caducan:</p>' + d.pausa.map(function (p) { return esc(p.nombre) + ' <button class="btn-ghost sm" type="button" data-reanudar="' + esc(p.codigo) + '">Reanudar</button>'; }).join(' · '), 'pausa');
    // Avisos y notas de Gabi (app Fabrik Program): salen aquí hasta marcarlos como leídos; también en Menú › Avisos de Gabi
    if (!S._gabi && navigator.onLine) { S._gabi = 'cargando'; api({ action: 'avisos_gabi' }).then(ok).then(function (r) { S._gabi = r.avisos || []; if (document.getElementById('day')) render(); }).catch(function () { S._gabi = null; }); }
    var gabiNo = Array.isArray(S._gabi) ? S._gabi.filter(function (a) { return !a.leido; }) : [];
    gabiNo.slice(0, 3).forEach(function (a) {
      av(L, '📣', 'Gabi · ' + (a.titulo || 'aviso'), (a.mensaje ? '<p>' + esc(a.mensaje).replace(/\n/g, '<br>') + '</p>' : '') +
        (a.enlace ? '<p><a href="' + esc(a.enlace) + '" target="_blank" rel="noopener">' + esc(a.enlace) + '</a></p>' : '') + bt('btn-primary', 'data-gabi-leido="' + esc(a.id) + '"', 'Leído'), 'gabi-' + a.id, 'gabi-av');
    });
    if (gabiNo.length > 3) av(L, '📣', (gabiNo.length - 3) + ' avisos más de Gabi', '<p>También en Menú › Avisos de Gabi.</p>' + bt('', 'data-gabi-leido="*"', 'Todos leídos'), 'gabi-mas', 'gabi-av');
    if (Array.isArray(S._evObj) && S._evObj.length) av(L, '🎯', 'Competiciones sin objetivo', '<p>' + S._evObj.length + (S._evObj.length === 1 ? ' competición' : ' competiciones') + ' sin objetivo A/B (' + esc(S._evObj.slice(0, 3).map(function (e) { return e.EVENTO; }).join(', ')) + (S._evObj.length > 3 ? '…' : '') + '). Con A, la app marca el taper.</p>' + bt('btn-primary', 'data-ir-cal', 'Marcar'), 'evobj');
    Object.keys(d.propuestas || {}).forEach(function (cid) {
      var c = (d.cambios || []).filter(function (x) { return x.ID === cid; })[0];
      av(L, '📝', 'Propuesta de cambios lista', '<p>' + esc(c ? c.EVENTO : '') + ' · ' + d.propuestas[cid].length + ' cambios.</p>' + bt('btn-primary', 'data-ver-prop="' + esc(cid) + '"', 'Revisar y aprobar'), 'prop-' + cid);
    });
    (d.cambios || []).filter(function (c) { return c.ESTADO === 'Solicitada'; }).forEach(function (c) {
      av(L, '🔁', 'Reestructuración solicitada', '<p>' + esc(c.EVENTO) + ' · pídeme «reestructura» en el chat.</p>', 'reest-' + c.ID);
    });
    var bkA = S.config && S.config.backup_alerta;
    if (bkA) av(L, '💾', 'Backup pendiente', '<p>' + esc(bkA) + '</p>' + bt('btn-primary', 'data-backup-ahora', 'Backup en Drive ahora'), 'backup', 'bk-alerta');
    (d.porAprobar || []).forEach(function (e) {
      av(L, '📅', 'Nuevo en tu Google Calendar', '<p><b>' + esc(e.EVENTO) + '</b> · ' + esc(e.INICIO) + (e.HORA ? ' ' + esc(e.HORA) : '') + '. ¿Lo añado a la app?</p>' +
        bt('', 'data-ev-apr="0" data-id="' + esc(e.ID) + '"', 'Ignorar') + ' ' + bt('btn-primary', 'data-ev-apr="1" data-id="' + esc(e.ID) + '"', 'Añadir'), 'evapr-' + e.ID);
    });
    (d.sinHueco || []).forEach(function (r) {
      av(L, '⚠', 'Sin hueco: ' + String(r['TÍTULO'] || '').slice(0, 28), '<p><b>' + esc(r['TÍTULO']) + '</b> no cabe en ninguna mañana libre. Elige tú día y turno, o déjalo en pendientes.</p>' + bt('btn-primary', 'data-sin-hueco="' + esc(r.ID) + '"', 'Colocar'), 'sh-' + r.ID);
    });
    var confOk = d.conf && /Confirmada|Programada/.test(d.conf.ESTADO || '');
    if (d.hayFabrik && !d.fabrikCargado && confOk && d.semana >= lunesIso(d.hoy)) av(L, '📥', 'Fabrik sin cargar', '<p>Fabrik de esta semana sin cargar en tu plan.</p>' + bt('', 'data-cargar-fabrik', 'Cargar Fabrik'), 'fabrik-sin');
    var manual = d.conf && /^s[ií]/i.test(String(d.conf.MANUAL || ''));   // v0.41 · DNPM261206: semana marcada «a mano» → «Cargar extras» bloqueado
    if (manual && d.semana >= lunesIso(d.hoy)) av(L, '✍', 'Semana a mano', '<p>«Cargar extras» está bloqueado esta semana. Quita la marca en Menú › Semana a mano.</p>', 'semana-manual');
    else if (d.extrasParcial && confOk && d.semana >= lunesIso(d.hoy)) av(L, '📅', 'Extras solo de algunos días', '<p>Extras programados solo para ' + esc((d.extrasParcial.dias || []).map(function (x) { return DIAS_CORTOS[(new Date(x + 'T12:00:00').getDay() + 6) % 7]; }).join(', ')) + '. Cuando Gabi suba el resto, complétala.</p>' + bt('btn-primary', 'data-resto-semana', 'Programar resto de semana'), 'extras-parcial');
    else if (d.fabrikCargado && confOk && !d.extrasTxt && !d.borrador && d.semana >= lunesIso(d.hoy)) av(L, '📅', 'Extras sin programar', '<p>Fabrik cargado · faltan los extras, la carrera y los refuerzos.</p>' + bt('btn-primary', 'data-cargar-extras', 'Cargar extras'), 'extras-falta');
    // v0.40 · extras ya programados a mano (chat o Sheet): sin aviso de «por configurar»; solo, discreto, el botón de recargar
    else if (d.fabrikCargado && confOk && d.extrasTxt && !d.borrador && d.semana >= lunesIso(d.hoy) && /^Programada a mano/.test(d.extrasTxt)) av(L, '✓', 'Extras programados', '<p>' + esc(d.extrasTxt) + '.</p>' + bt('btn-ghost', 'data-cargar-extras', '↻ Recargar extras'), 'extras-mano');
    avisoCerrarDia(d, L, bt);   // v0.41 · DNPM261203
    var hayPlan = (d.plan || []).some(function (r) { return norm(r.ORIGEN) !== 'FABRIK' && /PROGRAMADO|BORRADOR/.test(norm(r.ESTADO)); });
    if (d.borrador) av(L, '✎', (hayPlan && (d.plan || []).some(function (r) { return norm(r.ESTADO) === 'PROGRAMADO' && norm(r.ORIGEN) !== 'FABRIK'; })) ? 'Cambios sin aprobar' : 'Plan pendiente de aprobar', '<p>Revisa la semana y apruébala.</p>' + bt('', 'data-mananas', '☀ Mañanas') + ' ' + bt('', 'data-ir-hoja', 'Revisar') + ' ' + bt('btn-primary', 'data-aprobar-plan', 'Aprobar'), 'borrador');
    else if (hayPlan) av(L, '✓', 'Plan aprobado', bt('btn-ghost', 'data-mananas', '☀ Mañanas') + ' ' + bt('btn-ghost', 'data-ir-hoja', 'Revisar'), 'plan-ok', 'ok');
    var sig = sumarDias(d.semana, 7), cs = d.confSiguiente;
    if (d.semana <= d.hoy && (!cs || /^Pendiente/.test(cs.ESTADO || ''))) av(L, '🗓', 'Confirma la semana del ' + fechaCorta(sig), '<p>Fabrik + mañanas para doble, descansos y eventos, en un paso. Sin esto no se programa.</p>' + bt('btn-primary', 'data-confirmar="' + sig + '"', 'Cargar y confirmar'), 'conf-sig');
    if (!confOk && d.semana >= lunesIso(d.hoy)) av(L, '🗓', 'Confirma esta semana', '<p>' + (d.hayFabrik && !d.fabrikCargado ? 'Fabrik sin cargar · ' : '') + 'mañanas, descansos y eventos en un paso.</p>' + bt('btn-primary', 'data-confirmar="' + d.semana + '"', 'Cargar y confirmar'), 'conf-act');
    (d.competisPreguntas || []).forEach(function (q) {
      av(L, '🏆', 'Pregunta de competición', '<p>' + esc(q.texto) + ' <small>(' + esc(q.fecha) + ')</small></p>' + bt('btn-primary', 'data-cq="' + esc(q.id) + '|' + q.que + '|1"', 'Sí') + ' ' + bt('', 'data-cq="' + esc(q.id) + '|' + q.que + '|0"', 'No'), 'cq-' + q.id, 'comp-q');
    });
    var pl = (d.pendientes || []).filter(function (p) { return p.ESTADO === 'Pendiente'; }), np = pl.length, ns = pl.filter(function (p) { return /^s[ií]$/i.test(String(p['SEMANA QUE VIENE'] || '').trim()); }).length;
    if (np) av(L, '📌', np + ' en el banco de pendientes' + (ns ? ' · ' + ns + ' para la semana que viene' : ''), '<p>No se programan solos: márcalos para la semana que viene o prográmalos ahora.</p>' + bt('', 'data-ver-pend', 'Abrir el banco'), 'pend');   // v0.44
    return htmlAvisos(L);
  }

  var DIAS_CORTOS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  function chipsDias(id, sel) {
    return '<div class="dchips" id="' + id + '">' + DIAS_CORTOS.map(function (x) { return '<button type="button" data-dch="' + x + '" aria-pressed="' + (sel.indexOf(x) >= 0) + '">' + x + '</button>'; }).join('') + '</div>';
  }
  function leerDias(id) { return [].map.call(document.querySelectorAll('#' + id + ' [aria-pressed="true"]'), function (b) { return b.dataset.dch; }).join(', '); }

  function diaCortoIso(iso) { return DIAS_CORTOS[(new Date(iso + 'T12:00:00').getDay() + 6) % 7]; }
  /** Selector de mañanas libres para doble (Reestructurar): marcas todas y guardas una vez con «Guardar mañanas». */
  function bloqueDobles(id, sel) { return '<label>Mañanas libres para sesión doble</label>' + chipsDias(id, sel || '') + '<div class="row-sm"><button class="btn sm" type="button" id="' + id + '-ok" hidden>Guardar mañanas</button><span class="hint" id="' + id + '-st"></span></div>'; }
  function cablearDobles(id, lunes, alCambiar) {
    var box = document.getElementById(id), bt = document.getElementById(id + '-ok'), st = document.getElementById(id + '-st'); if (!box || !bt) return;
    var ant = leerDias(id);
    box.addEventListener('click', function (e) { if (!e.target.closest('[data-dch]')) return; setTimeout(function () { var v = leerDias(id); bt.hidden = v === ant; st.textContent = v === ant ? '' : 'Sin guardar'; if (alCambiar) alCambiar(v); }, 0); });
    bt.onclick = function () { var v = leerDias(id); bt.disabled = true; st.textContent = 'Guardando…';
      api({ action: 'semana_dobles', lunes: lunes, dobles: v, ver: S.data.semana }).then(ok).then(function (r) { ant = v; aplicarSemana(r.semana); bt.disabled = false; bt.hidden = true; st.textContent = 'Guardado: ' + (v || 'ninguna'); })
        .catch(function (er) { bt.disabled = false; st.textContent = mensajeError(er.message); }); };
  }

  /** Confirmar una semana: mañanas libres para doble, descanso y decisión sobre cada evento. */
  function abrirConfirmar(lunes) {
    var fin = sumarDias(lunes, 6), d = S.data;
    var cs = lunes === d.semana ? d.conf : lunes === sumarDias(d.semana, 7) ? d.confSiguiente : null;
    api({ action: 'eventos' }).then(ok).then(function (r) {
      var evs = r.eventos.filter(function (e) { var i = aIso(e.INICIO), f = aIso(e.FIN) || i; return i && f >= lunes && i <= fin; });
      S._evsConf = evs;
      abrirHoja('<div class="row"><h2>Cargar y confirmar · ' + fechaCorta(lunes) + '</h2><button class="btn-ghost" data-close type="button">Cerrar</button></div>' +
        '<form id="conff" class="avf"><label class="toggle"><input type="checkbox" id="cf-carga" checked><span><b>Cargar Fabrik</b><small>Lo que Gabi haya subido de esa semana (aunque sean solo unos días). Lo que tengas con 🔒 no se toca.</small></span></label>' +
        '<label>Mañanas libres para sesión doble</label>' + chipsDias('cf-dob', String(cs && cs['DOBLES (mañanas libres)'] || '')) +
        '<label>Días sin entrenar (descanso)</label>' + chipsDias('cf-des', String(cs && cs.DESCANSO || '')) +
        '<div class="part-lbl" style="margin-top:10px">Eventos de la semana</div>' +
        (evs.length ? evs.map(function (e, i) {
          return '<div class="evc"><div class="evc-top"><b>' + esc(e.EVENTO) + '</b><span class="hint">' + esc(e.INICIO) + (e.HORA ? ' ' + esc(e.HORA) : '') + '</span></div>' +
            '<div class="two"><div><label>Bloquea</label><select data-cf="' + i + '" data-k="BLOQUEA">' + ['Día completo', 'Mañana', 'Tarde', 'Parcial', 'No bloquea'].map(function (o) { return '<option' + (o === e.BLOQUEA ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select></div>' +
            '<div><label>Días antes bajando volumen</label><select data-cf="' + i + '" data-k="ANTES (días bajar volumen)">' + ['0', '1', '2', '3'].map(function (o) { return '<option' + (o === String(e['ANTES (días bajar volumen)'] || '0') ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select></div></div>' +
            '<div class="two"><div><label>Días después de recuperación</label><select data-cf="' + i + '" data-k="DESPUÉS (días recuperación)">' + ['0', '1', '2', '3'].map(function (o) { return '<option' + (o === String(e['DESPUÉS (días recuperación)'] || '0') ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select></div><div></div></div>' +
            '<label>Cómo proceder</label><input data-cf="' + i + '" data-k="CÓMO PROCEDER" value="' + esc(e['CÓMO PROCEDER'] || '') + '" placeholder="Ej. Mover el WOD al sábado AM; ese día solo movilidad">' + '</div>';
        }).join('') : '<div class="hint">No hay eventos esa semana. Si hay alguno, añádelo en el calendario.</div>') +
        '<button class="btn" type="button" data-nuevo-evento="' + lunes + '">＋ Añadir evento</button>' +
        '<label for="cf-not">Notas para la planificación</label><textarea id="cf-not" rows="2">' + esc(cs && cs.NOTAS || '') + '</textarea>' +
        '<button class="btn btn-primary" type="submit" id="cf-ok">Cargar y confirmar semana</button>' +
        '<div class="hint">Al confirmar, cada evento queda «Decidido». Hasta que la semana esté confirmada no se programa.</div></form>');
      document.getElementById('conff').onsubmit = function (ev) {
        ev.preventDefault();
        var b = document.getElementById('cf-ok'); b.disabled = true; b.textContent = 'Guardando…';
        var cambios = evs.map(function (e, i) {
          var o = { ID: e.ID, EVENTO: e.EVENTO, INICIO: e.INICIO, FIN: e.FIN, ESTADO: 'Decidido' };
          $scrim.querySelectorAll('[data-cf="' + i + '"]').forEach(function (inp) { o[inp.dataset.k] = inp.value.trim(); });
          return o;
        });
        var dec = cambios.map(function (o) { return o.EVENTO + ': ' + (o['CÓMO PROCEDER'] || o.BLOQUEA); }).join(' | ');
        cambios.reduce(function (p, o) { return p.then(function () { return api({ action: 'evento', evento: o }).then(ok); }); }, Promise.resolve())
          .then(function () { return api({ action: 'semana_conf', lunes: lunes, ver: d.semana, dobles: leerDias('cf-dob'), descanso: leerDias('cf-des'), decisiones: dec, notas: val('cf-not'), confirmar: true, cargar: document.getElementById('cf-carga').checked }); })
          .then(ok).then(function (res) { aplicarSemana(res.semana); render(); abrirPreviaExtras(lunes); toast('Semana confirmada' + (res.carga ? ' · ' + (res.carga.ok ? res.carga.cargados + ' bloques de Fabrik' : (res.carga.motivo || 'Fabrik sin cargar')) : '')); })
          .catch(falloApi(b));
      };
    }).catch(function (e) { toast(mensajeError(e.message)); });
  }

  /** «Ha surgido algo»: crea el evento y la solicitud de reestructuración desde ese momento. */
  function abrirSurge(iso) {
    var d = S.data, ahora = new Date(), turno = ahora.getHours() < 14 ? 'AM' : 'PM';
    abrirHoja('<div class="row"><h2>Ha surgido algo</h2><button class="btn-ghost" data-close type="button">Cerrar</button></div>' +
      '<div class="hint">Se reestructura desde el momento que indiques hasta el domingo. Fabrik no se mueve salvo que tú lo digas. Nada cambia hasta que apruebes la propuesta.</div>' +
      '<form id="surf" class="avf"><label for="su-e">¿Qué ha surgido?</label><input id="su-e" required maxlength="200" placeholder="Ej. Compromiso de trabajo">' +
      '<div class="two"><div><label for="su-f">Día del evento</label><input id="su-f" type="date" value="' + iso + '"></div><div><label for="su-h">Hora (opcional)</label><input id="su-h" type="time"></div></div>' +
      '<label>Qué bloquea</label><select id="su-b"><option>Tarde</option><option>Mañana</option><option>Día completo</option><option>Parcial</option></select>' +
      '<div class="two"><div><label for="su-d">Reestructurar desde</label><input id="su-d" type="date" value="' + (d.hoy > d.semana ? d.hoy : d.semana) + '"></div>' +
      '<div><label for="su-t">Turno</label><select id="su-t"><option' + (turno === 'AM' ? ' selected' : '') + '>AM</option><option' + (turno === 'PM' ? ' selected' : '') + '>PM</option></select></div></div>' +
      '<label for="su-a">¿Puedo mover algún bloque de Fabrik?</label><select id="su-a"><option>No, Fabrik no se mueve</option><option>Sí, si hace falta</option></select>' +
      '<label for="su-n">Notas (opcional)</label><textarea id="su-n" rows="2" placeholder="Ej. llego cansado el viernes; prefiero no hacer sesión doble"></textarea>' +
      '<button class="btn btn-primary" type="submit" id="su-ok">Enviar solicitud</button></form>');
    document.getElementById('surf').onsubmit = function (ev) {
      ev.preventDefault();
      var b = document.getElementById('su-ok'); b.disabled = true; b.textContent = 'Enviando…';
      api({ action: 'cambio', ver: d.semana, evento: val('su-e'), fechaEvento: val('su-f'), hora: val('su-h'), bloquea: val('su-b'), desde: val('su-d'), turno: val('su-t'),
        afecta: val('su-b') + ' del ' + val('su-f') + ' · Fabrik: ' + val('su-a'), notas: val('su-n') })
        .then(ok).then(function (res) { aplicarSemana(res.semana); cerrarHoja(); render(); toast('Solicitud guardada. Pídeme «reestructura» en el chat.'); })
        .catch(falloApi(b));
    };
  }

  /** Revisión de una propuesta de cambios: lo nuevo, lo que se quita y lo que pasa a pendientes. */
  function renderPropuesta() {
    var d = S.data, cid = S.propuesta, filas = (d.propuestas || {})[cid] || [], c = (d.cambios || []).filter(function (x) { return x.ID === cid; })[0];
    var porId = {}; (d.plan || []).forEach(function (r) { porId[r.ID] = r; });
    var html = cabeceraVista('Propuesta', 'Semana') + '<section class="me" style="display:block"><b>' + esc(c ? c.EVENTO : 'Cambios') + '</b><div class="hint">' + esc(c ? (c.AFECTA || '') + (c.RESPUESTA ? ' · ' + c.RESPUESTA : '') : '') + '</div></section>';
    html += filas.sort(function (a, b) { return aIso(a.FECHA) < aIso(b.FECHA) ? -1 : 1; }).map(function (r) {
      var quita = String(r.REEMPLAZA || '').split(/[,;\s]+/).filter(Boolean).map(function (id) { return porId[id]; }).filter(Boolean);
      var esNo = /NO HACER/.test(norm(r.ESTADO));
      return '<article class="block' + (esNo ? ' off' : ' prop') + '"><div class="b-head"><span class="b-num ex">' + (esNo ? '–' : '+') + '</span><span class="b-title">' + esc(r['TÍTULO'] || r.BLOQUE) + '</span></div>' +
        '<div class="b-tags"><span class="tag">' + esc(r['DÍA'] || '') + ' ' + esc(r.FECHA) + ' · ' + esc(r.TURNO) + '</span><span class="tag ex">' + esc(esNo ? 'No hacer → pendientes' : 'Nuevo / movido') + '</span></div>' +
        (r.CONTENIDO && !esNo ? '<div class="board small">' + esc(r.CONTENIDO) + '</div>' : '') +
        (quita.length ? '<div class="hint">Sustituye a: ' + quita.map(function (q) { return esc((q['TÍTULO'] || q.BLOQUE) + ' (' + q.FECHA + ' ' + q.TURNO + ')'); }).join(' · ') + '</div>' : '') +
        (r['POR QUÉ (cursiva)'] ? '<p class="why-t">' + esc(r['POR QUÉ (cursiva)']) + '</p>' : '') + '</article>';
    }).join('');
    html += '<div class="two-btn"><button class="btn" type="button" data-prop-res="0">Rechazar</button><button class="btn btn-primary" type="button" data-prop-res="1">Aprobar cambios</button></div>';
    $app.innerHTML = html;
    document.getElementById('atras').onclick = volverSemana;
  }

  /** v0.45 · bloque de un día pasado (hecho por defecto) que NO se hizo: «No hecho» (no cuenta) o «Pendiente» (no cuenta y va al banco). */
  function marcarNoHecho(o, banco, b) {
    if (!confirmar(b, banco ? '¿Al banco? Toca otra vez' : '¿No lo hiciste? Toca otra vez')) return;
    b.disabled = true;
    api(Object.assign({ action: 'no_hacer', ver: S.data.semana, motivo: banco ? 'Pendiente (no hecho el ' + fechaCorta(o.fecha) + ')' : 'No hecho', banco: banco }, o)).then(ok)
      .then(function (res) { aplicarSemana(res.semana); render(); toast(banco ? 'Guardado en el banco de pendientes' : 'Marcado como no hecho'); }).catch(falloApi(b));
  }
  function abrirNoHacer(o) {
    // v0.44 · al cancelar o «no hacer» la app pregunta si el bloque va al banco de pendientes (Menú › Pendientes): no se programa solo
    abrirHoja('<div class="row"><h2>No hacer</h2><button class="btn-ghost" data-close type="button">Cerrar</button></div>' +
      '<div class="hint">' + esc(o.titulo) + ' · ' + fechaCorta(o.fecha) + '</div>' +
      '<form id="nhf" class="avf"><label for="nh-m">Motivo (opcional)</label><input id="nh-m" maxlength="300" placeholder="Ej. fatiga lumbar, viaje, falta de tiempo">' +
      '<label class="chk"><input type="checkbox" id="nh-banco" checked> Guardar en el banco de pendientes</label>' +
      '<div class="two-btn"><button class="btn" type="button" id="nh-can">✕ Cancelar</button><button class="btn btn-primary" type="button" id="nh-ok">No hacer</button></div>' +
      '<div class="hint"><b>Cancelar</b>: no se hace y queda plegado; lo puedes reactivar. <b>No hacer</b>: queda tachado. Con la casilla, el bloque se guarda en el banco: desde Menú › Pendientes lo marcas para la semana que viene o lo programas ahora.</div></form>');
    var enviar = function (b, cancelar) {
      b.disabled = true; var banco = !!(document.getElementById('nh-banco') || {}).checked;
      api(Object.assign({ action: cancelar ? 'cancelar' : 'no_hacer', ver: S.data.semana, motivo: val('nh-m'), banco: banco }, o)).then(ok)
        .then(function (res) { aplicarSemana(res.semana); cerrarHoja(); render(); toast((cancelar ? 'Cancelado' : 'Marcado como no hacer') + (banco ? ' · guardado en el banco de pendientes' : '')); }).catch(falloApi(b));
    };
    document.getElementById('nh-can').onclick = function () { enviar(this, true); };
    document.getElementById('nh-ok').onclick = function () { enviar(this, false); };
    document.getElementById('nhf').onsubmit = function (ev) { ev.preventDefault(); };
  }
  /** v0.22 · Intercambiar una sesión entera (mañana, tarde) o el día entero con otro día. */
  function abrirIntercambio(iso) {
    var lunes = S.data.semana, q = { que: 'AM', dia: null, tu: 'AM' };
    var isos = [0, 1, 2, 3, 4, 5, 6].map(function (k) { return sumarDias(lunes, k); });
    var pinta = function () {
      abrirHoja('<div class="row"><h2>⇄ Cambiar sesión · ' + fechaCorta(iso) + '</h2><button class="btn-ghost" data-close type="button">Cerrar</button></div>' +
        '<label>¿Qué cambias?</label><div class="seg">' + [['AM', '☀️ Mañana'], ['PM', '🌙 Tarde'], ['DIA', 'Día entero']].map(function (o) { return '<button type="button" data-iq="' + o[0] + '" aria-pressed="' + (q.que === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>' +
        '<label>¿Por cuál?</label><div class="dchips">' + isos.map(function (x) { return '<button type="button" data-id="' + x + '" aria-pressed="' + (q.dia === x) + '"' + (x === iso && q.que === 'DIA' ? ' disabled' : '') + '>' + diaCortoIso(x) + ' ' + diaMes(x) + '</button>'; }).join('') + '</div>' +
        (q.que !== 'DIA' ? '<div class="seg">' + [['AM', 'Su mañana'], ['PM', 'Su tarde']].map(function (o) { return '<button type="button" data-it="' + o[0] + '" aria-pressed="' + (q.tu === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>' : '') +
        '<div class="hint">Todos los bloques pasan de un sitio al otro (Fabrik y extras). Lo tuyo queda con 🔒 candado. Bloque a bloque sigue en «↔ Mover».</div>' +
        '<button class="btn btn-primary" type="button" id="iq-ok"' + (q.dia ? '' : ' disabled') + '>Intercambiar</button>');
      $scrim.querySelectorAll('[data-iq]').forEach(function (b) { b.onclick = function () { q.que = b.dataset.iq; if (q.que !== 'DIA') q.tu = q.que === 'AM' ? 'AM' : 'PM'; pinta(); }; });
      $scrim.querySelectorAll('[data-id]').forEach(function (b) { b.onclick = function () { q.dia = b.dataset.id; pinta(); }; });
      $scrim.querySelectorAll('[data-it]').forEach(function (b) { b.onclick = function () { q.tu = b.dataset.it; pinta(); }; });
      document.getElementById('iq-ok').onclick = function () {
        var b = this; b.disabled = true; b.textContent = 'Intercambiando…';
        api({ action: 'intercambiar_sesion', a: iso + '|' + q.que, b: q.dia + '|' + (q.que === 'DIA' ? 'DIA' : q.tu), ver: S.data.semana }).then(ok)
          .then(function (r) { aplicarSemana(r.semana); cerrarHoja(); render(); toast(r.movidos + ' bloques intercambiados'); }).catch(falloApi(b));
      };
    };
    pinta();
  }

  // ---------- versiones especiales (p. ej. pestaña "26/10/2026 BADAJOZ") ----------
  function nombreVersion(n) { return String(n || '').toLowerCase().replace(/(^|\s)\S/g, function (c) { return c.toUpperCase(); }); }
  function htmlVariante(v, parte) {
    var tag = '<span class="v-tag">' + esc(nombreVersion(v.nombre)) + '</span>';
    if (v.tipo === 'quita') return '<div class="variant none">' + tag + '<span>No se hace este bloque</span></div>';
    var cuerpo = '';
    if (v.tipo === 'sustituye') {
      cuerpo = '<div class="v-title">' + esc(v.titulo) + '</div>' + v.partes.map(parte).join('');
    } else {
      if (v.titulo) cuerpo += '<div class="v-title">' + esc(v.titulo) + '</div>';
      cuerpo += v.partes.map(function (p) {
        return '<div class="v-part">' + (p.cambio === 'nueva' ? '<span class="v-mark">Nuevo</span>' : '') + parte(p) + '</div>';
      }).join('');
      if (v.quitadas && v.quitadas.length) cuerpo += '<p class="v-off">No se hace: ' + v.quitadas.map(esc).join(' · ') + '</p>';
    }
    var resumen = v.tipo === 'sustituye' ? 'En su lugar: ' + esc(v.titulo) : 'Cambios para ' + esc(nombreVersion(v.nombre));
    return '<details class="variant">' + '<summary>' + tag + '<span class="v-sum">' + resumen + '</span></summary><div class="exp-body">' + cuerpo + '</div></details>';
  }
  function bloqueExtra(e) {
    var b = e.bloque;
    function parte(p) {
      return '<div class="part">' + (p.etiqueta && p.tipo !== 'adapt' ? '<div class="part-lbl">' + esc(p.etiqueta) + '</div>' : '') +
        (p.texto ? '<div class="board small">' + pizarra(p.texto, { bloque: levantamiento(b.titulo) }) + '</div>' : '') + '</div>';
    }
    return '<details class="variant extra"><summary><span class="v-tag">' + esc(nombreVersion(e.nombre)) + '</span><span class="v-sum">Bloque extra: ' +
      esc(b.titulo) + '</span></summary><div class="exp-body">' + b.partes.map(parte).join('') + '</div></details>';
  }

  /** Aprobar el plan: ventana con barra de progreso y «¡Listo!» al terminar. */
  function aprobarPlan() {
    var nb = (S.data.plan || []).filter(function (r) { return norm(r.ESTADO) === 'BORRADOR'; }).length;
    abrirHoja('<div class="aprob"><h2>Aprobar plan</h2><p class="hint">' + nb + ' bloque' + (nb === 1 ? '' : 's') + ' pasan a programados.</p>' +
      '<div class="pbar carga"><i></i></div><p class="aprob-t" id="ap-t">Guardando…</p></div>');
    var el = document.getElementById('ap-t'), bar = $scrim.querySelector('.pbar');
    api({ action: 'plan_aprobar', lunes: S.data.semana }).then(ok).then(function (r) {
      aplicarSemana(r.semana); render();
      if (bar) bar.classList.add('fin');
      $scrim.querySelector('.aprob').innerHTML = '<div class="aprob-ok">✓</div><h2>¡Listo!</h2><p class="hint">' + r.aprobados + ' bloques programados. Si cambias algo, te pediré aprobarlo otra vez.</p><button class="btn btn-primary" type="button" data-close>Cerrar</button>';
    }).catch(function (e) { if (el) el.textContent = 'No se pudo aprobar: ' + mensajeError(e.message); if (bar) bar.classList.add('error'); });
  }

  // ---------- aviso breve en pantalla ----------
  var tToast = null;
  function toast(t) {
    var el = document.getElementById('toast');
    if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = t; el.classList.add('show');
    clearTimeout(tToast); tToast = setTimeout(function () { el.classList.remove('show'); }, 2600);
  }
  function val(id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; }

  // ---------- apariencia, cabecera de vistas y errores (antes en el menú) ----------
  var TEMAS = { oscuro: 'Oscuro', claro: 'Claro', auto: 'Automático' };
  function aplicarTema(t) {
    var r = document.documentElement;
    if (t === 'claro') r.setAttribute('data-theme', 'light');
    else if (t === 'oscuro') r.setAttribute('data-theme', 'dark');
    else r.removeAttribute('data-theme');
  }
  aplicarTema(leer('rte-tema') || 'oscuro');
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); S.instalar = e; });
  function volverSemana() { S.vista = null; render(); window.scrollTo({ top: 0 }); }
  function cabeceraVista(titulo, atras) {
    return '<header class="top"><button class="btn-ghost" type="button" id="atras">‹ ' + esc(atras) + '</button>' +
      '<span class="view-title">' + esc(titulo) + '</span></header>';
  }
  function urlSegura(u) { return /^https?:\/\//i.test(String(u || '').trim()) ? String(u).trim() : ''; }
  function mensajeError(m) {
    return { nota_valor_no_valido: 'La valoración va de 1 a 10.', fecha_no_valida: 'Esa fecha no es válida.', elige_estimulo: 'Marca al menos un estímulo para incentivar.', zona_no_valida: 'Elige la zona de la molestia.', fabrik_no_se_cambia: 'Los bloques de Fabrik no se cambian de estímulo.', estimulo_no_encontrado: 'Ese estímulo no está en el catálogo.', falta_dia_competi: 'Elige el día de la competi.', elige_dos: 'Marca al menos 2 bloques.', maximo_cuatro: 'Como mucho 4 bloques.', dos_metcons: 'No se fusionan dos metcons: cambiarían su estímulo.', bloque_no_activo: 'Uno de los bloques está cancelado o sustituido.', otra_semana: 'Los bloques tienen que ser de la misma semana.', no_es_fusion: 'Ese bloque no es una fusión.', dia_con_turno: 'El día entero solo se cambia por otro día entero.', misma_sesion: 'Es la misma sesión.', sesion_no_valida: 'Sesión no válida.',
      marca_incompleta: 'Falta el movimiento o el valor.', marca_valor_no_valido: 'Ese valor no es válido (kilos o reps: solo número; tiempo: mm:ss).', marca_tipo_no_valido: 'Ese tipo de marca no existe.', registro_incompleto: 'Falta la fecha o el bloque.', rpe_no_valido: 'El RPE va del 1 al 10.',
      la_fila_ha_cambiado: 'La hoja ha cambiado: recarga e inténtalo otra vez.', no_encontrado: 'Ya no existe.', no_autorizado: 'Cuenta no autorizada.',
      sesion_caducada: 'La sesión ha caducado: vuelve a entrar.', eventos_sin_decidir: 'Decide cómo proceder con cada evento antes de confirmar.',
      evento_incompleto: 'Pon nombre y fecha al evento.', falta_evento: 'Escribe qué ha surgido.', faltan_datos: 'Faltan datos del bloque.', memoria_llena: 'La memoria del navegador está llena: no se pudo guardar sin conexión.', modulo_no_disponible: 'Sin conexión: esta parte aún no se ha descargado.', solo_borrador: 'Solo se pueden quitar bloques en borrador.', token_no_valido: 'No se pudo registrar el dispositivo.', meta_incompleta: 'Pon el estímulo y el ámbito.', falta_fecha: 'Falta la fecha.' }[m] || ('No se pudo guardar' + (m ? ' (' + m + ')' : '') + '. Revisa la conexión.');
  }
  // ---------- marcas: agrupar y formatos (de la app de Gabi) ----------
  function agruparMarcas(lista) {
    var g = {};
    lista.forEach(function (x) {
      var k = x.marca.toUpperCase();
      var e = g[k] = g[k] || { lista: [], mejor: null };
      e.lista.push(x);
      if (!e.mejor || mejorQue(x, e.mejor)) e.mejor = x;
    });
    return g;
  }
  function valorNum(x) { if (x.tipo === 'Tiempo') { var p = String(x.valor).split(':').map(Number), sg = 0; p.forEach(function (n) { sg = sg * 60 + (n || 0); }); return p.length === 1 ? sg * 60 : sg; } return parseFloat(String(x.valor).replace(',', '.')); }
  function mejorQue(a, b) { return a.tipo === 'Tiempo' ? valorNum(a) < valorNum(b) : valorNum(a) > valorNum(b); }
  function fmtMarca(x) { if (!x) return ''; var u = { Kilos: ' kg', Calorías: ' cal', Reps: ' reps', Tiempo: '', Distancia: ' m' }[x.tipo] || ''; return x.valor + u; }
  var PH_MARCA = { Kilos: 'kg · ej. 102.5', Tiempo: 'mm:ss · ej. 3:45 (o 1:05:30)', Reps: 'reps · ej. 50', 'Calorías': 'cal · ej. 120', Distancia: 'metros · ej. 400' };
  var CATALOGO = { FRAN: 'Tiempo', GRACE: 'Tiempo', ISABEL: 'Tiempo', DIANE: 'Tiempo', HELEN: 'Tiempo', KAREN: 'Tiempo', MURPH: 'Tiempo', CINDY: 'Reps',
    '400 M RUN': 'Tiempo', '1 K RUN': 'Tiempo', '5 K RUN': 'Tiempo', '10 K RUN': 'Tiempo', '500 M ROW': 'Tiempo', '2 K ROW': 'Tiempo', '1 K SKI': 'Tiempo',
    '50 CAL BIKE': 'Tiempo', HYROX: 'Tiempo', 'HYROX DOBLES': 'Tiempo', 'MAX PULL UPS': 'Reps', 'MAX STRICT PULL UPS': 'Reps', 'MAX T2B': 'Reps', 'MAX HSPU': 'Reps',
    'MAX DU': 'Reps', 'MAX RING MUSCLE UP': 'Reps', 'MAX BAR MUSCLE UP': 'Reps', 'HS WALK': 'Distancia', 'CLEAN & JERK': 'Kilos', 'OVERHEAD SQUAT': 'Kilos',
    'STRICT PRESS': 'Kilos', 'PUSH PRESS': 'Kilos', THRUSTER: 'Kilos' };
  function nombresCatalogo(propios) {
    var l = Object.keys(CATALOGO).concat(propios.map(function (n) { return n.toUpperCase(); }));
    return l.filter(function (x, i) { return l.indexOf(x) === i; });
  }

  // ---------- tiempos: huecos h · min · s (y texto libre con : , ; ' " . o espacios) ----------
  /** "12:45", "12,45", "12'45\"", "1.05.30", "1245" → {h,m,s}. null si no se entiende o los segundos pasan de 59. */
  function partesTiempo(txt) {
    var t = String(txt == null ? '' : txt).trim();
    if (!t) return null;
    var p = t.split(/[^0-9]+/).filter(function (x) { return x !== ''; }).map(Number);
    if (!p.length) return null;
    if (p.length === 1) {
      var d = String(p[0]);
      if (d.length <= 2) p = [p[0], 0];                                   // "12" → 12 min
      else if (d.length <= 4) p = [Number(d.slice(0, -2)), Number(d.slice(-2))];   // "1245" → 12:45
      else p = [Number(d.slice(0, -4)), Number(d.slice(-4, -2)), Number(d.slice(-2))]; // "10530" → 1:05:30
    }
    if (p.length > 3) return null;
    var h = p.length === 3 ? p[0] : 0, m = p[p.length - 2], s = p[p.length - 1];
    if (s > 59 || (p.length === 3 && m > 59)) return null;
    h += Math.floor(m / 60); m = m % 60;
    if (!h && !m && !s) return null;
    return { h: h, m: m, s: s };
  }
  function textoTiempo(o) {
    if (!o) return '';
    var dd = function (n) { return (n < 10 ? '0' : '') + n; };
    return o.h ? o.h + ':' + dd(o.m) + ':' + dd(o.s) : o.m + ':' + dd(o.s);
  }
  function campoTiempo(id, valor) {
    var o = partesTiempo(valor) || {};
    var caja = function (k, lbl, ph, max, v) {
      return '<label class="tz"><input id="' + id + '-' + k + '" inputmode="numeric" pattern="[0-9]*" autocomplete="off" data-max="' + max + '" placeholder="' + ph + '" value="' + (v != null && (v || k !== 'h') ? v : '') + '" aria-label="' + lbl + '"><span>' + lbl + '</span></label>';
    };
    return '<div class="tiempo" id="' + id + '" role="group" aria-label="Tiempo">' +
      caja('h', 'horas', '0', 2, o.h) + '<b aria-hidden="true">:</b>' + caja('m', 'min', '12', 3, o.m != null ? o.m : null) + '<b aria-hidden="true">:</b>' +
      caja('s', 'seg', '45', 2, o.s != null ? (o.s < 10 ? '0' + o.s : o.s) : null) + '</div>';
  }
  /** Lee los huecos. '' si están vacíos; null si hay un error (y lo marca en rojo). */
  function leerTiempo(id) {
    var g = function (k) { var e = document.getElementById(id + '-' + k); return e ? e.value.replace(/\D/g, '') : ''; };
    var h = g('h'), m = g('m'), s = g('s');
    var w = document.getElementById(id);
    if (!h && !m && !s) return '';
    var o = partesTiempo(h ? h + ':' + (m || 0) + ':' + (s || 0) : (m || 0) + ':' + (s || 0));
    if (w) w.classList.toggle('mal', !o);
    return o ? textoTiempo(o) : null;
  }
  /**
   * Comportamiento de los huecos:
   *  · "12:45" (o 12,45 · 12'45 · 12;45 · 12.45) escrito o pegado en cualquier hueco → se reparte solo.
   *  · Un número + separador ("12,") → se queda el número y salta al hueco siguiente.
   *  · Solo cifras; al llenar 2 cifras en horas o minutos, salta al siguiente.
   */
  function enlazarTiempo(id) {
    var w = document.getElementById(id);
    if (!w) return;
    var cajas = ['h', 'm', 's'].map(function (k) { return document.getElementById(id + '-' + k); });
    var MAX = [2, 3, 2];
    cajas.forEach(function (c, i) {
      c.oninput = function () {
        var v = c.value;
        w.classList.remove('mal');
        if (/[^0-9]/.test(v)) {
          var nums = v.split(/[^0-9]+/).filter(function (x) { return x !== ''; });
          if (nums.length >= 2) {
            var o = partesTiempo(v);
            if (o) { cajas[0].value = o.h ? o.h : ''; cajas[1].value = o.m; cajas[2].value = (o.s < 10 ? '0' : '') + o.s; cajas[2].focus(); return; }
          }
          c.value = (nums[0] || '').slice(0, MAX[i]);
          if (nums.length === 1 && cajas[i + 1]) { cajas[i + 1].focus(); try { cajas[i + 1].select(); } catch (e) {} }
          return;
        }
        if (v.length > MAX[i]) c.value = v = v.slice(0, MAX[i]);
        if (i < 2 && v.length >= 2) { cajas[i + 1].focus(); try { cajas[i + 1].select(); } catch (e) {} }
      };
      c.onfocus = function () { try { c.select(); } catch (e) {} };
      c.onkeydown = function (e) { if (e.key === 'Backspace' && !c.value && i > 0) cajas[i - 1].focus(); };
    });
  }


  function copiar(texto, msg) {
    var hecho = function () { toast(msg || 'Copiado'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texto).then(hecho).catch(function () { copiarViejo(texto); hecho(); });
    else { copiarViejo(texto); hecho(); }
  }
  function copiarViejo(t) {
    var a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.position = 'fixed'; a.style.opacity = '0';
    document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a);
  }

  function abrirVideoUrl(nombre, url) {
    var id = idVideo(url);
    abrirHoja('<div class="row"><h2>' + esc(nombre) + '</h2><button class="btn-ghost" data-close type="button">Cerrar</button></div>' +
      (id ? '<div class="player"><iframe src="https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&playsinline=1&rel=0&modestbranding=1" title="' + esc(nombre) + '" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>' : '') +
      '<a class="btn" href="' + esc(url) + '" target="_blank" rel="noopener">Abrir en YouTube</a>');
  }
  // =====================================================================
  //  EXTRA v4.1 · calculadora lb/kg · instalar en cualquier sistema · acceso «Solo eventos» · perfil
  // =====================================================================

  // ---------- calculadora lb ⇄ kg (ventana flotante, no tapa ni cambia la pantalla) ----------
  var LB = 0.45359237;
  var ICO_CALC = '<span class="calc-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="13.5" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 13.5V9.5M9.5 3.5h5M18 7l1.5-1.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>kg</span>';
  // ---------- v0.35 · barra inferior fija (DN-29-09/10/12) ----------
  //   La barra (<nav id="tabbar"> en index.html) está FUERA de #app: no se repinta con cada render, solo se marca el botón activo.
  var VISTAS_MENU = { pendientes: 1, ajustes: 1, cobertura: 1, ciclo: 1, calendario: 1, hoja: 1, extras: 1, reest: 1, competis: 1, aprendizaje: 1, operacion: 1, rendimiento: 1, resumen: 1 };
  function barraActiva() { return S.vista === 'nutri' ? 'nutri' : VISTAS_MENU[S.vista] ? 'menu' : 'semana'; }
  function pintarBarra(ocultar) {
    var nav = document.getElementById('tabbar'); if (!nav) return;
    var ver = !ocultar && !!S.data, act = barraActiva();
    nav.hidden = !ver; document.body.classList.toggle('con-barra', ver);
    [].forEach.call(nav.querySelectorAll('[data-barra]'), function (b) {
      var on = b.dataset.barra === act;
      b.classList.toggle('on', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
  }
  (function () {
    var nav = document.getElementById('tabbar'); if (!nav) return;
    nav.addEventListener('click', function (e) {
      var b = e.target.closest('[data-barra]'); if (!b || !S.data) return;
      var k = b.dataset.barra, d = S.data;
      usoContar('barra:' + k);
      if (k === 'semana') {
        if (S.vista) { S.vista = null; render(); window.scrollTo({ top: 0 }); return; }                 // venías de otra vista: vuelves a la semana
        var l = lunesIso(d.hoy);                                                                          // ya estabas en Semana: vuelve a hoy
        if (l === d.semana) { S.dia = diaInicial(); repintarDia(); window.scrollTo({ top: 0 }); } else irSemana(l);
      } else if (k === 'herr') abrirHerramientas();
      else if (k === 'menu') abrirAjustes();
      else if (k === 'nutri') { cerrarHoja(); S.vista = 'nutri'; render(); window.scrollTo({ top: 0 }); }
    });
  })();
  /** Alimentación: la dibuja el módulo diferido m-nutri.js (window.RTE_NUTRI.render(contenedor, ctx)); si aún no existe, avisa. */
  function renderNutri() {
    $app.innerHTML = cabeceraVista('Alimentación', 'Semana') + '<div id="nutri-root"></div>';
    document.getElementById('atras').onclick = volverSemana;
    var raiz = document.getElementById('nutri-root');
    var vacio = function () { if (S.vista === 'nutri' && raiz.isConnected) raiz.innerHTML = '<div class="empty">Alimentación · llegando en esta versión</div>'; };
    cargarMod('nutri').then(function () {
      if (S.vista !== 'nutri' || !raiz.isConnected) return;
      if (window.RTE_NUTRI && typeof window.RTE_NUTRI.render === 'function') window.RTE_NUTRI.render(raiz, { api: api, S: S, toast: toast, esc: esc });
      else vacio();
    }).catch(vacio);
  }

  // ---------- v0.35 · registro de uso (DN-29-14): cuenta aperturas de opciones del menú, botones de la barra y herramientas ----------
  //   Se guarda en localStorage («rte-uso»: día|clave → { n veces, p primera hora, u última }) y se envía agrupado por la cola sin conexión (action «uso»).
  function usoContar(clave) {
    if (!clave) return;
    try {
      var t = new Date(), hm = pad2(t.getHours()) + ':' + pad2(t.getMinutes()), u = leer('rte-uso') || {}, k = hoyLocal() + '|' + clave, x = u[k] || { n: 0, p: hm };
      x.n++; x.u = hm; u[k] = x; guardar('rte-uso', u);
    } catch (e) {}
    rteUso(clave);   // v0.48 · el mismo hecho entra en el registro nuevo (APP · USO)
  }
  var USO_T = 0;
  /** Pasa lo contado a la cola (persistente, con «op» único) y la vacía. Sin forzar, como mucho una vez por minuto (se llama desde cada api()). */
  function usoVolcar(forzar) {
    try {
      var u = leer('rte-uso'), ks = u ? Object.keys(u).slice(0, 80) : [];
      if (!ks.length || !auth.currentUser || (!forzar && Date.now() - USO_T < 60000)) return;
      USO_T = Date.now();
      var usos = ks.map(function (k) { var i = k.indexOf('|'); return { f: k.slice(0, i), c: k.slice(i + 1), n: u[k].n, p: u[k].p, u: u[k].u }; });
      var c = leer('rte-cola') || []; c.push({ t: Date.now(), cuerpo: { action: 'uso', op: uid(), usos: usos } });
      if (!guardarSeguro('rte-cola', c)) return;
      ks.forEach(function (k) { delete u[k]; }); guardar('rte-uso', u);
      vaciarCola();
    } catch (e) {}
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') usoVolcar(true); });
  window.addEventListener('pagehide', function () { usoVolcar(true); });

  // ---------- v0.48 · rte.uso(evento, detalle): qué usa Pablo de la app (APP · USO, hoja oculta) ----------
  //   Nunca bloquea: rteUso solo empuja a un array. Cada 60 s (y al ocultar la página) el lote pasa a localStorage y se envía en segundo plano
  //   (action «uso_log», sin barra de carga). Si falla o no hay red, el lote se queda guardado y se reenvía; el servidor deduplica por «op».
  //   Detalle: solo letras minúsculas, cifras y _.:=,+- (60 caracteres): nunca texto libre del usuario.
  var UL_ACC = /^(nota_sesion|nota_plan|nota_valorar|registrar|registrar_dia|registro_borrar|cambio|cambio_resolver|no_hacer|cancelar|reactivar|fusionar|desfusionar|cambiar_estimulo|intercambiar|intercambiar_sesion|estimulos_cambio|pend_marcar|pend_estado|pend_propuesta|pend_programar|pendiente|pendiente_editar|pendientes_banco|cargar_fabrik|extras_previa|generar_extras|feedback_extra|bloque|bloque_editar|bloque_quitar|bloque_borrar|plantilla|semana_manual|molestia|sueno|pct_bloque|marca|wod|metcon_generar|reest_proponer|reest_aplicar|evento|dia_aprobar|nutri_marcar|nutri_aprobar|chequeo|carrera|meta|meta_ajuste|refuerzo|nota_bloque|pedir_claude|plan_aprobar|semana_dobles|regla_activa|enviar_resumen|backup_ahora)$/;
  function ulSan(s) { return String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9_.:+-]/g, '').slice(0, 24); }
  function rteUso(ev, det) {
    try {
      ev = String(ev || '').toLowerCase();
      if (!/^[a-z0-9_]{2,12}:[a-z0-9_.-]{1,40}$/.test(ev)) return;
      var d = '';
      if (det && typeof det === 'object') d = Object.keys(det).slice(0, 4).map(function (k) { return ulSan(k) + '=' + ulSan(det[k]); }).join(',');
      else if (det != null) d = ulSan(det);
      UL.q.push({ t: Date.now(), e: ev, d: d.slice(0, 60) });
      if (UL.q.length > 400) UL.q.splice(0, UL.q.length - 400);
    } catch (e) {}
  }
  function ulAccion(a) { if (UL_ACC.test(String(a || ''))) rteUso('accion:' + a); }
  /** Tiempo en vista: cada cambio de vista cierra la anterior con los segundos que estuvo visible (≥ 2 s). */
  function ulTiempo() {
    if (UL.vista && UL.vt) { var s = Math.round((Date.now() - UL.vt) / 1000); if (s >= 2) rteUso('tiempo:' + UL.vista, { s: Math.min(s, 3600) }); }
    UL.vt = 0;
  }
  function ulVista(v) {
    v = String(v || 'semana').toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 40);
    if (v === UL.vista) return;
    ulTiempo(); UL.vista = v; UL.vt = document.visibilityState === 'hidden' ? 0 : Date.now();
  }
  /** Pasa lo acumulado a localStorage (lote con «op» propio) y lo envía en segundo plano. oculto = la página se va: sendBeacon/keepalive, sin esperar. */
  function ulEnviar(oculto) {
    try {
      var u = auth.currentUser, lotes = leer('rte-usolog') || [];
      if (UL.q.length) { lotes.push({ op: uid(), ev: UL.q.splice(0, 200) }); lotes = lotes.slice(-20); guardar('rte-usolog', lotes); }
      if (!lotes.length || !u || navigator.onLine === false) return;
      if (oculto) {   // al ocultar no hay tiempo de pedir token: se usa el último y el lote sigue guardado hasta que un envío normal lo confirme (el servidor ignora repetidos)
        if (!UL.tok) return;
        lotes.slice(0, 3).forEach(function (l) {
          var cuerpo = JSON.stringify({ action: 'uso_log', op: l.op, v: String(WEB_VERSION).replace(/\s+/g, ''), ev: l.ev, idToken: UL.tok });
          try { if (!(navigator.sendBeacon && navigator.sendBeacon(CFG.apiUrl, new Blob([cuerpo], { type: 'text/plain;charset=utf-8' })))) fetch(CFG.apiUrl, { method: 'POST', body: cuerpo, keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' } }).catch(function () {}); } catch (e) {}
        });
        return;
      }
      if (UL.env) return;
      UL.env = true;
      var l0 = lotes[0];
      apiSin({ action: 'uso_log', op: l0.op, v: String(WEB_VERSION).replace(/\s+/g, ''), ev: l0.ev }, false, u).then(function (r) {
        UL.env = false;
        if (r && r.ok) { var g = (leer('rte-usolog') || []).filter(function (x) { return x.op !== l0.op; }); guardar('rte-usolog', g); if (g.length) setTimeout(function () { ulEnviar(false); }, 1500); }
      }, function () { UL.env = false; });
    } catch (e) { UL.env = false; }
  }
  setInterval(function () { ulTiempo(); if (UL.vista && document.visibilityState !== 'hidden') UL.vt = Date.now(); ulEnviar(false); }, 60000);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') { ulTiempo(); ulEnviar(true); } else if (UL.vista) UL.vt = Date.now();
  });
  window.addEventListener('pagehide', function () { ulTiempo(); ulEnviar(true); });
  /** Botones que son solo interfaz (no llaman al servidor): un único oyente en captura, sin tocar los manejadores existentes. */
  var UL_UI = [['.day-btn', 'ui:dia'], ['.vid,[data-v].vid-row', 'ui:video'], ['[data-hecho]', 'ui:hecho'], ['[data-nota]', 'ui:nota'], ['[data-todo-hecho]', 'ui:todo_hecho'], ['[data-tm]', 'ui:timer'], ['[data-compartir]', 'ui:compartir'], ['[data-ver-pend]', 'ui:banco_abrir'],
    ['[data-fb-guardar],[data-fbr],[data-fbrpe],[data-rpe-rap]', 'ui:feedback']];
  document.addEventListener('click', function (e) {
    try { var t = e.target; if (!t || !t.closest) return; for (var i = 0; i < UL_UI.length; i++) if (t.closest(UL_UI[i][0])) { rteUso(UL_UI[i][1]); return; } } catch (x) {}
  }, true);
  window.rte = window.rte || {}; window.rte.uso = rteUso;

  /** Botón de herramientas: calculadora lb/kg, timer libre y % de RM. */
  function abrirHerramientas() {
    if (document.getElementById('calc')) { toggleCalc(); return; }
    abrirHoja('<div class="row"><h2>Herramientas</h2><button class="btn-ghost" data-close type="button">Cerrar</button></div><div class="herr">' +
      '<button type="button" class="herr-op" data-herr="calc"><span class="herr-ico">lb<i>⇄</i>kg</span><b>Calculadora</b><span>Libras ⇄ kilos</span></button>' +
      '<button type="button" class="herr-op" data-herr="timer"><span class="herr-ico"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13.5" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 13.5V9.5M9.5 3.5h5M18 7l1.5-1.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span><b>Timer libre</b><span>For time, AMRAP, EMOM, Tabata…</span></button>' +
      '<button type="button" class="herr-op herr-rm" data-herr="rm"><span class="herr-ico">%<i>→</i>kg</span><b>% de RM</b><span>Kilos y discos por lado</span></button></div>');
  }
  /** % de RM: eliges un movimiento de tus marcas y un % → kilos (al 0,5 más cercano, como en las pizarras) y discos por lado. */
  function abrirPorcentajeRM() {
    var m = marcasKilos(), nombres = Object.keys(m).sort();
    var cab = '<div class="row"><h2>% de RM</h2><button class="btn-ghost" data-close type="button">Cerrar</button></div>';
    if (!nombres.length) { abrirHoja(cab + '<div class="hint">Aún no tienes marcas en kilos. Registra un 1RM en Menú › Marcas y vuelve aquí.</div><button class="btn" type="button" data-herr-volver>‹ Herramientas</button>'); return; }
    var ult = leer('rte-rm-ult') || {}, mov0 = m[ult.mov] ? ult.mov : nombres[0], pct0 = ult.pct > 0 ? ult.pct : 80;
    abrirHoja(cab + '<div class="rm-tool"><label for="rm-mov">Movimiento</label><select id="rm-mov" class="inp">' + nombres.map(function (k) {
      return '<option value="' + esc(k) + '"' + (k === mov0 ? ' selected' : '') + '>' + esc(cap(k)) + ' · ' + esc(fmtNum(m[k])) + ' kg</option>'; }).join('') + '</select>' +
      '<label for="rm-pct">Porcentaje</label><div class="calc-row rm-row"><label><input id="rm-pct" inputmode="decimal" autocomplete="off" value="' + pct0 + '"><span>%</span></label></div>' +
      '<div class="calc-chips" id="rm-chips">' + [50, 60, 65, 70, 75, 80, 85, 90, 95, 100].map(function (n) { return '<button type="button" data-rm-pct="' + n + '">' + n + '%</button>'; }).join('') + '</div>' +
      '<div class="rm-res" id="rm-res" aria-live="polite"></div></div><button class="btn" type="button" data-herr-volver>‹ Herramientas</button>');
    var sel = document.getElementById('rm-mov'), inp = document.getElementById('rm-pct'), res = document.getElementById('rm-res');
    var calc = function () {
      var rm = m[sel.value], p = leerNum(inp.value);
      if (!(p > 0) || p > 150) { res.innerHTML = '<div class="hint">Pon un porcentaje entre 1 y 150.</div>'; return; }
      var kg = Math.round(rm * p / 100 * 2) / 2;
      res.innerHTML = '<div class="rm-kg">' + esc(fmtNum(kg)) + ' <small>kg</small>' + (enLb() ? ' <span>≈ ' + aLb(kg) + ' lb</span>' : '') + '</div>' +
        '<div class="rm-disc"><b>Discos</b> ' + esc(discosLado(kg)) + '</div><div class="hint">' + esc(fmtNum(p)) + '% de ' + esc(fmtNum(rm)) + ' kg (' + esc(cap(sel.value)) + ')' + (enLb() ? ' · barra 45 lb' : ' · barra 20 kg') + '</div>';
      guardar('rte-rm-ult', { mov: sel.value, pct: p });
    };
    sel.onchange = calc; inp.oninput = calc;
    [].forEach.call(document.querySelectorAll('[data-rm-pct]'), function (b) { b.onclick = function () { inp.value = b.dataset.rmPct; calc(); }; });
    calc();
  }
  function redondear(x) { return Math.round(x * 10) / 10; }
  function fmtNum(x) { return isFinite(x) ? String(redondear(x)).replace('.', ',') : ''; }
  function leerNum(v) { var n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? NaN : n; }
  function toggleCalc(forzar) {
    var el = document.getElementById('calc');
    if (el && forzar !== true) { el.remove(); guardar('rte-calc', false); return; }
    if (el) return;
    el = document.createElement('div');
    el.id = 'calc'; el.className = 'calc'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Calculadora libras y kilos');
    var ult = leer('rte-calc-v') || '';
    el.innerHTML = '<div class="calc-top"><b>Libras ⇄ kilos</b><button class="icon-btn" type="button" data-calc-cerrar aria-label="Cerrar">×</button></div>' +
      '<div class="calc-row"><label><input id="calc-lb" inputmode="decimal" autocomplete="off" placeholder="135"><span>lb</span></label><b aria-hidden="true">=</b>' +
      '<label><input id="calc-kg" inputmode="decimal" autocomplete="off" placeholder="61,2"><span>kg</span></label></div>' +
      '<div class="calc-chips" id="calc-chips">' + [45, 35, 95, 135, 185, 225].map(function (n) { return '<button type="button" data-lb="' + n + '">' + n + ' lb</button>'; }).join('') + '</div>' +
      '<div class="hint">Barra olímpica: 45 lb ≈ 20,4 kg · 35 lb ≈ 15,9 kg</div>';
    document.body.appendChild(el);
    var lb = document.getElementById('calc-lb'), kg = document.getElementById('calc-kg');
    lb.oninput = function () { var n = leerNum(lb.value); kg.value = isNaN(n) ? '' : fmtNum(n * LB); guardar('rte-calc-v', lb.value); };
    kg.oninput = function () { var n = leerNum(kg.value); lb.value = isNaN(n) ? '' : fmtNum(n / LB); guardar('rte-calc-v', lb.value); };
    if (ult) { lb.value = ult; lb.oninput(); }
    guardar('rte-calc', true);
  }

  // ---------- instalar la app: Windows/Mac/Android con botón; iPhone/iPad con pasos guiados ----------
  function esStandalone() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  }
  function entorno() {
    var ua = navigator.userAgent || '', ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && 'ontouchend' in document);
    var nav = /CriOS/.test(ua) ? 'chrome' : /FxiOS|Firefox/.test(ua) ? 'firefox' : /EdgiOS|Edg\//.test(ua) ? 'edge' : /SamsungBrowser/.test(ua) ? 'samsung' :
      /Chrome|Chromium/.test(ua) ? 'chrome' : /Safari/.test(ua) ? 'safari' : 'otro';
    var so = ios ? 'ios' : /Android/i.test(ua) ? 'android' : /Mac/i.test(ua) ? 'mac' : 'windows';
    return { so: so, nav: nav };
  }
  var ICO_IOS_SHARE = '<svg class="ico-inline" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 11H5v10h14V11h-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
  function pasosInstalar() {
    var e = entorno();
    if (e.so === 'ios') return '<ol class="steps">' +
      '<li>Pulsa <b>Compartir</b> ' + ICO_IOS_SHARE + (e.nav === 'safari' ? ' (abajo en el centro en iPhone; arriba en iPad).' : ' (en Chrome está arriba a la derecha, junto a la dirección).') + '</li>' +
      '<li>Desliza hacia abajo y toca <b>Añadir a pantalla de inicio</b>. Si no aparece: <b>Editar acciones</b> y actívala.</li>' +
      '<li>Pulsa <b>Añadir</b>. El icono de la E aparece con tus apps y se abre a pantalla completa.</li></ol>' +
      '<div class="hint">Apple no deja que una web se instale sola con un botón: hay que hacerlo desde Compartir. Funciona en Safari y, desde iOS 16.4, también en Chrome y Edge.</div>';
    if (e.so === 'android') return '<ol class="steps">' +
      (e.nav === 'samsung' ? '<li>Menú <b>≡</b> (abajo) → <b>Añadir página a</b> → <b>Pantalla de inicio</b>.</li>' :
        e.nav === 'firefox' ? '<li>Menú <b>⋮</b> → <b>Instalar</b> (o <b>Añadir a pantalla de inicio</b>).</li>' :
        '<li>Menú <b>⋮</b> (arriba a la derecha) → <b>Instalar aplicación</b> (o <b>Añadir a pantalla de inicio</b>).</li>') +
      '<li>Pulsa <b>Instalar</b>. Aparece el icono de la E con tus apps.</li></ol>';
    if (e.so === 'mac' && e.nav === 'safari') return '<ol class="steps"><li>Menú <b>Archivo → Añadir al Dock</b> (Safari 17 o posterior).</li><li>Pulsa <b>Añadir</b>. Se abre como una app más desde el Dock o Launchpad.</li></ol>';
    if (e.nav === 'firefox') return '<p>Firefox de ordenador no instala webs como app. Abre esta misma dirección en <b>Chrome</b> o <b>Edge</b> y pulsa <b>Instalar</b>.</p>';
    return '<ol class="steps"><li>En la barra de direcciones, pulsa el icono <b>Instalar</b> (una pantalla con una flecha). Si no aparece: menú <b>⋮</b> → <b>Enviar, guardar y compartir</b> → <b>Instalar página como aplicación</b> (Edge: <b>Aplicaciones → Instalar este sitio como una aplicación</b>).</li>' +
      '<li>Pulsa <b>Instalar</b>. Se crea un icono en el escritorio y en el menú Inicio (Windows) o en Aplicaciones (Mac).</li></ol>';
  }
  function instalar() {
    if (S.instalar) {
      S.instalar.prompt();
      S.instalar.userChoice.then(function (r) { S.instalar = null; if (r && r.outcome === 'accepted') toast('Instalando Road To Elite…'); render(); });
      return;
    }
    abrirHoja('<div class="row"><h2>Instalar la app</h2><button class="btn-ghost" data-close type="button">Cerrar</button></div>' + pasosInstalar());
  }
  function htmlInstalar() {
    if (esStandalone()) return '<div class="hint">Ya la tienes instalada: la estás usando como app. ✓</div>';
    return '<button class="btn btn-primary" type="button" data-instalar>Instalar la app en este ' + (/ios|android/.test(entorno().so) ? 'móvil' : 'ordenador') + '</button>' +
      (S.instalar ? '' : pasosInstalar());
  }
  function bannerInstalar() {
    if (esStandalone() || leer('rte-inst-cerrado')) return '';
    var e = entorno();
    if (!S.instalar && e.so !== 'ios' && e.so !== 'android') return '';
    return '<div class="inst-banner"><div><b>Instala Road To Elite</b><span class="hint">Ábrela desde un icono, a pantalla completa.</span></div>' +
      '<button class="btn btn-primary" type="button" data-instalar>Instalar</button><button class="icon-btn" type="button" data-inst-cerrar aria-label="No mostrar más">×</button></div>';
  }
  window.addEventListener('appinstalled', function () { S.instalar = null; guardar('rte-inst-cerrado', true); toast('App instalada'); if (S.data) render(); });


  // =====================================================================
  //  TIMER · detección por parte (sin dependencias: se prueba en Node con fabrik/partes.json)
  //  Grupos: intervalo {cada, rondas, cap?} · cuenta {dur, etiqueta} · onoff {on, off, rondas}
  //          descanso {dur} · series {series, descanso, pasos:[{t:'tiempo'|'tap'|'pausa', s?, txt?}]} · crono {}
  //  Solo hay timer donde Gabi escribe un tiempo de estructura. Isometrías y tempos se ignoran.
  // =====================================================================
  var TM_TIEMPO = /(\d+)[ \t]*'[ \t]*(?:(\d{1,2})[ \t]*(?:"|''|”|″))?|(\d+)[ \t]*(?:"|''|”|″)/;   // v0.36 · los segundos solo con comilla: «4' 18/15 CAL» es 4', no 4'18"
  /** Primer tiempo del texto, en segundos. Rangos «2/3'» → 2'; «90"/2'» → 90". */
  function tmSeg(s) {
    s = String(s || '');
    var r = s.match(/(\d+)[ \t]*\/[ \t]*\d+[ \t]*'/);
    if (r && s.indexOf(r[0]) <= s.search(TM_TIEMPO)) return Number(r[1]) * 60;
    var m = s.match(TM_TIEMPO);
    if (!m) return null;
    if (m[3]) return Number(m[3]);
    return Number(m[1]) * 60 + Number(m[2] || 0);
  }
  function tmFmt(s) {
    if (s == null) return '—';
    s = Math.round(s); var m = Math.floor(s / 60), r = s % 60;
    return m + ':' + (r < 10 ? '0' : '') + r;
  }
  function tmNum(s) { var m = String(s || '').match(/(\d+)/); return m ? Number(m[1]) : null; }

  /** Cuántas series hay escritas debajo de un EVERY sin «X N»: «2 SETS 75%», «SET 1/2/3/4:», «80/83/85/88/90/90%». */
  function tmSeriesDebajo(lineas, desde) {
    var suma = 0, maxSet = 0, porc = 0;
    for (var i = desde; i < lineas.length; i++) {
      var l = lineas[i];
      if (/^(EVERY|EMOM|E\d+MOM|EM\d+\s*[MN]\b|AMRAP|TIME ?CAP|REST\b|THEN|INTO|[A-Z](\.\d)?\))/.test(l)) break;
      var a = l.match(/^(\d+)\s*SETS?\s+\d/); if (a) suma += Number(a[1]);
      var b = l.match(/^SETS?\s+([\d\/]+)\s*:/); if (b) b[1].split('/').forEach(function (x) { maxSet = Math.max(maxSet, Number(x) || 0); });
      var c = l.match(/^(\d+(?:[.,]\d+)?(?:\/\d+(?:[.,]\d+)?){2,})\s*%/); if (c && !porc) porc = c[1].split('/').length;
    }
    return suma || maxSet || porc || null;
  }

  /** Ejercicio que toca en cada ronda: «1': …», «ODD: … / EVEN: …», «ALTERNANDO A Y B» + «A) …». */
  function tmEstaciones(lineas, desde) {
    var min = [], oe = [], abc = [], alt = false;
    for (var i = desde; i < lineas.length; i++) {
      var l = lineas[i];
      if (/^(EVERY|EMOM|E\d+MOM|EM\d+\s*[MN]\b|AMRAP|TIME ?CAP|REST\b)/.test(l) && i > desde) break;
      var m;
      if ((m = l.match(/^(\d+)\s*'\s*:\s*(.+)/))) min[Number(m[1]) - 1] = m[2];
      else if ((m = l.match(/^(ODD|EVEN|IMPAR|PAR)\s*:\s*(.+)/))) oe[/ODD|IMPAR/.test(m[1]) ? 0 : 1] = m[1] + ': ' + m[2];
      else if (/ALTERNANDO/.test(l)) alt = true;
      else if (alt && (m = l.match(/^([A-F])\)\s*(.+)/))) abc.push(m[1] + ') ' + m[2]);
    }
    if (min.length && min.every(Boolean)) return min;
    if (oe[0] && oe[1]) return oe;
    if (abc.length > 1) return abc;
    return null;
  }

  function detectarTimer(texto, etiqueta) {
    var cab = String(etiqueta || '').toUpperCase().replace(/^[A-Z](\.\d)?\s*·\s*/, '').trim();
    cab = cab.replace(/[′’‘´`]/g, "'").replace(/[″“”]/g, '"');
    var tu = String(texto || '').toUpperCase().replace(/[′’‘´`]/g, "'").replace(/[″“”]/g, '"');
    // v0.36 · si la etiqueta ya viene escrita en el texto («METCON: TIME CAP/AMRAP 15'») no se antepone otra vez: salía el tiempo doble (30')
    var lineas = ((cab && /\d\s*('|")|SETS?|NO TIME/.test(cab) && tu.replace(/\s+/g, ' ').indexOf(cab.replace(/\s+/g, ' ')) < 0 ? cab + '\n' : '') + tu).split('\n').map(function (l) { return l.replace(/\s+/g, ' ').trim(); });
    var g = [], total = null, notas = [], hayCuenta = false, forTime = false, restNeeded = false, repetir = 1, saltar = false;
    var setsCtx = null; // { series, pasos:[], tap:[] } mientras se leen ejercicios bajo «N SETS»
    var capRonda = null, rondasDe = null;   // rondasDe: «6 ROUNDS OF: AMRAP 2'»
    lineas.forEach(function (l) { var m = l.match(/TIME ?CAP PER ROUND\s*(.+)/); if (m) capRonda = tmSeg(m[1]); });
    function cerrarTap() { if (setsCtx && setsCtx.tap.length) { setsCtx.pasos.push({ t: 'tap', txt: setsCtx.tap.join(' · ') }); setsCtx.tap = []; } }
    function cerrarSets(descanso) {
      if (!setsCtx) return;
      cerrarTap();
      if (descanso != null && !hayCuenta && setsCtx.pasos.length) g.push({ k: 'series', series: setsCtx.series, descanso: descanso, pasos: setsCtx.pasos });
      setsCtx = null;
    }
    for (var i = 0; i < lineas.length; i++) {
      var l = lineas[i], m;
      if (!l) { if (setsCtx && !setsCtx.pasos.length && !setsCtx.tap.length) setsCtx = null; if (saltar && !lineas[i + 1]) saltar = false; continue; }
      if (/^ADAPTACI/.test(l)) break;                                   // lo que sigue es otra versión
      if (/^ISOM[EÉ]TRIC/.test(l) || /^DIN[AÁ]MICA$/.test(l)) { setsCtx = null; saltar = true; continue; }
      if (saltar) { if (/^[A-Z](\.\d)?\)/.test(l)) saltar = false; else continue; }
      if (/^[*(]/.test(l) || /^RIR|^RPE|^\d+(?:[.,]\d+)?(?:\/\d+(?:[.,]\d+)?)*\s*%/.test(l)) continue;
      var tot = l.match(/\((\d+\s*'(?:\s*\d+\s*")?)\)/);
      if (tot && /METCON|VENTANA|TIME ?CAP\/AMRAP|AMRAP\/TIME/.test(l)) total = tmSeg(tot[1]);
      if (/FOR TIME|NO TIME ?CAP/.test(l)) forTime = true;
      var rp = l.match(/^(?:[A-Z ]*METCON\s*:?\s*)?(\d+)\s*SETS?\s*\((\d+\s*'(?:\s*\d+\s*")?)\)/);
      if (rp) { repetir = Number(rp[1]); total = tmSeg(rp[2]); continue; }
      if (/REST NEEDED/.test(l)) { restNeeded = true; setsCtx = null; continue; }
      // ON / OFF
      if ((m = l.match(/((?:\d+\s*(?:'|")\s*\+?\s*)+)\s*ON\s*[X/]?\s*(\d+\s*(?:'|")(?:\s*\d+\s*")?)\s*OFF(?:\s*X?\s*(\d+)\s*(?:SETS?|ROUNDS?))?/))) {
        var on = 0; m[1].replace(/(\d+)\s*('|")/g, function (_, n, u) { on += Number(n) * (u === "'" ? 60 : 1); return _; });
        var rondas = m[3] ? Number(m[3]) : (setsCtx ? setsCtx.series : tmNum((lineas[i + 1] || '').match(/^\d+\s*SETS?/) ? lineas[i + 1] : ''));
        if (!rondas) { var mins = 0; for (var q = i + 1; q < lineas.length && !/^ADAPTACI/.test(lineas[q]); q++) if (/^\d+\s*'\s*:/.test(lineas[q])) mins++; rondas = mins || null; }
        g.push({ k: 'onoff', on: on, off: tmSeg(m[2]), rondas: rondas || null, etiqueta: /AMRAP/.test(l) ? 'AMRAP' : 'ON/OFF' });
        hayCuenta = true; setsCtx = null; continue;
      }
      // EM2M / EM3N … = una ventana cada N minutos: «EM2M X 6», «EM2N X6 SETS» o «6 SETS» en la línea siguiente
      if ((m = l.match(/\bEM(\d+)\s*[MN]\b\s*(?:X\s*(\d+))?/))) {
        var cadaM = Number(m[1]) * 60, nM = m[2] ? Number(m[2]) : null, dpM = false;
        if (!nM) { var sM = (lineas[i + 1] || '').match(/^(\d+)\s*(?:SETS?|ROUNDS?|RONDAS?)\b\s*$/); if (sM) { nM = Number(sM[1]); dpM = true; } else nM = tmSeriesDebajo(lineas, i + 1); }
        var gm = { k: 'intervalo', cada: cadaM, rondas: nM, etiqueta: 'EM' + m[1] + 'M' };
        if (dpM) gm.dePie = true;
        if (capRonda) gm.cap = capRonda;
        var esM = tmEstaciones(lineas, i + 1); if (esM) gm.estaciones = esM;
        g.push(gm); hayCuenta = true; setsCtx = null; continue;
      }
      // EMOM / E2MOM
      if ((m = l.match(/\bE(\d*)MOM\s*(\d+\s*'(?:\s*\d+\s*")?)/))) {
        var cada = (Number(m[1]) || 1) * 60, dur = tmSeg(m[2]);
        var ge = { k: 'intervalo', cada: cada, rondas: Math.max(1, Math.round(dur / cada)), etiqueta: m[1] ? 'E' + m[1] + 'MOM' : 'EMOM' };
        var es = tmEstaciones(lineas, i + 1); if (es) ge.estaciones = es;
        g.push(ge);
        hayCuenta = true; setsCtx = null; continue;
      }
      // EVERY T (X N)
      if ((m = l.match(/\bEVERY\s+(.+)/)) && tmSeg(m[1]) != null) {
        var cadaE = tmSeg(m[1]), n = null, dePie = false;
        // v0.36 · «AMRAP 16'» + «EVERY 4' 18/15 CAL» (sin X N): no son más tramos, son paradas dentro del AMRAP → avisos cada 4'
        var uc = g[g.length - 1];
        if (uc && uc.k === 'cuenta' && cadaE < uc.dur && !/X\s*\d/.test(m[1]) && !(lineas[i + 1] || '').match(/^\d+\s*(?:SETS?|ROUNDS?)\b\s*$/) && tmSeriesDebajo(lineas, i + 1) == null) { uc.cada = cadaE; continue; }
        var x = m[1].match(/X\s*(\d+)(?:\s*\/\s*\d+)?\s*(?:SETS?|ROUNDS?|RONDAS?)?/);
        if (x) n = Number(x[1]);
        else {
          var sig = (lineas[i + 1] || '').match(/^(\d+)\s*(?:SETS?|ROUNDS?)\b\s*$/);
          if (sig) { n = Number(sig[1]); dePie = true; }
          else n = tmSeriesDebajo(lineas, i + 1);
        }
        var gr = { k: 'intervalo', cada: cadaE, rondas: n, etiqueta: 'EVERY ' + tmFmt(cadaE) };
        if (dePie) gr.dePie = true;
        if (capRonda) gr.cap = capRonda;
        var esE = tmEstaciones(lineas, i + 1); if (esE) gr.estaciones = esE;
        g.push(gr); hayCuenta = true; setsCtx = null; continue;
      }
      // AMRAP T / TIME CAP T (sin «PER ROUND»)
      var mrd = l.match(/\b(\d+)\s*ROUNDS?\s+OF\b/); if (mrd) rondasDe = Number(mrd[1]);
      if ((m = l.match(/\b(AMRAP|TIME ?CAP)\s*:?\s*(\d+\s*(?:'|")(?:\s*\d+\s*")?)/)) && !/PER ROUND/.test(l)) {
        if (rondasDe > 1 && m[1] === 'AMRAP') {   // v0.36 · «6 ROUNDS OF: AMRAP 2' … REST 20" PER AMRAP»: 6 ventanas de 2' con 20" entre ellas
          var offAm = 0; for (var qa = i + 1; qa < lineas.length; qa++) { var ra = lineas[qa].match(/^REST\s+(.+?)\s+PER\s+AMRAP/); if (ra) { offAm = tmSeg(ra[1]) || 0; break; } }
          g.push({ k: 'onoff', on: tmSeg(m[2]), off: offAm, rondas: rondasDe, etiqueta: 'AMRAP' });
          rondasDe = null; hayCuenta = true; setsCtx = null; continue;
        }
        g.push({ k: 'cuenta', dur: tmSeg(m[2]), etiqueta: m[1] === 'AMRAP' ? 'AMRAP' : 'TIME CAP' });
        hayCuenta = true; setsCtx = null; continue;
      }
      // N SETS (abre contexto de series; «4X5 …» también)
      if ((m = l.match(/^(\d+)(?:\/\d+)?\s*(?:SETS?|ROUNDS?)\b/)) || (m = l.match(/^(\d+)\s*X\s*\d+(?:\+\d+)?\s+[A-Z]/))) {
        if (setsCtx && !hayCuenta) { cerrarTap(); cerrarSets(setsCtx.pasos.some(function (x) { return x.t === 'pausa'; }) ? 0 : null); }
        if (!hayCuenta) { setsCtx = { series: Number(m[1]), pasos: [], tap: [] }; if (!/SETS?|ROUNDS?/.test(l.slice(0, 12))) setsCtx.tap.push(l); }
        continue;
      }
      // REST
      if ((m = l.match(/^REST\s+(.+)/))) {
        var t = tmSeg(m[1]);
        if (t == null) continue;
        if (/PER (SET|ROUND|SERIE|RONDA)/.test(l)) { cerrarSets(t); continue; }
        if (setsCtx) {
          // descanso dentro de la serie; si es el último REST del bloque de series, es el descanso entre series
          var masAbajo = false;
          for (var j = i + 1; j < lineas.length && lineas[j]; j++) if (/^REST\b/.test(lineas[j])) masAbajo = true;
          var hayEjDespues = !!(lineas[i + 1] && !/^(REST|THEN|INTO)/.test(lineas[i + 1]));
          if (!masAbajo && !hayEjDespues) {
            if (setsCtx.series === 1) { cerrarSets(0); if (!hayCuenta) g.push({ k: 'descanso', dur: t }); }
            else cerrarSets(t);
            continue;
          }
          cerrarTap(); setsCtx.pasos.push({ t: 'pausa', s: t }); continue;
        }
        if (g.length) g.push({ k: 'descanso', dur: t });
        continue;
      }
      if (/^(THEN|INTO)\b/.test(l)) continue;
      // línea de ejercicio dentro de series
      if (setsCtx) {
        var est = l.match(/^((?:\d+\s*(?:'|")\s*\+?\s*)+)\s*(?!ON\b)([A-Z].*)/);
        var ult = setsCtx.pasos[setsCtx.pasos.length - 1];
        if (est) {
          var sEst = 0; est[1].replace(/(\d+)\s*('|")/g, function (_, n, u) { sEst += Number(n) * (u === "'" ? 60 : 1); return _; });
          cerrarTap(); setsCtx.pasos.push({ t: 'tiempo', s: sEst, txt: est[2] });
        } else if (!/^\d/.test(l) && !setsCtx.tap.length && ult && ult.t === 'tiempo') ult.txt += ' ' + l;
        else setsCtx.tap.push(l);
      }
    }
    if (setsCtx && !hayCuenta) { cerrarTap(); cerrarSets(setsCtx.pasos.some(function (x) { return x.t === 'pausa'; }) ? 0 : null); }
    // «METCON: AMRAP 14'» que contiene «TIME CAP 2' → AMRAP 10' → TIME CAP 2'»: el primero es el total
    if (g.length > 2 && g[0].k === 'cuenta' && tmTotal(g.slice(1)) === g[0].dur) { total = g[0].dur; g = g.slice(1); }
    if (repetir > 1 && g.length) notas.push('Se repite ' + repetir + ' veces');
    // descansos sueltos al final no sirven
    while (g.length && g[g.length - 1].k === 'descanso') g.pop();
    while (g.length && g[0].k === 'descanso') g.shift();
    if (!g.length && forTime && !restNeeded) g.push({ k: 'crono', etiqueta: 'FOR TIME' });
    // comprobación con el total que escribe Gabi, p. ej. «VENTANAS (14')» o «(16'30")»
    var conf = 'alta';
    if (g.some(function (x) { return (x.k === 'intervalo' || x.k === 'onoff') && !x.rondas; })) conf = 'revisar';
    if (total) {
      var s = tmTotal(g) * repetir;
      if (s !== total) {
        var alt = g.map(function (x) { return x.dePie ? Object.assign({}, x, { rondas: 1 }) : x; });
        if (tmTotal(alt) * repetir === total) { g = alt; notas.push('Ajustado al total ' + tmFmt(total)); }
        else { conf = 'revisar'; notas.push('No cuadra con el total ' + tmFmt(total) + ' (sale ' + tmFmt(s) + ')'); }
      } else notas.push('Cuadra con el total ' + tmFmt(total));
    }
    g.forEach(function (x) { delete x.dePie; });
    return g.length ? { grupos: g, repetir: repetir, total: tmTotal(g) * repetir, confianza: conf, notas: notas } : null;
  }

  /** Duración fija en segundos (los pasos «hecho» de las series no cuentan). */
  function tmTotal(g) {
    return g.reduce(function (a, x) {
      if (x.k === 'intervalo') return a + (x.cada || 0) * (x.rondas || 0);
      if (x.k === 'cuenta' || x.k === 'descanso') return a + (x.dur || 0);
      if (x.k === 'onoff') return a + ((x.on || 0) + (x.off || 0)) * (x.rondas || 0);
      if (x.k === 'series') return a + (x.series || 0) * x.pasos.reduce(function (b, p) { return b + (p.s || 0); }, 0) + Math.max(0, (x.series || 0) - 1) * (x.descanso || 0);
      return a;
    }, 0);
  }

  function tmResumen(x) {
    if (x.k === 'intervalo') return (x.etiqueta || 'EVERY') + ' · ' + (x.rondas || '?') + ' × ' + tmFmt(x.cada) + (x.cap ? ' (cap ' + tmFmt(x.cap) + ')' : '');
    if (x.k === 'cuenta') return x.etiqueta + ' ' + tmFmt(x.dur);
    if (x.k === 'onoff') return (x.rondas || '?') + ' × (' + tmFmt(x.on) + ' on + ' + tmFmt(x.off) + ' off)';
    if (x.k === 'descanso') return 'Descanso ' + tmFmt(x.dur);
    if (x.k === 'series') return x.series + ' series · descanso ' + tmFmt(x.descanso) + (x.pasos.some(function (p) { return p.t !== 'tap'; }) ? ' · ' + x.pasos.filter(function (p) { return p.t !== 'tap'; }).map(function (p) { return (p.t === 'pausa' ? 'pausa ' : '') + tmFmt(p.s); }).join(' + ') : '');
    if (x.k === 'crono') return 'Cronómetro (' + (x.etiqueta || 'FOR TIME') + ')';
    return '';
  }

  // =====================================================================
  //  TIMER · botón por parte → «Tu timer» (editar y confirmar) → reloj a pantalla completa
  // =====================================================================
  var TM = { reg: [], run: null };
  var PIP = {};   // burbuja flotante (imagen en imagen)
  function tmHash(s) { var h = 0; s = String(s); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  function tmClave(r) { return r.libre ? 'rte-tm-libre-' + r.tipo : 'rte-tm-' + r.iso + '|' + r.n + '|' + tmHash(r.texto); }
  function tmCorto(det) {
    var g = det.grupos, s = g.length === 1 ? tmResumen(g[0]) : g.length + ' tramos · ' + tmFmt(det.total);
    return (det.repetir > 1 ? det.repetir + '× ' : '') + s;
  }
  /** Botón ▶ Timer para una parte (o '' si Gabi no indicó tiempo). */
  function tmBoton(p, b, x) {
    var det = detectarTimer(p.texto, p.etiqueta);
    if (!det || !x) return '';
    var ver = ''; (b.variantes || []).forEach(function (v) { if ((v.partes || []).indexOf(p) >= 0) ver = v.nombre; });
    var r = { det: det, texto: p.texto, etq: p.etiqueta, iso: x.iso, n: b.n, titulo: b.titulo, version: ver, metcon: esMetcon(b) };
    var guardado = leer(tmClave(r)); if (guardado && guardado.grupos) r.propio = guardado;
    var i = TM.reg.push(r) - 1;
    var sum = tmCorto(r.propio || det);
    return '<button class="tm-btn' + (r.propio ? ' propio' : '') + '" type="button" data-tm="' + i + '" aria-label="Timer · ' + esc(sum) + '" title="Timer · ' + esc(sum) + '">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6.5v11l9-5.5z" fill="currentColor"/></svg></button>';
  }

  // ---------- hojas ----------
  function abrirHoja(html) {
    $scrim.innerHTML = '<div class="sheet" role="dialog" aria-modal="true">' + html + '</div>';
    $scrim.hidden = false;
    var f = $scrim.querySelector('input,button,select'); if (f) f.focus();
  }
  function cerrarHoja() { $scrim.hidden = true; $scrim.innerHTML = ''; if (S.recargarAlCerrar) { S.recargarAlCerrar = false; setTimeout(recargarApp, 50); } }
  $scrim.addEventListener('click', function (e) { if (e.target === $scrim || e.target.closest('[data-close]')) cerrarHoja(); });
  // ---------- v0.16.2 · mantener pulsado un título [data-ver-blq] → ventana con todo el bloque (sin salir de donde estás) ----------
  function bloqueParaVer(id) {
    var r = (S.data && S.data.plan || []).filter(function (x) { return x.ID === id; })[0] || null, b = null, iso = '';
    ((S.data && S.data.dias) || []).forEach(function (x) { (x.bloques || []).forEach(function (bb) { if ((bb.idPlan || bb.id) === id) { b = bb; iso = x.iso; } }); });
    if (!r && !b) return null;
    var cont = (r && r.CONTENIDO) || (b && (b.partes || []).map(function (p) { return (p.etiqueta ? p.etiqueta + '\n' : '') + (p.texto || (p.lineas || []).join('\n')); }).join('\n\n')) || '';
    return { titulo: (r && (r['TÍTULO'] || r.BLOQUE)) || (b && b.titulo) || '', cuando: [iso ? fechaCorta(iso) : ((r && r.FECHA) || ''), (r && r.TURNO) || (b && b.turno) || ''].filter(Boolean).join(' · '),
      meta: [(r && r.ORIGEN) || '', (r && r.INTENSIDAD) || '', (r && r.MIN) ? r.MIN + '′' : ''].filter(Boolean).join(' · '), cont: cont, porque: (r && r['POR QUÉ (cursiva)']) || '' };
  }
  function verBloque(id) {
    var x = bloqueParaVer(id), pop = document.getElementById('blq-pop');
    if (!pop) { pop = document.createElement('div'); pop.id = 'blq-pop'; pop.className = 'blq-pop'; document.body.appendChild(pop);
      pop.addEventListener('click', function (e) { if (e.target === pop || e.target.closest('[data-blq-cerrar]')) pop.hidden = true; });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') pop.hidden = true; }); }
    pop.innerHTML = '<div class="blq-card" role="dialog" aria-modal="true"><div class="row"><h3>' + esc(x ? x.titulo : 'Bloque') + '</h3><button class="btn-ghost" type="button" data-blq-cerrar>Cerrar</button></div>' +
      (x ? (x.cuando || x.meta ? '<div class="hint">' + esc([x.cuando, x.meta].filter(Boolean).join(' · ')) + '</div>' : '') + '<div class="prose-n pre">' + esc(x.cont || '(sin contenido)') + '</div>' + (x.porque ? '<div class="hint"><i>' + esc(x.porque) + '</i></div>' : '')
        : '<div class="hint">No encuentro el contenido de este bloque.</div>') + '</div>';
    pop.hidden = false;
  }
  var lp = null, lpHecho = false;
  document.addEventListener('pointerdown', function (e) {
    lpHecho = false; var el = e.target.closest && e.target.closest('[data-ver-blq]'); if (!el) return;
    lp = { x: e.clientX, y: e.clientY, t: setTimeout(function () { lp = null; lpHecho = true; if (navigator.vibrate) navigator.vibrate(15); verBloque(el.getAttribute('data-ver-blq')); }, 450) };
  }, true);
  ['pointerup', 'pointercancel'].forEach(function (ev) { document.addEventListener(ev, function () { if (lp) { clearTimeout(lp.t); lp = null; } }, true); });
  document.addEventListener('pointermove', function (e) { if (lp && (Math.abs(e.clientX - lp.x) > 10 || Math.abs(e.clientY - lp.y) > 10)) { clearTimeout(lp.t); lp = null; } }, true);
  document.addEventListener('click', function (e) {
    var io = e.target.closest && e.target.closest('[data-irop]'); if (io) { S.vista = 'operacion'; S.opv = null; render(); window.scrollTo({ top: 0 }); return; } if (lpHecho) { lpHecho = false; e.preventDefault(); e.stopPropagation(); } }, true);
  document.addEventListener('contextmenu', function (e) { if (e.target.closest && e.target.closest('[data-ver-blq]')) e.preventDefault(); }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$scrim.hidden) cerrarHoja(); });

  function abrirVideo(i) {
    var v = listaVideos[i]; if (!v) return;
    var id = idVideo(v.url);
    abrirHoja('<div class="row"><h2>' + esc(v.nombre) + '</h2><button class="btn-ghost" data-close type="button">Cerrar</button></div>' +
      (id ? '<div class="player"><iframe src="https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&playsinline=1&rel=0&modestbranding=1" title="' + esc(v.nombre) + '" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>' : '') +
      '<a class="btn" href="' + esc(v.url) + '" target="_blank" rel="noopener">Abrir en YouTube</a>');
  }

  /** Pide confirmación con un segundo toque (cambia el texto del botón). */
  function confirmar(b, texto) {
    // (marca propia «data-seguro»: «data-confirmar» es el botón de confirmar la semana y lo captura el manejador global)
    if (b.dataset.seguro === '1') return true;
    b.dataset.seguro = '1'; b.dataset.txt = b.textContent; b.textContent = texto || '¿Seguro?';
    setTimeout(function () { if (b.isConnected && b.dataset.seguro === '1') { b.dataset.seguro = ''; b.textContent = b.dataset.txt; } }, 4000);
    return false;
  }
  function falloApi(b) { return function (er) { if (b) b.disabled = false; toast(mensajeError(er.message)); }; }
  function ok(r) { if (!r.ok) throw new Error(r.detalle || r.error); return r; }

  // ---------- módulos con carga diferida: el menú y el timer se descargan después de pintar la semana ----------
  // v0.35 · competis (comp), aprendizaje (apr) y rendimiento/sesión/resumen/salud (rend) salen del menú; nutri = vista Alimentación (la construye otro módulo).
  //   comp, apr y rend usan funciones auxiliares del menú (segHtml, etqDia, bloquesCompartibles…): cargan «menu» antes.
  var MODS = { menu: 'm-menu.js', timer: 'm-timer.js', comp: 'm-comp.js', apr: 'm-apr.js', rend: 'm-rend.js', nutri: 'm-nutri.js', pend: 'm-pend.js' }, MOD_P = {},
    MOD_DEPS = { comp: ['menu'], apr: ['menu'], rend: ['menu'], pend: ['menu'] };
  function cargarMod(m) {
    if (!MOD_P[m]) MOD_P[m] = Promise.all((MOD_DEPS[m] || []).map(cargarMod)).then(function () {
      return new Promise(function (bien, mal) {
        var s = document.createElement('script');
        s.src = MODS[m] + '?v=' + encodeURIComponent(WEB_VERSION);
        s.onload = function () { bien(); };
        s.onerror = function () { delete MOD_P[m]; mal(new Error('modulo_no_disponible')); };
        document.head.appendChild(s);
      });
    }).catch(function (e) { delete MOD_P[m]; throw e; });
    return MOD_P[m];
  }
  /** Devuelve una función que carga el módulo la primera vez y luego llama a la de verdad (que sustituye a esta). */
  function perezoso(m, nombre) {
    return function () {
      var a = arguments;
      return cargarMod(m).then(function () { return window[nombre].apply(null, a); })
        .catch(function (e) { toast(mensajeError(e && e.message)); });
    };
  }
  var abrirAjustes = perezoso('menu', 'abrirAjustes'), renderAjustes = perezoso('menu', 'renderAjustes'), renderCiclo = perezoso('menu', 'renderCiclo'),
    renderCalendario = perezoso('menu', 'renderCalendario'), abrirFormEvento = perezoso('menu', 'abrirFormEvento'), pintarDescuentos = perezoso('menu', 'pintarDescuentos'),
    pintarWebs = perezoso('menu', 'pintarWebs'), abrirFase = perezoso('menu', 'abrirFase'), abrirTimerLibre = perezoso('timer', 'abrirTimerLibre'),
    abrirChequeo = perezoso('menu', 'abrirChequeo'), abrirEditarBloque = perezoso('menu', 'abrirEditarBloque'), abrirNuevoBloque = perezoso('menu', 'abrirNuevoBloque'), abrirEditarPendiente = perezoso('menu', 'abrirEditarPendiente'), guardarComoPlantilla = perezoso('menu', 'guardarComoPlantilla'),
    renderHoja = perezoso('menu', 'renderHoja'), renderExtras = perezoso('menu', 'renderExtras'), renderReest = perezoso('menu', 'renderReest'), renderCompetis = perezoso('comp', 'renderCompetis'), abrirFichaCompeti = perezoso('comp', 'abrirFichaCompeti'), abrirPlanCompeti = perezoso('comp', 'abrirPlanCompeti'), renderAprendizaje = perezoso('apr', 'renderAprendizaje'), renderOperacion = perezoso('menu', 'renderOperacion'), abrirMaterialNuevo = perezoso('menu', 'abrirMaterialNuevo'), abrirCompartir = perezoso('menu', 'abrirCompartir'), abrirPreviaExtras = perezoso('menu', 'abrirPreviaExtras'), abrirEditarBloque = perezoso('menu', 'abrirEditarBloque'), abrirGuardarWod = perezoso('menu', 'abrirGuardarWod'), guardarRendimiento = perezoso('menu', 'guardarRendimiento'),
    renderReorg = perezoso('menu', 'renderReorg'), abrirReorg = perezoso('menu', 'abrirReorg'),   // v0.49 · menú único «Reorganizar semana»
    abrirRendSesion = perezoso('pend', 'abrirRendSesion'), abrirNota = perezoso('pend', 'abrirNota'), abrirNotaValor = perezoso('pend', 'abrirNotaValor'),   // v0.49 · notas por bloque
    renderPendientes = perezoso('pend', 'renderPendientes'), abrirBanco = perezoso('pend', 'abrirBanco'), abrirCambioEstimulo = perezoso('pend', 'abrirCambioEstimulo'),   // v0.44 · banco de pendientes y cambio de estímulo
    renderRendimiento = perezoso('rend', 'renderRendimiento'), renderEvolucion = perezoso('rend', 'renderEvolucion'), cargarSalud = perezoso('rend', 'cargarSalud'), renderResumenLunes = perezoso('rend', 'renderResumenLunes'), abrirSesion = perezoso('rend', 'abrirSesion'), abrirCalendario = perezoso('menu', 'abrirCalendario'), guardarFeedbackAyer = perezoso('rend', 'guardarFeedbackAyer'), infCargar = perezoso('rend', 'infCargar');
  // El botón ▶ de cada parte: si el timer aún no se ha descargado, se descarga y se abre su editor.
  document.addEventListener('click', function (e) {
    if (window.tmAbrirEditor) return;
    var b = e.target.closest && e.target.closest('[data-tm]');
    if (!b) return;
    e.stopPropagation(); e.preventDefault();
    var i = +b.dataset.tm;
    cargarMod('timer').then(function () { tmAbrirEditor(i); }).catch(function (er) { toast(mensajeError(er.message)); });
  }, true);
  function precargarModulos() {
    // v0.46 · menú y timer se cargan; el resto de módulos solo se «tocan» para que el service worker los tenga guardados (se abren sin esperar a la red)
    var ir = function () {
      cargarMod('menu').catch(function () {}); cargarMod('timer').catch(function () {});
      setTimeout(function () { ['comp', 'apr', 'rend', 'nutri', 'pend'].forEach(function (m) { if (MODS[m]) try { fetch(MODS[m] + '?v=' + encodeURIComponent(WEB_VERSION)).catch(function () {}); } catch (e) {} }); }, 4000);
    };
    if (window.requestIdleCallback) requestIdleCallback(ir, { timeout: 3000 }); else setTimeout(ir, 1500);
  }
  if (leer('rte-tm-run')) cargarMod('timer').catch(function () {});   // había un timer en marcha: se recupera

  // ---------- eventos de la interfaz ----------
  document.addEventListener('click', function (e) {
    var t = e.target, b;
    if ((b = t.closest('.day-btn'))) { S.dia = +b.dataset.dia; repintarDia(); window.scrollTo({ top: 0 }); return; }   // v0.46 · cambio de día 100 % local
    if ((b = t.closest('.vid'))) { e.preventDefault(); abrirVideo(+b.dataset.v); return; }
    if ((b = t.closest('[data-v]')) && b.classList.contains('vid-row')) { abrirVideo(+b.dataset.v); return; }
    if ((b = t.closest('[data-reg]'))) { abrirRegistro(JSON.parse(b.dataset.reg)); return; }
    if ((b = t.closest('[data-nota]'))) { abrirNota(JSON.parse(b.dataset.nota)); return; }   // v0.49 · nota del bloque
    if ((b = t.closest('[data-nota-val]'))) { abrirNotaValor(JSON.parse(b.dataset.notaVal)); return; }   // v0.49 · intención vs real
    if ((b = t.closest('[data-hecho]'))) {
      var rf = JSON.parse(b.dataset.hecho); b.disabled = true;
      var rg = { FECHA: aTxt(rf.iso), ID_PLAN: rf.id, BLOQUE: rf.bloque, HECHO: 'Sí' }, antesH = S.data.registro.slice();
      S.data.registro = S.data.registro.filter(function (y) { return !(y.FECHA === rg.FECHA && y.ID_PLAN === rg.ID_PLAN); }).concat([rg]);   // v0.40 · optimista
      render(); toast(navigator.onLine ? 'Hecho ✔ · «Editar» para añadir RPE o datos' : 'Hecho ✔ · se enviará al volver la conexión');
      guardarFondo({ action: 'registrar', registro: rg }, function (rs) {
        var res = rs[0] || {};
        if (res.registro) S.data.registro = S.data.registro.filter(function (y) { return !(y.FECHA === rg.FECHA && y.ID_PLAN === rg.ID_PLAN); }).concat([res.registro]);
      }, function () { S.data.registro = antesH; render(); });
      return;
    }
    if ((b = t.closest('[data-rpe-rap]'))) {   // v0.34 · RPE del bloque: un toque y se guarda (como en la app de Gabi)
      guardarRpeBloque(JSON.parse(b.closest('[data-rpe-blq]').dataset.rpeBlq), +b.dataset.rpeRap);
      return;
    }
    if ((b = t.closest('[data-resultado]'))) { abrirResultado(JSON.parse(b.dataset.resultado)); return; }
    if ((b = t.closest('[data-mover]'))) {
      var mv = b.dataset.mover.split('|'), xd = S.data.dias[+mv[0]], bq = xd && xd.bloques.filter(function (y) { return (y.extra ? y.id : y.idPlan) === mv[1]; })[0];
      if (bq) abrirEditarBloque(bq, xd); return;
    }
    if ((b = t.closest('[data-chequeo]'))) { abrirChequeo(b.dataset.chequeo); return; }
    if ((b = t.closest('[data-compartir]'))) { abrirCompartir(+b.dataset.compartir); return; }
    if ((b = t.closest('[data-reanudar]'))) { b.disabled = true; api({ action: 'pausa_quitar', codigo: b.dataset.reanudar, semana: S.data.semana }).then(ok).then(function (r) { aplicarSemana(r.semana); toast('Reanudado: vuelve a programarse'); }).catch(falloApi(b)); return; }
    if ((b = t.closest('[data-ir-cal]'))) { S._evObj = null; abrirCalendario(); return; }
    if ((b = t.closest('[data-gabi-leido]'))) { b.disabled = true; var gid = b.dataset.gabiLeido; api({ action: 'aviso_gabi_leido', id: gid === '*' ? '' : gid, todos: gid === '*' }).then(ok).then(function (r) { S._gabi = r.avisos || []; if (S.vista === 'ajustes') S._abrir = 's-gabi'; render(); toast('Leído · queda en Menú › Avisos de Gabi'); }).catch(falloApi(b)); return; }
    if ((b = t.closest('[data-sesion]'))) { abrirSesion(+b.dataset.sesion); return; }
    if ((b = t.closest('[data-dia-aprobar]'))) {   // v0.35 · recalcula solo la fila de INICIO de ese día (y su nutrición)
      b.disabled = true;
      api({ action: 'dia_aprobar', iso: b.dataset.diaAprobar, ver: S.data.semana }).then(ok).then(function (r) { aplicarSemana(r.semana); render(); toast('Día aprobado: INICIO y nutrición de ese día actualizados'); }).catch(falloApi(b));
      return;
    }
    if ((b = t.closest('[data-cerrar-dia]'))) { abrirCerrarDia(b.dataset.cerrarDia); return; }
    if ((b = t.closest('[data-cerrar-luego]'))) { var ln = leer('rte-cerrar-no') || []; ln.push(b.dataset.cerrarLuego); guardar('rte-cerrar-no', ln.slice(-14)); render(); return; }
    if ((b = t.closest('[data-todo-hecho]'))) {
      if (!confirmar(b, '¿Todo hecho? Toca otra vez')) return;
      b.disabled = true;
      api({ action: 'registrar_dia', iso: b.dataset.todoHecho }).then(ok).then(function (r) { aplicarSemana(r.semana); render(); toast((r.n || 0) + (r.n === 1 ? ' bloque marcado como hecho' : ' bloques marcados como hechos')); }).catch(falloApi(b));
      return;
    }
    if ((b = t.closest('[data-fbr]'))) {
      var fr = b.dataset.fbr.split('|'), F1 = S.fbAy = S.fbAy || {}; F1[fr[0]] = F1[fr[0]] || {}; F1[fr[0]].res = fr[1];
      [].forEach.call(b.parentNode.querySelectorAll('[data-fbr]'), function (y) { y.setAttribute('aria-pressed', String(y === b)); }); return;
    }
    if ((b = t.closest('[data-fbrpe]'))) {
      var fp = b.dataset.fbrpe.split('|'), F2 = S.fbAy = S.fbAy || {}; F2[fp[0]] = F2[fp[0]] || {}; var ya2 = b.classList.contains('on');
      [].forEach.call(b.parentNode.querySelectorAll('[data-fbrpe]'), function (y) { y.classList.remove('on'); }); if (!ya2) b.classList.add('on'); F2[fp[0]].rpe = ya2 ? '' : fp[1]; return;
    }
    if ((b = t.closest('[data-fb-guardar]'))) { guardarFeedbackAyer(b); return; }
    if ((b = t.closest('[data-verorig]'))) { var vo = b.dataset.verorig.split('|'); S.verOrig = S.verOrig || {}; S.verOrig[vo[0]] = vo[1] === '1'; render(); return; }
    if ((b = t.closest('[data-matnuevo]'))) { abrirMaterialNuevo(b.dataset.matnuevo); return; }
    if ((b = t.closest('[data-visto]'))) {
      b.disabled = true;
      api({ action: 'aviso_visto', id: b.dataset.visto }).then(ok).then(function () { S.data.avisosVistos = (S.data.avisosVistos || []).concat([b.dataset.visto]); render(); toast('Visto · queda en el calendario y en Menú › Avisos'); }).catch(falloApi(b));
      return;
    }
    if ((b = t.closest('[data-ev-apr]'))) {
      b.disabled = true; var si = b.dataset.evApr === '1';
      api({ action: 'evento_aprobar', id: b.dataset.id, aprobar: si, ver: S.data.semana }).then(ok).then(function (r) { aplicarSemana(r.semana); render(); toast(si ? 'Añadido · decide en el calendario si bloquea algo' : 'Ignorado: no volverá a proponerse'); }).catch(falloApi(b));
      return;
    }
    if (t.closest('[data-ir-hoja]')) { S.vista = 'hoja'; render(); window.scrollTo({ top: 0 }); return; }
    if ((b = t.closest('[data-cq]'))) {
      var cq = b.dataset.cq.split('|'); b.disabled = true;
      api({ action: 'competi_responder', id: cq[0], que: cq[1], hecho: cq[2] === '1' }).then(ok).then(function (r) {
        S.data.competisPreguntas = r.preguntas; S.competis = r.competis; render(); toast(r.quitada ? 'Quitada del calendario y del seguimiento' : '¡Apuntado!'); }).catch(falloApi(b));
      return;
    }
    if ((b = t.closest('[data-resto-semana]'))) { abrirPreviaExtras(S.data.semana, null, { modo: 'resto' }); return; }
    if ((b = t.closest('[data-cargar-fabrik]'))) {
      b.disabled = true; b.textContent = 'Cargando…';
      api({ action: 'cargar_fabrik', lunes: b.dataset.cargarFabrik || S.data.semana, ver: S.data.semana }).then(ok).then(function (r) { aplicarSemana(r.semana); render(); toast(r.carga.ok ? r.carga.cargados + ' bloques de Fabrik en tu plan' : r.carga.motivo); }).catch(falloApi(b));
      return;
    }
    if ((b = t.closest('[data-backup-ahora]'))) {
      b.disabled = true; b.textContent = 'Haciendo backup…';
      api({ action: 'backup_ahora' }).then(ok).then(function (r) { S.config = r.config; render(); toast('Backup en Drive hecho (' + r.backup.kb + ' KB). El PC lo copiará a E: en la hora siguiente.'); }).catch(falloApi(b));
      return;
    }
    // v0.31.2 · semana ya Programada = siempre Reprogramar (reabrir), haya o no borradores: sin reabrir el servidor responde «semana_programada»
    if ((b = t.closest('[data-mananas]'))) { abrirPreviaExtras(S.data.semana, null, { reabrir: !S.data.borrador || /Programada/.test((S.data.conf || {}).ESTADO || ''), modo: 'semana' }); return; }
    if ((b = t.closest('[data-reprogramar]'))) { abrirPreviaExtras(b.dataset.reprogramar || S.data.semana, null, { reabrir: true, modo: 'semana' }); return; }
    if ((b = t.closest('[data-cargar-extras]'))) { abrirPreviaExtras(b.dataset.cargarExtras || S.data.semana, b); return; }
    if ((b = t.closest('[data-sin-hueco]'))) {
      var rsh = (S.data.sinHueco || []).filter(function (r) { return r.ID === b.dataset.sinHueco; })[0];
      if (rsh) abrirEditarBloque({ extra: true, id: rsh.ID, titulo: rsh['TÍTULO'], estado: 'SIN HUECO', origen: rsh.ORIGEN, turno: 'AM', orden: 10 }, { iso: S.data.hoy > S.data.semana ? S.data.hoy : S.data.semana, nombre: '' });
      return;
    }
    if ((b = t.closest('[data-guardar-wod]'))) { abrirGuardarWod(JSON.parse(b.dataset.guardarWod)); return; }
    if ((b = t.closest('[data-rend-ses]'))) { abrirRendSesion(b.dataset.rendSes); return; }   // v0.50 · ventana única de la sesión
    if ((b = t.closest('[data-ses-guardar]'))) { guardarNotaSesion(b); return; }
    if ((b = t.closest('[data-rend-guardar]'))) { guardarRendimiento(b, false); return; }
    if ((b = t.closest('[data-rend-restaurar]'))) { guardarRendimiento(b, true); return; }
    if ((b = t.closest('[data-sueno]'))) { var ps = b.dataset.sueno.split('|'); guardarSueno(ps[0], ps[1]); return; }
    if ((b = t.closest('[data-nuevo-bloque]'))) { abrirNuevoBloque(b.dataset.nuevoBloque); return; }
    if ((b = t.closest('[data-plantilla]'))) { guardarComoPlantilla(b.dataset.plantilla); return; }
    if ((b = t.closest('[data-borrar-bloque]'))) {
      if (!confirmar(b, '¿Quitar? Toca otra vez')) return;
      b.disabled = true;
      api({ action: 'bloque_borrar', id: b.dataset.borrarBloque, ver: S.data.semana }).then(ok).then(function (r) { aplicarSemana(r.semana); render(); toast('Bloque quitado'); }).catch(falloApi(b));
      return;
    }
    if ((b = t.closest('[data-nohacer]'))) { abrirNoHacer(JSON.parse(b.dataset.nohacer)); return; }
    if ((b = t.closest('[data-nohecho]')) || (b = t.closest('[data-apend]'))) { marcarNoHecho(JSON.parse(b.dataset.nohecho || b.dataset.apend), !!b.dataset.apend, b); return; }
    if ((b = t.closest('[data-reactivar]'))) { b.disabled = true; api({ action: 'reactivar', id: b.dataset.reactivar, ver: S.data.semana }).then(ok).then(function (r) { aplicarSemana(r.semana); render(); toast('Vuelve a estar programado (y sale de pendientes)'); }).catch(falloApi(b)); return; }
    if ((b = t.closest('[data-intercambio]'))) { abrirIntercambio(b.dataset.intercambio); return; }
    if ((b = t.closest('[data-cambiar-est]'))) { abrirCambioEstimulo(b.dataset.cambiarEst); return; }   // v0.44 · m-pend.js
    if ((b = t.closest('[data-desfusionar]'))) { if (!confirmar(b, '¿Deshacer?')) return; b.disabled = true; api({ action: 'desfusionar', id: b.dataset.desfusionar, ver: S.data.semana }).then(ok).then(function (r) { aplicarSemana(r.semana); render(); toast('Fusión deshecha: vuelven los bloques originales'); }).catch(falloApi(b)); return; }
    if ((b = t.closest('[data-dch]'))) { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); return; }
    if ((b = t.closest('[data-surge]'))) { abrirSurge(b.dataset.surge); return; }
    if ((b = t.closest('[data-confirmar]'))) { abrirConfirmar(b.dataset.confirmar); return; }
    if ((b = t.closest('[data-nuevo-evento]'))) { abrirFormEvento(null, b.dataset.nuevoEvento); return; }
    if ((b = t.closest('[data-evento]'))) {
      var evx = (S.eventos || []).concat(S.data.eventos || []).filter(function (z) { return z.ID === b.dataset.evento; })[0];
      if (evx) abrirFormEvento(evx); return;
    }
    if ((b = t.closest('[data-cal-mes]'))) {
      var base = S.calMes || S.data.hoy.slice(0, 7), yy = +base.slice(0, 4), mm = +base.slice(5, 7) + Number(b.dataset.calMes);
      if (mm < 1) { mm = 12; yy--; } if (mm > 12) { mm = 1; yy++; }
      S.calMes = yy + '-' + (mm < 10 ? '0' : '') + mm; S.calDia = null; render(); return;
    }
    if ((b = t.closest('[data-cal-dia]'))) { S.calDia = b.dataset.calDia || null; render(); return; }
    if ((b = t.closest('[data-ver-prop]'))) { S.propuesta = b.dataset.verProp; S.vista = 'propuesta'; render(); window.scrollTo({ top: 0 }); return; }
    if ((b = t.closest('[data-prop-res]'))) {
      var apr = b.dataset.propRes === '1';
      if (!confirmar(b, apr ? '¿Aprobar? Toca otra vez' : '¿Rechazar? Toca otra vez')) return;
      b.disabled = true;
      api({ action: 'cambio_resolver', cambio: S.propuesta, aprobar: apr, ver: S.data.semana }).then(ok).then(function (r) {
        aplicarSemana(r.semana); S.vista = null; render(); toast(apr ? 'Cambios aprobados' : 'Propuesta rechazada: todo sigue como estaba');
      }).catch(falloApi(b));
      return;
    }
    if ((b = t.closest('[data-aprobar-plan]'))) { aprobarPlan(); return; }
    if (t.closest('[data-ver-pend]')) { abrirBanco(); return; }   // v0.44 · Menú › Pendientes
    if ((b = t.closest('[data-pend-ed]'))) { abrirEditarPendiente(b.dataset.pendEd); return; }
    if ((b = t.closest('[data-pend]'))) {
      if (!confirmar(b, '¿Seguro?')) return;
      b.disabled = true;
      api({ action: 'pendiente', id: b.dataset.pend, estado: b.dataset.est }).then(ok).then(function (r) { S.data.pendientes = r.pendientes; S._abrir = 's-pend'; render(); toast('Actualizado'); }).catch(falloApi(b));
      return;
    }
    if ((b = t.closest('[data-fase]'))) { abrirFase(+b.dataset.fase); return; }
    if ((b = t.closest('[data-tema]'))) { guardar('rte-tema', b.dataset.tema); aplicarTema(b.dataset.tema); S._abrir = 's-tema'; render(); return; }
    if (t.closest('[data-calc]')) { abrirHerramientas(); return; }
    if ((b = t.closest('[data-herr]'))) {
      usoContar('herr:' + b.dataset.herr);
      if (b.dataset.herr === 'calc') { cerrarHoja(); toggleCalc(true); } else if (b.dataset.herr === 'rm') abrirPorcentajeRM(); else abrirTimerLibre();
      return;
    }
    if (t.closest('[data-herr-volver]')) { abrirHerramientas(); return; }
    if (t.closest('[data-calc-cerrar]')) { toggleCalc(); return; }
    if ((b = t.closest('[data-lb]'))) { var lb = document.getElementById('calc-lb'); lb.value = b.dataset.lb; lb.oninput(); return; }
    if (t.closest('[data-instalar]')) { instalar(); return; }
    if (t.closest('[data-inst-cerrar]')) { guardar('rte-inst-cerrado', true); var bn = t.closest('.inst-banner'); if (bn) bn.remove(); return; }
    if ((b = t.closest('[data-video-url]'))) { abrirVideoUrl(b.dataset.videoNombre, b.dataset.videoUrl); return; }
    if ((b = t.closest('[data-desc-usar]'))) {
      var x = (S.desc || []).filter(function (z) { return String(z._fila) === b.dataset.descUsar; })[0];
      if (!x) return;
      if (x['CÓDIGO']) copiar(x['CÓDIGO'], 'Código ' + x['CÓDIGO'] + ' copiado: pégalo al pagar');
      var u = urlSegura(x.ENLACE); if (u) window.open(u, '_blank', 'noopener');
      return;
    }
    if ((b = t.closest('[data-desc-del]'))) {
      if (!confirmar(b, '¿Quitar?')) return;
      var dd = JSON.parse(b.dataset.descDel); b.disabled = true;
      api({ action: 'descuento_borrar', fila: dd.fila, coincide: dd.c }).then(ok).then(function (r) { S.desc = r.descuentos; pintarDescuentos(); toast('Quitado'); }).catch(falloApi(b));
      return;
    }
    if ((b = t.closest('[data-web-del]'))) {
      if (!confirmar(b, '¿Borrar?')) return;
      var dw = JSON.parse(b.dataset.webDel); b.disabled = true;
      api({ action: 'web_borrar', fila: dw.fila, coincide: dw.c }).then(ok).then(function (r) { S.webs = r.webs; pintarWebs(); toast('Quitada'); }).catch(falloApi(b));
      return;
    }
    if ((b = t.closest('[data-pct-mov]'))) {   // v0.36 · movimiento del % del bloque
      var pm = JSON.parse(b.dataset.pctMov), cur = pctBloqueDe(pm.k);
      S.pctBloque[pm.k] = { mov: pm.mov, decision: '', pctIa: '' };
      var dsel = b.closest('details'); if (dsel) dsel.open = false;   // el desplegable se cierra al elegir
      if (S.pctIA) delete S.pctIA[pm.k]; if (S.pctIAPedido) delete S.pctIAPedido[pm.k];
      render(); toast(pm.mov ? '% sobre ' + cap(pm.mov) : '% automático');
      apiGuardar({ action: 'pct_bloque', clave: pm.k, fecha: pm.iso, bloque: pm.b, movimiento: pm.mov }).then(ok).then(function (r) { if (r.pctBloque) prepararPctBloque(r.pctBloque); })
        .catch(function (er) { S.pctBloque[pm.k] = cur; render(); toast(mensajeError(er.message)); });
      return;
    }
    if ((b = t.closest('[data-pct-dec]'))) {   // v0.36 · aceptar / mantener Gabi / deshacer
      var pd = JSON.parse(b.dataset.pctDec), v = b.dataset.v || '', ant = pctBloqueDe(pd.k);
      S.pctBloque[pd.k] = { mov: ant.mov || '', decision: v, pctIa: pd.ia };
      render(); toast(v === 'IA' ? 'Usas el ' + fmtPct(pd.ia) + ' % de la IA' : v === 'GABI' ? 'Mantienes el % de Gabi' : 'Decisión deshecha');
      apiGuardar({ action: 'pct_decision', clave: pd.k, fecha: pd.iso, bloque: pd.b, decision: v, pctIa: pd.ia, pctGabi: pd.g }).then(ok).then(function (r) { if (r.pctBloque) prepararPctBloque(r.pctBloque); })
        .catch(function (er) { S.pctBloque[pd.k] = ant; render(); toast(mensajeError(er.message)); });
      return;
    }
    if ((b = t.closest('[data-borrar-marca]'))) {
      if (!confirmar(b, '¿Borrar?')) return;
      var dm = JSON.parse(b.dataset.borrarMarca); b.disabled = true;
      api({ action: 'marca_borrar', fila: dm.fila, coincide: dm.c }).then(ok).then(function (r) {
        S.marcasFilas = r.marcas; prepararMarcas(r.marcas); S._abrir = 's-marcas'; render(); toast('Marca borrada');
      }).catch(falloApi(b));
    }
  });

  document.addEventListener('input', function (e) { var t = e.target; if (t && t.dataset && t.dataset.fbtxt) { var F = S.fbAy = S.fbAy || {}; F[t.dataset.fbtxt] = F[t.dataset.fbtxt] || {}; F[t.dataset.fbtxt].txt = t.value; } });

  // ---------- siempre la última versión ----------
  var WEB_VERSION = 'web 0.30';
  var ultimaActividad = Date.now(), habiaControlador = !!(navigator.serviceWorker && navigator.serviceWorker.controller), recargando = false;
  function recargarApp() {
    if (recargando) return;
    if (!$scrim.hidden || (TM.run && !TM.run.fin)) { S.recargarAlCerrar = true; return; }
    recargando = true; location.reload();
  }
  function alVolver() {
    var parado = Date.now() - ultimaActividad > 5 * 60 * 1000;
    ultimaActividad = Date.now();
    guardar('rte-ultima', Date.now());
    if (!parado) return;
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistration)
      navigator.serviceWorker.getRegistration().then(function (r) { if (r) r.update().catch(function () {}); });
    if (S.email && !S.cargando) cargar(S.data && S.data.semana);
  }
  /** v0.44 · al volver a primer plano: una llamada mínima («version»); si el Sheet o otro dispositivo cambiaron algo, se recarga la semana. */
  var ultimaVersion = 0;
  function revisarVersion() {
    if (!S.email || S.cargando || !S.data || !S.data.rev || Date.now() - ultimaVersion < 20000 || document.visibilityState !== 'visible') return;
    ultimaVersion = Date.now();
    api({ action: 'version' }).then(function (r) { if (r && r.ok && r.rev) { noteRev(r.rev); if (S.data && r.rev !== S.data.rev && !S.cargando) cargar(S.data.semana); } }).catch(function () {});
  }
  ['pointerdown', 'keydown'].forEach(function (t) { document.addEventListener(t, alVolver, { passive: true, capture: true }); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { alVolver(); revisarVersion(); } });
  if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('controllerchange', function () { if (habiaControlador) recargarApp(); habiaControlador = true; });

  // ---------- arranque ----------
  // Arranque instantáneo: si había sesión, se pinta la copia de esta semana mientras Firebase confirma quién eres.
  (function () {
    var ult = leer('rte-ultima'), c = leer('rte-cache');
    if (!ult || Date.now() - ult > CFG.diasSesion * 864e5 || !c) return;
    var l = lunesIso(hoyLocal()), loc = semanaLocal(l);   // v0.46 · la semana actual va en rte-sem-<lunes>; rte-cache.semana solo en copias de versiones anteriores
    var sem = loc ? loc.sem : c.semana;
    if (!sem) return;
    S.user = { nombre: 'Pablo', email: CFG.emailPermitido, marcas: {} };
    if (c.marcas) { S.marcasFilas = c.marcas; prepararMarcas(c.marcas); }
    S.config = c.config; S.data = construirDatos(conHoyLocal(clonar(sem))); S.dia = diaInicial(); S.aviso = navigator.onLine ? 'Actualizando…' : 'Sin conexión' + (loc ? ' · copia del ' + horaCorta(loc.t) : ''); focoDeRec(loc);
    S.videos = leer('rte-videos') || []; prepararVideos(S.videos);
    S.pintadoAntes = true;
    render();
  })();
  auth.onAuthStateChanged(function (u) {
    if (!u) { borrarLocal(); S.email = null; S.data = null; S.config = null; pantallaLogin(S.motivoSalida); S.motivoSalida = ''; return; }
    var email = String(u.email || '').toLowerCase();
    if (email !== CFG.emailPermitido) { S.motivoSalida = 'Esta app es privada. La cuenta ' + email + ' no tiene acceso.'; salir(); return; }
    var ultima = leer('rte-ultima');
    if (ultima && Date.now() - ultima > CFG.diasSesion * 864e5) { S.motivoSalida = 'La sesión ha caducado por inactividad. Vuelve a entrar.'; guardar('rte-ultima', Date.now()); salir(); return; }
    guardar('rte-ultima', Date.now());
    S.email = email;
    S.user = { nombre: 'Pablo', email: email, marcas: {} };
    S.videos = leer('rte-videos') || [];
    prepararVideos(S.videos);
    var c = leer('rte-cache');
    if (S.data && S.pintadoAntes) { S.config = null; }   // v0.46 · ya está pintado desde la copia: no se vuelve a pintar (antes: segundo pintado idéntico); null fuerza «arranque» para refrescar la configuración
    else {
      var sem0 = (csMem(lunesIso(hoyLocal())) || semanaLocal(lunesIso(hoyLocal())) || {}).sem || (c && c.semana);
      if (c && sem0) {
        S.config = c.config; S.data = construirDatos(conHoyLocal(clonar(sem0))); S.dia = diaInicial(); S.aviso = 'Actualizando…';
        if (c.marcas) { S.marcasFilas = c.marcas; prepararMarcas(c.marcas); }
        render();
        S.config = null;   // fuerza «inicio» para refrescar también la configuración
      } else render();
    }
    cargar();
    precargarModulos();
    enReposo(function () { csLimpiar(true); [7, -7].forEach(function (n) { csLeer(sumarDias(lunesIso(hoyLocal()), n)); }); }, 6000);   // v0.46 · limpieza automática y las semanas vecinas ya en memoria
  });

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});
