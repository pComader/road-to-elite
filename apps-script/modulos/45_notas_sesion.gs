// ===================== v0.50 · NOTAS DE LA SESIÓN COMPLETA · CADUCIDAD DE REGLAS =====================
/*
 * Pablo 13/12/2026: «una sola nota por sesión (día + turno), no por bloque». Si el texto menciona un bloque (B3, bloque 3, su nombre),
 *  la app pinta ese fragmento en azul dentro del bloque (eso es solo front: el servidor guarda el texto tal cual).
 *
 *  · Pestaña OCULTA «APP · NOTAS SESIÓN»: FECHA (dd/mm/aaaa), TURNO (AM|PM), TEXTO, ACTUALIZADO. Una fila por sesión; la crea configurar (idempotente) o la primera nota.
 *  · action «nota_sesion» { fecha (iso), turno, texto }: upsert de la fila; texto vacío = quitar la nota (la fila queda con TEXTO vacío).
 *  · La semana trae «notasSesion» (filas de lunes a domingo).
 *  · Migración (configurar): las notas por bloque de Pablo (APP · PLAN › NOTA y APP · NOTAS BLOQUE › MIS NOTAS) pasan a la nota de su sesión como
 *    líneas «Título del bloque: texto». No se borra nada de los datos antiguos y repetir la migración no duplica líneas.
 *
 *  · CADUCIDAD DE REGLAS: APP · CONFIG lleva una columna D «CADUCA» (dd/mm/aaaa o aaaa-mm-dd; la C sigue siendo NOTA). caducarReglas_ (domingoNoche y configurar)
 *    copia las filas con CADUCA anterior a hoy a «APRENDIZAJE · REGLAS CADUCADAS» (libro Motor) y después las borra de APP · CONFIG. Filas sin fecha válida en D: intactas.
 */
HOJAS.NOTAS_SES = 'APP · NOTAS SESIÓN'; HOJAS.REGLAS_CAD = 'APRENDIZAJE · REGLAS CADUCADAS';
var NOTAS_SES_CAB_ = ['FECHA', 'TURNO', 'TEXTO', 'ACTUALIZADO'], NOTA_SES_MAX_ = 2000, CONFIG_CADUCA_ = 'CADUCA';
ESQ_BD_[HOJAS.REGLAS_CAD] = { cab: ['FECHA_ARCHIVO', 'CLAVE', 'VALOR', 'CADUCA', 'POR QUÉ SE PROGRAMÓ', 'NOTA'], anchos: [105, 200, 360, 95, 360, 260], negrita: 'CLAVE', color: '#7c3aed' };

// ---------- funciones puras ----------
/** Texto de la nota de sesión: conserva los saltos de línea, sin espacios de sobra, máx. 2000 caracteres. */
function notaSesionLimpia_(t) {
  return String(t == null ? '' : t).replace(/\r\n?/g, '\n').split('\n').map(function (l) { return l.replace(/[ \t]+/g, ' ').trim(); }).join('\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, NOTA_SES_MAX_);
}
function notaSesionTurno_(t) { return String(t || '').toUpperCase() === 'AM' ? 'AM' : 'PM'; }
/** Añade al texto las líneas que aún no contiene (migración idempotente). Devuelve { texto, anadidas }. */
function notaSesionMezcla_(existente, lineas) {
  var txt = notaSesionLimpia_(existente), n = 0;
  (lineas || []).forEach(function (l) {
    l = notaSesionLimpia_(String(l).replace(/\s*\n\s*/g, ' ')); if (!l || txt.indexOf(l) >= 0) return;
    txt = txt ? txt + '\n' + l : l; n++;
  });
  return { texto: notaSesionLimpia_(txt), anadidas: n };
}
/** Notas por bloque de Pablo → líneas por sesión. plan = filas de APP · PLAN; notasBloque = filas de APP · NOTAS BLOQUE. Devuelve [{ iso, turno, lineas }]. */
function notasSesionMigrarCalc_(plan, notasBloque) {
  var porId = {}, ses = {}, orden = [];
  (plan || []).forEach(function (r) { if (r.ID && (!porId[r.ID] || porId[r.ID].ESTADO === 'SUSTITUIDO')) porId[r.ID] = r; });
  function poner(r, texto, titulo) {
    texto = String(texto || '').replace(/\s*\n\s*/g, ' ').trim(); if (!texto || !r) return;
    var iso = celdaIso_(r.FECHA); if (!iso) return;
    var turno = notaSesionTurno_(r.TURNO), k = iso + '|' + turno;
    if (!ses[k]) { ses[k] = { iso: iso, turno: turno, lineas: [] }; orden.push(k); }
    var t = String(titulo || r['TÍTULO'] || r.BLOQUE || '').replace(/^\s*[\wÁÉÍÓÚÑ]{1,3}:\s*/, '').trim();
    ses[k].lineas.push((t ? t + ': ' : '') + texto);
  }
  (plan || []).forEach(function (r) { if (r.ID && String(r.NOTA || '').trim() && porId[r.ID] === r && !/^(SUSTITUIDO|CANCELADO|OCULTO)$/.test(norm(r.ESTADO || ''))) poner(r, r.NOTA); });
  (notasBloque || []).forEach(function (n) { if (String(n['MIS NOTAS'] || '').trim()) poner(porId[n.ID_PLAN], n['MIS NOTAS']); });
  return orden.map(function (k) { return ses[k]; });
}
/** Primera fecha válida de la celda CADUCA: «dd/mm/aaaa» (año de 2 o 4 cifras) o «aaaa-mm-dd»; si no es una fecha real, ''. */
function reglaCaduca_(txt) {
  var s = String(txt == null ? '' : txt).trim(), iso = '', m;
  if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ].*)?$/))) iso = m[1] + '-' + m[2] + '-' + m[3];
  else if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/))) iso = (m[3].length === 2 ? '20' + m[3] : m[3]) + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  if (!iso) return '';
  var d = new Date(iso + 'T12:00:00Z');
  return !isNaN(d) && d.toISOString().slice(0, 10) === iso ? iso : '';
}
/** valores = getDisplayValues de APP · CONFIG (fila 1 = cabecera). Devuelve las filas vencidas (CADUCA < hoy): [{ fila, clave, valor, nota, caduca, caducaIso }]. */
function reglasVencidas_(valores, hoy) {
  var cab = ((valores || [])[0] || []).map(function (h) { return String(h).trim(); }), iC = cab.indexOf(CONFIG_CADUCA_), iK = cab.indexOf('CLAVE'), iV = cab.indexOf('VALOR'), iN = cab.indexOf('NOTA'), out = [];
  if (iC < 0 || iK < 0) return out;
  for (var i = 1; i < valores.length; i++) {
    var f = valores[i], iso = reglaCaduca_(f[iC]);
    if (!iso || iso >= hoy || !String(f[iK] || '').trim()) continue;
    out.push({ fila: i + 1, clave: String(f[iK]), valor: iV >= 0 ? String(f[iV] == null ? '' : f[iV]) : '', nota: iN >= 0 ? String(f[iN] == null ? '' : f[iN]) : '', caduca: String(f[iC]).trim(), caducaIso: iso });
  }
  return out;
}

// ---------- notas de sesión: hoja y escritura ----------
function notasSesionHoja_() {
  var ss = miLibro_(), sh = ss.getSheetByName(HOJAS.NOTAS_SES);
  if (!sh) sh = ss.insertSheet(HOJAS.NOTAS_SES);
  if (!sh.getRange(1, 1).getDisplayValue()) {
    sh.getRange(1, 1, 1, NOTAS_SES_CAB_.length).setValues([NOTAS_SES_CAB_]).setBackground('#121212').setFontColor('#ffffff').setFontWeight('bold');
    sh.setFrozenRows(1); sh.setTabColor('#1d4ed8');
    [95, 60, 520, 120].forEach(function (w, i) { try { sh.setColumnWidth(i + 1, w); } catch (e) {} });
    try { sh.getRange(1, 1, 1000, 1).setNumberFormat('@'); sh.getRange(2, 3, 999, 1).setWrap(true); } catch (e2) {}
  }
  try { if (!sh.isSheetHidden()) sh.hideSheet(); } catch (e3) {}
  return sh;
}
/** Pone (o cambia) la nota de una sesión. Sin bloqueo: lo llaman accion y la migración dentro de bloqueo_. */
function notaSesionPoner_(iso, turno, texto) {
  notasSesionHoja_(); olvidarCabeceras_();
  var f = isoAFecha(iso), o = { FECHA: f, TURNO: turno, TEXTO: texto, ACTUALIZADO: ahora_() };
  var x = listarHoja_(HOJAS.NOTAS_SES).filter(function (r) { return celdaIso_(r.FECHA) === iso && notaSesionTurno_(r.TURNO) === turno; })[0];
  if (x) actualizarFila_(HOJAS.NOTAS_SES, x._fila, o);
  else { var sh = hojaMia_(HOJAS.NOTAS_SES), cab = cabeceras_(sh); sh.getRange(Math.max(1, sh.getLastRow()) + 1, 1, 1, cab.length).setValues([filaDe_(cab, o)]); }
  return o;
}
/** action «nota_sesion»: { fecha (iso), turno, texto }. */
function notaSesionGuardar_(b) {
  var iso = isoOk_(b && b.fecha); if (!iso) throw new Error('faltan_datos');
  var turno = notaSesionTurno_(b.turno), texto = notaSesionLimpia_(b.texto);
  return bloqueo_(function () { return { nota: notaSesionPoner_(iso, turno, texto) }; });
}
function notasSesionSemana_(lunes) {
  var dom = sumarDias(lunes, 6);
  return listar_(HOJAS.NOTAS_SES).filter(function (r) { var d = celdaIso_(r.FECHA); return d >= lunes && d <= dom && String(r.TEXTO || '').trim(); })
    .map(function (r) { return { FECHA: isoAFecha(celdaIso_(r.FECHA)), TURNO: notaSesionTurno_(r.TURNO), TEXTO: r.TEXTO, ACTUALIZADO: r.ACTUALIZADO }; });
}
/** Notas por bloque de Pablo → nota de su sesión (sin borrar nada). Devuelve el número de líneas añadidas. */
function notasSesionMigrar_() {
  var grupos = notasSesionMigrarCalc_(listar_(HOJAS.PLAN), listar_(HOJAS.NOTAS)), n = 0;
  if (!grupos.length) return 0;
  return bloqueo_(function () {
    notasSesionHoja_(); olvidarCabeceras_();
    grupos.forEach(function (g) {
      var x = listarHoja_(HOJAS.NOTAS_SES).filter(function (r) { return celdaIso_(r.FECHA) === g.iso && notaSesionTurno_(r.TURNO) === g.turno; })[0];
      var m = notaSesionMezcla_(x ? x.TEXTO : '', g.lineas);
      if (m.anadidas) { notaSesionPoner_(g.iso, g.turno, m.texto); n += m.anadidas; }
    });
    return n;
  });
}
/** Para «configurar»: pestaña oculta + migración. */
function prepararNotasSesion_() {
  notasSesionHoja_();
  var n = notasSesionMigrar_();
  return 'pestaña oculta «' + HOJAS.NOTAS_SES + '» lista · ' + n + ' línea' + (n === 1 ? '' : 's') + ' migrada' + (n === 1 ? '' : 's') + ' desde las notas por bloque';
}

// ---------- caducidad de reglas (APP · CONFIG › CADUCA) ----------
/** Para «configurar»: columna CADUCA en APP · CONFIG y pestaña de archivo en el Motor. */
function prepararCaducidad_() {
  asegurarColumna_(HOJAS.CONFIG, CONFIG_CADUCA_);
  hojaMotorUso_(HOJAS.REGLAS_CAD);
  return 'columna «' + CONFIG_CADUCA_ + '» en ' + HOJAS.CONFIG + ' y pestaña «' + HOJAS.REGLAS_CAD + '» en el Motor';
}
/** Archiva en el Motor y borra de APP · CONFIG las filas con CADUCA < hoy. Nunca toca filas sin fecha válida en CADUCA. */
function caducarReglas_() {
  var sh = hojaMia_(HOJAS.CONFIG), venc = reglasVencidas_(sh.getDataRange().getDisplayValues(), hoyIso_());
  if (!venc.length) return 'OK · Reglas caducadas: 0 archivadas';
  hojaMotorUso_(HOJAS.REGLAS_CAD);
  var hoy = isoAFecha(hoyIso_()), hechas = [];
  venc.forEach(function (v) {   // 1.º archivar todo; solo lo archivado se borra después
    anadirFila_(HOJAS.REGLAS_CAD, { FECHA_ARCHIVO: hoy, CLAVE: v.clave, VALOR: v.valor, CADUCA: v.caduca, 'POR QUÉ SE PROGRAMÓ': v.valor.slice(0, 300), NOTA: v.nota });
    hechas.push(v);
  });
  var n = 0;
  bloqueo_(function () {
    var cab = sh.getRange(1, 1, 1, sh.getLastColumn()).getDisplayValues()[0].map(function (h) { return String(h).trim(); }), iK = cab.indexOf('CLAVE'), iC = cab.indexOf(CONFIG_CADUCA_);
    hechas.sort(function (a, b) { return b.fila - a.fila; }).forEach(function (v) {   // de abajo arriba: las filas no se desplazan
      var f = sh.getRange(v.fila, 1, 1, cab.length).getDisplayValues()[0];
      if (String(f[iK]) !== v.clave || reglaCaduca_(f[iC]) !== v.caducaIso) return;   // la fila cambió entre medias: no se borra
      sh.deleteRow(v.fila); n++;
    });
  });
  try { MEMO = null; olvidarCabeceras_(); } catch (e) {}
  return 'OK · Reglas caducadas: ' + n + ' archivadas';
}
