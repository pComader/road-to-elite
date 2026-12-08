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
      chk(Math.abs(R1.ss - (0.9 + 0.75 + 1 + 0) / 4) < 0.01 && /Agarre:0/.test(R1.pil), '% SS = media de Motor/HSPU/RMU/Agarre (4.º pilar, v0.49) contra el OBJETIVO (no contra el mínimo)', R1.pil + ' · ' + R1.ss);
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
      chk(I.filas.filter(x => x.tier === 'SS').length === 11 && I.filas.some(x => x.id === 'AGR-DED') && sj && sj.prog === 'sí', 'informe: 11 filas SS (agarre incluido, v0.49) + el ciclo S abierto (2 exposiciones = sí)', I.filas.map(x => x.id + ':' + x.prog).join(' '));
      chk(hs && hs.prog !== 'sí' && /tope HSPU 70 → semana del 14\/12/.test(hs.porque), 'informe: si no está programado da motivo y cuándo entra', hs && hs.porque);
      chk(I.filas.every(x => ['est', 'prog', 'vol', 'porque', 'objetivo'].every(k => x[k] && !/\n/.test(x[k]))), 'informe: una línea por celda');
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
      chk(dC && dP && [dC, dP].every(d => d.tier === 'S' && d.per === 'Semana' && d.min === 1 && d.opt === 2 && d.tope >= 2), 'v0.49: S-C2B y S-PISTOL en el catálogo S (semana, 2 exposiciones, suelo 1)', JSON.stringify(cat));
      const cs = J("CICLOS_S_.filter(function (x) { return /^(S-C2B|S-PISTOL)$/.test(x.id); }).map(function (x) { return { id: x.id, fam: x.fam, c: x.c, min: x.min, s: x.s.length, kpi: !!x.kpi, v: x['var'], t: x.s.join(' ') + ' ' + x.ciencia, op: x.op, por: CS_POR_[x.id] === x }; })");
      const cC = cs.find(x => x.id === 'S-C2B'), cP = cs.find(x => x.id === 'S-PISTOL');
      chk(cC && cP && cC.c === 'M01' && cP.c === 'M19' && cC.fam === 'tiron' && cs.every(x => x.s === 3 && x.kpi && x.por && x.min >= 10 && x.min <= 12 && x.op.length), 'v0.49: dos ciclos S de 3 semanas (C2B → M01 tirón, pistol → M19) con KPI, variable, permisos y CS_POR_', JSON.stringify(cs.map(x => [x.id, x.fam, x.c, x.min])));
      chk(/reps sin romper en fatiga/.test(cC.v) && cP.v === 'asistencia/contrapeso' && /3 × máx\. de calidad/.test(cP.t) && /10\+10 sin contrapeso/.test(vm.runInContext("CS_POR_['S-PISTOL'].kpi", ctx)) && />3\/10/.test(cP.t), 'v0.49: una variable por ciclo y regla de rodilla (>3/10 corta) en el ciclo del pistol');
      chk(dU && !/PISTOL/.test(dU.re) && !/(^|\|)(M19|FB13)(\||$)/.test(dU.cods) && /FB14/.test(dU.cods) && dC.cods === 'M01' && /M19/.test(dP.cods), 'v0.49: pistols ya no están en A (A-UNI sin PISTOL, M19 ni FB13)', JSON.stringify(dU));
      const v = (id, r) => { ctx.__r = r; return J("dsValorFila_(dsCatalogo_().filter(function (d) { return d.id === '" + id + "'; })[0], __r)"); };
      const met = (txt, extra) => Object.assign({ ID: 'x', FECHA: '2026-12-08', TURNO: 'PM', ESTADO: 'PROGRAMADO', ORIGEN: 'FABRIK', 'CÓDIGOS': '', 'TÍTULO': 'C · METCON', MIN: 15, CONTENIDO: txt }, extra || {});
      const mC = v('S-C2B', met('C · METCON\nAMRAP 12\n5 CHEST TO BAR\n10 CAL ROW')), sC = v('S-C2B', met('B · SKILL\n5 X 3 C2B ESTRICTOS', { 'TÍTULO': 'B · SKILL' })), nC = v('S-C2B', met('C · METCON\n10 PULL-UPS\n10 BURPEES'));
      chk(mC.v === 1 && /metcon/.test(mC.nota) && sC.v === 1 && !/metcon/.test(sC.nota) && nC.v === 0, 'v0.49: «5 CHEST TO BAR» (y «C2B») en un metcon de Fabrik cuenta como fatiga C2B; pull-ups no', JSON.stringify([mC, sC, nC]));
      const mP = v('S-PISTOL', met('C · METCON\n3 ROUNDS\n10 PISTOLS\n10 CAL')), uP = v('S-UNI'.replace('S-UNI', 'A-UNI'), met('C · METCON\n3 ROUNDS\n10 PISTOLS\n10 CAL')), eP = v('S-PISTOL', { ID: 'e', FECHA: '2026-12-09', TURNO: 'PM', ESTADO: 'PROGRAMADO', ORIGEN: 'EXTRA', 'CÓDIGOS': 'M19', 'TÍTULO': 'Pistols', MIN: 10, CONTENIDO: '' });
      chk(mP.v === 0.5 && uP.v === 0 && eP.v === 1, 'v0.49: pistols de Fabrik cuentan a S-PISTOL (no a A-UNI) y el bloque propio M19 cuenta entero', JSON.stringify([mP, uP, eP]));
      // vistas: cobertura (polígono / ciclo y carencias / informe) y carencias sembradas
      const cob = J("dsCobertura_('2026-12-07', [], [], {}).filter(function (c) { return /^(S-C2B|S-PISTOL)$/.test(c.id); }).map(function (c) { return [c.id, c.tier, c.min]; })");
      chk(cob.length === 2 && cob.every(c => c[1] === 'S' && c[2] === 1), 'v0.49: aparecen en la cobertura S (polígono, ciclo y carencias, informe)', JSON.stringify(cob));
      const fo = J("focoCarencias_().filter(function (c) { return /C2B|Pistol/i.test(c.carencia); }).map(function (c) { return c.tier + ':' + c.carencia; })");
      chk(fo.length === 2 && fo.every(x => /^S:/.test(x)), 'v0.49: APP · CARENCIAS (semilla por catálogo) trae C2B y Pistol squat como S', JSON.stringify(fo));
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
      chk(ag && ag.tier === 'SS' && ag.propio && ag.obj === 2 && /120″/.test(ag.kpi) && !cat.some(x => x.tier === 'A') && !cat.some(x => /^(A-AGARRE|S-PLIO)$/.test(x.id)), 'v0.49: agarre es SS (AGR-DED, 2 exposiciones, KPI) y sale de A; S-PLIO ya no está en el catálogo', JSON.stringify(cat));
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
      chk(AG.nv.length === 2 && !dd.some(d => AG.pr.includes(d)) && Math.abs(Date.parse(dd[1]) - Date.parse(dd[0])) >= 2 * 864e5 && AG.it && AG.it.e === 'sí', 'v0.49: 2 exposiciones de agarre, ≥48 h entre ellas y fuera de la víspera de RMU/cuerda', JSON.stringify(AG.nv.map(x => [x.iso, x.tipo])));
      chk(AG.nv[0].iso === '2026-12-07' && AG.nv[0].tipo === 'L' && /LIGERO/.test(AG.nv[0].c) && AG.nv[1].tipo === 'R' && /2′20″/.test(AG.nv[1].c) && /Extensores/.test(AG.nv[1].c), 'v0.49: saturación de agarre (día con 175 ≥ 70) → solo extensores/ligero; la otra es R con su progresión (S2 +20″)', JSON.stringify(AG.nv.map(x => [x.iso, x.tipo, x.c.split('\n')[0]])));
      chk(J("[agrTipo_('2026-12-07', 0), agrTipo_('2026-12-07', 1), agrTipo_('2026-12-14', 0)]").join() === 'F,R,R' && /\+2,5 kg/.test(J("agrContenido_('F', 3, 1).txt")) && /DESCARGA/.test(J("agrContenido_('F', 4, 1).txt")) && /2′40″/.test(J("agrContenido_('R', 3, 1).txt")),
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
      chk(TW.d.length === 2 && TW.d.every(x => x[1] === 'PM' && x[2] > 50 && !['2026-12-07', '2026-12-08'].includes(x[0])) && TW.d.map(x => x[0]).join() === '2026-12-09,2026-12-11' && TW.it.e === 'sí',
        'v0.49: semana típica (metcon de Fabrik cada tarde, RMU y cuerda el martes): el agarre cabe 2 veces, al final tras la clase y fuera de las vísperas', JSON.stringify(TW));
      // plioFase_: sin op_fecha_* no hay restricción de pliometría ni de impacto
      const PF = J("(function () { __cfgMem = {}; return plioFase_('2026-12-09'); })()");
      chk(PF.pct === 1 && PF.fase === 'normal', 'v0.49: sin op_fecha_* la pliometría no se recorta (plioFase_ ya no usa la fecha prevista)', JSON.stringify(PF));
      // 3 · informe: agarre como 4.º pilar SS con su carga y KPI
      ctx.__agI = ctx.__agP.concat(AG.nv.map((x, i) => ({ ID: 'ag' + i, FECHA: x.iso, TURNO: 'PM', ESTADO: 'BORRADOR', ORIGEN: 'EXTRA', 'CÓDIGOS': 'M59', 'TÍTULO': x.t, MIN: x.min, CONTENIDO: x.c })));
      const IA = J("(function () { var I = infInforme_('2026-12-09', { plan: __agI, reg: [], ciclos: [], motivos: {} }); return { f: I.filas.filter(function (x) { return x.id === 'AGR-DED'; })[0], pil: I.pilares.map(function (p) { return p.est; }) }; })()");
      chk(IA.f && IA.f.prog === 'sí' && /carga de agarre \d+ u\/sem/.test(IA.f.vol) && /KPI/.test(IA.f.objetivo) && IA.pil.join() === 'Motor,HSPU,RMU,Agarre', 'v0.49: informe SS/S con la fila de agarre (carga de la semana y KPI) y 4 pilares SS', JSON.stringify(IA));
      // 4 · potencia absorbe la pliometría
      const v = (id, r) => { ctx.__r = r; return J("dsValorFila_(dsCatalogo_().filter(function (d) { return d.id === '" + id + "'; })[0], __r)"); };
      const pF = v('S-POT', Fm('p1', '2026-12-08', 'B · POWER\n4X3 BOX JUMP\n3X5 BROAD JUMP')), pM = v('S-POT', Fm('p2', '2026-12-08', 'C · METCON\nAMRAP 12\n10 BOX JUMPS\n10 BURPEES')),
        pW = v('S-POT', { ID: 'p3', FECHA: '2026-12-09', TURNO: 'PM', ESTADO: 'PROGRAMADO', ORIGEN: 'TÉCNICA', 'CÓDIGOS': 'W07', 'TÍTULO': 'Pliometría', MIN: 12, CONTENIDO: '4×5 box jump' }), pR = v('S-POT', { ID: 'p4', FECHA: '2026-12-09', TURNO: 'PM', ESTADO: 'PROGRAMADO', ORIGEN: 'Z6–Z8', 'CÓDIGOS': 'R01', 'TÍTULO': 'P3', MIN: 20, CONTENIDO: 'sprint' });
      chk(pF.v === 1 && pM.v === 0 && pW.v === 1 && pR.v === 0 && J("DOSIS_BASE_.filter(function (d) { return d.est === 'Pliometría' || d.id === 'S-PLIO'; }).length") === 0, 'v0.49: saltos y lanzamientos (Fabrik fuera de metcon y bloques W07) cuentan a S-POT; los del metcon y el Z6–Z8 no; sin estímulo de pliometría aparte', JSON.stringify([pF, pM, pW, pR]));
      const cp = J("(function () { var x = CS_POR_['S-POT']; return { fam: x.fam, ini: !!x.inicio, c: x.c, n: x.s.length, kpi: x.kpi, a: csContenido_(x, 0, 3, '2026-12-07'), b: csContenido_(x, 0, 3, '2026-12-28'), c3: csContenido_(x, 2, 3, '2026-12-07'), c0: csContenido_(x, 0, 3, '2027-01-18') }; })()");
      chk(cp.fam === 'potencia' && cp.ini && cp.n === 3 && /CMJ/.test(cp.kpi) && /vertical/.test(cp.a) && /aprendizaje/.test(cp.a) && /rotacional/.test(cp.b) && /Contraste/.test(cp.c3) && /TEST/.test(cp.c3) && /contactos 40–80/.test(cp.a) && cp.a.split('\n')[2] !== cp.c0.split('\n')[2] && /vertical/.test(cp.c0),
        'v0.49: ciclo S de potencia (3 semanas: aprendizaje → intención → contraste + test) con rotación de énfasis por ciclo', JSON.stringify([cp.a.split('\n')[2], cp.b.split('\n')[2], cp.c0.split('\n')[2]]));
      const AI = J("(function () { var o = { FECHA: '2026-12-08', TURNO: 'PM', ORDEN: 70 }, E = { plan: [{ FECHA: '2026-12-08', TURNO: 'PM', ORDEN: 30, ESTADO: 'PROGRAMADO' }, { FECHA: '2026-12-08', TURNO: 'PM', ORDEN: 50, ESTADO: 'PROGRAMADO' }], nuevos: [o] }; csAlInicio_(E, o); return o.ORDEN; })()");
      chk(AI < 30, 'v0.49: potencia al inicio de la sesión (antes que todo lo de ese día y turno)', AI);
      // 5 · C2B · ciclo nuevo en fatiga
      const c2 = J("(function () { var x = CS_POR_['S-C2B']; return { s: x.s, kpi: x.kpi, v: x['var'] }; })()");
      chk(/estrict/i.test(c2.s[0]) && /10 cal/.test(c2.s[0]) && /20–30/.test(c2.s[0]) && /10–15 C2B UB/.test(c2.s[1]) && /2 × 15–20/.test(c2.s[2]) && /6–8″/.test(c2.s[2]) && /2 × 20/.test(c2.kpi) && /2 × 30/.test(c2.kpi), 'v0.49: ciclo C2B en fatiga (S1 acumular 20–30 + base estricta · S2 10–15 UB · S3 2 × 15–20 con 6–8″) y KPI 2027/2028', JSON.stringify(c2.kpi));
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
