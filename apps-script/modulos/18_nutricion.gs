// ===================== v0.35 · ASISTENTE NUTRICIONAL (DEATHNOTE 29/11 · DN-29-19 a DN-29-32) =====================
/**
 * Un solo motor (DN-29-19): combustibleDia_() (módulo 07) llama a nutriDia_() y la vista Alimentación lee lo mismo.
 * Todos los números salen de aquí, sin IA (DN-29-30). Los datos personales viven SOLO en el Sheet (APP · CONFIG › nut_*,
 * APP · NUTRI PESO…): el repo es público y aquí solo hay fórmulas, valores por defecto genéricos y platos de ejemplo.
 *
 * Gasto (DN-29-20): REE Mifflin-St Jeor (o Cunningham si hay nut_grasa_pct) × factor (1,45) + ejercicio bloque a bloque
 *   (MET − 1) × kg × h (MET de la tabla, o 1 + 0,95 × RPE si hay RPE registrado). Al total se le resta nut_ajuste_lj (12 %)
 *   de lunes a jueves y nut_ajuste_vd (17 %) de viernes a domingo (cambio de Pablo).
 * Peso (DN-29-21): cada 3 mediciones en ayunas nuevas se compara su media con la del ciclo anterior y la base se corrige
 *   ±100–150 kcal desde el lunes siguiente (fila «Ajuste» en APP · NUTRI PESO; acumulado con tope ±500).
 * Caché (DN-29-32): APP · NUTRI DÍA guarda el cálculo con una huella de sus datos; solo se recalcula si cambia la huella
 *   (la semana, el registro, la configuración o el peso) o al «Aprobar día» (nutriRecalcDia_).
 * CONTRATO con INICIO (módulo 20): nutriRecalcDia_(iso) → {iso, kcal, P, H, G, tipo, chip} · nutriSemana_(lunes) → 7 resúmenes.
 */
var NUTRI_VER_ = 'n5';   // v0.53.0 · menú semanal con lotes
HOJAS.NUTRI_DIA = 'APP · NUTRI DÍA'; HOJAS.NUTRI_PESO = 'APP · NUTRI PESO'; HOJAS.PLATOS = 'APP · PLATOS'; HOJAS.NUTRI_FB = 'APP · NUTRI FEEDBACK'; HOJAS.NUTRI_CAMBIOS = 'APP · NUTRI CAMBIOS';
var NUTRI_ESQ_ = {};
NUTRI_ESQ_[HOJAS.NUTRI_DIA] = { cab: ['FECHA', 'TIPO', 'KCAL', 'P (g)', 'H (g)', 'G (g)', 'AGUA (vasos)', 'CAFÉS', 'CAFÉ ÚLTIMA', 'AVISOS', 'HUELLA', 'RESUMEN (JSON)', 'VERSIÓN', 'ACTUALIZADO'],
  anchos: [95, 120, 70, 60, 60, 60, 80, 60, 80, 360, 90, 300, 60, 120], fechas: ['FECHA'], color: '#2e7d32' };
NUTRI_ESQ_[HOJAS.NUTRI_PESO] = { cab: ['FECHA', 'HORA', 'TIPO', 'PESO (kg)', 'ANTES (kg)', 'DESPUÉS (kg)', 'BEBIDO (L)', 'MIN', 'SUDOR (L/h)', 'CICLO', 'MEDIA CICLO', 'AJUSTE (kcal)', 'DESDE', 'NOTAS', 'REGISTRADO'],
  anchos: [95, 60, 110, 80, 80, 80, 80, 55, 80, 60, 90, 90, 95, 320, 120], fechas: ['FECHA', 'DESDE'], color: '#2e7d32',
  listas: { TIPO: ['Ayunas', 'Test de sudor', 'Ajuste'] }, colores: [['TIPO', 'Ajuste', '#e0f5e6']] };
NUTRI_ESQ_[HOJAS.PLATOS] = { cab: ['ID', 'NOMBRE', 'COMIDAS', 'TIPO', 'RACIÓN', 'KCAL', 'P (g)', 'H (g)', 'G (g)', 'PREP (min)', 'CUÁNDO', 'PRE-ENTRENO', 'ETIQUETAS', 'NOTAS', 'FUENTE', 'ACTIVO', 'ACTUALIZADO', 'MONSIEUR CUISINE', 'INGREDIENTES', 'AJUSTE RTE', 'MACROS OFICIALES', 'PASOS', 'UTENSILIOS', 'CONSERVA'],
  anchos: [70, 260, 200, 80, 300, 60, 55, 55, 55, 70, 100, 90, 160, 320, 140, 60, 120, 260, 360, 320, 120, 420, 200, 260], color: '#2e7d32', negrita: 'NOMBRE',
  listas: { TIPO: ['Salado', 'Dulce', 'Postre', 'Bebida'], 'CUÁNDO': ['Siempre', 'Entre semana', 'Solo finde'], 'PRE-ENTRENO': ['Sí', 'No'], ACTIVO: ['Sí', 'No'] } };
// v0.56.0 · lo que Pablo cambia o hace de verdad: cambio de plato, comida fuera, picoteo, lote cocinado / no cocinado
NUTRI_ESQ_[HOJAS.NUTRI_CAMBIOS] = { cab: ['FECHA', 'COMIDA', 'TIPO', 'PLATO_ID', 'PLATO', 'KCAL', 'NOTA', 'REGISTRADO'], anchos: [95, 110, 110, 90, 240, 70, 320, 120], fechas: ['FECHA'], color: '#6a1b9a' };
NUTRI_ESQ_[HOJAS.NUTRI_FB] = { cab: ['FECHA', 'COMIDA', 'PLATO_ID', 'PLATO', 'VOTO', 'NOTA', 'REGISTRADO'], anchos: [95, 110, 80, 240, 60, 320, 120], fechas: ['FECHA'], color: '#2e7d32',
  listas: { VOTO: ['👍', '👎'] } };
Object.keys(NUTRI_ESQ_).forEach(function (k) { ESQUEMA[k] = NUTRI_ESQ_[k]; });
try { SOLO_LECTURA_.push('nutri'); } catch (e) { /* el módulo 15 aún no se ha cargado */ }

// ---------- tablas de la ciencia (deathnote, sección E) ----------
/** MET por tipo de bloque (DN-29-20; Compendio 2024: circuito vigoroso 7,5 · remo vigoroso 7,3 · carrera 10,8 km/h 10,5 · HIIT 11). */
var NUTRI_MET_ = { fuerza: [5, 'Fuerza / halterofilia (con pausas)'], tecnica: [4, 'Técnica / gimnásticos'], metcon: [8, 'Metcon'], z68: [10, 'P1–P4 · Z6–Z8'],
  z2erg: [6, 'Z2 en ergómetro'], z2run: [9, 'Z2 carrera'], calidad: [11, 'Calidad Z4/Z5'], competi: [10, 'Competición / test'], movilidad: [2.5, 'Movilidad / calentamiento'], general: [5, 'Bloque general'] };
var NUTRI_RANGO_ = { fuerza: 2, tecnica: 1, metcon: 4, z68: 7, z2erg: 3, z2run: 3, calidad: 5, competi: 6, movilidad: 0, general: 2 };
var NUTRI_INTRA_LH_ = { fuerza: 0.5, tecnica: 0.4, metcon: 0.6, z68: 0.7, z2erg: 0.6, z2run: 0.6, calidad: 0.7, competi: 0.7, movilidad: 0.3, general: 0.5 };
/** Hidratos por carga (ACSM 2016), g/kg. */
var NUTRI_CHO_ = { descanso: [3, 4], suave: [4, 5], normal: [5, 6], duro: [6, 8], doble: [7, 8] };
var NUTRI_TIPO_NOM_ = { descanso: 'Descanso', suave: 'Día suave', normal: 'Clase normal', duro: 'Día duro', doble: 'Doble sesión' };
/** Reparto por comida [desayuno, media mañana, comida, merienda, cena] según el turno (DN-29-23: con PM, ≈60 % de los hidratos entre comida y merienda). */
var NUTRI_REPARTO_ = {
  descanso: { H: [.25, .15, .30, .10, .20], P: [.22, .15, .25, .13, .25], G: [.25, .15, .25, .10, .25] },
  PM: { H: [.15, .10, .35, .25, .15], P: [.22, .13, .25, .15, .25], G: [.25, .15, .25, .05, .30] },
  AM: { H: [.30, .15, .25, .10, .20], P: [.25, .15, .25, .10, .25], G: [.20, .15, .30, .10, .25] },
  doble: { H: [.25, .15, .25, .20, .15], P: [.25, .15, .22, .13, .25], G: [.20, .15, .30, .05, .30] }
};
var NUTRI_COMIDAS_ = [['desayuno', 'Desayuno'], ['media', 'Media mañana'], ['comida', 'Comida'], ['merienda', 'Merienda'], ['cena', 'Cena']];
var NUTRI_FUENTES_ = [
  ['Mifflin-St Jeor 1990 (REE)', 'https://pubmed.ncbi.nlm.nih.gov/2305711/'],
  ['Compendio de actividades físicas 2024 (MET)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10818145/'],
  ['ACSM/AND/DC 2016 · Nutrition and Athletic Performance', 'https://pubmed.ncbi.nlm.nih.gov/26917108/'],
  ['ISSN 2017 · Nutrient timing (Kerksick)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5596471'],
  ['ISSN 2017 · Protein and exercise (Jäger)', 'https://pubmed.ncbi.nlm.nih.gov/28642676/'],
  ['ISSN 2017 · Creatine (Kreider): 3–5 g/día de mantenimiento', 'https://pubmed.ncbi.nlm.nih.gov/28615996/'],
  ['ISSN 2021 · Caffeine (Guest)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7777221/'],
  ['EFSA 2015 · Seguridad de la cafeína (≈400 mg/día en adultos)', 'https://www.efsa.europa.eu/en/efsajournal/pub/4102'],
  ['ACSM 2007 · Exercise and Fluid Replacement (Sawka)', 'https://pubmed.ncbi.nlm.nih.gov/17277604/'],
  ['COI 2023 · Consenso REDs', 'https://pubmed.ncbi.nlm.nih.gov/37752011/']
];

/** Platos de partida (macros por ración, aproximados con BEDCA/USDA; se editan en APP · PLATOS). COMIDAS: desayuno, media, comida, merienda, cena, pre, post. */
var NUTRI_PLATOS_BASE_ = [
  ['PL01', 'Avena con plátano, miel y yogur proteico', 'desayuno, merienda, pre', 'Dulce', '80 g de avena + 1 plátano + 10 g de miel + 150 g de yogur proteico', 527, 27, 89, 6, 5, 'Siempre', 'Sí', 'avena, fruta'],
  ['PL02', 'Huevos revueltos con tostada y aguacate', 'desayuno, cena', 'Salado', '3 huevos + 60 g de pan + ¼ de aguacate (50 g)', 458, 25, 36, 24, 8, 'Siempre', 'No', 'huevos, aguacate'],
  ['PL03', 'Tostada con AOVE, tomate y jamón', 'desayuno', 'Salado', '80 g de pan + 1 cucharada de AOVE (10 g) + tomate rallado + 40 g de jamón serrano', 395, 19, 43, 17, 5, 'Solo finde', 'No', 'finde, jamón'],
  ['PL04', 'Tortitas de plátano altas en proteína', 'desayuno, merienda, pre', 'Dulce', '60 g de avena + 1 huevo + 100 g de claras + 1 plátano (a la sartén)', 445, 27, 63, 10, 10, 'Siempre', 'Sí', 'tortitas, plátano'],
  ['PL05', 'Bizcocho proteico (porción)', 'media, merienda, pre', 'Dulce', '1 porción (≈90 g) de bizcocho de avena, claras y proteína', 274, 20, 35, 6, 2, 'Siempre', 'Sí', 'bizcocho, batch'],
  ['PL06', 'Muffins proteicos (2 unidades)', 'media, merienda, pre', 'Dulce', '2 muffins caseros de avena, plátano y claras', 255, 18, 30, 7, 2, 'Siempre', 'Sí', 'muffins, batch'],
  ['PL07', 'Mousse de yogur proteico con cacao y fresas', 'merienda, pre, cena', 'Postre', '250 g de yogur proteico + 1 cucharada de cacao puro + 100 g de fresas', 195, 22, 20, 3, 3, 'Siempre', 'Sí', 'postre proteico, con café'],
  ['PL08', 'Cheesecake proteica (porción)', 'merienda, pre, cena', 'Postre', '1 porción de tarta de queso batido, claras y proteína', 206, 20, 18, 6, 2, 'Siempre', 'Sí', 'postre proteico, con café'],
  ['PL09', 'Arroz con leche proteico', 'merienda, pre', 'Postre', '60 g de arroz + 250 ml de leche desnatada + 1 scoop de proteína + canela', 296, 20, 45, 4, 5, 'Siempre', 'Sí', 'postre proteico, pre-entreno con café'],
  ['PL10', 'Arroz con pollo y verduras', 'comida, cena', 'Salado', '100 g de arroz (en crudo) + 150 g de pechuga + verduras + 1 cucharada de AOVE', 635, 44, 86, 13, 15, 'Siempre', 'No', 'arroz, pollo'],
  ['PL11', 'Salmón con patata y verdura', 'comida, cena', 'Salado', '150 g de salmón + 300 g de patata o boniato + verdura', 605, 38, 57, 25, 15, 'Siempre', 'No', 'salmón, patata'],
  ['PL12', 'Pasta con atún y tomate', 'comida', 'Salado', '100 g de pasta (en crudo) + 100 g de atún al natural + 80 g de tomate + 5 g de AOVE', 562, 37, 80, 11, 12, 'Siempre', 'No', 'pasta'],
  ['PL13', 'Tortilla francesa con ensalada y pan', 'cena', 'Salado', '2 huevos + 2 claras + ensalada + 40 g de pan', 292, 21, 25, 12, 7, 'Siempre', 'No', 'huevos'],
  ['PL14', 'Fruta, yogur proteico y nueces', 'media, merienda', 'Dulce', '150 g de fruta + 200 g de yogur proteico + 15 g de nueces', 295, 22, 28, 11, 2, 'Siempre', 'No', 'fruta'],
  ['PL15', 'Bocadillo de pavo y queso fresco', 'media', 'Salado', '80 g de pan + 60 g de pavo + 50 g de queso fresco', 313, 25, 42, 5, 3, 'Entre semana', 'No', 'tupper'],
  ['PL16', 'Plátano y tortitas de arroz con miel', 'pre, merienda', 'Dulce', '1 plátano + 3 tortitas de arroz + 10 g de miel', 217, 3, 50, 1, 1, 'Siempre', 'Sí', 'pre rápido'],
  ['PL17', 'Wok de ternera con fideos de arroz', 'comida, cena', 'Salado', '150 g de ternera magra + 80 g de fideos de arroz + verduras + salsa de soja', 528, 35, 70, 12, 15, 'Siempre', 'No', 'ternera'],
  ['PL18', 'Queso batido con avena y fruta', 'cena, media', 'Dulce', '250 g de queso batido 0 % + 30 g de avena + fruta', 300, 28, 40, 3, 2, 'Siempre', 'No', 'antes de dormir']
];

// ---------- utilidades ----------
function nutNum_(v, def) { var s = String(v == null ? '' : v).replace(/\s/g, '').replace(',', '.').replace(/[^\d.\-]/g, ''); var n = parseFloat(s); return isNaN(n) ? def : n; }
function nutPct_(v, def) { var n = nutNum_(v, def); return n > 1 ? n / 100 : n; }
function nutBool_(v) { return /^(TRUE|S[IÍ]|1|VERDADERO|ON)$/i.test(String(v || '').trim()); }
function nutMin_(hhmm, def) { var m = String(hhmm || '').match(/(\d{1,2})[:.h](\d{2})/); return m ? +m[1] * 60 + +m[2] : def; }
function nutHora_(min) { min = Math.max(0, Math.min(24 * 60 - 1, Math.round(min / 5) * 5)); return ('0' + Math.floor(min / 60)).slice(-2) + ':' + ('0' + (min % 60)).slice(-2); }
function nutR_(x, p) { p = p || 1; var d = p < 1 ? String(p).split('.')[1].length : 0; return +(Math.round(x / p) * p).toFixed(d); }
function nutHash_(s) { s = String(s); var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
function nutMiles_(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
function nutDow_(iso) { return new Date(iso + 'T12:00:00Z').getUTCDay(); }
function nutHojaOk_(h) { try { hojaMia_(h); return true; } catch (e) { return false; } }

/** Configuración nut_* (con valores por defecto genéricos; los datos de Pablo están en el Sheet). */
function nutriCfg_(c) {
  c = c || leerConfig_();
  return {
    altura: nutNum_(c.nut_altura_cm, 0), edad: nutNum_(c.nut_edad, 0), sexo: /^M|^F/i.test(String(c.nut_sexo || '')) ? 'M' : 'H', grasa: nutNum_(c.nut_grasa_pct, 0),
    pesoCfg: nutNum_(c.nut_peso_kg, 0) || nutNum_(c.peso_kg, 90), factor: nutNum_(c.nut_factor_actividad, 1.45),
    ajLJ: nutPct_(c.nut_ajuste_lj, 0), ajVD: nutPct_(c.nut_ajuste_vd, 0),   // v0.35.1 · Pablo 29/11: sin recorte fijo; solo el ajuste por tendencia de peso (cada 3 pesadas)
    protKg: nutNum_(c.nut_proteina_g_kg, 2.0), grasaKg: Math.max(0.6, nutNum_(c.nut_grasa_g_kg, 0.6)), grasaPct: nutNum_(c.nut_grasa_min_pct, 20) || 20,
    // v0.55.0 · Pablo 29/12: recorte excepcional (fiestas) y proteína alta cuando hay déficit u operación
    recPct: nutNum_(c.nut_recorte_pct, 0), recDesde: celdaIso_(c.nut_recorte_desde) || '', recHasta: celdaIso_(c.nut_recorte_hasta) || '', protDef: nutNum_(c.nut_proteina_deficit_g_kg, 2.4) || 2.4,
    gScoop: nutNum_(c.nut_proteina_g_scoop, 25), scoops: nutNum_(c.nut_batido_scoops, 2), proteina: String(c.nut_proteina || 'proteína vegetal (guisante o soja)'),
    creatina: nutNum_(c.nut_creatina_g, 5) || 5, suplementos: String(c.nut_suplementos || '').split(/\s*[,;]\s*/).filter(Boolean),
    viaje: nutBool_(c.nut_modo_viaje), recomp: nutBool_(c.nut_recomposicion), objetivo: String(c.nut_objetivo || 'mantener').toLowerCase(),
    despertar: nutMin_(c.nut_hora_despertar, 7 * 60), am: nutMin_(c.nut_hora_am, 7 * 60 + 30), pm: nutMin_(c.nut_hora_pm, 18 * 60 + 30),
    comida: nutMin_(c.nut_hora_comida, 14 * 60), dormir: nutMin_(c.nut_hora_dormir, 23 * 60),
    cafeMg: nutNum_(c.nut_cafe_mg, 80), cafeMax: nutNum_(c.nut_cafeina_max_mg, 400), cafeHabito: String(c.nut_cafeina || ''),
    alergias: String(c.nut_alergias || ''), excluidos: String(c.nut_excluidos || ''), alcohol: String(c.nut_alcohol || ''), dondeCome: String(c.nut_comidas || ''),
    sudorLh: nutNum_(c.nut_sudor_l_h, 1.0), vasoMl: nutNum_(c.nut_vaso_ml, 250) || 250, pesoDias: String(c.nut_peso_dias || 'L,X,V').toUpperCase(),
    carpeta: String(c.nut_carpeta_id || ''), recetas: String(c.nut_recetas_id || '')
  };
}

// ---------- 1 · clasificación de bloques y sesiones ----------
function nutriTipoBloque_(r) {
  var t = norm((r['TÍTULO'] || '') + ' ' + (r.BLOQUE || '') + ' ' + (r.INTENSIDAD || '')), cods = String(r['CÓDIGOS'] || ''), o = norm(r.ORIGEN);
  if (/COMPETI|\bTEST\b|GRABACION/.test(t)) return 'competi';
  if (/\bR01\b|\bR04\b/.test(cods) || /Z6|Z7|Z8|\bP[1-4]\b/.test(t) || o === 'Z6–Z8' || o === 'Z6-Z8') return 'z68';
  if (/\bW04\b|\bR02\b|\bR03\b/.test(cods) || /CALIDAD|\bZ4\b|\bZ5\b|UMBRAL|SERIES/.test(t)) return 'calidad';
  if (/MOVILIDAD|WARM|CALENTAMIENTO|ACTIVACI|ESTIRA/.test(t) || o === 'MOVILIDAD') return 'movilidad';
  if (/METCON|WOD|AMRAP|EMOM|FOR TIME|CHIPPER/.test(t)) return 'metcon';
  if (/\bW01\b|\bW02\b/.test(cods) || /\bZ2\b|RODAJE|AEROBIC/.test(t) || o === 'CARRERA') return /REMO|ROW|BIKE|SKI|ERG|BICI/.test(t) ? 'z2erg' : 'z2run';
  if (/TECNICA|GIMNAS|SKILL|HANDSTAND|PINO/.test(t) || o === 'TÉCNICA' || o === 'TECNICA') return 'tecnica';
  if (/FUERZA|STRENGTH|SQUAT|DEADLIFT|HALTER|SNATCH|CLEAN|JERK|PRESS|ACCESORIO/.test(t)) return 'fuerza';
  return o === 'FABRIK' && /CLASE/.test(t) ? 'metcon' : 'general';
}
/** Bloques del día con sus kcal (DN-29-20) y sesiones por turno (para los horarios y el pre/intra/post). */
function nutriEjercicio_(filas, registro, peso, cfg) {
  var bloques = [], ses = {};
  filas.forEach(function (r) {
    var rg = registro[r.ID] || null; if (rg && rg.HECHO === 'No') return;
    var tipo = nutriTipoBloque_(r), fab = norm(r.ORIGEN) === 'FABRIK', t = norm((r['TÍTULO'] || '') + ' ' + (r.BLOQUE || ''));
    var min = nutNum_(rg && rg.MIN_REAL, 0) || nutNum_(r.MIN, 0) || (fab ? (/METCON|WOD/.test(t) ? 20 : 18) : 12);
    var rpe = rg ? nutNum_(rg.RPE, 0) : 0, met = rpe >= 1 && rpe <= 10 ? Math.round((1 + 0.95 * rpe) * 100) / 100 : NUTRI_MET_[tipo][0];
    var kcal = Math.max(0, (met - 1) * peso * min / 60);
    var turno = r.TURNO === 'AM' ? 'AM' : 'PM';
    bloques.push({ id: r.ID || '', titulo: r['TÍTULO'] || r.BLOQUE || 'Bloque', turno: turno, tipo: tipo, nombreTipo: NUTRI_MET_[tipo][1], min: Math.round(min), met: met, porRpe: rpe >= 1, rpe: rpe || null, kcal: Math.round(kcal) });
    var s = ses[turno] = ses[turno] || { turno: turno, min: 0, kcal: 0, tipo: 'movilidad', titulos: [] };
    s.min += min; s.kcal += kcal; s.titulos.push(r['TÍTULO'] || r.BLOQUE || '');
    if (NUTRI_RANGO_[tipo] > NUTRI_RANGO_[s.tipo]) s.tipo = tipo;
  });
  var out = [];
  ['AM', 'PM'].forEach(function (k) {
    var s = ses[k]; if (!s || s.min < 10) return;
    s.ini = k === 'AM' ? cfg.am : cfg.pm; s.fin = s.ini + s.min; s.min = Math.round(s.min); s.kcal = Math.round(s.kcal);
    s.nombreTipo = NUTRI_MET_[s.tipo][1]; s.electrolitos = s.tipo === 'z68' || s.tipo === 'competi' || s.min > 75;
    out.push(s);
  });
  return { bloques: bloques, sesiones: out, kcal: bloques.reduce(function (a, b) { return a + b.kcal; }, 0) };
}

// ---------- 2 · gasto, macros y avisos (función pura: la prueban los tests) ----------
/** inp: { iso, hoy, cfg, peso, pesoFuente, filas, registro, manana (cargaDia_), op, ajustePeso, platos, fb, recetas, pesoEstado } */
function nutriCalcular_(inp) {
  var cfg = inp.cfg, kg = inp.peso, iso = inp.iso, dow = nutDow_(iso), finde = dow === 0 || dow === 6, lj = dow >= 1 && dow <= 4;
  var carga = cargaDia_(inp.filas), ej = nutriEjercicio_(inp.filas, inp.registro || {}, kg, cfg), m = inp.manana || { tipo: 'descanso' };
  var tipo = carga.tipo, op = inp.op || null, post07 = !!(op && op.dn != null && op.dn >= 0 && op.dn <= 7), avisos = [], porque = [];
  // REE
  var ree, formula, magra = kg * (1 - (cfg.grasa > 0 ? cfg.grasa : 15) / 100);
  if (cfg.grasa > 0) { ree = 500 + 22 * magra; formula = 'Cunningham: 500 + 22 × masa magra (' + nutR_(magra, 0.1) + ' kg, ' + cfg.grasa + ' % de grasa) = ' + nutMiles_(ree) + ' kcal'; }
  else if (cfg.altura > 0 && cfg.edad > 0) { ree = 10 * kg + 6.25 * cfg.altura - 5 * cfg.edad + (cfg.sexo === 'M' ? -161 : 5); formula = 'Mifflin-St Jeor: 10 × ' + nutR_(kg, 0.1) + ' kg + 6,25 × ' + cfg.altura + ' cm − 5 × ' + cfg.edad + ' años ' + (cfg.sexo === 'M' ? '− 161' : '+ 5') + ' = ' + nutMiles_(ree) + ' kcal'; }
  else { ree = 21 * kg; formula = 'Estimación 21 kcal/kg (faltan nut_altura_cm y nut_edad en APP · CONFIG) = ' + nutMiles_(ree) + ' kcal'; avisos.push({ n: 'aviso', t: 'Faltan altura y edad en APP · CONFIG (nut_altura_cm, nut_edad): el gasto es una estimación gruesa.' }); }
  var base = ree * cfg.factor, bruto = base + ej.kcal, aj = lj ? cfg.ajLJ : cfg.ajVD, ajustado = bruto * (1 - aj);
  porque.push(formula, 'Base sin ejercicio: REE × ' + String(cfg.factor).replace('.', ',') + ' = ' + nutMiles_(base) + ' kcal',
    'Ejercicio: Σ (MET − 1) × ' + nutR_(kg, 0.1) + ' kg × horas = ' + nutMiles_(ej.kcal) + ' kcal' + (ej.bloques.length ? ' (' + ej.bloques.map(function (b) { return b.titulo + ' ' + b.min + '′ · MET ' + String(b.met).replace('.', ',') + (b.porRpe ? ' por RPE ' + b.rpe : '') + ' = ' + b.kcal; }).join(' · ') + ')' : ''),
    'Tu ajuste ' + (lj ? 'de lunes a jueves' : 'de viernes a domingo') + ': −' + nutR_(aj * 100, 0.1) + ' % sobre ' + nutMiles_(bruto) + ' = ' + nutMiles_(ajustado) + ' kcal');
  var ajPeso = inp.ajustePeso || 0; if (post07 && ajPeso < 0) ajPeso = 0;
  var kcal = ajustado + ajPeso;
  if (ajPeso) porque.push('Tendencia de peso (ciclos de 3 mediciones): ' + (ajPeso > 0 ? '+' : '') + ajPeso + ' kcal');
  var duroManana = m.tipo === 'duro' || m.tipo === 'doble' || m.z68 || m.calidad || m.test;
  var recomp = cfg.recomp && (tipo === 'descanso' || tipo === 'suave') && !duroManana && !post07;
  if (recomp) { kcal *= 0.9; porque.push('Recomposición: −10 % (solo días suaves o de descanso y nunca antes de Z6–Z8, calidad, doble o test)'); }
  else if (cfg.recomp) porque.push('Recomposición activada pero hoy no aplica (' + (post07 ? 'D0–D7 de la operación' : duroManana ? 'mañana hay carga alta' : 'día de carga') + ')');
  // v0.55.0 · Pablo 29/12: recorte excepcional por fechas (comidas fuera, picoteo) → −X % de kcal, grasa al mínimo y proteína alta para mantener músculo
  var recorte = cfg.recPct > 0 && cfg.recDesde && iso >= cfg.recDesde && (!cfg.recHasta || iso <= cfg.recHasta);
  if (recorte) { kcal *= 1 - cfg.recPct / 100; porque.push('Recorte excepcional −' + cfg.recPct + ' % (' + isoAFecha(cfg.recDesde) + (cfg.recHasta ? '–' + isoAFecha(cfg.recHasta) : '') + '): fechas de comer fuera y picar. Proteína alta y grasa al mínimo para no perder músculo.'); }
  var opRecup = !!(op && op.dn != null && op.dn >= 0 && op.dn <= 15);
  // macros: proteína por g/kg; grasa en su MÍNIMO saludable (≥20 % de las kcal y ≥0,6 g/kg; ACSM 2016); los hidratos absorben el resto
  var protKg = (post07 || opRecup || recorte || recomp) ? Math.max(cfg.protDef, cfg.protKg) : cfg.protKg, cho = post07 ? [3, 4] : NUTRI_CHO_[tipo];
  var gMinDe = function (k) { return Math.max(cfg.grasaKg * kg, cfg.grasaPct / 100 * k / 9); };
  var P = protKg * kg, G = gMinDe(kcal), gKg = G / kg;
  if (post07) { var suelo = 4 * P + 4 * cho[0] * kg + 9 * G; if (kcal < suelo) { kcal = suelo; G = gMinDe(kcal); porque.push('Operación D0–D7: sin déficit → al menos ' + nutMiles_(suelo) + ' kcal (proteína 2,2 g/kg e hidratos 3 g/kg)'); } }
  var H = (kcal - 4 * P - 9 * G) / 4;
  if (H > cho[1] * kg) { G = Math.max(G, Math.min(0.25 * kcal / 9, (kcal - 4 * P - 4 * cho[1] * kg) / 9)); H = (kcal - 4 * P - 9 * G) / 4; }   // solo si sobran hidratos: la grasa sube como mucho al 25 %
  gKg = G / kg;
  H = Math.max(0, H);
  kcal = nutR_(kcal, 10); P = nutR_(P); G = nutR_(G); H = nutR_((kcal - 4 * P - 9 * G) / 4);
  var hKg = H / kg;
  if (hKg < cho[0] - 0.05) avisos.push({ n: 'aviso', t: 'Hidratos a ' + String(nutR_(hKg, 0.1)).replace('.', ',') + ' g/kg, por debajo del rango del día (' + NUTRI_TIPO_NOM_[tipo] + ': ' + cho[0] + '–' + cho[1] + ' g/kg, ACSM): concéntralos antes y después de la sesión.' });
  porque.push('Proteína ' + String(protKg).replace('.', ',') + ' g/kg = ' + P + ' g (incluye el batido) · grasa ' + String(nutR_(gKg, 0.01)).replace('.', ',') + ' g/kg = ' + G + ' g · hidratos = lo que queda = ' + H + ' g (' + String(nutR_(hKg, 0.1)).replace('.', ',') + ' g/kg; rango del día ' + cho[0] + '–' + cho[1] + ')');
  // REDs (COI 2023)
  var ea = (kcal - ej.kcal) / magra;
  porque.push('Energía disponible: (' + nutMiles_(kcal) + ' − ' + nutMiles_(ej.kcal) + ') / ' + nutR_(magra, 0.1) + ' kg de masa magra' + (cfg.grasa > 0 ? '' : ' (estimada con un 15 % de grasa)') + ' = ' + nutR_(ea, 0.1) + ' kcal/kg');
  if (ea < 30) avisos.push({ n: 'alerta', t: 'REDs: energía disponible ' + String(nutR_(ea, 0.1)).replace('.', ',') + ' kcal/kg de masa magra (< 30). Sube hidratos hoy o quita el recorte; si se repite, habla con un dietista-nutricionista.' });
  else if (ea < 35) avisos.push({ n: 'aviso', t: 'Energía disponible ' + String(nutR_(ea, 0.1)).replace('.', ',') + ' kcal/kg de masa magra (< 35): vigila sueño, rendimiento y peso; no lo encadenes muchos días.' });
  // batido y suplementos (DN-29-24)
  var viaje = cfg.viaje, batido = viaje ? null : { scoops: cfg.scoops, P: nutR_(cfg.scoops * cfg.gScoop), H: nutR_(cfg.scoops * 1.5), G: nutR_(cfg.scoops * 1), texto: cfg.scoops + ' scoops de ' + cfg.proteina + ' (' + nutR_(cfg.scoops * cfg.gScoop) + ' g de proteína)' };
  if (batido) batido.kcal = 4 * batido.P + 4 * batido.H + 9 * batido.G;
  var sup = [];
  if (!viaje) sup.push({ nombre: 'Creatina monohidrato (Creapure)', dosis: cfg.creatina + ' g', nota: 'Todos los días, también los de descanso, con una comida. Dosis fija, no va por peso (ISSN: 3–5 g/día de mantenimiento).' });
  if (batido) sup.push({ nombre: 'Batido de proteína', dosis: batido.texto, nota: 'Cuenta dentro de los ' + P + ' g de proteína del día.' });
  cfg.suplementos.forEach(function (s) { if (!/CREATIN|PROTEIN|BATIDO/.test(norm(s))) sup.push({ nombre: s.charAt(0).toUpperCase() + s.slice(1), dosis: 'la que tomas', nota: '' }); });
  if (viaje) avisos.push({ n: 'info', t: 'Modo viaje: sin batido ni creatina; toda la proteína sale de las comidas. Fuera de casa: plancha + arroz o patata + fruta, y yogur o queso fresco de postre.' });
  // modo operación (DN-29-29)
  if (op && op.activo) {
    if (op.dn != null && op.dn < 0) {
      avisos.push({ n: 'op', t: 'Modo operación (D' + op.dn + '): nada nuevo sin tu clínica (ni suplementos ni cambios de dieta).' + (op.confirmada ? '' : ' Confirma con ella si sigues con creatina y proteína.') });
      if (op.dn >= -7) avisos.push({ n: 'op', t: 'Días previos: la hoja de tu clínica manda. Suelen pedir dejar omega-3, vitamina E alta, alcohol y AINE/aspirina unos días antes (y la cafeína el día de la operación). Revisa qué dice la tuya sobre el omega-3 y la vitamina E.' });
    } else if (post07) avisos.push({ n: 'op', t: 'Operación D' + op.dn + ': el gasto baja mucho y las kcal bajan solas; aun así no hay déficit extra, proteína ' + String(protKg).replace('.', ',') + ' g/kg, grasa al mínimo saludable e hidratos 3–4 g/kg para cicatrizar. Suplementos solo los que autorice la clínica.' });
    else if (opRecup) avisos.push({ n: 'op', t: 'Operación D' + op.dn + ' (sin sudar): proteína ' + String(protKg).replace('.', ',') + ' g/kg para mantener músculo con menos entreno; grasa al mínimo; los hidratos siguen al entreno que haya.' });
  }
  // hidratación (DN-29-25)
  var baseMl = 35 * kg, intra = 0, postMl = 0;
  ej.sesiones.forEach(function (s) { var h = s.min / 60, i = NUTRI_INTRA_LH_[s.tipo] * h * 1000; s.intraMl = nutR_(i, 50); s.perdidaMl = nutR_(cfg.sudorLh * h * 1000, 50); s.postMl = nutR_(Math.max(0, s.perdidaMl - i) * 1.25, 50); intra += s.intraMl; postMl += s.postMl; });
  var totalMl = nutR_(baseMl + intra + postMl, 50), electro = ej.sesiones.some(function (s) { return s.electrolitos; });
  var hid = { baseMl: nutR_(baseMl, 50), intraMl: intra, postMl: postMl, totalMl: totalMl, litros: nutR_(totalMl / 1000, 0.1), vasoMl: cfg.vasoMl, vasos: Math.ceil(totalMl / cfg.vasoMl), electrolitos: electro,
    casera: 'Bebida casera: 500 ml de agua + 1 g de sal (≈¼ de cucharadita rasa, ≈400 mg de sodio) + el zumo de ½ limón' + (ej.sesiones.some(function (s) { return s.min > 75; }) ? '; como pasa de 75′, + 30 g de azúcar o miel (≈30 g de hidratos)' : '') + '. Cantidades orientativas.',
    reglas: 'Base 35 ml/kg + lo que sudes. Que la orina sea amarilla clara; no pierdas más del 2 % del peso (' + nutR_(kg * 0.02, 0.1) + ' kg) en una sesión y no bebas de más (hiponatremia).' };
  porque.push('Agua: 35 ml/kg = ' + nutR_(baseMl / 1000, 0.1) + ' L + durante ' + nutR_(intra / 1000, 0.1) + ' L + reposición ' + nutR_(postMl / 1000, 0.1) + ' L (1,25 × lo que sudas de más, con ' + String(cfg.sudorLh).replace('.', ',') + ' L/h) = ' + hid.litros + ' L');
  // cafeína
  var cafeHasta = cfg.dormir - 6 * 60, caf = { mgCafe: cfg.cafeMg, max: cfg.cafeMax, hasta: nutHora_(cafeHasta), habito: cfg.cafeHabito,
    pre: ej.sesiones.filter(function (s) { return s.tipo === 'z68' || s.tipo === 'competi' || s.tipo === 'calidad'; }).map(function (s) { var ok = s.ini - 50 <= cafeHasta; return { turno: s.turno, mg: ok ? nutR_(3 * kg, 10) : nutR_(1.5 * kg, 10), hora: nutHora_(s.ini - 50), texto: ok ? 'Opcional: 3 mg/kg (≈' + nutR_(3 * kg, 10) + ' mg) 45–60′ antes; cuenta dentro de tu tope diario.' : 'Faltan menos de 6 h para dormir: como mucho 1,5 mg/kg (≈' + nutR_(1.5 * kg, 10) + ' mg) o nada.' }; }) };
  // comidas
  var tl = nutriComidas_({ iso: iso, finde: finde, cfg: cfg, kg: kg, tipo: tipo, P: P, H: H, G: G, batido: batido, ses: ej.sesiones, manana: m, platos: inp.platos || [], fb: inp.fb || {}, recetas: inp.recetas || [], creatina: viaje ? 0 : cfg.creatina, cambios: inp.cambios || [] });
  var tomas = tl.items.filter(function (i) { return (i.obj && i.obj.P >= 20) || i.clave === 'batido'; }).length;
  porque.push('Proteína en ' + tomas + ' tomas de ≥20 g (objetivo 4–5 tomas de 0,3–0,4 g/kg ≈ ' + nutR_(0.3 * kg) + '–' + nutR_(0.4 * kg) + ' g)');
  var chip = NUTRI_TIPO_NOM_[tipo] + (carga.z68 ? ' · Z6–Z8' : '') + (carga.calidad ? ' · calidad' : '') + (carga.test ? ' · test' : '') + (post07 ? ' · D' + op.dn : '');
  return { v: NUTRI_VER_, iso: iso, dia: diaDe_(iso), tipo: tipo, chip: chip, kcal: kcal, P: P, H: H, G: G,
    gkg: { P: nutR_(P / kg, 0.1), H: nutR_(hKg, 0.1), G: nutR_(G / kg, 0.01) }, rangos: { P: [nutR_(1.8 * kg), nutR_(Math.max(2.2, protKg) * kg)], H: [nutR_(cho[0] * kg), nutR_(cho[1] * kg)], G: [nutR_(gMinDe(kcal)), nutR_(0.25 * kcal / 9)] },
    energia: { ree: nutR_(ree), base: nutR_(base), ejercicio: ej.kcal, bruto: nutR_(bruto), ajustePct: nutR_(aj * 100, 0.1), ajustado: nutR_(ajustado), ajustePeso: ajPeso, recomp: recomp, ea: nutR_(ea, 0.1), magra: nutR_(magra, 0.1) },
    peso: { kg: nutR_(kg, 0.1), fuente: inp.pesoFuente || 'APP · CONFIG', estado: inp.pesoEstado || null },
    bloques: ej.bloques, sesiones: ej.sesiones.map(function (s) { return { turno: s.turno, ini: nutHora_(s.ini), fin: nutHora_(s.fin), min: s.min, tipo: s.tipo, nombreTipo: s.nombreTipo, kcal: s.kcal, electrolitos: s.electrolitos, intraMl: s.intraMl, postMl: s.postMl, titulos: s.titulos }; }),
    comidas: tl.items, verdura: tl.verdura, batido: batido, suplementos: sup, hidratacion: hid, cafeina: caf, avisos: avisos, porque: porque,
    modos: { viaje: viaje, recomp: cfg.recomp, recorte: recorte ? cfg.recPct : 0, op: op && op.activo ? { dn: op.dn, fase: op.fase, post07: post07 } : null },
    manana: { tipo: m.tipo, duro: !!duroManana }, fuentes: NUTRI_FUENTES_ };
}

// ---------- 3 · cinco comidas + pre/intra/post alrededor de cada sesión (DN-29-23/25) ----------
function nutriComidas_(c) {
  var cfg = c.cfg, kg = c.kg, am = c.ses.filter(function (s) { return s.turno === 'AM'; })[0], pm = c.ses.filter(function (s) { return s.turno === 'PM'; })[0];
  var patron = am && pm ? 'doble' : pm ? 'PM' : am ? 'AM' : 'descanso', R = NUTRI_REPARTO_[patron], b = c.batido || { P: 0, H: 0, G: 0 };
  var resto = { P: Math.max(0, c.P - b.P), H: Math.max(0, c.H - b.H), G: Math.max(0, c.G - b.G) }, items = [], usados = {};
  try { var plS = nutriPlanSemana_(lunesDe_(c.iso), c.platos, c.fb, c.cfg); c.plan = plS && plS.slots[c.iso] ? plS.slots[c.iso] : null; c.planIds = {}; if (plS) plS.dias.forEach(function (d) { Object.keys(plS.slots[d]).forEach(function (o) { c.planIds[plS.slots[d][o].id] = 1; }); }); } catch (e) { c.plan = null; }
  var horas = {}; horas.desayuno = am ? am.fin + 30 : cfg.despertar + 30;
  horas.comida = pm ? Math.max(12 * 60 + 30, Math.min(cfg.comida, pm.ini - 210)) : cfg.comida;
  horas.media = Math.min(horas.desayuno + 180, horas.comida - 90); if (horas.media <= horas.desayuno + 60) horas.media = horas.desayuno + 90;
  horas.merienda = pm ? pm.ini - 75 : 17 * 60 + 30;
  horas.cena = pm ? Math.min(Math.max(pm.fin + 75, 20 * 60 + 30), cfg.dormir - 90) : 21 * 60; if (pm && horas.cena < pm.fin + 30) horas.cena = pm.fin + 30;
  var nombres = { desayuno: am ? 'Desayuno · post-entreno AM' : 'Desayuno', media: 'Media mañana', comida: pm ? 'Comida (3–4 h antes del PM)' : 'Comida', merienda: pm ? 'Merienda · pre-entreno PM' : 'Merienda', cena: pm ? 'Cena · post-entreno' : 'Cena' };
  // v0.56.0 · «comí fuera» y «picoteo»: lo que sobra se descuenta de las comidas siguientes (la proteína se mantiene)
  var camb = c.cambios || [], deuda = 0, idxDe = {}; NUTRI_COMIDAS_.forEach(function (k, i) { idxDe[k[0]] = i; });
  NUTRI_COMIDAS_.forEach(function (k, i) {
    var o = { P: nutR_(resto.P * R.P[i]), H: nutR_(resto.H * R.H[i]), G: nutR_(resto.G * R.G[i]) }; o.kcal = 4 * o.P + 4 * o.H + 9 * o.G;
    if (deuda > 0) { var quedan = NUTRI_COMIDAS_.slice(i).reduce(function (a, kk, j) { return a + resto.H * R.H[i + j] * 4 + resto.G * R.G[i + j] * 9; }, 0) || 1, fq = Math.max(0.5, 1 - deuda / quedan);
      var antes = o.kcal; o.H = nutR_(o.H * fq); o.G = nutR_(Math.max(o.G * fq, 3)); o.kcal = 4 * o.P + 4 * o.H + 9 * o.G; deuda = Math.max(0, deuda - (antes - o.kcal)); o.recorte = true; }
    var slot = k[0] === 'merienda' && pm ? 'pre' : k[0];
    var fuera = camb.filter(function (x) { return x.comida === k[0] && x.tipo === 'fuera'; }).pop();
    var pl = fuera ? { plato: nutFueraPlato_(fuera), alternativa: null, receta: null } : nutriElegirPlato_(c, slot, k[0], o, usados), txt = '';
    if (fuera) deuda += Math.max(0, pl.plato.kcal - o.kcal);
    camb.filter(function (x) { return x.comida === k[0] && x.tipo === 'picoteo'; }).forEach(function (x) { deuda += x.kcal || 300; });
    if (k[0] === 'merienda' && pm) txt = '60–90′ antes: ≈1 g/kg de hidratos (≈' + nutR_(kg) + ' g) + ≈20 g de proteína, poca grasa y fibra. Un postre proteico con café también vale.';
    if (k[0] === 'comida' && pm) txt = 'Comida principal 3–4 h antes: 1–1,5 g/kg de hidratos (' + nutR_(kg) + '–' + nutR_(1.5 * kg) + ' g).';
    if (k[0] === 'desayuno' && am) txt = 'Desayuno completo justo después de la sesión de la mañana.';
    if (k[0] === 'cena' && (c.tipo === 'duro' || c.tipo === 'doble')) txt = 'Día duro: 30–40 g de esta proteína pueden ir antes de dormir (yogur griego o queso batido).';
    if (k[0] === 'cena' && (c.manana.tipo === 'duro' || c.manana.tipo === 'doble' || c.manana.calidad || c.manana.z68)) txt += (txt ? ' ' : '') + 'Mañana hay carga alta: no recortes los hidratos de la cena.';
    if (k[0] === 'comida' && c.creatina) txt += (txt ? ' ' : '') + 'Creatina ' + c.creatina + ' g con esta comida (todos los días).';
    if (fuera) txt = 'Comida fuera: prioriza proteína a la plancha o al horno + hidrato (arroz, patata, pan) y verdura; evita fritos, salsas y postre. Agua, no alcohol.';
    if (o.recorte) txt += (txt ? ' ' : '') + 'Más ligera porque antes comiste fuera o picaste: misma proteína, menos hidratos y grasa.';
    var pics = camb.filter(function (x) { return x.comida === k[0] && x.tipo === 'picoteo'; });
    items.push({ clave: k[0], tipo: 'comida', hora: nutHora_(horas[k[0]]), min: horas[k[0]], nombre: nombres[k[0]], obj: o, plato: pl.plato, alternativa: pl.alternativa, opciones: pl.opciones || [], receta: pl.receta, fuera: !!fuera, picoteo: pics.reduce(function (a, x) { return a + (x.kcal || 300); }, 0), texto: txt.trim() });
  });
  var sesItems = function (s) {
    var h = s.min / 60, t = s.tipo, pre, intra, post;
    if (t === 'z68' || t === 'competi') pre = '1–1,5 g/kg de hidratos 2–3 h antes (' + nutR_(kg) + '–' + nutR_(1.5 * kg) + ' g).';
    else if (t === 'calidad') pre = '≈1 g/kg de hidratos 2–3 h antes (' + nutR_(kg) + ' g).';
    else if ((t === 'z2run' || t === 'z2erg') && s.turno === 'AM') pre = pm && NUTRI_RANGO_[pm.tipo] >= 4 ? 'Por la tarde hay intensidad: 20–30 g de hidratos antes (un plátano o 2 tortitas de arroz).' : 'Opcional: 20–30 g de hidratos (puedes ir en ayunas si es suave).';
    else if (s.turno === 'AM') pre = 'Algo ligero 60–90′ antes: 0,5–1 g/kg de hidratos, poca grasa y fibra.';
    else pre = t === 'metcon' ? 'Merienda de ≈1 g/kg de hidratos.' : 'Merienda estándar.';
    pre += ' 💧 Agua: ' + nutR_(5 * kg, 10) + '–' + nutR_(7 * kg, 10) + ' ml unas 4 h antes (5–7 ml/kg); si a las 2 h la orina sigue oscura, ' + nutR_(3 * kg, 10) + '–' + nutR_(5 * kg, 10) + ' ml más (3–5 ml/kg). Con algo de sal (comida salada o una pizca en el agua) para retenerla.';
    intra = '💧 Durante: agua ≈' + nutR_(s.intraMl / 1000, 0.1) + ' L (' + String(NUTRI_INTRA_LH_[t]).replace('.', ',') + ' L/h, 150–250 ml cada 15–20′).';
    if (s.min > 75 && (t === 'z68' || t === 'competi' || t === 'metcon' || t === 'calidad')) intra += ' Pasa de 75′: 30–60 g/h de hidratos + 300–600 mg/h de sodio.';
    if (s.electrolitos) intra += ' Sesión muy dura: con electrolitos.';
    if (t === 'z68' || t === 'competi') post = 'Batido en ≤1 h + 1–1,2 g/kg de hidratos (' + nutR_(kg) + '–' + nutR_(1.2 * kg) + ' g).';
    else if (t === 'metcon') post = 'Batido + 0,8–1 g/kg de hidratos en la comida siguiente (' + nutR_(0.8 * kg) + '–' + nutR_(kg) + ' g).';
    else if (t === 'calidad') post = '1 g/kg de hidratos + proteína.';
    else if ((t === 'z2run' || t === 'z2erg') && s.turno === 'AM') post = 'Desayuno completo.';
    else post = '0,4 g/kg de proteína (≈' + nutR_(0.4 * kg) + ' g) + 0,6–0,8 g/kg de hidratos.';
    post += ' 💧 Rehidrata ≈' + nutR_(s.postMl / 1000, 0.1) + ' L en las 2–4 h siguientes (1,25–1,5 L por kg perdido), con sodio en la comida o la bebida. Si puedes, pésate antes y después: cada kg perdido = 1,5 L.';
    return [{ clave: 'pre_' + s.turno, tipo: 'pre', hora: nutHora_(s.ini - 60), min: s.ini - 60, nombre: 'Pre ' + s.turno, texto: pre },
      { clave: 'ses_' + s.turno, tipo: 'sesion', hora: nutHora_(s.ini), min: s.ini, nombre: 'Sesión ' + s.turno + ' · ' + s.nombreTipo + ' · ' + s.min + '′', texto: intra, electrolitos: s.electrolitos },
      { clave: 'post_' + s.turno, tipo: 'post', hora: nutHora_(s.fin + 5), min: s.fin + 5, nombre: 'Post ' + s.turno, texto: post }];
  };
  c.ses.forEach(function (s) { items = items.concat(sesItems(s)); });
  if (am && pm && pm.ini - am.fin < 8 * 60) items.push({ clave: 'entre', tipo: 'pre', hora: nutHora_(am.fin + 45), min: am.fin + 45, nombre: 'Entre sesiones', texto: 'Menos de 8 h entre sesiones: 1–1,2 g/kg/h de hidratos las 3–4 primeras horas (' + nutR_(kg) + '–' + nutR_(1.2 * kg) + ' g por hora, en tomas pequeñas) + ≈' + nutR_(0.3 * kg) + ' g de proteína.' });
  if (c.batido) {
    var tras = pm || am, hb = tras ? tras.fin + 10 : horas.merienda + 5;
    items.push({ clave: 'batido', tipo: 'post', hora: nutHora_(hb), min: hb, nombre: tras ? 'Batido · post-entreno ' + tras.turno : 'Batido (una de las tomas)', obj: { P: c.batido.P, H: c.batido.H, G: c.batido.G, kcal: c.batido.kcal }, texto: c.batido.texto + ', con agua o bebida vegetal. Cuenta en la proteína del día.' });
  }
  items.sort(function (x, y) { return x.min - y.min || (x.tipo === 'comida' ? -1 : 1); });
  // v0.56.0 · fruta y verdura del día (de los ingredientes de cada receta × la ración)
  var veg = 0; items.forEach(function (it) { if (it.plato && it.plato.vegG) veg += it.plato.vegG; });
  var verdura = { g: nutR_(veg, 10), objetivo: 600, minimo: 400, texto: veg >= 600 ? 'Bien cubierta.' : veg >= 400 ? 'Llegas al mínimo (400 g): suma una pieza de fruta o un plato de ensalada.' : 'Te falta: añade 1–2 piezas de fruta y verdura en la comida y la cena (ensalada o verdura al vapor en la MC).' };
  return { patron: patron, items: items, verdura: verdura };
}
/** Plato para una comida: le gusta (👍/👎 de APP · NUTRI FEEDBACK), encaja en su reparto de macros, rota cada día y no repite. */
function nutriElegirPlato_(c, slot, comida, obj, usados) {
  var ex = (c.cfg.excluidos + ',' + c.cfg.alergias).split(/\s*[,;]\s*/).map(norm).filter(function (x) { return x && !/^NINGUN/.test(x); });
  var cand = c.platos.filter(function (p) {
    if (!p.activo || !(p.P + p.H > 0)) return false;
    if (p.comidas.indexOf(slot) < 0 && !(slot === 'pre' && p.comidas.indexOf('merienda') >= 0)) return false;
    if (p.cuando === 'Solo finde' && !c.finde) return false; if (p.cuando === 'Entre semana' && c.finde) return false;
    var txt = norm(p.nombre + ' ' + p.racion + ' ' + p.etiquetas); return !ex.some(function (e) { return txt.indexOf(e) >= 0; });
  });
  var ratio = Math.log((obj.H + 1) / (obj.P + 1)), puntos = function (p) {
    var fb = c.fb[p.id] || 0, fit = -Math.min(2, Math.abs(Math.log((p.H + 1) / (p.P + 1)) - ratio));
    // v0.52.3 · Pablo 29/12: que la receta encaje en las kcal del día → penaliza la que trae mucha más grasa que el reparto de esa comida
    if (p.kcal > 0 && obj.kcal > 0) fit -= Math.min(2, Math.max(0, (p.G * 9 / p.kcal) - (obj.G * 9 / obj.kcal) - 0.05) * 6);
    if (p.dulce && !nutPeriSlot_(c, slot)) fit -= 3;   // v0.55.0 · azúcar solo antes o después de entrenar
    var rot = (parseInt(nutHash_(c.iso + '|' + comida + '|' + p.id), 36) % 1000) / 1000 * 1.5;
    return fb * 0.6 + fit + rot + (slot === 'pre' && p.pre ? 0.8 : 0) + (p.cuando === 'Solo finde' ? 1 : 0) + (usados[p.id] ? -5 : 0) + (fb <= -6 ? -4 : 0);
  };
  cand.sort(function (a, b) { return puntos(b) - puntos(a); });
  // v0.53.0 · Pablo 29/12: el menú semanal manda (sin repetir en la semana, cocinar para 2 días, congelador)
  var asig = c.plan && c.plan[comida], asP = asig ? c.platos.filter(function (p) { return p.id === asig.id && p.activo; })[0] : null;
  var cambio = (c.cambios || []).filter(function (x) { return x.comida === comida && x.tipo === 'cambio'; }).pop(), cmP = cambio ? c.platos.filter(function (p) { return p.id === cambio.id; })[0] : null;
  if (cmP) { asP = cmP; asig = { id: cmP.id, lote: 'cambio' }; }
  if (asP) cand = [asP].concat(cand.filter(function (p) { return p.id !== asP.id && !(c.planIds && c.planIds[p.id]); }));
  var el = cand[0] || null, out = { plato: null, alternativa: null, receta: null };
  var escala = function (p) {
    // v0.55.0 · la ración se ajusta a las kcal de esa comida (el cuarto de ración más cercano), sin pasarse de hidratos (+30 %) ni de grasa (×2)
    var f = p.kcal > 0 && obj.kcal > 0 ? obj.kcal / p.kcal : (p.H > 8 ? obj.H / p.H : obj.P / Math.max(1, p.P));
    f = Math.max(0.5, Math.min(3, Math.round(f * 4) / 4));
    while (f > 0.5 && ((p.H > 8 && p.H * f > obj.H * 1.3 + 10) || (p.G * f > Math.max(obj.G * 2, obj.G + 8)))) f -= 0.25;
    var r = { id: p.id, nombre: p.nombre, racion: p.racion, factor: f, P: nutR_(p.P * f), H: nutR_(p.H * f), G: nutR_(p.G * f), kcal: nutR_(p.kcal * f, 5), prep: p.prep, fuente: p.fuente, mc: p.mc || null, ajuste: p.ajuste || '', azucar: nutR_((p.azucar || 0) * f, 0.5), dulce: !!p.dulce, vegG: nutR_((p.vegG || 0) * f, 5), recetaInfo: !!(p.pasos) };
    var falta = obj.P - r.P; if (falta >= 10) r.completa = '+' + nutR_(falta) + ' g de proteína (claras, pavo, yogur proteico o queso batido)';
    return r;
  };
  if (el) { usados[el.id] = 1; out.plato = escala(el); if (asP) out.plato.lote = nutLoteTexto_(asig, asP, out.plato.factor, c); if (cmP) out.plato.cambiado = true; }
  out.opciones = cand.filter(function (p) { return !el || p.id !== el.id; }).slice(0, 6).map(function (p) { var e = escala(p); return { id: e.id, nombre: e.nombre, factor: e.factor, kcal: e.kcal, P: e.P, H: e.H, G: e.G, dulce: e.dulce }; });
  if (cand[1]) out.alternativa = { id: cand[1].id, nombre: cand[1].nombre, mc: cand[1].mc || null };
  var rec = (c.recetas || []).filter(function (r) { return r.comidas.indexOf(slot) >= 0 || (slot === 'pre' && r.comidas.indexOf('merienda') >= 0); });
  if (rec.length && !asP) { var rr = rec[parseInt(nutHash_(c.iso + comida), 36) % rec.length]; out.receta = { id: rr.id, nombre: rr.nombre, fuente: rr.fuente, mc: rr.mc || null }; }
  return out;
}

// ---------- 3b · menú semanal: sin repetir, cocinar para 2 días y congelador (v0.53.0 · Pablo 29/12) ----------
var NUTRI_LOTE_INICIO_ = '2026-12-29', NUTRI_PLAN_MEMO_ = {};
/** v0.55.0 · ¿Esta comida cae antes o después de entrenar? (desayuno tras la AM, merienda antes de la PM, media entre dos sesiones) */
var NUTRI_PERI_MEMO_ = {};
function nutPeriDia_(iso, cfg) {
  if (NUTRI_PERI_MEMO_[iso]) return NUTRI_PERI_MEMO_[iso];
  var r = { desayuno: false, media: false, merienda: false, comida: false, cena: false };
  try { var ses = nutriEjercicio_(filasActivasDia_(iso), {}, 90, cfg || nutriCfg_()).sesiones, am = ses.some(function (s) { return s.turno === 'AM'; }), pm = ses.some(function (s) { return s.turno === 'PM'; });
    r = { desayuno: am, media: am && pm, merienda: pm, comida: false, cena: pm }; } catch (e) {}
  NUTRI_PERI_MEMO_[iso] = r; return r;
}
function nutPeriSlot_(c, slot) {
  var am = c.ses.some(function (s) { return s.turno === 'AM'; }), pm = c.ses.some(function (s) { return s.turno === 'PM'; });
  return slot === 'pre' || slot === 'post' || (slot === 'desayuno' && am) || (slot === 'media' && am && pm) || (slot === 'merienda' && pm);
}
function nutRecetaBase_(p) { var m = String(p.racion || '').match(/receta de (\d+)/i); return m ? +m[1] : 4; }
function nutPorRacion_(p) { var m = String(p.racion || '').match(/^(\d+)\s/); return m ? +m[1] : 1; }   // «2 porciones (receta de 4)» → 2
function nutFechaCorta_(iso) { return diaDe_(iso).toLowerCase() + ' ' + iso.slice(8, 10) + '/' + iso.slice(5, 7); }
/** Orden de la semana: rota con la fecha, premia lo que le gusta y castiga la grasa alta (los hidratos mandan). */
function nutOrdenPlan_(pool, sem, clave, fb) {
  var pt = function (p) { var g = p.kcal > 0 ? p.G * 9 / p.kcal : 0; return (parseInt(nutHash_(sem + '|' + clave + '|' + p.id), 36) % 1000) / 1000 + (fb[p.id] || 0) * 0.15 - Math.max(0, g - 0.38) * 6; };
  return pool.slice().sort(function (a, b) { return pt(b) - pt(a); });
}
/** Plan de la semana (lunes): comida/cena sin repetir, cenas del congelador (FIFO, lo cocinado la semana anterior) y desayuno/media/merienda en tandas de 2 días. */
function nutriPlanSemana_(lunes, platos, fb, cfg) {
  var ini = celdaIso_(cfg && cfg.loteInicio) || NUTRI_LOTE_INICIO_; fb = fb || {};
  if (!lunes || sumarDias(lunes, 6) < ini) return null;
  var no = nutLotesNo_(), key = lunes + '|' + ini + '|' + nutHash_(platos.map(function (p) { return p.id + ':' + p.comidas.join(',') + ':' + p.activo; }).join('|') + JSON.stringify(fb) + Object.keys(no).join(','));
  if (NUTRI_PLAN_MEMO_[key]) return NUTRI_PLAN_MEMO_[key];
  var prev = lunes > lunesDe_(ini) ? nutriPlanSemana_(sumarDias(lunes, -7), platos, fb, cfg) : null;
  var act = platos.filter(function (p) { return p.activo && p.P + p.H > 0 && (fb[p.id] || 0) > -6; }), byId = {};
  act.forEach(function (p) { byId[p.id] = p; });
  var dias = []; for (var k = 0; k < 7; k++) { var d = sumarDias(lunes, k); if (d >= ini) dias.push(d); }
  var slots = {}, usados = {}; dias.forEach(function (d) { slots[d] = {}; });
  // 1 · cenas del congelador (lo más antiguo primero; caduca a las 4 semanas)
  var stock = (prev ? prev.stockFin : []).filter(function (s) { return byId[s.id] && sumarDias(s.cocinado, 28) >= dias[0]; });
  dias.forEach(function (d) { var i = 0; while (i < stock.length && usados[stock[i].id]) i++; if (i < stock.length) { var s = stock.splice(i, 1)[0]; slots[d].cena = { id: s.id, lote: 'congelador', cocinado: s.cocinado }; usados[s.id] = 1; } });
  // 2 · platos frescos (nunca lo que ya está en el congelador ni lo cocinado la semana pasada); cada uno se cocina para 2 comidas → 1 tupper al congelador
  var excl = {}; stock.forEach(function (s) { excl[s.id] = 1; }); (prev ? prev.frescos : []).forEach(function (id) { excl[id] = 1; });
  var main = nutOrdenPlan_(act.filter(function (p) { return p.comidas.indexOf('comida') >= 0 || p.comidas.indexOf('cena') >= 0; }), lunes, 'main', fb);
  var cand = main.filter(function (p) { return !excl[p.id] && !usados[p.id]; }), resto = main.filter(function (p) { return excl[p.id] && !usados[p.id]; });
  var frescos = [], nuevos = [];
  dias.forEach(function (d) { ['comida', 'cena'].forEach(function (cm) {
    if (slots[d][cm]) return; var p = cand.shift() || resto.shift(); if (!p) return;
    usados[p.id] = 1; frescos.push(p.id); slots[d][cm] = { id: p.id, lote: 'cocinar' }; if (!no[d + '|' + p.id]) nuevos.push({ id: p.id, cocinado: d });   // v0.56.0 · si no lo cocinó, no hay tupper
  }); });
  // 3 · desayuno, media y merienda: una tanda sirve para 2 días seguidos (nevera)
  var tandas = []; for (var t = 0; t < dias.length; t += 2) tandas.push(dias.slice(t, t + 2));
  var pools = { desayuno: ['desayuno'], media: ['media'], merienda: ['merienda', 'pre'] }, ya = {};   // ya: no repetir dulce entre desayuno, media y merienda en la semana
  Object.keys(pools).forEach(function (cm) {
    var pool = nutOrdenPlan_(act.filter(function (p) { return pools[cm].some(function (x) { return p.comidas.indexOf(x) >= 0; }); }), lunes, cm, fb);
    tandas.forEach(function (td, j) {
      var dulceOk = td.every(function (d) { return nutPeriDia_(d, cfg)[cm]; });   // v0.55.0 · dulce solo si todos los días de la tanda es pre/post-entreno
      var mismoDia = {}; td.forEach(function (d) { Object.keys(slots[d]).forEach(function (o) { mismoDia[slots[d][o].id] = 1; }); });
      var p = pool.filter(function (x) { return !ya[x.id] && !mismoDia[x.id] && (dulceOk || !x.dulce); })[0] || pool.filter(function (x) { return !mismoDia[x.id] && (dulceOk || !x.dulce); })[0] || pool.filter(function (x) { return !ya[x.id] && !mismoDia[x.id]; })[0] || pool[0];
      if (!p) return; ya[p.id] = 1;
      td.forEach(function (d, n) { slots[d][cm] = { id: p.id, lote: td.length < 2 ? 'sola' : n === 0 ? 'nevera1' : 'nevera2', con: td[1 - n] || null }; });
    });
  });
  var out = { lunes: lunes, dias: dias, slots: slots, frescos: frescos, stockFin: stock.concat(nuevos) };
  NUTRI_PLAN_MEMO_[key] = out; return out;
}
/** Texto de cocina para el plato: cuánto cocinar, qué congelar y para cuándo. */
function nutLoteTexto_(a, p, f, c) {
  var base = nutRecetaBase_(p), por = nutPorRacion_(p), rac = function (x) { return String(nutR_(x * por, 0.25)).replace('.', ','); };
  var kDe = function (x) { return Math.max(0.5, Math.ceil(x * por / base * 4) / 4); }, mult = function (x) { var k = kDe(x); return k === 1 ? 'la receta entera' : 'la receta ×' + String(k).replace('.', ','); };
  if (a.lote === 'cambio') return { tipo: 'nevera', k: kDe(2 * f), texto: 'Cambiado por ti. Haz ' + mult(2 * f) + ' y guarda la otra mitad en la nevera (2 días) o congélala.' };
  if (a.lote === 'cocinar') {
    var para = null; try { [7, 14, 21].forEach(function (n) { if (para) return; var sig = nutriPlanSemana_(sumarDias(lunesDe_(c.iso), n), c.platos, c.fb, c.cfg); if (sig) sig.dias.forEach(function (d) { var s = sig.slots[d].cena; if (s && s.lote === 'congelador' && s.id === p.id && s.cocinado === c.iso) para = d; }); }); } catch (e) {}
    return { tipo: 'cocinar', k: kDe(2 * f), texto: 'Cocina para 2 días: ' + mult(2 * f) + ' (' + rac(2 * f) + ' raciones). Hoy comes ×' + String(f).replace('.', ',') + ' y congelas 1 tupper igual → ' + (para ? 'cena del ' + nutFechaCorta_(para) : 'una cena de las próximas semanas') + '. Etiqueta el tupper con nombre y fecha.' };
  }
  if (a.lote === 'congelador') return { tipo: 'congelador', texto: 'Del congelador: tupper cocinado el ' + nutFechaCorta_(a.cocinado) + '. Pásalo a la nevera la noche antes y caliéntalo bien. Hoy te toca ×' + String(f).replace('.', ',') + ': si el tupper trae menos, completa con pan, arroz o fruta; si trae más, deja el resto.' };
  if (a.lote === 'nevera1') return { tipo: 'nevera', k: kDe(2 * f), texto: 'Prepara para 2 días: ' + mult(2 * f) + '. Lo de mañana (' + nutFechaCorta_(a.con) + '), a la nevera.' };
  if (a.lote === 'nevera2') return { tipo: 'nevera', texto: 'Ya hecho ayer (' + nutFechaCorta_(a.con) + '): sácalo de la nevera.' };
  return { tipo: 'nevera', k: kDe(2 * f), texto: 'Prepara ' + mult(2 * f) + ': lo que sobre, congélalo para la semana que viene.' };
}

// ---------- 3c · lista de la compra de la semana (v0.54.0 · Pablo 29/12) ----------
var NUTRI_DESPENSA_ = /^(SAL|PIMIENTA|ACEITE|VINAGRE|AZUCAR|CANELA|COMINO|PIMENTON|OREGANO|TOMILLO|MEJORANA|CURRY|GARAM|RAS EL|NUEZ MOSCADA|VAINILLA|LEVADURA|CREMOR|HIERBAS ITALIANAS|ESPECIAS|TABASCO|SALSA WORCESTER|AGUA|CALDO|CONCENTRADO DE TOMATE|MAICENA|LAUREL|JENGIBRE EN POLVO|AJO GRANULADO|SALSA DE SOJA|PAN RALLADO|MIEL|SIROPE|ESENCIA)/;
/** «450|g|pimiento rojo; 1|manojo|perejil; |-|sal» → [{q, u, n}] */
function nutIng_(t) {
  return String(t || '').split(/\s*;\s*/).map(function (x) { var p = x.split('|'); return p.length < 3 ? null : { q: nutNum_(p[0], 0), u: String(p[1] || '').trim(), n: String(p[2] || '').trim() }; }).filter(function (o) { return o && o.n; });
}
/** Compra de la semana (lunes): suma los ingredientes de lo que hay que cocinar (receta ×k), sin lo que sale del congelador ni de la nevera. */
function nutriCompra_(lunes) {
  var pl = nutriPlatos_(), byId = {}; pl.platos.forEach(function (p) { byId[p.id] = p; });
  var tot = {}, desp = {}, recetas = [], sinIng = {};
  for (var k = 0; k < 7; k++) {
    var iso = sumarDias(lunes, k), d = null; try { d = nutriDia_(iso, { guardar: false }); } catch (e) { d = null; }
    if (!d || !d.comidas) continue;
    d.comidas.forEach(function (c) {
      var pt = c.plato; if (!pt || !pt.lote || !(pt.lote.k > 0)) return;
      var p = byId[pt.id]; if (!p) return;
      recetas.push({ iso: iso, dia: diaDe_(iso), comida: c.nombre, nombre: p.nombre, k: pt.lote.k, mc: p.mc || null });
      var ing = nutIng_(p.ing); if (!ing.length) { sinIng[p.nombre] = 1; return; }
      ing.forEach(function (i) {
        var key = norm(i.n);
        if (NUTRI_DESPENSA_.test(key) || !(i.q > 0)) { desp[i.n.charAt(0).toUpperCase() + i.n.slice(1)] = 1; return; }
        var id = key + '|' + i.u; if (!tot[id]) tot[id] = { n: i.n, u: i.u, q: 0, recetas: {} };
        tot[id].q += i.q * pt.lote.k; tot[id].recetas[p.nombre] = 1;
      });
    });
  }
  var redondea = function (q, u) { if (u === 'g' || u === 'ml') return q >= 1000 ? { q: nutR_(q / 1000, 0.1), u: u === 'g' ? 'kg' : 'L' } : { q: Math.ceil(q / 10) * 10, u: u }; return { q: u === 'ud' || u === 'diente' || u === 'manojo' || u === 'ramita' || u === 'bola' || u === 'lata' ? Math.ceil(q) : nutR_(q, 0.25), u: u }; };
  var orden = NUTRI_SECCIONES_.map(function (x) { return x[0]; });
  var items = Object.keys(tot).map(function (id) { var t = tot[id], r = redondea(t.q, t.u); return { nombre: t.n, cantidad: r.q, unidad: r.u, recetas: Object.keys(t.recetas), seccion: nutSeccion_(t.n) }; })
    .sort(function (a, b) { return orden.indexOf(a.seccion) - orden.indexOf(b.seccion) || a.nombre.localeCompare(b.nombre, 'es'); });
  return { lunes: lunes, domingo: sumarDias(lunes, 6), items: items, despensa: Object.keys(desp).sort(function (a, b) { return a.localeCompare(b, 'es'); }), recetas: recetas, sinIngredientes: Object.keys(sinIng) };
}
function nutriCompraMd_(c) {
  var f = function (x) { return String(x).replace('.', ','); }, L = ['# Lista de la compra · semana ' + isoAFecha(c.lunes) + ' – ' + isoAFecha(c.domingo), '', '> Road To Elite: suma de lo que toca cocinar esta semana (cada receta × lo que indica la app). Lo que sale del congelador o de la nevera no se compra.', '', '## Comprar', ''];
  var sec = ''; c.items.forEach(function (i) { if (i.seccion !== sec) { sec = i.seccion; L.push('', '### ' + sec, ''); } L.push('- [ ] **' + i.nombre + '** — ' + f(i.cantidad) + ' ' + i.unidad + '  _(' + i.recetas.join(', ') + ')_'); });
  L.push('', '## Despensa (revisa que tienes)', ''); c.despensa.forEach(function (x) { L.push('- [ ] ' + x); });
  L.push('', '## Qué se cocina', ''); c.recetas.forEach(function (r) { L.push('- ' + r.dia + ' ' + isoAFecha(r.iso).slice(0, 5) + ' · ' + r.comida + ': ' + r.nombre + ' (receta ×' + f(r.k) + ')' + (r.mc && r.mc.url ? ' · ' + r.mc.url : '')); });
  if (c.sinIngredientes.length) L.push('', '> Sin ingredientes cargados (no suman): ' + c.sinIngredientes.join(', '));
  return L.join('\n');
}
/** Guarda la lista en Drive › APP/Nutrición/Libro de cocina/Semanas/<lunes> Compra.md */
function nutriCompraGuardar_(c) {
  var car = nutriCarpeta_(); if (!car) return 'sin carpeta APP/Nutrición';
  var sem = nutriSub_(nutriSub_(car, 'Libro de cocina', true), 'Semanas', true), nom = c.lunes + ' Compra.md';
  nutriArchivo_(sem, nom, nutriCompraMd_(c)); return 'Libro de cocina/Semanas/' + nom;
}

// ---------- 3d · v0.56.0 · cambios de Pablo, receta en la app, semana, congelador y secciones del súper ----------
var NUTRI_SECCIONES_ = [
  ['Fruta y verdura', /^(MANZANA|PLATANO|PERA|NARANJA|POMELO|LIMA|LIMON|MELON|MELOCOTON|FRAMBUESA|FRUTOS ROJOS|BAYAS|FRESA|UVA|KIWI|CALABAZA|CALABACIN|BERENJENA|PIMIENTO|CEBOLL|CHALOT|AJO\b|DIENTE|ZANAHORIA|PUERRO|APIO|TOMATE(S)?( CHERRY)?$|TOMATES CHERRY|TOMATES$|BROCOLI|COLIFLOR|COLINABO|ESPINACA|LECHUGA|PEPINO|CHAMPI|ESPARRAGO|JUDIAS|BONIATO|PATATA|REMOLACHA|PEREJIL|ALBAHACA|CILANTRO|MENTA|ENELDO|CEBOLLINO|HIERBAS|JENGIBRE$|GUISANTES$)/],
  ['Carne y pescado', /(POLLO|PAVO|TERNERA|CARNE|MERLUZA|SALMON|ATUN|ANCHOA|JAMON|CHORIZO|TAQUITOS|FILETES)/],
  ['Lácteos y huevos', /(LECHE(?! DE COCO)|YOGUR|QUESO|QUARK|MOZZARELLA|PARMESANO|GOUDA|FETA|NATA|MANTEQUILLA|SUERO|HUEVO|SKYR)/],
  ['Cereales, pasta y legumbres', /(ARROZ|PASTA|ESPAGUETI|MACARRON|PENNE|FIDEO|CUSCUS|QUINOA|AVENA|HARINA|LENTEJA|GARBANZO|ALUBIA|SOJA TEXT|AMARANTO|PAN\b|LINAZA)/],
  ['Conservas y salsas', /(TOMATE TROCEADO|TOMATE TRITURADO|LATA|MAIZ|AJVAR|LECHE DE COCO|ALCAPARRA|MOSTAZA|METAXA|LECHE EVAPORADA)/],
  ['Congelados', /(CONGELAD)/],
  ['Frutos secos y otros', /.*/]
];
function nutSeccion_(n) { var k = norm(n); if (/CONGELAD/.test(k)) return 'Congelados'; for (var i = 0; i < NUTRI_SECCIONES_.length; i++) if (NUTRI_SECCIONES_[i][1].test(k)) return NUTRI_SECCIONES_[i][0]; return 'Frutos secos y otros'; }
var NUTRI_UD_G_ = { TOMATES: 120, TOMATE: 120, CEBOLLA: 120, 'PIMIENTO ROJO': 180, 'PIMIENTO VERDE': 150, CALABACIN: 250, BERENJENA: 300, BROCOLI: 400, ZANAHORIAS: 80, ZANAHORIA: 80, BONIATO: 300, LIMON: 100, LIMA: 70, ESPARRAGOS: 20, 'JUDIAS PLANAS': 15 };
function nutGramos_(i) { if (i.u === 'g' || i.u === 'ml') return i.q; if (i.u === 'ud') { var k = norm(i.n); for (var x in NUTRI_UD_G_) if (k.indexOf(x) === 0) return i.q * NUTRI_UD_G_[x]; } return 0; }
var NUTRI_FUERA_ = { ligera: { kcal: 700, P: 40, H: 70, G: 28 }, normal: { kcal: 1000, P: 45, H: 100, G: 45 }, copiosa: { kcal: 1400, P: 55, H: 130, G: 70 } };
function nutFueraPlato_(x) { var n = /COPIOS/.test(norm(x.nota)) ? 'copiosa' : /LIGER/.test(norm(x.nota)) ? 'ligera' : 'normal', e = NUTRI_FUERA_[n];
  return { id: 'fuera', nombre: 'Comida fuera (' + n + ')', racion: 'estimación ≈' + (x.kcal || e.kcal) + ' kcal', factor: 1, kcal: x.kcal || e.kcal, P: e.P, H: e.H, G: e.G, mc: null, ajuste: '', vegG: 150 }; }
function nutriCambios_() {
  try { if (!nutHojaOk_(HOJAS.NUTRI_CAMBIOS)) return []; } catch (e) { return []; }
  return listar_(HOJAS.NUTRI_CAMBIOS).map(function (r) { return { iso: celdaIso_(r.FECHA), comida: String(r.COMIDA || ''), tipo: String(r.TIPO || ''), id: String(r.PLATO_ID || ''), plato: String(r.PLATO || ''), kcal: nutNum_(r.KCAL, 0), nota: String(r.NOTA || '') }; })
    .filter(function (x) { return x.iso && x.tipo; });
}
/** «iso|id» de los lotes que NO se cocinaron (la última marca manda). */
function nutLotesNo_() { var o = {}; nutriCambios_().forEach(function (x) { var k = x.iso + '|' + x.id; if (x.tipo === 'no_cocinado') o[k] = 1; else if (x.tipo === 'cocinado') delete o[k]; }); return o; }
function nutriGuardarCambio_(iso, b) {
  var tipo = String(b.tipo || ''); if (['cambio', 'fuera', 'picoteo', 'cocinado', 'no_cocinado', 'deshacer'].indexOf(tipo) < 0) throw new Error('tipo_no_valido');
  var com = String(b.comida || '').slice(0, 20);
  if (tipo === 'deshacer') { var sh = hojaMia_(HOJAS.NUTRI_CAMBIOS); listar_(HOJAS.NUTRI_CAMBIOS).filter(function (r) { return celdaIso_(r.FECHA) === iso && String(r.COMIDA) === com && /^(cambio|fuera|picoteo)$/.test(r.TIPO); }).map(function (r) { return r._fila; }).sort(function (a, b2) { return b2 - a; }).forEach(function (f) { sh.deleteRow(f); }); MEMO = null; return; }
  var kcal = tipo === 'fuera' ? (NUTRI_FUERA_[b.nivel] || NUTRI_FUERA_.normal).kcal : tipo === 'picoteo' ? (b.nivel === 'grande' ? 500 : 250) : '';
  anadirFila_(HOJAS.NUTRI_CAMBIOS, { FECHA: isoAFecha(iso), COMIDA: com, TIPO: tipo, PLATO_ID: String(b.plato_id || '').slice(0, 40), PLATO: String(b.plato || '').slice(0, 160), KCAL: kcal, NOTA: String(b.nivel || b.nota || '').slice(0, 200), REGISTRADO: ahora_() });
  MEMO = null;
}
/** Receta completa para la app: ingredientes (receta entera y la ración de hoy), pasos, utensilios y conservación. */
function nutriReceta_(id, factor, k) {
  var p = nutriPlatos_().platos.filter(function (x) { return x.id === id; })[0]; if (!p) throw new Error('receta_no_encontrada');
  var bs = String(p.racion).match(/receta de (\d+)/i), ps = String(p.racion).match(/^(\d+)\s/), base = bs ? +bs[1] : 4, por = ps ? +ps[1] : 1;
  var hoy = (+factor || 1) * por / base, lote = +k || 0;
  return { id: p.id, nombre: p.nombre, racion: p.racion, kcal: p.kcal, P: p.P, H: p.H, G: p.G, mc: p.mc, ajuste: p.ajuste, base: base, factorHoy: +factor || 1, recetaHoy: nutR_(hoy, 0.05), recetaLote: lote,
    ingredientes: nutIng_(p.ing).map(function (i) { return { q: i.q, u: i.u, n: i.n, seccion: nutSeccion_(i.n) }; }), pasos: p.pasos.split(/\n+/).filter(Boolean), utensilios: p.utensilios.split(/\s*[;\n]\s*/).filter(Boolean), conserva: p.conserva, prep: p.prep };
}
/** Semana para la app: menú de los 7 días + qué cocinar + congelador. */
function nutriSemanaMenu_(iso) {
  var lun = lunesDe_(iso), dias = [];
  for (var k = 0; k < 7; k++) { var d = sumarDias(lun, k), r = null; try { r = nutriDia_(d, { guardar: false }); } catch (e) { r = null; }
    if (!r) { dias.push({ iso: d, dia: diaDe_(d) }); continue; }
    dias.push({ iso: d, dia: r.dia, chip: r.chip, tipo: r.tipo, kcal: r.kcal, verdura: r.verdura ? r.verdura.g : null, comidas: r.comidas.filter(function (c) { return c.tipo === 'comida' && c.plato; }).map(function (c) {
      var p = c.plato; return { clave: c.clave, nombre: c.nombre, hora: c.hora, plato: p.nombre, id: p.id, factor: p.factor, kcal: p.kcal, lote: p.lote ? { tipo: p.lote.tipo, k: p.lote.k || 0, texto: p.lote.texto } : null, fuera: !!c.fuera, cambiado: !!p.cambiado, mc: p.mc && p.mc.url ? p.mc.url : '' }; }) }); }
  var pl = nutriPlatos_().platos, byId = {}; pl.forEach(function (p) { byId[p.id] = p; });
  var cong = []; try { var ps = nutriPlanSemana_(lun, pl, nutriFeedback_(), nutriCfg_()), no = nutLotesNo_();
    if (ps) { ps.dias.forEach(function (d) { var s = ps.slots[d].cena; if (s && s.lote === 'congelador') cong.push({ sale: d, cocinado: s.cocinado, id: s.id, nombre: (byId[s.id] || {}).nombre || s.id, estado: 'sale esta semana' }); });
      ps.stockFin.forEach(function (s) { cong.push({ sale: '', cocinado: s.cocinado, id: s.id, nombre: (byId[s.id] || {}).nombre || s.id, estado: s.cocinado >= lun ? 'entra esta semana' : 'queda en el congelador' }); }); } } catch (e) {}
  return { lunes: lun, dias: dias, congelador: cong };
}
function nutriPesoHist_() {
  try { if (!nutHojaOk_(HOJAS.NUTRI_PESO)) return []; } catch (e) { return []; }
  return listar_(HOJAS.NUTRI_PESO).filter(function (r) { return r.TIPO === 'Ayunas' && nutNum_(r['PESO (kg)'], 0) > 30; }).map(function (r) { return { iso: celdaIso_(r.FECHA), kg: nutNum_(r['PESO (kg)'], 0) }; })
    .filter(function (x) { return x.iso; }).sort(function (a, b) { return a.iso < b.iso ? -1 : 1; }).slice(-40);
}

// ---------- 4 · datos del Sheet ----------
/** v0.52.2 · Pablo 28/12: receta oficial de Monsieur Cuisine asociada al plato. Celda «Nombre exacto | https://…» (el enlace es opcional). */
function nutMc_(v) {
  var t = String(v || '').trim(); if (!t) return null;
  var m = t.match(/https?:\/\/\S+/), url = m ? m[0] : '', nom = t.replace(url, '').replace(/[|·\s]+$/, '').replace(/^[|·\s]+/, '').trim();
  return { nombre: nom || 'Receta Monsieur Cuisine', url: /^https:\/\/(www\.|app\.)?(monsieur-cuisine\.com|recetas\.lidl\.es)\//.test(url) ? url : '' };
}
function nutriPlatos_() {
  var filas = []; try { filas = nutHojaOk_(HOJAS.PLATOS) ? listar_(HOJAS.PLATOS) : []; } catch (e) { filas = []; }
  if (!filas.length) filas = NUTRI_PLATOS_BASE_.map(function (f) { var o = {}; NUTRI_ESQ_[HOJAS.PLATOS].cab.forEach(function (h, i) { if (f[i] !== undefined) o[h] = f[i]; }); o.ACTIVO = 'Sí'; o.FUENTE = 'Base RTE'; return o; });
  var platos = [], recetas = [];
  filas.forEach(function (r) {
    if (!r.ID || !r.NOMBRE || /^NO$/i.test(String(r.ACTIVO || ''))) return;
    var p = { id: String(r.ID), nombre: String(r.NOMBRE), comidas: String(r.COMIDAS || '').toLowerCase().split(/\s*[,;]\s*/).map(function (x) { return x.replace('media mañana', 'media').replace('post-entreno', 'post').replace('pre-entreno', 'pre').trim(); }),
      racion: String(r['RACIÓN'] || ''), P: nutNum_(r['P (g)'], 0), H: nutNum_(r['H (g)'], 0), G: nutNum_(r['G (g)'], 0), prep: nutNum_(r['PREP (min)'], 0), cuando: String(r['CUÁNDO'] || 'Siempre'),
      pre: /^S/i.test(String(r['PRE-ENTRENO'] || '')), etiquetas: String(r.ETIQUETAS || ''), fuente: String(r.FUENTE || ''), mc: nutMc_(r['MONSIEUR CUISINE']), ing: String(r.INGREDIENTES || ''), ajuste: String(r['AJUSTE RTE'] || ''), pasos: String(r.PASOS || ''), utensilios: String(r.UTENSILIOS || ''), conserva: String(r.CONSERVA || ''), activo: true };
    p.kcal = nutNum_(r.KCAL, 0) || (4 * p.P + 4 * p.H + 9 * p.G);
    // v0.55.0 · azúcar añadido por ración (azúcar, miel, sirope) → «dulce» = solo antes/después de entrenar
    var bs = String(p.racion).match(/receta de (\d+)/i), ps = String(p.racion).match(/^(\d+)\s/), az = 0;
    nutIng_(p.ing).forEach(function (i) { if (/^(AZUCAR|MIEL|SIROPE)/.test(norm(i.n)) && (i.u === 'g' || i.u === 'ml')) az += i.q; });
    p.azucar = nutR_(az * (ps ? +ps[1] : 1) / (bs ? +bs[1] : 4), 0.5);
    p.dulce = (p.kcal > 0 && p.azucar * 100 / p.kcal >= 1.5) || /BATIDO DE FRUTAS|ZUMO/.test(norm(p.nombre));
    var vg = 0; nutIng_(p.ing).forEach(function (i) { var g = nutGramos_(i); if (g && nutSeccion_(i.n) === 'Fruta y verdura' && !/^(PATATA|BONIATO|AJO|DIENTE|PEREJIL|ALBAHACA|CILANTRO|MENTA|ENELDO|CEBOLLINO|HIERBAS|JENGIBRE)/.test(norm(i.n))) vg += g; });   // la patata no cuenta como verdura (OMS)
    p.vegG = vg * (ps ? +ps[1] : 1) / (bs ? +bs[1] : 4);
    if (/DRIVE/.test(norm(p.fuente)) && !(p.P + p.H > 0)) recetas.push(p); else { platos.push(p); if (/DRIVE/.test(norm(p.fuente))) recetas.push(p); }
  });
  return { platos: platos, recetas: recetas };
}
function nutriFeedback_() {
  var out = {}; try { if (!nutHojaOk_(HOJAS.NUTRI_FB)) return out; listar_(HOJAS.NUTRI_FB).forEach(function (r) { var id = String(r.PLATO_ID || ''); if (!id) return; out[id] = (out[id] || 0) + (r.VOTO === '👍' ? 2 : r.VOTO === '👎' ? -3 : 0); }); } catch (e) {}
  return out;
}
/** Peso efectivo (media de las 3 últimas en ayunas de los últimos 21 días), ajuste acumulado y si toca pesarse. */
function nutriPesoEstado_(iso, cfg) {
  var filas = []; try { filas = nutHojaOk_(HOJAS.NUTRI_PESO) ? listar_(HOJAS.NUTRI_PESO) : []; } catch (e) {}
  var ay = filas.filter(function (r) { return r.TIPO === 'Ayunas' && nutNum_(r['PESO (kg)'], 0) > 30; }).map(function (r) { return { iso: celdaIso_(r.FECHA), kg: nutNum_(r['PESO (kg)'], 0) }; })
    .filter(function (x) { return x.iso; }).sort(function (a, b) { return a.iso < b.iso ? -1 : 1; });
  var ajustes = filas.filter(function (r) { return r.TIPO === 'Ajuste'; }), ajKcal = 0;
  ajustes.forEach(function (r) { var d = celdaIso_(r.DESDE); if (d && d <= iso) ajKcal += nutNum_(r['AJUSTE (kcal)'], 0); });
  ajKcal = Math.max(-500, Math.min(500, ajKcal));
  var previas = ay.filter(function (x) { return x.iso <= iso && x.iso >= sumarDias(iso, -21); }).slice(-3), kg = previas.length ? previas.reduce(function (a, x) { return a + x.kg; }, 0) / previas.length : cfg.pesoCfg;
  var hoy = hoyIso_(), ultima = ay.length ? ay[ay.length - 1] : null, letra = ['D', 'L', 'M', 'X', 'J', 'V', 'S'][nutDow_(hoy)];
  var yaHoy = ay.some(function (x) { return x.iso === hoy; }), sinPesar = !ultima || opDifN_(hoy, ultima.iso) >= 3;
  var ciclos = ajustes.length, enCiclo = Math.max(0, ay.length - 3 * ciclos);
  var sudor = filas.filter(function (r) { return r.TIPO === 'Test de sudor' && nutNum_(r['SUDOR (L/h)'], 0) > 0; }).slice(-1)[0];
  var ultAj = ajustes.slice(-1)[0];
  return { kg: nutR_(kg, 0.1), fuente: previas.length ? 'media de ' + previas.length + ' pesada' + (previas.length > 1 ? 's' : '') + ' en ayunas' : 'APP · CONFIG', ajusteKcal: ajKcal,
    pedir: !yaHoy && (cfg.pesoDias.split(/\s*,\s*/).indexOf(letra) >= 0 || sinPesar), ultima: ultima, enCiclo: enCiclo, faltan: enCiclo >= 3 ? 0 : 3 - enCiclo,
    ciclos: ciclos, ultimoAjuste: ultAj ? { ciclo: ultAj.CICLO, media: nutNum_(ultAj['MEDIA CICLO'], 0), kcal: nutNum_(ultAj['AJUSTE (kcal)'], 0), desde: celdaIso_(ultAj.DESDE), nota: ultAj.NOTAS } : null,
    sudorLh: sudor ? nutNum_(sudor['SUDOR (L/h)'], 0) : null, historial: ay.slice(-12) };
}
function opDifN_(a, b) { return Math.round((Date.parse(a + 'T12:00:00Z') - Date.parse(b + 'T12:00:00Z')) / 864e5); }
function nutriOp_(iso) {
  try {
    if (typeof opCfg_ !== 'function') return null;
    var c = opCfg_(); if (!c.existe || !c.activo || iso < c.inicio) return null;
    var d0 = c.d0 || c.prevista, f = opFaseDe_(iso, c);
    return { activo: true, dn: d0 ? opDifN_(iso, d0) : null, fase: f.clave, confirmada: c.confirmada, prevista: !c.d0 };
  } catch (e) { return null; }
}
function nutriRegistroDia_(iso) {
  var out = {}; try { listar_(HOJAS.REGISTRO).forEach(function (r) { if (r.ID_PLAN && celdaIso_(r.FECHA) === iso) out[r.ID_PLAN] = { RPE: r.RPE, MIN_REAL: r.MIN_REAL, HECHO: r.HECHO }; }); } catch (e) {}
  return out;
}
/** Todo lo que necesita el cálculo de un día, leído del Sheet (una lectura por pestaña gracias a MEMO). */
function nutriEntrada_(iso) {
  var cfg = nutriCfg_(), pe = nutriPesoEstado_(iso, cfg), pl = nutriPlatos_();
  var hz = horarioEntreno_(iso); if (hz) { cfg.am = nutMin_(hz.am, cfg.am); cfg.pm = nutMin_(hz.pm, cfg.pm); }   // v0.35.1 · horarios por temporada
  if (pe.sudorLh) cfg.sudorLh = pe.sudorLh;
  var filas = filasActivasDia_(iso);
  return { iso: iso, hoy: hoyIso_(), cfg: cfg, peso: pe.kg, pesoFuente: pe.fuente, pesoEstado: pe, ajustePeso: pe.ajusteKcal, filas: filas, registro: nutriRegistroDia_(iso),
    manana: cargaDia_(filasActivasDia_(sumarDias(iso, 1))), op: nutriOp_(iso), platos: pl.platos, recetas: pl.recetas, fb: nutriFeedback_(),
    cambios: nutriCambios_().filter(function (x) { return x.iso === iso && x.tipo !== 'cocinado' && x.tipo !== 'no_cocinado'; }), lotesNo: Object.keys(nutLotesNo_()).sort() };
}
function nutriHuella_(inp) {
  var f = inp.filas.map(function (r) { return [r.ID, r['TÍTULO'], r.BLOQUE, r['CÓDIGOS'], r.ORIGEN, r.MIN, r.TURNO, r.INTENSIDAD, r.ESTADO].join('~'); }).join('|');
  var c = JSON.stringify(inp.cfg), m = JSON.stringify([inp.manana.tipo, inp.manana.z68, inp.manana.calidad, inp.manana.test, inp.manana.larga]);
  return NUTRI_VER_ + nutHash_([f, JSON.stringify(inp.registro), c, inp.peso, inp.ajustePeso, JSON.stringify(inp.op), m, JSON.stringify(inp.platos), JSON.stringify(inp.fb), inp.recetas.length, inp.pesoEstado.pedir, JSON.stringify(inp.cambios || []), (inp.lotesNo || []).join(',')].join('#'));
}
function nutriFila_(iso) { try { return nutHojaOk_(HOJAS.NUTRI_DIA) ? listar_(HOJAS.NUTRI_DIA).filter(function (r) { return celdaIso_(r.FECHA) === iso; })[0] || null : null; } catch (e) { return null; } }

/** Cálculo de un día con caché en APP · NUTRI DÍA. o: { guardar, forzar } */
function nutriDia_(iso, o) {
  o = o || {}; iso = celdaIso_(iso) || hoyIso_();
  var inp = nutriEntrada_(iso), h = nutriHuella_(inp), fila = nutriFila_(iso), res = null;
  if (fila && !o.forzar && fila.HUELLA === h) { try { res = JSON.parse(fila['RESUMEN (JSON)']); } catch (e) { res = null; } }
  if (!res) {
    res = nutriCalcular_(inp); res.huella = h; res.calculado = ahora_();
    if (o.guardar) nutriGuardarFila_(iso, res, fila);
  }
  res.peso.estado = iso === hoyIso_() ? inp.pesoEstado : null;
  return nutriMarcas_(res, fila);
}
function nutriGuardarFila_(iso, res, fila) {
  if (!nutHojaOk_(HOJAS.NUTRI_DIA)) return;
  var o = { FECHA: isoAFecha(iso), TIPO: res.chip, KCAL: res.kcal, 'P (g)': res.P, 'H (g)': res.H, 'G (g)': res.G, AVISOS: res.avisos.map(function (a) { return a.t; }).join(' · ').slice(0, 2000),
    HUELLA: res.huella, 'RESUMEN (JSON)': JSON.stringify(res).slice(0, 49000), 'VERSIÓN': NUTRI_VER_, ACTUALIZADO: ahora_() };
  if (fila) { bloqueo_(function () { var sh = hojaMia_(HOJAS.NUTRI_DIA), cab = cabeceras_(sh), cur = sh.getRange(fila._fila, 1, 1, cab.length).getValues()[0];
    sh.getRange(fila._fila, 1, 1, cab.length).setValues([cab.map(function (k, j) { return o[k] != null ? celdaSegura_(o[k]) : cur[j]; })]); }); }
  else anadirFila_(HOJAS.NUTRI_DIA, o);
  MEMO = null;
}
/** Vasos de agua y cafés marcados (no cambian el cálculo, solo los avisos de cafeína). */
function nutriMarcas_(res, fila) {
  var agua = fila ? nutNum_(fila['AGUA (vasos)'], 0) : 0, cafes = fila ? nutNum_(fila['CAFÉS'], 0) : 0, ult = fila ? String(fila['CAFÉ ÚLTIMA'] || '') : '';
  res.marcas = { agua: agua, cafes: cafes, cafeUltima: ult, mg: cafes * res.cafeina.mgCafe };
  res.avisosCafe = [];
  if (res.marcas.mg > res.cafeina.max) res.avisosCafe.push('Llevas ≈' + res.marcas.mg + ' mg de cafeína: pasas de ≈' + res.cafeina.max + ' mg/día (EFSA).');
  if (ult && nutMin_(ult, 0) > nutMin_(res.cafeina.hasta, 24 * 60)) res.avisosCafe.push('Café a las ' + ult + ': a menos de 6 h de dormir. Puede empeorar el sueño (y la recuperación).');
  return res;
}
function nutriResumen_(d) { return { iso: d.iso, dia: d.dia, kcal: d.kcal, P: d.P, H: d.H, G: d.G, tipo: d.tipo, chip: d.chip }; }

/** CONTRATO INICIO/Aprobar día: recalcula y guarda NUTRI DÍA del día (y el .md si es hoy). */
function nutriRecalcDia_(iso) {
  iso = celdaIso_(iso) || hoyIso_(); MEMO = null;
  var d = conMemo_(function () { return nutriDia_(iso, { guardar: true, forzar: true }); });
  try { nutriEscribirMd_(d); } catch (e) { Logger.log('NUTRI md: ' + e); }
  return nutriResumen_(d);
}
/** CONTRATO INICIO: los 7 días de la semana (guarda en NUTRI DÍA solo los que cambiaron). */
function nutriSemana_(lunes, o) {
  lunes = lunesDe_(lunes || hoyIso_()); o = o || {};
  var guardar = o.guardar !== false;
  return conMemo_(function () { var out = []; for (var k = 0; k < 7; k++) { var d = nutriDia_(sumarDias(lunes, k), { guardar: guardar }); out.push(o.completo ? d : nutriResumen_(d)); if (guardar) MEMO = {}; } return out; });
}

// ---------- 5 · peso: ciclos de 3 mediciones (DN-29-21) ----------
function nutriGuardarPeso_(b) {
  var tipo = b.tipo === 'Test de sudor' ? 'Test de sudor' : 'Ayunas', iso = celdaIso_(b.fecha) || hoyIso_(), o = { FECHA: isoAFecha(iso), HORA: Utilities.formatDate(new Date(), CONFIG.ZONA, 'HH:mm'), TIPO: tipo, NOTAS: String(b.notas || '').slice(0, 300), REGISTRADO: ahora_() };
  if (tipo === 'Ayunas') { var kg = nutNum_(b.peso, 0); if (!(kg > 35 && kg < 250)) throw new Error('peso_no_valido'); o['PESO (kg)'] = nutR_(kg, 0.1); }
  else {
    var an = nutNum_(b.antes, 0), de = nutNum_(b.despues, 0), be = nutNum_(b.bebido, 0), mi = nutNum_(b.min, 0);
    if (!(an > 35 && de > 35 && mi >= 20)) throw new Error('test_sudor_incompleto');
    o['ANTES (kg)'] = an; o['DESPUÉS (kg)'] = de; o['BEBIDO (L)'] = be; o.MIN = mi; o['SUDOR (L/h)'] = nutR_((an - de + be) / (mi / 60), 0.01);
  }
  var filas = listar_(HOJAS.NUTRI_PESO), ya = tipo === 'Ayunas' ? filas.filter(function (r) { return r.TIPO === 'Ayunas' && celdaIso_(r.FECHA) === iso; })[0] : null;
  if (ya) actualizarFila_(HOJAS.NUTRI_PESO, ya._fila, o); else anadirFila_(HOJAS.NUTRI_PESO, o);
  MEMO = null;
  var ciclo = tipo === 'Ayunas' ? nutriCerrarCiclo_() : null;
  return { tipo: tipo, sudor: o['SUDOR (L/h)'] || null, ciclo: ciclo };
}
/** Si hay 3 mediciones nuevas desde el último ciclo: media vs la del ciclo anterior → ajuste de la base desde el lunes siguiente. */
function nutriCerrarCiclo_() {
  var cfg = nutriCfg_(), filas = listar_(HOJAS.NUTRI_PESO);
  var ay = filas.filter(function (r) { return r.TIPO === 'Ayunas' && nutNum_(r['PESO (kg)'], 0) > 30; }).map(function (r) { return { iso: celdaIso_(r.FECHA), kg: nutNum_(r['PESO (kg)'], 0) }; }).sort(function (a, b) { return a.iso < b.iso ? -1 : 1; });
  var aj = filas.filter(function (r) { return r.TIPO === 'Ajuste'; }), C = aj.length;
  if (ay.length < 3 * (C + 1)) return { cerrado: false, faltan: 3 * (C + 1) - ay.length };
  var tres = ay.slice(3 * C, 3 * C + 3), media = tres.reduce(function (a, x) { return a + x.kg; }, 0) / 3, mitad = tres[1].iso;
  var r = nutriAjusteCiclo_(media, mitad, C ? { media: nutNum_(aj[C - 1]['MEDIA CICLO'], 0), mitad: celdaIso_(String(aj[C - 1].NOTAS || '').replace(/.*mitad (\d{4}-\d{2}-\d{2}).*/, '$1')) || celdaIso_(aj[C - 1].FECHA) } : null, cfg.objetivo);
  var desde = sumarDias(lunesDe_(hoyIso_()), 7);
  anadirFila_(HOJAS.NUTRI_PESO, { FECHA: hoyTxt_(), HORA: Utilities.formatDate(new Date(), CONFIG.ZONA, 'HH:mm'), TIPO: 'Ajuste', CICLO: C + 1, 'MEDIA CICLO': nutR_(media, 0.01), 'AJUSTE (kcal)': r.kcal, DESDE: isoAFecha(desde),
    NOTAS: r.nota + ' · mitad ' + mitad, REGISTRADO: ahora_() });
  MEMO = null;
  return { cerrado: true, ciclo: C + 1, media: nutR_(media, 0.01), kcal: r.kcal, desde: desde, nota: r.nota };
}
/** Regla pura del ajuste (la prueban los tests): desvío del ritmo objetivo > 0,5 %/semana → ±100; > 1 % → ±150. */
function nutriAjusteCiclo_(media, mitad, prev, objetivo) {
  if (!prev || !(prev.media > 0)) return { kcal: 0, ritmo: null, nota: 'Ciclo base: media ' + nutR_(media, 0.01) + ' kg (el próximo se compara con este)' };
  var dias = Math.max(3, opDifN_(mitad, prev.mitad || mitad)), ritmo = (media - prev.media) / prev.media * 100 / (dias / 7);
  var obj = /bajar|definir/.test(objetivo) ? -0.5 : /subir|volumen/.test(objetivo) ? 0.25 : 0, desv = ritmo - obj, kcal = 0;
  if (desv > 0.5) kcal = desv > 1 ? -150 : -100; else if (desv < -0.5) kcal = desv < -1 ? 150 : 100;
  return { kcal: kcal, ritmo: nutR_(ritmo, 0.01), nota: 'Media ' + nutR_(media, 0.01) + ' kg frente a ' + nutR_(prev.media, 0.01) + ' kg (' + (ritmo >= 0 ? '+' : '') + nutR_(ritmo, 0.01) + ' %/semana; objetivo ' + objetivo + ' ' + obj + ' %) → ' + (kcal > 0 ? '+' : '') + kcal + ' kcal' };
}

// ---------- 6 · .md diario para otra IA (DN-29-27) ----------
function nutriMd_(d, cfgIn) {
  var cfg = cfgIn || nutriCfg_(), L = [], f = function (x) { return String(x).replace('.', ','); };
  L.push('# NUTRICIÓN · ' + d.dia + ' ' + isoAFecha(d.iso) + ' · ' + d.chip, '', '> Generado por Road To Elite (' + (d.calculado || ahora_()) + '). Números calculados sin IA.', '');
  L.push('## 1. Perfil', '- Peso: ' + f(d.peso.kg) + ' kg (' + d.peso.fuente + ')' + (cfg.altura ? ' · altura ' + cfg.altura + ' cm' : '') + (cfg.edad ? ' · ' + cfg.edad + ' años' : '') + (cfg.grasa ? ' · ' + cfg.grasa + ' % de grasa' : ''),
    '- Objetivo: ' + cfg.objetivo + (d.modos.recomp ? ' (recomposición activada)' : '') + ' · alergias: ' + (cfg.alergias || '—') + ' · excluidos: ' + (cfg.excluidos || '—') + ' · alcohol: ' + (cfg.alcohol || '—') + ' · dónde come: ' + (cfg.dondeCome || '—'),
    '- Cafeína habitual: ' + (cfg.cafeHabito || '—') + ' · suplementos: ' + d.suplementos.map(function (s) { return s.nombre + ' (' + s.dosis + ')'; }).join(', '), '');
  L.push('## 2. Sesiones del día');
  if (!d.sesiones.length) L.push('- Descanso.'); d.sesiones.forEach(function (s) { L.push('- ' + s.turno + ' ' + s.ini + '–' + s.fin + ' · ' + s.nombreTipo + ' · ' + s.min + '′ · ≈' + s.kcal + ' kcal' + (s.electrolitos ? ' · con electrolitos' : '') + ' · ' + s.titulos.join(' + ')); });
  L.push('', '## 3. Kcal y macros', '- **' + nutMiles_(d.kcal) + ' kcal · P ' + d.P + ' g · H ' + d.H + ' g · G ' + d.G + ' g** (P ' + f(d.gkg.P) + ' · H ' + f(d.gkg.H) + ' · G ' + f(d.gkg.G) + ' g/kg)');
  d.porque.forEach(function (p) { L.push('- ' + p); });
  L.push('', '## 4. Comidas propuestas');
  d.comidas.filter(function (i) { return i.tipo === 'comida' || i.clave === 'batido'; }).forEach(function (i) {
    L.push('- **' + i.hora + ' · ' + i.nombre + '**' + (i.obj ? ' — objetivo P ' + i.obj.P + ' · H ' + i.obj.H + ' · G ' + i.obj.G + ' g (' + i.obj.kcal + ' kcal)' : '') +
      (i.plato ? ': ' + i.plato.nombre + (i.plato.factor !== 1 ? ' ×' + f(i.plato.factor) : '') + ' (' + i.plato.racion + ')' + (i.plato.completa ? '; ' + i.plato.completa : '') + (i.plato.lote ? ' · ' + i.plato.lote.texto : '') + (i.plato.ajuste ? ' · ' + i.plato.ajuste : '') + (i.plato.mc ? ' · Monsieur Cuisine: «' + i.plato.mc.nombre + '»' + (i.plato.mc.url ? ' ' + i.plato.mc.url : '') : '') : '') + (i.texto ? '. ' + i.texto : ''));
  });
  L.push('', '## 5. Pre / intra / post');
  d.comidas.filter(function (i) { return i.tipo === 'pre' || i.tipo === 'sesion' || (i.tipo === 'post' && i.clave !== 'batido'); }).forEach(function (i) { L.push('- ' + i.hora + ' · ' + i.nombre + ': ' + i.texto); });
  L.push('', '## 6. Hidratación', '- Objetivo ' + f(d.hidratacion.litros) + ' L (' + d.hidratacion.vasos + ' vasos de ' + d.hidratacion.vasoMl + ' ml). ' + d.hidratacion.reglas);
  if (d.hidratacion.electrolitos) L.push('- Electrolitos en la sesión dura. ' + d.hidratacion.casera);
  L.push('- Cafeína: tope ≈' + d.cafeina.max + ' mg/día (EFSA); último café antes de las ' + d.cafeina.hasta + ' (6 h antes de dormir).');
  L.push('', '## 7. Restricciones y avisos');
  if (!d.avisos.length) L.push('- Ninguna.'); d.avisos.forEach(function (a) { L.push('- ' + a.t); });
  L.push('', '## 8. Instrucción para la otra IA', 'Adapta el menú (platos, recetas, lista de la compra) **sin cambiar los totales más de ±5 %** ni las reglas de proteína (incluye el batido), creatina (' + (d.modos.viaje ? 'modo viaje: sin creatina ni batido' : cfg.creatina + ' g fija') + ') e hidratación. No añadas suplementos.' + (d.modos.op ? ' Modo operación: manda la hoja de la clínica.' : ''), '');
  L.push('Fuentes: ' + d.fuentes.map(function (s) { return s[0]; }).join(' · '));
  return L.join('\n');
}
/** Carpeta APP/Nutrición: el ID de APP · CONFIG y, si falla, búsqueda por nombre (APP › Nutrición). */
function nutriCarpeta_(cfg) {
  cfg = cfg || nutriCfg_();
  if (cfg.carpeta) { try { return DriveApp.getFolderById(cfg.carpeta); } catch (e) { Logger.log('nut_carpeta_id no válido: ' + e); } }
  var apps = DriveApp.getFoldersByName('APP');
  while (apps.hasNext()) { var a = apps.next(), n = a.getFoldersByName('Nutrición'); if (n.hasNext()) return n.next(); }
  return null;
}
function nutriSub_(padre, nombre, crear) { var it = padre.getFoldersByName(nombre); return it.hasNext() ? it.next() : crear ? padre.createFolder(nombre) : null; }
function nutriArchivo_(carpeta, nombre, txt) {
  var it = carpeta.getFilesByName(nombre);
  if (it.hasNext()) { var f = it.next(); f.setContent(txt); return f; }
  return carpeta.createFile(Utilities.newBlob(txt, 'text/markdown', nombre));
}
/** NUTRI_HOY.md (siempre el mismo archivo) si es hoy + Diario/AAAA-MM-DD.md. */
function nutriEscribirMd_(d) {
  var cfg = nutriCfg_(), car = nutriCarpeta_(cfg); if (!car) return 'sin carpeta APP/Nutrición';
  var md = nutriMd_(d, cfg), out = [];
  if (d.iso === hoyIso_()) { nutriArchivo_(car, 'NUTRI_HOY.md', md); out.push('NUTRI_HOY.md'); }
  nutriArchivo_(nutriSub_(car, 'Diario', true), d.iso + '.md', md); out.push('Diario/' + d.iso + '.md');
  return out.join(' + ');
}
/** Disparador diario 05:00: indexa recetas de Drive y recalcula hoy (con su .md). */
function nutriDiario() { return conSalud_('nutriDiario', function () { var r = ''; try { var dw = nutDow_(hoyIso_()); if (dw === 6 || dw === 1) r += 'compra ' + nutriCompraGuardar_(nutriCompra_(sumarDias(lunesDe_(hoyIso_()), dw === 6 ? 7 : 0))) + ' · '; } catch (e) { r += 'compra fallo (' + e + ') · '; } try { r = 'recetas ' + nutriIndexarRecetas_() + ' · '; } catch (e) { r = 'recetas fallo (' + e + ') · '; } return r + JSON.stringify(nutriRecalcDia_(hoyIso_())); }); }

// ---------- 7 · recetas de Drive › APP/Nutrición/Recetas (.md, .txt, Docs) ----------
function nutriRecetaComidas_(t) {
  t = norm(t); var c = [];
  if (/DESAYUNO|TORTITA|PANCAKE|AVENA|PORRIDGE|GRANOLA|TOSTADA/.test(t)) c.push('desayuno');
  if (/BIZCOCHO|MUFFIN|POSTRE|FLAN|NATILLA|MOUSSE|CHEESECAKE|TARTA|BROWNIE|GALLETA|BATIDO|BARRITA/.test(t)) c.push('merienda', 'media', 'pre');
  if (/ARROZ|POLLO|SALMON|PASTA|GUISO|LENTEJA|GARBANZO|TERNERA|PESCADO|CREMA|SOPA|CURRY|WOK|ESTOFADO|PAVO|MERLUZA|ATUN/.test(t) || !c.length) c.push('comida', 'cena');
  return c.filter(function (x, i, a) { return a.indexOf(x) === i; });
}
function nutriRecetaMacros_(t) {
  var g = function (re) { var m = t.match(re); return m ? nutNum_(m[1], 0) : 0; };
  return { P: g(/prote[ií]nas?\D{0,12}(\d+(?:[.,]\d+)?)\s*g/i), H: g(/(?:hidratos|carbohidratos|HC)\D{0,12}(\d+(?:[.,]\d+)?)\s*g/i), G: g(/grasas?\D{0,12}(\d+(?:[.,]\d+)?)\s*g/i), kcal: g(/(\d{2,4})\s*kcal/i) };
}
function nutriIndexarRecetas_() {
  var cfg = nutriCfg_(), car = null;
  if (cfg.recetas) { try { car = DriveApp.getFolderById(cfg.recetas); } catch (e) { car = null; } }
  if (!car) { var n = nutriCarpeta_(cfg); car = n ? nutriSub_(n, 'Recetas', false) : null; }
  if (!car || !nutHojaOk_(HOJAS.PLATOS)) return 0;
  var ya = {}; listar_(HOJAS.PLATOS).forEach(function (r) { if (r.ID) ya[r.ID] = r; });
  var it = car.getFiles(), k = 0, nuevas = 0;
  while (it.hasNext() && k < 200) {
    var f = it.next(), mime = f.getMimeType(), nom = f.getName(), id = 'R-' + f.getId().slice(0, 10), upd = Utilities.formatDate(f.getLastUpdated(), CONFIG.ZONA, 'dd/MM/yyyy HH:mm'), txt = null; k++;
    if (ya[id] && ya[id].ACTUALIZADO === upd) continue;
    try {
      if (mime === 'application/vnd.google-apps.document') txt = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + f.getId() + '/export?mimeType=text/plain', { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true }).getContentText();
      else if (/\.(md|txt)$/i.test(nom) || /^text\//.test(mime)) txt = f.getBlob().getDataAsString('UTF-8');
    } catch (e) { txt = null; }
    if (txt == null) continue;
    var titulo = (txt.match(/^\s*#\s+(.+)$/m) || [])[1] || nom.replace(/\.(md|txt)$/i, ''), mac = nutriRecetaMacros_(txt);
    var o = { ID: id, NOMBRE: titulo.trim().slice(0, 120), COMIDAS: nutriRecetaComidas_(titulo + ' ' + txt.slice(0, 600)).join(', '), TIPO: /POSTRE|BIZCOCHO|MUFFIN|TARTA|FLAN|MOUSSE/.test(norm(titulo)) ? 'Postre' : 'Salado',
      'RACIÓN': '1 ración (ver receta)', KCAL: mac.kcal || '', 'P (g)': mac.P || '', 'H (g)': mac.H || '', 'G (g)': mac.G || '', 'CUÁNDO': 'Siempre', 'PRE-ENTRENO': /POSTRE|BIZCOCHO|MUFFIN|TORTITA/.test(norm(titulo)) ? 'Sí' : 'No',
      ETIQUETAS: /MONSIEUR|CUISINE/i.test(txt) ? 'Monsieur Cuisine' : /THERMOMIX/i.test(txt) ? 'Thermomix' : 'receta', NOTAS: txt.replace(/\s+/g, ' ').slice(0, 400), FUENTE: 'Drive · Recetas · ' + f.getUrl(), ACTIVO: 'Sí', ACTUALIZADO: upd };
    if (ya[id]) actualizarFila_(HOJAS.PLATOS, ya[id]._fila, o); else { anadirFila_(HOJAS.PLATOS, o); nuevas++; }
  }
  MEMO = null;
  return nuevas;
}

// ---------- 8 · instalación (configurar) ----------
function nutriPreparar_() {
  var ss = miLibro_(); prepararEsquema_(ss, NUTRI_ESQ_);
  try { var fb = ss.getSheetByName(HOJAS.NUTRI_FB); if (fb) fb.hideSheet(); var cb = ss.getSheetByName(HOJAS.NUTRI_CAMBIOS); if (cb) cb.hideSheet(); } catch (e) {}
  var c = leerConfig_(), n = 0, def = function (k, v, nota) { if (c[k] === undefined) { ponerConfig_(k, v, nota); n++; } };
  // genéricos (los datos personales los pone Pablo en el Sheet: nut_altura_cm, nut_edad, nut_alergias, nut_cafeina, nut_alcohol, nut_suplementos…)
  def('nut_altura_cm', '', 'Altura en cm (Mifflin-St Jeor)'); def('nut_edad', '', 'Edad en años (Mifflin-St Jeor)'); def('nut_sexo', 'H', 'H o M (Mifflin-St Jeor)');
  def('nut_grasa_pct', '', '% de grasa (si lo pones se usa Cunningham)'); def('nut_factor_actividad', 1.45, 'Factor de actividad diaria sin entrenar (REE × factor)');
  def('nut_ajuste_lj', 0, 'Recorte sobre el total de lunes a jueves (0,12 = 12 %)'); def('nut_ajuste_vd', 0, 'Recorte sobre el total de viernes a domingo (0,17 = 17 %)');
  def('nut_proteina_g_kg', 2, 'Proteína g/kg (incluye siempre el batido)'); def('nut_grasa_g_kg', 0.6, 'Suelo de grasa g/kg (v0.55: la grasa va a su mínimo saludable; nunca < 0,6)');
  def('nut_grasa_min_pct', 20, 'Grasa mínima en % de las kcal (ACSM 2016: no bajar del 20 %)'); def('nut_proteina_deficit_g_kg', 2.4, 'Proteína g/kg en déficit, recomposición u operación (ISSN 2017: 2,3–3,1)');
  def('nut_recorte_pct', 0, 'Recorte excepcional de kcal en %'); def('nut_recorte_desde', '', 'Inicio del recorte (AAAA-MM-DD)'); def('nut_recorte_hasta', '', 'Fin del recorte (AAAA-MM-DD)');
  def('nut_proteina', 'proteína vegetal (guisante o soja)', 'Proteína del batido'); def('nut_proteina_g_scoop', 25, 'Gramos de proteína por scoop'); def('nut_batido_scoops', 2, 'Scoops por batido');
  def('nut_creatina_g', 5, 'Creatina monohidrato al día (dosis fija)'); def('nut_suplementos', '', 'Suplementos habituales separados por comas (la app no inventa dosis)');
  def('nut_modo_viaje', 'FALSE', 'Modo viaje: quita batido y creatina'); def('nut_recomposicion', 'FALSE', 'Recomposición: −10 % solo en días suaves o de descanso');
  def('nut_objetivo', 'mantener', 'mantener / recomponer / bajar / subir (ritmo objetivo de los ciclos de peso)');
  def('nut_hora_despertar', '07:00', 'Hora a la que te levantas'); def('nut_hora_am', '07:30', 'Hora habitual de la sesión AM'); def('nut_hora_pm', '18:30', 'Hora habitual de la sesión PM');
  def('nut_hora_comida', '14:00', 'Hora habitual de la comida'); def('nut_hora_dormir', '23:00', 'Hora de acostarte (cafeína: 6 h antes)');
  def('nut_cafe_mg', 80, 'mg de cafeína por café'); def('nut_cafeina_max_mg', 400, 'Tope diario de cafeína (EFSA ≈400 mg)'); def('nut_cafeina', '', 'Cafeína habitual (texto)');
  def('nut_alergias', '', 'Alergias e intolerancias'); def('nut_excluidos', '', 'Alimentos que no comes (separados por comas)'); def('nut_alcohol', '', 'Alcohol habitual'); def('nut_comidas', '', 'Dónde comes (casa, tupper, fuera)');
  def('nut_peso_dias', 'L,X,V', 'Días en los que la app te pide el peso en ayunas'); def('nut_sudor_l_h', 1.0, 'Litros de sudor por hora (lo actualiza el test de sudor)');
  def('nut_carpeta_id', "'1DsLMEm-2eAdzu1_rH6zeBxyvvDFq-GYM", 'Drive › APP/Nutrición (NUTRI_HOY.md y Diario/)'); def('nut_recetas_id', "'1GNNcE4uXB9SD6sQqJN5i19qAGcUWwxmI", 'Drive › APP/Nutrición/Recetas');
  MEMO = null;
  var ya = {}; listar_(HOJAS.PLATOS).forEach(function (r) { ya[r.ID] = 1; });
  var cab = NUTRI_ESQ_[HOJAS.PLATOS].cab, nuevos = NUTRI_PLATOS_BASE_.filter(function (f) { return !ya[f[0]]; }).map(function (f) { var o = {}; cab.forEach(function (h, i) { if (f[i] !== undefined) o[h] = f[i]; }); o.FUENTE = 'Base RTE'; o.ACTIVO = 'Sí'; o.ACTUALIZADO = ahora_(); return o; });
  if (nuevos.length) bloqueo_(function () { filasEnHoja_(HOJAS.PLATOS, nuevos); });
  MEMO = null;
  return n + ' claves nut_* nuevas · ' + nuevos.length + ' platos sembrados';
}

// ---------- 9 · API (cases en accion_ del módulo 00) ----------
var NUTRI_CLAVES_EDITABLES_ = ['nut_modo_viaje', 'nut_recomposicion', 'nut_proteina_g_scoop', 'nut_batido_scoops', 'nut_hora_despertar', 'nut_hora_am', 'nut_hora_pm', 'nut_hora_comida', 'nut_hora_dormir', 'nut_grasa_pct', 'nut_objetivo', 'nut_cafe_mg'];
function nutriApi_(a, b) {
  var iso = celdaIso_(b.iso) || hoyIso_();
  var paquete = function (extra) { MEMO = null; var d = conMemo_(function () { return nutriDia_(iso, { guardar: true }); }); var s = nutriSemana_(lunesDe_(iso), { guardar: false });
    return Object.assign({ ok: true, dia: d, semana: s, md: nutriMd_(d) }, extra || {}); };
  switch (a) {
    case 'nutri': return conMemo_(function () { var d = nutriDia_(iso, { guardar: false }); var s = []; for (var k = 0; k < 7; k++) { var dk = sumarDias(lunesDe_(iso), k); s.push(dk === iso ? nutriResumen_(d) : nutriResumen_(nutriDia_(dk, { guardar: false }))); } return { ok: true, dia: d, semana: s, md: nutriMd_(d), pesos: nutriPesoHist_() }; });
    case 'nutri_aprobar': var r = nutriRecalcDia_(iso); return paquete({ resumen: r });
    case 'nutri_peso': var pr = nutriGuardarPeso_(b); return paquete({ registro: pr });
    case 'nutri_feedback':
      var voto = b.voto === 'down' || b.voto === '👎' ? '👎' : '👍';
      anadirFila_(HOJAS.NUTRI_FB, { FECHA: isoAFecha(iso), COMIDA: String(b.comida || '').slice(0, 40), PLATO_ID: String(b.plato_id || '').slice(0, 40), PLATO: String(b.plato || '').slice(0, 160), VOTO: voto, NOTA: String(b.nota || '').slice(0, 500), REGISTRADO: ahora_() });
      return { ok: true, voto: voto };
    case 'nutri_marcar':
      var f = nutriFila_(iso); if (!f) { nutriDia_(iso, { guardar: true, forzar: true }); MEMO = null; f = nutriFila_(iso); }
      var o = {}; if (b.agua != null) o['AGUA (vasos)'] = Math.max(0, Math.min(40, parseInt(b.agua, 10) || 0));
      if (b.cafe != null) { o['CAFÉS'] = Math.max(0, Math.min(20, (nutNum_(f['CAFÉS'], 0)) + (+b.cafe > 0 ? 1 : -1))); if (+b.cafe > 0) o['CAFÉ ÚLTIMA'] = "'" + (String(b.hora || '').match(/^\d{1,2}:\d{2}$/) ? b.hora : Utilities.formatDate(new Date(), CONFIG.ZONA, 'HH:mm')); }
      actualizarFila_(HOJAS.NUTRI_DIA, f._fila, o); MEMO = null;
      var d2 = conMemo_(function () { return nutriDia_(iso, { guardar: false }); });
      return { ok: true, marcas: d2.marcas, avisosCafe: d2.avisosCafe };
    case 'nutri_config':
      if (NUTRI_CLAVES_EDITABLES_.indexOf(b.clave) < 0) throw new Error('clave_no_permitida');
      var v = b.valor; if (typeof v === 'boolean') v = v ? 'TRUE' : 'FALSE'; v = String(v == null ? '' : v).slice(0, 40);
      if (/hora/.test(b.clave) && v && !/^\d{1,2}:\d{2}$/.test(v)) throw new Error('hora_no_valida');
      if (/hora/.test(b.clave)) v = "'" + v;
      ponerConfig_(b.clave, v); return paquete();
    case 'nutri_cambio': nutriGuardarCambio_(iso, b); return paquete();
    case 'nutri_receta': return Object.assign({ ok: true }, nutriReceta_(String(b.id || ''), b.factor, b.k));
    case 'nutri_semana': return conMemo_(function () { return Object.assign({ ok: true }, nutriSemanaMenu_(iso)); });
    case 'nutri_compra': return conMemo_(function () { var c = nutriCompra_(sumarDias(lunesDe_(iso), b.siguiente ? 7 : 0)); try { c.archivo = nutriCompraGuardar_(c); } catch (e) { c.archivo = ''; } return Object.assign({ ok: true }, c); });
  }
  return { ok: false, error: 'accion_desconocida' };
}

// ===================== v0.35.1 · Horarios de entrenamiento por temporada (Pablo 29/11/2026) =====================
/** APP · CONFIG › horarios_entreno = «AAAA-MM-DD|HH:MM AM|HH:MM PM; …». Devuelve el tramo vigente en iso (el último con fecha ≤ iso) o null. */
function horarioEntreno_(iso) {
  var t = String((leerConfig_() || {}).horarios_entreno || '').trim(); if (!t) return null;
  var r = null;
  t.split(';').forEach(function (x) { var p = x.split('|').map(function (y) { return y.trim(); }); if (p.length >= 3 && p[0] <= iso && (!r || p[0] >= r.desde)) r = { desde: p[0], am: p[1], pm: p[2] }; });
  return r;
}
