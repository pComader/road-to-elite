// ===================== v0.44 · CAMBIAR UN ESTÍMULO POR OTRO (Pablo, 05/12/2026) =====================
/*
 * «En los bloques de la semana, que un estímulo pueda cambiarse por otro: p. ej. 20′ de erg, si no me viene bien, un desplegable con
 *  todas las opciones de endurance y cambiarlo por minutos de carrera Z2. La lista encabezada por los más relacionados, pero con TODOS
 *  los estímulos, por nombre (no por código).»
 *  · Vale para cualquier bloque que no sea de Fabrik (borrador o programado), también carrera y ergo.
 *  · Lista: TODOS los estímulos activos de APP · ESTÍMULOS por nombre; arriba los más afines (mismo grupo de la app, misma familia de
 *    bloques combinados, mismo estímulo de MOTOR · DOSIS, misma carga), ordenados por afinidad.
 *  · Al elegir: TÍTULO, CONTENIDO, MIN, CÓDIGOS e INTENSIDAD con la dosis tipo del elegido; día, turno y orden no se tocan.
 *    Entre estímulos de minutos (carrera Z2, ergo Z2, larga) se conservan los minutos del bloque (20′ de erg → 20′ de carrera Z2).
 *    Sin contenido en el catálogo se usa la dosis tipo de MOTOR · DOSIS.
 */
var EST_MINUTOS_ = /^(W01|W02|W03)$/;
/** Dosis tipo de MOTOR · DOSIS para un código (cuando el catálogo no trae contenido). */
function dosisTipoDe_(c) {
  var D = []; try { D = dsCatalogo_(); } catch (e) {}
  var d = D.filter(function (x) { return x.ded === c; })[0] || D.filter(function (x) { return x.codsL.indexOf(c) >= 0; })[0] || D.filter(function (x) { return (x.accL || []).indexOf(c) >= 0; })[0];
  return d ? { est: d.est, comp: d.comp, texto: d.intens || '', min: d.ud === 'min' ? d.min : 0, umbral: d.umb || 0 } : null;
}
/** Grupo de afinidad de un código: bloque de la app, familia de bloques combinados y estímulo de la dosis. */
function afinidadDe_(c, r) {
  var fam = ''; for (var k in FAMILIAS_) if (FAMILIAS_[k].indexOf(c) >= 0) { fam = k; break; }
  var dt = dosisTipoDe_(c);
  return { bloque: bloqueEstimulo_(c, r), fam: fam, dosis: dt ? dt.est : '', carga: etiquetas_((r && r.CARGA) || ''), origen: norm((r && r.ORIGEN) || '') };
}
/**
 * Lista para cambiar el estímulo del bloque «id»: [{ c, nombre, grupo, min, falta, afin (0–100), rel (bool) }].
 * Primero los relacionados (afin > 0) por afinidad; después todos los demás por grupo y nombre.
 */
function estimulosCambio_(id, lunes) {
  var r = id ? filaPlanId_(id) : null; if (id && !r) throw new Error('no_encontrado');
  lunes = lunesDe_(lunes || (r && celdaIso_(r.FECHA)) || hoyIso_());
  var cat = catalogo_(), faltas = {}; try { estimulosLista_(lunes).forEach(function (x) { faltas[x.c] = x.falta; }); } catch (e) {}
  var mios = r ? codigosDe_(r['CÓDIGOS']) : [], A = mios.map(function (c) { return afinidadDe_(c, cat[c] || r); });
  var origen = r ? norm(r.ORIGEN) : '';
  var lista = Object.keys(cat).filter(function (c) { return mios.indexOf(c) < 0 && (cat[c].CONTENIDO || dosisTipoDe_(c)); }).map(function (c) {
    var e = cat[c], a = afinidadDe_(c, e), p = 0;
    A.forEach(function (m) {
      var q = 0;
      if (m.bloque && m.bloque !== 'Otros' && m.bloque === a.bloque) q += 50;
      if (m.fam && m.fam === a.fam) q += 25;
      if (m.dosis && m.dosis === a.dosis) q += 30;
      if (m.carga.length && a.carga.some(function (x) { return m.carga.indexOf(x) >= 0; })) q += 8;
      if (m.origen && m.origen === a.origen && m.origen !== 'EXTRA') q += 10;
      p = Math.max(p, q);
    });
    if (!A.length && origen && origen === a.origen) p = 30;
    return { c: c, nombre: String(e.NOMBRE || c), grupo: a.bloque, min: +e.MIN || (dosisTipoDe_(c) || {}).min || 0, falta: faltas[c] || 0, afin: Math.min(100, p), rel: p >= 30 };
  });
  return lista.sort(function (x, y) {
    if (x.rel !== y.rel) return x.rel ? -1 : 1;
    if (x.rel && x.afin !== y.afin) return y.afin - x.afin;
    if (!x.rel) { var o = ordenEstimulos_({ bloque: x.grupo, nombre: x.nombre }, { bloque: y.grupo, nombre: y.nombre }); if (o) return o; }
    return x.nombre.localeCompare(y.nombre, 'es');
  });
}
/** Contenido del estímulo elegido con los minutos del bloque (estímulos de minutos) o su dosis tipo. */
function contenidoCambio_(c, e, r) {
  var minAntes = parseFloat(String(r.MIN || '').replace(',', '.')) || 0, antes = codigosDe_(r['CÓDIGOS']), dt = dosisTipoDe_(c);
  var cont = String(e.CONTENIDO || '') || (dt ? 'Dosis tipo · ' + dt.comp + ': ' + dt.texto : ''), min = +e.MIN || (dt && dt.min) || minAntes || 10;
  if (EST_MINUTOS_.test(c) && minAntes && antes.some(function (x) { return EST_MINUTOS_.test(x); })) {
    min = minAntes;   // 20′ de erg → 20′ de carrera Z2 (mismo hueco, misma duración)
    if (/\d+(?:\s*[–-]\s*\d+)?\s*′/.test(cont)) cont = cont.replace(/\d+(?:\s*[–-]\s*\d+)?\s*′/, minAntes + '′');
    else cont = minAntes + '′ · ' + cont;
  }
  return { cont: cont, min: min };
}
