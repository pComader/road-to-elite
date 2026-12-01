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
  if (cargado) ['doPost', 'doGet', 'accion_', 'semanaCompleta_', 'semanaCacheada_', 'guardarRegistro_', 'registrarDia_', 'cargarFabrikSemana_', 'generarExtras_', 'noHacer_', 'usoRegistrar_']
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
  ['inicio', 'semana', 'registrar', 'registrar_dia', 'cambio', 'no_hacer', 'intercambiar', 'cargar_fabrik', 'generar_extras', 'uso', 'deathnote_responder']
    .forEach(c => chk(casos.includes(c), "flujo en el router: '" + c + "'"));
  if (casos.includes('arranque')) ok("flujo en el router: 'arranque'");

  // 5. Front: sintaxis y funciones
  const srcs = fs.readdirSync(path.join(R, 'src')).filter(f => f.endsWith('.js'));
  const textos = {};
  srcs.forEach(f => { textos[f] = leer('src/' + f); try { new vm.Script(textos[f], { filename: f }); ok('src/' + f + ' compila'); } catch (e) { fallo('src/' + f + ' con error de sintaxis: ' + e.message); } });
  ['api', 'cargar', 'vaciarCola', 'usoContar', 'usoVolcar'].forEach(n => chk(new RegExp('function\\s+' + n + '\\s*\\(').test(textos['core.js'] || ''), 'core.js define ' + n));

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
