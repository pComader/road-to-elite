// ===================== v0.49.5 · PROGRESIONES DIRIGIDAS (Pablo 10/12/2026) =====================
/*
 * Pablo «apunta» una progresión concreta de N semanas para un estímulo (p. ej. BMU, T2B y HSPU desde el 14/12).
 * Pestaña «APP · PROGRESIONES»: ID | ESTÍMULO | CÓDIGO | INICIO | SEMANAS | SEMANA 1 | SEMANA 2 | SEMANA 3 | ESTADO | NOTA.
 * Al cargar extras (después del relleno SS > S > A), para cada progresión Activa cuya semana k cae en esa semana:
 *   1) si el generador ya creó un bloque con ese CÓDIGO (no Fabrik), su contenido pasa a ser el de la SEMANA k;
 *   2) para T2B (M62): si hay un bloque de agarre R, su línea de T2B se sustituye por la de la progresión (no se duplica el T2B);
 *   3) si no hay bloque, se coloca uno nuevo (dsPoner_) respetando el tope de 25–40′ por sesión y ≥48 h de otro bloque igual.
 * Fabrik manda: nunca se toca una fila de Fabrik ni una con candado.
 */
HOJAS.PROGRESIONES = 'APP · PROGRESIONES';
function progLeer_() { try { return listarHoja_(HOJAS.PROGRESIONES); } catch (e) { return []; } }
function progSemana_(row, lunes) { var ini = celdaIso_(row.INICIO); if (!ini) return 0; var k = Math.round((Date.parse(lunes) - Date.parse(ini)) / 6048e5) + 1, n = Math.max(1, Math.min(3, +row.SEMANAS || 3)); return k >= 1 && k <= n ? k : 0; }
function progAplicar_(E) {
  var hechas = [];
  progLeer_().forEach(function (row) {
    if (norm(row.ESTADO) !== 'ACTIVA') return;
    var k = progSemana_(row, E.lunes); if (!k) return;
    var txt = String(row['SEMANA ' + k] || '').trim(); if (!txt) return;
    var c = String(row['CÓDIGO'] || '').trim(), est = String(row['ESTÍMULO'] || c), cab = 'PROGRESIÓN DIRIGIDA · ' + est.toUpperCase() + ' · S' + k + ' de ' + (+row.SEMANAS || 3) + ' (desde ' + isoAFecha(celdaIso_(row.INICIO)).slice(0, 5) + ')';
    var pq = 'Pablo ' + (row.NOTA ? row.NOTA : 'apuntó esta progresión') + ' · semana ' + k + '.';
    var reg = '\n\nRegistra: reps sin romper, carga y esfuerzo (1 = muy fácil · 10 = máximo esfuerzo)';
    var mios = (E.nuevos || []).filter(function (o) { return !dsEsFab_(o) && codigosDe_(o['CÓDIGOS']).indexOf(c) >= 0; });
    if (mios.length) {
      var o = mios[0]; o['TÍTULO'] = 'PROGRESIÓN · ' + est + ' · S' + k; o.CONTENIDO = cab + '\n' + txt + reg; o['POR QUÉ (cursiva)'] = pq + ' ' + (o['POR QUÉ (cursiva)'] || ''); o._prog = row.ID;
      hechas.push(est + ' S' + k + ' (sobre ' + diaDe_(celdaIso_(o.FECHA)).slice(0, 3).toLowerCase() + ')'); return;
    }
    if (c === 'M62') {   // T2B dentro del agarre R: se sustituye su línea de T2B
      var ag = (E.nuevos || []).filter(function (o) { return o._agr === 'R' || /AGARRE · R/.test(String(o.CONTENIDO || '')); })[0];
      if (ag) {
        ag.CONTENIDO = String(ag.CONTENIDO).replace(/^(DESCARGA \(S4\): )?T2B[^\n]*$/m, 'T2B · ' + cab + ': ' + txt.replace(/\n/g, ' · '));
        ag._prog = row.ID; hechas.push(est + ' S' + k + ' (dentro del agarre R)'); return;
      }
    }
    var ev = {};
    try { var filas = (E.plan || []).concat(E.nuevos || []); ev = infDiasLlenos_(filas, 12, infPresupuesto_()); } catch (eF) {}
    var h = null; try { h = dsPoner_(E, c, pq, { propio: true, completo: true, evitar: ev, titulo: 'PROGRESIÓN · ' + est + ' · S' + k, etiqueta: 'progresión dirigida' }); } catch (eP) {}
    if (h && h.o) { h.o['TÍTULO'] = 'PROGRESIÓN · ' + est + ' · S' + k; h.o.CONTENIDO = cab + '\n' + txt + reg; h.o._prog = row.ID; hechas.push(est + ' S' + k + ' → ' + diaDe_(h.iso).slice(0, 3).toLowerCase()); }
    else hechas.push(est + ' S' + k + ': sin hueco');
  });
  if (hechas.length) (E.log = E.log || []).push('Progresiones dirigidas: ' + hechas.join(', '));
  return hechas;
}
var infRellenarV0495_ = infRellenar_;
infRellenar_ = function (E, out) { var r = infRellenarV0495_(E, out); try { progAplicar_(E); } catch (e) { Logger.log('Progresiones dirigidas: ' + e); } return r; };
