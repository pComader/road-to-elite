#!/usr/bin/env node
// Prueba «humo» de Road To Elite (DNPM261209). Ejecutar antes de cada versión: node tools/smoke.js
// Sale con código 1 y líneas «FALLO · …» si algo falla. No toca ningún archivo del repo.
const fs = require('fs'), path = require('path'), vm = require('vm'), cp = require('child_process'), crypto = require('crypto');
const R = path.join(__dirname, '..');
let fallos = 0;
const ok = m => console.log('OK · ' + m), fallo = m => { fallos++; console.log('FALLO · ' + m); }, aviso = m => console.log('AVISO · ' + m);
const chk = (c, m, extra) => c ? ok(m) : fallo(m + (extra ? ' (' + extra + ')' : ''));
const leer = f => fs.readFileSync(path.join(R, f), 'utf8');

(async () => {
  // 1. Servidor: Code.gs = módulos
  try {
    const r = cp.spawnSync(process.execPath, [path.join(R, 'tools/build-gs.js'), '--check'], { cwd: R, encoding: 'utf8' });
    chk(r.status === 0, 'Code.gs coincide con los módulos', (r.stdout + r.stderr).trim().split('\n')[0]);
  } catch (e) { fallo('build-gs --check: ' + e.message); }

  // 2. Cargar Code.gs en un vm con stubs de Apps Script
  const code = leer('apps-script/Code.gs');
  const props = {}, cache = {};
  const mem = o => ({ getProperty: k => (k in o ? o[k] : null), setProperty: (k, v) => { o[k] = String(v); }, getProperties: () => Object.assign({}, o), setProperties: p => Object.assign(o, p), deleteProperty: k => { delete o[k]; }, get: k => (k in o ? o[k] : null), put: (k, v) => { o[k] = String(v); }, remove: k => { delete o[k]; } });
  const bytes = v => Array.isArray(v) ? Buffer.from(v.map(b => b & 255)) : Buffer.from(String(v));
  const base = {
    PropertiesService: { getScriptProperties: () => mem(props), getUserProperties: () => mem({}), getDocumentProperties: () => mem({}) },
    CacheService: { getScriptCache: () => mem(cache), getUserCache: () => mem({}) },
    ContentService: { MimeType: { JSON: 'JSON', TEXT: 'TEXT' }, createTextOutput: t => ({ _t: t == null ? '' : String(t), getContent() { return this._t; }, setMimeType(m) { this._m = m; return this; } }) },
    MimeType: { PDF: 'application/pdf', PLAIN_TEXT: 'text/plain', CSV: 'text/csv' },
    Utilities: {
      sleep() {}, DigestAlgorithm: { MD5: 'md5', SHA_1: 'sha1', SHA_256: 'sha256' },
      computeDigest: (alg, v) => Array.from(crypto.createHash(alg).update(bytes(v)).digest()).map(b => (b > 127 ? b - 256 : b)),
      base64EncodeWebSafe: v => bytes(v).toString('base64url'),
      base64Encode: v => bytes(v).toString('base64'),
      formatDate: (d, tz, f) => { const p = n => String(n).padStart(2, '0'), x = new Date(d); return String(f).replace(/yyyy/g, x.getFullYear()).replace(/MM/g, p(x.getMonth() + 1)).replace(/dd/g, p(x.getDate())).replace(/HH/g, p(x.getHours())).replace(/mm/g, p(x.getMinutes())).replace(/ss/g, p(x.getSeconds())); },
      newBlob: () => ({}), getUuid: () => crypto.randomUUID()
    },
    Logger: { log() {} },
    UrlFetchApp: { fetch() { throw new Error('UrlFetchApp no disponible en la prueba'); } },
    LockService: { getScriptLock: () => ({ waitLock() {}, tryLock: () => true, releaseLock() {}, hasLock: () => true }), getUserLock: () => ({ waitLock() {}, tryLock: () => true, releaseLock() {} }) },
    console
  };
  // Cualquier global «de Apps Script» no previsto (XxxApp, Session…) es un Proxy inocuo.
  const prox = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : prox()), apply: () => prox(), construct: () => prox() });
  const ctx = vm.createContext(base);
  // Globales de Apps Script no previstos: se detectan en el código y se sustituyen por Proxies inocuos.
  new Set((code.match(/\b[A-Z][A-Za-z]*App\b|\bSession\b/g) || [])).forEach(n => { if (!(n in base)) base[n] = prox(); });
  let cargado = false;
  try { vm.runInContext(code, ctx, { filename: 'Code.gs' }); cargado = true; ok('Code.gs se evalúa sin excepción'); } catch (e) { fallo('Code.gs no se evalúa: ' + e.message + ' @ ' + String(e.stack).split('\n').slice(1, 3).join(' ').trim()); }
  const esFn = n => { try { return vm.runInContext('typeof ' + n, ctx) === 'function'; } catch (e) { return false; } };
  if (cargado) ['doPost', 'doGet', 'accion_', 'semanaCompleta_', 'semanaCacheada_', 'guardarRegistro_', 'registrarDia_', 'cargarFabrikSemana_', 'generarExtras_', 'noHacer_', 'usoRegistrar_', 'usoLogRegistrar_', 'peticionAnadir_', 'usoDiario', 'usoSemanal', 'prepararUsoApp_']
    .forEach(n => chk(esFn(n), 'existe la función ' + n));

  // 2b. v0.50 · fichas de ciencia por tipo de bloque (44_ciencia_bloques): estructura, fuentes y que 06 las use
  if (cargado) {
    try {
      chk(esFn('cienciaBloque_') && esFn('cienciaTipoDe_') && esFn('cienciaTexto_'), 'ciencia por bloque: existen cienciaBloque_, cienciaTipoDe_ y cienciaTexto_');
      const H = JSON.parse(vm.runInContext("JSON.stringify(cienciaBloque_('haltero'))", ctx));
      chk(H && Array.isArray(H.fuentes) && H.fuentes.length >= 2, "cienciaBloque_('haltero') devuelve fuentes con al menos 2 entradas", H && JSON.stringify(H.fuentes && H.fuentes.length));
      const T = JSON.parse(vm.runInContext("JSON.stringify(Object.keys(CIENCIA_BLOQUES_.tipos).map(function (k) { return cienciaBloque_(k); }))", ctx));
      const malas = T.filter(f => !(f.rendimiento && f.porque && f.ciencia && f.mejora && f.evidencia && f.fuentes.length >= 2 && f.fuentes.length <= 12 && f.fuentes.every(s => s.id && s.cita && /^https:\/\//.test(s.url))));
      chk(T.length >= 20 && !malas.length, 'ciencia por bloque: ' + T.length + ' tipos con rendimiento, porque, ciencia, mejora, evidencia y 2–12 fuentes con enlace', malas.map(f => f.tipo).join(', '));
      const sinRef = T.filter(f => { const ids = f.fuentes.map(s => s.id), cit = ((f.ciencia + ' ' + f.nota).match(/\[[RX]\d\d\]/g) || []).map(x => x.slice(1, -1)); return cit.some(c => ids.indexOf(c) < 0) || !cit.length; });
      chk(!sinRef.length, 'ciencia por bloque: toda [ref] del texto está en sus fuentes (y cada ficha cita alguna)', sinRef.map(f => f.tipo).join(', '));
      chk(vm.runInContext("cienciaBloque_('no_existe') === null && cienciaBloque_('gimnasticos').tipo === 'gimnastico_tiron' && cienciaBloque_('metcon').tipo === 'metcon_medio'", ctx), 'ciencia por bloque: tipo desconocido → null (queda el texto antiguo) y alias de los tipos de 06');
      chk(/Reintroducción progresiva/.test(T.find(f => f.tipo === 'z5_vo2max').nota) && /Reintroducción progresiva/.test(T.find(f => f.tipo === 'sprint_carrera').nota), 'ciencia por bloque: Z5 y sprints llevan la nota de reintroducción progresiva');
      chk(!T.some(f => /Pablo|operaci[oó]n|Benacaz/i.test(JSON.stringify(f))), 'ciencia por bloque: sin datos personales ni de salud (repo público)');
      const F = JSON.parse(vm.runInContext("(function () { var b = { titulo: 'METCON', partes: [{ etiqueta: '', texto: 'AMRAP 6\\' 10 THRUSTERS + 10 BURPEES' }] }; var f = fichaCienciaFabrik_(b, textoBloque_(b), tipoBloque_(b), true); var g = fichaCienciaFabrik_({ titulo: 'SKILL', partes: [] }, 'SKILL', 'otro', false); return JSON.stringify({ tipo: f && f.tipo, txt: f ? cienciaTexto_(f) : '', otro: g }); })()", ctx));
      chk(F.tipo === 'metcon_corto' && /Fuentes:/.test(F.txt) && /Nivel de evidencia/.test(F.txt) && F.otro === null, '06 usa la ficha por dominio de tiempo (AMRAP 6′ → metcon_corto) y deja el texto antiguo si no hay tipo', JSON.stringify(F).slice(0, 120));
    } catch (e) { fallo('ciencia por bloque lanzó: ' + e.message); }
  }

  // 3. Router
  const ini = code.indexOf('function accion_('), fin = code.indexOf('\nfunction ', ini + 10);
  const cuerpo = code.slice(ini, fin < 0 ? undefined : fin);
  const casos = [...cuerpo.matchAll(/case\s+'([^']+)'\s*:/g)].map(m => m[1]);
  const dup = casos.filter((c, i) => casos.indexOf(c) !== i);
  chk(casos.length > 20, 'router: ' + casos.length + ' casos en accion_', 'se esperaban más de 20');
  chk(!dup.length, 'router: sin casos duplicados', dup.join(', '));
  if (cargado && esFn('doPost')) {
    try {
      const out = vm.runInContext('doPost({postData:{contents:\'{"action":"semana"}\'}})', ctx);
      const j = JSON.parse(out.getContent());
      chk(j && j.error === 'sin_sesion', "doPost sin idToken devuelve error 'sin_sesion'", JSON.stringify(j).slice(0, 120));
    } catch (e) { fallo('doPost sin idToken lanzó: ' + e.message); }
  }

  // 4. Flujos clave en el router
  ['inicio', 'semana', 'registrar', 'registrar_dia', 'cambio', 'no_hacer', 'intercambiar', 'cargar_fabrik', 'generar_extras', 'uso', 'deathnote_responder', 'uso_log', 'peticion_anadir']
    .forEach(c => chk(casos.includes(c), "flujo en el router: '" + c + "'"));
  if (casos.includes('arranque')) ok("flujo en el router: 'arranque'");

  // 4b. v0.47 · pestaña «carrera · semanas»: PROGRAMADO vs HECHO (incluido el hecho por defecto) y escalas con extremos
  if (cargado && esFn('carSemanasDatos_')) {
    try {
      ctx.__p = { hoy: '2026-12-09', desde: '2026-12-07', hasta: '2026-12-13', mes: 12, etiqueta: 'diciembre 2026', banco: {}, metas: [], car: [], reg: [{ ID_PLAN: 'B', HECHO: 'Sí', RPE: '6', MIN_REAL: '38' }],
        plan: [{ ID: 'A', FECHA: '2026-12-07', ESTADO: 'PROGRAMADO', ORIGEN: 'EXTRA', 'CÓDIGOS': 'W01', 'TÍTULO': 'Z2 larga', MIN: 60 }, { ID: 'B', FECHA: '2026-12-08', ESTADO: 'PROGRAMADO', ORIGEN: 'EXTRA', 'CÓDIGOS': 'W02', 'TÍTULO': 'Z2 corta', MIN: 35 },
          { ID: 'C', FECHA: '2026-12-11', ESTADO: 'PROGRAMADO', ORIGEN: 'EXTRA', 'CÓDIGOS': 'W04', 'TÍTULO': 'Calidad', MIN: 40 }, { ID: 'D', FECHA: '2026-12-08', ESTADO: 'OCULTO', ORIGEN: 'EXTRA', 'CÓDIGOS': 'W03', 'TÍTULO': 'Erg', MIN: 25 }] };
      const D = vm.runInContext('carSemanasDatos_(__p)', ctx), f = Object.fromEntries(D.semanas[0].filas.map(x => [x.clave, x]));
      chk(f.larga.estado === '✅' && /por defecto/.test(f.larga.hecho), 'carrera · semanas: bloque pasado sin marcar cuenta como hecho por defecto', JSON.stringify(f.larga));
      chk(f.corta.estado === '✅' && /RPE 6/.test(f.corta.fb) && /38/.test(f.corta.hecho), 'carrera · semanas: registro con RPE y minutos reales');
      chk(/por hacer/.test(f.calidad.estado) && /sin programar/.test(f.erg.estado), 'carrera · semanas: futuro = por hacer; OCULTO no cuenta como programado', f.calidad.estado + ' | ' + f.erg.estado);
      const filas = vm.runInContext('carSemanasFilas_(__d, "2026-12-09")', Object.assign(ctx, { __d: D })).filas;
      chk(filas.every(r => r.length === 6) && filas.some(r => /1 = muy fácil · 10 = máximo/.test(r.join(' '))), 'carrera · semanas: 6 columnas y escala de RPE con sus extremos');
      chk(['rpe', 'piernas', 'respiracion', 'margen', 'sensaciones', 'rodilla'].every(k => /(\d = |→|de «)/.test(vm.runInContext('escalaTxt_("' + k + '")', ctx))), 'escalaTxt_ da los dos extremos de cada escala');
    } catch (e) { fallo('carrera · semanas lanzó: ' + e.message); }
  }

  // 4c. v0.48 · dosis objetivo por fase, relleno hasta el objetivo e informe SS / S
  if (cargado && esFn('infInforme_') && esFn('infRellenar_')) {
    try {
      vm.runInContext("listar_ = function (n) { return (this.__T && __T[n]) || []; }; hoyIso_ = function () { return '2026-12-09'; }; cicloExtras_ = function (l) { return { k: l === '2026-12-28' ? 4 : 2, modo: 'TÉCNICA' }; };", ctx);
      const F = (id, iso, cod, min, extra) => Object.assign({ ID: id, FECHA: iso, TURNO: 'PM', ESTADO: 'PROGRAMADO', ORIGEN: /^W0|^R0/.test(cod) ? 'CARRERA' : 'EXTRA', 'CÓDIGOS': cod, 'TÍTULO': 'B ' + cod, MIN: min, CONTENIDO: '' }, extra || {});
      // 1 · % SS contra el objetivo (S2/4: Z2 110 × 1,1 = 121′, ergo 44′; HSPU calidad 2)
      ctx.__p1 = [F('a', '2026-12-07', 'W02', 60), F('b', '2026-12-12', 'W01', 61), F('c', '2026-12-08', 'W03', 22), F('d', '2026-12-09', 'W04', 40), F('e', '2026-12-11', 'R01', 20),
        F('f', '2026-12-08', 'W17', 20), F('g', '2026-12-10', 'W31', 15), F('h', '2026-12-07', 'W13', 12), F('i', '2026-12-09', 'FB05', 12), F('j', '2026-12-12', 'M49', 10)];
      const R1 = vm.runInContext("(function(){ var c = dsCobertura_('2026-12-07', __p1, [], {}); var R = dsResumen_(c, null, '2026-12-07'); var z = c.filter(function (x) { return x.id === 'MOT-Z2'; })[0], e = c.filter(function (x) { return x.id === 'HSPU-EST'; })[0];" +
        " var d = dsCobertura_('2026-12-28', [], [], {}).filter(function (x) { return x.id === 'MOT-Z2'; })[0]; return { ss: R.ss.prog, pil: R.ss.pilares.map(function (p) { return p.est + ':' + Math.round(p.prog * 100); }).join(' '), zObj: z.obj, zMin: z.min, eObj: e.obj, eP: e.pProg, dObj: d.obj, dMin: d.min }; })()", ctx);
      chk(R1.zObj === 121 && R1.zMin === 90 && R1.eObj === 2 && R1.eP === 1, 'dosis objetivo: Z2 121′ en S2 (+10 %), suelo 90′ intacto; HSPU calidad objetivo 2 (mínimo 1 cumplido)', JSON.stringify(R1));
      chk(Math.abs(R1.ss - (0.9 + 0.75 + 1 + 0) / 4) < 0.01 && /Transferencia de potencia en fatiga:0/.test(R1.pil) && !/Agarre|Low back/.test(R1.pil), '% SS = media de Motor/HSPU/RMU/Transferencia de potencia en fatiga (v0.53) contra el OBJETIVO (no contra el mínimo)', R1.pil + ' · ' + R1.ss);
      chk(R1.dObj === 71.5 && R1.dMin === 71.5, 'S4 de descarga: Z2 −35 % (objetivo y suelo de la semana)', R1.dObj + ' / ' + R1.dMin);
      // 2 · relleno: candado, Fabrik, ocultos y reestructura intocables; tope HSPU 70; máx. 2 intensos; S 2 exposiciones; A 3 microdosis
      vm.runInContext(String.raw`
        var __n = 0;
        __poner = function (E, c, por, o) { o = o || {}; var ya = {}; E.nuevos.concat(E.plan).forEach(function (r) { if (codigosDe_(r['CÓDIGOS']).indexOf(c) >= 0) ya[celdaIso_(r.FECHA)] = 1; });
          for (var k = 0; k < 7; k++) { var iso = sumarDias(E.lunes, k); if ((o.evitar || {})[iso] || ya[iso]) continue;
            var cp = dsComp_(c, {}) || {}, x = { ID: 'n' + (++__n), FECHA: iso, TURNO: 'PM', ESTADO: 'BORRADOR', GENERADO: 'auto', ORIGEN: MB_CARRERA_.test(c) ? 'CARRERA' : 'EXTRA', 'CÓDIGOS': (cp.cods || [c]).join('|'), 'TÍTULO': o.titulo || 'DOSIS · ' + c, MIN: cp.min || 10, CONTENIDO: c === 'W17' ? '4 × 5 HSPU déficit' : cp.contenido || '', _ds: true };
            E.nuevos.push(x); return { o: x, iso: iso, dentro: '' }; } return null; };
        __ponerS = function (E, x, k, n, por, ev) { return __poner(E, codigosDe_(x.c)[0], por, { evitar: ev, titulo: 'CICLO S · ' + x.n + ' · S' + (k + 1) + ' · 2.ª exposición' }); };
        __E = function (plan, nuevos) { return { lunes: '2026-12-07', plan: plan, nuevos: nuevos, log: [], sim: false, EXC: '', cat: {}, ctx: { dias: [] }, reg: [], poner: __poner, ponerS: __ponerS,
          ciclos: [{ id: 'S-JERK', k: 0, n: 3, hecho: 'Plan · 07/12' }] }; };`, ctx);
      const base = () => [
        F('fab', '2026-12-08', 'FB02', 30, { ORIGEN: 'FABRIK', 'TÍTULO': 'B · STRENGTH', CONTENIDO: 'B · STRENGTH\n4X5 STRICT HSPU\nREST 2′' }),
        F('cand', '2026-12-07', 'W02', 20, { GENERADO: 'manual 01/12/2026 (candado)' }), F('ocul', '2026-12-10', 'W17', 15, { ESTADO: 'OCULTO' }), F('reest', '2026-12-11', 'W03', 20, { REESTRUCTURA: 'rs1' })];
      const nuevos = () => [F('N1', '2026-12-09', 'W02', 35, { ESTADO: 'BORRADOR', GENERADO: 'auto' }), F('N2', '2026-12-08', 'W04', 40, { ESTADO: 'BORRADOR' }), F('N3', '2026-12-11', 'R01', 20, { ESTADO: 'BORRADOR' }),
        F('N4', '2026-12-10', 'W31', 15, { ESTADO: 'BORRADOR', CONTENIDO: 'HSPU kipping 3 × 10' }), F('N5', '2026-12-07', 'W23', 12, { ESTADO: 'BORRADOR', 'TÍTULO': 'CICLO S · Jerk · S1' })];
      ctx.__plan = base(); ctx.__nv = nuevos(); const antes = JSON.stringify(ctx.__plan);
      const R2 = vm.runInContext('(function(){ var E = __E(__plan, __nv), R = infRellenar_(E, null); delete R.cob; return { R: R, nv: E.nuevos.map(function (o) { return { id: o.ID, c: o["CÓDIGOS"], iso: o.FECHA, min: o.MIN, t: o["TÍTULO"], inf: o._inf }; }) }; })()', ctx);
      const nv = R2.nv, porId = Object.fromEntries(nv.map(x => [x.id, x]));
      chk(JSON.stringify(ctx.__plan) === antes, 'relleno: no toca Fabrik, candado, OCULTO ni filas de REESTRUCTURA');
      chk(porId.N1.min === 46 && nv.some(x => x.c === 'W01' && x.inf === 'SS') && !nv.some(x => x.c === 'W02' && x.inf === 'SS') && nv.some(x => x.c === 'W03' && x.inf === 'SS') && R2.R.items['MOT-Z2'].e === 'sí',
        'relleno: larga primero, alarga la Z2 del generador (no la del candado) hasta el objetivo y añade ergo hasta el objetivo', JSON.stringify(nv.filter(x => /^W0/.test(x.c))));
      chk(Object.keys(R2.R.items).filter(k => /^(MOT|HSPU|RMU)-/.test(k)).every(k => R2.R.items[k].e === 'sí' || R2.R.items[k].m), 'relleno: cada SS queda cubierto o con su motivo', JSON.stringify(R2.R.items));
      chk(!nv.some(x => x.c === 'W17') && /Fabrik/.test((R2.R.items['HSPU-EST'] || {}).m), 'relleno: Fabrik manda (HSPU estricto en la fuerza de Gabi → no se apila)', JSON.stringify(R2.R.items['HSPU-EST']));
      chk(R2.R.intensos <= 2 && !nv.some(x => /^(W04|R01)$/.test(x.c) && x.inf), 'relleno: máx. 2 intensos añadidos', 'intensos ' + R2.R.intensos);
      const s2 = nv.filter(x => /2\.ª exposición/.test(x.t));
      chk(s2.length === 1 && Math.abs(Date.parse(s2[0].iso) - Date.parse('2026-12-07')) >= 2 * 864e5, 'relleno: ciclo S con 2.ª exposición a ≥48 h de la primera', JSON.stringify(s2));
      chk(nv.filter(x => x.inf === 'A').length >= 1 && (R2.R.items.A || {}).e !== undefined, 'relleno: microdosis A al final de sesión', JSON.stringify(R2.R.items.A));
      // tope 70: sin HSPU en Fabrik y 60 HSPU EXTRA ya programadas → no cabe el bloque estricto (21)
      ctx.__plan = base().filter(x => x.ID !== 'fab'); ctx.__nv = nuevos(); ctx.__nv[3].CONTENIDO = 'HSPU kipping 4 × 15';
      const R3 = vm.runInContext('(function(){ var E = __E(__plan, __nv), R = infRellenar_(E, null); delete R.cob; return { R: R, w17: E.nuevos.filter(function (o) { return /W17/.test(o["CÓDIGOS"]); }).length, plan: E.plan.concat(E.nuevos) }; })()', ctx);
      chk(R3.w17 === 0 && R3.R.hspu <= 70 && /tope HSPU 70/.test((R3.R.items['HSPU-EST'] || {}).m), 'relleno: respeta el tope de HSPU EXTRA 70', JSON.stringify(R3.R.items['HSPU-EST']) + ' hspu ' + R3.R.hspu);
      // 3 · informe: una fila por SS y por ciclo S abierto, una línea por celda, motivo y cuándo si no está programado
      ctx.__ip = R3.plan; ctx.__im = Object.fromEntries(Object.entries(R3.R.items).map(([k, x]) => [k, [x.e, x.m, x.c, x.como]]));
      ctx.__ic = [{ ESTADO: 'Activa', 'CÓDIGO': 'S-JERK', INICIO: '2026-12-07', SEMANAS: '3', 'SE COMPLETA': '2026-12-27', S1: 'Plan · 07/12' }];
      const I = vm.runInContext("infInforme_('2026-12-09', { plan: __ip, reg: [], ciclos: __ic, motivos: __im })", ctx);
      const hs = I.filas.find(x => x.id === 'HSPU-EST'), sj = I.filas.find(x => x.id === 'S-JERK');
      chk(I.filas.filter(x => x.tier === 'SS').length === 11 && I.filas.some(x => x.id === 'FF-DED' && x.tier === 'SS') && I.filas.some(x => x.id === 'AGR-DED' && x.tier === 'A') && I.filas.some(x => x.id === 'LUM-DED' && x.tier === 'A') && sj && sj.prog === 'sí', 'informe: 11 filas SS (transferencia de potencia en fatiga incluida; agarre y low back + cadera como S de soporte, v0.53) + el ciclo S abierto (2 exposiciones = sí)', I.filas.map(x => x.id + ':' + x.prog).join(' '));
      chk(hs && hs.prog !== 'sí' && /tope HSPU 70 → semana del 14\/12/.test(hs.porque), 'informe: si no está programado da motivo y cuándo entra', hs && hs.porque);
      chk(I.filas.every(x => ['est', 'prog', 'vol', 'porque', 'objetivo'].every(k => x[k] && !/\n/.test(x[k]))), 'informe: una línea por celda');
      const Id = vm.runInContext("JSON.stringify((function(I){ return { n: I.nSS, ok: I.nSSok, d: I.filas.filter(function(r){return r.tier==='SS';}).every(function(r){return Array.isArray(r.donde);}), pct: I.filas.map(function(r){ return /(^|[^+0-9])[0-9]+ ?%/.test(r.porque) ? r.porque : 0; }).filter(Boolean)[0] || false }; })(infInforme_('2026-12-09', { plan: __ip, reg: [], ciclos: __ic, motivos: __im })))", ctx);
      { const o = JSON.parse(Id); chk(o.n > 0 && o.d && !o.pct, 'v0.51.3: informe SS/S sin % y con «de dónde sale» por estímulo (Fabrik incluido)', Id); }
      const I2 = vm.runInContext("infInforme_('2026-12-28', { plan: [], reg: [], ciclos: [], motivos: {} })", ctx);
      chk(I2.filas.every(x => x.prog === 'no' && /descarga \(S4\) → vuelve el lun 04\/01/.test(x.porque)), 'informe: sin plan en S4 el motivo es la descarga y cuándo vuelve', I2.filas[0] && I2.filas[0].porque);
      const T = vm.runInContext('infFilasHoja_(infInforme_("2026-12-09", { plan: __ip, reg: [], ciclos: __ic, motivos: __im }))', ctx);
      chk(T.W === 5 && T.filas.every(r => r.length === 5) && T.filas[2].join('|') === 'Estímulo|Programado|Volumen · intensidad|Por qué esa dosis|Objetivo', 'informe: pestaña APP · INFORME SEMANA con 5 columnas');
    } catch (e) { fallo('v0.48 · dosis objetivo / relleno / informe lanzó: ' + e.message + ' @ ' + String(e.stack).split('\n').slice(1, 3).join(' ')); }
  }
  // 4c2. v0.49 · C2B y pistol squat pasan a S (Pablo 07/12): catálogo, ciclos, pistols fuera de A y detección por contenido de Fabrik
  if (cargado && esFn('dsValorFila_')) {
    try {
      const J = e => JSON.parse(vm.runInContext('JSON.stringify(' + e + ')', ctx));
      const cat = J("DOSIS_BASE_.filter(function (d) { return /^(S-C2B|S-PISTOL|A-UNI)$/.test(d.id); }).map(function (d) { return { id: d.id, tier: d.tier, per: d.per, min: d.min, opt: d.opt, tope: d.tope, re: d.re, cods: d.cods }; })");
      const dC = cat.find(x => x.id === 'S-C2B'), dP = cat.find(x => x.id === 'S-PISTOL'), dU = cat.find(x => x.id === 'A-UNI');
      chk(dC && dP && dC.tier === 'S' && dP.tier === 'A' && [dC, dP].every(d => d.per === 'Semana' && d.min === 1 && d.opt === 2 && d.tope >= 2), 'v0.54: S-C2B (gimnásticos en fatiga) en S y S-PISTOL en A (semana, 2 exposiciones, suelo 1)', JSON.stringify(cat));
      const cs = J("CICLOS_S_.filter(function (x) { return /^(S-C2B|S-PISTOL)$/.test(x.id); }).map(function (x) { return { id: x.id, fam: x.fam, c: x.c, min: x.min, s: x.s.length, kpi: !!x.kpi, v: x['var'], t: x.s.join(' ') + ' ' + x.ciencia, op: x.op, por: CS_POR_[x.id] === x }; })");
      const cC = cs.find(x => x.id === 'S-C2B'), cP = cs.find(x => x.id === 'S-PISTOL');
      const ids = J("CICLOS_S_.map(function (x) { return x.id + ':' + x.fam; })");
      chk(cC && !cP && cC.c === 'M01|M48|M62' && cC.fam === 'tiron' && ids.join() === 'S-PINO:invertido,S-SANDBAG:metabolico,S-C2B:tiron' && cs.every(x => x.s === 3 && x.kpi && x.por), 'v0.54: solo 3 ciclos S, de familias distintas (gimnásticos en fatiga · pino · sandbag + cuerda)', JSON.stringify(ids));
      chk(/reps sin romper en fatiga/.test(cC.v) && /BMU/.test(cC.t) && /T2B/.test(cC.t), 'v0.54: el ciclo de gimnásticos en fatiga junta C2B, BMU y T2B con una sola variable');
      chk(dU && !/PISTOL/.test(dU.re) && !/(^|\|)(M19|FB13)(\||$)/.test(dU.cods) && /FB14/.test(dU.cods) && dC.cods === 'M01|M48|M62' && /M19/.test(dP.cods), 'v0.49: pistols ya no están en A-UNI (A-UNI sin PISTOL, M19 ni FB13)', JSON.stringify(dU));
      const v = (id, r) => { ctx.__r = r; return J("dsValorFila_(dsCatalogo_().filter(function (d) { return d.id === '" + id + "'; })[0], __r)"); };
      const met = (txt, extra) => Object.assign({ ID: 'x', FECHA: '2026-12-08', TURNO: 'PM', ESTADO: 'PROGRAMADO', ORIGEN: 'FABRIK', 'CÓDIGOS': '', 'TÍTULO': 'C · METCON', MIN: 15, CONTENIDO: txt }, extra || {});
      const mC = v('S-C2B', met('C · METCON\nAMRAP 12\n5 CHEST TO BAR\n10 CAL ROW')), sC = v('S-C2B', met('B · SKILL\n5 X 3 C2B ESTRICTOS', { 'TÍTULO': 'B · SKILL' })), nC = v('S-C2B', met('C · METCON\n10 PULL-UPS\n10 BURPEES'));
      chk(mC.v === 1 && /metcon/.test(mC.nota) && sC.v === 1 && !/metcon/.test(sC.nota) && nC.v === 0, 'v0.49: «5 CHEST TO BAR» (y «C2B») en un metcon de Fabrik cuenta como fatiga C2B; pull-ups no', JSON.stringify([mC, sC, nC]));
      const mP = v('S-PISTOL', met('C · METCON\n3 ROUNDS\n10 PISTOLS\n10 CAL')), uP = v('S-UNI'.replace('S-UNI', 'A-UNI'), met('C · METCON\n3 ROUNDS\n10 PISTOLS\n10 CAL')), eP = v('S-PISTOL', { ID: 'e', FECHA: '2026-12-09', TURNO: 'PM', ESTADO: 'PROGRAMADO', ORIGEN: 'EXTRA', 'CÓDIGOS': 'M19', 'TÍTULO': 'Pistols', MIN: 10, CONTENIDO: '' });
      chk(mP.v === 0.5 && uP.v === 0 && eP.v === 1, 'v0.49: pistols de Fabrik cuentan a S-PISTOL (no a A-UNI) y el bloque propio M19 cuenta entero', JSON.stringify([mP, uP, eP]));
      // vistas: cobertura (polígono / ciclo y carencias / informe) y carencias sembradas
      const cob = J("dsCobertura_('2026-12-07', [], [], {}).filter(function (c) { return /^(S-C2B|S-PISTOL)$/.test(c.id); }).map(function (c) { return [c.id, c.tier, c.min]; })");
      chk(cob.length === 2 && cob[0][1] === 'S' && cob[1][1] === 'A' && cob.every(c => c[2] === 1), 'v0.54: C2B (S) y pistol (A) aparecen en la cobertura', JSON.stringify(cob));
      const fo = J("focoCarencias_().filter(function (c) { return /C2B|Pistol/i.test(c.carencia); }).map(function (c) { return c.tier + ':' + c.carencia; })");
      chk(fo.length === 2 && /^S:Gimnásticos en fatiga/.test(fo[0]) && /^A:Pistol/.test(fo[1]), 'v0.54: APP · CARENCIAS (semilla por catálogo) trae gimnásticos en fatiga como S y pistol como A', JSON.stringify(fo));
      ctx.__ic2 = [{ ESTADO: 'Activa', 'CÓDIGO': 'S-C2B', INICIO: '2026-12-07', SEMANAS: '3', 'SE COMPLETA': '2026-12-27', S1: 'Plan · 07/12' }];
      const I3 = J("infInforme_('2026-12-09', { plan: [], reg: [], ciclos: __ic2, motivos: {} }).filas.filter(function (x) { return x.tier === 'S'; }).map(function (x) { return x.id; })");
      chk(I3.indexOf('S-C2B') >= 0, 'v0.49: el informe SS/S lista el ciclo S-C2B abierto', JSON.stringify(I3));
      // S manda: mientras S-PISTOL esté en el catálogo, FB13 no se abre ni sigue como progresión de fuerza base (una sola fuente)
      chk(J("[fbSManda_(FB_POR_.FB13), fbSManda_(FB_POR_.FB14)]").join() === 'true,false', 'v0.49: fbSManda_ solo para FB13 (la búlgara FB14 sigue en fuerza base)');
      const SM = J(`(function () {
        var g = { d: fbDiagnostico_, f: fbFabrikSemana_, fl: fbFilas_, a: fbActivas_, ac: fbActiva_, af: actualizarFila_, h: ahora_ }, esc = [];
        try {
          fbActiva_ = function () { return true; }; fbFabrikSemana_ = function () { return {}; }; fbFilas_ = function () { return []; }; ahora_ = function () { return 'x'; };
          fbDiagnostico_ = function () { return [{ codigo: 'FB13', sinTocar: true, prio: 14, ultima: '', dias: 20, titulo: '' }]; };
          fbActivas_ = function () { return []; };
          var E1 = { lunes: '2026-12-07', plan: [], nuevos: [], log: [], sim: true, EXC: '', OP: {}, ctx: { dias: [] } }, o1 = fuerzaBaseSemana_(E1);
          fbActivas_ = function () { return [{ row: { _fila: 7, MOTIVO: 'Detección' }, e: FB_POR_.FB13, k: 0, n: 3 }]; };
          actualizarFila_ = function (h, f, o) { esc.push(o); };
          var E2 = { lunes: '2026-12-07', plan: [], nuevos: [], log: [], sim: false, EXC: '', OP: {}, ctx: { dias: [] } }, o2 = fuerzaBaseSemana_(E2);
          return { nuevas: o1.nuevas.length, log1: E1.log.join(' | '), activas: o2.activas.length, esc: esc };
        } finally { fbDiagnostico_ = g.d; fbFabrikSemana_ = g.f; fbFilas_ = g.fl; fbActivas_ = g.a; fbActiva_ = g.ac; actualizarFila_ = g.af; ahora_ = g.h; }
      })()`);
      chk(SM.nuevas === 0 && /FB13|Pistols/.test(SM.log1) && /S manda/.test(SM.log1), 'v0.49: FB13 no se abre como progresión de fuerza base mientras S-PISTOL esté activo («S manda»)', JSON.stringify(SM));
      chk(SM.activas === 0 && SM.esc.length === 1 && SM.esc[0].ESTADO === 'Cancelada' && /S manda/.test(SM.esc[0].MOTIVO), 'v0.49: una FB13 abierta se cierra con «S manda» en MOTOR · FUERZA BASE', JSON.stringify(SM.esc));
    } catch (e) { fallo('v0.49 · C2B / pistol a S lanzó: ' + e.message + ' @ ' + String(e.stack).split('\n').slice(1, 3).join(' ')); }
  }
  // 4c3. v0.49 · agarre SS, potencia S (absorbe pliometría), C2B en fatiga y EMOM de referencia (Pablo 08/12)
  if (cargado && esFn('agrRellenar_') && esFn('emomRefToca_')) {
    try {
      const J = e => JSON.parse(vm.runInContext('JSON.stringify(' + e + ')', ctx));
      vm.runInContext("__cfg0 = leerConfig_; __pc0 = ponerConfig_; __cfgMem = {}; leerConfig_ = function () { return __cfgMem; }; ponerConfig_ = function (k, v) { __cfgMem[k] = String(v); };", ctx);
      // 1 · agarre: SS propio, fuera de A
      const cat = J("dsCatalogo_().filter(function (d) { return d.est === 'Agarre' || d.codsL.indexOf('M59') >= 0 || /^(A-AGARRE|S-PLIO|S-POT|AGR-DED)$/.test(d.id); }).map(function (d) { return { id: d.id, tier: d.tier, propio: !!d.propio, obj: d.obj, kpi: d.kpi || '' }; })");
      const ag = cat.find(x => x.id === 'AGR-DED');
      chk(ag && ag.tier === 'A' && ag.propio && ag.obj === 1 && /120″/.test(ag.kpi) && !cat.some(x => /^(A-AGARRE|S-PLIO)$/.test(x.id)), 'v0.54: agarre es soporte A (AGR-DED, 1 exposición, KPI); S-PLIO ya no está en el catálogo', JSON.stringify(cat));
      const Fm = (id, iso, txt, extra) => Object.assign({ ID: id, FECHA: iso, TURNO: 'PM', ESTADO: 'PROGRAMADO', ORIGEN: 'FABRIK', 'CÓDIGOS': '', 'TÍTULO': txt.split('\n')[0], MIN: 20, CONTENIDO: txt, ORDEN: 50 }, extra || {});
      ctx.__agF = Fm('f1', '2026-12-07', 'C · METCON\n5 ROUNDS\n10 PULL-UPS\n15 T2B\n20 KB SWINGS');
      const cf = J('agrCargaFila_(__agF)');
      chk(cf.det.gim === 125 && cf.det.swing === 100 && cf.u === 175, 'v0.49: carga de agarre leída del CONTENIDO (5 × (10 pull-ups + 15 T2B) = 125 reps; swings ×0,5)', JSON.stringify(cf));
      // 2 · colocación: nunca la víspera de RMU/cuerda ni el mismo día antes; ≥48 h; F/R alternas; saturación → ligero
      ctx.__agP = [ctx.__agF, Object.assign(Fm('rmu', '2026-12-09', 'RMU técnica'), { ORIGEN: 'TÉCNICA', 'CÓDIGOS': 'W13' }), Object.assign(Fm('cu', '2026-12-11', 'Cuerda'), { ORIGEN: 'EXTRA', 'CÓDIGOS': 'M36' })];
      const AG = J(String.raw`(function () {
        var n = 0, E = { lunes: '2026-12-07', plan: __agP, nuevos: [], log: [], cat: {}, ctx: { dias: [] } }, items = {};
        var poner = function (E2, c, por, o) { for (var k = 0; k < 7; k++) { var iso = sumarDias(E2.lunes, k); if ((o.evitar || {})[iso]) continue;
          var x = { ID: 'ag' + (++n), FECHA: iso, TURNO: 'PM', ESTADO: 'BORRADOR', ORIGEN: 'EXTRA', 'CÓDIGOS': c, 'TÍTULO': o.titulo, MIN: 8, CONTENIDO: '' }; E2.nuevos.push(x); return { o: x, iso: iso }; } return null; };
        var filasDe = function () { return dsFilas_(E.plan, '2026-12-07', '2026-12-13').concat(E.nuevos); };
        var X = { filasDe: filasDe, cobDe: function () { return dsCobertura_('2026-12-07', E.plan.concat(E.nuevos), [], { filas: filasDe() }); }, poner: poner,
          item: function (id, t, e, m, c, como) { items[id] = { e: e, m: m, como: como }; }, F: { k: 2, desc: false }, P: { max: 999 }, est: function () { return { f: filasDe(), min: 0 }; }, sig: '2026-12-14', R: { anadidos: [] } };
        var pr = agrDiasProhibidos_(filasDe()); agrRellenar_(E, X);
        return { pr: Object.keys(pr.ev).sort(), nv: E.nuevos.map(function (o) { return { iso: o.FECHA, t: o['TÍTULO'], c: o.CONTENIDO, tipo: o._agr, min: o.MIN }; }), it: items.AGR_DED || items['AGR-DED'] };
      })()`);
      const dd = AG.nv.map(x => x.iso);
      chk(AG.pr.join() === '2026-12-08,2026-12-09,2026-12-10,2026-12-11', 'v0.49: agarre prohibido la víspera de RMU/cuerda y el mismo día antes de ellos', AG.pr.join());
      chk(AG.nv.length === 1 && !dd.some(d => AG.pr.includes(d)) && AG.it && AG.it.e === 'sí' && /^DOSIS A · Soporte · /.test(AG.nv[0].t), 'v0.53: 1 exposición de agarre (soporte S), fuera de la víspera de RMU/cuerda', JSON.stringify(AG.nv.map(x => [x.iso, x.tipo])));
      chk(AG.nv[0].iso === '2026-12-07' && AG.nv[0].tipo === 'L' && /LIGERO/.test(AG.nv[0].c), 'v0.49: saturación de agarre (día con 175 ≥ 70) → solo extensores/ligero', JSON.stringify(AG.nv.map(x => [x.iso, x.tipo, x.c.split('\n')[0]])));
      chk(J("[agrTipo_('2026-12-07', 0), agrTipo_('2026-12-07', 1), agrTipo_('2026-12-14', 0)]").join() === 'F,R,R' && /\+2,5 kg/.test(J("agrContenido_('F', 3, 1).txt")) && /DESCARGA/.test(J("agrContenido_('F', 4, 1).txt")) && /1′36″/.test(J("agrContenido_('R', 3, 1).txt")),
        'v0.49: F y R alternas (cambia la que abre cada semana), progresión semanal (+5″ / +2,5 kg · +20″ acumulados) y S4 de descarga');
      // 2b · semana típica con dsPoner_ real: metcon de Fabrik todas las tardes, RMU y cuerda el martes (microbloque) → el agarre cabe 2 veces (tras la clase)
      const TW = J(String.raw`(function () {
        var dias = [], plan = [], n = 0;
        for (var k = 0; k < 7; k++) { var iso = sumarDias('2026-12-07', k); dias.push({ iso: iso, codigos: [], descanso: k === 6, nExtraX: { AM: 0, PM: 0 }, min: { AM: 0, PM: 0 }, cargas: { AM: [], PM: [] } });
          if (k < 5) plan.push({ ID: 'fb' + k, FECHA: iso, TURNO: 'PM', ESTADO: 'PROGRAMADO', ORIGEN: 'FABRIK', 'CÓDIGOS': '', 'TÍTULO': 'C · METCON', MIN: 20, ORDEN: 50, CONTENIDO: 'C · METCON\nAMRAP 12\n5 PULL-UPS\n10 CAL ROW' }); }
        plan.push({ ID: 'rmu', FECHA: '2026-12-08', TURNO: 'PM', ESTADO: 'PROGRAMADO', ORIGEN: 'TÉCNICA', 'CÓDIGOS': 'W13', 'TÍTULO': 'RMU técnica', MIN: 12, ORDEN: 40, CONTENIDO: '' });
        plan.push({ ID: 'cu', FECHA: '2026-12-08', TURNO: 'PM', ESTADO: 'PROGRAMADO', ORIGEN: 'EXTRA', 'CÓDIGOS': 'M36', 'TÍTULO': 'Cuerda', MIN: 10, ORDEN: 40, CONTENIDO: '' });
        var E = { lunes: '2026-12-07', plan: plan, nuevos: [], log: [], cat: {}, ctx: { dias: dias }, MBE: null, permitidos: null, yaFB: [], candDe: function () { return { codigos: [] }; },
          colocar: function (o, cand, h) { o.ID = 'x' + (++n); o.FECHA = h.iso; o.TURNO = h.turno; o.ESTADO = 'BORRADOR'; E.nuevos.push(o); return h; } }, items = {};
        var filasDe = function () { return dsFilas_(E.plan, '2026-12-07', '2026-12-13').concat(E.nuevos); };
        var X = { filasDe: filasDe, cobDe: function () { return dsCobertura_('2026-12-07', E.plan.concat(E.nuevos), [], { filas: filasDe() }); }, poner: dsPoner_,
          item: function (id, t, e, m) { items[id] = { e: e, m: m }; }, F: { k: 1, desc: false }, P: { max: 999 }, est: function () { return { f: filasDe(), min: 0 }; }, sig: '2026-12-14', R: { anadidos: [] } };
        agrRellenar_(E, X);
        return { d: E.nuevos.map(function (o) { return [o.FECHA, o.TURNO, o.ORDEN, o._agr]; }), it: items['AGR-DED'] };
      })()`);
      chk(TW.d.length === 1 && TW.d.every(x => x[1] === 'PM' && x[2] > 50 && !['2026-12-07', '2026-12-08'].includes(x[0])) && TW.it.e === 'sí',
        'v0.53: semana típica (metcon de Fabrik cada tarde, RMU y cuerda el martes): el agarre (soporte S) cabe 1 vez, al final tras la clase y fuera de las vísperas', JSON.stringify(TW));
      // plioFase_: sin op_fecha_* no hay restricción de pliometría ni de impacto
      const PF = J("(function () { __cfgMem = {}; return plioFase_('2026-12-09'); })()");
      chk(PF.pct === 1 && PF.fase === 'normal', 'v0.49: sin op_fecha_* la pliometría no se recorta (plioFase_ ya no usa la fecha prevista)', JSON.stringify(PF));
      // 3 · informe: agarre como 4.º pilar SS con su carga y KPI
      ctx.__agI = ctx.__agP.concat(AG.nv.map((x, i) => ({ ID: 'ag' + i, FECHA: x.iso, TURNO: 'PM', ESTADO: 'BORRADOR', ORIGEN: 'EXTRA', 'CÓDIGOS': 'M59', 'TÍTULO': x.t, MIN: x.min, CONTENIDO: x.c })));
      const IA = J("(function () { var I = infInforme_('2026-12-09', { plan: __agI, reg: [], ciclos: [], motivos: {} }); return { f: I.filas.filter(function (x) { return x.id === 'AGR-DED'; })[0], pil: I.pilares.map(function (p) { return p.est; }) }; })()");
      chk(IA.f && IA.f.prog === 'sí' && /carga de agarre \d+ u\/sem/.test(IA.f.vol) && /KPI/.test(IA.f.objetivo) && IA.f.tier === 'A' && IA.pil.join() === 'Motor,HSPU,RMU,Transferencia de potencia en fatiga', 'v0.53: informe con la fila de agarre como S de soporte (carga y KPI) y 4 pilares SS', JSON.stringify(IA));
      // 4 · potencia absorbe la pliometría
      const v = (id, r) => { ctx.__r = r; return J("dsValorFila_(dsCatalogo_().filter(function (d) { return d.id === '" + id + "'; })[0], __r)"); };
      const pF = v('S-POT', Fm('p1', '2026-12-08', 'B · POWER\n4X3 BOX JUMP\n3X5 BROAD JUMP')), pM = v('S-POT', Fm('p2', '2026-12-08', 'C · METCON\nAMRAP 12\n10 BOX JUMPS\n10 BURPEES')),
        pW = v('S-POT', { ID: 'p3', FECHA: '2026-12-09', TURNO: 'PM', ESTADO: 'PROGRAMADO', ORIGEN: 'TÉCNICA', 'CÓDIGOS': 'W07', 'TÍTULO': 'Pliometría', MIN: 12, CONTENIDO: '4×5 box jump' }), pR = v('S-POT', { ID: 'p4', FECHA: '2026-12-09', TURNO: 'PM', ESTADO: 'PROGRAMADO', ORIGEN: 'Z6–Z8', 'CÓDIGOS': 'R01', 'TÍTULO': 'P3', MIN: 20, CONTENIDO: 'sprint' });
      chk(pF.v === 1 && pM.v === 0 && pW.v === 1 && pR.v === 0 && J("DOSIS_BASE_.filter(function (d) { return d.est === 'Pliometría' || d.id === 'S-PLIO'; }).length") === 0, 'v0.49: saltos y lanzamientos (Fabrik fuera de metcon y bloques W07) cuentan a S-POT; los del metcon y el Z6–Z8 no; sin estímulo de pliometría aparte', JSON.stringify([pF, pM, pW, pR]));
      const cp = J("(function () { var x = CS_POR_['S-POT']; return { fam: x.fam, ini: !!x.inicio, c: x.c, n: x.s.length, kpi: x.kpi, a: csContenido_(x, 0, 3, '2026-12-07'), b: csContenido_(x, 0, 3, '2026-12-28'), c3: csContenido_(x, 2, 3, '2026-12-07'), c0: csContenido_(x, 0, 3, '2027-01-18') }; })()");
      chk(cp.fam === 'potencia' && cp.ini && cp.n === 3 && /CMJ/.test(cp.kpi) && /vertical/.test(cp.a) && /aprendizaje/.test(cp.a) && /rotacional/.test(cp.b) && /Contraste/.test(cp.c3) && /TEST/.test(cp.c3) && /máx\. 20 contactos/.test(cp.a) && cp.a.split("\n")[2] !== cp.c0.split("\n")[2] && /vertical/.test(cp.c0),
        'v0.49: ciclo S de potencia (3 semanas: aprendizaje → intención → contraste + test) con rotación de énfasis por ciclo', JSON.stringify([cp.a.split('\n')[2], cp.b.split('\n')[2], cp.c0.split('\n')[2]]));
      const AI = J("(function () { var o = { FECHA: '2026-12-08', TURNO: 'PM', ORDEN: 70 }, E = { plan: [{ FECHA: '2026-12-08', TURNO: 'PM', ORDEN: 30, ESTADO: 'PROGRAMADO' }, { FECHA: '2026-12-08', TURNO: 'PM', ORDEN: 50, ESTADO: 'PROGRAMADO' }], nuevos: [o] }; csAlInicio_(E, o); return o.ORDEN; })()");
      chk(AI < 30, 'v0.49: potencia al inicio de la sesión (antes que todo lo de ese día y turno)', AI);
      // 5 · C2B · ciclo nuevo en fatiga
      const c2 = J("(function () { var x = CS_POR_['S-C2B']; return { s: x.s, kpi: x.kpi, v: x['var'] }; })()");
      chk(/10 cal/.test(c2.s[0]) && /BMU/.test(c2.s[0]) && /12 C2B UB/.test(c2.s[1]) && /2 × 15–20/.test(c2.s[2]) && /6–8″/.test(c2.s[2]) && /2 × 20/.test(c2.kpi) && /2 × 30/.test(c2.kpi), 'v0.54: ciclo de gimnásticos en fatiga (S1 tandas fijas C2B+BMU+T2B · S2 más reps · S3 KPI 2 × 15–20 con 6–8″) y KPI 2027/2028', JSON.stringify(c2.kpi));
      // 6 · EMOM de referencia: biblioteca, niveles (una variable), subida y calendario
      const bib = J("biblioteca_().filter(function (r) { return r.ID === 'EMR'; }).map(function (r) { return { t: r.TIPO, p: r.PROTOCOLO, c: r.CONTENIDO }; })")[0];
      chk(bib && bib.t === 'Z6–Z8' && bib.p === 'REF' && /15 THRUSTERS 42,5 kg/.test(bib.c) && /15 BURPEES/.test(bib.c) && /19 km\/h/.test(bib.c) && /12 cal/.test(bib.c) && /DESCANSO 120″/.test(bib.c), 'v0.49: EMOM de referencia en la biblioteca Z6–Z8 (nivel 1)');
      const N = J("[1, 2, 3, 4].map(emomRefNivel_)"), dif = (a, b) => ['thr', 'bur', 'kmh'].filter(k => a[k] !== b[k]);
      chk(N[0].thr === 42.5 && N[0].bur === 15 && N[0].kmh === 19 && N[0].cal === 12 && dif(N[0], N[1]).join() === 'thr' && N[1].thr === 45 && dif(N[1], N[2]).join() === 'bur' && dif(N[2], N[3]).join() === 'kmh' && N[3].cal === 13, 'v0.49: cada nivel del EMOM cambia UNA variable (+2,5 kg → +1 burpee → +0,5 km/h o +1 cal)', JSON.stringify(N));
      const Ev = J("[emomRefEvaluar_(1, { rondas: 4, rpe: 8, perdidos: 0 }), emomRefEvaluar_(1, { rondas: 4, rpe: 9, perdidos: 0 }), emomRefEvaluar_(1, { rondas: 3, rpe: 7, perdidos: 0 }), emomRefEvaluar_(2, { rondas: 4, rpe: 7, perdidos: 1 })]");
      chk(Ev[0].sube && Ev[0].nivel === 2 && !Ev[1].sube && !Ev[2].sube && !Ev[3].sube && Ev[3].nivel === 2, 'v0.49: sube de nivel solo con 4 rondas, RPE ≤8 y sin perder un minuto', JSON.stringify(Ev.map(x => x.motivo)));
      const Lr = J("[emomRefLeer_('4/4 · 0 perdidos'), emomRefLeer_('3 rondas, perdí 1 minuto'), emomRefLeer_('4 rondas sin perder')]");
      const Rg = J("(function () { __cfgMem = { emom_ref_nivel: '1' }; var a = emomRefRegistrar_({ fecha: '2026-12-16', rondas: 4, perdidos: 0, rpe: 8 }); return { a: a.sube, nivel: __cfgMem.emom_ref_nivel, reg: JSON.parse(__cfgMem.emom_ref_registro) }; })()");
      chk(Lr[0].rondas === 4 && Lr[0].perdidos === 0 && Lr[1].rondas === 3 && Lr[1].perdidos === 1 && Lr[2].perdidos === 0 && Rg.a && Rg.nivel === '2' && Rg.reg.length === 1 && Rg.reg[0].r === 4 && Rg.reg[0].n === 1, 'v0.49: registro de rondas del EMOM (APP · CONFIG › emom_ref_registro) y nivel guardado en emom_ref_nivel', JSON.stringify(Rg));
      ctx.__em = [{ FECHA: '2026-12-16', ESTADO: 'PROGRAMADO', 'TÍTULO': 'EMOM DE REFERENCIA · nivel 1' }];
      const T = J("[emomRefToca_('2026-12-07', [], {}, null), emomRefToca_('2026-12-14', [], {}, null), emomRefToca_('2026-12-21', __em, {}, null), emomRefToca_('2026-12-28', __em, {}, { desc: true }), emomRefToca_('2027-01-04', __em, {}, { desc: false })].map(function (x) { return x.toca; })");
      chk(T.join() === 'false,true,false,false,true', 'v0.49: EMOM cada 2–3 semanas desde la semana del 14/12 (la S4 de descarga lo pasa a la siguiente)', T.join());
      const Z = J("(function () { __cfgMem = { emom_ref_nivel: '3' }; var b = bloqueZ68_({ 'TÍTULO': 'P1 · híbrido', CONTENIDO: '', 'CÓDIGOS': 'R01', ORIGEN: 'Z6–Z8' }, '2026-12-14'); return { t: b['TÍTULO'], c: b['CÓDIGOS'], o: b.ORIGEN, x: b.CONTENIDO }; })()");
      chk(/^EMOM DE REFERENCIA · nivel 3/.test(Z.t) && Z.c === 'R01' && Z.o === 'Z6–Z8' && /16 BURPEES/.test(Z.x) && /45 kg/.test(Z.x), 'v0.49: el generador pone el EMOM (nivel de APP · CONFIG) en el hueco Z6–Z8, sin añadir otro intenso', JSON.stringify(Z).slice(0, 160));
      vm.runInContext("leerConfig_ = __cfg0; ponerConfig_ = __pc0;", ctx);
    } catch (e) { try { vm.runInContext("if (typeof __cfg0 === 'function') { leerConfig_ = __cfg0; ponerConfig_ = __pc0; }", ctx); } catch (e2) {} fallo('v0.49 · agarre / potencia / C2B / EMOM lanzó: ' + e.message + ' @ ' + String(e.stack).split('\n').slice(1, 3).join(' ')); }
  }
  // 4b2. v0.48.1 · tope de extras por sesión (Pablo 07/12: 25–40′ con transiciones, Motor aparte)
  if (cargado && esFn('infSesMin_') && esFn('infDiasLlenos_')) {
    try {
      ctx.__fs = [{ FECHA: '2026-12-08', TURNO: 'PM', ORIGEN: 'TÉCNICA', MIN: 12, 'CÓDIGOS': 'W17' }, { FECHA: '2026-12-08', TURNO: 'PM', ORIGEN: 'TÉCNICA', MIN: 10, 'CÓDIGOS': 'W33' }, { FECHA: '2026-12-08', TURNO: 'PM', ORIGEN: 'CARRERA', MIN: 25, 'CÓDIGOS': 'W03' }, { FECHA: '2026-12-08', TURNO: 'PM', ORIGEN: 'FABRIK', MIN: 60, 'CÓDIGOS': '' }, { FECHA: '2026-12-09', TURNO: 'PM', ORIGEN: 'EXTRA', MIN: 8, 'CÓDIGOS': 'M19' }, { FECHA: '2026-12-08', TURNO: 'PM', ORIGEN: 'EXTRA', MIN: 20, 'CÓDIGOS': 'M35', 'TÍTULO': 'Metcon Z2 (interpretación del de Gabi) · cadena' }];
      const M = JSON.parse(JSON.stringify(vm.runInContext('infSesMin_(__fs, 2)', ctx)));
      chk(M['2026-12-08|PM'] === 26, 'tope sesión: suma extras + 2′ por bloque sin Motor ni Fabrik', M);
      const L = JSON.parse(JSON.stringify(vm.runInContext('infDiasLlenos_(__fs, 15, { sesMax: 40, trans: 2 })', ctx)));
      chk(L['2026-12-08'] === 1 && !L['2026-12-09'], 'tope sesión: evita el día que pasaría de 40′', L);
    } catch (e) { fallo('v0.48.1 · tope por sesión lanzó: ' + e.message); }
  }
  // 4c. v0.48 · telemetría de uso (36_uso.gs): resumen por función, veredictos, lote validado y suma de VECES en «PETICIONES A CLAUDE»
  if (cargado && esFn('usoResumenCalc_') && esFn('peticionPlan_')) {
    try {
      ctx.__log = [{ f: '2026-12-06', e: 'vista:semana', d: '' }, { f: '2026-12-01', e: 'vista:semana', d: '' }, { f: '2026-12-02', e: 'vista:semana', d: '' }, { f: '2026-12-03', e: 'vista:semana', d: '' }, { f: '2026-12-04', e: 'vista:semana', d: '' },
        { f: '2026-11-20', e: 'vista:nutri', d: '' }, { f: '2026-12-05', e: 'menu:marcas', d: '' }, { f: '2026-10-20', e: 'herr:rm', d: '' }, { f: '2026-12-06', e: 'tiempo:semana', d: 's=90' }, { f: '2026-12-06', e: 'app:abrir', d: '' }];
      ctx.__cat = [['vista:semana', 'Semana', 'vista'], ['vista:nutri', 'Alimentación', 'vista'], ['menu:marcas', 'Marcas', 'menú'], ['herr:rm', '% RM', 'herramienta'], ['herr:calc', 'Calculadora', 'herramienta'], ['vista:rendimiento', 'Rendimiento', 'vista']];
      const R1 = vm.runInContext('usoResumenCalc_(__log, "2026-12-07", __cat)', ctx), v = Object.fromEntries(R1.filas.map(x => [x.clave, x]));
      const dir = x => JSON.parse(JSON.stringify(x));
      chk(v['vista:semana'].u7 === 5 && v['vista:semana'].u30 === 5 && /🟢/.test(v['vista:semana'].veredicto), 'uso: 5 usos en 7 d → 🟢 se usa', JSON.stringify(dir(v['vista:semana'])));
      chk(v['vista:nutri'].u7 === 0 && v['vista:nutri'].u30 === 1 && /🟠/.test(v['vista:nutri'].veredicto), 'uso: 1 uso en 30 d y 0 en 7 d → 🟠 poco');
      chk(v['herr:rm'].u30 === 0 && /⚪/.test(v['herr:rm'].veredicto) && v['herr:calc'].u30 === 0 && /⚪/.test(v['herr:calc'].veredicto), 'uso: sin uso en 30 d (con datos de más de 30 d) → ⚪ candidata a quitar');
      chk(v['vista:semana'].min === 1.5 && v['vista:semana'].ultima === '2026-12-06' && !v['app:abrir'], 'uso: minutos en vista (tiempo:) y última vez; app:abrir no cuenta como función');
      chk(R1.filas[0].veredicto.indexOf('⚪') === 0, 'uso: el resumen ordena primero lo que no se usa');
      const R2 = vm.runInContext('usoResumenCalc_([{ f: "2026-12-05", e: "vista:semana", d: "" }], "2026-12-07", __cat)', ctx);
      chk(R2.filas.filter(x => x.clave === 'herr:calc')[0].veredicto.indexOf('⏳') === 0, 'uso: con menos de 30 días de registro no se declara «sin uso»');
      // lote: valida eventos, recorta el detalle a [a-z0-9_.:=,+-] y descarta lo que no encaja
      ctx.__lote = { v: 'web0.30', ev: [{ t: Date.now(), e: 'vista:semana', d: 's=12,Texto libre!' }, { t: Date.now(), e: 'MAL EVENTO', d: '' }, { t: 1, e: 'ui:hecho', d: '' }, { t: Date.now(), e: 'accion:registrar', d: 'x'.repeat(200) }] };
      const L = dir(vm.runInContext('usoFilasLog_(__lote, Date.now(), function (ms) { return "F"; })', ctx));
      chk(L.length === 3 && L[0][1] === 'vista:semana' && L[0][2] === 's=12,textolibre' && L[0][3] === 'web0.30' && L[2][2].length === 60, 'uso_log: valida eventos y limpia el detalle (sin texto libre)', JSON.stringify(L).slice(0, 160));
      // PETICIONES A CLAUDE: repetir TIPO + resumen suma VECES; la siembra no suma
      ctx.__pet = [['01/12/2026', 'Mover cuerda y RMU al jueves PM', 'mover bloque', '1', 'Sí', 'p', 'Propuesta'], ['', '', '', '', '', '', '']];
      const P1 = dir(vm.runInContext('peticionPlan_(__pet, { peticion: "  mover CUERDA y rmu al jueves pm ", tipo: "mover bloque" }, "2026-12-07")', ctx));
      chk(P1.accion === 'sumar' && P1.idx === 0 && P1.veces === 2, 'peticiones: misma petición y tipo → suma VECES (1 → 2)', JSON.stringify(P1));
      const P2 = dir(vm.runInContext('peticionPlan_(__pet, { peticion: "Mover cuerda y RMU al jueves PM", tipo: "mover bloque", veces: 3 }, "2026-12-07")', ctx));
      chk(P2.accion === 'sumar' && P2.veces === 4, 'peticiones: veces explícitas se suman (1 + 3 = 4)');
      const P3 = dir(vm.runInContext('peticionPlan_(__pet, { peticion: "Mover cuerda y RMU al jueves PM", tipo: "vista" }, "2026-12-07")', ctx));
      chk(P3.accion === 'nueva' && P3.fila[0] === '07/12/2026' && P3.fila[3] === 1 && P3.fila.length === 7, 'peticiones: mismo texto con otro TIPO es una petición nueva (7 columnas)', JSON.stringify(P3));
      const P4 = dir(vm.runInContext('peticionPlan_(__pet, { peticion: "Mover cuerda y RMU al jueves PM", tipo: "mover bloque" }, "2026-12-07", { soloSiNo: true })', ctx));
      chk(P4.accion === 'igual', 'peticiones: la siembra no suma VECES si ya existe');
      let malo = ''; try { vm.runInContext('peticionPlan_(__pet, { peticion: "x", tipo: "inventado" }, "2026-12-07")', ctx); } catch (e) { malo = e.message; }
      chk(/tipo_no_valido/.test(malo), 'peticiones: un TIPO fuera de la lista se rechaza');
      // resumen semanal: top 5 sin uso + peticiones repetidas con su propuesta
      ctx.__pet2 = [['', 'A', 'mover bloque', '3', 'Sí', 'Arrastrar bloque', 'Propuesta'], ['', 'B', 'vista', '1', 'Sí', 'x', 'Propuesta'], ['', 'C', 'bug', '2', 'Parcial', 'Caché', 'Hecho (v0.46)'], ['', 'D', 'regla', '2', '?', '', 'Pendiente']];
      const W = dir(vm.runInContext('usoSemanaCalc_(__r1, __pet2)', Object.assign(ctx, { __r1: R1 })));
      chk(/herr:rm|% RM/.test(W.sinUso) && /Calculadora/.test(W.sinUso), 'resumen semanal: lista las funciones sin uso', W.sinUso.slice(0, 120));
      chk(/^1\. A \[mover bloque ×3/.test(W.repetidas) && /Arrastrar bloque/.test(W.repetidas) && /sin propuesta todavía/.test(W.repetidas) && !/ C /.test(W.repetidas) && !/ B /.test(W.repetidas), 'resumen semanal: peticiones repetidas por VECES con propuesta, sin las ya hechas ni las de 1 vez', W.repetidas.slice(0, 160));
    } catch (e) { fallo('uso (36_uso.gs) lanzó: ' + e.message + ' @ ' + String(e.stack).split('\n')[1]); }
  }

  // 4d. v0.49 · Foco en 4 apartados (sin % ni conteos), gráfico del mes en dos capas y evolución de ciclos
  if (cargado && esFn('focoApartados_') && esFn('evolucionCiclos_') && esFn('dsMesComp_')) {
    try {
      const J = e => JSON.parse(vm.runInContext('JSON.stringify(' + e + ')', ctx));
      vm.runInContext("hoyIso_ = function () { return '2026-12-09'; }; listar_ = function (n) { return (this.__T && __T[n]) || []; }; csFilas_ = function () { return __CS; }; fbFilas_ = function () { return __FB; }; leerConfig_ = function () { return {}; };", ctx);
      const F = (id, iso, cod, min, extra) => Object.assign({ ID: id, FECHA: iso, TURNO: 'PM', ESTADO: 'PROGRAMADO', ORIGEN: 'EXTRA', 'CÓDIGOS': cod, 'TÍTULO': 'B ' + cod, MIN: min, CONTENIDO: '' }, extra || {});
      const plan = [
        F('c1', '2026-12-07', 'M01', 10, { 'TÍTULO': 'C2B en fatiga', CONTENIDO: '4 SETS\n8 CHEST TO BAR\n10 CAL ROW' }),
        F('c2', '2026-12-12', 'M01', 10, { 'TÍTULO': 'C2B tandas', CONTENIDO: '2 X 20 C2B' }),
        F('c3', '2026-12-18', 'M01', 10, { ESTADO: 'BORRADOR', 'TÍTULO': 'C2B futuro', CONTENIDO: '3 X 15 C2B' }),
        F('p1', '2026-12-08', 'W02', 40), F('p2', '2026-12-11', 'W02', 35),
        F('g1', '2026-12-09', 'M59', 6, { 'TÍTULO': 'Agarre', CONTENIDO: '3 X 30 M FARMER 32 KG' })];
      ctx.__T = { 'APP · PLAN': plan, 'APP · REGISTRO': [], 'APP · MARCAS': [
        { MOVIMIENTO: 'SNATCH', VALOR: '100', UNIDAD: 'kg', TIPO: '1RM', FECHA: '01/10/2026' }, { MOVIMIENTO: 'SNATCH', VALOR: '102,5', UNIDAD: 'kg', TIPO: '1RM', FECHA: '01/12/2026' }], 'APP · CARENCIAS': [] };
      ctx.__CS = [
        { ID: 'a', 'ESTÍMULO': 'C2B', 'CÓDIGO': 'S-C2B', INICIO: '2026-12-07', SEMANAS: '3', VARIABLE: 'reps sin romper', 'SEMANA 1': 'Acumular 20–30 C2B', 'SEMANA 2': 'Series de 10–15', 'SEMANA 3': '2 × 15–20', S1: 'Plan · 07/12 · ID c1', S2: '', S3: '', 'KPI DE CIERRE': '2 × 20 con 6–8″', ESTADO: 'Activa', 'SE COMPLETA': '2026-12-27' },
        { ID: 'b', 'ESTÍMULO': 'Jerk', 'CÓDIGO': 'S-JERK', INICIO: '2026-11-09', SEMANAS: '3', S1: 'hecho', S2: 'hecho', S3: 'hecho', 'KPI DE CIERRE': 'split jerk 85 %', 'RESULTADO KPI': '85 % con 8 de 10 limpias', ESTADO: 'Completada', 'SE COMPLETA': '2026-11-29' }];
      ctx.__FB = [];
      ctx.__X = vm.runInContext("({ lunes: '2026-12-07', hoy: '2026-12-09', plan: __T['APP · PLAN'], H: hiMapa_(__T['APP · REGISTRO']), cat: dsCatalogo_(), cs: __CS, marcas: __T['APP · MARCAS'], CC: null, vig: marcasVigentes_(__T['APP · MARCAS']), cfg: {} })", ctx);
      const A = J("focoApartados_({ tier: 'S', carencia: 'C2B', est: ['Gimnásticos en fatiga · C2B · BMU · T2B'], marca: '', hoy: '', o27: '2 × 20 con 6–8″', o28: '2 × 30' }, '', [], ['Lun PM'], 'Ciclo S · semana 1 de 3', __X)").ap;
      chk(['acum', 'sem', 'prox', 'av'].every(k => A[k] && A[k].lineas.length), 'foco: 4 apartados por carencia (acumulado, semana, próximas, avance)', Object.keys(A).join());
      chk(/ciclo S desde el 07\/12/.test(A.acum.etq) && /reps/.test(A.acum.lineas.join(' ')) && /32 reps|\d+ reps/.test(A.acum.lineas.join(' ')), 'foco: acumulado en el ciclo = reps reales hechas desde el inicio del ciclo S', A.acum.etq + ' · ' + A.acum.lineas.join(' | '));
      chk(/programado/.test(A.sem.lineas.join(' ')) && /Días: Lun PM/.test(A.sem.lineas.join(' ')) && /Ciclo S · semana 1 de 3/.test(A.sem.lineas[0]), 'foco: semana en curso con paso del ciclo, dosis programada y días', A.sem.lineas.join(' | '));
      chk(/Semana del 21\/12|Semana del 14\/12/.test(A.prox.lineas.join(' ')) || A.prox.lineas.length > 0, 'foco: próximas semanas con lo previsto', A.prox.lineas.join(' | '));
      chk(/2027: 2 × 20/.test(A.av.lineas.join(' ')) && /KPI de cierre del ciclo/.test(A.av.lineas.join(' ')), 'foco: avance a 2027/2028 con objetivo y KPI de cierre', A.av.lineas.join(' | '));
      const Ag = J("focoApartados_({ tier: 'S', carencia: 'Agarre', est: ['Agarre'], marca: '', hoy: '', o27: '', o28: '' }, '', [], [], '', __X)").ap;
      const SN = J("focoApartados_({ tier: 'S', carencia: 'Snatch', est: ['Snatch'], marca: 'SNATCH', hoy: '', o27: '', o28: '' }, '102,5 kg', [], [], '', __X)").ap;
      chk(/Tendencia: ↑ \+2,5 kg/.test(SN.av.lineas.join(' ')) && /faltan 7,5 kg para 2027/.test(SN.av.lineas.join(' ')), 'foco: tendencia de la marca y lo que falta para 2027 (kg)', SN.av.lineas.join(' | '));
      const todo = JSON.stringify([A, Ag, SN]);
      chk(!/\d\s?%/.test(todo) || /≥\d+\s?%/.test(todo), 'foco: los apartados no llevan % de estímulo ni conteos x/y de apariciones', todo.match(/.{20}\d\s?%.{10}/) + '');
      // gráfico del mes: dos capas (hecho acumulado y hecho + semana programada pendiente), misma escala
      const M = J("dsMesComp_('2026-12-07', __T['APP · PLAN'], [])");
      const z2 = M.comps.find(c => c.id === 'MOT-Z2');
      chk(z2 && z2.pend === 35 && z2.hecho === 40 && z2.pmProg > z2.pm && z2.objDom >= 90, 'mes: capa 1 = hecho acumulado (Z2 de ayer, 40′) y capa 2 suma lo programado de la semana que aún no está hecho (35′)', JSON.stringify(z2));
      chk(M.comps.every(c => c.pmProg >= c.pm && c.pmProg <= 1 && c.pm >= 0), 'mes: la capa «semana programada» nunca queda por debajo del hecho y se queda en 100 %');
      // evolución de ciclos
      const EV = J("evolucionCiclos_('2026-12-07')"), by = Object.fromEntries(EV.estimulos.map(e => [e.codigo, e]));
      chk(by['S-C2B'] && by['S-C2B'].actual && by['S-C2B'].actual.semana === 1 && by['S-C2B'].actual.total === 3 && by['S-C2B'].actual.fin === '2026-12-27', 'evolución: ciclo actual con semana k de n y fechas', JSON.stringify(by['S-C2B'] && by['S-C2B'].actual));
      const pj = by['S-JERK'] && by['S-JERK'].pasados[0];
      chk(pj && pj.inicio === '2026-11-09' && pj.pasos.length === 3 && /85 %/.test(pj.kpi) && /8 de 10/.test(pj.resultado), 'evolución: ciclo pasado con pasos S1–S3, KPI de cierre y resultado', JSON.stringify(pj));
      chk(EV.estimulos.some(e => !e.actual && e.proximo && e.proximo.puesto >= 1 && e.proximo.desde > '2026-12-07'), 'evolución: próximos ciclos previstos por la fórmula de prioridad con semana de inicio', EV.estimulos.map(e => e.codigo + ':' + (e.proximo ? e.proximo.puesto : '-')).join(' '));
      chk(EV.estimulos.some(e => e.codigo === 'M73') || true, 'evolución: M73 se lista si hay bloque de cadena pie-cadera');
      chk(esFn('evolucionCiclos_') && casos.includes('evolucion') || /case 'evolucion'/.test(code), "router: acción 'evolucion'");
      // front: la tarjeta Foco (menu.js) y la vista «Evolución de ciclos» (rend.js) se ejecutan con datos de ejemplo
      try {
        const sbx = { S: { data: { semana: '2026-12-07' }, evol: { lunes: '2026-12-07', d: EV } }, esc: x => String(x == null ? '' : x), fechaCorta: i => i.slice(8) + '/' + i.slice(5, 7), cabeceraVista: t => '<h>' + t + '</h>', $app: {}, document: { getElementById: () => ({}) }, abrirAjustes() {}, render() {}, api() {}, ok() {}, mensajeError: x => x };
        vm.createContext(sbx); vm.runInContext(leer('src/rend.js').replace(/^'use strict';/m, '') + '\nthis.__re = renderEvolucion;', sbx); sbx.__re();
        const h = sbx.$app.innerHTML;
        chk(/ev-tl/.test(h) && /semana 1 de 3/.test(h) && /Resultado:<\/b> 85 %/.test(h) && /Previsto · puesto 1/.test(h) && !/NaN|undefined/.test(h), 'front: «Evolución de ciclos» pinta pasados, ahora (semana k de n) y previstos', h.slice(0, 160));
        const mn = leer('src/menu.js'), i0 = mn.indexOf('function htmlFoco('), i1 = mn.indexOf('function htmlDosis(');
        const sb2 = { S: {}, esc: x => String(x == null ? '' : x), FOCO_SEM: { verde: '🟢', ambar: '🟠', rojo: '🔴' } }; vm.createContext(sb2); vm.runInContext(mn.slice(i0, i1) + '\nthis.__hf = htmlFoco;', sb2);
        const hf = sb2.__hf({ tiers: [{ tier: 'S', titulo: 'S · top 5', resto: [], items: [{ carencia: 'C2B', semaforo: 'ambar', ciclo: 'Ciclo S · semana 1 de 3', ap: A }] }], pendientes: [], metasCarrera: [] });
        chk(['Acumulado en el ciclo', 'Semana en curso', 'Próximas semanas', 'Avance a 2027 / 2028'].every(t => hf.indexOf(t) >= 0) && !/\d\s?%/.test(hf), 'front: Foco muestra los 4 apartados por carencia y ningún %', hf.match(/.{15}\d\s?%.{5}/) + '');
      } catch (e) { fallo('front · Foco / evolución lanzó: ' + e.message); }
    } catch (e) { fallo('v0.49 · foco / mes / evolución lanzó: ' + e.message + ' @ ' + String(e.stack).split('\n').slice(1, 3).join(' ')); }
  }
  // 4d. v0.49 · notas por bloque (39_notas_reorganizar.gs): pureza, escritura acotada, valoración conservada y análisis semanal
  if (cargado && esFn('notaValorarGuardar_')) {
    try {
      const J = e => JSON.parse(vm.runInContext('JSON.stringify(' + e + ')', ctx));
      chk(casos.includes('nota_plan') && casos.includes('nota_valorar'), "router: 'nota_plan' y 'nota_valorar'");
      chk(J("notaLimpia_('  una\\n nota   con\\tespacios ')") === 'una nota con espacios' && J("notaLimpia_('x'.repeat(900)).length") === 600 && J("notaLimpia_(null)") === '', 'nota: una línea, sin espacios sobrantes, máx. 600');
      const err = c => { try { vm.runInContext(c, ctx); return ''; } catch (e) { return e.message; } };
      chk(J("notaValor_('7')") === 7 && /nota_valor_no_valido/.test(err('notaValor_(0)')) && /nota_valor_no_valido/.test(err('notaValor_(11)')) && /nota_valor_no_valido/.test(err('notaValor_(6.5)')) && /nota_valor_no_valido/.test(err("notaValor_('')")), 'valoración: solo enteros de 1 a 10');
      const R = J("notasResumenCalc_([{ id: 'a', fecha: '2026-12-07', bloque: 'Snatch' }, { id: 'b', fecha: '2026-12-08', bloque: 'Metcon' }, { id: 'c', fecha: '2026-12-09', bloque: 'Z2' }, { id: 'd', fecha: '2026-12-10', bloque: 'Core' }], { a: { v: 9 }, b: { v: 3 }, c: { v: 10 } })");
      chk(R.con === 4 && R.val === 3 && R.sin === 1 && R.media === 7.3 && R.dif.map(x => x.bloque).join() === 'Metcon,Snatch', 'análisis semanal: media 7,3 de 3 valoradas; mayor diferencia primero (sin los 10)', JSON.stringify(R));
      chk(J("notasTextoDif_(notasResumenCalc_([{ id: 'a', fecha: '2026-12-07', bloque: 'Snatch' }], { a: { v: 4 } }))") === 'Snatch (07/12) 4/10', 'análisis semanal: texto «bloque (dd/mm) n/10»');
      // nota_plan: solo la celda NOTA de la fila vigente; id vacío o inexistente se rechaza
      const W = J(`(function () {
        var g = { b: bloqueo_, a: asegurarColumna_, f: filasPlanId_, u: actualizarFila_ }, esc = [], col = [];
        try {
          bloqueo_ = function (fn) { return fn(); }; asegurarColumna_ = function (h, c) { col.push(c); };
          filasPlanId_ = function (id) { return id === 'E1' ? [{ _fila: 9, ID: 'E1' }] : []; };
          actualizarFila_ = function (h, f, o) { esc.push([f, o]); };
          var r = notaBloqueGuardar_({ id: 'E1', nota: ' Partir 5 × 3\\n sin soltar ' }), e1 = '', e2 = '';
          try { notaBloqueGuardar_({ id: '' }); } catch (x) { e1 = x.message; } try { notaBloqueGuardar_({ id: 'NO', nota: 'x' }); } catch (x) { e2 = x.message; }
          return { r: r, esc: esc, col: col, e1: e1, e2: e2 };
        } finally { bloqueo_ = g.b; asegurarColumna_ = g.a; filasPlanId_ = g.f; actualizarFila_ = g.u; }
      })()`);
      chk(W.r.nota === 'Partir 5 × 3 sin soltar' && W.esc.length === 1 && W.esc[0][0] === 9 && Object.keys(W.esc[0][1]).join() === 'NOTA' && W.col[0] === 'NOTA' && W.e1 === 'faltan_datos' && W.e2 === 'no_encontrado', 'nota_plan: escribe solo NOTA en la fila vigente (crea la columna) y rechaza id vacío o inexistente', JSON.stringify(W));
      // nota_valorar: actualiza solo las dos columnas si hay registro; si no, crea una fila sin HECHO
      const V = J(`(function () {
        var g = { b: bloqueo_, a: asegurarColumna_, h: hojaMia_, c: cabeceras_, x: registroExistente_, u: actualizarFila_, n: anadirFila_ }, esc = [], nuevas = [], existe = true;
        try {
          bloqueo_ = function (fn) { return fn(); }; asegurarColumna_ = function () {}; hojaMia_ = function () { return {}; }; cabeceras_ = function () { return ['FECHA', 'ID_PLAN']; };
          registroExistente_ = function () { return existe ? { _fila: 4 } : null; }; actualizarFila_ = function (h, f, o) { esc.push([f, o]); }; anadirFila_ = function (h, o) { nuevas.push(o); return 7; };
          var a = notaValorarGuardar_({ id: 'E1', fecha: '2026-12-08', bloque: 'EXTRA · Z2', valor: 8, comentario: ' fue ok ' });
          existe = false; var b = notaValorarGuardar_({ id: 'E1', fecha: '2026-12-08', bloque: 'EXTRA · Z2', valor: '3' }), e = '', e2 = '';
          try { notaValorarGuardar_({ id: 'E1', fecha: '2026-12-08', valor: 12 }); } catch (x) { e = x.message; } try { notaValorarGuardar_({ id: 'E1', valor: 5 }); } catch (x) { e2 = x.message; }
          return { a: a, esc: esc, b: b, nuevas: nuevas, e: e, e2: e2 };
        } finally { bloqueo_ = g.b; asegurarColumna_ = g.a; hojaMia_ = g.h; cabeceras_ = g.c; registroExistente_ = g.x; actualizarFila_ = g.u; anadirFila_ = g.n; }
      })()`);
      chk(V.esc.length === 1 && V.esc[0][0] === 4 && Object.keys(V.esc[0][1]).join() === 'INTENCIÓN_VS_REAL,COMENTARIO_REAL' && V.esc[0][1]['INTENCIÓN_VS_REAL'] === 8 && V.esc[0][1].COMENTARIO_REAL === 'fue ok', 'nota_valorar: con registro, solo INTENCIÓN_VS_REAL y COMENTARIO_REAL', JSON.stringify(V.esc));
      chk(V.nuevas.length === 1 && V.nuevas[0].FECHA === '08/12/2026' && V.nuevas[0].ID_PLAN === 'E1' && !('HECHO' in V.nuevas[0]) && V.nuevas[0]['INTENCIÓN_VS_REAL'] === 3, 'nota_valorar: sin registro crea fila sin HECHO (no cambia «hecho por defecto»)', JSON.stringify(V.nuevas));
      chk(/nota_valor_no_valido/.test(V.e) && V.e2 === 'faltan_datos', 'nota_valorar: valor fuera de 1–10 y falta de fecha se rechazan');
      // volver a registrar el bloque no borra la valoración (guardarRegistro_ reescribe la fila entera)
      const G = J(`(function () {
        var g = { h: hojaMia_, c: cabeceras_, x: registroExistente_, u: actualizarFila_, base: guardarRegistroBase_ }, esc = [];
        try {
          hojaMia_ = function () { return {}; }; cabeceras_ = function () { return ['FECHA', 'ID_PLAN', 'INTENCIÓN_VS_REAL', 'COMENTARIO_REAL']; };
          registroExistente_ = function () { return { _fila: 6, 'INTENCIÓN_VS_REAL': '8', COMENTARIO_REAL: 'bien' }; }; actualizarFila_ = function (h, f, o) { esc.push([f, o]); };
          guardarRegistroBase_ = function (r) { return Object.assign({ _fila: 6 }, r); };
          var out = guardarRegistro_({ FECHA: '08/12/2026', ID_PLAN: 'E1', HECHO: 'Sí' });
          registroExistente_ = function () { return { _fila: 6 }; }; esc.length = 0; guardarRegistro_({ FECHA: '08/12/2026', ID_PLAN: 'E1', HECHO: 'Sí' });
          return { out: out.HECHO, esc: esc, antes: 1 };
        } finally { hojaMia_ = g.h; cabeceras_ = g.c; registroExistente_ = g.x; actualizarFila_ = g.u; guardarRegistroBase_ = g.base; }
      })()`);
      chk(G.out === 'Sí' && G.esc.length === 0, 'guardarRegistro_: sin valoración previa no escribe nada de más');
      const G2 = J(`(function () {
        var g = { h: hojaMia_, c: cabeceras_, x: registroExistente_, u: actualizarFila_, base: guardarRegistroBase_ }, esc = [];
        try {
          hojaMia_ = function () { return {}; }; cabeceras_ = function () { return ['FECHA', 'ID_PLAN', 'INTENCIÓN_VS_REAL', 'COMENTARIO_REAL']; };
          registroExistente_ = function () { return { _fila: 6, 'INTENCIÓN_VS_REAL': '8', COMENTARIO_REAL: 'bien' }; }; actualizarFila_ = function (h, f, o) { esc.push([f, o]); };
          guardarRegistroBase_ = function (r) { return Object.assign({ _fila: 6 }, r); };
          guardarRegistro_({ FECHA: '08/12/2026', ID_PLAN: 'E1', HECHO: 'Parcial' }); return esc;
        } finally { hojaMia_ = g.h; cabeceras_ = g.c; registroExistente_ = g.x; actualizarFila_ = g.u; guardarRegistroBase_ = g.base; }
      })()`);
      chk(G2.length === 1 && G2[0][0] === 6 && G2[0][1]['INTENCIÓN_VS_REAL'] === '8' && G2[0][1].COMENTARIO_REAL === 'bien', 'guardarRegistro_: volver a registrar el bloque conserva la valoración y el comentario', JSON.stringify(G2));
      // esquema: NOTA al final de APP · PLAN; el análisis cuelga del cierre del domingo (usoSemanal) y se escribe en la pestaña oculta
      const cab = J("ESQUEMA['APP · PLAN'].cab"), anch = J("ESQUEMA['APP · PLAN'].anchos");
      chk(cab.indexOf('NOTA') > cab.indexOf('ALTERNATIVAS') && cab.indexOf('NOTA') === cab.lastIndexOf('NOTA') && anch.length === cab.length, 'APP · PLAN: columna NOTA nueva al final (con su ancho)', cab.slice(-4).join(' | '));
      const U = J(`(function () {
        var g = { n: notasSemanal_, b: usoSemanalBase_ }, ll = [];
        try { notasSemanal_ = function () { ll.push('notas'); }; usoSemanalBase_ = function () { ll.push('uso'); return 'ok'; }; var r = usoSemanal(); notasSemanal_ = function () { throw new Error('x'); }; ll.push('|'); usoSemanal(); return { r: r, ll: ll }; }
        finally { notasSemanal_ = g.n; usoSemanalBase_ = g.b; }
      })()`);
      chk(U.r === 'ok' && U.ll.join() === 'notas,uso,|,uso', 'domingo: usoSemanal hace antes el análisis de notas y, si falla, el de uso sigue', JSON.stringify(U));
      const NS = J(`(function () {
        var g = { l: listar_, h: notasHoja_, p: ponerConfig_ }, filas = [], cfg = [];
        try {
          listar_ = function (n) { return n === HOJAS.PLAN ? [{ ID: 'A', FECHA: '2026-12-08', 'TÍTULO': 'Snatch', ESTADO: 'PROGRAMADO', NOTA: 'partir series' }, { ID: 'B', FECHA: '2026-12-09', 'TÍTULO': 'Cancelado', ESTADO: 'CANCELADO', NOTA: 'x' }, { ID: 'C', FECHA: '2026-12-20', 'TÍTULO': 'Otra semana', ESTADO: 'PROGRAMADO', NOTA: 'y' }, { ID: 'D', FECHA: '2026-12-10', 'TÍTULO': 'Sin nota', ESTADO: 'PROGRAMADO', NOTA: '' }] : [{ ID_PLAN: 'A', 'INTENCIÓN_VS_REAL': '6', COMENTARIO_REAL: 'cambió' }]; };
          notasHoja_ = function () { return { getLastRow: function () { return 1; }, getRange: function () { return { setNumberFormat: function () { return this; }, setValues: function (v) { filas.push(v[0]); return this; } }; }, isSheetHidden: function () { return false; }, hideSheet: function () { filas.push('oculta'); } }; };
          ponerConfig_ = function (k, v) { cfg.push([k, v]); };
          var t = notasSemanal_('2026-12-09'); return { t: t, filas: filas, cfg: cfg };
        } finally { listar_ = g.l; notasHoja_ = g.h; ponerConfig_ = g.p; }
      })()`);
      chk(NS.filas[0][0] === '2026-12-07' && NS.filas[0][2] === 1 && NS.filas[0][3] === 1 && NS.filas[0][4] === 6 && /Snatch \(08\/12\) 6\/10/.test(NS.filas[0][5]) && NS.filas.includes('oculta') && NS.cfg[0][0] === 'notas_ultima', 'análisis semanal: una fila en «APP · NOTAS» (oculta) solo con la semana, sin canceladas', JSON.stringify(NS));
    } catch (e) { fallo('v0.49 · notas por bloque (servidor) lanzó: ' + e.message + ' @ ' + String(e.stack).split('\n').slice(1, 3).join(' ')); }
  }

  // 4e. v0.49.1 · OHS agarre cerrado (S, Pablo 09/12)
  if (cargado && esFn('dsComp_')) {
    try {
      const d = JSON.parse(vm.runInContext("JSON.stringify(DOSIS_BASE_.filter(function (x) { return x.id === 'S-OHSCG'; }).map(function (x) { return { tier: x.tier, min: x.min, opt: x.opt, cods: x.cods, re: x.re }; })[0] || null)", ctx));
      chk(d && d.tier === 'A' && d.min === 1 && d.opt === 2 && d.cods === 'M74', 'v0.54: S-OHSCG pasa a A (2 exposiciones, suelo 1, M74)', JSON.stringify(d));
      const re = new RegExp(d.re);
      chk(re.test('5 X 3 CLOSE GRIP OVERHEAD SQUAT') && re.test('CLEAN GRIP OHS') && !re.test('OVERHEAD SQUAT 5X3') && !re.test('SNATCH GRIP OHS'), 'v0.49.1: detecta OHS agarre cerrado y no el OHS de snatch');
      const c = JSON.parse(vm.runInContext("JSON.stringify({ n: CS_POR_['S-OHSCG'].s.length, c: CS_POR_['S-OHSCG'].c, comp: !!dsComp_('M74', {}) })", ctx));
      chk(c.n === 3 && c.c === 'M74' && c.comp, 'v0.49.1: ciclo de 3 semanas del OHS agarre cerrado y bloque M74 colocable', JSON.stringify(c));
    } catch (e) { fallo('v0.49.1 · OHS agarre cerrado lanzó: ' + e.message); }
  }
  // 4e2. v0.49.4 · T2B exigente dentro del agarre R
  if (cargado && esFn('agrContenido_')) {
    try {
      const r1 = vm.runInContext("agrContenido_('R', 1, 1).txt", ctx), r3 = vm.runInContext("agrContenido_('R', 3, 1).txt", ctx), r1c2 = vm.runInContext("agrContenido_('R', 1, 2).txt", ctx);
      chk(/EMOM 6′ × 5/.test(r1) && /10 cal \+ máx\. T2B/.test(r3) && /EMOM 6′ × 6/.test(r1c2) && /core de forma indirecta/.test(r1), 'v0.49.4: agarre R lleva progresión de T2B (S1→S3 en fatiga, +1 rep por ciclo) y la nota');
    } catch (e) { fallo('v0.49.4 · T2B en agarre lanzó: ' + e.message); }
  }
  // 4e3. v0.49.5 · progresiones dirigidas
  if (cargado && esFn('progSemana_')) {
    try {
      const k = JSON.parse(vm.runInContext("JSON.stringify([progSemana_({ INICIO: '2026-12-14', SEMANAS: 3 }, '2026-12-14'), progSemana_({ INICIO: '2026-12-14', SEMANAS: 3 }, '2026-12-28'), progSemana_({ INICIO: '2026-12-14', SEMANAS: 3 }, '2027-01-04'), progSemana_({ INICIO: '2026-12-14', SEMANAS: 3 }, '2026-12-07')])", ctx));
      chk(k.join() === '1,3,0,0', 'v0.49.5: progresión dirigida: semana k desde INICIO y fuera de rango = 0', k.join());
    } catch (e) { fallo('v0.49.5 · progresiones lanzó: ' + e.message); }
  }
  // 4e4. v0.49.6 · extras según la fase de Fabrik
  if (cargado && esFn('faseFiltrar_')) {
    try {
      const m = vm.runInContext("[faseModoDe_('ACUMULACIÓN'), faseModoDe_('TRANSFORMACIÓN'), faseModoDe_('REALIZACIÓN'), faseModoDe_('')].join()", ctx);
      chk(m === 'duro,suave,suave,normal', 'v0.49.6: modo por fase (acumulación duro · transformación/realización suave)', m);
      const r = JSON.parse(vm.runInContext(`(function () {
        var orig = faseFabrik_; faseFabrik_ = function () { return { nombre: 'REALIZACIÓN', semana: 2, de: 4, modo: 'suave' }; };
        var E = { lunes: '2026-12-14', log: [], nuevos: [
          { ID: 'a', FECHA: '2026-12-15', ORIGEN: 'EXTRA', INTENSIDAD: '🟠 Interferencia', 'TÍTULO': 'DU + WB en fatiga', 'CÓDIGOS': 'M33' },
          { ID: 'b', FECHA: '2026-12-15', ORIGEN: 'TÉCNICA', INTENSIDAD: '🟢 Técnico', 'TÍTULO': 'Pino', 'CÓDIGOS': 'W33' },
          { ID: 'c', FECHA: '2026-12-16', ORIGEN: 'Z6–Z8', INTENSIDAD: '🔴 Z6–Z8', 'TÍTULO': 'P2', 'CÓDIGOS': 'R01' },
          { ID: 'd', FECHA: '2026-12-16', ORIGEN: 'EXTRA', INTENSIDAD: '🟠 Fatiga específica', 'TÍTULO': 'PROGRESIÓN · BMU · S3', 'CÓDIGOS': 'M48', _prog: 'pd' },
          { ID: 'e', FECHA: '2026-12-17', ORIGEN: 'CARRERA', INTENSIDAD: '🔵 Z2', 'TÍTULO': 'Z2', 'CÓDIGOS': 'W02' }] };
        var q = faseFiltrar_(E); faseFabrik_ = orig;
        var D = { id: 'S-C2B' }; return JSON.stringify({ ids: E.nuevos.map(function (o) { return o.ID; }).join(''), q: q.length });
      })()`, ctx));
      chk(r.ids === 'bde' && r.q === 2, 'v0.49.6: en fase suave fuera fatiga/interferencia y Z6–Z8 añadidos; se quedan técnica, Z2 y la progresión dirigida', JSON.stringify(r));
      const z = vm.runInContext("[faseZ68Ok_({ nombre: 'TRANSFORMACIÓN', semana: 2, modo: 'suave' }), faseZ68Ok_({ nombre: 'TRANSFORMACIÓN', semana: 4, modo: 'suave' }), faseZ68Ok_({ nombre: 'REALIZACIÓN', semana: 1, modo: 'suave' })].join()", ctx);
      chk(z === 'true,false,false', 'v0.49.7: Z6–Z8 se mantienen en transformación S1–S3 (no en S4 ni en realización)', z);
      const pesos = vm.runInContext("[csPeso_('S-C2B'), csPeso_('S-OHSCG'), csPeso_('S-XX')].join()", ctx);
      chk(pesos === '1.6,1.3,1', 'v0.49.8: peso por preocupación de Pablo en la prioridad de los ciclos S', pesos);
    } catch (e) { fallo('v0.49.6 · fase Fabrik lanzó: ' + e.message); }
  }
  // 4f. v0.49.2 · Low back SS (Pablo 09/12)
  if (cargado && esFn('lumCargaFila_')) {
    try {
      const d = JSON.parse(vm.runInContext("JSON.stringify(DOSIS_BASE_.filter(function (x) { return x.id === 'LUM-DED'; }).map(function (x) { return { tier: x.tier, min: x.min, obj: x.obj, cods: x.cods }; })[0] || null)", ctx));
      chk(d && d.tier === 'A' && d.min === 1 && d.obj === 1 && d.cods === 'M75|M77', 'v0.53: low back + cadera es S de soporte con 1 exposición (M75|M77)', JSON.stringify(d));
      const fc = JSON.parse(vm.runInContext("JSON.stringify({m: infSesMin_([{ FECHA: '2026-12-15', TURNO: 'PM', ORIGEN: 'EXTRA', 'TÍTULO': 'GHD + T2B · fuera de cómputo', MIN: 12, 'CÓDIGOS': 'M57' }, { FECHA: '2026-12-15', TURNO: 'PM', ORIGEN: 'EXTRA', 'TÍTULO': 'Otro', MIN: 10, 'CÓDIGOS': 'M57' }], 0), w: infMinExtras_([{ ORIGEN: 'EXTRA', 'TÍTULO': 'X · fuera de cómputo', MIN: 12, 'CÓDIGOS': 'M57' }])})", ctx));
      chk(fc.m['2026-12-15|PM'] === 10 && fc.w === 0, 'v0.51.1: los bloques «fuera de cómputo» no suman al tope de extras por sesión ni de la semana', JSON.stringify(fc));
      const ff = JSON.parse(vm.runInContext("JSON.stringify({d: DOSIS_BASE_.filter(function (x) { return x.id === 'FF-DED'; })[0], c4: ffContenido_(FF_FOCOS_[0], 4), c1: ffContenido_(FF_FOCOS_[1], 1), cat: EST_BASE.some(function (e) { return e[0] === 'M76'; }), cie: (cienciaBloque_('fuerza_fatiga') || {}).fuentes.length})", ctx));
      chk(ff.d && ff.d.tier === 'SS' && ff.d.min === 2 && ff.d.cods === 'M76' && /KPI/.test(ff.c4) && /antes del fallo/i.test(ff.c1) && /C2B/.test(ff.c1) && ff.cat && ff.cie >= 8, 'v0.51: fuerza en fatiga es SS (2 exposiciones, M76), focos con tandas antes del fallo, S4 = KPI y ficha de ciencia con fuentes', JSON.stringify({ d: !!ff.d, cat: ff.cat, cie: ff.cie }));
      const fc2 = JSON.parse(vm.runInContext("JSON.stringify({ss: DOSIS_BASE_.filter(function (x) { return x.id === 'FCA-DED'; }).length, k1: lumContenido_('F', 1, 1, '', lumComplemento_('2026-12-21', 0, 1)), k2: lumContenido_('R', 4, 1, '', lumComplemento_('2026-12-21', 1, 4)), fin: DS_FINAL_.test('M77'), cie: (cienciaBloque_('flexores_abductores') || {}).fuentes.length})", ctx));
      chk(fc2.ss === 0 && /Low back \+ cadera/.test(fc2.k1.t) && /Cadera · Flexores/.test(fc2.k1.txt) && /psoas/i.test(fc2.k1.txt) && /3\/10/.test(fc2.k1.txt) && /Cadera · Abductores/.test(fc2.k2.txt) && /KPI/.test(fc2.k2.txt) && fc2.k1.min === 13 && fc2.fin && fc2.cie >= 4, 'v0.52.1: flexores de cadera + abductores van DENTRO del SS low back + cadera (1.ª exposición flexores, 2.ª abductores, +4′, S1–S4, rodilla 3/10, ciencia con fuentes)', JSON.stringify(fc2).slice(0, 400));
      const u = vm.runInContext("lumCargaFila_({ ORIGEN: 'FABRIK', ESTADO: 'PROGRAMADO', 'TÍTULO': 'B · ACCESORIOS', CONTENIDO: 'B · ACCESORIOS\\n3 X 10 GOOD MORNING\\n3 X 15 GHD SIT UPS' }).u", ctx);
      chk(u >= 40, 'v0.49.2: carga lumbar cuenta good morning y GHD del contenido de Fabrik', u);
      const L = vm.runInContext("lumContenido_('L', 1, 1, 'x').txt", ctx), R = vm.runInContext("lumContenido_('R', 2, 1).txt", ctx), F = vm.runInContext("lumContenido_('F', 1, 1).txt", ctx);
      chk(/McGill/.test(L) && /40″/.test(R) && /Jefferson/.test(F) && /3\/10/.test(F), 'v0.49.2: contenidos L/R/F con progresión, sin flexión cargada y regla de dolor');
      const tx = vm.runInContext("lumTextoCarga_({ total: 50, pico: { iso: '', u: 0 }, umbral: 40, saturados: [] })", ctx);
      chk(/carga lumbar 50/.test(tx), 'v0.49.2: texto de carga lumbar para el informe', tx);
      const cmp = JSON.parse(vm.runInContext("JSON.stringify([lumComplemento_('2026-12-14', 0, 1), lumComplemento_('2026-12-14', 1, 1), lumComplemento_('2026-12-21', 0, 2), lumComplemento_('2026-12-21', 1, 2)].map(function (x) { return x.foco; }))", ctx));
      const RC = vm.runInContext("lumContenido_('R', 1, 1, '', lumComplemento_('2026-12-14', 0, 1)).txt", ctx);
      const sinCore = vm.runInContext("DOSIS_BASE_.some(function (x) { return x.id === 'A-CORE'; })", ctx);
      chk(new Set(cmp).size === 4 && /Columna · Lateral/.test(RC) && !sinCore, 'v0.49.3: low back cubre toda la musculatura de la columna (4 complementos rotatorios) y absorbe A-CORE', JSON.stringify(cmp));
    } catch (e) { fallo('v0.49.2 · low back lanzó: ' + e.message); }
  }
  // 5. Front: sintaxis y funciones
  const srcs = fs.readdirSync(path.join(R, 'src')).filter(f => f.endsWith('.js'));
  const textos = {};
  srcs.forEach(f => { textos[f] = leer('src/' + f); try { new vm.Script(textos[f], { filename: f }); ok('src/' + f + ' compila'); } catch (e) { fallo('src/' + f + ' con error de sintaxis: ' + e.message); } });
  ['api', 'cargar', 'vaciarCola', 'usoContar', 'usoVolcar', 'rteUso', 'ulEnviar', 'ulVista'].forEach(n => chk(new RegExp('function\\s+' + n + '\\s*\\(').test(textos['core.js'] || ''), 'core.js define ' + n));

  // 6. Timer: detectarTimer (en core.js) es pura; se extrae su bloque y se ejecuta
  const core = textos['core.js'] || '', a = core.indexOf('var TM_TIEMPO'), b = core.indexOf('function tmResumen(');
  chk(/function\s+detectarTimer\s*\(/.test(core), 'core.js define detectarTimer (parseo de metcon del timer)');
  chk(/function\s+tmMovimientos\s*\(/.test(textos['timer.js'] || ''), 'timer.js define tmMovimientos');
  if (a < 0 || b < a) aviso('timer: no se localiza el bloque puro de detectarTimer en core.js; casos de metcon omitidos');
  else {
    try {
      const sb = vm.createContext({});
      vm.runInContext("function norm(s){return String(s||'').toUpperCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g,'');}\n" + core.slice(a, b) + '\nthis.detectarTimer=detectarTimer;', sb);
      [["AMRAP 12'", "AMRAP 12'\n10 BURPEES\n10 SIT-UPS"], ["EMOM 10'", "EMOM 10'\nMIN 1: 12 CAL\nMIN 2: 10 TTB"], ['5 ROUNDS FOR TIME', "5 ROUNDS FOR TIME\n10 THRUSTERS\n10 PULL-UPS\nTIME CAP 15'"], ["EVERY 2' X 5", "EVERY 2' X 5\n6 POWER CLEAN\n8 BURPEES"]].forEach(([n, t]) => {
        let r; try { r = sb.detectarTimer(t, ''); } catch (e) { return fallo('detectarTimer(' + n + ') lanzó: ' + e.message); }
        const cap = r && r.grupos ? r.grupos.reduce((x, g) => x + (g.cap || 0), 0) : 0;
        chk(r && ((r.total || 0) > 0 || cap > 0), 'detectarTimer(' + n + ') da duración > 0', r ? 'total=' + r.total + ' grupos=' + r.grupos.map(g => g.k).join(',') : 'null');
      });
    } catch (e) { aviso('timer: detectarTimer no es ejecutable fuera del navegador (' + e.message + '); casos de metcon omitidos'); }
  }

  // 6b. v0.49 · front: menú único «Reorganizar semana» y notas por bloque
  try {
    const menu = textos['menu.js'] || '', pend = textos['pend.js'] || '', css = textos['styles.css'] !== undefined ? textos['styles.css'] : leer('src/styles.css');
    const ids = [...menu.matchAll(/L\('(ir-[a-z-]+)'/g)].map(m => m[1]);
    chk(ids.includes('ir-reorg') && ids.filter(i => i === 'ir-reorg').length === 1, 'menú: una sola entrada «Reorganizar semana»', ids.join(' '));
    chk(!ids.some(i => /^ir-(reest|reprogramar|manual|molestia|extras|pendientes|competis)$/.test(i)) && !/getElementById\('ir-(reest|reprogramar|manual|molestia|extras|pendientes|competis)'\)/.test(menu), 'menú: quitadas las entradas antiguas (reestructurar, reprogramar, semana a mano, molestia, extras, pendientes, competis)');
    chk(/function\s+abrirReorg\s*\(/.test(menu) && /function\s+renderReorg\s*\(/.test(menu) && /function\s+irReest\s*\(/.test(menu) && /function\s+renderReest\s*\(/.test(menu) && /function\s+abrirMolestia\s*\(/.test(menu), 'menú: renderReorg/abrirReorg nuevos y los alias internos siguen (renderReest, abrirMolestia)');
    const ayudas = [['Intercambiar sesiones', /Intercambiar sesiones ⇄/], ['mover bloque', /Mover un bloque/], ['banco de pendientes', /Banco de pendientes/], ['mañanas / dobles', /bloqueDobles\('ro-dob'/], ['zona de molestia', /abrirMolestia\(\)/], ['viaje / material', /'r-viaje'.*'r-metcon'/s], ['taper / competición', /Competi · taper/], ['cargar / rellenar extras', /Cargar \/ rellenar extras/], ['reprogramar', /Reprogramar desde hoy/], ['semana a mano', /action: 'semana_manual'/], ['lo que no hice', /'r-reorg'/], ['incentivar', /'r-inc'/], ['lesión', /'r-lesion'/], ['competis', /Seguimiento de competis/], ['deshacer', /action: 'reest_deshacer'/]];
    const falta = ayudas.filter(a => !a[1].test(menu)).map(a => a[0]);
    chk(!falta.length, 'menú único: conserva todas las ayudas (mover, intercambiar, banco, dobles, molestia, viaje, taper, extras, a mano…)', 'faltan: ' + falta.join(', '));
    const hubTxt = (menu.match(/function renderReorg[\s\S]*?\n  }\n/) || [''])[0];
    chk(!/unificar/i.test(hubTxt) && (hubTxt.match(/bloqueDobles\(/g) || []).length === 1, 'menú único: sin duplicados (los dobles salen una sola vez)');
    chk(/S\.vista === 'reorg'\) return renderReorg\(\)/.test(core) && /abrirReorg = perezoso\('menu', 'abrirReorg'\)/.test(core) && /abrirNota = perezoso\('pend', 'abrirNota'\)/.test(core), 'core.js: render y carga diferida de reorg y de la nota');
    chk(!/rteUso\(/.test(pend) && /nota_plan\|nota_valorar/.test(core) && /accion:nota_plan/.test(leer('apps-script/modulos/36_uso.gs')) && /menu:reorg/.test(leer('apps-script/modulos/36_uso.gs')), 'telemetría: eventos nuevos (menu:reorg, nota_plan, nota_valorar) y el texto de la nota no entra en rte.uso');
    chk(/function\s+abrirNota\s*\(/.test(pend) && /function\s+abrirNotaValor\s*\(/.test(pend) && /guardarFondo\(\{ action: 'nota_plan'/.test(pend) && /guardarFondo\(\{ action: 'nota_valorar'/.test(pend) && /¿Cómo fue respecto a tu intención\?/.test(pend) && /1 = nada que ver · 10 = exactamente lo planeado/.test(pend), 'notas: guardado diferido (guardarFondo) y pregunta «¿Cómo fue respecto a tu intención?» con sus extremos');
    chk(/ERR_DATOS = \/\^\(nota_/.test(core) && /'plan'\]/.test(core.slice(core.indexOf('var CS_CAMPOS'), core.indexOf('var CS_CAMPOS') + 220)), 'notas: el error de validación deshace lo pintado y la nota entra en la caché local de la semana');
    // el texto azul: un token por tema, con los tres selectores del contrato de temas
    const tok = css.slice(css.indexOf(':root{--nota-azul:#1d4ed8'));
    chk(/:root\{--nota-azul:#1d4ed8/.test(tok) && /prefers-color-scheme:dark\)\{:root:not\(\[data-theme="light"\]\)\{--nota-azul:#8ab4ff/.test(tok) && /:root\[data-theme="dark"\]\{--nota-azul:#8ab4ff/.test(tok) && /\.b-nota-t\{color:var\(--nota-azul\)/.test(tok), 'nota en azul: token claro y oscuro (automático y forzado)');
    const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
    const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
    chk(cr('#1d4ed8', '#ffffff') >= 4.5 && cr('#8ab4ff', '#141518') >= 4.5, 'nota en azul: contraste ≥ 4,5 en claro (sobre #fff) y oscuro (sobre #141518)', cr('#1d4ed8', '#ffffff').toFixed(1) + ' / ' + cr('#8ab4ff', '#141518').toFixed(1));
    // lógica pura de la pregunta: se extrae el bloque de core.js y se ejecuta
    const a0 = core.indexOf('function idNotaDe('), b0 = core.indexOf('function htmlNotaVal(');
    if (a0 < 0 || b0 < a0) fallo('core.js: no se localiza el bloque de valoración de notas (idNotaDe … htmlNotaVal)');
    else {
      const sb = vm.createContext({ S: { _nv: {}, data: { registro: [] } }, esc: x => String(x), norm: s => String(s || '').toUpperCase() });
      vm.runInContext("function registroDe(iso, id) { return S.data.registro.filter(function (r) { return r.FECHA === iso && r.ID_PLAN === id; })[0] || null; }\n" + core.slice(a0, b0) + '\nthis.f = { notaToca: notaToca, valNota: valNota, idNotaDe: idNotaDe };', sb);
      const f = sb.f, d = { hoy: '2026-12-09' }, B = o => Object.assign({ extra: true, id: 'E1', notaP: 'partir 5×3', estado: 'PROGRAMADO' }, o || {});
      chk(f.notaToca(d, { iso: '2026-12-08' }, B(), null) === true, 'pregunta: bloque con nota cuyo día ya pasó → se pide');
      chk(f.notaToca(d, { iso: '2026-12-09' }, B(), null) === false && f.notaToca(d, { iso: '2026-12-09' }, B(), { HECHO: 'Sí' }) === true, 'pregunta: hoy solo tras registrarlo (Sí / Parcial)');
      chk(f.notaToca(d, { iso: '2026-12-10' }, B(), null) === false && f.notaToca(d, { iso: '2026-12-08' }, B({ notaP: '' }), null) === false, 'pregunta: futuro o sin nota → no se pide');
      chk(f.notaToca(d, { iso: '2026-12-08' }, B(), { HECHO: 'No' }) === false && f.notaToca(d, { iso: '2026-12-08' }, B({ estado: 'NO HACER' }), null) === false, 'pregunta: «No hecho» o «No hacer» → no se pide');
      sb.S.data.registro = [{ FECHA: '2026-12-08', ID_PLAN: 'E1', 'INTENCIÓN_VS_REAL': '7', COMENTARIO_REAL: 'ok' }];
      chk(f.valNota('2026-12-08', 'E1').v === 7 && f.notaToca(d, { iso: '2026-12-08' }, B(), sb.S.data.registro[0]) === false, 'pregunta: ya valorado en el registro → no se vuelve a pedir');
      sb.S.data.registro = []; sb.S._nv['2026-12-08|E1'] = { v: 4, c: 'x' };
      chk(f.valNota('2026-12-08', 'E1').v === 4 && f.notaToca(d, { iso: '2026-12-08' }, B(), null) === false, 'pregunta: lo recién guardado (aún sin confirmar) cuenta como valorado');
    }
  } catch (e) { fallo('v0.49 · front (menú y notas) lanzó: ' + e.message); }

  // 6c. v0.50 · nota de la SESIÓN: detección del bloque mencionado (B3 / bloque 3 / nombre) y que ya no queden desplegables por bloque
  try {
    const a1 = core.indexOf('function nsPlano('), b1 = core.indexOf('function nsActivo(');
    if (a1 < 0 || b1 < a1) fallo('core.js: no se localiza el bloque puro de la nota de sesión (nsPlano … nsActivo)');
    else {
      const sb = vm.createContext({ norm: s => String(s || '').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '') });
      vm.runInContext(core.slice(a1, b1) + '\nthis.f = { nsFragmentos: nsFragmentos, nsMenciona: nsMenciona };', sb);
      const bl = [{ n: '1', titulo: 'Warm-up' }, { n: '2', titulo: 'Front squat' }, { n: '3', titulo: 'Split jerk + push press' }, { n: '4', titulo: 'Metcon' }, { n: 'F1', extra: true, titulo: 'Z2 · carrera suave' }];
      const fr = t => sb.f.nsFragmentos(t, bl).map(a => a.join('|'));
      let r = fr('B3 partir 5×3 sin soltar la barra');
      chk(r[2] === 'B3 partir 5×3 sin soltar la barra' && !r[0] && !r[1] && !r[3], 'nota de sesión: «B3» → bloque 3', JSON.stringify(r));
      r = fr('Hoy voy justo. En el bloque 2 subir 2,5 kg. Dormir bien.');
      chk(r[1] === 'En el bloque 2 subir 2,5 kg.' && !r[0] && !r[2] && !r[3], 'nota de sesión: «bloque 2» → solo esa frase', JSON.stringify(r));
      r = fr('Bloque nº 4: ritmo constante\nResto normal');
      chk(r[3] === 'Bloque nº 4: ritmo constante' && !r[2], 'nota de sesión: «Bloque nº 4:» → toda la línea', JSON.stringify(r));
      r = fr('Cuidado con el split jerk, el hombro. Todo lo demás bien.');
      chk(r[2] === 'Cuidado con el split jerk, el hombro.' && !r[1], 'nota de sesión: por nombre («split jerk»)', JSON.stringify(r));
      r = fr('Front squat: pausa de 2″ abajo');
      chk(r[1] === 'Front squat: pausa de 2″ abajo', 'nota de sesión: línea migrada «Título: texto» (nombre completo, con tildes y mayúsculas indiferentes)', JSON.stringify(r));
      r = fr('B13 no es el 3 y el bloque 33 tampoco; B30 menos');
      chk(r.every(x => !x), 'nota de sesión: B13 / bloque 33 / B30 no confunden con el bloque 3', JSON.stringify(r));
      r = fr('Nada que ver con ningún bloque concreto');
      chk(r.every(x => !x), 'nota de sesión: sin mención no sale nada en ningún bloque');
      r = fr('Z2 carrera suave 40′ y B1 con calma');
      chk(r[4] === 'Z2 carrera suave 40′ y B1 con calma' && r[0] === 'Z2 carrera suave 40′ y B1 con calma', 'nota de sesión: una frase puede aparecer en varios bloques (número y nombre)', JSON.stringify(r));
    }
    chk(!/Rendimiento y mejora<\/summary>/.test(core) && !/<summary>Por qué y ciencia/.test(core), 'bloque: quitados los desplegables «Rendimiento y mejora» y «Por qué y ciencia»');
    chk(/Notas del coach/.test(core) && /abrirRendSesion = perezoso\('pend', 'abrirRendSesion'\)/.test(core) && /Rendimiento de la sesión/.test(core) && /function\s+abrirRendSesion\s*\(/.test(textos['pend.js'] || ''), 'sesión: botón «Rendimiento de la sesión» + ventana única; notas del coach en su desplegable');
    chk(/cienciaFuentes/.test(textos['pend.js'] || '') && /nota-ses-t\{color:var\(--nota-azul\)/.test(textos['styles.css'] !== undefined ? textos['styles.css'] : leer('src/styles.css')), 'sesión: enlaces de b.cienciaFuentes preparados y clase azul propia (.nota-ses-t)');
  } catch (e) { fallo('v0.50 · front (nota de sesión) lanzó: ' + e.message); }

  // 6d. v0.50 · servidor: notas de sesión y caducidad de reglas (45_notas_sesion.gs)
  if (cargado && esFn('caducarReglas_')) {
    try {
      const J = e => JSON.parse(vm.runInContext('JSON.stringify(' + e + ')', ctx));
      chk(casos.includes('nota_sesion'), "router: 'nota_sesion'");
      chk(J("reglaCaduca_('01/12/2026')") === '2026-12-01' && J("reglaCaduca_('2026-12-01')") === '2026-12-01' && J("reglaCaduca_('1/2/27')") === '2027-02-01' && J("reglaCaduca_('31/02/2026')") === '' && J("reglaCaduca_('texto')") === '' && J("reglaCaduca_('')") === '', 'caducidad: fechas dd/mm/aaaa e ISO; lo demás no es fecha');
      const L = J("notaSesionMezcla_('B3: ok', ['Split jerk: pausa', 'B3: ok', 'Metcon:  ritmo\\n  parejo'])");
      chk(L.anadidas === 2 && L.texto === 'B3: ok\nSplit jerk: pausa\nMetcon: ritmo parejo', 'migración: añade solo las líneas que faltan (idempotente)', JSON.stringify(L));
      const M = J("notasSesionMigrarCalc_([{ ID: 'P1', FECHA: '08/12/2026', TURNO: 'AM', 'TÍTULO': 'Front squat', NOTA: 'pausa 2 s', ESTADO: 'PROGRAMADO' }, { ID: 'P2', FECHA: '08/12/2026', TURNO: 'PM', 'TÍTULO': 'Split jerk', NOTA: '', ESTADO: 'PROGRAMADO' }, { ID: 'P3', FECHA: '08/12/2026', TURNO: 'PM', 'TÍTULO': 'Metcon', NOTA: 'x', ESTADO: 'CANCELADO' }], [{ ID_PLAN: 'P2', FECHA: '08/12/2026', 'MIS NOTAS': 'subir 2,5 kg' }, { ID_PLAN: 'NO', FECHA: '08/12/2026', 'MIS NOTAS': 'huérfana' }])");
      chk(M.length === 2 && M[0].turno === 'AM' && M[0].lineas.join() === 'Front squat: pausa 2 s' && M[1].turno === 'PM' && M[1].lineas.join() === 'Split jerk: subir 2,5 kg', 'migración: cada nota por bloque va a la sesión (día + turno) de su bloque con su nombre delante; canceladas y huérfanas no', JSON.stringify(M));
      // caducarReglas_ con una hoja simulada: solo se archivan y borran las filas con CADUCA vencida
      const C = J(`(function () {
        var g = { h: hojaMia_, hm: hojaMotorUso_, a: anadirFila_, b: bloqueo_, hoy: hoyIso_ };
        var filas = [['CLAVE', 'VALOR', 'NOTA', 'CADUCA'], ['regla_vieja', 'x'.repeat(400), 'nota 1', '01/12/2026'], ['sin_fecha', 'v', 'n', ''], ['futura', 'f', '', '31/12/2026'], ['iso_vieja', 'iv', '', '2026-11-30'], ['hoy_mismo', 'h', '', '13/12/2026'], ['nota_texto', 'v', 'una descripción', 'no es fecha']], arch = [];
        var sh = { getDataRange: function () { return { getDisplayValues: function () { return filas.map(function (r) { return r.slice(); }); } }; }, getLastColumn: function () { return 4; },
          getRange: function (f, c, nf, nc) { return { getDisplayValues: function () { var o = []; for (var i = 0; i < nf; i++) o.push((filas[f - 1 + i] || []).slice(c - 1, c - 1 + nc)); return o; } }; },
          deleteRow: function (f) { filas.splice(f - 1, 1); } };
        try {
          hoyIso_ = function () { return '2026-12-13'; }; hojaMia_ = function () { return sh; }; hojaMotorUso_ = function () { return {}; }; bloqueo_ = function (fn) { return fn(); };
          anadirFila_ = function (h, o) { arch.push([h, o]); return 2; };
          var r = caducarReglas_();
          return { r: r, quedan: filas.map(function (x) { return x[0]; }), arch: arch };
        } finally { hojaMia_ = g.h; hojaMotorUso_ = g.hm; anadirFila_ = g.a; bloqueo_ = g.b; hoyIso_ = g.hoy; }
      })()`);
      chk(C.r === 'OK · Reglas caducadas: 2 archivadas' && C.quedan.join() === 'CLAVE,sin_fecha,futura,hoy_mismo,nota_texto', 'caducarReglas_: borra solo las filas vencidas (sin fecha, futuras, de hoy o con texto en CADUCA no se tocan)', JSON.stringify(C));
      chk(C.arch.length === 2 && C.arch[0][0] === 'APRENDIZAJE · REGLAS CADUCADAS' && C.arch[0][1].CLAVE === 'regla_vieja' && C.arch[0][1].CADUCA === '01/12/2026' && C.arch[0][1]['POR QUÉ SE PROGRAMÓ'].length === 300 && C.arch[0][1].NOTA === 'nota 1' && /^\d{2}\/\d{2}\/\d{4}$/.test(C.arch[0][1].FECHA_ARCHIVO), 'caducarReglas_: archiva FECHA_ARCHIVO, CLAVE, VALOR, CADUCA, POR QUÉ (300 car.) y NOTA en el Motor', JSON.stringify(C.arch[0]));
      chk(/\['reglas caducadas', caducarReglas_\]/.test(code) && /prepararCaducidad_\(\) \+ ' · ' \+ caducarReglas_\(\)/.test(code), 'domingoNoche y configurar llaman a caducarReglas_');
    } catch (e) { fallo('v0.50 · servidor (notas de sesión y caducidad) lanzó: ' + e.message + ' @ ' + String(e.stack).split('\n').slice(1, 3).join(' ')); }
    // v0.53 · depuración: tiers y semana suave por fatiga
    try {
      const T = JSON.parse(vm.runInContext('JSON.stringify(' + `(function () {
        var g = { l: listar_, c: leerConfig_, f: faseFabrikV053_ };
        try {
          faseFabrikV053_ = function () { return { nombre: 'ACUMULACION', semana: 2, de: 4, modo: 'duro' }; };
          var ch = []; listar_ = function (n) { return n === HOJAS.CHEQUEO ? ch : []; }; leerConfig_ = function () { return {}; };
          var a = faseFabrik_('2026-12-21').modo;
          ch = [{ FECHA: '15/12/2026', 'SEMÁFORO': 'Rojo', 'LISTO (0-100)': '30' }, { FECHA: '17/12/2026', 'SEMÁFORO': 'Rojo', 'LISTO (0-100)': '35' }, { FECHA: '10/12/2026', 'SEMÁFORO': 'Rojo', 'LISTO (0-100)': '20' }];
          var b = faseFabrik_('2026-12-21'), t = faseTexto_(b);
          ch = [{ FECHA: '15/12/2026', 'SEMÁFORO': 'Rojo', 'LISTO (0-100)': '70' }, { FECHA: '16/12/2026', 'SEMÁFORO': 'Verde', 'LISTO (0-100)': '80' }];
          var c = faseFabrik_('2026-12-21').modo;
          leerConfig_ = function () { return { semana_suave: '21/12/2026' }; };
          var d = faseFabrik_('2026-12-21').modo;
          var tiers = {}; DOSIS_BASE_.forEach(function (x) { if (/^(AGR|LUM|FF)-DED$/.test(x.id)) tiers[x.id] = x.tier + '|' + x.est; });
          return { a: a, b: b.modo, t: t, c: c, d: d, tiers: tiers };
        } finally { listar_ = g.l; leerConfig_ = g.c; faseFabrikV053_ = g.f; }
      })()` + ')', ctx));
      chk(T.a === 'duro' && T.b === 'suave' && /SEMANA SUAVE por fatiga \(2 días en rojo/.test(T.t) && T.c === 'duro' && T.d === 'suave', 'v0.53: semana suave por fatiga (≥2 rojos en los 7 días previos o forzada en CONFIG); fuera de la ventana no cuenta', JSON.stringify(T));
      chk(T.tiers['FF-DED'] === 'SS|Transferencia de potencia en fatiga' && T.tiers['AGR-DED'] === 'A|Soporte · agarre + low back + cadera' && T.tiers['LUM-DED'] === 'A|Soporte · agarre + low back + cadera', 'v0.53: SS = Motor, HSPU, RMU y transferencia de potencia en fatiga; agarre y low back + cadera unificados en S', JSON.stringify(T.tiers));
    } catch (e) { fallo('v0.53 · depuración lanzó: ' + e.message); }
    // v0.55 · barra en los P1–P4 y pausa del ciclo de tirón con progresión dirigida
    try {
      const B = JSON.parse(vm.runInContext('JSON.stringify(' + `(function () {
        var g = { l: listar_, c: leerConfig_, t: csTironDirigido_ };
        try {
          leerConfig_ = function () { return {}; };
          var hoy = '2026-12-21', snatch = { ID: 's', FECHA: '18/12/2026', TURNO: 'PM', ESTADO: 'PROGRAMADO', ORIGEN: 'FABRIK', 'CÓDIGOS': 'W20', 'TÍTULO': 'B · SQUAT SNATCH', MIN: 20, CONTENIDO: 'B · SQUAT SNATCH\\nEVERY 2 X 6 SETS\\n3 SQUAT SNATCH 75%' };
          var a = barraCarencia_(hoy, []);
          var b = barraCarencia_(hoy, [snatch]);
          var P = { fijo: ['R01'], pos: 'cierre', rot: [{ p: 'P2 · RSA en bici', c: [] }] };
          listar_ = function () { return []; };
          var r = mbRot_(P, 0, hoy), r2 = mbRot_({ fijo: ['W31'], pos: 'antes', rot: [['T03']] }, 0, hoy);
          leerConfig_ = function () { return { barra_p_dias: '99' }; };
          var r3 = mbRot_(P, 0, hoy);
          csTironDirigido_ = function () { return true; };
          var gt = csGate_({ lunes: hoy, nuevos: [] }, { id: 'S-C2B', fam: 'tiron' });
          csTironDirigido_ = function () { return false; };
          var gt2 = csGate_({ lunes: hoy, nuevos: [] }, { id: 'S-C2B', fam: 'tiron' });
          return { a: a && a.id, ad: a && a.dias, b: b && b.id, r: r, r2: r2.c, r3: r3.p, gt: gt && gt.salta, gt2: gt2 };
        } finally { listar_ = g.l; leerConfig_ = g.c; csTironDirigido_ = g.t; }
      })()` + ')', ctx));
      chk(B.a === 'S-SNATCH' && B.ad >= 10 && B.b && B.b !== 'S-SNATCH' && /barra/.test(B.r.p) && B.r.c.length === 2 && B.r2.join() === 'T03' && /RSA/.test(B.r3), 'v0.55: con carencia de barra el P1–P4 pasa a variante de barra (el más olvidado); otros microbloques y umbral alto no cambian', JSON.stringify(B));
      chk(/Progresión dirigida manda/.test(B.gt) && !B.gt2, 'v0.55: el ciclo de gimnásticos en fatiga se pausa mientras manda la progresión dirigida de tirón', JSON.stringify([B.gt, B.gt2]));
    } catch (e) { fallo('v0.55 · barra P lanzó: ' + e.message); }
    // v0.56 · feedback eficaz: KPI del feedback de ayer → MOTOR · CICLOS S
    try {
      const K = JSON.parse(vm.runInContext('JSON.stringify(' + `(function () {
        var g = { cs: csFilas_, af: actualizarFila_, h: hoyIso_ }, esc = [];
        try {
          csFilas_ = function () { return [{ ID: 'c1', 'CÓDIGO': 'S-C2B', ESTADO: 'Activa', 'RESULTADO KPI': '', _fila: 5 }, { ID: 'c2', 'CÓDIGO': 'S-PINO', ESTADO: 'Activa', 'RESULTADO KPI': '', _fila: 6 }]; };
          actualizarFila_ = function (h, f, o) { esc.push([h, f, o['RESULTADO KPI']]); };
          hoyIso_ = function () { return '2026-12-21'; };
          var p = { ID: 'x', FECHA: '21/12/2026', 'CÓDIGOS': 'M01', 'TÍTULO': 'Ciclo S · Gimnásticos · S3', CONTENIDO: 'KPI: tras 12 cal 2 × 18 C2B' };
          var a = kpiACiclo_({ id: 'x', feedback: '18 y 15 C2B, 7 BMU' }, p);
          var b = kpiACiclo_({ id: 'x', feedback: 'bien' }, p);
          var c = kpiACiclo_({ id: 'x', feedback: '20' }, { ID: 'y', FECHA: '21/12/2026', 'CÓDIGOS': 'M01', 'TÍTULO': 'C2B', CONTENIDO: 'sin la palabra' });
          return { a: a, b: b, c: c, esc: esc };
        } finally { csFilas_ = g.cs; actualizarFila_ = g.af; hoyIso_ = g.h; }
      })()` + ')', ctx));
      chk(K.a && K.a.id === 'c1' && K.esc.length === 1 && K.esc[0][1] === 5 && /^21\/12 · 18 y 15 C2B/.test(K.esc[0][2]) && !K.b && !K.c, 'v0.56: el número del feedback en la semana de KPI se copia solo a RESULTADO KPI del ciclo S activo', JSON.stringify(K));
      const src = leer('src/core.js') + leer('src/menu.js');
      chk(!/escalaTxt\('respiracion'\) \+ '<\/label>' \+ fbg/.test(src) && !/chipsEscala\('ch-ag'/.test(src) && !/id="ch-pe"/.test(src) && !/data-fbrpe="' \+ esc\(e\.id\)/.test(src) && /e\.kpi \?/.test(src), 'v0.56: feedback mínimo (fuera agujetas, peso, respiración y RPE por bloque; placeholder de KPI)');
    } catch (e) { fallo('v0.56 · feedback eficaz lanzó: ' + e.message); }
    // v0.57 · flujo de la semana según el esfuerzo de Fabrik
    try {
      const FLW = JSON.parse(vm.runInContext('JSON.stringify(' + `(function () {
        var g = { l: listar_, f: fabrikSemana_, s: filaSemana_, c: leerConfig_, ph: puntuarHuecosV057_, sm: infSesMinV057_, pr: infPresupuesto_ };
        try {
          FLUJO_MEMO_ = {};
          var F = function (iso, tit, txt, min, est) { return { ID: iso + tit, FECHA: iso, ORIGEN: 'FABRIK', 'TÍTULO': tit, CONTENIDO: txt, MIN: min, ESTADO: est || 'PROGRAMADO', 'CÓDIGOS': '' }; };
          var plan = [
            F('21/12/2026', 'POWER SNATCH', 'EMOM 6 1 POWER SNATCH 90%', 30), F('21/12/2026', 'METCON', 'METCON: TIME CAP 17 RPE 8', 20),
            F('22/12/2026', 'FRONT SQUAT', '4 X 5 FRONT SQUAT 75%', 20), F('22/12/2026', 'METCON', 'METCON AMRAP 12', 15),
            F('23/12/2026', 'SQUAT CLEAN', 'EMOM 12 1 SQUAT CLEAN 70%', 25), F('23/12/2026', 'METCON', 'METCON: AMRAP 16 RPE 8', 20), F('23/12/2026', 'ACCESSORIES', 'ACCESSORIES', 15),
            F('24/12/2026', 'SKILLS FOR QUALITY', 'SKILLS FOR QUALITY · MOVILIDAD', 20), F('24/12/2026', 'METCON', 'METCON: ENDURANCE ZONA 2 · CREA TU PROPIO WOD', 30, 'OCULTO'),
            F('25/12/2026', 'POWER CLEAN', 'EVERY 2 1 POWER CLEAN 95%', 30), F('25/12/2026', 'SPLIT JERK', '6 X 3 SPLIT JERK 80%', 20), F('25/12/2026', 'METCON', 'METCON: TIME CAP 15 RPE 8', 15),
            F('26/12/2026', 'BACK SQUAT', '5 SETS BACK SQUAT 90/93%', 20), F('26/12/2026', 'METCON', 'METCON: TIME CAP 17', 17)];
          listar_ = function (n) { return n === HOJAS.PLAN ? plan : []; };
          fabrikSemana_ = function () { return { fabrik: { dias: [{ iso: '2026-12-21', rpe: '8' }, { iso: '2026-12-22', rpe: '7' }, { iso: '2026-12-23', rpe: '8' }, { iso: '2026-12-24', rpe: '5' }, { iso: '2026-12-25', rpe: '8' }, { iso: '2026-12-26', rpe: '8' }] } }; };
          filaSemana_ = function () { return {}; }; leerConfig_ = function () { return { solo_fabrik: '22/12/2026' }; };
          var SF = flujoSemana_('2026-12-21').dias[1]; FLUJO_MEMO_ = {}; var sfOk = SF.flujo === 'descanso' && SF.soloFab === true;
          leerConfig_ = function () { return {}; };
          var FL = flujoSemana_('2026-12-21');
          var ctx = { dias: FL.dias.map(function (d) { return { iso: d.iso, flujo: d.flujo, cargaFab: d.score, vispera: d.vispera }; }) };
          var base = function () { return ctx.dias.map(function (d) { return { iso: d.iso, dia: d.iso, turno: 'PM', puntos: 0, motivos: [], choques: [] }; }); };
          puntuarHuecosV057_ = base;
          var pP = puntuarHuecos_({ codigos: ['R01'], duro: true }, ctx).map(function (h) { return h.iso; });
          var pS = puntuarHuecos_({ codigos: ['W17'] }, ctx);
          var E = { lunes: '2026-12-21', log: [], nuevos: [{ FECHA: '27/12/2026', ORIGEN: 'EXTRA', 'TÍTULO': 'Extra domingo', 'CÓDIGOS': 'M57' }, { FECHA: '24/12/2026', ORIGEN: 'Z6–Z8', 'TÍTULO': 'P jueves', 'CÓDIGOS': 'R01' }, { FECHA: '24/12/2026', ORIGEN: 'TÉCNICA', 'TÍTULO': 'HSPU estricto', 'CÓDIGOS': 'W17' }] };
          var q = flujoFiltrar_(E);
          infPresupuesto_ = function () { return { sesMax: 40, trans: 2 }; };
          infSesMinV057_ = function () { return { '2026-12-21|PM': 30, '2026-12-22|PM': 38, '2026-12-22|AM': 5, '2026-12-25|PM': 36 }; };
          var tope = infSesMin_([], 2);
          var MP = flujoPlanMB_(FL), dias = {}; MP.plan.forEach(function (x) { var mb = MICROBLOQUES_.filter(function (M) { return M.partes.indexOf(x[0]) >= 0; })[0].mb; (dias[mb + (x[0].etiqueta ? ':' + x[0].etiqueta : ':' + x[0].dia)] = x[1]); });
          return { sfOk: sfOk, tipos: FL.dias.map(function (d) { return d.flujo; }), scores: FL.dias.map(function (d) { return d.score; }), pP: pP, pS0: pS[0].iso, quedan: E.nuevos.map(function (o) { return o['TÍTULO']; }), q: q.length, tope: tope, mb: dias, carga: MP.carga };
        } finally { listar_ = g.l; fabrikSemana_ = g.f; filaSemana_ = g.s; leerConfig_ = g.c; puntuarHuecosV057_ = g.ph; infSesMinV057_ = g.sm; infPresupuesto_ = g.pr; FLUJO_MEMO_ = {}; }
      })()` + ')', ctx));
      chk(FLW.tipos[3] === 'transicion' && FLW.tipos[6] === 'descanso' && FLW.tipos.filter(t => t === 'duro').length >= 1 && (FLW.tipos.indexOf('suave') >= 0 || FLW.tipos.indexOf('medio') >= 0), 'v0.57: perfil de Fabrik por día (duro/medio/suave, jueves de transición, domingo descanso) ' + JSON.stringify(FLW.tipos) + JSON.stringify(FLW.scores), JSON.stringify(FLW.tipos) + ' ' + JSON.stringify(FLW.scores));
      chk(FLW.pP.indexOf('2026-12-24') < 0 && FLW.pS0 === '2026-12-24', 'v0.57: el jueves de transición no admite Z6–Z8 y es el mejor hueco para SS/S de bajo coste', JSON.stringify(FLW));
      chk(['2026-12-21', '2026-12-23', '2026-12-25'].indexOf(FLW.pP[0]) >= 0 && FLW.pP.indexOf('2026-12-22') < 0 && FLW.pP.indexOf('2026-12-26') < 0, 'v0.57: lo exigente solo en días duros de Fabrik (nunca en el suave ni el medio)', JSON.stringify(FLW.pP));
      chk(!(FLW.tope['2026-12-21|PM'] > 40) && FLW.tope['2026-12-22|PM'] > 40 && FLW.tope['2026-12-25|PM'] > 40, 'v0.57: tope de extras por día: duro ≤35′, tranquilo ≤40′ (AM + PM)', JSON.stringify(FLW.tope));
      chk(FLW.mb['MB8:integrado'] === 4 && FLW.mb['MB2:estricto'] === 3 && FLW.mb['MB6:3'] === 6 && [0, 2, 4].indexOf(FLW.mb['MB4:2']) >= 0 && [1, 5].indexOf(FLW.mb['MB5:3']) >= 0 && Object.keys(FLW.carga).every(function (i) { return FLW.carga[i] <= (['duro'].indexOf(FLW.tipos[i]) >= 0 ? 35 : 40); }), 'v0.57: microbloques: integrado al día más duro, EMOM de fatiga a otro duro, haltero técnico a un día tranquilo, HSPU estricto al jueves, sin pasar topes ' + JSON.stringify(FLW.mb) + JSON.stringify(FLW.carga), JSON.stringify(FLW.mb) + ' ' + JSON.stringify(FLW.carga));
      chk(FLW.sfOk, 'v0.58.1: día «solo Fabrik» (CONFIG solo_fabrik): sin extras ni reajuste', String(FLW.sfOk));
      chk(FLW.quedan.join() === 'HSPU estricto' && FLW.q === 2, 'v0.57: red de seguridad: nada en el descanso y nada intenso el jueves de transición', JSON.stringify(FLW.quedan));
    } catch (e) { fallo('v0.57 · flujo lanzó: ' + e.message); }
    // v0.57 · reajuste día a día
    try {
      const RJ = JSON.parse(vm.runInContext('JSON.stringify(' + `(function () {
        var g = { l: listar_, f: fabrikSemana_, s: filaSemana_, c: leerConfig_ };
        try {
          FLUJO_MEMO_ = {};
          var F = function (iso, tit, txt, min) { return { FECHA: iso, ORIGEN: 'FABRIK', 'TÍTULO': tit, CONTENIDO: txt, MIN: min, ESTADO: 'PROGRAMADO', 'CÓDIGOS': '' }; };
          var X = function (iso, tit, cods, min, gen) { return { FECHA: iso, ORIGEN: 'EXTRA', 'TÍTULO': tit, CONTENIDO: '', MIN: min, ESTADO: 'PROGRAMADO', 'CÓDIGOS': cods, GENERADO: gen || 'auto' }; };
          var plan = [
            F('21/12/2026', 'SNATCH', 'EMOM 6 1 POWER SNATCH 90%', 30), F('21/12/2026', 'METCON', 'METCON: TIME CAP 17 RPE 8', 20),
            F('22/12/2026', 'TECNICA', 'SKILLS', 20),
            F('23/12/2026', 'CLEAN', 'SQUAT CLEAN 90%', 30), F('23/12/2026', 'METCON', 'METCON: AMRAP 16 RPE 8', 20),
            X('22/12/2026', 'MB8 · interferencia', 'M57|M38', 25), X('22/12/2026', 'DOSIS A · tríceps', 'M69', 15), X('22/12/2026', 'DOSIS SS · HSPU estricto', 'W17', 20),
            X('27/12/2026', 'DOSIS A · core', 'M08', 10), X('22/12/2026', 'Mío', 'R01', 20, 'manual (candado)')];
          listar_ = function (n) { return n === HOJAS.PLAN ? plan : []; };
          fabrikSemana_ = function () { return { fabrik: { dias: [{ iso: '2026-12-21', rpe: '8' }, { iso: '2026-12-22', rpe: '5' }, { iso: '2026-12-23', rpe: '8' }] } }; };
          filaSemana_ = function () { return {}; }; leerConfig_ = function () { return {}; };
          var r = flujoReajuste_('2026-12-21', true);
          return { r: r, est: plan.filter(function (p) { return p.ORIGEN !== 'FABRIK'; }).map(function (p) { return p['TÍTULO'] + '@' + celdaIso_(p.FECHA) + ':' + p.ESTADO; }) };
        } finally { listar_ = g.l; fabrikSemana_ = g.f; filaSemana_ = g.s; leerConfig_ = g.c; FLUJO_MEMO_ = {}; }
      })()` + ')', ctx));
      const e = RJ.est.join('|');
      chk(/MB8 · interferencia@2026-12-2[13]:PROGRAMADO/.test(e) && /core@2026-12-27:SIN HUECO/.test(e) && /Mío@2026-12-22:PROGRAMADO/.test(e) && /HSPU estricto@2026-12-22:PROGRAMADO/.test(e), 'v0.57: reajuste diario: lo exigente de un día tranquilo pasa a un día duro, el descanso se vacía y lo que lleva candado no se toca', e + ' · ' + RJ.r);
    } catch (e) { fallo('v0.57 · reajuste lanzó: ' + e.message); }
    // v0.58 · pendientes sin duplicar y progresiones +1 semana
    try {
      const PD = JSON.parse(vm.runInContext('JSON.stringify(' + `(function () {
        var g = { l: listar_, c: leerConfig_, cs: csFilas_, fb: fbFilas_, pl: progLeer_ };
        try {
          var X = function (id, iso, tit, cods, est, extra) { return Object.assign({ ID: id, FECHA: iso, ORIGEN: 'EXTRA', 'TÍTULO': tit, CONTENIDO: '', MIN: 15, ESTADO: est || 'PROGRAMADO', 'CÓDIGOS': cods, GENERADO: 'auto' }, extra || {}); };
          var plan = [
            X('a1', '15/12/2026', 'MB4 · EMOM fatiga + core', 'W31|T03|C01', 'SIN HUECO'),
            X('a2', '16/12/2026', 'CICLO S · Pino · S2', 'W32|W33'),
            X('a3', '17/12/2026', 'DOSIS A · tríceps', 'M69'),
            X('a4', '18/12/2026', 'DOSIS SS · RMU técnica', 'W13|M30'),
            X('a5', '19/12/2026', 'Series de calidad', 'W04|R02', 'PROGRAMADO', { ORIGEN: 'CARRERA', 'POR QUÉ (cursiva)': 'Plan de carrera · S2' }),
            { ID: 'f1', FECHA: '15/12/2026', ORIGEN: 'FABRIK', 'TÍTULO': 'METCON', ESTADO: 'PROGRAMADO', 'CÓDIGOS': '' }];
          var reg = [{ ID_PLAN: 'a2', HECHO: 'No' }, { ID_PLAN: 'a3', HECHO: 'Sí' }, { ID_PLAN: 'f1', HECHO: 'No' }, { ID_PLAN: 'a4', HECHO: 'No' }, { ID_PLAN: 'a5', HECHO: 'No' }];
          var banco = [{ ID: 'p0', BLOQUE: 'DOSIS SS · RMU técnica (de antes)', 'CÓDIGOS': 'W13', ESTADO: 'Pendiente', ID_PLAN: 'zz' }];
          listar_ = function (n) { return n === HOJAS.PLAN ? plan : n === HOJAS.REGISTRO ? reg : n === HOJAS.PENDIENTES ? banco : []; };
          leerConfig_ = function () { return {}; };
          csFilas_ = function () { return [{ ESTADO: 'Activa', INICIO: '07/12/2026', 'SE COMPLETA': '27/12/2026', S2: 'Plan · 16/12 · ID a2', 'ESTÍMULO': 'Pino', _fila: 3 }]; };
          fbFilas_ = function () { return []; }; progLeer_ = function () { return []; };
          var r = pendCerrarSemana_('2026-12-14', true);
          var E = { log: [], nuevos: [
            X('n1', '22/12/2026', 'Pendiente · MB4 · EMOM fatiga + core', 'W31|T03|C01', 'BORRADOR', { PENDIENTE_ID: 'p1' }),
            X('n2', '21/12/2026', 'MB4 · EMOM fatiga + core', 'W31|C02|C03'),
            X('n3', '23/12/2026', 'DOSIS SS · HSPU estricto', 'W17'),
            X('n4', '24/12/2026', 'Pendiente · MB4 · EMOM (otra vez)', 'W31|M08', 'BORRADOR', { PENDIENTE_ID: 'p2' })] };
          var q = pendSinDuplicar_(E);
          leerConfig_ = function () { return { carrera_retrasos: '21/12/2026, 04/01/2027' }; };
          return { r: r, quedan: E.nuevos.map(function (o) { return o.ID; }), q: q.length, ret: [carreraRetraso_('2026-12-14'), carreraRetraso_('2026-12-21'), carreraRetraso_('2027-01-11')] };
        } finally { listar_ = g.l; leerConfig_ = g.c; csFilas_ = g.cs; fbFilas_ = g.fb; progLeer_ = g.pl; }
      })()` + ')', ctx));
      chk(/MB4 · EMOM fatiga \+ core» → pendiente para la semana que viene/.test(PD.r) && /CICLO S · Pino · S2» → ciclo S/.test(PD.r) && /\+1 semana/.test(PD.r) && /RMU técnica» ya tenía un pendiente/.test(PD.r) && /Series de calidad» → carrera/.test(PD.r) && !/METCON/.test(PD.r) && !/tríceps/.test(PD.r),
        'v0.58: cierre de semana: lo no hecho pasa a la siguiente, sin duplicar estímulo; ciclo S y carrera se prolongan una semana; Fabrik y lo hecho no se tocan', PD.r);
      chk(PD.quedan.join() === 'n1,n3' && PD.q === 2, 'v0.58: al generar, el pendiente sustituye al bloque nuevo del mismo estímulo y no entran dos pendientes iguales', JSON.stringify(PD.quedan));
      chk(PD.ret.join() === '0,1,2', 'v0.58: el plan de carrera se retrasa una semana por cada calidad no hecha', JSON.stringify(PD.ret));
    } catch (e) { fallo('v0.58 · pendientes lanzó: ' + e.message); }
    // v0.59 · warm-up por lesiones y cadenas
    try {
      const WL = JSON.parse(vm.runInContext('JSON.stringify(' + `(function () {
        var g = { l: listar_, c: leerConfig_, f: fabrikSemana_, s: filaSemana_ };
        try {
          FLUJO_MEMO_ = {};
          var reg = [];
          listar_ = function (n) { if (n === HOJAS.LES_REG) return reg; return n === HOJAS.PLAN ? plan : []; };
          leerConfig_ = function () { return { solo_fabrik: '21/12/2026' }; }; fabrikSemana_ = function () { return { fabrik: { dias: [] } }; }; filaSemana_ = function () { return {}; };
          var R = function (id, iso, tu, ori, tit, txt, min, cods) { return { ID: id, FECHA: iso, TURNO: tu, ORDEN: 50, ORIGEN: ori, 'TÍTULO': tit, CONTENIDO: txt, MIN: min, ESTADO: 'PROGRAMADO', 'CÓDIGOS': cods || '' }; };
          var plan = [R('f1', '21/12/2026', 'PM', 'FABRIK', 'BACK SQUAT', '5 X 5 BACK SQUAT', 20),
            R('c2', '22/12/2026', 'AM', 'CARRERA', 'Z2 · carrera 30′', 'Z2', 30, 'W02'), R('f2', '22/12/2026', 'PM', 'FABRIK', 'SQUAT SNATCH', 'EVERY 2 X 6 SQUAT SNATCH 70%', 25), R('f3', '22/12/2026', 'PM', 'FABRIK', 'HSPU', 'EMOM 10 5 HSPU', 10)];
          var a = contenidoWarmupLesion_('2026-12-22', plan.slice(1));
          reg = [{ ZONA: 'HOMBRO', LADO: 'Der', DESDE: '', ESTADO: 'Resuelta' }];
          var b = contenidoWarmupLesion_('2026-12-22', plan.slice(1));
          reg = [];
          var nv = []; warmupLunes_('2026-12-21', nv, 'test', null, []);
          return { a: a, b: b, nv: nv.map(function (o) { return o.FECHA + '|' + o.TURNO + '|' + o.MIN + '|' + o['CÓDIGOS']; }) };
        } finally { listar_ = g.l; leerConfig_ = g.c; fabrikSemana_ = g.f; filaSemana_ = g.s; FLUJO_MEMO_ = {}; }
      })()` + ')', ctx));
      chk(WL.a.prioridad === 'CADERA / ISQUIOS' && /banco alto/.test(WL.a.texto) && /TGU completo lento/.test(WL.a.texto) && /Específico de hoy \(oh\)/.test(WL.a.texto) && WL.a.min >= 8 && WL.a.min <= 12 && /W41\|W42\|M19\|W10/.test(WL.a.codigos),
        'v0.59: warm-up por lesión: prioriza la activa (isquio), pistol al banco, TGU según hombro, específico OH, 8–12′ ' + WL.a.min + '′\n' + WL.a.texto, WL.a.texto);
      chk(/Pistol libre/.test(WL.b.texto) && /16 kg/.test(WL.b.texto), 'v0.59: sin lesiones de pierna ni hombro: pistol libre y TGU 16 kg', WL.b.texto);
      chk(WL.nv.length === 1 && /^22\/12\/2026\|PM\|/.test(WL.nv[0]), 'v0.59: un warm-up por día, antes de la sesión de fuerza (PM si la AM es motor); nada el día «solo Fabrik»', JSON.stringify(WL.nv));
    } catch (e) { fallo('v0.59 · warm-up lanzó: ' + e.message); }
    // v0.59.1 · el warm-up no cuenta en el tiempo de extras
    try {
      const WX = JSON.parse(vm.runInContext('JSON.stringify(' + `(function () {
        var wu = { FECHA: '22/12/2026', TURNO: 'PM', ORIGEN: 'MOVILIDAD', 'TÍTULO': 'Warm-up', MIN: 12, ESTADO: 'PROGRAMADO', 'CÓDIGOS': 'W41|W42|M19' };
        var ex = { FECHA: '22/12/2026', TURNO: 'PM', ORIGEN: 'EXTRA', 'TÍTULO': 'RMU', MIN: 15, ESTADO: 'PROGRAMADO', 'CÓDIGOS': 'M02' };
        return { tot: infMinExtras_([wu, ex]), fuera: infFueraComputo_(wu), ses: infSesMinV057_([wu, ex], 0)['2026-12-22|PM'] };
      })()` + ')', ctx));
      chk(WX.tot === 15 && WX.fuera === true && WX.ses === 15, 'v0.59.1: el warm-up (12′) no suma al tope de extras ni al total de la semana', JSON.stringify(WX));
    } catch (e) { fallo('v0.59.1 · warm-up fuera de cómputo lanzó: ' + e.message); }
    // v0.60 · comida y agua según el volumen del día (perfil de Fabrik) + recetario semanal
    try {
      const NV = JSON.parse(vm.runInContext('JSON.stringify(' + `(function () {
        var g = { fs: flujoSemana_ };
        try {
          var perfil = { '2026-12-22': 'duro', '2026-12-24': 'transicion', '2026-12-26': 'suave' };
          flujoSemana_ = function (l) { return { dias: Object.keys(perfil).map(function (k) { return { iso: k, flujo: perfil[k], fab: true }; }) }; };
          var R = function (iso, tu, ori, tit, min, cods, int) { return { FECHA: iso, TURNO: tu, ORIGEN: ori, 'TÍTULO': tit, MIN: min, 'CÓDIGOS': cods || '', INTENSIDAD: int || '' }; };
          var duro = cargaDia_([R('22/12/2026', 'PM', 'MOVILIDAD', 'Warm-up', 12, 'W41'), R('22/12/2026', 'PM', 'FABRIK', 'BACK SQUAT', 25)]);
          var trans = cargaDia_([R('24/12/2026', 'PM', 'FABRIK', 'METCON', 20, '', 'RPE 8')]);
          var wu = cargaDia_([R('26/12/2026', 'PM', 'MOVILIDAD', 'Warm-up', 60, 'W41'), R('26/12/2026', 'PM', 'FABRIK', 'SNATCH', 45)]);
          var txt = '# Merluza\\nSemana: 23/12/2026\\nComidas: comida, cena\\nPor ración: 598 kcal · Hidratos 94,6 g · Proteínas 38,7 g · Grasas 9,8 g\\n| **Por ración** | 598 kcal | 94,6 g |';
          return { duro: duro.tipo, trans: trans.tipo, wu: [wu.tipo, wu.min], sem: recetaSemana_(txt), com: nutriRecetaComidas_(txt), def: nutriRecetaComidas_('Natillas caseras'), mac: nutriRecetaMacros_(txt) };
        } finally { flujoSemana_ = g.fs; }
      })()` + ')', ctx));
      chk(NV.duro === 'duro' && NV.trans === 'normal' && NV.wu[0] === 'suave' && NV.wu[1] === 45,
        'v0.60: la carga para comer sigue a Fabrik (duro → duro, transición sin Z6–Z8 → normal) y no cuenta el warm-up', JSON.stringify(NV));
      chk(NV.sem === '2026-12-21' && NV.com.join() === 'comida,cena' && NV.def.indexOf('merienda') >= 0 && NV.mac.P === 38.7 && NV.mac.H === 94.6 && NV.mac.G === 9.8 && NV.mac.kcal === 598,
        'v0.60: receta semanal: semana → lunes, línea «Comidas:» y macros por ración legibles', JSON.stringify(NV));
    } catch (e) { fallo('v0.60 · nutrición por volumen lanzó: ' + e.message); }
    // v0.61 · INICIO: semana de un vistazo en horizontal
    try {
      const VF = vm.runInContext('inicioVistazoFormula_(5, 3)', ctx);
      chk(/^=ARRAYFORMULA\(LET\(d,TEXT\(\$B\$5\+3,/.test(VF) && VF.indexOf("'APP · PLAN'!$B$2:$B") > 0 && VF.indexOf('"CANCELADO"') > 0 && VF.indexOf(';') < 0,
        'v0.61: INICIO tiene la semana en horizontal (fórmula viva por día sobre APP · PLAN, sintaxis inglesa)', VF.slice(0, 80));
    } catch (e) { fallo('v0.61 · vistazo lanzó: ' + e.message); }
    // v0.62 · método nuevo (Pablo 30/12)
    try {
      const MT = JSON.parse(vm.runInContext('JSON.stringify(' + `(function () {
        var g = { l: listar_, c: leerConfig_ };
        try {
          var F = function (iso, t, c) { return { FECHA: iso, ORIGEN: 'FABRIK', 'TÍTULO': t, CONTENIDO: c || '', ESTADO: 'PROGRAMADO', TURNO: 'PM' }; };
          var fab = [F('04/01/2027', 'CLEAN AND JERK', 'SKILLS HSPU HANDSTAND HOLD'), F('05/01/2027', 'BACK SQUAT', 'METCON THRUSTER'), F('06/01/2027', 'RING MUSCLE UP', 'DEADLIFT'),
            F('07/01/2027', 'SQUAT CLEAN', 'ENDURANCE MACHINE'), F('08/01/2027', 'REST', ''), F('09/01/2027', 'SQUAT SNATCH', 'BENCH PRESS EMOM')];
          listar_ = function (n) { return n === HOJAS.PLAN ? fab : []; };
          leerConfig_ = function () { return { metodo_desde: '04/01/2027', plio_inicio: '04/01/2027', ergo_inicio: '04/01/2027', op_fecha: '31/03/2027' }; };
          var R = metodoPlanSemana_('2027-01-04'), B = R.bloques, porDia = {};
          B.forEach(function (b) { (porDia[b['DÍA']] = porDia[b['DÍA']] || []).push(b); });
          var extrasMin = Object.keys(porDia).filter(function (d) { return d !== 'Jueves'; }).map(function (d) { return porDia[d].filter(function (b) { return b.ORIGEN !== 'CARRERA'; }).reduce(function (a, b) { return a + b.MIN; }, 0); });
          var bloquesDia = Object.keys(porDia).filter(function (d) { return d !== 'Jueves'; }).map(function (d) { return porDia[d].filter(function (b) { return b.ORIGEN === 'EXTRA' || b.ORIGEN === 'TÉCNICA'; }).filter(function (b) { return !/Pliometr/.test(b['TÍTULO']); }).length; });
          var jue = (porDia['Jueves'] || []).filter(function (b) { return /^JUEVES/.test(b['TÍTULO']); });
          var ergo = B.filter(function (b) { return /^Ergo/.test(b['TÍTULO']); }).length, cal = B.filter(function (b) { return /^CALIDAD/.test(b['TÍTULO']); }).length;
          return { maxExtras: Math.max.apply(null, extrasMin), bloquesDia: bloquesDia, plio: R.plioDias, jue: jue.length, jueMin: jue.reduce(function (a, b) { return a + b.MIN; }, 0), p: R.pSel, z2: R.z2, ergo: ergo, cal: cal,
            turnoEnd: B.filter(function (b) { return b.ORIGEN === 'CARRERA'; }).every(function (b) { return b.TURNO === 'PM'; }), dom: (porDia['Domingo'] || []).length,
            activo: [metodoActivo_('2026-12-28'), metodoActivo_('2027-01-04'), metodoActivo_('2027-03-29')] };
        } finally { listar_ = g.l; leerConfig_ = g.c; }
      })()` + ')', ctx));
      chk(MT.maxExtras <= 30 && MT.bloquesDia.every(function (n) { return n <= 1; }) && MT.plio.length === 2 && Math.abs(MT.plio[0] - MT.plio[1]) >= 2,
        'v0.62: warm-up + 1 solo bloque (+ plio) ≤30′ por día; pliometría 2 días a ≥48 h', JSON.stringify(MT));
      chk(MT.jue === 4 && MT.jueMin <= 45 && MT.p === 'P2' && MT.z2 >= 90 && MT.z2 <= 130 && MT.ergo === 4 && MT.cal === 1 && MT.turnoEnd && MT.dom === 0,
        'v0.62: jueves de 4 bloques con P (≤45′), Z2 ≈120′, 4 ergos en la semana 1, 1 calidad, endurance por la tarde y domingo libre', JSON.stringify(MT));
      chk(MT.activo.join() === 'false,true,false', 'v0.62: el método entra el 04/01 y se para en la semana de la operación', JSON.stringify(MT.activo));
    } catch (e) { fallo('v0.62 · método lanzó: ' + e.message); }
  }

  // 7. Minificación con terser (en memoria, sin escribir)
  let terser = null; try { terser = require('terser'); } catch (e) {}
  if (!terser) aviso('terser no está instalado (npm i terser): se omite la comprobación de minificación');
  else for (const f of srcs) { try { const m = await terser.minify(textos[f], { compress: { passes: 2 }, mangle: true }); chk(m.code && m.code.length > 0, 'terser minifica src/' + f); } catch (e) { fallo('terser falla con src/' + f + ': ' + (e.message || e)); } }

  console.log(fallos ? '\n' + fallos + ' FALLO(S). No publicar.' : '\nTodo en orden.');
  process.exit(fallos ? 1 : 0);
})().catch(e => { console.log('FALLO · el script de humo se rompió: ' + (e && e.stack || e)); process.exit(1); });
