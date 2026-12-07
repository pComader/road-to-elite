// ===================== v0.37 · FUERZA BASE: PROGRESIÓN CÍCLICA 2027–2028 (BIBLIA §10, entrada del 29/11/2026) =====================
/*
 * 16 ejercicios base de fuerza (FB01–FB16). Al «Cargar extras» de una semana:
 *  1 · Detección: última exposición de cada ejercicio en APP · PLAN (Fabrik + extras, sin OCULTO / NO HACER / CANCELADO / SUSTITUIDO / SIN HUECO,
 *      sin calentamiento/activación de Fabrik, sin metcons ni bloques de fatiga, sin la CLASE que preparas para otros). Sin exposición en los
 *      10 días previos al lunes → candidato («sin tocar desde dd/mm»; se mira hasta 15 días y, si no hay, el histórico).
 *  2 · Presupuesto: como máximo 2 progresiones activas a la vez y 1 por patrón. Orden de prioridad = carencias de la BIBLIA
 *      (FS → push press → estricto → dominada lastrada → RMU estricto → …). No es un «intenso añadido» de la ley 2: es el bloque de fuerza
 *      máxima de 20–25′/semana (DN-27-14) y su tope de RPE es 8–9 solo en la semana de realización.
 *  3 · Progresión de 2–3 semanas (ondulante: acumulación → intensificación → realización) guardada en el libro Motor › «MOTOR · FUERZA BASE».
 *      Cada semana se coloca la sesión que toca (antes de la clase, nunca tras un metcon de tarde, no la víspera de calidad o larga,
 *      a ≥48 h de otro intenso siempre que se pueda). Ciclo siguiente: +2,5 % si la última realización salió a RPE ≤8; +5 % si ≤7.
 *  4 · Fabrik manda: si Fabrik trae ese ejercicio esa semana (bloques FABRIK de fuerza, no calentamiento ni metcon), la sesión se SUSTITUYE por su
 *      complemento sin fatiga ni interferencia y la progresión avanza contando la sesión de Fabrik.
 *  5 · Modo operación: cada ejercicio declara qué permisos de la clínica necesita (Valsalva/intenso, apoyo de cabeza…). Sin permiso, el sustituto
 *      permitido (sin Valsalva, cabeza por encima del corazón y sin apoyarla) y la progresión espera. Nada en la descarga previa ni en reposo.
 *  6 · APP · CONFIG › fuerza_base_activa (Sí/No) y fuerza_base_cintilla (Sí = pistols a cajón mientras la cintilla moleste).
 */
HOJAS.FUERZA_BASE = 'MOTOR · FUERZA BASE';
ESQ_BD_[HOJAS.FUERZA_BASE] = {
  cab: ['ID', 'CÓDIGO', 'EJERCICIO', 'PATRÓN', 'INICIO', 'SEMANAS', 'CICLO', 'RM BASE (kg)', 'SEMANA 1', 'SEMANA 2', 'SEMANA 3', 'S1', 'S2', 'S3', 'ESTADO', 'MOTIVO', 'SE COMPLETA', 'COMPLETADA', 'RPE REALIZACIÓN', 'AJUSTE SIGUIENTE', 'ACTUALIZADO'],
  anchos: [80, 60, 170, 120, 95, 70, 60, 90, 300, 300, 300, 230, 230, 230, 100, 320, 95, 95, 90, 220, 120], fechas: ['INICIO', 'SE COMPLETA', 'COMPLETADA'], color: '#b91c1c',
  listas: { ESTADO: ['Activa', 'Completada', 'Cancelada', 'En pausa'] }
};
var FB_VENTANA_ = 10, FB_MIRA_ = 15, FB_MAX_ACTIVAS_ = 2;
var FB_EXCL_ESTADO_ = /OCULTO|NO HACER|CANCELADO|SUSTITUIDO|SIN HUECO|^PROPUESTA/;
var FB_EXCL_ORIGEN_ = /^(MOVILIDAD|CLASE|CARRERA)$/;
// tipo: barra (series × reps @RPE con % del RM vigente) · lastre (gimnástico con lastre) · uni (unilateral) · tgu · core
// op: permisos de la clínica que pide la progresión completa · cerca: 'calidad' = no la víspera de calidad/larga · 'hspu' = no la víspera de HSPU
var FB_ = [
  { c: 'FB01', n: 'Front squat', p: 'Sentadilla', prio: 1, tipo: 'barra', rm: 'FRONT SQUAT', min: 20, pierna: true, carga: 'PIERNA CORE SNC', op: ['ejercicio_intenso'],
    re: /FRONT SQUAT|SENTADILLA (FRONTAL|DELANTERA)/, no: /\bISO(METRIC[OA]?)?\b|\bDB\b|\bKB\b|GOMAS?|BANDS?|WITH PVC|THRUSTER/,
    acc: 'Tibial y tobillo: 2 × 12 elevación de punta + rodilla a la pared 8+8 · core antiflexión: 2 × 8 dead bug lento.',
    sust: 'Goblet squat a cajón 3 × 8 · RIR 3 · respiración continua (sin Valsalva), tronco vertical.',
    comp: { t: 'Movilidad de tobillo + core antiflexión', c: 'Rodilla a la pared con pausa 2″ 2 × 10+10 · dead bug lento 3 × 6+6 · Pallof press 2 × 10+10. Sin carga en la barra.', min: 8, prep: true },
    ciencia: 'Fisiología: el FS es el techo de clean y snatch (clean/FS ya al 97 %); series de 3–6 a RPE 7–8 con intención de velocidad suben la fuerza sin fallo. Biología: tendón rotuliano y cuádriceps se adaptan con carga pesada y descanso completo.',
    interf: 'No la víspera de la calidad de carrera ni de la Z2 larga. Separar ≥48 h del back squat pesado de Fabrik. Antes de la clase, nunca después del metcon.' },
  { c: 'FB02', n: 'Back squat', p: 'Sentadilla', prio: 7, tipo: 'barra', rm: 'BACK SQUAT', min: 20, pierna: true, carga: 'PIERNA CORE SNC', op: ['ejercicio_intenso', 'apoyo_cabeza'],
    re: /BACK SQUAT|SENTADILLA TRASERA/, no: /\bISO(METRIC[OA]?)?\b|BOX SQUAT A PESO|CONTRASTE/,
    acc: 'Glúteo medio: 2 × 20″ side plank con abducción por lado · aductor: 2 × 8+8 cossack lento.',
    sust: 'Sentadilla a cajón con KB en goblet 3 × 8 · RIR 3 · sin barra en la nuca y sin Valsalva.',
    comp: { t: 'Movilidad de cadera + glúteo medio', c: '90/90 de cadera con transiciones 2 × 6+6 · side plank con abducción 2 × 20″ por lado · clamshell con banda 2 × 12+12.', min: 8, prep: true },
    ciencia: 'Fisiología: fuerza máxima de pierna con más carga que el FS (BS/FS ≈ 1,27); base de potencia para el clean y la carrera. Biología: reclutamiento de alto umbral y rigidez del tendón con cargas ≥80 %.',
    interf: 'No la víspera de la calidad ni de la larga. ≥48 h del FS pesado. En el modo operación necesita permiso de esfuerzo intenso y de apoyo de cabeza (barra en la nuca).' },
  { c: 'FB03', n: 'Peso muerto', p: 'Bisagra', prio: 6, tipo: 'barra', rm: 'DEADLIFT', min: 20, pierna: true, bisagra: true, carga: 'PIERNA AGARRE CORE SNC', op: ['ejercicio_intenso'],
    re: /\bDEADLIFT\b|PESO MUERTO/, no: /SNATCH[- ]?GRIP|AGARRE (DE )?SNATCH|SUMO DEADLIFT HIGH PULL|ROMANIAN|\bRDL\b|\bKB\b|\bDB\b|SINGLE[- ]LEG|STIFF/,
    acc: 'Lumbar sensible: respuesta a 24–48 h manda · antiextensión 2 × 8+8 bird dog · dorsal: 2 × 30″ colgado pasivo.',
    sust: 'Peso muerto rumano con KB 3 × 8 · RIR 3 · respiración continua.',
    comp: { t: 'Movilidad de cadera + dorsal + antiextensión', c: 'Colgado pasivo 2 × 30″ · 90/90 de cadera 2 × 6+6 · bird dog 2 × 8+8 con pausa 2″. Sin Nordic ni hip thrust si esa semana hay carrera de calidad.', min: 8 },
    ciencia: 'Fisiología: fuerza de cadena posterior y de agarre que sostiene el primer tirón y el trineo. Biología: alto coste neural y lumbar: pocas series pesadas, nunca al fallo, y vigilar la respuesta a 24–48 h (BIBLIA §4.3).',
    interf: '≥72 h antes del haltero técnico pesado (jueves) si se puede, no la víspera de la calidad ni de la larga, y no junto a trineo o sandbag pesados en 48 h.' },
  { c: 'FB04', n: 'Peso muerto agarre de snatch', p: 'Bisagra', prio: 8, tipo: 'barra', rm: 'DEADLIFT', pctRm: 0.8, min: 18, pierna: true, bisagra: true, carga: 'PIERNA AGARRE SNC', op: ['ejercicio_intenso'],
    re: /SNATCH[- ]?GRIP DEADLIFT|SNATCH DEADLIFT|\bSG ?DL\b|PESO MUERTO (CON )?AGARRE (DE )?SNATCH/, no: /\bRDL\b|ROMANIAN/,
    acc: 'Agarre de gancho: 2 × 20″ hold al final · torácica: open book 8+8.',
    sust: 'Bisagra con KB (RDL) 3 × 8 · RIR 3 · respiración continua.',
    comp: { t: 'Agarre isométrico ligero + torácica', c: 'Dead hang 2 × 30″ · open book tumbado 8+8 · Y-raise boca abajo 2 × 10. Nada pesado de bisagra.', min: 8 },
    ciencia: 'Técnica: posición del primer tirón del snatch con la espalda alta fuerte. Fisiología: dorsal y erectores en el ángulo real del agarre ancho. % sobre el 80 % del DL mientras no haya marca propia de SGDL.',
    interf: 'Como el peso muerto: ≥72 h del haltero pesado, no la víspera de calidad ni de larga.' },
  { c: 'FB05', n: 'Dominada lastrada', p: 'Tirón vertical', prio: 4, tipo: 'lastre', min: 15, carga: 'AGARRE', op: ['ejercicio_intenso'],
    re: /WEIGHTED (STRICT )?PULL[- ]?UPS?|DOMINADAS? LASTRADAS?|PULL[- ]?UPS? (CON|WITH) (LASTRE|CHALECO|VEST)|STRICT PULL[- ]?UPS?/, no: /KIPPING|BUTTERFLY|JUMPING|BANDED|CHEST TO BAR|C2B/,
    acc: 'Escápula y codo: 2 × 8 scap pull-ups + 2 × 12 curl martillo ligero (tendón del bíceps).',
    sust: 'Dominada estricta sin lastre 3 × 4 · RIR 3 (o remo en anillas 3 × 8).',
    comp: { t: 'Escápula y manguito (sin lastre)', c: 'Scap pull-ups 2 × 8 · face pull con banda 2 × 15 · rotación externa con banda 2 × 12+12.', min: 6 },
    ciencia: 'Fisiología: fuerza relativa de dorsal y bíceps, la base de C2B, BMU y RMU en fatiga. Biología: con lastre y pocas reps la ganancia es sobre todo neural.',
    interf: 'No el mismo día que RMU o BMU en fatiga ni antes de cuerda. Agarre cargado del día anterior: tandas cortas.' },
  { c: 'FB06', n: 'RMU estricto lastrado', p: 'Tirón vertical', prio: 5, tipo: 'rmu', min: 15, anillas: true, carga: 'AGARRE HOMBRO', op: ['ejercicio_intenso'],
    re: /STRICT (RING )?MUSCLE[- ]?UPS?|STRICT RMU|RMU ESTRICTOS?\b|RING MUSCLE[- ]?UPS? ESTRICT/, no: /KIPPING|BAR MUSCLE|\bBMU\b|ESTRICTOS? O KIPPING/,
    acc: 'Falso agarre: 2 × 15″ colgado en falso agarre · transición: 3 × 3 en banda baja lenta.',
    sust: 'Remo en anillas con falso agarre 3 × 8 · RIR 3 + transición en banda baja 2 × 3 (sin lastre).',
    comp: { t: 'Falso agarre + soporte en anillas (sin fatiga)', c: 'Colgado en falso agarre 3 × 15″ · soporte en anillas (RTO) 3 × 20″ · transición en banda baja 2 × 3 lenta.', min: 8 },
    ciencia: 'Técnica: transición lenta y profunda; el lastre se añade solo si la transición sigue limpia. Fisiología: fuerza estricta de tirón + empuje en anillas que da margen al RMU en fatiga (carencia SS).',
    interf: 'Anillas justo antes de la clase (regla hasta el 20/12). No el día de RMU en fatiga ni de cuerda pesada; ≥6 h de otro tirón pesado.' },
  { c: 'FB07', n: 'BMU estricto lastrado', p: 'Tirón vertical', prio: 10, tipo: 'rmu', bar: true, min: 12, carga: 'AGARRE HOMBRO', op: ['ejercicio_intenso'],
    re: /STRICT BAR MUSCLE[- ]?UPS?|STRICT BMU|BMU ESTRICTOS?|BAR MUSCLE[- ]?UPS? ESTRICT/, no: /KIPPING|BUTTERFLY/,
    acc: 'Pullover estricto 2 × 3 · dominada a esternón 2 × 3 lenta.',
    sust: 'Dominada estricta a pecho sin lastre 3 × 4 · RIR 3.',
    comp: { t: 'Tirón alto técnico (sin lastre)', c: 'Dominada a esternón 2 × 3 con 2″ arriba · hollow hold 3 × 20″ · fondos en barra recta 2 × 6 sin lastre.', min: 6 },
    ciencia: 'Fisiología: potencia de tirón hasta la cadera y fondo en barra; el BMU estricto da reserva al kipping. Biología: dosis baja y frecuente para el patrón.',
    interf: 'No el mismo día que BMU o C2B en fatiga.' },
  { c: 'FB08', n: 'Push press', p: 'Empuje vertical', prio: 2, tipo: 'barra', rm: 'PUSH PRESS', min: 18, carga: 'HOMBRO PIERNA SNC', cerca: 'hspu', op: ['ejercicio_intenso'],
    re: /\bPUSH PRESS/, no: /\bDB\b|DUAL|DUMBBELL|\bKB\b|PVC|SIN PESO|LIGERO|BEHIND THE NECK/,
    acc: 'Torácica + manguito: 2 × 10 rotación externa con banda + extensión torácica en rodillo 8 respiraciones · jerk drive: dip vertical con pausa · jerk dip squat o jerk support/recovery desde pines 3 × 2–3 al 100–110 % del jerk (solo con rack o pines seguros) · tríceps de bloqueo: press desde la mitad superior 3 × 5 o pushdown con banda 2 × 15.',
    sust: 'Press DB sentado SIN apoyar la nuca 3 × 8 · RIR 3 · respiración continua.',
    comp: { t: 'Torácica + manguito + estabilidad OH ligera', c: 'Extensión torácica en rodillo 8 respiraciones · rotación externa con banda 2 × 12+12 · Sots press con PVC 2 × 5 · hold OH con barra vacía 2 × 20″.', min: 8, prep: true },
    ciencia: 'Fisiología: dip-drive y bloqueo con cargas por encima del estricto: transfiere al jerk (limitante n.º 1) y al STOH. Biología: tríceps y deltoides con alta tensión, poco volumen. Evidencia: back squat + press estricto explican el 94 % del split jerk (Soriano 2022); se corta la serie al perder ~20 % de velocidad (Pareja-Blanco 2017); 1–2 repeticiones en reserva (Refalo 2023).',
    interf: 'No la víspera de HSPU de Fabrik ni del plan HSPU; no el mismo día que el jerk pesado. Antes de la clase.' },
  { c: 'FB09', n: 'Press estricto', p: 'Empuje vertical', prio: 3, tipo: 'barra', rm: 'STRICT PRESS', min: 15, carga: 'HOMBRO', cerca: 'hspu', op: ['ejercicio_intenso'],
    re: /STRICT PRESS|PRESS ESTRICTO|PRESS MILITAR|MILITARY PRESS|SHOULDER PRESS/, no: /\bDB\b|DUMBBELL|\bKB\b|Z[- ]?PRESS|SEATED|SENTADO|PVC|SIN PESO|IN SPLIT|EN SPLIT|LIGERO|\bOP1\b/,
    acc: 'Serrato y trapecio inferior: 2 × 10 wall slides + 2 × 8 Y-raise · tríceps: 2 × 12 extensión con banda · jerk dip squat o jerk support/recovery desde pines 3 × 2–3 al 100–110 % del jerk (solo con rack o pines seguros) · tríceps de bloqueo: press desde la mitad superior 3 × 5 o pushdown con banda 2 × 15.',
    sust: 'Press DB sentado SIN apoyar la nuca 3 × 8 · RIR 3 · respiración continua (OP2).',
    comp: { t: 'Serrato + trapecio inferior (sin carga)', c: 'Wall slides 2 × 10 · Y-raise boca abajo 2 × 8 · scap push-ups 2 × 10.', min: 6, prep: true },
    ciencia: 'Fisiología: fuerza estricta de empuje vertical, el puente entre el press y las HSPU (y lo que aguanta el parón de inversiones, BIBLIA §6.2). Biología: adaptación neural con 3–6 reps. Evidencia: back squat + press estricto explican el 94 % del split jerk (Soriano 2022); se corta la serie al perder ~20 % de velocidad (Pareja-Blanco 2017); 1–2 repeticiones en reserva (Refalo 2023).',
    interf: 'No la víspera de HSPU pesadas. Cuenta como hombro en el presupuesto de HSPU de la semana.' },
  { c: 'FB10', n: 'Remo con barra', p: 'Tirón horizontal', prio: 12, tipo: 'barra', rm: 'BARBELL ROW', min: 12, carga: 'AGARRE CORE', op: ['ejercicio_intenso'],
    re: /BARBELL ROW|BENT[- ]?OVER ROW|PENDLAY|REMO (CON BARRA|PENDLAY|INCLINADO)|YATES ROW/, no: /ROW ERG|ROWERG|CALOR/,
    acc: 'Escápula: 2 × 12 face pull · lumbar: 2 × 20″ hollow.',
    sust: 'Remo DB con apoyo en el pecho 3 × 10 · RIR 3.',
    comp: { t: 'Remo ligero con apoyo en el pecho', c: 'Remo DB con apoyo en el pecho 2 × 12 RIR 4 · face pull 2 × 15. Sin bisagra cargada.', min: 6 },
    ciencia: 'Fisiología: tirón horizontal que equilibra el volumen de empuje (HSPU, press, banca) y estabiliza la escápula. Biología: hipertrofia moderada de dorsal y romboides con poco coste.',
    interf: 'Suma lumbar: no junto al peso muerto pesado en 48 h.' },
  { c: 'FB11', n: 'Press banca', p: 'Empuje horizontal', prio: 13, tipo: 'barra', rm: 'BENCH PRESS', min: 15, carga: 'HOMBRO', op: ['ejercicio_intenso', 'apoyo_cabeza'],
    re: /BENCH PRESS|PRESS (DE )?BANCA/, no: /\bDB\b|DUMBBELL|MILKO|FLOOR/,
    acc: 'Manguito: 2 × 12+12 rotación externa · pectoral menor: 2 × 30″ en la pared.',
    sust: 'Press landmine de pie 3 × 8 · RIR 3 (sin apoyar la cabeza).',
    comp: { t: 'Manguito + escápula (sin carga)', c: 'Rotación externa con banda 2 × 12+12 · scap push-ups 2 × 10 · estiramiento de pectoral menor 2 × 30″.', min: 6 },
    ciencia: 'Fisiología: fuerza de empuje horizontal (tríceps y pecho) que sostiene fondos y HSPU. Prioridad baja: 125 kg ya es alto para tu peso.',
    interf: 'No la víspera de HSPU ni de fondos pesados. En el modo operación pide apoyo de cabeza (BIBLIA §6.2).' },
  { c: 'FB12', n: 'Fondos lastrados (paralelas y anillas)', p: 'Fondos', prio: 9, tipo: 'lastre', min: 12, carga: 'HOMBRO', cerca: 'hspu', op: ['ejercicio_intenso'],
    re: /WEIGHTED (RING |BAR )?DIPS?|RING DIPS?|\bDIPS? (EN|ON) (ANILLAS|PARALELAS|RINGS)|FONDOS?( LASTRADOS?| EN (ANILLAS|PARALELAS))/, no: /BENCH DIP|TRANSICI/,
    acc: 'Hombro anterior: 2 × 10 dislocaciones con banda · tríceps: 2 × 12 extensión con banda.',
    sust: 'Fondos en paralelas sin lastre 3 × 6 · RIR 3.',
    comp: { t: 'Soporte en anillas + hombro anterior', c: 'Soporte en anillas (RTO) 3 × 20″ · dislocaciones con banda 2 × 10 · flexiones lentas 2 × 8.', min: 6 },
    ciencia: 'Fisiología: empuje vertical descendente: la salida del RMU y del BMU y apoyo para HSPU. Biología: tendón del pectoral y del tríceps con rango completo controlado.',
    interf: 'No la víspera de HSPU ni el día de RMU en fatiga. Rango completo sin dolor de hombro anterior.' },
  { c: 'FB13', n: 'Pistols', p: 'Unilateral', prio: 14, tipo: 'uni', min: 10, pierna: true, carga: 'PIERNA', op: ['ejercicio_intenso'],
    re: /PISTOL/, no: /^$/,
    acc: 'Glúteo medio: 2 × 12+12 clamshell con banda · tobillo: rodilla a la pared 8+8.',
    sust: 'Pistol a cajón alto sin carga 3 × 5+5 · RIR 3.',
    comp: { t: 'Glúteo medio + tobillo (rodilla)', c: 'Clamshell con banda 2 × 12+12 · step-down lento desde cajón bajo 2 × 6+6 · rodilla a la pared 8+8.', min: 6 },
    ciencia: 'Fisiología: fuerza excéntrica del cuádriceps y control de rodilla en rango completo. Con la cintilla sensible, a cajón y con glúteo medio (DN-27-19/50).',
    interf: 'No la víspera de la calidad de carrera. Dolor lateral de rodilla >3/10 → se corta.' },
  { c: 'FB14', n: 'Sentadilla búlgara', p: 'Unilateral', prio: 11, tipo: 'uni', min: 12, pierna: true, carga: 'PIERNA', op: ['ejercicio_intenso'],
    re: /BULGAR|SPLIT SQUAT/, no: /ISOMETRIC|ISOMETRICO|ISO SPLIT/,
    acc: 'Aductor: 2 × 20″ Copenhague corta · glúteo medio: 2 × 10+10 abducción en cable o banda.',
    sust: 'Split squat sin carga 3 × 8+8 · RIR 3.',
    comp: { t: 'Aductor + glúteo medio (sin carga)', c: 'Copenhague corta 2 × 20″ por lado · abducción con banda 2 × 12+12 · rodilla a la pared 8+8.', min: 6 },
    ciencia: 'Fisiología: fuerza unilateral y simetría con poca carga axial; transfiere a zancadas, trineo y carrera. Biología: glúteo medio y cuádriceps del lado débil sin compensación.',
    interf: 'No la víspera de la calidad de carrera. Búlgara y pistols no se sustituyen entre sí (BIBLIA §5).' },
  { c: 'FB15', n: 'Turkish get-up', p: 'Core', prio: 16, tipo: 'tgu', min: 10, carga: 'HOMBRO CORE', op: ['ejercicio_moderado'],
    re: /TURKISH GET[- ]?UPS?|\bTGU\b|LEVANTADA TURCA/, no: /^$/,
    acc: 'Muñeca y hombro: 2 × 20″ bottom-up KB hold por brazo.',
    sust: 'TGU hasta el codo (half get-up) 2 × 3+3 con KB ligera, sin bajar la cabeza.',
    comp: { t: 'Estabilidad de hombro ligera', c: 'Bottom-up KB hold 2 × 20″ por brazo · arm bar con KB ligera 2 × 5 respiraciones por lado.', min: 6 },
    ciencia: 'Fisiología: estabilidad glenohumeral y antirrotación en todas las posiciones: OH 1 DB, recepción del snatch. Biología: propiocepción del manguito con carga moderada.',
    interf: 'Sin interferencias relevantes; no tras HSPU en fatiga.' },
  { c: 'FB16', n: 'Core · Milko y Copenhague', p: 'Core', prio: 15, tipo: 'core', min: 10, carga: 'CORE', op: ['ejercicio_moderado', 'apoyo_cabeza'],
    re: /MILKO|COPENHAG/, no: /^$/,
    acc: 'Respiración: 2 × 5 respiraciones 360° en dead bug antes de empezar.',
    sust: 'Copenhague corta 2 × 15″ + Pallof press 2 × 10+10 (sin Milko en banco: la cabeza apoya).',
    comp: { t: 'Respiración y antirrotación suave', c: 'Dead bug con respiración 360° 2 × 5 · Pallof press 2 × 10+10 · side plank 2 × 20″.', min: 6 },
    ciencia: 'Fisiología: antirrotación (Milko) y aductores (Copenhague): rigidez del tronco que transmite la fuerza y protege ingle y rodilla en la carrera. Biología: isometría y control con poco coste.',
    interf: 'Sin interferencias relevantes. No justo antes de una sentadilla pesada (fatiga del core).' }
];
var FB_POR_ = {}; FB_.forEach(function (e) { FB_POR_[e.c] = e; });
var FB_SEMANAS_TXT_ = { 3: ['S1 · acumulación', 'S2 · intensificación', 'S3 · realización'], 2: ['S1 · acumulación', 'S2 · realización'] };

/** Interruptores de APP · CONFIG. */
function fbActiva_() { var v = ''; try { v = String(leerConfig_().fuerza_base_activa || '').trim(); } catch (e) {} return !/^(NO|FALSE|0|OFF)$/i.test(v); }
function fbCintilla_() { var v = ''; try { v = String(leerConfig_().fuerza_base_cintilla || '').trim(); } catch (e) {} return !/^(NO|FALSE|0|OFF)$/i.test(v); }
/** Para «configurar» (módulo 04): siembra los interruptores y crea la pestaña del Motor. */
function prepararFuerzaBase_() {
  var c = leerConfig_(), n = 0;
  if (c.fuerza_base_activa === undefined) { ponerConfig_('fuerza_base_activa', 'Sí', 'Fuerza base (FB01–FB16): progresión de 2–3 semanas de lo que lleva 10–15 días sin tocarse, máx. 2 a la vez. Sí/No'); n++; }
  if (c.fuerza_base_cintilla === undefined) { ponerConfig_('fuerza_base_cintilla', 'Sí', 'Cintilla izquierda sensible: Sí = pistols a cajón y glúteo medio; No = pistols normales'); n++; }
  if (c.hspu_max_1min === undefined) { ponerConfig_('hspu_max_1min', '', 'Tu máximo de HSPU estrictas en 1′ (número). Se usa para dosificar las HSPU en el WOD: series de ≈30–40 % de este número'); n++; }
  if (c.press_estricto_1rm === undefined) { ponerConfig_('press_estricto_1rm', '', 'Tu 1RM de press estricto (kg). Referencia para HSPU y jerk; déjalo vacío si no lo conoces'); n++; }
  var pest = 'no'; try { hojaMotorUso_(HOJAS.FUERZA_BASE); pest = 'lista'; } catch (e) { pest = 'error: ' + e; }
  return n + ' claves nuevas en APP · CONFIG · pestaña «' + HOJAS.FUERZA_BASE + '» ' + pest;
}
// Los nombres FB/FC en el catálogo: la app enseña nombres, no códigos (sin DETECTAR: la detección es la de este módulo)
var catalogoSinFB_ = catalogo_;
catalogo_ = function () {
  var c = catalogoSinFB_();
  FB_.forEach(function (e) {
    if (!c[e.c]) c[e.c] = { 'CÓDIGO': e.c, NOMBRE: 'Fuerza base · ' + e.n, 'DETECTAR (regex)': '', ORIGEN: 'EXTRA', TURNO: 'PM', MIN: e.min, INTENSIDAD: '🟠 Fuerza', CONTENIDO: '', CARGA: e.carga, EVITAR: '', ACTIVO: 'Sí', 'POR QUÉ (cursiva)': '', 'CIENCIA (técnica · fisiología · biología)': e.ciencia, INTERFERENCIAS: e.interf };
    var k = 'FC' + e.c.slice(2);
    if (!c[k]) c[k] = { 'CÓDIGO': k, NOMBRE: 'Complemento · ' + e.n, 'DETECTAR (regex)': '', ORIGEN: 'EXTRA', TURNO: 'PM', MIN: e.comp.min, INTENSIDAD: '🟢 Calidad', CONTENIDO: '', CARGA: '', EVITAR: '', ACTIVO: 'Sí' };
  });
  return c;
};

// ---------- 1 · detección ----------
/** Partes de un texto de bloque sin los apartados de preparación de Fabrik (A · MEJORA RANGO…, B · ACTIVACIÓN…). */
function fbLineasUtiles_(txt) {
  var out = [], prep = false;
  String(txt || '').split('\n').forEach(function (l) {
    var n = norm(l), h = n.match(/^\s*[A-Z](\.\d)?\s*·\s*(.+)$/);
    if (h) { prep = RE_PREP_.test(h[2]); return out.push(prep ? '' : n); }
    if (!prep) out.push(n);
  });
  return out.filter(Boolean);
}
function fbEsMetcon_(r) {
  var t = norm((r['TÍTULO'] || '') + ' ' + (r.BLOQUE || ''));
  return /METCON|\bWOD\b|ACONDICIONAMIENTO|CONDITIONING|AMRAP|FOR TIME/.test(t) || /^\s*METCON\s*:/.test(norm(String(r.CONTENIDO || '').slice(0, 40))) || /FATIGA|INTERFERENCIA|METCON/.test(norm(r.INTENSIDAD));
}
/** Ejercicios FB que trabaja una fila del PLAN (vacío si no cuenta como estímulo de fuerza). */
function fbDeFila_(r) {
  if (FB_EXCL_ESTADO_.test(String(r.ESTADO || '')) || FB_EXCL_ORIGEN_.test(norm(r.ORIGEN).trim())) return [];
  var cods = codigosDe_(r['CÓDIGOS']);
  if (cods.some(function (c) { return /^FC\d\d$/.test(c); })) return [];              // complemento o sustituto: no es la exposición
  var propios = cods.filter(function (c) { return FB_POR_[c]; });
  if (propios.length) return propios;                                                 // sesión de la progresión
  if (fbEsMetcon_(r) || /PARA LA CLASE/.test(norm(String(r.CONTENIDO || '').slice(0, 60)))) return [];
  var lineas = [norm(r['TÍTULO'] || '')].concat(fbLineasUtiles_(r.CONTENIDO)), out = [];
  FB_.forEach(function (e) { if (lineas.some(function (l) { return e.re.test(l) && !e.no.test(l); })) out.push(e.c); });
  return out;
}
/** Última exposición de cada ejercicio antes del lunes (todo el histórico del PLAN). {FB01: {iso, titulo, id}} */
function fbUltimas_(plan, lunes) {
  var u = {};
  plan.forEach(function (r) {
    var d = celdaIso_(r.FECHA); if (!d || d >= lunes) return;
    fbDeFila_(r).forEach(function (c) { if (!u[c] || d > u[c].iso) u[c] = { iso: d, titulo: r['TÍTULO'] || r.BLOQUE || '', id: r.ID, origen: r.ORIGEN }; });
  });
  return u;
}
/** Lo que trae Fabrik esta semana de cada ejercicio (solo bloques de fuerza, ni calentamiento ni metcon). */
function fbFabrikSemana_(plan, lunes) {
  var fin = sumarDias(lunes, 6), out = {};
  plan.forEach(function (r) {
    var d = celdaIso_(r.FECHA); if (norm(r.ORIGEN) !== 'FABRIK' || d < lunes || d > fin) return;
    fbDeFila_(r).forEach(function (c) { if (!out[c]) out[c] = { iso: d, titulo: r['TÍTULO'] || '', id: r.ID }; });
  });
  return out;
}
/** Diagnóstico para la app y las pruebas: estado de cada ejercicio respecto a la ventana de 10–15 días. */
function fbDiagnostico_(plan, lunes) {
  var u = fbUltimas_(plan, lunes), lim = sumarDias(lunes, -FB_VENTANA_), mira = sumarDias(lunes, -FB_MIRA_);
  return FB_.map(function (e) {
    var x = u[e.c], dias = x ? Math.round((Date.parse(lunes) - Date.parse(x.iso)) / 864e5) : null;
    return { codigo: e.c, ejercicio: e.n, patron: e.p, prio: e.prio, ultima: x ? x.iso : '', titulo: x ? x.titulo : '', dias: dias,
      sinTocar: !x || x.iso < lim, enVentana15: !!x && x.iso >= mira };
  });
}

// ---------- 2 · modo operación ----------
/** 'ok' = progresión completa · 'sust' = sustituto permitido · 'no' = nada ese día. */
function fbOpDia_(OP, e, iso) {
  if (!OP || !OP.cfg || !OP.cfg.activo) return 'ok';
  var cfg = OP.cfg, d0 = cfg.d0 || cfg.prevista, f = OP.dias && OP.dias[iso];
  if (!cfg.d0) return iso >= sumarDias(d0, -3) ? 'no' : 'ok';                     // fecha sin confirmar: se programa hasta la descarga prevista
  if (!f || f.clave === 'NORMAL' || f.clave === 'PREVIA') return 'ok';
  if (f.clave === 'DESCARGA' || f.clave === 'D0') return 'no';
  var n = opPost_(f.clave), a = cfg.aut || {}, si = function (k) { return opSi_(a, k, iso); };   // v0.39 · con fechas de la clínica, «sí desde esa fecha»
  if (n >= 4 && e.op.every(si)) return 'ok';
  return n >= 2 && si('ejercicio_ligero') ? 'sust' : 'no';
}
/** v0.49 · pistols pasaron a S: FB13 no se abre como progresión de fuerza base mientras S-PISTOL esté activo en MOTOR · DOSIS. */
function fbSManda_(e) { try { return !!e && e.c === 'FB13' && dsCatalogo_().some(function (D) { return D.id === 'S-PISTOL'; }); } catch (x) { return false; } }
function fbOpSemana_(OP, e, lunes) {
  var vals = [0, 1, 2, 3, 4, 5].map(function (k) { return fbOpDia_(OP, e, sumarDias(lunes, k)); });
  return vals.indexOf('ok') >= 0 ? 'ok' : vals.indexOf('sust') >= 0 ? 'sust' : 'no';
}

// ---------- 3 · contenido de cada semana ----------
function fbKg_(base, pct) { return base ? Math.round(base * pct / 2.5) * 2.5 : 0; }
function fbContenido_(e, k, semanas, base) {
  var real = k === semanas - 1, inten = semanas === 3 && k === 1, kg = function (p) { var x = fbKg_(base, p); return x ? ' ≈ ' + x + ' kg (' + Math.round(p * 100) + ' % de ' + base + ')' : ''; };
  var cinta = e.c === 'FB13' && fbCintilla_(), clu = e.c === 'FB08' || e.c === 'FB09', L = [];
  if (e.tipo === 'barra') {
    if (real) L.push('Top single @RPE 8–9' + kg(0.88) + ' + 2 × 2 @RPE 8' + kg(0.82) + ' · 3′ entre series. Si el single sale a RPE ≤8, apúntalo: el ciclo siguiente sube.');
    else if (inten) L.push('5 × 3 @RPE 8' + kg(0.8) + (clu ? ' (o en clusters 2+2+2 con 15–20″)' : '') + ' · 2′30″ entre series.');
    else L.push('4 × 6 @RPE 7' + kg(0.7) + (clu ? ' (o en clusters 2+2+2 con 15–20″)' : '') + ' · 2′ entre series, bajada controlada.');
    if (!base) L.push('Sin marca vigente en APP · MARCAS: elige la carga por RPE y registra el kg (la próxima vez se calcula el %).');
  } else if (e.tipo === 'lastre') {
    L.push(real ? '4 × 2 @RPE 8–9 con el lastre más alto que salga limpio · 3′.' : inten ? '5 × 3 @RPE 8 · +2,5–5 kg respecto a la S1 · 2′30″.' : '4 × 5 @RPE 7 con lastre ligero (3 reps en reserva) · 2′.');
    L.push('Rango completo: barbilla por encima / brazos bloqueados abajo.');
  } else if (e.tipo === 'rmu') {
    L.push(real ? '4 × 1–2 estrictos con el lastre más alto limpio @RPE 8–9 · 2′30″.' : inten ? '6 × 1 estricto con +2,5–5 kg @RPE 8 · 2′.' : '6 × 1 estricto sin lastre (o banda ligera), transición lenta de 2″ · 90″.');
    L.push('Se corta si se pierde ' + (e.bar ? 'la trayectoria pegada a la barra.' : 'el falso agarre o la transición se hace a tirones.'));
  } else if (e.tipo === 'uni') {
    var v = e.c === 'FB13' ? (cinta ? 'pistol a cajón bajo' : 'pistol') : 'búlgara con DB';
    L.push(real ? '3 × 3+3 ' + v + ' con la carga más alta limpia @RPE 8–9 · 2′.' : inten ? '4 × 5+5 ' + v + ' @RPE 8 (más carga que la S1) · 2′.' : '3 × 8+8 ' + v + ' @RPE 7 · bajada de 3″ · 90″.');
    if (cinta && e.c === 'FB13') L.push('Cintilla sensible: a cajón mientras moleste (dolor >3/10 → se corta).');
  } else if (e.tipo === 'tgu') {
    L.push(real ? '2 × 1+1 con la KB más pesada limpia @RPE 8 · 2′.' : inten ? '3 × 1+1 @RPE 7 (+4 kg respecto a la S1) · 90″.' : '3 × 2+2 @RPE 6 (KB 20–24 kg), cada posición con pausa de 1″ · 90″.');
  } else {
    L.push(real ? 'Milko 4 × 4+4 pesado @RPE 8 + Copenhague 3 × 30″ por lado palanca larga · 60″.' : inten ? 'Milko 4 × 5+5 @RPE 8 + Copenhague 3 × 25″ por lado palanca larga · 60″.' : 'Milko 3 × 6+6 @RPE 7 + Copenhague 3 × 20″ por lado palanca corta · 60″.');
  }
  L.push('Autorregulación: manda el RPE/RIR; los % (de Gabi o de la marca vigente) son la referencia.');
  L.push('+ Complemento: ' + e.acc);
  return L.join('\n');
}

// ---------- 4 · hoja de progresiones ----------
function fbFilas_(sim) {
  try { if (sim && !motorLibro_().getSheetByName(HOJAS.FUERZA_BASE)) return []; hojaMotorUso_(HOJAS.FUERZA_BASE); return listarHoja_(HOJAS.FUERZA_BASE); } catch (e) { return []; }
}
function fbSemanaDe_(row, lunes) { return Math.round((Date.parse(lunes) - Date.parse(celdaIso_(row.INICIO))) / 6048e5) + 1; }
function fbRpeDe_(celda) {
  var id = (String(celda || '').match(/· ID ([\w-]+)/) || [])[1]; if (!id) return null;
  var r = listar_(HOJAS.REGISTRO).filter(function (x) { return x.ID_PLAN === id && x.HECHO === 'Sí'; }).pop();
  var v = r ? parseFloat(String(r.RPE).replace(',', '.')) : NaN; if (!isNaN(v)) return v;
  // v0.45 · sin registro pero el día ya pasó: hecho por defecto (Pablo 07/12) → progresa lo mínimo
  try { var p = listar_(HOJAS.PLAN).filter(function (x) { return x.ID === id; })[0]; if (p && hiValor_(p, hiMapa_(listar_(HOJAS.REGISTRO))) > 0) return 'defecto'; } catch (e) {}
  return null;
}
/** Cierra las progresiones que ya terminaron y devuelve las activas de esta semana (con su semana k = 0…). */
function fbActivas_(filas, lunes, sim) {
  var act = [];
  filas.forEach(function (row) {
    if (row.ESTADO !== 'Activa' || !celdaIso_(row.INICIO)) return;
    var w = fbSemanaDe_(row, lunes), n = parseInt(row.SEMANAS, 10) || 3;
    if (w > n) {
      var rpe = fbRpeDe_(row['S' + n]), aj = rpe == null ? 'Sin RPE registrado: se repite la base' : rpe === 'defecto' ? '+2,5 % (hecho por defecto, sin RPE)' : rpe <= 7 ? '+5 % (RPE ' + rpe + ')' : rpe <= 8 ? '+2,5 % (RPE ' + rpe + ')' : 'Se mantiene (RPE ' + rpe + ')';
      if (!sim) actualizarFila_(HOJAS.FUERZA_BASE, row._fila, { ESTADO: 'Completada', COMPLETADA: isoAFecha(celdaIso_(row['SE COMPLETA']) || sumarDias(lunes, -1)), 'RPE REALIZACIÓN': rpe == null ? '' : rpe === 'defecto' ? 'hecho por defecto' : String(rpe), 'AJUSTE SIGUIENTE': aj, ACTUALIZADO: ahora_() });
      row.ESTADO = 'Completada'; row['RPE REALIZACIÓN'] = rpe == null ? '' : rpe === 'defecto' ? 'hecho por defecto' : String(rpe); return;
    }
    if (w >= 1) act.push({ row: row, e: FB_POR_[row['CÓDIGO']], k: w - 1, n: n });
  });
  return act.filter(function (a) { return a.e; });
}
/** Base del ciclo nuevo: RM vigente × ajuste del ciclo anterior del mismo ejercicio. */
function fbBase_(e, filas, vig) {
  var rm = 0; if (e.rm) { var q = normMov_(e.rm); rm = vig[q] ? vig[q].kg : 0; }
  if (rm && e.pctRm) rm = Math.round(rm * e.pctRm / 2.5) * 2.5;
  var prev = filas.filter(function (r) { return r['CÓDIGO'] === e.c && r.ESTADO === 'Completada'; }).pop(), ciclo = 1, f = 1;
  if (prev) { ciclo = (parseInt(prev.CICLO, 10) || 1) + 1; var rp = parseFloat(String(prev['RPE REALIZACIÓN']).replace(',', '.'));
    var b0 = parseFloat(String(prev['RM BASE (kg)']).replace(',', '.')) || 0; if (!isNaN(rp)) f = rp <= 7 ? 1.05 : rp <= 8 ? 1.025 : 1; else if (/defecto/.test(String(prev['RPE REALIZACIÓN']))) f = 1.025;   // v0.45 · hecho sin RPE
    if (b0 && b0 * f > rm) rm = Math.round(b0 * f / 2.5) * 2.5; }
  return { kg: rm, ciclo: ciclo, ajuste: f };
}

// ---------- 5 · colocación ----------
var FB_CALIDAD_ = /^(W04|R02|R03|W01)$/, FB_HSPU_ = /^(W15|W16|W17|W31|OP1)$/, FB_HALTERO_ = /SNATCH|CLEAN|JERK|WEIGHTLIFTING/;
function fbManana_(E, iso) { try { if (E.MBE && E.MBE.mb) return mbManana_(iso, E.MBE.mb.cfg); } catch (e) {} var d = E.ctx.dias[mbDow_(iso)]; return d && d.am ? 'si' : ''; }
function fbMetconPM_(E, iso) { return E.plan.some(function (r) { return celdaIso_(r.FECHA) === iso && norm(r.ORIGEN) === 'FABRIK' && r.TURNO !== 'AM' && !FB_EXCL_ESTADO_.test(r.ESTADO || '') && mbEsMetcon_(r); }); }
function fbFabrikPM_(E, iso) { return E.plan.some(function (r) { return celdaIso_(r.FECHA) === iso && norm(r.ORIGEN) === 'FABRIK' && r.TURNO !== 'AM' && !FB_EXCL_ESTADO_.test(r.ESTADO || ''); }); }
/** Mejor día (siempre PM, antes de la clase) para una sesión. modo = 'prog' | 'comp' | 'sust'. */
function fbHueco_(E, e, modo, fab, yaFB) {
  var lista = [], dias = E.ctx.dias;
  dias.forEach(function (d, i) {
    var iso = d.iso, mot = [], cho = [], p = 0;
    if ((E.permitidos && !E.permitidos[iso]) || d.descanso || d.bloqPM) return;
    var op = fbOpDia_(E.OP, e, iso); if (op === 'no' || (modo === 'prog' && op !== 'ok')) return;
    if (d.codigos.indexOf(e.c) >= 0) return;
    var man = fbManana_(E, iso), met = fbMetconPM_(E, iso), fabPM = fbFabrikPM_(E, iso);
    if (!man && met) { p += 25; cho.push('sin mañana ese día no va nada antes de la clase y después hay metcon'); }
    else if (!man && fabPM) { p += 3; mot.push('después de la clase (día sin mañana), sin metcon que lo estropee'); }
    else if (!fabPM) mot.push('sesión propia (sin clase de Fabrik esa tarde)');

    if (e.anillas && !man) { p += 25; cho.push('anillas: solo justo antes de la clase los días con mañana (regla hasta el 20/12)'); }
    var sig = dias[i + 1], ant = dias[i - 1];
    if (modo === 'prog') {
      var calidadAM = (d.codigosAM || []).some(function (c) { return /^(W04|R02|R03)$/.test(c); }) && !d.codigos.some(function (c) { return /^R0[14]$/.test(c); });
      if (d.duro && calidadAM && !e.pierna) { p += 3; mot.push('tren superior la tarde de la calidad de carrera (se concentra lo duro)'); }
      else if (d.duro) { p += 10; cho.push('ya hay otra sesión dura ese día'); }
      [ant, sig].forEach(function (o) { if (o && o.duro) { p += 4; cho.push('otra sesión dura a <48 h'); } });
      if (sig && sig.codigos.some(function (c) { return FB_CALIDAD_.test(c); })) { p += (e.pierna ? 9 : 3); cho.push('víspera de la calidad o de la larga'); }
      var manana = sumarDias(iso, 1), hspuSig = (sig && sig.codigos.some(function (c) { return FB_HSPU_.test(c); })) || E.plan.some(function (r) { return celdaIso_(r.FECHA) === manana && /HSPU|HANDSTAND PUSH/.test(norm(r['TÍTULO'])) && !FB_EXCL_ESTADO_.test(r.ESTADO || ''); });
      if (e.cerca === 'hspu' && hspuSig) { p += 8; cho.push('víspera de HSPU'); }
      if (e.bisagra) [-2, -1, 1, 2].forEach(function (k) { var o = dias[i + k]; if (o && (o.codigos.some(function (c) { return /^(W20|M50|M51|W34|W23)$/.test(c); }) || E.plan.some(function (r) { return celdaIso_(r.FECHA) === o.iso && norm(r.ORIGEN) === 'FABRIK' && FB_HALTERO_.test(norm(r['TÍTULO'])); }))) { p += (k < 0 ? 1 : 3); if (k > 0) cho.push('haltero a menos de 72 h'); } });
      if (e.pierna && d.cargas.PM.indexOf('PIERNA') >= 0 && d.cargas.PM.indexOf('SNC') >= 0) { p += 4; cho.push('Fabrik ya carga pierna pesada ese día'); }
      if (e.cerca === 'hspu' && d.codigos.some(function (c) { return /^W34$/.test(c); })) { p += 5; cho.push('mismo día que el jerk pesado'); }
      if (e.cerca === 'hspu' && (d.codigos.some(function (c) { return FB_HSPU_.test(c); }) || E.plan.some(function (r) { return celdaIso_(r.FECHA) === iso && norm(r.ORIGEN) === 'FABRIK' && /HSPU|HANDSTAND PUSH/.test(norm(r['TÍTULO'])) && !FB_EXCL_ESTADO_.test(r.ESTADO || ''); }))) { p += 3; cho.push('ese día también hay HSPU (la fuerza va primero)'); }
      (yaFB || []).forEach(function (o) { if (o.iso === iso) { p += 6; cho.push('ya va otra progresión de fuerza ese día'); } else if (Math.abs(mbDow_(o.iso) - i) === 1 && o.pierna && e.pierna) { p += 3; } });
    } else {
      if (fab && fab.iso === iso) { if (e.comp.prep && modo === 'comp') { p -= 8; mot.unshift('preparación justo antes del ' + e.n.toLowerCase() + ' de Fabrik'); } else { p += 4; cho.push('mismo día que el ' + e.n.toLowerCase() + ' de Fabrik'); } }
      if (modo === 'sust' && d.duro) p += 3;
    }
    p += ((d.nExtraX || {}).PM || 0) * 1.5;
    if (((d.minExtraX || {}).PM || 0) + (modo === 'prog' ? e.min : e.comp.min) > EXTRAS_MAX_.min + 5) { p += 4; cho.push('pasaría de ' + EXTRAS_MAX_.min + '′ de extras en esa sesión'); }
    lista.push({ iso: iso, dia: diaDe_(iso), turno: 'PM', puntos: p, motivos: mot, choques: cho, sinManana: !man && fabPM });
  });
  lista.sort(function (a, b) { return a.puntos - b.puntos || (a.iso < b.iso ? -1 : 1); });
  return lista[0] && lista[0].puntos < 20 ? lista[0] : null;
}
function fbColocar_(E, o, e, h) {
  E.colocar(o, E.candDe(o), h);
  // fuerza antes que los microbloques del día (MB7, MB2, MB8…); anillas, justo antes de la clase; días sin mañana, tras la clase (sin metcon)
  var mb = E.nuevos.filter(function (x) { return x !== o && celdaIso_(x.FECHA) === h.iso && x.TURNO === 'PM' && x._mb; }).map(function (x) { return ordenNum_(x.ORDEN); });
  var fab = E.plan.filter(function (r) { return celdaIso_(r.FECHA) === h.iso && norm(r.ORIGEN) === 'FABRIK' && r.TURNO !== 'AM' && !FB_EXCL_ESTADO_.test(r.ESTADO || ''); }).map(function (r) { return ordenNum_(r.ORDEN); });
  var f0 = fab.length ? Math.min.apply(null, fab) : 0, r2 = function (x) { return Math.round(x * 100) / 100; };
  if (h.sinManana) { o.ORDEN = r2(Math.max.apply(null, fab) + 0.6); o['POR QUÉ (cursiva)'] = String(o['POR QUÉ (cursiva)']).replace(/antes de la clase \(la clase siempre lo último\);? ?/, ''); }
  else if (f0 && e.anillas) o.ORDEN = r2(f0 - 0.35);
  else if (f0) { var antes = mb.filter(function (x) { return x < f0; }); o.ORDEN = r2((antes.length ? Math.min.apply(null, antes) : f0) - (o._fbc ? 0.05 : 0.07)); }
  else o.ORDEN = r2((mb.length ? Math.min.apply(null, mb) : 80) - 0.1);
  delete o._fbc;
}
// ---------- 6 · la semana ----------
/**
 * Lo llama generarExtras_ tras el relleno y el ajuste de los extras. E = { lunes, ctx, colocar, candDe, nuevos, log, sim, permitidos, OP, MBE, plan, EXC }.
 * Devuelve { diagnostico, activas, nuevas, bloques } (también para la simulación).
 */
function fuerzaBaseSemana_(E) {
  var out = { diagnostico: [], activas: [], nuevas: [], bloques: [], sustituidas: [] };
  if (!fbActiva_()) { E.log.push('Fuerza base: desactivada (APP · CONFIG › fuerza_base_activa)'); return out; }
  if (E.EXC) { E.log.push('Fuerza base: semana sin requisito semanal (' + E.EXC + ')'); return out; }
  var lunes = E.lunes, plan = E.plan, sello = 'auto ' + ahora_();
  var diag = out.diagnostico = fbDiagnostico_(plan, lunes), fabS = fbFabrikSemana_(plan, lunes), filas = fbFilas_(E.sim);
  var vig = {}; try { vig = marcasVigentes_(listar_(HOJAS.MARCAS)); } catch (e) {}
  var activas = fbActivas_(filas, lunes, E.sim), yaFB = [], escribir = [];
  var nombre = function (c) { return FB_POR_[c].n.toLowerCase(); };
  var bloque = function (e, titulo, cont, min, inten, cods, porque) {
    return { ORIGEN: 'EXTRA', 'TÍTULO': titulo, CONTENIDO: cont, INTENSIDAD: inten, MIN: min, 'CÓDIGOS': cods, 'POR QUÉ (cursiva)': porque,
      'CIENCIA (técnica · fisiología · biología)': e.ciencia, INTERFERENCIAS: e.interf, CANTIDAD: '' };
  };
  var colocarSesion = function (a, motivo) {   // a = { e, k, n, base, row|nueva }
    var e = a.e, et = FB_SEMANAS_TXT_[a.n][a.k], fab = fabS[e.c];
    if (fab) {   // Fabrik manda: complemento sin fatiga y la progresión cuenta la sesión de Fabrik
      var oc = bloque(e, 'FUERZA BASE · Fabrik manda · ' + e.comp.t, e.comp.c + '\n\nRegistra: cómo lo notaste (0–10)', e.comp.min, '🟢 Calidad', 'FC' + e.c.slice(2),
        'Fabrik manda: el ' + diaDe_(fab.iso).toLowerCase() + ' ' + isoAFecha(fab.iso).slice(0, 5) + ' Fabrik trae «' + fab.titulo + '», que cuenta como la ' + et + ' de tu progresión de ' + nombre(e.c) + '. Aquí va un complemento que no añade fatiga ni interferencia. ' + motivo);
      oc._fbc = true;
      var hc = fbHueco_(E, e, 'comp', fab, yaFB);
      if (hc) { fbColocar_(E, oc, e, hc); out.bloques.push(oc); }
      out.sustituidas.push({ codigo: e.c, ejercicio: e.n, fabrik: fab.titulo, fecha: fab.iso, complemento: e.comp.t, colocado: hc ? hc.iso : '' });
      E.log.push('Fuerza base · ' + e.n + ' ' + et + ': Fabrik manda (' + fab.titulo + ' ' + isoAFecha(fab.iso).slice(0, 5) + ') → complemento' + (hc ? ' ' + hc.dia.slice(0, 3).toLowerCase() : ' sin hueco'));
      return 'Fabrik manda · ' + isoAFecha(fab.iso).slice(0, 5) + ' «' + fab.titulo + '» · ID ' + fab.id + (hc ? ' · complemento ' + oc.ID : '');
    }
    var rp = 1; try { rp = opRampa_(sumarDias(lunes, 3), e.op); } catch (eR) {}   // v0.39 · rampa 60 → 80 → 100 % desde la fecha de la clínica
    var baseR = rp > 0 && rp < 1 ? fbKg_(a.base, rp) : a.base;
    var cont = 'PROGRESIÓN DE FUERZA BASE · ' + e.n.toUpperCase() + ' · ' + et.toUpperCase() + ' (ciclo ' + a.ciclo + ', ' + a.n + ' semanas)' + (baseR !== a.base ? '\nRAMPA DE VUELTA ' + Math.round(rp * 100) + ' %: base ' + baseR + ' kg en vez de ' + a.base + ' kg (fecha de la clínica + rampa 60 → 80 → 100 %).' : '') + '\n\n' + fbContenido_(e, a.k, a.n, baseR) + '\n\nRegistra: kg, series × reps y RPE de cada serie' + (a.k === a.n - 1 ? ' (el RPE del single decide el ciclo siguiente)' : '');
    var o = bloque(e, 'FUERZA BASE · ' + e.n + ' · ' + et, cont, e.min, a.k === a.n - 1 ? '🟠 Fuerza · RPE 8–9' : '🟠 Fuerza', e.c, motivo);
    var h = fbHueco_(E, e, 'prog', null, yaFB);
    if (!h) { E.log.push('Fuerza base · ' + e.n + ' ' + et + ': sin hueco que respete la colocación'); return 'Sin hueco · ' + isoAFecha(lunes).slice(0, 5); }
    fbColocar_(E, o, e, h); out.bloques.push(o); yaFB.push({ iso: h.iso, pierna: e.pierna });
    E.log.push('Fuerza base · ' + e.n + ' ' + et + ' → ' + h.dia.slice(0, 3).toLowerCase() + ' PM');
    return 'Plan · ' + isoAFecha(h.iso).slice(0, 5) + ' · ID ' + o.ID;
  };
  // 6.1 · las que siguen activas
  activas = activas.filter(function (a) {   // v0.49 · pistols son S (Pablo 07/12): mientras S-PISTOL esté en el catálogo, FB13 no sigue; una sola fuente, el ciclo S
    if (!fbSManda_(a.e)) return true;
    if (!E.sim) escribir.push({ fila: a.row._fila, o: { ESTADO: 'Cancelada', MOTIVO: (String(a.row.MOTIVO || '') + ' · S manda: los pistols los lleva el ciclo S-PISTOL').replace(/^ · /, ''), ACTUALIZADO: ahora_() } });
    E.log.push('Fuerza base · ' + a.e.n + ': S manda (ciclo S-PISTOL)'); return false;
  });
  activas.forEach(function (a) {
    var e = a.e, st = fbOpSemana_(E.OP, e, lunes);
    a.base = parseFloat(String(a.row['RM BASE (kg)']).replace(',', '.')) || 0; a.ciclo = parseInt(a.row.CICLO, 10) || 1;
    if (st !== 'ok') {   // modo operación: la progresión espera una semana y va el sustituto permitido (si lo hay)
      if (st === 'sust') { var os = bloque(e, 'FUERZA BASE · ' + e.n + ' · sustituto (modo operación)', e.sust + '\n\nRegistra: carga, reps y cómo respondió la zona a las 24 h', 10, '🟢 Calidad', 'FC' + e.c.slice(2), 'Modo operación: la clínica aún no ha dado los permisos que pide el ' + nombre(e.c) + ' (' + e.op.join(', ').replace(/_/g, ' ') + '). Va el sustituto permitido y la progresión espera.');
        os._fbc = true; var hs = fbHueco_(E, e, 'sust', null, yaFB); if (hs) { fbColocar_(E, os, e, hs); out.bloques.push(os); } }
      if (!E.sim) escribir.push({ fila: a.row._fila, o: { INICIO: isoAFecha(sumarDias(celdaIso_(a.row.INICIO), 7)), 'SE COMPLETA': isoAFecha(sumarDias(celdaIso_(a.row['SE COMPLETA']), 7)), ACTUALIZADO: ahora_() } });
      E.log.push('Fuerza base · ' + e.n + ': en espera por el modo operación'); return;
    }
    var hecho = colocarSesion(a, 'Semana ' + (a.k + 1) + ' de ' + a.n + ' de la progresión que empezó el ' + isoAFecha(celdaIso_(a.row.INICIO)).slice(0, 5) + ' (' + (a.row.MOTIVO || '') + ').');
    out.activas.push({ codigo: e.c, ejercicio: e.n, semana: a.k + 1, de: a.n, hecho: hecho });
    if (!E.sim) { var upd = { ACTUALIZADO: ahora_() }; upd['S' + (a.k + 1)] = hecho; escribir.push({ fila: a.row._fila, o: upd }); }
  });
  // 6.2 · nuevas: sin tocar en 10–15 días, por prioridad, 1 por patrón, hasta 2 activas
  var patrones = activas.map(function (a) { return a.e.p; }), hueco = FB_MAX_ACTIVAS_ - activas.length;
  var cand = diag.filter(function (x) { return x.sinTocar && !activas.some(function (a) { return a.e.c === x.codigo; }); }).sort(function (a, b) { return a.prio - b.prio; });
  cand.forEach(function (x) {
    if (hueco <= 0) return; var e = FB_POR_[x.codigo]; if (patrones.indexOf(e.p) >= 0) return;
    if (fbSManda_(e)) { E.log.push('Fuerza base · ' + e.n + ': S manda (ciclo S-PISTOL)'); return; }
    var st = fbOpSemana_(E.OP, e, lunes);
    if (st === 'no') { E.log.push('Fuerza base · ' + e.n + ': bloqueado esta semana por el modo operación'); return; }
    var desde = x.ultima ? 'sin tocar desde el ' + isoAFecha(x.ultima).slice(0, 5) + ' («' + x.titulo + '», hace ' + x.dias + ' días)' : 'sin tocar en los últimos ' + FB_MIRA_ + ' días (no aparece en APP · PLAN)';
    if (st === 'sust') {   // ni siquiera empieza: sustituto permitido
      var os = bloque(e, 'FUERZA BASE · ' + e.n + ' · sustituto (modo operación)', e.sust + '\n\nRegistra: carga, reps y cómo respondió la zona a las 24 h', 10, '🟢 Calidad', 'FC' + e.c.slice(2), 'Detección: ' + desde + '. Modo operación: faltan permisos de la clínica (' + e.op.join(', ').replace(/_/g, ' ') + '), así que va el sustituto permitido en vez de la progresión.');
      os._fbc = true; var hs = fbHueco_(E, e, 'sust', null, yaFB); if (hs) { fbColocar_(E, os, e, hs); out.bloques.push(os); }
      patrones.push(e.p); hueco--; return;
    }
    // 3 semanas si el modo operación las deja enteras; si solo quedan 2, 2; si queda 1, no empieza
    var n = 0; for (var s = 0; s < 3; s++) { if (fbOpSemana_(E.OP, e, sumarDias(lunes, 7 * s)) === 'ok') n++; else break; }
    if (n < 2) { E.log.push('Fuerza base · ' + e.n + ': no caben 2 semanas antes del parón del modo operación'); return; }
    var b = fbBase_(e, filas, vig), a = { e: e, k: 0, n: n, base: b.kg, ciclo: b.ciclo };
    var motivo = 'Detección: ' + desde + '. Prioridad ' + e.prio + ' de 16 (' + e.p.toLowerCase() + ')' + (b.ciclo > 1 ? '; ciclo ' + b.ciclo + (b.ajuste > 1 ? ' con +' + String(Math.round((b.ajuste - 1) * 1000) / 10).replace('.', ',') + ' % por la última realización' : '') : '') + '.';
    var hecho = colocarSesion(a, motivo + ' Semana 1 de ' + n + '.');
    if (/^Sin hueco/.test(hecho)) return;
    var id = 'fb' + lunes.replace(/-/g, '').slice(2) + e.c.slice(2), fila = { ID: id, 'CÓDIGO': e.c, EJERCICIO: e.n, 'PATRÓN': e.p, INICIO: isoAFecha(lunes), SEMANAS: String(n), CICLO: String(b.ciclo), 'RM BASE (kg)': b.kg ? String(b.kg) : '',
      'SEMANA 1': fbContenido_(e, 0, n, b.kg), 'SEMANA 2': fbContenido_(e, 1, n, b.kg), 'SEMANA 3': n === 3 ? fbContenido_(e, 2, n, b.kg) : '—', S1: hecho, S2: '', S3: n === 3 ? '' : '—',
      ESTADO: 'Activa', MOTIVO: motivo, 'SE COMPLETA': isoAFecha(sumarDias(lunes, 7 * n - 1)), COMPLETADA: '', 'RPE REALIZACIÓN': '', 'AJUSTE SIGUIENTE': '', ACTUALIZADO: ahora_() };
    out.nuevas.push({ codigo: e.c, ejercicio: e.n, semanas: n, base: b.kg, motivo: motivo, hecho: hecho, fila: fila });
    patrones.push(e.p); hueco--;
    if (!E.sim) escribir.push({ nueva: fila });
  });
  if (!out.activas.length && !out.nuevas.length) E.log.push('Fuerza base: nada sin tocar en ' + FB_VENTANA_ + ' días o sin presupuesto');
  if (!E.sim && escribir.length) {
    var ids = {}; filas.forEach(function (r) { ids[r.ID] = r; });
    escribir.forEach(function (w) {
      if (w.nueva) { if (ids[w.nueva.ID]) actualizarFila_(HOJAS.FUERZA_BASE, ids[w.nueva.ID]._fila, w.nueva); else anadirFila_(HOJAS.FUERZA_BASE, w.nueva); }
      else actualizarFila_(HOJAS.FUERZA_BASE, w.fila, w.o);
    });
  }
  return out;
}
