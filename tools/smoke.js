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

  // 7. Minificación con terser (en memoria, sin escribir)
  let terser = null; try { terser = require('terser'); } catch (e) {}
  if (!terser) aviso('terser no está instalado (npm i terser): se omite la comprobación de minificación');
  else for (const f of srcs) { try { const m = await terser.minify(textos[f], { compress: { passes: 2 }, mangle: true }); chk(m.code && m.code.length > 0, 'terser minifica src/' + f); } catch (e) { fallo('terser falla con src/' + f + ': ' + (e.message || e)); } }

  console.log(fallos ? '\n' + fallos + ' FALLO(S). No publicar.' : '\nTodo en orden.');
  process.exit(fallos ? 1 : 0);
})().catch(e => { console.log('FALLO · el script de humo se rompió: ' + (e && e.stack || e)); process.exit(1); });
