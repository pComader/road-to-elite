// ===================== v0.45 · HECHO POR DEFECTO (Pablo, 07/12/2026) =====================
/*
 * «Que no registre el resultado de un bloque no quiere decir que no se haya hecho. Por defecto, si pasa el día y no se indica otra cosa,
 *  todos los bloques se han llevado a cabo. Si no fuese así, lo marcaré como no hecho o pendiente.»
 *
 * Regla central de «hecho» (la usan la dosis/% SS, el radar, INICIO, el resumen semanal, el aprendizaje, la fuerza base y los ciclos S):
 *  · Registro explícito (APP · REGISTRO) manda: Sí = 1 · Parcial = 0,5 · No = 0.
 *  · Sin registro, un bloque cuenta como HECHO (implícito) si:
 *      – su fecha ya pasó (día < hoy, hora de Madrid),
 *      – está PROGRAMADO (no BORRADOR, ni CANCELADO, NO HACER, OCULTO, SUSTITUIDO, SIN HUECO, PROPUESTA…),
 *      – no es la clase que preparas (ORIGEN CLASE),
 *      – y no se envió al banco de pendientes (APP · BANCO PENDIENTES con ese ID_PLAN y esa fecha original).
 *  · «No hecho» y «Pendiente» desde la app dejan el bloque en NO HACER (con o sin banco): fuera del cómputo.
 * Repo público: aquí no hay datos personales; todo se lee del Sheet.
 */
var HI_VIVO_ = /^(PROGRAMADO)?$/;
/** Bloques enviados al banco de pendientes: { 'ID|yyyy-mm-dd': 1, 'ID|': 1 } (sin fecha original = cualquier fecha). */
function hiBanco_() {
  var o = {};
  try {
    if (!miLibro_().getSheetByName(HOJAS.PENDIENTES)) return o;
    listar_(HOJAS.PENDIENTES).forEach(function (p) { if (p.ID_PLAN) o[String(p.ID_PLAN) + '|' + (celdaIso_(p['FECHA ORIGINAL']) || '')] = 1; });
  } catch (e) {}
  return o;
}
/** Mapa de hecho: h (valor explícito por ID_PLAN), mr (minutos reales), ex (hay registro), banco y hoy. */
function hiMapa_(reg, opts) {
  opts = opts || {};
  var h = {}, mr = {}, ex = {};
  (reg || []).forEach(function (r) {
    var k = r.ID_PLAN; if (!k) return;
    var v = r.HECHO === 'Sí' ? 1 : r.HECHO === 'Parcial' ? 0.5 : r.HECHO === 'No' ? 0 : null;
    if (v == null) return;   // fila sin «HECHO» (solo RPE o notas): no cambia nada, manda la regla por defecto
    h[k] = v; ex[k] = 1;
    var m = dsNum_(r.MIN_REAL, 0); if (v && m > 0) mr[k] = m;
  });
  return { h: h, mr: mr, ex: ex, banco: opts.banco || hiBanco_(), hoy: opts.hoy || hoyIso_() };
}
/** ¿Cuenta como hecho por defecto (sin registro)? */
function hiImplicito_(r, H) {
  if (!r || !r.ID || H.ex[r.ID]) return false;
  var d = celdaIso_(r.FECHA); if (!d || d >= H.hoy) return false;
  if (!HI_VIVO_.test(String(r.ESTADO || '').trim().toUpperCase())) return false;
  if (norm(r.ORIGEN).trim() === 'CLASE') return false;
  if (H.banco[r.ID + '|' + d] || H.banco[r.ID + '|']) return false;
  return true;
}
/** Valor de hecho de una fila del plan (0–1): registro explícito o, si no hay, la regla por defecto. */
function hiValor_(r, H) {
  if (!r) return 0;
  if (H.ex[r.ID]) return H.h[r.ID] || 0;
  return hiImplicito_(r, H) ? 1 : 0;
}
/** Estado de hecho para mostrar: 'Sí' | 'Parcial' | 'No' | 'Sí (por defecto)' | '' (futuro, borrador o fuera). */
function hiEstado_(r, H) {
  if (H.ex[r.ID]) return H.h[r.ID] === 1 ? 'Sí' : H.h[r.ID] === 0.5 ? 'Parcial' : 'No';
  return hiImplicito_(r, H) ? 'Sí (por defecto)' : '';
}
/** Cómodo para quien lee REGISTRO y PLAN por su cuenta: { ID: 1 } con lo hecho (explícito Sí/Parcial o por defecto). */
function hiHechosIds_(plan, reg) {
  var H = hiMapa_(reg || listar_(HOJAS.REGISTRO)), o = {};
  (plan || listar_(HOJAS.PLAN)).forEach(function (r) { if (hiValor_(r, H) > 0) o[r.ID] = 1; });
  return o;
}
