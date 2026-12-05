// ===================== v0.40 · TRABAJO DIFERIDO TRAS GUARDAR =====================
/**
 * Guardar un resultado / feedback / carrera solo escribe lo imprescindible y responde enseguida.
 * Lo derivado (subir el bloque a la app de Gabi, repintar APP · RESUMEN) se marca «sucio» en las propiedades del script
 * (una clave por cosa pendiente: SUCIO|gabi|<ID_PLAN>, SUCIO|resumen|1) y lo procesa procesarDiferido():
 *   · un disparador de 1 minuto (se instala solo la primera vez que se marca algo, y también en configurar),
 *   · y, de red de seguridad, cada hora desde revisarAvisos (syncGabiHora_ ya hace la sincronización completa).
 * Nada se pierde: la marca se borra solo cuando el trabajo ha salido bien.
 */
var SUCIO_ = 'SUCIO|';
function marcarSucio_(tipo, id) {
  PROPS.setProperty(SUCIO_ + tipo + '|' + (id || '1'), String(Date.now()));
  try { asegurarDisparadorDiferido_(); } catch (e) { Logger.log('Diferido · disparador: ' + e); }
}
/** Crea el disparador de 1 minuto si no existe (se comprueba como mucho cada 6 h por la caché). */
function asegurarDisparadorDiferido_() {
  var c = CacheService.getScriptCache();
  if (c.get('disp_diferido')) return;
  var hay = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'procesarDiferido'; });
  if (!hay) ScriptApp.newTrigger('procesarDiferido').timeBased().everyMinutes(1).create();
  c.put('disp_diferido', '1', 21600);
}
function sucioPendiente_() {
  var p = PROPS.getProperties(), out = { gabi: [], resumen: false, marcas: false, claves: [], vistos: {} };
  Object.keys(p).forEach(function (k) {
    if (k.indexOf(SUCIO_) !== 0) return;
    var x = k.split('|'); out.claves.push(k); out.vistos[k] = p[k];
    if (x[1] === 'gabi') out.gabi.push(x.slice(2).join('|')); else if (x[1] === 'resumen') out.resumen = true; else if (x[1] === 'marcas') out.marcas = true;
  });
  return out;
}
/** Disparador de 1 minuto. Sale sin tocar ninguna hoja si no hay nada marcado. */
function procesarDiferido() {
  var c = CacheService.getScriptCache();
  if (c.get('dif_en_curso')) return null;   // otra ejecución ya está con ello: se mira en el siguiente minuto
  if (!PROPS.getKeys().some(function (k) { return k.indexOf(SUCIO_) === 0; })) return null;   // nada marcado: ni una lectura de hoja
  c.put('dif_en_curso', '1', 120);
  try { return procesarDiferido_(); } finally { try { c.remove('dif_en_curso'); } catch (e) {} }
}
/** Borra la marca solo si nadie la ha vuelto a marcar mientras se procesaba (así un guardado posterior no se pierde). */
function quitarSucio_(k, vistos) { if (PROPS.getProperty(k) === vistos[k]) PROPS.deleteProperty(k); }
function procesarDiferido_() {
  var s = sucioPendiente_(), out = { gabi: 0, resumen: false, errores: [] };
  if (!s.claves.length) return out;
  if (s.gabi.length) {
    try { syncGabi_({ ids: s.gabi }); out.gabi = s.gabi.length; s.gabi.forEach(function (id) { quitarSucio_(SUCIO_ + 'gabi|' + id, s.vistos); }); }
    catch (e) { out.errores.push('gabi: ' + (e && e.message || e)); Logger.log('Diferido · Gabi: ' + e); }
  }
  if (s.marcas) {   // v0.44 · marcas guardadas en la app → MARCAS y RM de ATLETAS en la app de Gabi
    try { quitarSucio_(SUCIO_ + 'marcas|1', s.vistos); var rm = syncGabi_({ marcas: true }); out.marcas = rm.marcas; if (rm.errores.length) Logger.log('Diferido · marcas: ' + rm.errores.join(' | ')); }
    catch (e) { PROPS.setProperty(SUCIO_ + 'marcas|1', String(Date.now())); out.errores.push('marcas: ' + (e && e.message || e)); Logger.log('Diferido · marcas: ' + e); }
  }
  if (s.resumen) {
    try { quitarSucio_(SUCIO_ + 'resumen|1', s.vistos); analizarCarrera_(); out.resumen = true; }
    catch (e) { PROPS.setProperty(SUCIO_ + 'resumen|1', String(Date.now())); out.errores.push('resumen: ' + (e && e.message || e)); Logger.log('Diferido · resumen: ' + e); }
  }
  return out;
}

// ---- lecturas acotadas para la ruta de guardar (en vez de releer la hoja entera) ----
/** Fila de REGISTRO con la misma FECHA + ID_PLAN (o BLOQUE sin ID_PLAN). Lee solo la columna clave (ID_PLAN o BLOQUE) y, de las filas que coinciden, la fila entera:
 *  un bloque nuevo cuesta 1 columna, no la hoja entera. Devuelve {_fila,...} o null (la primera coincidencia, como antes). */
function registroExistente_(sh, cab, o) {
  var ult = sh.getLastRow(); if (ult < 2) return null;
  var kc = o.ID_PLAN ? 'ID_PLAN' : 'BLOQUE', c = cab.indexOf(kc) + 1, kv = String(o.ID_PLAN || o.BLOQUE || ''); if (!c) return null;
  var col = sh.getRange(2, c, ult - 1, 1).getDisplayValues();
  for (var i = 0; i < col.length; i++) {
    if (String(col[i][0]) !== kv) continue;
    var v = sh.getRange(i + 2, 1, 1, cab.length).getDisplayValues()[0], x = { _fila: i + 2 };
    cab.forEach(function (h, j) { x[h] = v[j]; });
    if (x.FECHA === o.FECHA && (o.ID_PLAN || !x.ID_PLAN)) return x;
  }
  return null;
}
/** Fila de una pestaña por el valor exacto de una columna (lee solo esa columna y luego la fila). Devuelve {_fila,...} o null. */
function filaPorValor_(nombre, columna, valor) {
  var sh = hojaMia_(nombre), cab = cabeceras_(sh), c = cab.indexOf(columna) + 1, ult = sh.getLastRow();
  if (!c || ult < 2) return null;
  var col = sh.getRange(2, c, ult - 1, 1).getDisplayValues(), v = String(valor);
  for (var i = col.length - 1; i >= 0; i--) {
    if (String(col[i][0]) !== v) continue;
    var fila = sh.getRange(i + 2, 1, 1, cab.length).getDisplayValues()[0], x = { _fila: i + 2 };
    cab.forEach(function (h, j) { x[h] = fila[j]; });
    return x;
  }
  return null;
}
