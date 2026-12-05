// ===================== v0.44 · SHEET ↔ APP Y MARCAS → APP DE GABI (Pablo, 05/12/2026) =====================
/*
 * 1 · «Los cambios deben verse en ambos sentidos.» La caché de la semana (semanaCacheada_) va por revisión (PROPS › rev_datos):
 *     · cualquier edición a mano del libro la sube: alEditarHoja (onEdit instalable) antes y DESPUÉS de procesar la edición,
 *       y alCambiarHoja (onChange instalable: filas insertadas/borradas, pegar, ordenar…). Los dos se instalan en «configurar».
 *     · red de seguridad: la copia en caché dura ≤ 9 min (las ediciones por API —Claude, conectores— no disparan onEdit).
 *     · la app pide «version» al volver a primer plano y recarga la semana si la revisión ha cambiado.
 * 2 · Marcas → app de Gabi: el RM que enseña ProgramAPP sale de ATLETAS (columnas SNATCH, CLEAN…), no de MARCAS. Al insertar por código
 *     en MARCAS no salta el onEdit de ProgramAPP que «sube el RM» y ATLETAS se quedaba con el de octubre. Ahora:
 *     · la marca VIGENTE de cada movimiento (marcasVigentes_: la más reciente) se da de alta en MARCAS si falta (aunque sea anterior a sync_gabi_desde),
 *     · y se escribe en la columna de ese movimiento de la fila de Pablo en ATLETAS (solo esas columnas, solo su fila: se relee EMAIL antes).
 *     · si el RM se cambió en la app de Gabi (y en RTE no), baja a APP · MARCAS como marca de hoy.
 *     · guardar una marca en la app solo la apunta; la sube procesarDiferido() en ≤1 min (también la sincronización de cada hora).
 */
function revDatos_() { return PROPS.getProperty('rev_datos') || '0'; }
/** Disparador instalable onChange del libro: estructura, pegados, ordenar… → la caché de la semana deja de valer. */
function alCambiarHoja(e) { try { invalidarSemana_(); } catch (x) {} }

// ---------- RM de Pablo en ATLETAS ----------
var GABI_RM_COLS_ = ['SNATCH', 'POWER SNATCH', 'CLEAN', 'POWER CLEAN', 'SPLIT JERK', 'BACK SQUAT', 'FRONT SQUAT', 'DEADLIFT', 'BENCH PRESS', 'PUSH PRESS', 'PUSH JERK', 'CLEAN & JERK', 'STRICT PRESS', 'OVERHEAD SQUAT'];
/** RM vigente (RTE) ↔ columnas RM de la fila de Pablo en ATLETAS. Clave de estado: rm|MOVIMIENTO. */
function gabiSyncRm_(libro, cf, P, E, nuevas, out, rteFilas) {
  var A = gabiTabla_(libro, 'ATLETAS', 'EMAIL'); if (!A) return;
  var f = A.filas.filter(function (x) { return gabiEsMia_(A, x, cf.yo); })[0]; if (!f) { out.errores.push('ATLETAS: sin fila de ' + cf.yo); return; }
  var vig = marcasVigentes_(rteFilas), bajar = [];
  GABI_RM_COLS_.filter(function (m) { return A.cab[m] !== undefined; }).forEach(function (mov) {
    var v = vig[normMov_(mov)], r = v ? gabiValor_(v.kg) : '', g = gabiValor_(A.g(f, mov)), k = 'rm|' + mov, base = E[k] ? E[k].VALOR : null;
    if (g === '0') g = '';
    if (base == null && !r) { if (g) gabiGuardarEstado_(E, k, g, 'Gabi ATLETAS (inicial)', nuevas); return; }   // 1.ª vez sin marca en RTE: no se inventa una marca de hoy
    var acc = gabiDecidir_(base, r, g, v ? String(v.fecha || '').replace(/-/g, '') + '9999' : '', '');
    if (acc === 'push') { var cmb = {}; cmb[mov] = gabiNumero_(r); gabiEscribir_(A, f, cmb, cf.yo); out.marcas.rm = (out.marcas.rm || 0) + 1; gabiGuardarEstado_(E, k, r, 'RTE ' + (v.fecha || ''), nuevas); }
    else if (acc === 'pull') {
      bajar.push({ FECHA: hoyTxt_(), MOVIMIENTO: mov, TIPO: '1RM', VALOR: gabiNumero_(g), UNIDAD: 'kg', EVENTO: '', NOTAS: 'RM cambiado en tu perfil de la app de Gabi', FUENTE: 'App Gabi · ATLETAS (sync ' + hoyTxt_() + ')' });
      out.marcas.bajadas++; gabiGuardarEstado_(E, k, g, 'Gabi ATLETAS', nuevas);
    } else if (acc === 'igual') gabiGuardarEstado_(E, k, r, 'ambos', nuevas);
  });
  if (bajar.length) { filasEnHoja_(HOJAS.MARCAS, bajar); MEMO = null; }
}
/** Claves mk| de las marcas vigentes de RTE (se suben aunque sean anteriores a sync_gabi_desde). */
function gabiClavesVigentes_(rteFilas, clave) {
  var vig = marcasVigentes_(rteFilas), porFila = {}, out = {};
  rteFilas.forEach(function (m) { porFila[m._fila] = m; });
  Object.keys(vig).forEach(function (k) { var m = porFila[vig[k].fila]; if (m && celdaIso_(m.FECHA) && !/SIN FECHA DE LOGRO/.test(norm(m.NOTAS))) out[clave(m.MOVIMIENTO, celdaIso_(m.FECHA), m.VALOR)] = 1; });
  return out;
}
