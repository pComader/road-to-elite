// ===================== v0.39 · DOSIS EFICAZ POR CARENCIA (SS > S > A) · decisiones de Pablo del 30/11/2026 =====================
/*
 * Cambia «cubrir estímulos por marcar» por «dosis eficaz por carencia y objetivo».
 *  1 · Catálogo de dosis (libro Motor › «MOTOR · DOSIS», sembrado en «configurar», editable): para cada estímulo SS, S y A, la dosis
 *      semanal (o mensual) de intensidad-volumen que produce mejora real, en unidades medibles (minutos en zona, exposiciones con
 *      intensidad mínima, reps de calidad, % de carga) y su fuente.
 *  2 · Cobertura con Fabrik: un bloque de Fabrik cuenta SOLO si su intensidad-volumen cubre la dosis con margen (se lee el CONTENIDO,
 *      no los códigos que le puso el detector). Calentamiento y activación nunca. Ante la duda (p. ej. «MAX HSPU» sin cifra) cuenta a medias.
 *  3 · Semanales rígidos: Motor, HSPU y RMU al 100 % todas las semanas (el generador añade el bloque dedicado que falte, o al menos un
 *      accesorio del pool). S: ciclos solapados de 2–3 semanas, 2–3 S a la vez que se complementan («MOTOR · CICLOS S»). A: pool de
 *      carencias que sirve como A y como accesorio de S y SS cuando Fabrik ya cubre el estímulo. Las metas mensuales se ARCHIVAN (ÁMBITO = Pool).
 *  4 · Prioridad por carencia: distancia al objetivo × peso del tier × días sin estímulo × feedback (registro, aprendizaje, deathnote).
 *  5 · Nuevo %: barra principal = % SS (dosis hecha / dosis mínima de Motor, HSPU y RMU, cada componente con tope 100 %). S y A secundarios.
 *      Semáforo por estímulo. Mes = media del % SS semanal + avance de los ciclos S + tendencia de KPIs. El % antiguo no se muestra.
 *  6 · Modo operación por FECHAS (decisión 10): la clínica fija volver al deporte, sudar e intensidad (APP · CONFIG); desde cada fecha
 *      rampa 60 → 80 → 100 % en 3 semanas antes del ×2. Sin esas claves, todo sigue como antes (op_aut_*).
 * Repo público: aquí no hay datos personales ni de salud; las marcas y el feedback se leen del Sheet.
 */
HOJAS.DOSIS = 'MOTOR · DOSIS'; HOJAS.CICLOS_S = 'MOTOR · CICLOS S';
ESQ_BD_[HOJAS.DOSIS] = {
  cab: ['ID', 'TIER', 'ESTÍMULO', 'COMPONENTE', 'PERIODO', 'UNIDAD', 'MÍNIMO', 'ÓPTIMO', 'TOPE', 'UMBRAL', 'INTENSIDAD MÍNIMA', 'CÓDIGOS', 'FABRIK CUENTA SI', 'ACCESORIOS (pool)', 'FUENTE', 'ACTIVA', 'ORDEN'],
  anchos: [80, 45, 110, 220, 70, 80, 65, 65, 55, 60, 300, 140, 300, 140, 320, 60, 50], color: '#0f766e', negrita: 'COMPONENTE',
  listas: { TIER: ['SS', 'S', 'A'], PERIODO: ['Semana', 'Mes'], ACTIVA: ['Sí', 'No'] }
};
ESQ_BD_[HOJAS.CICLOS_S] = {
  cab: ['ID', 'ESTÍMULO', 'CÓDIGO', 'FAMILIA', 'INICIO', 'SEMANAS', 'VARIABLE', 'SEMANA 1', 'SEMANA 2', 'SEMANA 3', 'S1', 'S2', 'S3', 'KPI DE CIERRE', 'RESULTADO KPI', 'PRIORIDAD', 'MOTIVO', 'ESTADO', 'SE COMPLETA', 'ACTUALIZADO'],
  anchos: [80, 110, 60, 90, 95, 65, 220, 300, 300, 300, 220, 220, 220, 260, 160, 70, 360, 90, 95, 120], fechas: ['INICIO', 'SE COMPLETA'], color: '#9333ea',
  listas: { ESTADO: ['Activa', 'Completada', 'Cancelada', 'En pausa'] }
};
try { ESQUEMA['APP · METAS'].listas['ÁMBITO'] = ['Semana', 'Mes', 'Pool']; ESQUEMA['APP · METAS'].colores.push(['ÁMBITO', 'Pool', '#eeeeee']); } catch (e) {}

// ---------- 1 · catálogo de dosis (valores por defecto; la hoja manda) ----------
// medida: cómo se mide en el plan · umb: intensidad-volumen mínima de UNA exposición · ded: código del bloque dedicado si falta · acc: accesorios del pool
var DOSIS_BASE_ = [
  // SS · MOTOR (BIBLIA §3.1 + entrada 29/11)
  { id: 'MOT-Z2', tier: 'SS', est: 'Motor', comp: 'Z2 carrera · minutos', per: 'Semana', ud: 'min', min: 90, opt: 110, tope: 150, umb: 0, medida: 'z2', cods: 'W01|W02', ded: 'W02', acc: 'M66',
    intens: 'RPE 2–3, test del habla. Una Z2 que acaba en Z3–Z4 no es Z2.', fab: 'Nunca (Fabrik no programa carrera Z2).', fuente: 'HWPO (Z2 cada semana, 30–40′ mínimo) + BIBLIA §3.1: ≥90′/sem en 2 sesiones.' },
  { id: 'MOT-LARGA', tier: 'SS', est: 'Motor', comp: 'Rodaje largo >50′', per: 'Semana', ud: 'sesión', min: 1, opt: 1, tope: 1, umb: 50, medida: 'larga', cods: 'W01|W02', ded: 'W01',
    intens: 'Una sesión continua de más de 50′ en Z2 (llano, sin bajadas por la cintilla).', fab: 'Nunca.', fuente: 'BIBLIA §3.1: una de las Z2 >50′ (base oxidativa).' },
  { id: 'MOT-ERG', tier: 'SS', est: 'Motor', comp: 'Ergo Z2 · minutos', per: 'Semana', ud: 'min', min: 20, opt: 30, tope: 40, umb: 0, medida: 'erg', cods: 'W03', ded: 'W03',
    intens: 'BikeErg, remo o ski en Z2, sin impacto.', fab: 'Sí si el metcon de Fabrik es Z2 real con ergómetro (y no está oculto).', fuente: 'BIBLIA §3.1: ergo Z2 20–40′.' },
  { id: 'MOT-CAL', tier: 'SS', est: 'Motor', comp: 'Calidad de carrera', per: 'Semana', ud: 'sesión', min: 1, opt: 1, tope: 1, umb: 0, medida: 'codigo', cods: 'W04|R02|R03', ded: 'W04', intenso: true,
    intens: 'Z4 umbral (3×8′ a ritmo T) o Z5 (5×3′ · 6×500 m a ritmo 2 km).', fab: 'Nunca (la calidad es tuya).', fuente: 'Silva Oliveira 2024 (la calidad semanal pesa más que la distribución); Helgerud 2007.' },
  { id: 'MOT-P', tier: 'SS', est: 'Motor', comp: 'P1–P4 (Z6–Z8)', per: 'Semana', ud: 'sesión', min: 1, opt: 1, tope: 2, umb: 0, medida: 'codigo', cods: 'R01|R04', fabCods: 'R01', ded: 'R01', intenso: true,
    intens: 'Esfuerzos máximos cortos con recuperación; se corta si la potencia cae >15 %.', fab: 'Sí solo si el metcon cumple el protocolo P (lleva R01).', fuente: 'Gibala 2006; BIBLIA §3.1 (1 P + 1 calidad = los 2 intensos de la ley 2).' },
  // SS · HSPU (BIBLIA §3.2 + entradas 29–30/11)
  { id: 'HSPU-EST', tier: 'SS', est: 'HSPU', comp: 'Estricto de calidad', per: 'Semana', ud: 'exposición', min: 1, opt: 1, tope: 1, umb: 12, medida: 'hspuEst', cods: 'W17|OP1', ded: 'W17', acc: 'M69|M53',
    intens: '≥12 HSPU estrictas por sesión (déficit, tempo o negativos) a RIR 1–2, en fresco.', fab: 'Sí si un bloque de fuerza o skill (no metcon) trae ≥12 HSPU estrictas.', fuente: 'CrossFit Pro Coach «strict before kipping»; Schoenfeld 2016 (2 días/sem > 1); Refalo 2023 (RIR 1–2).' },
  { id: 'HSPU-FAT', tier: 'SS', est: 'HSPU', comp: 'Kipping en fatiga', per: 'Semana', ud: 'exposición', min: 1, opt: 1, tope: 1, umb: 15, medida: 'hspuFat', cods: 'W31', parcial: { W15: 0.5, W16: 0.5 }, ded: 'W31', acc: 'M69|M53',
    intens: '≥15 HSPU de kipping con interferencia (tras erg o dentro del WOD), series al 30–40 % de tu máximo.', fab: 'Sí si el metcon trae ≥15 HSPU con cifra; «MAX» sin cifra cuenta a medias.', fuente: 'Pareja-Blanco 2017 (cortar al perder velocidad); BIBLIA §3.2 (fatiga específica ≈20 reps).' },
  // SS · RMU (BIBLIA §3.3 + entrada 29/11)
  { id: 'RMU-TEC', tier: 'SS', est: 'RMU', comp: 'Técnica (transición) en fresco', per: 'Semana', ud: 'exposición', min: 1, opt: 2, tope: 3, umb: 6, medida: 'rmuTec', cods: 'W13|M30|FB06', ded: 'W13', acc: 'M31|M59',
    intens: '≥6 reps de calidad (RMU, transición con banda o strict), falso agarre, antes de la clase.', fab: 'Sí si un bloque de skill trae ≥6 RMU o transiciones en fresco.', fuente: 'CAP RMU (3 sesiones/sem); HWPO «first muscle-up» (transición asistida 3–6×1–3).' },
  { id: 'RMU-COMP', tier: 'SS', est: 'RMU', comp: 'Fuerza de componentes', per: 'Semana', ud: 'exposición', min: 1, opt: 1, tope: 2, umb: 3, medida: 'rmuComp', cods: 'FB05|FB06|FB12', parcial: { FC06: 0.5, FC05: 0.5, FC12: 0.5 }, ded: 'M30C', acc: 'M31|M59',
    intens: '≥3 series lastradas de dominada estricta, fondo en anillas o remo en falso agarre (RIR 2).', fab: 'Sí si trae ≥3 series de dominada o fondo lastrados.', fuente: 'HWPO (falso agarre y fondos 3–6×1–5); BIBLIA §3.3.' },
  { id: 'RMU-FAT', tier: 'SS', est: 'RMU', comp: 'RMU en fatiga', per: 'Semana', ud: 'exposición', min: 1, opt: 1, tope: 1, umb: 8, medida: 'rmuFat', cods: 'M49', ded: 'M49', acc: 'M31|M59',
    intens: '≥8 RMU con pulsaciones altas (EMOM o metcon).', fab: 'Sí si el metcon trae ≥8 RMU.', fuente: 'CAP RMU; BIBLIA §3.3 (capacidad 1/sem o lo que traiga Fabrik).' },
  // SS · AGARRE (v0.49 · Pablo 08/12: sale de A; limitante real en cargas y gimnásticos). Dosis propia: 2 exposiciones F/R al final de la sesión,
  // colocadas por agrRellenar_ (37_agarre_potencia.gs) con la carga de agarre de la semana (contenido de Fabrik + extras). El relleno genérico no lo coloca (propio).
  { id: 'AGR-DED', tier: 'SS', est: 'Agarre', comp: 'Dedicado F/R (6–10′)', per: 'Semana', ud: 'exposición', min: 2, opt: 2, tope: 2, obj: 2, umb: 0, medida: 'agarre', propio: true, cods: 'M59', ded: 'M59',
    intens: '2 exposiciones de 6–10′ al final de la sesión, ≥48 h entre ellas: F (dead hang lastrado, falso agarre, plate pinch) y R (colgado acumulado, towel hang, farmer pesado), alternas; 1–2 series de extensores con banda; sin fallo en el cierre de dedos. Si el día o la víspera traen carga alta de agarre: solo extensores/ligero.',
    fab: 'Sí si un bloque de fuerza o accesorios de Fabrik (no metcon) trae dead hang, plate pinch, towel hang o farmer. Lo demás (C2B, T2B, RMU, DL, swings, remo) es CARGA de agarre, no dosis.',
    kpi: 'T2B UB tras 10 cal (referencia en la S1, sube cada ciclo) · colgado a 1 mano 20″ +10 kg · dead hang 2 manos ≥120″ · farmer 2 × 32 kg 60 m sin soltar · 2027: el agarre deja de cortar series en C2B/T2B/RMU/DL de WOD · 2028: colgado a 1 mano 30″ +10 kg',
    fuente: 'Decisión de Pablo 08/12/2026 (agarre pasa a SS). Isometría de flexores de dedos y antebrazo con progresión de carga/tiempo; extensores para equilibrio y poleas sin fallo (práctica de escalada).' },
  // S (BIBLIA §4)
  { id: 'LUM-DED', tier: 'SS', est: 'Low back', comp: 'Columna completa R/F (8–10′): extensores, multífidos, cuadrado lumbar, oblicuos, transverso y torácica', per: 'Semana', ud: 'exposición', min: 2, opt: 2, tope: 2, obj: 2, umb: 0, medida: 'lumbar', propio: true, cods: 'M75', ded: 'M75', acc: 'M75',
    intens: '2 exposiciones de 8–10′ al final de la sesión, ≥48 h entre ellas: parte de extensores R (isométrico, bird dog) o F (back extension, reverse hyper, good morning ligero) alternas + 1 complemento rotatorio de la musculatura que rodea la columna (lateral: plancha lateral/suitcase carry · antirrotación: Pallof · antiextensión: dead bug/rueda · torácica: Y-T-W/extensión torácica); sin flexión lumbar cargada; columna neutra. Si el día o la víspera traen carga lumbar alta (peso muerto, haltero, sentadilla pesados, GHD, sandbag): solo McGill/ligero. Dolor >3/10 corta.',
    fab: 'Sí si un bloque de fuerza o accesorios de Fabrik (no metcon) trae back extension, reverse hyper o good morning. Peso muerto, haltero, sentadilla, GHD y sandbag son CARGA lumbar, no dosis.',
    fuente: 'Decisión de Pablo 09/12/2026 (low back pasa a SS: clave de la transferencia y la estabilidad de la fuerza; trabajarlo con mucho cuidado).', kpi: '2027: Sorensen ≥150″, back extension +20 kg × 10 controlada y plancha lateral 90″ por lado · 2028: Sorensen ≥180″ y plancha lateral 120″ por lado' },
  { id: 'S-JERK', tier: 'S', est: 'Jerk', comp: 'Jerk pesado', per: 'Semana', ud: 'exposición', min: 1, opt: 1, tope: 2, umb: 80, medida: 'pct', re: 'SPLIT JERK|\\bJERK\\b', no: 'PUSH JERK|DB|KB|DUAL', cods: 'W34|W23|W24|M17', parcial: { FB08: 0.5, FB09: 0.5 }, acc: 'M68|M61',
    intens: 'Singles o dobles ≥80 % del jerk con corte por calidad (recepción estable).', fab: 'Sí si el haltero de Fabrik llega a ≥80 %.', fuente: 'Everett / Catalyst; Soriano 2022 (BS + press estricto explican el 94 % del split jerk).' },
  { id: 'S-SNATCH', tier: 'S', est: 'Snatch', comp: 'Snatch ≥70 %', per: 'Semana', ud: 'exposición', min: 2, opt: 3, tope: 3, umb: 70, medida: 'pct', re: 'SNATCH', no: 'DB|KB|DUAL|MUSCLE SNATCH|HANG DB', cods: 'W20|M10|M63', acc: 'M50|M10|M47',
    intens: '2 exposiciones de snatch ≥70 % (Fabrik suele traer 3) + balance >85 % cuando toque.', fab: 'Sí si el haltero de Fabrik llega a ≥70 %.', fuente: 'BIBLIA §4.2; DN-27-08/15/17.' },
  { id: 'S-PINO', tier: 'S', est: 'Pino', comp: 'Pino · HSW · pirueta', per: 'Semana', ud: 'exposición', min: 2, opt: 2, tope: 3, umb: 0, medida: 'presente', re: 'HANDSTAND|HSW|HS ?WALK|PIRUETA|PIROUETTE|FREESTANDING|FREE HSPU', enMetcon: 0.5, cods: 'W32|W33|W25|W26|W27|W28', acc: 'M56',
    intens: '2 exposiciones de 10–15′ en fresco (metros sin caída, piruetas, free HSPU, hold).', fab: 'Sí en un bloque de skill; dentro de un metcon cuenta a medias.', fuente: 'BIBLIA §4.4.' },
  { id: 'S-DUWB', tier: 'S', est: 'DU · WB · thruster · burpee', comp: 'Combinación DU · WB · thruster · burpee (≥2 en el mismo bloque)', per: 'Semana', ud: 'exposición', min: 1, opt: 2, tope: 2, umb: 0, medida: 'duwb', cods: 'C01|T01|T02|T03|M64|M35', acc: 'M35|M32',
    intens: '3–4 × (20 WB + 40 DU) / 1′ o escalera de thrusters + DU; una variable sube cada vez.', fab: 'Sí si un metcon trae DU y WB o thrusters.', fuente: 'BIBLIA §4.5.' },
  { id: 'S-SANDBAG', tier: 'S', est: 'Sandbag', comp: 'Sandbag', per: 'Mes', ud: 'exposición', min: 2, opt: 2, tope: 3, umb: 0, medida: 'presente', re: 'SANDBAG|SAND BAG|SLAM ?BALL', enMetcon: 1, cods: 'M57', acc: 'M64',
    intens: 'Carga al hombro con control, alternando hombros (no al fallo; lumbar por respuesta a 24–48 h).', fab: 'Sí si Fabrik trae sandbag o slamball.', fuente: 'BIBLIA §4.6.' },
  { id: 'S-CUERDA', tier: 'S', est: 'Cuerda', comp: 'Cuerda', per: 'Semana', ud: 'exposición', min: 1, opt: 1, tope: 2, umb: 0, medida: 'presente', re: 'ROPE CLIMB|LEGLESS', enMetcon: 1, cods: 'M36|M37', acc: 'M59',
    intens: 'J-hook primero; legless nunca agotado; antes de la clase.', fab: 'Sí si Fabrik trae cuerda o legless.', fuente: 'BIBLIA §4.7.' },
  { id: 'S-C2B', tier: 'S', est: 'C2B', comp: 'C2B (chest to bar)', per: 'Semana', ud: 'exposición', min: 1, opt: 2, tope: 3, obj: 2, umb: 0, medida: 'presente', re: 'CHEST TO BAR|\\bC2B\\b', enMetcon: 1, cods: 'M01', acc: 'M01',
    intens: 'C2B en fatiga de WOD (tras cal de ergo) con tandas fijas: acumular 20–30 → series de 10–15 sin romper → 2 × 15–20 con 6–8″ (objetivo 2 × 20–30); 1 serie corta estricta al inicio en S1; se corta si el kip se rompe.', fab: 'Sí si Fabrik trae C2B; dentro de un metcon cuenta como fatiga.', fuente: 'Decisiones de Pablo 07/12/2026 (C2B pasa a S) y 08/12/2026 (foco en fatiga: 2 tandas de 20–30 con 6–8″); BIBLIA §4 (skill de tirón en fatiga).', kpi: '2027: 2 × 20 C2B con 6–8″ de descanso tras metcon · 2028: 2 × 30' },
  { id: 'S-PISTOL', tier: 'S', est: 'Pistol squat', comp: 'Pistol squat', per: 'Semana', ud: 'exposición', min: 1, opt: 2, tope: 3, obj: 2, umb: 0, medida: 'presente', re: 'PISTOL', enMetcon: 0.5, cods: 'M19|FB13', acc: 'M19',
    intens: '4 × 5+5 por pierna con bajada controlada; a cajón mientras moleste la rodilla o la cintilla (dolor >3/10 corta).', fab: 'Sí si Fabrik trae pistols; dentro de un metcon cuenta a medias.', fuente: 'Decisión de Pablo 07/12/2026 (pistol pasa de A a S); BIBLIA §5 (búlgara y pistols no se sustituyen).' },
  { id: 'S-OHSCG', tier: 'S', est: 'OHS agarre cerrado', comp: 'Overhead squat agarre cerrado', per: 'Semana', ud: 'exposición', min: 1, opt: 2, tope: 3, obj: 2, umb: 0, medida: 'presente', re: '(CLOSE|CLEAN|NARROW)[- ]?GRIP (OVERHEAD SQUAT|OHS)|OHS (AGARRE )?(CERRADO|ESTRECHO)', enMetcon: 0, cods: 'M74', acc: 'M74',
    intens: 'Series cortas (1–5 reps) con pausa abajo y tempo controlado; carga moderada, nunca a costa de rango ni de bloqueo escapular. Una exposición ligera de activación antes del haltero y otra de fuerza al final de la sesión.', fab: 'Sí si Fabrik trae OHS con agarre cerrado; el OHS con agarre de snatch no cuenta.', fuente: 'Decisión de Pablo 09/12/2026 (estabilidad OH, OH doble KB/DB y halterofilia); Catalyst Athletics (clean-grip overhead squat).', kpi: '2027: OHS agarre cerrado 3 × 3 con pausa 2″ al 50 % del snatch · 2028: al 60–65 % del snatch' },
  // A (BIBLIA §5): microdosis y accesorios
  { id: 'A-OH1', tier: 'A', est: 'OH 1 DB', comp: 'OH una mancuerna', per: 'Mes', ud: 'exposición', min: 2, opt: 2, tope: 2, medida: 'presente', re: 'SINGLE[- ]ARM (DB )?OVERHEAD|SINGLE ARM OH|WAITER', enMetcon: 0.5, cods: 'M58', intens: 'Calidad, sin fallo, ambos brazos.', fab: 'Sí si trae OH a una mano.', fuente: 'BIBLIA §5.' },
  { id: 'A-OH2', tier: 'A', est: 'OH 2 DB', comp: 'OH dos mancuernas', per: 'Mes', ud: 'exposición', min: 2, opt: 2, tope: 2, medida: 'presente', re: 'DUAL DB OVERHEAD SQUAT|DOUBLE DB OHS|2 DB OHS', enMetcon: 0.5, cods: 'M44', intens: 'Pausa abajo 2″, carga moderada.', fab: 'Sí si trae OHS con 2 DB.', fuente: 'BIBLIA §5.' },
  { id: 'A-UNI', tier: 'A', est: 'Unilateral', comp: 'Pierna unilateral', per: 'Semana', ud: 'exposición', min: 1, opt: 1, tope: 2, medida: 'presente', re: 'BULGAR|SPLIT SQUAT|FRONT RACK (WALKING |REVERSE )?LUNGE', enMetcon: 0.5, cods: 'M45|M61|M13|M14|M20|FB14', intens: '3×6–8 por pierna, RIR 2.', fab: 'Sí si trae búlgara o zancada de fuerza.', fuente: 'BIBLIA §5 (los pistols pasaron a S el 07/12/2026: ver S-PISTOL).' },
  { id: 'A-TRINEO', tier: 'A', est: 'Trineo / yugo', comp: 'Trineo y carries', per: 'Mes', ud: 'exposición', min: 2, opt: 2, tope: 2, medida: 'presente', re: 'SLED|TRINEO|YOKE|YUGO|CARRY', enMetcon: 1, cods: 'M38|M64', intens: 'Técnica y economía (HYROX).', fab: 'Sí si trae trineo o carries pesados.', fuente: 'BIBLIA §5.' },
  { id: 'A-TRIPLES', tier: 'A', est: 'Triples / crossovers', comp: 'Triples y crossovers', per: 'Mes', ud: 'exposición', min: 2, opt: 2, tope: 2, medida: 'presente', re: 'TRIPLE UNDER|CROSSOVER|CROSS OVER', enMetcon: 0.5, cods: 'M35|M32', intens: 'Descansado; pierden prioridad si estorban al DU.', fab: 'Sí si trae triples o crossovers.', fuente: 'BIBLIA §5.' },
  { id: 'A-CORE', tier: 'A', est: 'Core', comp: 'Core específico', per: 'Mes', ud: 'exposición', min: 2, opt: 2, tope: 3, medida: 'presente', re: 'PALLOF|DEAD BUG|DRAGON FLAG|COPENHAG|MILKO|HOLLOW HOLD', enMetcon: 0, cods: 'M08|M62|M46|M60|FB16', intens: 'Según lo que falle (rack, OH, extensión lumbar).', fab: 'Sí si trae core de control (no GHD en metcon).', fuente: 'BIBLIA §5.' },
  { id: 'A-NORDIC', tier: 'A', est: 'Nordic / hip thrust', comp: 'Cadena posterior', per: 'Semana', ud: 'exposición', min: 1, opt: 1, tope: 1, medida: 'presente', re: 'NORDIC|HIP THRUST', enMetcon: 0, cods: 'M65|M28', intens: 'Nordic con asistencia al principio.', fab: 'Sí si trae Nordic o hip thrust.', fuente: 'BIBLIA §5.' },
  { id: 'A-TRICEPS', tier: 'A', est: 'Tríceps de bloqueo', comp: 'Bloqueo (accesorio HSPU)', per: 'Semana', ud: 'exposición', min: 1, opt: 2, tope: 2, medida: 'presente', re: 'PUSHDOWN|TATE PRESS|JM PRESS|TRICEPS|TRÍCEPS', enMetcon: 0, cods: 'M69|M53', intens: '2×15 pushdown o 3×5 press de mitad superior, al final.', fab: 'Sí si trae accesorio de tríceps.', fuente: 'BIBLIA §3.2 y entrada 30/11 (hipótesis: el tríceps limita en fatiga).' }
];
// Bloques dedicados y accesorios que el catálogo de estímulos no trae con contenido
var DS_COMP_ = {
  M75: ['Low back · dedicado (SS)', 9, 'Isométrico de extensores o back extension controlada + bird dog · al final de la sesión, columna neutra, sin flexión cargada.', '🟢 Calidad', 'EXTRA', 'Segundos, kg, reps y molestia lumbar (0 = nada · 10 = dolor máximo)'],
  M74: ['OHS agarre cerrado · estabilidad OH', 10, 'Overhead squat con agarre cerrado (clean grip) con pausa abajo y tempo controlado; ver el ciclo S para series y carga.', '🟢 Estabilidad', 'TÉCNICA', 'Kg, reps, pausa y profundidad (1 = muy por encima del paralelo · 10 = rango completo controlado)'],
  M30C: ['RMU · fuerza de componentes', 12, 'Dominada estricta lastrada 4 × 3 (RIR 2) + fondo en anillas lastrado 4 × 3 (RIR 2) · 2′. Rango completo; sin fallo.', '🟢 Fuerza', 'TÉCNICA', 'Kg y reps de cada serie'],
  M69: ['Tríceps · resistencia de bloqueo', 6, '3 × 20 pushdown con banda + 2 × 15 tate press DB · al FINAL de la sesión, nunca antes de HSPU, jerk o press. Sin fallo.', '🟢 Calidad', 'EXTRA', 'Reps y banda'],
  W02: ['Z2 · carrera', 35, '30–35′ continuos muy conversacionales (RPE 2–3), llano y sin bajadas.', '🔵 Z2', 'CARRERA', 'km, tiempo, FC media y rodilla (0–10)'],
  W01: ['Z2 · larga', 55, '55′ continuos en Z2 (RPE 2–3), llano y blando.', '🔵 Z2', 'CARRERA', 'km, tiempo, FC media y rodilla (0–10)'],
  W03: ['Ergo Z2', 20, '20′ de BikeErg o remo en Z2 (RPE 2–3).', '🔵 Z2', 'CARRERA', 'Vatios o ritmo medio y FC'],
  M59: ['Agarre · dedicado (SS)', 8, 'Dead hang lastrado 3 × 10–15″ + farmer pesado 3 × 30 m + extensores con banda 2 × 20 · al final de la sesión, sin fallo en el cierre de dedos.', '🟢 Calidad', 'EXTRA', 'Segundos, kg y metros de cada serie']
};
var DS_HSPU_REPS_ = { W17: 21, W15: 24, W16: 20, W31: 18, OP1: 12 };   // reps EXTRA tipo por bloque cuando el texto no trae cifras
var DS_FATIGA_ = /^(W31|M49|M48|M01|C0\d|M54|M55)$/, DS_FINAL_ = /^(M59|M69|M75)$/;
var DS_ACC_MAX_ = 3, DS_OBJETIVOS_ = {   // objetivos 2027 (RX consolidado) y 2028 (Elite) · BIBLIA §1 y entrada 29/11; la marca actual sale de APP · MARCAS
  'S-JERK': { mov: 'SPLIT JERK', o27: 125, o28: 135 }, 'S-SNATCH': { mov: 'SNATCH', o27: 110, o28: 118 },
  'S-PINO': { cfg: 'hsw_metros_fatiga', o27: 40, o28: 60 }, 'S-DUWB': { cfg: 'test_duwb_seg', o27: 360, o28: 300, menor: true },
  'S-SANDBAG': {}, 'S-CUERDA': {}, 'S-C2B': {}, 'S-PISTOL': {}, 'S-OHSCG': {}
};

function dsActiva_() { var v = ''; try { v = String(leerConfig_().dosis_activa || '').trim(); } catch (e) {} return !/^(NO|FALSE|0|OFF)$/i.test(v); }
function dsNum_(v, d) { var n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return isNaN(n) ? d : n; }
/** Catálogo efectivo: los valores de la hoja MOTOR · DOSIS (si existe) mandan sobre los de código. */
function dsCatalogo_() {
  var hoja = {}; try { var sh = motorLibro_().getSheetByName(HOJAS.DOSIS); if (sh && sh.getLastRow() > 1) listarHoja_(HOJAS.DOSIS).forEach(function (r) { hoja[String(r.ID).trim()] = r; }); } catch (e) {}
  return DOSIS_BASE_.map(function (b) {
    var r = hoja[b.id], o = Object.assign({}, b);
    if (r) {
      o.min = dsNum_(r['MÍNIMO'], b.min); o.opt = dsNum_(r['ÓPTIMO'], b.opt); o.tope = dsNum_(r.TOPE, b.tope); o.umb = dsNum_(r.UMBRAL, b.umb || 0);
      if (String(r['CÓDIGOS'] || '').trim()) o.cods = String(r['CÓDIGOS']).trim();
      if (String(r['ACCESORIOS (pool)'] || '').trim()) o.acc = String(r['ACCESORIOS (pool)']).trim();
      if (/^(Semana|Mes)$/.test(String(r.PERIODO || '').trim())) o.per = String(r.PERIODO).trim();
      o.activa = !/^NO$/i.test(String(r.ACTIVA || '').trim());
    } else o.activa = true;
    o.codsL = codigosDe_(o.cods); o.accL = codigosDe_(o.acc || '');
    return o;
  }).filter(function (o) { return o.activa; });
}

// ---------- 2 · lectura de una fila del plan ----------
var DS_EXCL_ = /OCULTO|NO HACER|CANCELADO|SUSTITUIDO|SIN HUECO|^PROPUESTA/;
function dsEsFab_(r) { return norm(r.ORIGEN) === 'FABRIK'; }
function dsFatiga_(r) { var t = norm((r['TÍTULO'] || '') + ' ' + String(r.CONTENIDO || '').slice(0, 80)); return fbEsMetcon_(r) || /INTERFERENCE|INTERFERENCIA/.test(t); }
/** Repeticiones de un movimiento en un texto: series × reps por bloque; las versiones escaladas (INT, SCL, ADAPTACIONES) no cuentan; «OPCIÓN INDIVIDUAL» cuenta la mayor. */
function dsReps_(lineas, re, no) {
  var segs = [[]], fuera = false;
  lineas.forEach(function (l) {
    var t = String(l || '').trim();
    if (/^(ADAPTACI|ADAPTATION|INT\s*:|SCL\s*:|SCALED|ESCALAD)/.test(t)) { fuera = true; return; }
    if (/^OPCI[OÓ]N INDIVIDUAL|^INDIVIDUAL/.test(t)) { fuera = false; segs.push([]); return; }
    if (!fuera) segs[segs.length - 1].push(t);
  });
  var mejor = { reps: 0, est: false, n: 0 };
  segs.forEach(function (L) {
    var mult = 1, tot = 0, est = false, n = 0;
    L.forEach(function (t) {
      if (/^[A-Z](\.\d)?\s*·|^METCON|^PARTNER|^INTO|^REST\b|^DESCANSO/.test(t)) mult = 1;
      var m = t.match(/^(\d+)\s*(SETS|ROUNDS|RONDAS|SERIES|RDS)\b/) || t.match(/\bX\s*(\d+)\s*(SETS|SERIES)\b/) || t.match(/^(\d+)\s*SETS? OF/);
      if (m) { mult = +m[1]; return; }
      if (!re.test(t) || (no && no.test(t))) return;
      n++;
      var xy = t.match(/^(\d+)\s*[X×]\s*(\d+)/), uno = t.match(/^(\d+)\b/);
      if (xy) tot += (+xy[1]) * (+xy[2]);
      else if (uno) tot += (+uno[1]) * mult;
      else if (/\bMAX\b/.test(t)) { tot += 5 * mult; est = true; }
    });
    if (tot > mejor.reps) mejor = { reps: tot, est: est, n: n };
  });
  return mejor;
}
/** Series de un movimiento (para la fuerza de componentes: «4x2 WEIGHTED STRICT PULL UPS» = 4 series). */
function dsSeries_(lineas, re) {
  var mult = 1, n = 0;
  lineas.forEach(function (t) {
    if (/^[A-Z](\.\d)?\s*·|^METCON/.test(t)) mult = 1;
    var m = t.match(/^(\d+)\s*(SETS|ROUNDS|SERIES)\b/) || t.match(/\bX\s*(\d+)\s*(SETS|SERIES)\b/); if (m) { mult = +m[1]; return; }
    if (!re.test(t)) return;
    var xy = t.match(/^(\d+)\s*[X×]\s*\d+/); n += xy ? +xy[1] : mult;
  });
  return n;
}
var DS_RE_ = {
  hspu: /HSPU|HANDSTAND PUSH/, hspuEstr: /STRICT|ESTRICT|DEFICIT|DÉFICIT|NEGATIV|TEMPO/, kip: /KIPPING|KIP\b/,
  rmu: /RING MUSCLE|\bRMU\b|RING\/BAR MUSCLE|MUSCLE[- ]?UPS? \(RING|TRANSICI|TRANSITION/, rmuComp: /WEIGHTED (STRICT )?PULL|STRICT PULL[- ]?UP|RING DIPS?|FALSE GRIP|DOMINADAS? LASTRAD|FONDOS?.*ANILLAS/,
  z2: /ZONA 2|ZONE 2|\bZ2\b|AEROBIC|CONVERSACIONAL/, erg: /SKI|ROW|BIKE|ERG|REMO|ASS/, du: /DOUBLE UNDER|\bDUS?\b/, wb: /WALL ?BALL|THRUSTER/, wbx: /WALL ?BALL/, thr: /THRUSTER/, bur: /BURPEE/
};
/** Valor que aporta UNA fila del plan a un componente: { v (en la unidad del componente), conf, nota }. */
function dsValorFila_(D, r) {
  var cods = codigosDe_(r['CÓDIGOS']), fab = dsEsFab_(r), tiene = cods.some(function (c) { return D.codsL.indexOf(c) >= 0; });
  var min = dsNum_(r.MIN, 0), txt = norm((r['TÍTULO'] || '') + '\n' + (r.CONTENIDO || ''));
  var L = fab ? [norm(r['TÍTULO'] || '')].concat(fbLineasUtiles_(r.CONTENIDO)) : String(txt).split('\n');
  var fat = dsFatiga_(r), out = function (v, nota, conf) { return { v: v, nota: nota || '', conf: conf == null ? 1 : conf }; };
  if (fab && /PARA LA CLASE/.test(norm(String(r.CONTENIDO || '').slice(0, 60)))) return out(0);
  switch (D.medida) {
    case 'z2':
      if (fab) return out(0);
      if (!tiene) return out(0);
      if (cods.some(function (c) { return /^(W04|R02|R03)$/.test(c); })) { var z = 0; (norm(r.CONTENIDO || '').match(/(\d+)\s*[′']\s*(DE\s*)?Z2/g) || []).forEach(function (x) { z += parseInt(x, 10); }); return out(z, z ? 'solo los minutos de Z2 de la sesión de calidad' : ''); }
      return out(min);
    case 'larga': return out(!fab && tiene && min > D.umb ? 1 : 0);
    case 'erg':
      if (!fab) return out(tiene ? min : 0);
      if (DS_RE_.z2.test(txt) && DS_RE_.erg.test(txt)) { var mm = (txt.match(/(\d+)\s*['′]/g) || []).map(function (x) { return parseInt(x, 10); }).filter(function (x) { return x >= 10 && x <= 60; }); return out(mm.length ? Math.max.apply(null, mm) : 0, 'metcon Z2 de Fabrik con ergómetro'); }
      return out(0);
    case 'codigo':
      if (fab) { var fc = codigosDe_(D.fabCods || ''); return out(cods.some(function (c) { return fc.indexOf(c) >= 0; }) ? 1 : 0, 'metcon de Fabrik con protocolo P'); }
      return out(tiene ? 1 : 0);
    case 'hspuEst':
      if (!fab) { if (!tiene) return out(0); var re0 = dsReps_(L, DS_RE_.hspu); return out(1, re0.reps ? re0.reps + ' reps' : ''); }
      if (fat) return out(0, 'HSPU en metcon o interferencia: es fatiga, no calidad');
      var rs = dsReps_(L.filter(function (l) { return DS_RE_.hspuEstr.test(l) || !DS_RE_.kip.test(l); }), DS_RE_.hspu, DS_RE_.kip);
      return out(Math.min(1, rs.reps * (rs.est ? 0.7 : 1) / D.umb), rs.reps + ' HSPU estrictas' + (rs.est ? ' (estimadas)' : ''), rs.est ? 0.7 : 1);
    case 'hspuFat':
      if (!fab) { if (tiene) return out(1); var p = cods.map(function (c) { return (D.parcial || {})[c] || 0; }).reduce(function (a, b) { return Math.max(a, b); }, 0); return out(p && DS_RE_.kip.test(txt) ? p : 0, p ? 'kipping técnico sin interferencia' : ''); }
      if (!fat) return out(0);
      var rf = dsReps_(L, DS_RE_.hspu);
      return out(Math.min(1, rf.reps * (rf.est ? 0.7 : 1) / D.umb), rf.reps + ' HSPU en fatiga' + (rf.est ? ' (estimadas: «MAX» sin cifra cuenta a medias)' : ''), rf.est ? 0.7 : 1);
    case 'rmuTec':
      if (!fab) return out(tiene ? 1 : 0);
      if (fat) return out(0);
      var rt = dsReps_(L, DS_RE_.rmu); return out(Math.min(1, rt.reps / D.umb), rt.reps + ' RMU/transiciones en fresco');
    case 'rmuComp':
      if (!fab) { if (tiene) return out(1); var pc = cods.map(function (c) { return (D.parcial || {})[c] || 0; }).reduce(function (a, b) { return Math.max(a, b); }, 0); return out(pc, pc ? 'complemento sin lastre' : ''); }
      if (fat) return out(0);
      var sc = dsSeries_(L, DS_RE_.rmuComp); return out(Math.min(1, sc / D.umb), sc + ' series de dominada o fondo lastrados');
    case 'rmuFat':
      if (!fab) return out(tiene ? 1 : 0);
      if (!fat) return out(0);
      var rr = dsReps_(L, DS_RE_.rmu); return out(Math.min(1, rr.reps / D.umb), rr.reps + ' RMU en fatiga');
    case 'pct':
      if (!fab) { if (tiene) return out(1); var pp = cods.map(function (c) { return (D.parcial || {})[c] || 0; }).reduce(function (a, b) { return Math.max(a, b); }, 0); return out(pp, pp ? 'progresión de fuerza que transfiere' : ''); }
      if (fat) return out(0);
      var reM = new RegExp(D.re), noM = D.no ? new RegExp(D.no) : null, dentro = false, top = 0;
      L.forEach(function (l) {
        if (/^[A-Z](\.\d)?\s*·/.test(l)) dentro = reM.test(l) && !(noM && noM.test(l));
        if ((dentro || (reM.test(l) && !(noM && noM.test(l)))) ) (l.match(/(\d{2,3})\s*(?:\/\s*\d{2,3}\s*)?%/g) || []).forEach(function (x) { var mx = (x.match(/\d{2,3}/g) || []).map(Number); top = Math.max.apply(null, [top].concat(mx.filter(function (k) { return k <= 110; }))); });
      });
      return out(top >= D.umb ? 1 : 0, top ? 'hasta el ' + top + ' %' : '');
    case 'agarre':   // dosis dedicada (la carga de agarre de C2B, RMU, DL… se mide aparte: agrCargaFila_)
      if (!fab) return out(tiene || /AGARRE/.test(norm(r['TÍTULO'] || '')) ? 1 : 0, tiene ? 'bloque de agarre' : '');
      if (fat) return out(0);
      return out(L.some(function (l) { return /DEAD ?HANG|PLATE PINCH|TOWEL HANG|FARMER|FALSE GRIP HANG|COLGADO/.test(l); }) ? 1 : 0, 'agarre dedicado en un bloque de Fabrik');
    case 'lumbar':   // v0.49.2 · dosis dedicada (la carga lumbar de peso muerto, haltero, GHD… se mide aparte: lumCargaFila_)
      if (!fab) return out(tiene || /LOW BACK|LUMBAR/.test(norm(r['TÍTULO'] || '')) ? 1 : 0, tiene ? 'bloque de low back' : '');
      if (fat) return out(0);
      return out(L.some(function (l) { return /BACK EXTENSION|HIP EXTENSION|REVERSE HYPER|GOOD ?MORNING|PALLOF|DEAD BUG|SIDE PLANK|PLANCHA LATERAL|SUITCASE|BIRD DOG|AB WHEEL|ROLLOUT/.test(l); }) ? 1 : 0, 'trabajo de columna dedicado en un bloque de Fabrik');
    case 'ffat':   // v0.51 · fuerza en fatiga (SS): solo cuenta el bloque dedicado; los metcons de Fabrik son carga, no dosis
      if (!fab) return out(tiene || /FUERZA EN FATIGA/.test(norm(r['TÍTULO'] || '')) ? 1 : 0, tiene ? 'bloque de fuerza en fatiga' : '');
      return out(0);
    case 'fca':   // v0.51 · flexores de cadera + abductores (SS): solo cuenta el bloque dedicado
      if (!fab) return out(tiene || /FLEXORES DE CADERA \+ ABDUCTORES/.test(norm(r['TÍTULO'] || '')) ? 1 : 0, tiene ? 'bloque de flexores y abductores' : '');
      return out(0);
    case 'duwb':
      if (!fab) return out(tiene ? 1 : 0);
      var n4 = [DS_RE_.du, DS_RE_.wbx, DS_RE_.thr, DS_RE_.bur].filter(function (re) { return re.test(txt); }).length;   // v0.49.8 · combinación DU · WB · thruster · burpee
      return out(fat && n4 >= 2 ? 1 : 0, 'metcon con ' + n4 + ' de 4 (DU, WB, thruster, burpee)');
    default:   // presente
      if (!fab) return out(tiene || new RegExp(D.re || '^$').test(txt) && D.tier === 'A' ? 1 : 0);
      var ok = L.some(function (l) { return new RegExp(D.re).test(l); });
      return out(ok ? (fat ? (D.enMetcon == null ? 1 : D.enMetcon) : 1) : 0, ok && fat ? 'dentro de un metcon' : '');
  }
}
/** Filas vivas de un periodo (sin estados excluidos, sin warm-up ni la clase que preparas). */
function dsFilas_(plan, desde, hasta, excluir) {
  return plan.filter(function (r) { var d = celdaIso_(r.FECHA); return d && d >= desde && d <= hasta && !DS_EXCL_.test(String(r.ESTADO || '')) && !/^(MOVILIDAD|CLASE)$/.test(norm(r.ORIGEN).trim()) && !(excluir && excluir(r)); });
}
/** v0.45 · un solo mapa de «hecho» (registro + regla de Pablo 07/12: lo programado de un día pasado cuenta como hecho). Ver 32_hecho_implicito.gs. */
function dsHechoMapa_(reg) { return hiMapa_(reg); }
/** Cobertura de cada componente en una semana. opts: { filas (ya filtradas), reg, cat, mesFilas } */
function dsCobertura_(lunes, plan, reg, opts) {
  opts = opts || {};
  var fin = sumarDias(lunes, 6), cat = opts.cat || dsCatalogo_(), H = dsHechoMapa_(reg), rampa = 1;
  try { rampa = opRampa_(sumarDias(lunes, 3), ['deporte']); } catch (e) {}
  var filasSem = opts.filas || dsFilas_(plan, lunes, fin, opts.excluir);
  var per = periodoMes_(lunes), filasMes = null, fracMes = 1;
  return cat.map(function (D) {
    var mes = D.per === 'Mes', filas = filasSem;
    if (mes) {
      if (!filasMes) filasMes = (opts.mesFilas || dsFilas_(plan, per.desde, fin, opts.excluir));
      filas = filasMes; var tot = Math.max(1, Math.round((Date.parse(per.hasta) - Date.parse(per.desde)) / 6048e5)), hechas = Math.max(1, Math.round((Date.parse(fin) - Date.parse(per.desde)) / 6048e5));
      fracMes = Math.min(1, hechas / tot);
    }
    var esMin = D.medida === 'z2' || D.medida === 'erg', esSuma = esMin || !!D.suma, expo = {}, prog = 0, hecho = 0, fab = 0, fuentes = [];
    filas.forEach(function (r) {
      var x = dsValorFila_(D, r); if (!x.v) return;
      var f = hiValor_(r, H), vh = esMin && H.mr[r.ID] && f ? Math.min(H.mr[r.ID], x.v * 1.5) : x.v * f, esF = dsEsFab_(r);
      if (esSuma) { prog += x.v; hecho += vh; if (esF) fab += x.v; }
      else { var k = celdaIso_(r.FECHA) + '|' + (norm(r.TURNO) === 'AM' ? 'AM' : 'PM'), e = expo[k] || (expo[k] = { p: 0, h: 0, f: 0 }); e.p = Math.max(e.p, x.v); e.h = Math.max(e.h, vh); if (esF) e.f = Math.max(e.f, x.v); }
      fuentes.push({ id: r.ID, iso: celdaIso_(r.FECHA), turno: norm(r.TURNO) === 'AM' ? 'AM' : 'PM', titulo: r['TÍTULO'] || r.BLOQUE || '', origen: esF ? 'FABRIK' : norm(r.ORIGEN), v: Math.round(x.v * 100) / 100, nota: x.nota, estado: r.ESTADO, hecho: f, implicito: f > 0 && !H.ex[r.ID] });
    });
    if (!esSuma) Object.keys(expo).forEach(function (k) { prog += expo[k].p; hecho += expo[k].h; fab += expo[k].f; });
    var minimo = D.min * (mes ? fracMes : 1) * (D.tier === 'SS' ? rampa : 1), r1 = function (v) { return minimo > 0 ? Math.min(1, v / minimo) : 1; };
    return { id: D.id, tier: D.tier, est: D.est, comp: D.comp, per: D.per, ud: D.ud, min: Math.round(minimo * 100) / 100, minBase: D.min, opt: D.opt, tope: D.tope, intens: D.intens, fuente: D.fuente,
      prog: Math.round(prog * 100) / 100, hecho: Math.round(hecho * 100) / 100, fab: Math.round(fab * 100) / 100, pProg: r1(prog), pHecho: r1(hecho), pFab: r1(fab), fuentes: fuentes, D: D };
  });
}
/** Resumen por tier y pilar + semáforo (verde = dosis completa y progresa respecto a la semana anterior; ámbar = parcial o sin progresión; rojo = <50 %). */
function dsResumen_(cob, prev, lunes, ciclos) {
  var hoy = hoyIso_(), cerrada = sumarDias(lunes, 6) < hoy, pv = {}; (prev || []).forEach(function (c) { pv[c.id] = c; });
  var conCiclo = {}; (ciclos || []).forEach(function (x) { conCiclo[x.comp] = 1; });
  cob.forEach(function (c) {
    var base = cerrada || c.hecho > 0 ? 'hecho' : 'prog', p = base === 'hecho' ? c.pHecho : c.pProg, ant = pv[c.id] ? pv[c.id].hecho : null, raw = c[base];
    c.progresa = ant == null ? null : raw > ant || (c.opt && raw >= c.opt) || !!conCiclo[c.id];
    c.semaforo = p < 0.5 ? 'rojo' : p >= 1 && c.progresa !== false ? 'verde' : 'ambar';
    c.base = base; c.ant = ant;
  });
  var media = function (l, k) { return l.length ? l.reduce(function (a, x) { return a + x[k]; }, 0) / l.length : 0; };
  var tier = function (t) {
    var L = cob.filter(function (c) { return c.tier === t; }), pil = {}, orden = [];
    L.forEach(function (c) { if (!pil[c.est]) { pil[c.est] = []; orden.push(c.est); } pil[c.est].push(c); });
    var pilares = orden.map(function (k) { var l = pil[k]; return { est: k, prog: media(l, 'pProg'), hecho: media(l, 'pHecho'), comps: l,
      semaforo: l.some(function (c) { return c.semaforo === 'rojo'; }) ? 'rojo' : l.every(function (c) { return c.semaforo === 'verde'; }) ? 'verde' : 'ambar' }; });
    return { prog: media(pilares, 'prog'), hecho: media(pilares, 'hecho'), pilares: pilares };
  };
  return { ss: tier('SS'), s: tier('S'), a: tier('A') };
}
/** Contador de HSPU EXTRA de la semana (todo lo que no es Fabrik: estricto, negativos, kipping). Tope APP · CONFIG › hspu_extra_tope (70). */
function dsHspuTope_() { return dsNum_((function () { try { return leerConfig_().hspu_extra_tope; } catch (e) { return ''; } })(), 70) || 70; }
function dsHspuReps_(r) {
  if (dsEsFab_(r) || DS_EXCL_.test(String(r.ESTADO || ''))) return 0;
  var cods = codigosDe_(r['CÓDIGOS']), hs = cods.filter(function (c) { return DS_HSPU_REPS_[c]; });
  var t = String(r.CONTENIDO || '').toUpperCase().replace(/[–—]/g, '-'), n = 0;
  if (!hs.length && !/HSPU|HANDSTAND PUSH/.test(t)) return 0;
  t.split('\n').forEach(function (l) {
    l.split(/\s\+\s|·|;/).forEach(function (pz) {   // «déficit 4–5 × 3 + negativos 3 × 2 + tríceps 2 × 15»: solo las piezas de HSPU
      if (!/HSPU|HANDSTAND PUSH|NEGATIV/.test(pz) || /PUSHDOWN|TATE|TR[IÍ]CEPS/.test(pz)) return;
      var re = /(\d+)(?:\s*-\s*(\d+))?\s*[X×]\s*(\d+)(?:\s*-\s*(\d+))?/g, a;
      while ((a = re.exec(pz))) n += (+(a[2] || a[1])) * (+(a[4] || a[3]));
    });
  });
  if (!n) n = hs.reduce(function (a, c) { return a + DS_HSPU_REPS_[c]; }, 0);
  return n;
}
function dsHspuSemana_(filas) { return filas.reduce(function (a, r) { return a + dsHspuReps_(r); }, 0); }
/** Bloques intensos añadidos (ley 2): calidad de carrera y P1–P4 que no son de Fabrik, uno por día y turno.
 *  El integrado que va en el hueco del metcon de la clase (MB8 · R04) no se añade: sustituye al metcon de Fabrik (ley 2). */
function dsIntensos_(filas) {
  var k = {}; filas.forEach(function (r) { if (dsEsFab_(r)) return; var c = codigosDe_(r['CÓDIGOS']);
    if (!c.some(function (x) { return /^(W04|R01|R04|R02|R03)$/.test(x); })) return;
    if (!c.some(function (x) { return /^(W04|R02|R03)$/.test(x); }) && /INTEGRADO/.test(norm((r['TÍTULO'] || '') + ' ' + String(r.CONTENIDO || '').slice(0, 400)))) return;
    k[celdaIso_(r.FECHA) + '|' + r.TURNO] = 1; });
  return Object.keys(k).length;
}
/** Recorta HSPU EXTRA por encima del tope: primero los kipping en fatiga (BIBLIA 29/11), luego el kipping técnico; nunca lo que deja la dosis SS por debajo del 100 %. */
var DS_RECORTE_HSPU_ = ['W31', 'W16', 'W15', 'OP1', 'W17'];
function dsQuitarCodigo_(o, c) {
  var cs = codigosDe_(o['CÓDIGOS']); if (cs.indexOf(c) < 0) return null;
  var antes = { c: o['CÓDIGOS'], t: o.CONTENIDO, m: o.MIN };
  var resto = cs.filter(function (x) { return x !== c; }), nom = norm(((MB_FALLBACK_[c] || [])[0]) || c);
  var partes = String(o.CONTENIDO || '').split(/\n\n(?=[A-J]\) )/), quedan = partes.filter(function (pz, i) { return i === 0 || !(/^[A-J]\) /.test(pz) && norm(pz.split('\n')[0]).indexOf(nom.slice(0, 12)) >= 0); });
  if (!resto.length || !resto.some(function (x) { return x !== 'W10' && x !== 'W33'; }) && /^(W31|W15|W16|W17|OP1)$/.test(c) && cs.length <= 2) return { quitar: true, antes: antes };
  o['CÓDIGOS'] = resto.join('|'); o.CONTENIDO = quedan.join('\n\n') + (quedan.length === partes.length ? '\n\n(Sin ' + ((MB_FALLBACK_[c] || [])[0] || c) + ' esta semana: tope de HSPU EXTRA.)' : '');
  o.MIN = Math.max(6, dsNum_(o.MIN, 10) - Math.round(((MB_FALLBACK_[c] || [])[1] || 8) * 0.6));
  return { quitar: false, antes: antes };
}
function dsRecortarHspu_(E, tope, filasDe, cobDe, out) {
  var hspu = dsHspuSemana_(filasDe()), vueltas = 0;
  DS_RECORTE_HSPU_.forEach(function (c) {
    var lista = E.nuevos.filter(function (o) { return codigosDe_(o['CÓDIGOS']).indexOf(c) >= 0 && o.ESTADO !== 'SIN HUECO'; });
    lista.forEach(function (o) {
      if (hspu <= tope || vueltas++ > 20) return;
      var r0 = dsHspuReps_(o), x = dsQuitarCodigo_(o, c); if (!x) return;
      var ix = E.nuevos.indexOf(o); if (x.quitar) E.nuevos.splice(ix, 1);
      var bien = cobDe().filter(function (k) { return k.est === 'HSPU' && k.tier === 'SS'; }).every(function (k) { return k.pProg >= 1; });
      if (!bien) { if (x.quitar) E.nuevos.splice(ix, 0, o); o['CÓDIGOS'] = x.antes.c; o.CONTENIDO = x.antes.t; o.MIN = x.antes.m; return; }   // dejaría la dosis SS corta: se queda
      var h1 = dsHspuSemana_(filasDe()); out.recortes.push(c + ' de «' + o['TÍTULO'] + '» ' + diaDe_(celdaIso_(o.FECHA)).slice(0, 3).toLowerCase() + ' (−' + (hspu - h1 || r0) + ')'); hspu = h1;
    });
  });
  return hspu;
}

// ---------- 3 · % de la semana y del mes (para la app, APP · RESUMEN, INICIO y el correo) ----------
function dsSemana_(lunes, plan, reg) {
  plan = plan || listar_(HOJAS.PLAN); reg = reg || listar_(HOJAS.REGISTRO);
  var cat = dsCatalogo_(), cob = dsCobertura_(lunes, plan, reg, { cat: cat }), prev = dsCobertura_(sumarDias(lunes, -7), plan, reg, { cat: cat });
  var ciclos = []; try { ciclos = csFilas_(true).filter(function (r) { return r.ESTADO === 'Activa' && celdaIso_(r.INICIO) <= lunes && celdaIso_(r['SE COMPLETA']) >= lunes; }).map(function (r) { return { comp: r['CÓDIGO'] }; }); } catch (e) {}
  var R = dsResumen_(cob, prev, lunes, ciclos), F = dsFilas_(plan, lunes, sumarDias(lunes, 6));
  R.lunes = lunes; R.hspuExtra = dsHspuSemana_(F); R.hspuTope = dsHspuTope_(); R.intensos = dsIntensos_(F);
  R.componentes = cob.map(function (c) { var o = Object.assign({}, c); delete o.D; return o; });
  R.faltan = cob.filter(function (c) { return c.tier === 'SS' && c.pProg < 1; }).map(function (c) { return c.est + ' · ' + c.comp; });
  return R;
}
/** Ciclos S que tocan el mes: avance programado y hecho (semanas con sesión o «Fabrik manda»). */
function dsCiclosMes_(per, reg, plan) {
  var filas = []; try { filas = csFilas_(true); } catch (e) {}
  var H = dsHechoMapa_(reg), hoy = hoyIso_(), n = 0, p = 0, h = 0, porId = {};
  (plan || []).forEach(function (r) { porId[r.ID] = r; });
  filas.forEach(function (r) {
    var ini = celdaIso_(r.INICIO), w = parseInt(r.SEMANAS, 10) || 3; if (!ini || r.ESTADO === 'Cancelada') return;
    for (var k = 0; k < w; k++) {
      var l = sumarDias(ini, 7 * k); if (l < lunesDe_(per.desde) || l > per.hasta) continue;
      n++; var s = String(r['S' + (k + 1)] || ''), id = (s.match(/ID ([\w-]+)/) || [])[1];
      if (/^(Plan|Fabrik manda|Fuerza base manda)/.test(s)) p++;
      if (id && (H.ex[id] || porId[id])) h += porId[id] ? hiValor_(porId[id], H) : H.h[id]; else if (/^(Fabrik manda|Fuerza base manda)/.test(s) && sumarDias(l, 6) < hoy) h++;
    }
  });
  return n ? { n: n, prog: p / n, hecho: h / n } : null;
}
/** Tendencia de KPIs del mes (APP · MARCAS): 1 si alguna marca SS/S mejora, 0 si empeora, null sin datos. */
var DS_KPI_MOV_ = /^(SNATCH|SPLIT JERK|CLEAN|CLEAN & JERK|FRONT SQUAT|PUSH PRESS|STRICT PRESS|HSPU|STRICT HSPU|RMU|RING MUSCLE UP|2 ?KM|10 ?KM|HSW)/;
function dsKpiMes_(per) {
  var M = []; try { M = listar_(HOJAS.MARCAS); } catch (e) { return null; }
  var mejor = 0, peor = 0, ultimas = {};
  M.slice().sort(function (a, b) { return (celdaIso_(a.FECHA) || '') < (celdaIso_(b.FECHA) || '') ? -1 : 1; }).forEach(function (r) {
    var k = normMov_(r.MOVIMIENTO), d = celdaIso_(r.FECHA), v = dsNum_(r.VALOR, 0); if (!DS_KPI_MOV_.test(k) || !d || !v) return;
    var menos = /TIEMPO|MIN|SEG/.test(norm(r.UNIDAD + ' ' + r.TIPO)) || /KM$/.test(k);
    if (d >= per.desde && d <= per.hasta && ultimas[k] != null) { if (menos ? v < ultimas[k] : v > ultimas[k]) mejor++; else if (menos ? v > ultimas[k] : v < ultimas[k]) peor++; }
    ultimas[k] = v;
  });
  return mejor || peor ? { v: mejor >= peor ? 1 : 0, mejor: mejor, peor: peor } : null;
}
/** Mes = 60 % media del % SS semanal + 25 % avance de los ciclos S + 15 % tendencia de KPIs (lo que no tenga datos se reparte). */
function dsMes_(iso, plan, reg) {
  plan = plan || listar_(HOJAS.PLAN); reg = reg || listar_(HOJAS.REGISTRO);
  var per = periodoMes_(iso), l = lunesDe_(per.desde), hasta = lunesDe_(iso), sem = [], cat = dsCatalogo_();
  if (l < per.desde) l = sumarDias(l, 7);
  for (; l <= hasta && l <= per.hasta; l = sumarDias(l, 7)) { var R = dsResumen_(dsCobertura_(l, plan, reg, { cat: cat }), null, l); sem.push({ lunes: l, prog: R.ss.prog, hecho: R.ss.hecho }); }
  var media = function (k) { return sem.length ? sem.reduce(function (a, x) { return a + x[k]; }, 0) / sem.length : 0; };
  var C = dsCiclosMes_(per, reg, plan), K = dsKpiMes_(per), partes = [{ w: 0.6, p: media('prog'), h: media('hecho'), n: 'SS semanal' }];
  if (C) partes.push({ w: 0.25, p: C.prog, h: C.hecho, n: 'ciclos S' });
  if (K) partes.push({ w: 0.15, p: K.v, h: K.v, n: 'KPIs' });
  var W = partes.reduce(function (a, x) { return a + x.w; }, 0), suma = function (k) { return partes.reduce(function (a, x) { return a + x.w * x[k]; }, 0) / W; };
  return { etiqueta: per.etiqueta, desde: per.desde, hasta: per.hasta, prog: suma('p'), hecho: suma('h'), semanas: sem, ciclos: C, kpi: K, partes: partes.map(function (x) { return { n: x.n, peso: Math.round(x.w / W * 100), prog: x.p, hecho: x.h }; }) };
}
// El % antiguo se retira: semana y mes de metasDe_ pasan a ser el % SS y el mes por dosis (la app, APP · RESUMEN, el histórico y el correo lo leen de aquí).
var metasDeSinV38_ = metasDeSin_;
metasDeSin_ = function (iso) {
  var r = metasDeSinV38_(iso);
  if (!dsActiva_()) return r;
  try {
    iso = isoOk_(iso) || hoyIso_();
    var plan = listar_(HOJAS.PLAN), reg = listar_(HOJAS.REGISTRO), S = dsSemana_(lunesDe_(iso), plan, reg), M = dsMes_(iso, plan, reg);
    r.dosis = { semana: S, mes: M };
    r.semana.pctProg = S.ss.prog; r.semana.pctReal = S.ss.hecho; r.semana.porDosis = true;
    r.mes.pctProg = M.prog; r.mes.pctReal = M.hecho; r.mes.porDosis = true;
  } catch (e) { Logger.log('Dosis: ' + e); }
  return r;
};
/** Texto corto del % SS para resúmenes («% SS 95 % · Motor 100 · HSPU 85 · RMU 100»). */
function dsTexto_(S, base) {
  base = base || 'prog'; var p = function (v) { return Math.round(v * 100); };
  return '% SS ' + p(S.ss[base]) + ' % (' + S.ss.pilares.map(function (x) { return x.est + ' ' + p(x[base]); }).join(' · ') + ') · S ' + p(S.s[base]) + ' % · A ' + p(S.a[base]) + ' %';
}

// ---------- 4 · prioridad por carencia y feedback ----------
var DS_FB_NEG_ = /COST|DUR[OA]|MAL\b|FALL|NO SAL|DIFIC|PESAD|SUFR|ROMP|SINGLES?\b|ME MAT|NO PUDE|FLOJ|LIMITA/;
/** Feedback de Pablo sobre un estímulo en los últimos 28 días: registro (RPE ≥8,5, «No salió», notas), reglas aprendidas y deathnote. */
function dsFeedback_(D, lunes, plan, reg) {
  var desde = sumarDias(lunes, -28), ids = {}, f = 0, notas = [], re = new RegExp(D.re || D.est.toUpperCase().replace(/[^A-Z ]/g, ''));
  plan.forEach(function (r) { var d = celdaIso_(r.FECHA); if (d >= desde && d < lunes && (codigosDe_(r['CÓDIGOS']).some(function (c) { return D.codsL.indexOf(c) >= 0; }) || re.test(norm(r['TÍTULO'])))) ids[r.ID] = r; });
  (reg || []).forEach(function (x) {
    if (!ids[x.ID_PLAN]) return; var t = norm((x.NOTAS || '') + ' ' + (x.FEEDBACK || '') + ' ' + (x.RESULTADO || ''));
    if (dsNum_(x.RPE, 0) >= 8.5 || /NO SALIO|A MEDIAS/.test(t) || DS_FB_NEG_.test(t)) { f += 0.25; notas.push(String(x.FECHA).slice(0, 5) + ' ' + String(x.NOTAS || x.FEEDBACK || x.RESULTADO || ('RPE ' + x.RPE)).slice(0, 50)); }
  });
  [[HOJAS.APR_REG, ['TEXTO', 'SUJETO', 'VALOR']], [HOJAS.APR_DN, ['RESPUESTA', 'COMENTARIO', 'BLOQUE']]].forEach(function (h) {
    try { listar_(h[0]).forEach(function (r) { if (r.ACTIVA === 'No') return; var t = norm(h[1].map(function (k) { return r[k] || ''; }).join(' ')); if ((re.test(t) || D.codsL.some(function (c) { return t.indexOf(c) >= 0; })) && DS_FB_NEG_.test(t)) { f += 0.15; notas.push(h[0].split('·')[1].trim().toLowerCase() + ': ' + t.slice(0, 50)); } }); } catch (e) {}
  });
  return { f: Math.min(1, f), notas: notas.slice(0, 3) };
}
/** Distancia al objetivo 2027 (0,2–1). Sin marca, 0,5. */
function dsDistancia_(id, vig, cfg) {
  var O = DS_OBJETIVOS_[id]; if (!O || (!O.mov && !O.cfg)) return { d: 0.5, txt: 'sin objetivo medible: 0,5' };
  var act = O.mov ? (vig[normMov_(O.mov)] || {}).kg : dsNum_(cfg[O.cfg], 0);
  if (!act) return { d: 0.5, txt: 'sin marca (' + (O.mov || O.cfg) + '): 0,5' };
  var gap = O.menor ? (act - O.o27) / act : (O.o27 - act) / O.o27, d = Math.max(0.2, Math.min(1, gap * 5));
  return { d: Math.round(d * 100) / 100, txt: act + ' → ' + O.o27 + ' (2027) / ' + O.o28 + ' (2028)' };
}
/** Días desde la última exposición real (dosis) antes del lunes. */
function dsDiasSin_(D, lunes, plan) {
  var desde = sumarDias(lunes, -35), ult = '';
  dsFilas_(plan, desde, sumarDias(lunes, -1)).forEach(function (r) { var x = dsValorFila_(D, r); if (x.v >= 0.5) { var d = celdaIso_(r.FECHA); if (d > ult) ult = d; } });
  return { dias: ult ? Math.round((Date.parse(lunes) - Date.parse(ult)) / 864e5) : 35, ult: ult };
}
function dsPrioridad_(D, lunes, plan, reg, vig, cfg, cobSem) {
  var dist = dsDistancia_(D.id, vig, cfg), sin = dsDiasSin_(D, lunes, plan), fb = dsFeedback_(D, lunes, plan, reg), peso = D.tier === 'SS' ? 3 : D.tier === 'S' ? 2 : 1;
  var fabCubre = cobSem && cobSem.pFab >= 1, p = dist.d * peso * (1 + Math.min(sin.dias, 28) / 14) * (1 + fb.f) * (fabCubre ? 0.5 : 1);
  return { id: D.id, est: D.est, p: Math.round(p * 100) / 100, dist: dist, dias: sin.dias, ult: sin.ult, fb: fb, fabCubre: fabCubre,
    txt: 'distancia ' + String(dist.d).replace('.', ',') + ' (' + dist.txt + ') × tier ' + D.tier + ' × ' + sin.dias + ' días sin estímulo' + (fb.f ? ' × feedback +' + Math.round(fb.f * 100) + ' % (' + fb.notas.join('; ') + ')' : '') + (fabCubre ? ' × 0,5 (Fabrik ya lo cubre esta semana)' : '') };
}

// ---------- 5 · ciclos S (progresiones solapadas de 2–3 semanas, patrón de 22_fuerza_base) ----------
// familia: no se juntan dos del mismo grupo (se complementan) · op: permisos que pide (modo operación) · s: contenido S1–S3 (una variable sube) · kpi: cierre
var CICLOS_S_ = [
  { id: 'S-JERK', n: 'Jerk', fam: 'haltero', c: 'W23|M68', min: 12, op: ['ejercicio_intenso'], var: 'carga en la recepción (estable)', kpi: 'Split jerk a ≥85 % con recepción estable en vídeo (% de recepciones limpias) y RPE del top set',
    s: ['Tall jerk 4 × 2 @50–60 % del jerk con pausa 2″ en la recepción + jerk balance 3 × 2 · split isométrico 2 × 20″ por pierna.', 'Split jerk 5 × 1 @80 % con pausa 2″ en recepción + jerk balance 3 × 2 (más carga que la S1).', 'Split jerk 3 × 1 @85–88 % con pausa 2″ · corta si la recepción se mueve (KPI).'],
    ciencia: 'Técnica: el fallo del jerk está en la entrada y la recepción, no en el empuje (push press ≈ 91 % del jerk). Fisiología: una sola variable (carga en recepción) para medir el cambio. Everett / Catalyst.' },
  { id: 'S-SNATCH', n: 'Snatch', fam: 'haltero', c: 'W20|M50', min: 12, op: ['ejercicio_intenso'], var: 'carga del snatch balance', kpi: 'Snatch balance con recepción estable (kg) y % de reps válidas',
    s: ['Snatch balance 3 × 2 @75 % del snatch con pausa 2″ abajo + hold OH 3 × 5″.', 'Snatch balance 4 × 2 @82 % + hold OH 3 × 5″.', 'Snatch balance 3 × 1 @88 % + hold OH 2 × 5″ (KPI).'],
    ciencia: 'Técnica: recepción estable antes que carga (BIBLIA §4.2). Fisiología: estabilidad OH en el rango del squat snatch.' },
  { id: 'S-PINO', n: 'Pino · HSW', fam: 'invertido', c: 'W32|W33', min: 12, op: ['inversiones'], var: 'metros sin caída', kpi: '40 m de HSW en tramos de 10 m (≤1′ cada uno) · aciertos de pirueta por lado',
    s: ['HSW 6 × 10 m + hold libre 3 × 30″ · fresco.', 'HSW 5 × 15 m + pirueta 3 + 3 por lado.', 'Test propio: 40 m en tramos de 10 m (≤1′ cada uno) + piruetas (KPI).'],
    ciencia: 'Técnica: alternar semanas de más metros y más skill (BIBLIA §4.4). Fisiología: control escapular y equilibrio en fresco.' },
  { id: 'S-DUWB', n: 'DU · WB · thruster · burpee', fam: 'metabolico', c: 'C01|M64', min: 12, op: ['ejercicio_intenso', 'impacto_carrera'], var: 'reps por tanda sin romper con la misma calidad', kpi: 'En WOD: 100 DU + 30 WB + 15 thrusters 42,5 kg + 15 burpees over bar sin romper tandas (2027) · 120 DU + 50 WB + 30 thrusters 42,5 + 20 burpees (2028)',
    s: ['4 × (30 DU + 12 WB + 6 burpees over bar) / 1′ · RPE 7, tandas fijas y transiciones rápidas.', '4 × (40 DU + 8 thrusters 42,5 kg + 8 burpees over bar) / 1′ · misma calidad, sin romper las tandas.', 'KPI: 3 rondas por tiempo de 50 DU + 15 WB + 10 thrusters 42,5 kg + 10 burpees over bar; anota tandas rotas de cada movimiento.'],
    ciencia: 'Fisiología: la combinación de los 4 (Pablo 10/12: «rompedores») junta salto, empuje de pierna-hombro y suelo: aire, antebrazo y gemelo a la vez. Una sola variable sube cada vez. Rodilla: DU suaves y aterrizaje blando; dolor >3/10 corta.' },
  { id: 'S-SANDBAG', n: 'Sandbag', fam: 'metabolico', c: 'M57', min: 10, op: ['ejercicio_intenso'], var: 'reps touch and go con control', kpi: 'En WOD: 10 sandbag al hombro touch and go con 70 kg (2027) · con 90 kg (2028); lumbar a 24–48 h ≤3/10',
    s: ['Sandbag al hombro 5 × 3 alternando hombros, carga que permita colocar con control (≈60–70 kg) · 90″.', 'EMOM 8′: 4 sandbag al hombro touch and go (70 kg) · alternando hombros.', 'KPI: 10 cal bike + 10 sandbag al hombro touch and go con 70 kg, sin dejar el saco quieto en el suelo.'],
    ciencia: 'Biología: lumbar por respuesta a 24–48 h; no juntar con DL o trineo pesados en 48 h (BIBLIA §4.3).' },
  { id: 'S-CUERDA', n: 'Cuerda', fam: 'tiron', c: 'M36|M37', min: 8, op: ['ejercicio_intenso'], anillas: true, var: 'legless completos sin agotarse', kpi: 'En WOD: 2 legless + 3 rope climbs con J-hook (2027) · 5 legless + 3 J-hook (2028)',
    s: ['J-hook 5 × 1 con bajada controlada + 3 negativas legless.', 'Legless 4 × 1 (2 completos + 2 hasta media cuerda) + 3 J-hook rápidos.', 'KPI: tras 12 cal, 2 legless + 3 J-hook seguidos sin agotarte (tiempo total).'],
    ciencia: 'Técnica: J-hook primero; legless nunca agotado (BIBLIA §4.7).' },
  { id: 'S-C2B', n: 'C2B', fam: 'tiron', c: 'M01', min: 12, op: ['ejercicio_intenso'], fat: true, var: 'reps sin romper en fatiga (descanso entre tandas 6–8″)',
    kpi: '2027: 2 × 20 C2B con 6–8″ de descanso tras metcon · 2028: 2 × 30 (registra reps por tanda y descanso real)',
    s: ['Base estricta: 1 × 5 C2B estrictos (tempo controlado) al inicio. Luego 4 × (10 cal bike/remo RPE 8 + 6–8 C2B UB) / 2′30″: acumula 20–30 C2B en fatiga de WOD, tandas fijas.',
        '3 × (12 cal bike/remo RPE 8 + 10–15 C2B UB) / 3′: series de 10–15 sin romper en fatiga · corta si el kip se rompe.',
        'Tras 12–15 cal RPE 8: 2 × 15–20 C2B con 6–8″ de descanso entre tandas (sube hasta 2 × 20–30 cuando salga) · KPI: reps por tanda y descanso real.'],
    ciencia: 'Técnica: kip corto y cadera alta; en fatiga se mantiene la tanda fija antes de subir. Fisiología: resistencia de dorsal y agarre con pulsaciones altas (especificidad del WOD: llegar a la barra con 6–8″ de pausa). Una sola variable (reps sin romper con la misma pausa). Biología: tendón de hombro y codo: no la víspera de BMU, RMU o tirón pesado.' },
  { id: 'S-PISTOL', n: 'Pistol squat', fam: 'pierna', c: 'M19', min: 11, op: ['ejercicio_intenso'], pierna: true, var: 'asistencia/contrapeso', kpi: '10+10 sin contrapeso, en rango completo y sin molestia de rodilla',
    s: ['Pistol a cajón 4 × 5+5 por pierna con bajada de 3″ (cajón a la altura que permita rango sin dolor).', 'Pistol con contrapeso ligero 4 × 5+5 por pierna (disco o KB al pecho; menos asistencia que la S1).', 'Pistol libre 3 × máx. de calidad por pierna, sin rebote (KPI: 10+10 sin contrapeso).'],
    ciencia: 'Fisiología: fuerza excéntrica de cuádriceps y control de cadera y tobillo en rango completo. Una sola variable (asistencia o contrapeso) para medir el avance. Regla de rodilla/cintilla: a cajón mientras moleste; dolor >3/10 corta la serie. No la víspera de la calidad de carrera.' },
  { id: 'S-OHSCG', n: 'OHS agarre cerrado', fam: 'haltero', c: 'M74', min: 10, op: ['ejercicio_moderado'], var: 'rango → carga (primero profundidad y agarre, luego kg)', kpi: 'OHS agarre cerrado 3 × 3 con pausa 2″ en rango completo; 2027 al 50 % del snatch, 2028 al 60–65 %',
    s: ['Posición: OHS agarre cerrado con PVC o barra vacía 4 × 5, bajada 3″ + pausa 2″ abajo (talones elevados si hace falta para el rango) + Sots press 3 × 5 ligero. Registra: anchura de agarre y profundidad.', 'Rango sin ayudas: barra vacía 4 × 3 con pausa 3″, zapatilla plana y agarre más cerrado que la S1 + press tras nuca agarre cerrado 3 × 5. Si la S1 salió limpia: +5–10 kg.', 'Carga: complejo press tras nuca + 2 OHS agarre cerrado 5 × (1+2) con pausa 2″, +5 kg sobre la S2 si el rango se mantiene (KPI: carga a 3 × 3 con pausa).'],
    ciencia: 'Técnica: el agarre cerrado exige más extensión torácica, rotación escapular hacia arriba y control del tronco que el de snatch: transfiere a la recepción del snatch y del jerk y al OH con KB/DB (Catalyst). Fisiología: fuerza isométrica de la espalda alta y del hombro en rango final. Una sola variable: primero rango (profundidad, agarre), después carga. Biología: hombro derecho y lumbar; dolor >3/10 o pinzamiento corta; no el mismo día que HSPU/HSW en volumen.' }
];
var CS_POR_ = {}; CICLOS_S_.forEach(function (x) { CS_POR_[x.id] = x; });
function csFilas_(sim) { try { if (sim && !motorLibro_().getSheetByName(HOJAS.CICLOS_S)) return []; hojaMotorUso_(HOJAS.CICLOS_S); return listarHoja_(HOJAS.CICLOS_S); } catch (e) { return []; } }
function csDesde_() { var v = ''; try { v = celdaIso_(leerConfig_().ciclos_s_desde); } catch (e) {} return v || '2026-12-07'; }
function csMax_(OP) { var v = 0; try { v = parseInt(leerConfig_().ciclos_s_max, 10); } catch (e) {} return v >= 2 && v <= 3 ? v : (OP && OP.enModo ? 2 : 3); }
/** Pseudo-ejercicio para reutilizar la colocación de la fuerza base (fbHueco_ / fbColocar_). */
function csE_(x) { return { c: codigosDe_(x.c)[0], n: x.n, min: x.min, op: x.op, anillas: !!x.anillas, pierna: !!x.pierna, bisagra: !!x.bisagra, cerca: x.cerca, comp: { min: 6 } }; }
/** ini (opcional) = lunes en que empezó el ciclo: los ciclos con énfasis rotatorio (x.sDe, p. ej. potencia) lo usan para elegir el énfasis. */
function csContenido_(x, k, n, ini) { var kk = n === 2 && k === 1 ? 2 : k, s = x.sDe ? x.sDe(kk, ini) : x.s[kk]; return 'CICLO S · ' + x.n.toUpperCase() + ' · S' + (k + 1) + ' de ' + n + ' (variable: ' + x.var + ')\n\n' + s + '\n\nKPI de cierre: ' + x.kpi + '\nRegistra: cargas, reps, calidad (0–10) y cómo lo notaste'; }

/** v0.49 · ciclos «al inicio de la sesión, en fresco» (potencia): el bloque va el primero de su sesión (antes de fuerza, microbloques y la clase). */
function csAlInicio_(E, o) {
  var ords = (E.plan || []).concat(E.nuevos || []).filter(function (r) { return r !== o && celdaIso_(r.FECHA) === celdaIso_(o.FECHA) && r.TURNO === o.TURNO && !DS_EXCL_.test(String(r.ESTADO || '')); }).map(function (r) { return ordenNum_(r.ORDEN); }).filter(function (v) { return !isNaN(v); });
  if (ords.length) o.ORDEN = Math.round((Math.min.apply(null, ords) - 0.2) * 100) / 100;
  o['POR QUÉ (cursiva)'] = String(o['POR QUÉ (cursiva)'] || '') + ' Al inicio de la sesión, en fresco (reps bajas y recuperación completa).';
}

// ---------- 6 · generador: lo llama generarExtras_ tras la fuerza base (y «Revisar dosis» con la semana ya hecha) ----------
/** Componente para un código: catálogo de estímulos (mbComp_) o los de este módulo. */
function dsComp_(c, cat) {
  var x = null; try { x = mbComp_(c, cat || {}); } catch (e) {}
  if (x && x.contenido) return x;
  var f = DS_COMP_[c]; if (!f) return x;
  return { cods: [c === 'M30C' ? 'M30' : c], nombre: f[0], contenido: f[2], min: f[1], intensidad: f[3], origen: f[4], registra: f[5], porque: '', ciencia: '', interf: '' };
}
function dsOpDe_(c) {
  try { if (OP_COD_.apoyo_cabeza.test(c)) return ['apoyo_cabeza']; if (OP_COD_.inversiones.test(c)) return ['inversiones']; if (OP_COD_.impacto_carrera.test(c)) return ['impacto_carrera']; } catch (e) {}
  return DS_FATIGA_.test(c) ? ['ejercicio_intenso'] : ['ejercicio_moderado'];
}
/** Coloca un código: dentro de un microbloque que lo admita (dosis corta) o en un bloque propio. v0.57: lo de fatiga solo en días duros de Fabrik (flujoExigentePermitido_). */
function dsPoner_(E, c, por, opts) {
  opts = opts || {};
  var comp = dsComp_(c, E.cat); if (!comp) return null;
  var ev = opts.evitar || {};
  if (DS_FINAL_.test(c)) opts.propio = true;   // al final de la sesión: nunca dentro de un microbloque de antes de la clase
  if (E.MBE && E.MBE.mb && !opts.propio) {
    var b = null; try { b = mbDestino_(E.MBE, comp.cods[0]); } catch (e) { b = null; }
    if (b && !(DS_FATIGA_.test(c) && !flujoExigentePermitido_(b.iso)) && !ev[b.iso]) {
      if (!b.recienCreado) mbAnadirComp_(b, comp, opts.etiqueta || 'dosis', !!opts.completo);
      b.o['POR QUÉ (cursiva)'] = por + ' ' + String(b.o['POR QUÉ (cursiva)'] || '');
      b.recienCreado = false; b.o._ds = true;
      return { o: b.o, iso: b.iso, dentro: b.mb };
    }
    if (b && b.recienCreado) { var ix = E.nuevos.indexOf(b.o); if (ix >= 0) E.nuevos.splice(ix, 1); E.MBE.mb.built.splice(E.MBE.mb.built.indexOf(b), 1); }   // el MB+ caía en un día prohibido
  }
  var e = { c: comp.cods[0], n: comp.nombre, min: comp.min, op: dsOpDe_(c), anillas: MATERIAL_.anillasCuerda.test(comp.cods[0]), pierna: false, comp: { min: comp.min, prep: false } };
  var perm = {}, dias = E.ctx.dias.map(function (d) { return d.iso; });
  dias.forEach(function (iso, i) { if ((!E.permitidos || E.permitidos[iso]) && !(DS_FATIGA_.test(c) && !flujoExigentePermitido_(iso)) && !ev[iso] && !(c === 'M69' && fbMetconPM_(E, iso))) perm[iso] = 1; });   // v0.49 · el agarre (M59) sí va tras el metcon: deciden su carga y sus reglas (agrHueco_)
  var E2 = Object.assign({}, E, { permitidos: perm }), h = null, run = MB_CARRERA_.test(comp.cods[0]);
  if (run) {   // carrera y ergo: solo mañanas (Endurance de mañana), con la puntuación clásica de huecos
    try { h = puntuarHuecos_(E.candDe({ 'TÍTULO': comp.nombre, CONTENIDO: comp.contenido, 'CÓDIGOS': comp.cods.join('|'), MIN: comp.min, ORIGEN: 'CARRERA' }), E.ctx).filter(function (x) { return x.turno === 'AM' && perm[x.iso]; })[0] || null; } catch (eR) { h = null; }
  } else if ((c === 'M59' || c === 'M75') && typeof agrHueco_ === 'function') h = agrHueco_(E, perm);
  else { try { h = fbHueco_(E2, e, opts.modo || 'comp', null, E.yaFB || []); } catch (eH) { h = null; } }
  if (!h) return null;
  var o = { ORIGEN: comp.origen || (MB_CARRERA_.test(comp.cods[0]) ? 'CARRERA' : 'EXTRA'), 'TÍTULO': (opts.titulo || 'DOSIS · ' + comp.nombre), CONTENIDO: (opts.cabecera ? opts.cabecera + '\n\n' : '') + comp.contenido + '\n\nRegistra: ' + (comp.registra || 'series, reps, kg y RPE'),
    INTENSIDAD: comp.intensidad || '🟢 Calidad', MIN: comp.min || 8, 'CÓDIGOS': comp.cods.join('|'), 'POR QUÉ (cursiva)': por, 'CIENCIA (técnica · fisiología · biología)': comp.ciencia || '', INTERFERENCIAS: comp.interf || '', CANTIDAD: '', _ds: true };
  if (run) { E.colocar(o, E.candDe(o), h); o.ORDEN = 12; } else fbColocar_(E, o, e, h);
  if (DS_FINAL_.test(c)) {   // agarre y tríceps: al final de la sesión (nunca antes de anillas, barra, cuerda o HSPU)
    var ords = E.plan.concat(E.nuevos).filter(function (r) { return r !== o && celdaIso_(r.FECHA) === h.iso && r.TURNO === o.TURNO && !DS_EXCL_.test(String(r.ESTADO || '')); }).map(function (r) { return ordenNum_(r.ORDEN); });
    if (ords.length) o.ORDEN = Math.round((Math.max.apply(null, ords) + 0.6) * 100) / 100;
    o['POR QUÉ (cursiva)'] = String(o['POR QUÉ (cursiva)']).replace(/antes de la clase \(la clase siempre lo último\);? ?/, '') + ((c === 'M59' || c === 'M75') ? ' Al final de la sesión (tras la clase si la hay).' : ' Al final de la sesión (día sin metcon de tarde).');
  }
  return { o: o, iso: h.iso, dentro: '' };
}
/** Pool de accesorios: metas archivadas (ÁMBITO = Pool) + MOTOR · POOL CARENCIAS. */
function dsPool_() {
  var c = {}; try { listar_(HOJAS.METAS).forEach(function (m) { if (m['ÁMBITO'] === 'Pool' && m.ACTIVA !== 'No') codigosDe_(m['CÓDIGOS']).forEach(function (k) { c[k] = m['ESTÍMULO'] || k; }); }); } catch (e) {}
  try { listarHoja_(HOJAS.POOL).forEach(function (r) { if (norm(r.ACTIVO).trim() !== 'NO') c[String(r['CÓDIGO']).trim()] = r.MOVIMIENTO; }); } catch (e) {}
  return c;
}
/** Elige el accesorio: del pool si está, con contenido, no presente esta semana y el que hace más tiempo que no sale. */
function dsElegirAcc_(lista, E, filas, usados) {
  var pool = dsPool_(), ult = {}, desde = sumarDias(E.lunes, -28), ya = {};
  (E.plan || []).forEach(function (r) { var d = celdaIso_(r.FECHA); if (d >= desde && d < E.lunes) codigosDe_(r['CÓDIGOS']).forEach(function (c) { if (!ult[c] || d > ult[c]) ult[c] = d; }); });
  filas.forEach(function (r) { codigosDe_(r['CÓDIGOS']).forEach(function (c) { ya[c] = 1; }); });
  return lista.filter(function (c) { return !ya[c] && !usados[c] && dsComp_(c, E.cat); }).sort(function (a, b) { return (pool[b] ? 1 : 0) - (pool[a] ? 1 : 0) || ((ult[a] || '') < (ult[b] || '') ? -1 : 1); })[0] || '';
}
/**
 * E = { lunes, ctx, colocar, candDe, nuevos, log, sim, permitidos, OP, MBE, plan, EXC, cat, esAuto, yaFB }.
 * Devuelve { ss, s, a, anadidos[], accesorios[], ciclos{}, hspu, intensos, cobertura } (también en la simulación).
 */
function dosisSemana_(E) {
  var out = { anadidos: [], accesorios: [], ciclos: null, avisos: [], recortes: [] };
  if (!dsActiva_()) { E.log.push('Dosis: desactivada (APP · CONFIG › dosis_activa)'); return out; }
  if (E.EXC) { E.log.push('Dosis: semana sin requisito semanal (' + E.EXC + ')'); return out; }
  var lunes = E.lunes, fin = sumarDias(lunes, 6), cat = dsCatalogo_(), reg = []; try { reg = listar_(HOJAS.REGISTRO); } catch (e) {}
  var oc = {}; ((E.MBE && E.MBE.mb && E.MBE.mb.ocultos) || []).forEach(function (r) { oc[r.ID] = 1; });
  var filasDe = function () { return dsFilas_(E.plan, lunes, fin, function (r) { return (E.esAuto && E.sim && E.esAuto(r)) || oc[r.ID]; }).concat(E.nuevos.filter(function (o) { return o.ESTADO !== 'SIN HUECO' && celdaIso_(o.FECHA) >= lunes && celdaIso_(o.FECHA) <= fin; })); };
  var mesFilasDe = function () { var per = periodoMes_(lunes); return dsFilas_(E.plan, per.desde, sumarDias(lunes, -1)).concat(filasDe()); };
  var cobDe = function () { return dsCobertura_(lunes, E.plan, reg, { cat: cat, filas: filasDe(), mesFilas: mesFilasDe() }); };
  var cob = cobDe(), tope = dsHspuTope_(), hspu = dsHspuSemana_(filasDe()), intensos = dsIntensos_(filasDe()), usados = {};
  if (hspu > tope) { hspu = dsRecortarHspu_(E, tope, filasDe, cobDe, out); cob = cobDe(); }   // el contador manda también sobre los microbloques
  E.yaFB = E.yaFB || [];
  // 6.1 · SS al 100 %: bloque dedicado (o, si no cabe, accesorio del pool)
  cob.filter(function (c) { return c.tier === 'SS' && c.pProg < 1 && !c.D.propio; }).forEach(function (c) {   // propio (agarre): lo coloca agrRellenar_ con sus reglas
    var D = c.D, falta = c.min - c.prog, por = 'Dosis SS ' + c.est + ' · ' + c.comp + ': programado ' + c.prog + ' de ' + c.min + ' ' + c.ud + (c.prog && c.fab ? ' (Fabrik cuenta ' + c.fab + ', sin margen suficiente: ante la duda no cuenta del todo)' : '') + '. Mínimo: ' + D.intens + ' Fuente: ' + D.fuente;
    if (D.intenso && intensos >= 2) { out.avisos.push(c.est + ' · ' + c.comp + ': no se añade (ya hay 2 intensos añadidos, ley 2)'); return; }
    if ((D.medida === 'z2' || D.medida === 'erg')) {   // minutos: se alargan los bloques que ya hay; si no hay, uno nuevo
      var b = E.nuevos.filter(function (o) { return codigosDe_(o['CÓDIGOS']).some(function (k) { return D.codsL.indexOf(k) >= 0; }) && !codigosDe_(o['CÓDIGOS']).some(function (k) { return /^(W04|R0\d)$/.test(k); }); }).sort(function (a, b2) { return dsNum_(b2.MIN, 0) - dsNum_(a.MIN, 0); })[0];
      if (b) { var add = Math.ceil(falta); b.MIN = dsNum_(b.MIN, 0) + add; b.CONTENIDO = String(b.CONTENIDO || '') + '\n\n+ ' + add + '′ más en la misma zona (dosis mínima ' + c.min + '′ de ' + c.comp.toLowerCase() + ').'; b._ds = true; out.anadidos.push({ comp: c.id, como: '+' + add + '′ en «' + b['TÍTULO'] + '»' }); return; }
    }
    var cods = D.ded ? [D.ded] : [], hecho = null;
    if (/^HSPU/.test(c.id)) { var r0 = DS_HSPU_REPS_[D.ded] || 18; if (hspu + r0 > tope) { out.avisos.push('HSPU: el bloque dedicado (' + r0 + ' reps) pasaría el tope de ' + tope + ' EXTRA (' + hspu + ' ya programadas) → solo accesorio'); cods = []; } }
    var ev = {}; if (/^HSPU/.test(c.id)) filasDe().forEach(function (r) { if (/HSPU|HANDSTAND PUSH/.test(norm(r['TÍTULO'] + ' ' + String(r.CONTENIDO || '').slice(0, 300)))) { var d0 = celdaIso_(r.FECHA); ev[d0] = 1; ev[sumarDias(d0, 1)] = 1; ev[sumarDias(d0, -1)] = 1; } });   // ≥48 h entre días de HSPU (hombro)
    if (cods.length) hecho = dsPoner_(E, cods[0], por, { completo: true, evitar: ev, titulo: 'DOSIS SS · ' + c.est + ' · ' + c.comp, etiqueta: 'dosis SS ' + c.est + ' · ' + c.comp.toLowerCase() });
    if (hecho) { if (/^HSPU/.test(c.id)) hspu += DS_HSPU_REPS_[D.ded] || 18; if (D.intenso) intensos++; out.anadidos.push({ comp: c.id, como: 'bloque dedicado ' + cods[0] + ' → ' + diaDe_(hecho.iso).slice(0, 3).toLowerCase() + (hecho.dentro ? ' (dentro de ' + hecho.dentro + ')' : '') }); E.log.push('Dosis SS · ' + c.comp + ' → ' + diaDe_(hecho.iso).slice(0, 3).toLowerCase()); return; }
    var acc = dsElegirAcc_(D.accL, E, filasDe(), usados), ha = acc ? dsPoner_(E, acc, por + ' · No cabía el bloque dedicado: va al menos un accesorio del pool.', { etiqueta: 'accesorio del pool · ' + c.est }) : null;
    if (ha) { usados[acc] = 1; out.accesorios.push({ comp: c.id, codigo: acc, dia: diaDe_(ha.iso), por: 'SS sin dosis completa' }); }
    else out.avisos.push(c.est + ' · ' + c.comp + ': sin hueco para el bloque dedicado ni para un accesorio');
  });
  cob = cobDe();
  // 6.2 · ciclos S
  try { out.ciclos = csSemana_(E, cob, reg); } catch (eC) { Logger.log('Ciclos S: ' + eC); out.avisos.push('Ciclos S: ' + eC); }
  cob = cobDe();
  // 6.3 · accesorios del pool cuando Fabrik ya cubre el estímulo (complementan; máx. 3 por semana, 1 por estímulo, SS primero)
  var vig = {}, cfg = {}; try { vig = marcasVigentes_(listar_(HOJAS.MARCAS)); } catch (e) {} try { cfg = leerConfig_(); } catch (e) {}
  var csHecho = {}; ((out.ciclos || {}).sustituidas || []).forEach(function (x) { csHecho[x.id] = 1; if (x.accesorio) usados[x.accesorio] = 1; });
  var porEst = {}; cob.forEach(function (c) { if (c.tier === 'A' || !c.D.accL.length || c.pFab < 1 || csHecho[c.id]) return; var k = c.est; if (!porEst[k] || c.tier === 'SS') porEst[k] = c; });
  var cand = Object.keys(porEst).map(function (k) { var c = porEst[k]; return { c: c, pr: dsPrioridad_(c.D, lunes, E.plan, reg, vig, cfg, null) }; })
    .sort(function (a, b) { return (a.c.tier === 'SS' ? 0 : 1) - (b.c.tier === 'SS' ? 0 : 1) || b.pr.p - a.pr.p; });
  cand.forEach(function (x) {
    if (out.accesorios.length >= DS_ACC_MAX_) return;
    var c = x.c, acc = dsElegirAcc_(c.D.accL, E, filasDe(), usados); if (!acc) return;
    if (/^(M69|M53)$/.test(acc) && hspu >= tope) return;
    var h = dsPoner_(E, acc, 'Accesorio del pool para complementar ' + c.est + ': Fabrik ya cubre la dosis (' + c.comp.toLowerCase() + ', ' + c.fab + ' de ' + c.min + ' ' + c.ud + '). ' + x.pr.txt + '.', { etiqueta: 'accesorio del pool · Fabrik ya cubre ' + c.est });
    if (h) { usados[acc] = 1; out.accesorios.push({ comp: c.id, codigo: acc, dia: diaDe_(h.iso), dentro: h.dentro, por: 'Fabrik cubre ' + c.est }); }
  });
  var F = filasDe(); cob = cobDe(); hspu = dsHspuSemana_(F);
  if (hspu > tope) { hspu = dsRecortarHspu_(E, tope, filasDe, cobDe, out); F = filasDe(); cob = cobDe(); }
  if (out.recortes.length) E.log.push('HSPU EXTRA: recortado ' + out.recortes.join(', ') + ' (tope ' + tope + ')');
  if (hspu > tope) out.avisos.push('⚠ HSPU EXTRA ' + hspu + ' > ' + tope + ': recorta primero los kipping en fatiga');
  var R = dsResumen_(cob, null, lunes, out.ciclos ? (out.ciclos.activas || []).concat(out.ciclos.nuevas || []).map(function (x) { return { comp: x.id }; }) : []);
  out.ss = R.ss; out.s = R.s; out.a = R.a; out.hspu = hspu; out.hspuTope = tope; out.intensos = dsIntensos_(F);
  out.cobertura = cob.map(function (c) { return { id: c.id, tier: c.tier, est: c.est, comp: c.comp, min: c.min, prog: c.prog, fab: c.fab, pProg: c.pProg, fuentes: c.fuentes.map(function (f) { return f.iso.slice(5) + ' ' + f.origen + ' «' + f.titulo + '» ' + f.v + (f.nota ? ' (' + f.nota + ')' : ''); }) }; });
  E.log.push('Dosis · ' + dsTexto_(R) + ' · HSPU EXTRA ' + hspu + '/' + tope + (out.anadidos.length ? ' · añadido: ' + out.anadidos.map(function (x) { return x.comp; }).join(', ') : '') + (out.accesorios.length ? ' · accesorios: ' + out.accesorios.map(function (x) { return x.codigo; }).join(', ') : ''));
  out.avisos.forEach(function (a) { E.log.push(a); });
  return out;
}
/** Ciclos S de la semana: siguen los activos, cierran los terminados y arrancan los nuevos por prioridad (familias distintas). */
function csSemana_(E, cob, reg) {
  var lunes = E.lunes, out = { activas: [], nuevas: [], ranking: [], sustituidas: [] }, filas = csFilas_(E.sim), escribir = [], cobPor = {};
  cob.forEach(function (c) { cobPor[c.id] = c; });
  var vig = {}, cfg = {}; try { vig = marcasVigentes_(listar_(HOJAS.MARCAS)); } catch (e) {} try { cfg = leerConfig_(); } catch (e) {}
  var cat = dsCatalogo_(), catPor = {}; cat.forEach(function (D) { catPor[D.id] = D; });
  out.ranking = CICLOS_S_.filter(function (x) { return catPor[x.id]; }).map(function (x) { return dsPrioridad_(catPor[x.id], lunes, E.plan, reg, vig, cfg, cobPor[x.id]); }).sort(function (a, b) { return b.p - a.p; });
  if (lunes < csDesde_()) { E.log.push('Ciclos S: empiezan el ' + isoAFecha(csDesde_()) + ' (APP · CONFIG › ciclos_s_desde)'); return out; }
  var colocar = function (x, k, n, motivo) {
    var c = cobPor[x.id];
    if (c && c.pFab >= 1) {   // Fabrik manda: la semana cuenta y va un accesorio del pool que lo complementa
      var acc = dsElegirAcc_((catPor[x.id] || {}).accL || [], E, E.nuevos, {}), h = acc ? dsPoner_(E, acc, 'Ciclo S ' + x.n + ' · S' + (k + 1) + ': Fabrik manda (ya trae la dosis: ' + c.fuentes.filter(function (f) { return f.origen === 'FABRIK'; }).map(function (f) { return '«' + f.titulo + '» ' + isoAFecha(f.iso).slice(0, 5); }).join(', ') + '). Va un accesorio que lo complementa. ' + motivo, { etiqueta: 'ciclo S ' + x.n + ' · Fabrik manda' }) : null;
      out.sustituidas.push({ id: x.id, semana: k + 1, accesorio: acc, dia: h ? diaDe_(h.iso) : '' });
      return 'Fabrik manda · ' + isoAFecha(lunes).slice(0, 5) + (h ? ' · accesorio ' + acc + ' · ID ' + h.o.ID : '');
    }
    var G = null; try { if (typeof csGate_ === 'function') G = csGate_(E, x); } catch (eg) { G = null; }
    if (G && G.salta) { E.log.push('Ciclo S · ' + x.n + ': ' + G.salta); return G.salta + ' · ' + isoAFecha(lunes).slice(0, 5); }
    var cs = codigosDe_(x.c), host = E.nuevos.filter(function (o) { return o.ESTADO !== 'SIN HUECO' && celdaIso_(o.FECHA) >= lunes && celdaIso_(o.FECHA) <= sumarDias(lunes, 6) && codigosDe_(o['CÓDIGOS']).some(function (k) { return cs.indexOf(k) >= 0; }) && !/^CICLO S/.test(o['TÍTULO'] || ''); })[0];
    if (host) {   // ya hay un bloque tuyo con ese estímulo (microbloque): el ciclo va dentro, sin otra sesión
      host.CONTENIDO = String(host.CONTENIDO || '').replace(/\n\nRegistra:/, '\n\n+ ' + csContenido_(x, k, n, sumarDias(lunes, -7 * k)).replace(/\nRegistra:[^\n]*$/, '') + '\n\nRegistra:');
      if (!/\+ CICLO S/.test(host.CONTENIDO)) host.CONTENIDO += '\n\n+ ' + csContenido_(x, k, n, sumarDias(lunes, -7 * k));
      host['POR QUÉ (cursiva)'] = 'Ciclo S ' + x.n + ' · S' + (k + 1) + ' dentro de este bloque. ' + motivo + ' ' + String(host['POR QUÉ (cursiva)'] || '');
      host.MIN = dsNum_(host.MIN, 10) + Math.round(x.min * 0.5); host._ds = true;
      E.log.push('Ciclo S · ' + x.n + ' S' + (k + 1) + ' → dentro de «' + host['TÍTULO'] + '» ' + diaDe_(celdaIso_(host.FECHA)).slice(0, 3).toLowerCase());
      return 'Plan · ' + host.FECHA.slice(0, 5) + ' · dentro de «' + host['TÍTULO'] + '» · ID ' + host.ID;
    }
    var e = csE_(x), hh = null, perm = {};
    E.ctx.dias.forEach(function (d, i) { if ((!E.permitidos || E.permitidos[d.iso]) && !((x.fam === 'metabolico' || x.fat) && !flujoExigentePermitido_(d.iso)) && (!G || !G.perm || G.perm[d.iso])) perm[d.iso] = 1; });
    try { hh = fbHueco_(Object.assign({}, E, { permitidos: perm }), e, 'prog', null, E.yaFB || []); } catch (eh) { hh = null; }
    if (!hh) return 'Sin hueco · ' + isoAFecha(lunes).slice(0, 5);
    var o = { ORIGEN: x.fam === 'metabolico' || x.fam === 'fuerza' ? 'EXTRA' : 'TÉCNICA', 'TÍTULO': 'CICLO S · ' + x.n + ' · S' + (k + 1), CONTENIDO: csContenido_(x, k, n, sumarDias(lunes, -7 * k)), INTENSIDAD: x.fam === 'metabolico' || x.fat ? '🟠 Interferencia RPE 7' : x.fam === 'fuerza' ? '🟠 Fuerza · RPE 7–8,5' : '🟢 Técnico', MIN: x.min,
      'CÓDIGOS': x.c, 'POR QUÉ (cursiva)': motivo, 'CIENCIA (técnica · fisiología · biología)': x.ciencia, INTERFERENCIAS: '', CANTIDAD: '', _ds: true };
    fbColocar_(E, o, e, hh); E.yaFB.push({ iso: hh.iso, pierna: !!x.pierna }); if (x.inicio) csAlInicio_(E, o);
    E.log.push('Ciclo S · ' + x.n + ' S' + (k + 1) + ' → ' + hh.dia.slice(0, 3).toLowerCase());
    return 'Plan · ' + isoAFecha(hh.iso).slice(0, 5) + ' · ID ' + o.ID;
  };
  // activas / cerradas
  var activas = [];
  filas.forEach(function (row) {
    if (row.ESTADO !== 'Activa' || !celdaIso_(row.INICIO)) return;
    var w = Math.round((Date.parse(lunes) - Date.parse(celdaIso_(row.INICIO))) / 6048e5) + 1, n = parseInt(row.SEMANAS, 10) || 3, x = CS_POR_[row['CÓDIGO']];
    if (w > n) { if (!E.sim) escribir.push({ fila: row._fila, o: { ESTADO: 'Completada', ACTUALIZADO: ahora_() } }); row.ESTADO = 'Completada'; return; }
    if (w >= 1 && x) activas.push({ row: row, x: x, k: w - 1, n: n });
  });
  activas.forEach(function (a) {
    var st = 'ok'; try { st = fbOpSemana_(E.OP, csE_(a.x), lunes); } catch (e) {}
    if (st !== 'ok') { if (!E.sim) escribir.push({ fila: a.row._fila, o: { INICIO: isoAFecha(sumarDias(celdaIso_(a.row.INICIO), 7)), 'SE COMPLETA': isoAFecha(sumarDias(celdaIso_(a.row['SE COMPLETA']), 7)), ACTUALIZADO: ahora_() } }); E.log.push('Ciclo S · ' + a.x.n + ': en espera (modo operación)'); return; }
    var hecho = colocar(a.x, a.k, a.n, 'Semana ' + (a.k + 1) + ' de ' + a.n + ' del ciclo S que empezó el ' + isoAFecha(celdaIso_(a.row.INICIO)).slice(0, 5) + ' (' + (a.row.MOTIVO || '') + ').');
    out.activas.push({ id: a.x.id, n: a.x.n, semana: a.k + 1, de: a.n, hecho: hecho });
    if (!E.sim) { var u = { ACTUALIZADO: ahora_() }; u['S' + (a.k + 1)] = hecho; escribir.push({ fila: a.row._fila, o: u }); }
  });
  // nuevas: por prioridad, familias distintas, hasta el máximo
  var max = csMax_(E.OP), fams = activas.map(function (a) { return a.x.fam; }), hueco = max - activas.length;
  out.ranking.forEach(function (pr) {
    if (hueco <= 0) return; var x = CS_POR_[pr.id]; if (!x || fams.indexOf(x.fam) >= 0 || activas.some(function (a) { return a.x.id === x.id; })) return;
    if (x.fam === 'fuerza') { var G0 = null; try { G0 = csGate_(E, x); } catch (eg0) { G0 = null; } if (G0 && G0.salta) { E.log.push('Ciclo S · ' + x.n + ': no se abre (' + G0.salta + ')'); return; } }
    if (pr.fabCubre) return;   // Fabrik ya trae la dosis esta semana: no se abre ciclo (van accesorios del pool); se abrirá cuando Fabrik no la cubra
    var n = 0; for (var s = 0; s < 3; s++) { var st = 'ok'; try { st = fbOpSemana_(E.OP, csE_(x), sumarDias(lunes, 7 * s)); } catch (e) {} if (st === 'ok') n++; else break; }
    if (n < 2) { E.log.push('Ciclo S · ' + x.n + ': no caben 2 semanas antes del parón del modo operación'); return; }
    var motivo = 'Ciclo S nuevo (' + n + ' semanas, variable: ' + x.var + '). Prioridad ' + String(pr.p).replace('.', ',') + ': ' + pr.txt + '.';
    var hecho = colocar(x, 0, n, motivo + ' Semana 1 de ' + n + '.'); if (/^Sin hueco/.test(hecho)) return;
    var fila = { ID: 'cs' + lunes.replace(/-/g, '').slice(2) + x.id.slice(2, 5), 'ESTÍMULO': x.n, 'CÓDIGO': x.id, FAMILIA: x.fam, INICIO: isoAFecha(lunes), SEMANAS: String(n), VARIABLE: x.var,
      'SEMANA 1': csContenido_(x, 0, n, lunes), 'SEMANA 2': csContenido_(x, 1, n, lunes), 'SEMANA 3': n === 3 ? csContenido_(x, 2, n, lunes) : '—', S1: hecho, S2: '', S3: n === 3 ? '' : '—', 'KPI DE CIERRE': x.kpi, 'RESULTADO KPI': '',
      PRIORIDAD: String(pr.p).replace('.', ','), MOTIVO: motivo, ESTADO: 'Activa', 'SE COMPLETA': isoAFecha(sumarDias(lunes, 7 * n - 1)), ACTUALIZADO: ahora_() };
    out.nuevas.push({ id: x.id, n: x.n, semanas: n, motivo: motivo, hecho: hecho, fila: fila });
    fams.push(x.fam); hueco--; if (!E.sim) escribir.push({ nueva: fila });
  });
  if (!E.sim && escribir.length) {
    var ids = {}; filas.forEach(function (r) { ids[r.ID] = r; });
    escribir.forEach(function (w) { if (w.nueva) { if (ids[w.nueva.ID]) actualizarFila_(HOJAS.CICLOS_S, ids[w.nueva.ID]._fila, w.nueva); else anadirFila_(HOJAS.CICLOS_S, w.nueva); } else actualizarFila_(HOJAS.CICLOS_S, w.fila, w.o); });
  }
  return out;
}
/**
 * «Revisar dosis» de una semana ya programada (Pablo 30/11: se empieza ya, revisar y ajustar esta semana): no regenera los microbloques,
 * mide la dosis de lo que hay y propone (en BORRADOR) lo que falte. opts.simular = no escribe nada.
 */
function revisarDosisSemana_(lunes, opts) {
  opts = opts || {}; lunes = lunesDe_(lunes || hoyIso_());
  var sim = !!opts.simular, cat = catalogo_(), sello = 'auto ' + ahora_(), plan = listar_(HOJAS.PLAN), ctx = contextoSemana_(lunes, null, null), nuevos = [], log = [];
  var OP = null; try { OP = opSemana_(lunes); } catch (e) {}
  var colocar = function (o, cand, h) {
    var d = ctx.dias.filter(function (x) { return x.iso === h.iso; })[0];
    o.ID = nuevoId_(); o.FECHA = isoAFecha(h.iso); o['DÍA'] = h.dia; o.TURNO = h.turno; o.ORDEN = h.turno === 'AM' ? 12 : 80; o.ESTADO = 'BORRADOR'; o.GENERADO = sello; o.ACTUALIZADO = ahora_(); o.BLOQUE = o['TÍTULO'];
    o['POR QUÉ (cursiva)'] = [o['POR QUÉ (cursiva)'], 'Va el ' + h.dia.toLowerCase() + ' ' + h.turno + ': ' + ((h.motivos || []).join('; ') || 'mejor hueco disponible') + ((h.choques || []).length ? ' (a vigilar: ' + h.choques.join('; ') + ')' : '') + '.'].filter(Boolean).join(' ');
    if (d) { d.nExtraX = d.nExtraX || { AM: 0, PM: 0 }; d.minExtraX = d.minExtraX || { AM: 0, PM: 0 }; d.nExtraX[h.turno]++; d.minExtraX[h.turno] += cand.min || 8; d.min[h.turno] += cand.min || 8; d.codigos = d.codigos.concat(cand.codigos); }
    nuevos.push(o); return h;
  };
  var E = { lunes: lunes, ctx: ctx, colocar: colocar, candDe: function (o) { return candidatoDe_(o, cat); }, nuevos: nuevos, log: log, sim: sim, permitidos: null, OP: OP, MBE: null, plan: plan, EXC: (function () { try { return excepcionSemana_(lunes); } catch (e) { return ''; } })(), cat: cat, esAuto: null, yaFB: [] };
  var R = dosisSemana_(E);
  if (!sim && nuevos.length) bloqueo_(function () { nuevos.forEach(function (o) { delete o._ds; delete o._fbc; anadirFila_(HOJAS.PLAN, o); }); });
  if (!sim) MEMO = null;
  R.bloques = nuevos.map(function (o) { return { titulo: o['TÍTULO'], dia: o['DÍA'], turno: o.TURNO, orden: o.ORDEN, min: o.MIN, codigos: o['CÓDIGOS'], porque: o['POR QUÉ (cursiva)'], contenido: o.CONTENIDO }; });
  R.log = log; R.lunes = lunes;
  return R;
}

// ---------- 7 · modo operación por FECHAS + rampa 60 → 80 → 100 % (decisión 10) ----------
// Claves: op_fecha_deporte (volver al deporte), op_fecha_sudar (sudar), op_fecha_intensidad (intensidad). Opcionales: op_fecha_inversiones, op_fecha_apoyo_cabeza.
var OP_FECHA_CAT_ = { ejercicio_ligero: 'deporte', ejercicio_moderado: 'sudar', impacto_carrera: 'sudar', ejercicio_intenso: 'intensidad', inversiones: 'inversiones', apoyo_cabeza: 'apoyo_cabeza', gorra_sol: 'sudar', sauna_piscina: 'sudar' };
function opFechas_(c) {
  c = c || (function () { try { return leerConfig_(); } catch (e) { return {}; } })();
  var f = { deporte: celdaIso_(c.op_fecha_deporte) || '', sudar: celdaIso_(c.op_fecha_sudar) || '', intensidad: celdaIso_(c.op_fecha_intensidad) || '' };
  if (!f.deporte && !f.sudar && !f.intensidad) return null;
  f.sudar = f.sudar || f.intensidad; f.deporte = f.deporte || f.sudar;
  f.inversiones = celdaIso_(c.op_fecha_inversiones) || f.intensidad; f.apoyo_cabeza = celdaIso_(c.op_fecha_apoyo_cabeza) || f.inversiones;
  return f;
}
/** Factor de rampa de un día para unas categorías (la peor manda): antes de la fecha 0 · semana 1 = 0,6 · semana 2 = 0,8 · desde la 3 = 1. Sin fechas: 1. */
function opRampa_(iso, cats) {
  var F = opFechas_(); if (!F) return 1;
  return (cats || ['deporte']).reduce(function (m, k) {
    var d = F[k] || F[OP_FECHA_CAT_[k]]; if (!d) return m;
    var w = Math.floor((Date.parse(iso) - Date.parse(d)) / 6048e5), f = w < 0 ? 0 : w === 0 ? 0.6 : w === 1 ? 0.8 : 1;
    return Math.min(m, f);
  }, 1);
}
// Con fechas, cada permiso de la clínica es «sí desde esa fecha» (opSi_ compara el día); sin fechas, op_aut_* como siempre.
var opCfgV38_ = opCfg_;
opCfg_ = function () {
  var c = opCfgV38_(), F = null; try { F = opFechas_(); } catch (e) {}
  if (!F) return c;
  c.fechas = F;
  Object.keys(c.aut).forEach(function (k) { var d = F[OP_FECHA_CAT_[k]] || ''; if (d) c.aut[k] = { si: true, fecha: d, porFecha: true }; });
  return c;
};
// El ×2 de pino y HSPU empieza tras la rampa de 3 semanas; durante la rampa, la meta va al 60/80/100 %.
var ventanasIntensivoV38_ = ventanasIntensivo_;
ventanasIntensivo_ = function () {
  if (ventanasIntensivo_.c !== undefined) return ventanasIntensivo_.c;
  var o = ventanasIntensivoV38_(), F = null; try { F = opFechas_(); } catch (e) {}
  if (o && F) { o.rampa = F; o.pino = [sumarDias(F.inversiones, 21), sumarDias(F.inversiones, 41)]; o.hspu = [sumarDias(F.apoyo_cabeza, 21), sumarDias(F.apoyo_cabeza, 41)]; }
  return (ventanasIntensivo_.c = o);
};
var factorMetaV38_ = factorMeta_;
factorMeta_ = function (m, desde, ambito) {
  var v = ventanasIntensivo_();
  if (v && v.rampa && ambito !== 'Mes') {
    var cods = String(m['CÓDIGOS'] || m.codigos || ''), jue = sumarDias(desde, 3);
    var cat = INT_HSPU_.test(cods) ? 'apoyo_cabeza' : INT_PINO_.test(cods) ? 'inversiones' : /\b(W13|M30|M49)\b/.test(cods) ? 'intensidad' : '';
    if (cat && v.rampa[cat] && jue >= v.rampa[cat] && jue < sumarDias(v.rampa[cat], 21)) { var f = opRampa_(jue, [cat]); return { f: f, por: 'rampa de vuelta ' + Math.round(f * 100) + ' % (semana ' + (Math.floor((Date.parse(jue) - Date.parse(v.rampa[cat])) / 6048e5) + 1) + ' de 3 desde el ' + isoAFecha(v.rampa[cat]).slice(0, 5) + ')' }; }
  }
  return factorMetaV38_(m, desde, ambito);
};

// ---------- 8 · «configurar»: hojas, claves y archivo de las metas mensuales en el pool ----------
/** v0.49 · C2B y pistol squat pasan a S (decisión de Pablo 07/12): una fila en APP · CARENCIAS por estímulo si la pestaña ya tiene filas y ninguna lo enlaza (sin duplicar). */
var CARENCIAS_S49_ = [
  { est: 'C2B', carencia: 'C2B · reps sin romper en fatiga', hoy: '', o27: '2 × 20 C2B con 6–8″ de descanso tras metcon', o28: '2 × 30 C2B con 6–8″ tras metcon', corto: 'C2B', re: /C2B|CHEST TO BAR/i },
  { est: 'Pistol squat', carencia: 'Pistol squat · 10+10 sin contrapeso', hoy: 'A cajón mientras moleste la rodilla', o27: '10+10 pistols sin contrapeso y sin molestia', o28: '', corto: 'Pistol', re: /PISTOL/i },
  // v0.49 · Pablo 08/12: agarre pasa a SS y potencia (absorbe pliometría) a S
  { tier: 'SS', est: 'Agarre', carencia: 'Agarre · deja de cortar series en C2B/T2B/RMU/DL', hoy: '', o27: 'Colgado a 1 mano 20″ +10 kg · dead hang ≥120″ · farmer 2 × 32 kg 60 m; el agarre no corta series de WOD', o28: 'Colgado a 1 mano 30″ +10 kg', corto: 'Agarre', re: /AGARRE|GRIP/i },
  { tier: 'S', est: 'Potencia / explosividad', carencia: 'Potencia · vertical y rotacional', hoy: '', o27: 'CMJ, salto horizontal y lanzamiento rotacional por encima de tu marca de inicio (test cada 3 semanas)', o28: '', corto: 'Potencia', re: /POTENCIA|EXPLOSIV/i },
  { tier: 'SS', est: 'Low back', carencia: 'Low back y musculatura de la columna · estabilidad y transferencia de la fuerza', hoy: 'Línea base: Sorensen y plancha lateral en la S1', o27: 'Sorensen ≥150″ · back extension +20 kg × 10 · plancha lateral 90″/lado', o28: 'Sorensen ≥180″ · plancha lateral 120″/lado', corto: 'Low back', re: /LOW BACK|LUMBAR/i },
  // v0.49.1 · Pablo 09/12: OHS agarre cerrado (estabilidad OH, OH doble KB/DB y halterofilia)
  { tier: 'S', est: 'OHS agarre cerrado', carencia: 'Estabilidad OH · OHS agarre cerrado', hoy: 'Medir en la S1: anchura de agarre y profundidad', o27: 'OHS agarre cerrado 3 × 3 con pausa 2″ al 50 % del snatch, rango completo', o28: 'OHS agarre cerrado al 60–65 % del snatch', corto: 'OHS cerrado', re: /OHS|OVERHEAD SQUAT/i },
];
function sembrarCarenciasS49_() {
  focoHoja_(); var filas = listar_(HOJAS.CARENCIAS), n = 0;
  if (!filas.length) return '';   // pestaña vacía: el foco ya deriva una fila por estímulo del catálogo
  // v0.49 · la fila de pliometría (si la hay) pasa a enlazar con Potencia / explosividad (un solo estímulo)
  filas.forEach(function (r) {
    var L = String(r['ESTÍMULO'] || '').split('|').map(function (x) { return x.trim(); });
    if (L.indexOf('Pliometría') < 0) return;
    r['ESTÍMULO'] = L.map(function (x) { return x === 'Pliometría' ? 'Potencia / explosividad' : x; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; }).join('|');
    bloqueo_(function () { actualizarFila_(HOJAS.CARENCIAS, r._fila, { 'ESTÍMULO': r['ESTÍMULO'] }); }); n++;
  });
  CARENCIAS_S49_.forEach(function (c) {
    if (filas.some(function (r) { return String(r['ESTÍMULO'] || '').split('|').some(function (x) { return x.trim() === c.est; }) || c.re.test(String(r.CARENCIA || '')); })) return;
    var o = { ORDEN: String(filas.length + 1 + n), TIER: c.tier || 'S', CARENCIA: c.carencia, 'ESTÍMULO': c.est, MARCA: '', HOY: c.hoy, 'RX 2027': c.o27, 'ELITE 2028': c.o28, ACTIVA: 'Sí', CORTO: c.corto };
    bloqueo_(function () { anadirFila_(HOJAS.CARENCIAS, o); }); n++;
  });
  return n ? n + ' carencias nuevas o enlazadas en «' + HOJAS.CARENCIAS + '» (C2B / pistol / agarre / potencia)' : '';
}

function prepararDosis_() {
  var c = leerConfig_(), n = 0, msg = [];
  var def = function (k, v, nota) { if (c[k] === undefined) { ponerConfig_(k, v, nota); n++; } };
  def('dosis_activa', 'Sí', 'v0.39 · % y generador por dosis eficaz (SS > S > A). Sí/No');
  def('hspu_extra_tope', '70', 'Tope de HSPU EXTRA por semana (estricto, negativos y kipping fuera de Fabrik). El generador lo respeta');
  def('ciclos_s_desde', "'2026-12-07", 'Desde qué lunes arrancan los ciclos S (Pablo 30/11: esta semana solo la progresión de push press)');
  def('ciclos_s_max', '', 'Ciclos S a la vez (2 o 3). Vacío = 3, o 2 mientras dure el modo operación');
  def('op_fecha_deporte', '', 'Modo operación (decisión 10): fecha en que la clínica deja volver al deporte (yyyy-mm-dd). Desde ahí, rampa 60 → 80 → 100 %');
  def('op_fecha_sudar', '', 'Modo operación: fecha en que la clínica deja sudar (Z2, ergo, impacto). Rampa 60 → 80 → 100 %');
  def('op_fecha_intensidad', '', 'Modo operación: fecha en que la clínica deja la intensidad (Valsalva, metcons, pino y HSPU salvo otra fecha). Rampa 60 → 80 → 100 % antes del ×2');
  def('hsw_metros_fatiga', '', 'Tus metros de HSW en fatiga (tramos de 10 m). Se usa para la prioridad del ciclo S de pino');
  try { var sh = hojaMotorUso_(HOJAS.DOSIS), ya = {}; listarHoja_(HOJAS.DOSIS).forEach(function (r) { ya[r.ID] = 1; });
    var nuevas = DOSIS_BASE_.filter(function (b) { return !ya[b.id]; }).map(function (b, i) { return { ID: b.id, TIER: b.tier, 'ESTÍMULO': b.est, COMPONENTE: b.comp, PERIODO: b.per, UNIDAD: b.ud, 'MÍNIMO': String(b.min), 'ÓPTIMO': String(b.opt), TOPE: String(b.tope), UMBRAL: b.umb ? String(b.umb) : '',
      'INTENSIDAD MÍNIMA': b.intens, 'CÓDIGOS': b.cods, 'FABRIK CUENTA SI': b.fab, 'ACCESORIOS (pool)': b.acc || '', FUENTE: b.fuente, ACTIVA: 'Sí', ORDEN: String(DOSIS_BASE_.indexOf(b) + 1) }; });
    if (nuevas.length) bloqueo_(function () { nuevas.forEach(function (o) { anadirFila_(HOJAS.DOSIS, o); }); });
    msg.push(nuevas.length + ' dosis nuevas en «' + HOJAS.DOSIS + '»'); } catch (e) { msg.push('dosis: ' + e); }
  try { hojaMotorUso_(HOJAS.CICLOS_S); msg.push('pestaña «' + HOJAS.CICLOS_S + '» lista'); } catch (e) { msg.push('ciclos S: ' + e); }
  try { var sN = sembrarCarenciasS49_(); if (sN) msg.push(sN); } catch (e) { msg.push('carencias C2B/pistol: ' + e); }
  try { msg.push(archivarMetasMes_() + ' metas mensuales archivadas en el pool'); } catch (e) { msg.push('archivo: ' + e); }
  try { msg.push(poolSincronizar_().length + ' filas nuevas en «' + HOJAS.POOL + '»'); } catch (e) {}
  return n + ' claves nuevas en APP · CONFIG · ' + msg.join(' · ');
}
/** Las ~45 metas mensuales pasan al pool (ÁMBITO = Pool, nunca se borran). Una sola vez (APP · CONFIG › mig_v039). */
function archivarMetasMes_() {
  var c = leerConfig_(); if (c.mig_v039) return 0;
  var n = 0, hoy = isoAFecha(hoyIso_());
  listar_(HOJAS.METAS).forEach(function (m) {
    if (m['ÁMBITO'] !== 'Mes') return;
    actualizarFila_(HOJAS.METAS, m._fila, { 'ÁMBITO': 'Pool', NOTAS: 'POOL · archivada en v0.39 (' + hoy + '): pasa al pool de carencias (A y accesorios de S y SS). ' + String(m.NOTAS || '') }); n++;
  });
  MEMO = null; ponerConfig_('mig_v039', ahora_() + ' · ' + n + ' metas mensuales → pool', 'v0.39 · metas mensuales archivadas (ÁMBITO = Pool)');
  return n;
}
/** Para la app (Menú › Estímulos): % SS de la semana, S, A, componentes con su fuente y el mes. */
function dosisVista_(iso) {
  iso = isoOk_(iso) || hoyIso_();
  var plan = listar_(HOJAS.PLAN), reg = listar_(HOJAS.REGISTRO), S = dsSemana_(lunesDe_(iso), plan, reg), M = dsMes_(iso, plan, reg), C = [];
  try { C = csFilas_(true).filter(function (r) { return r.ESTADO === 'Activa'; }).map(function (r) { return { estimulo: r['ESTÍMULO'], inicio: celdaIso_(r.INICIO), semanas: r.SEMANAS, variable: r.VARIABLE, kpi: r['KPI DE CIERRE'], s: [r.S1, r.S2, r.S3] }; }); } catch (e) {}
  return { semana: S, mes: M, ciclos: C };
}
/** Bloque del correo semanal: % SS principal, pilares con semáforo, S y A, y la tabla de dosis con su fuente. */
function dsCorreoHtml_(DS, th, td, pct) {
  var S = DS.semana, M = DS.mes, sem = { verde: '🟢', ambar: '🟠', rojo: '🔴' }, caja = function (v, t) { return '<td style="padding:10px 14px;background:#fff3e6;border-radius:8px"><b style="font-size:20px">' + v + '</b><br>' + t + '</td><td width="10"></td>'; };
  var h = '<table style="border-collapse:collapse;margin-bottom:8px"><tr>' + caja(pct(S.ss.prog), '<b>% SS</b> programado · hecho ' + pct(S.ss.hecho)) + caja(pct(S.s.prog), 'S (secundario)') + caja(pct(S.a.prog), 'A (secundario)') +
    caja(pct(M.prog), esc_(M.etiqueta) + ' · hecho ' + pct(M.hecho)) + '</tr></table>' +
    '<p style="margin:0 0 12px;font-size:13px">' + S.ss.pilares.map(function (x) { return sem[x.semaforo] + ' <b>' + esc_(x.est) + '</b> ' + pct(x.prog); }).join(' · ') + ' · HSPU EXTRA ' + S.hspuExtra + '/' + S.hspuTope + ' · intensos añadidos ' + S.intensos + '/2</p>' +
    '<h3>Dosis de la semana</h3><table style="border-collapse:collapse;width:100%"><tr><th ' + th + '>Estímulo</th><th ' + th + '>Prog./mínimo</th><th ' + th + '>De dónde sale</th></tr>' +
    S.componentes.filter(function (c) { return c.tier !== 'A' || c.pProg < 1; }).map(function (c) { return '<tr><td ' + td + '>' + (sem[c.semaforo] || '') + ' ' + c.tier + ' · ' + esc_(c.est + ' · ' + c.comp) + '</td><td ' + td + '>' + c.prog + ' / ' + c.min + ' ' + esc_(c.ud) + ' (' + pct(c.pProg) + ')</td><td ' + td + '>' +
      (c.fuentes.length ? c.fuentes.map(function (f) { return '<b>' + diaDe_(f.iso).slice(0, 3) + ' ' + f.turno + '</b> · ' + esc_(f.titulo) + (f.origen === 'FABRIK' ? ' <span style="color:#888">(Fabrik)</span>' : '') + (f.nota ? ' <i style="color:#888">' + esc_(f.nota) + '</i>' : ''); }).join('<br>') : '<span style="color:#c33">sin dosis</span>') + '</td></tr>'; }).join('') + '</table>' +
    '<p style="font-size:12px;color:#555">Mes = ' + M.partes.map(function (x) { return esc_(x.n) + ' (' + x.peso + ' %) ' + pct(x.prog); }).join(' · ') + '.</p>';
  return h;
}
/** Filas de la pestaña INICIO (sección 2): tier, estímulo, componente, de dónde sale, estado. */
function dsInicioFilas_(S) {
  var sem = { verde: '🟢', ambar: '🟠', rojo: '🔴' }, out = [];
  S.componentes.forEach(function (c) {
    if (c.tier === 'A' && c.pProg >= 1) return;
    out.push({ t: c.tier, car: c.est, est: c.comp + ' (mín. ' + c.min + ' ' + c.ud + ')', dias: c.fuentes.map(function (f) { return DIAS_CORTO_[(new Date(f.iso + 'T12:00:00Z').getUTCDay() + 6) % 7] + ' ' + f.turno + (f.origen === 'FABRIK' ? ' (Fabrik)' : ''); }).filter(function (x, i, a) { return a.indexOf(x) === i; }).join(', ') || '—',
      est2: (sem[c.semaforo] || '') + ' ' + c.prog + '/' + c.min + ' · ' + Math.round(c.pProg * 100) + ' %', cubierta: c.pProg >= 1, orden: 0 });
  });
  return out;
}
