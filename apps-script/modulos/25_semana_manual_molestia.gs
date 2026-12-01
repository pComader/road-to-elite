// ===================== v0.41 · SEMANA A MANO Y MOLESTIA (DNPM261206) =====================
/*
 * (a) Semana a mano: marca MANUAL = «Sí» en APP · SEMANAS (por lunes). Con la marca, «Cargar extras» (generar_extras / extras_previa) se bloquea.
 *     El flag llega al front en semana.conf.MANUAL (conf = fila de APP · SEMANAS).
 * (b) Molestia: pasa a APP · PENDIENTES los bloques NO Fabrik y NO clase (PROGRAMADO/BORRADOR) que cargan una zona, entre dos fechas.
 *     Criterio: palabras clave por zona (mapa MOLESTIA_CLAVES_, alineado con los movimientos de LESIONES_BASE_ del modo lesión).
 *     Devuelve además una propuesta de agrupación para la semana siguiente (solo texto; no programa nada).
 */
ESQUEMA['APP · SEMANAS'].cab.push('MANUAL'); ESQUEMA['APP · SEMANAS'].anchos.push(70);

var MOLESTIA_CLAVES_ = {
  'HOMBRO': 'HSPU|HANDSTAND|PINO|HSW|WALL WALK|PRESS|JERK|STOH|SNATCH|OVERHEAD|\\bOHS\\b|THRUSTER|WALL BALL|MUSCLE.?UP|\\bBMU\\b|\\bRMU\\b|DIPS|KIPPING|PULL.?UP|CHEST TO BAR|\\bC2B\\b|CUERDA|ROPE|LEGLESS',
  'CODO / MUÑECA': 'PULL.?UP|CHEST TO BAR|\\bC2B\\b|T2B|TOES TO BAR|MUSCLE.?UP|ROPE|CUERDA|FARMER|FRONT SQUAT|THRUSTER|CLEAN|FRONT RACK|PUSH.?UP|HSPU|DIPS|BURPEE|HANDSTAND|WALL WALK',
  'LUMBAR': 'DEADLIFT|PESO MUERTO|\\bRDL\\b|SWING|GOOD MORNING|CLEAN|SNATCH|\\bGHD\\b|T2B|TOES TO BAR|V-?UPS|SIT-?UPS|BOX JUMP|DOUBLE UNDER|\\bRUN\\b|CARRERA|BACK SQUAT',
  'RODILLA': 'SQUAT|SENTADILLA|LUNGE|ZANCADA|BOX JUMP|JUMP|SALTO|DOUBLE UNDER|\\bRUN\\b|CARRERA|THRUSTER|WALL BALL|BURPEE|CLEAN|SNATCH',
  'CADERA / ISQUIOS': 'DEADLIFT|PESO MUERTO|\\bRDL\\b|SWING|SPRINT|\\bRUN\\b|CARRERA|LUNGE|ZANCADA|GOOD MORNING|CLEAN|SNATCH|SQUAT|SENTADILLA',
  'TOBILLO / AQUILES': 'JUMP|SALTO|DOUBLE UNDER|COMBA|\\bRUN\\b|CARRERA|SPRINT|BOX|BURPEE|LUNGE|ZANCADA',
  'CUELLO / TRAPECIO': 'HSPU|HANDSTAND|PINO|HSW|WALL WALK|CUERDA|ROPE|SNATCH|JERK|STOH|OVERHEAD|\\bOHS\\b|LEGLESS|KIPPING|PULL.?UP|C2B|CHEST TO BAR|MUSCLE.?UP|SHRUG|CLEAN|PRESS'
};

function semanaManual_(lunes) {
  var x = filaSemana_(lunesDe_(lunes || hoyIso_()));
  return !!x && /^(s[ií]|true|1)$/i.test(String(x.MANUAL || '').trim());
}
/** Respuesta estándar del bloqueo (generar_extras / extras_previa). */
function errSemanaManual_() { return { ok: false, error: 'semana_manual', detalle: 'Semana programada a mano: «Cargar extras» bloqueado. Quita la marca para usarlo.' }; }

/** Pone o quita la marca «a mano» de la semana (crea la fila de la semana si no existe). */
function semanaManualGuardar_(b) {
  var lunes = lunesDe_(b.lunes || hoyIso_()), v = b.activa ? 'Sí' : '';
  asegurarColumna_(HOJAS.SEMANAS, 'MANUAL');
  return bloqueo_(function () {
    var x = filaSemana_(lunes);
    if (x) actualizarFila_(HOJAS.SEMANAS, x._fila, { MANUAL: v });
    else anadirFila_(HOJAS.SEMANAS, { LUNES: isoAFecha(lunes), ESTADO: 'Pendiente de confirmar', MANUAL: v });
    MEMO = null; try { invalidarSemana_(); } catch (e) {}
    return lunes;
  });
}

function molestiaBloques_(zona, desde, hasta) {
  var re = new RegExp(MOLESTIA_CLAVES_[zona], 'i'), vistos = {};
  return listar_(HOJAS.PLAN).filter(function (r) {
    var d = celdaIso_(r.FECHA), o = norm(r.ORIGEN);
    if (!d || d < desde || d > hasta || o === 'FABRIK' || o === 'CLASE' || String(r.ID || '').indexOf('F-') === 0) return false;
    if (!/^(PROGRAMADO|BORRADOR)$/.test(r.ESTADO) || vistos[r.ID]) return false;
    var m = (String(r['TÍTULO'] || '') + ' ' + String(r.CONTENIDO || '') + ' ' + String(r['CÓDIGOS'] || '')).match(re);
    if (!m) return false;
    vistos[r.ID] = 1; r._clave = m[0].toLowerCase(); return true;
  });
}

/** Agrupación sugerida para la semana siguiente: por tipo de bloque. Solo texto. */
function molestiaPropuesta_(bloques) {
  var g = {}, ord = [];
  bloques.forEach(function (r) {
    var t = String(r.BLOQUE || r.ORIGEN || 'Otros').trim() || 'Otros';
    if (!g[t]) { g[t] = []; ord.push(t); }
    g[t].push(String(r['TÍTULO'] || r.BLOQUE || r.ID));
  });
  return ord.map(function (t) { return { tipo: t, bloques: g[t], sugerencia: g[t].length > 1 ? 'Juntar en una sesión de ' + t.toLowerCase() + ' (sin la carga de la zona)' : 'Colocar en un hueco libre' }; });
}

/** Acción «molestia»: {zona, desde, hasta, simular, ver}. Sin simular pasa los bloques a APP · PENDIENTES (semana destino = lunes siguiente al «hasta»). */
function molestia_(b) {
  var zona = String(b.zona || ''); if (!MOLESTIA_CLAVES_[zona]) throw new Error('zona_no_valida');
  var desde = celdaIso_(b.desde) || hoyIso_(), hasta = celdaIso_(b.hasta) || sumarDias(lunesDe_(desde), 6);
  if (hasta < desde) throw new Error('fechas_no_validas');
  var motivo = 'Molestia: ' + zona, lista = molestiaBloques_(zona, desde, hasta);
  var sal = lista.map(function (r) { return { id: r.ID, fecha: celdaIso_(r.FECHA), bloque: r['TÍTULO'] || r.BLOQUE || '', motivo: motivo + ' (' + r._clave + ')' }; });
  if (b.simular) return { ok: true, simular: true, afectados: sal, zona: zona, desde: desde, hasta: hasta };
  var destino = sumarDias(lunesDe_(hasta), 7);
  bloqueo_(function () {
    var plan = listar_(HOJAS.PLAN), sh = hojaMia_(HOJAS.PENDIENTES), cab = cabeceras_(sh), filas = [];
    lista.forEach(function (r) {
      filasPlanId_(r.ID, plan).forEach(function (x) { actualizarFila_(HOJAS.PLAN, x._fila, { ESTADO: 'NO HACER', ACTUALIZADO: ahora_() }); });
      if (pendienteAbiertoDe_(r.ID)) return;
      filas.push(filaDe_(cab, { ID: nuevoId_(), CREADO: ahora_(), 'FECHA ORIGINAL': r.FECHA || '', ID_PLAN: r.ID || '', BLOQUE: r['TÍTULO'] || r.BLOQUE || '',
        TIPO: r.ORIGEN || 'EXTRA', MOTIVO: motivo, ESTADO: 'Pendiente', 'SEMANA DESTINO': isoAFecha(destino), CONTENIDO: String(r.CONTENIDO || '').slice(0, 1500), MIN: r.MIN || '' }));
    });
    if (filas.length) sh.getRange(Math.max(1, sh.getLastRow()) + 1, 1, filas.length, cab.length).setValues(filas);
  });
  MEMO = null; try { invalidarSemana_(); } catch (e) {}
  return { ok: true, movidos: lista.length, afectados: sal, propuesta: molestiaPropuesta_(lista), destino: destino };
}
