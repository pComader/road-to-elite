
// ===================== v0.35 · USO DE LA APP (DN-29-14/15) Y TAREAS LENTAS (DN-29-18) =====================
/*
 * Todo vive en el libro «Road to Elite · Motor» (CONFIG › motor_bd_id; si falta, el ID fijo de abajo). Nada se escribe en el libro de la app ni en los de Gabi/Fabrik.
 *  · «USO · APP»: FECHA · CLAVE · VECES · PRIMERA · ÚLTIMA — una fila por día y opción, acumulando. La app cuenta en el móvil cada apertura de una opción del menú
 *    («menu:marcas»), botón de la barra («barra:menu») o herramienta («herr:calc») y lo manda agrupado (action «uso») por la cola sin conexión.
 *  · usoMensual() (disparador: día 1, 03:10): suma 30 y 60 días, guarda en APP · CONFIG › menu_orden el orden del menú y un resumen en Motor › INFORMES (MODELO «uso»).
 *  · «SALUD · LENTOS»: ACCIÓN · MS · FECHA de cada acción de la API que tarda más de 4 s (doPost). Máximo 500 filas: se recortan las más antiguas.
 */
var USO_MOTOR_ID_ = '1qsbxCXhTF-K-9reEBTwjqMJ4TnKUx0QadfhbJ0t8PPU';
var LENTOS_MAX_ = 500, LENTOS_UMBRAL_MS_ = 4000;
HOJAS.USO = 'USO · APP';
HOJAS.LENTOS = 'SALUD · LENTOS';
ESQ_BD_[HOJAS.USO] = { cab: ['FECHA', 'CLAVE', 'VECES', 'PRIMERA', 'ÚLTIMA'], anchos: [95, 170, 70, 80, 80], fechas: ['FECHA'], color: '#0ea5e9' };
ESQ_BD_[HOJAS.LENTOS] = { cab: ['ACCIÓN', 'MS', 'FECHA'], anchos: [220, 80, 140], color: '#f59e0b' };
if (typeof SOLO_LECTURA_ !== 'undefined' && SOLO_LECTURA_.indexOf('uso') < 0) SOLO_LECTURA_.push('uso');   // «uso» no toca la semana: no invalida su caché

/** El libro Motor (el de CONFIG › motor_bd_id; si aún no está configurado, el ID fijo). */
function motorUsoLibro_() {
  if (!MOTOR_LIBRO_) { var id = ''; try { id = leerConfig_().motor_bd_id; } catch (e) {} if (!id) MOTOR_LIBRO_ = SpreadsheetApp.openById(USO_MOTOR_ID_); }
  return motorLibro_();
}
/** La pestaña del Motor; si no existe todavía, se crea con su cabecera. */
function hojaMotorUso_(nombre) {
  motorUsoLibro_();
  try { return hojaMia_(nombre); }
  catch (e) {
    var esq = {}; esq[nombre] = ESQ_BD_[nombre];
    prepararEsquema_(motorLibro_(), esq);
    return hojaMia_(nombre);
  }
}
/** Para «configurar»: crea las dos pestañas en el Motor. */
function prepararUsoSalud_() {
  var esq = {}; esq[HOJAS.USO] = ESQ_BD_[HOJAS.USO]; esq[HOJAS.LENTOS] = ESQ_BD_[HOJAS.LENTOS];
  prepararEsquema_(motorUsoLibro_(), esq);
  return 'pestañas «' + HOJAS.USO + '» y «' + HOJAS.LENTOS + '» listas en Road to Elite · Motor';
}

function horaUso_(h) { var m = String(h || '').match(/^(\d{1,2}):(\d{2})$/); return m && +m[1] < 24 && +m[2] < 60 ? ('0' + m[1]).slice(-2) + ':' + m[2] : ''; }
function minHora_(a, b) { return !a ? b : !b ? a : (a <= b ? a : b); }
function maxHora_(a, b) { return !a ? b : !b ? a : (a >= b ? a : b); }

/** action «uso»: body.usos = [{ f: 'aaaa-mm-dd', c: 'menu:marcas', n: 3, p: '08:01', u: '19:20' }]. Suma en la fila del día y la opción (o la crea). */
function usoRegistrar_(body) {
  var hoy = hoyIso_(), grupos = {}, orden = [];
  (Array.isArray(body.usos) ? body.usos : []).slice(0, 80).forEach(function (x) {
    var f = isoOk_(x && x.f), c = String(x && x.c || '').toLowerCase(), n = Math.floor(Number(x && x.n));
    if (!f || f > sumarDias(hoy, 1) || f < sumarDias(hoy, -400)) return;
    if (!/^[a-z0-9_]{2,12}:[a-z0-9_.-]{1,40}$/.test(c) || !(n >= 1)) return;
    var k = f + '|' + c, g = grupos[k];
    if (!g) { g = grupos[k] = { f: f, c: c, n: 0, p: '', u: '' }; orden.push(k); }
    g.n += Math.min(n, 1000); g.p = minHora_(g.p, horaUso_(x.p)); g.u = maxHora_(g.u, horaUso_(x.u));
  });
  if (!orden.length) return { ok: true, n: 0 };
  return bloqueo_(function () {
    var sh = hojaMotorUso_(HOJAS.USO), cab = cabeceras_(sh), col = function (h) { return cab.indexOf(h) + 1; };
    var ult = sh.getLastRow(), desde = Math.max(2, ult - 599), vals = ult >= 2 ? sh.getRange(desde, 1, ult - desde + 1, cab.length).getDisplayValues() : [];
    var fila = {};   // «fecha|clave» → fila de la hoja (solo las últimas 600: lo reciente)
    vals.forEach(function (r, i) { var f = celdaIso_(r[col('FECHA') - 1]), c = String(r[col('CLAVE') - 1] || '').trim(); if (f && c) fila[f + '|' + c] = { fila: desde + i, r: r }; });
    var nuevas = [], tocadas = 0;
    orden.forEach(function (k) {
      var g = grupos[k], ex = fila[k];
      if (ex) {
        var veces = (parseInt(ex.r[col('VECES') - 1], 10) || 0) + g.n, p = minHora_(horaUso_(ex.r[col('PRIMERA') - 1]), g.p), u = maxHora_(horaUso_(ex.r[col('ÚLTIMA') - 1]), g.u);
        [['VECES', veces, ex.r[col('VECES') - 1]], ['PRIMERA', p, ex.r[col('PRIMERA') - 1]], ['ÚLTIMA', u, ex.r[col('ÚLTIMA') - 1]]].forEach(function (c) {
          if (col(c[0]) > 0 && String(c[1]) !== String(c[2])) sh.getRange(ex.fila, col(c[0])).setValue(celdaSegura_(c[1]));
        });
        tocadas++;
      } else nuevas.push(filaDe_(cab, { FECHA: isoAFecha(g.f), CLAVE: g.c, VECES: g.n, PRIMERA: g.p, 'ÚLTIMA': g.u }));
    });
    if (nuevas.length) sh.getRange(Math.max(1, ult) + 1, 1, nuevas.length, cab.length).setValues(nuevas);
    return { ok: true, n: orden.length, nuevas: nuevas.length, sumadas: tocadas };
  });
}

/** Día 1 a las 03:10: orden del menú (30 días) + opciones activas en 60 días → APP · CONFIG › menu_orden, y un resumen en Motor › INFORMES. */
function usoMensual() {
  var hoy = hoyIso_(), l30 = sumarDias(hoy, -30), l60 = sumarDias(hoy, -60), c30 = {}, c60 = {}, desde = '';
  listar_(HOJAS.USO).forEach(function (r) {
    var f = celdaIso_(r.FECHA), k = String(r.CLAVE || '').trim(), n = parseInt(r.VECES, 10) || 0;
    if (!f || !k || !n) return;
    if (!desde || f < desde) desde = f;
    if (f > l30) c30[k] = (c30[k] || 0) + n;
    if (f > l60) c60[k] = (c60[k] || 0) + n;
  });
  var porUso = function (a, b) { return (c30[b] || 0) - (c30[a] || 0) || (a < b ? -1 : 1); };
  var claves = function (pref, mapa) { return Object.keys(mapa).filter(function (k) { return k.indexOf(pref) === 0; }); };
  // v0.41 · DNPM261204: con menos de 30 días de datos no se reordena (orden vacío = la app deja el orden de siempre, con sus grupos)
  var pocos = !desde || desde > l30;
  var orden = pocos ? [] : claves('menu:', c30).sort(porUso).map(function (k) { return k.slice(5); });
  var act60 = claves('menu:', c60).map(function (k) { return k.slice(5); });
  ponerConfig_('menu_orden', JSON.stringify({ t: hoy, desde: desde, orden: orden, act60: act60 }),
    'Orden del menú por uso (lo calcula usoMensual el día 1): desde = primer día con datos; orden = por uso en 30 días; act60 = con uso en 60 días');
  var lista = function (pref, tit) {
    var l = claves(pref, c30).sort(porUso).map(function (k) { return k.slice(pref.length) + ' ' + c30[k]; });
    return tit + ': ' + (l.length ? l.join(' · ') : 'sin uso');
  };
  var texto = 'USO DE LA APP · 30 días hasta ' + isoAFecha(hoy) + (desde ? ' (datos desde ' + isoAFecha(desde) + ')' : ' (aún sin datos)') + '\n' +
    lista('menu:', 'Menú') + '\n' + lista('barra:', 'Barra inferior') + '\n' + lista('herr:', 'Herramientas') + '\n' +
    'Con uso en 60 días: ' + (act60.length ? act60.join(', ') : 'nada') + '. ' + (pocos ? 'Menos de 30 días de datos: el menú mantiene el orden de siempre.' : 'Orden guardado en APP · CONFIG › menu_orden.') + '\n' +
    lista('app:', 'Aperturas') + '\n' + lista('vista:', 'Vistas');
  var ya = listar_(HOJAS.INFORMES).filter(function (r) { return String(r.MODELO || '') === 'uso' && celdaIso_(r.FECHA) === hoy; })[0];
  if (ya) actualizarFila_(HOJAS.INFORMES, ya._fila, { TEXTO: texto });
  else anadirFila_(HOJAS.INFORMES, { FECHA: isoAFecha(hoy), MES: hoy.slice(0, 7), TEXTO: texto, MODELO: 'uso' });
  MEMO = null;
  Logger.log('OK · usoMensual: ' + orden.length + ' opciones del menú con uso en 30 días');
  return { orden: orden, act60: act60, desde: desde };
}

/** doPost: acciones que tardan más de 4 s → «SALUD · LENTOS» (acción · ms · fecha), como mucho 500 filas: se quitan las más antiguas. */
function lentoGuardar_(accion, ms) {
  if (!(ms > LENTOS_UMBRAL_MS_) || accion === 'uso' || accion === 'uso_log') return;
  bloqueo_(function () {
    var sh = hojaMotorUso_(HOJAS.LENTOS), cab = cabeceras_(sh), fila = Math.max(1, sh.getLastRow()) + 1;
    sh.getRange(fila, 1, 1, cab.length).setValues([filaDe_(cab, { 'ACCIÓN': String(accion || '?').slice(0, 60), MS: Math.round(ms), FECHA: ahora_() })]);
    var datos = fila - 1;   // filas de datos tras añadir
    if (datos > LENTOS_MAX_) sh.deleteRows(2, datos - LENTOS_MAX_);
  });
}
