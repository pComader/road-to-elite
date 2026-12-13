// =====================================================================================================
//  44 · CIENCIA POR TIPO DE BLOQUE · fichas «POR QUÉ» y «CIENCIA» profundas y contrastadas, con fuentes
//
//  Sustituye a los textos genéricos de CIENCIA_TIPO (06) cuando el tipo tiene ficha; si no la tiene, 06 usa el texto antiguo.
//  · Las referencias [R01]–[R59] son las del manual de rendimiento híbrido (se reutilizan tal cual, con su DOI/PMID).
//  · Las [X01]–[X24] son estudios añadidos tras comprobar su identificador (DOI o PMID) en la fuente original.
//  · Cada ficha dice el nivel de evidencia (directa CrossFit/HIFT o HYROX · indirecta · aplicación/interpretación).
//  Solo ciencia general: aquí no hay datos personales ni de salud de nadie.
// =====================================================================================================
var CIENCIA_BLOQUES_ = {
  fuentes: {
    R03: { c: "Currier BS, et al. (2023). Resistance training prescription for muscle strength and hypertrophy in healthy adults: a systematic review and Bayesian network meta-analysis. British Journal of Sports Medicine 57:1211–1220.", u: "https://doi.org/10.1136/bjsports-2023-106807", n: "Indirecta" },
    R05: { c: "Blazevich AJ, Babault N (2019). Post-activation potentiation versus post-activation performance enhancement in humans. Frontiers in Physiology 10:1359.", u: "https://doi.org/10.3389/fphys.2019.01359", n: "Revisión" },
    R06: { c: "Pareja-Blanco F, et al. (2017). Effects of velocity loss during resistance training on athletic performance, strength gains and muscle adaptations. Scandinavian Journal of Medicine & Science in Sports 27:724–735.", u: "https://doi.org/10.1111/sms.12678", n: "Indirecta" },
    R07: { c: "Schumann M, et al. (2022). Compatibility of concurrent aerobic and strength training for skeletal muscle size and function: an updated systematic review and meta-analysis. Sports Medicine 52:601–612.", u: "https://doi.org/10.1007/s40279-021-01587-7", n: "Revisión" },
    R12: { c: "Dexheimer JD, et al. (2019). Physiological performance measures as indicators of CrossFit® performance. Sports 7(4):93.", u: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6524377/", n: "Directa" },
    R13: { c: "Butcher SJ, et al. (2015). Do physiological measures predict selected CrossFit® benchmark performance? Open Access Journal of Sports Medicine 6:241–247.", u: "https://doi.org/10.2147/OAJSM.S88265", n: "Directa" },
    R14: { c: "Cormie P, McGuigan MR, Newton RU (2010). Influence of strength on magnitude and mechanisms of adaptation to power training. Medicine & Science in Sports & Exercise 42(8):1566–1581.", u: "https://doi.org/10.1249/MSS.0b013e3181cf818d", n: "Indirecta" },
    R15: { c: "Bickel CS, Cross JM, Bamman MM (2011). Exercise dosing to retain resistance training adaptations in young and older adults. Medicine & Science in Sports & Exercise 43(7):1177–1187.", u: "https://doi.org/10.1249/MSS.0b013e318207c15d", n: "Indirecta" },
    R16: { c: "Pardos-Mainer E, et al. (2021). Effects of strength vs. plyometric training programs on vertical jumping, linear sprint and change of direction speed performance in female soccer players. IJERPH 18(2):401.", u: "https://doi.org/10.3390/ijerph18020401", n: "Indirecta" },
    R17: { c: "Bohm S, Mersmann F, Arampatzis A (2015). Human tendon adaptation in response to mechanical loading. Sports Medicine – Open 1:7.", u: "https://doi.org/10.1186/s40798-015-0009-9", n: "Indirecta" },
    R18: { c: "Branscheidt M, et al. (2019). Fatigue induces long-lasting detrimental changes in motor-skill learning. eLife 8:e40578.", u: "https://doi.org/10.7554/eLife.40578", n: "Indirecta, mecanística" },
    R19: { c: "Ribeiro et al. (2024). Fatigue and performance rates as decision-making criteria in pacing control during CrossFit®. Perceptual and Motor Skills.", u: "https://pubmed.ncbi.nlm.nih.gov/38635574/", n: "Directa, pequeña" },
    R21: { c: "Wilson JM, et al. (2012). Concurrent training: a meta-analysis examining interference of aerobic and resistance exercises. Journal of Strength and Conditioning Research 26(8):2293–2307.", u: "https://doi.org/10.1519/JSC.0b013e31823a3e2d", n: "Revisión" },
    R22: { c: "Seiler S (2010). What is best practice for training intensity and duration distribution in endurance athletes? IJSPP 5(3):276–291.", u: "https://doi.org/10.1123/ijspp.5.3.276", n: "Indirecta" },
    R23: { c: "Stöggl T, Sperlich B (2014). Polarized training has greater impact on key endurance variables than threshold, high intensity, or high volume training. Frontiers in Physiology 5:33.", u: "https://doi.org/10.3389/fphys.2014.00033", n: "Indirecta" },
    R26: { c: "Mølmen KS, Almquist NW, Skattebo Ø (2025). Effects of exercise training on mitochondrial and capillary growth in human skeletal muscle: a systematic review and meta-regression. Sports Medicine 55:115–144.", u: "https://pubmed.ncbi.nlm.nih.gov/39390310/", n: "Revisión amplia" },
    R27: { c: "Granata C, Jamnick NA, Bishop DJ (2018). Training-induced changes in mitochondrial content and respiratory function in human skeletal muscle. Sports Medicine 48:1809–1828.", u: "https://doi.org/10.1007/s40279-018-0936-y", n: "Revisión" },
    R28: { c: "Persinger R, et al. (2004). Consistency of the talk test for exercise prescription. Medicine & Science in Sports & Exercise 36(9):1632–1636.", u: "https://pubmed.ncbi.nlm.nih.gov/15354048/", n: "" },
    R29: { c: "Jones AM, et al. (2019). The maximal metabolic steady state: redefining the «gold standard». Physiological Reports 7(10):e14098.", u: "https://doi.org/10.14814/phy2.14098", n: "Revisión conceptual" },
    R30: { c: "Burgomaster KA, et al. (2008). Similar metabolic adaptations during exercise after low volume sprint interval and traditional endurance training in humans. Journal of Physiology 586(1):151–160.", u: "https://doi.org/10.1113/jphysiol.2007.142109", n: "Indirecta" },
    R31: { c: "Gibala MJ, et al. (2006). Short-term sprint interval versus traditional endurance training: similar initial adaptations in human skeletal muscle and exercise performance. Journal of Physiology 575(3):901–911.", u: "https://doi.org/10.1113/jphysiol.2006.112094", n: "Indirecta" },
    R32: { c: "Little JP, et al. (2010). A practical model of low-volume high-intensity interval training induces mitochondrial biogenesis in human skeletal muscle. Journal of Physiology 588(6):1011–1022.", u: "https://doi.org/10.1113/jphysiol.2009.181743", n: "Indirecta" },
    R33: { c: "Helgerud J, et al. (2007). Aerobic high-intensity intervals improve VO₂max more than moderate training. Medicine & Science in Sports & Exercise 39(4):665–671.", u: "https://doi.org/10.1249/mss.0b013e3180304570", n: "Indirecta" },
    R34: { c: "Buchheit M, Laursen PB (2013). High-intensity interval training, solutions to the programming puzzle. Part I: cardiopulmonary emphasis. Sports Medicine 43(5):313–338.", u: "https://pubmed.ncbi.nlm.nih.gov/23539308/", n: "Revisión aplicada" },
    R37: { c: "Bogdanis GC, et al. (1996). Contribution of phosphocreatine and aerobic metabolism to energy supply during repeated sprint exercise. Journal of Applied Physiology 80(3):876–884.", u: "https://doi.org/10.1152/jappl.1996.80.3.876", n: "Mecanística" },
    R38: { c: "Bogdanis GC, et al. (1998). Power output and muscle metabolism during and following recovery from 10 and 20 s of maximal sprint exercise in humans. Acta Physiologica Scandinavica 163:261–272.", u: "https://doi.org/10.1046/j.1365-201x.1998.00378.x", n: "Mecanística" },
    R39: { c: "Bishop D, Girard O, Mendez-Villanueva A (2011). Repeated-sprint ability – Part II: recommendations for training. Sports Medicine 41(9):741–756.", u: "https://pubmed.ncbi.nlm.nih.gov/21846163/", n: "Revisión aplicada" },
    R40: { c: "Bickham DC, et al. (2006). The effects of short-term sprint training on MCT expression in moderately endurance-trained runners. European Journal of Applied Physiology 96:636–643.", u: "https://doi.org/10.1007/s00421-005-0100-x", n: "Indirecta" },
    R41: { c: "Mohr M, et al. (2007). Effect of two different intense training regimens on skeletal muscle ion transport proteins and fatigue development. American Journal of Physiology – Regulatory, Integrative and Comparative Physiology 292:R1594–R1602.", u: "https://doi.org/10.1152/ajpregu.00251.2006", n: "Indirecta" },
    R42: { c: "Brooks GA (2018). The science and translation of lactate shuttle theory. Cell Metabolism 27(4):757–785.", u: "https://doi.org/10.1016/j.cmet.2018.03.008", n: "Revisión mecanística" },
    R43: { c: "Robergs RA, Ghiasvand F, Parker D (2004). Biochemistry of exercise-induced metabolic acidosis. American Journal of Physiology – Regulatory, Integrative and Comparative Physiology 287:R502–R516.", u: "https://doi.org/10.1152/ajpregu.00114.2004", n: "Revisión mecanística" },
    R44: { c: "Hunter B, Maunder E, Jones AM, Gallo G, Muniz-Pumares D (2025). Durability as an index of endurance exercise performance: methodological considerations. Experimental Physiology.", u: "https://repository.londonmet.ac.uk/10267/", n: "Revisión metodológica" },
    R45: { c: "Morin JB, et al. (2012). Mechanical determinants of 100-m sprint running performance. European Journal of Applied Physiology 112:3921–3930.", u: "https://pubmed.ncbi.nlm.nih.gov/22422028/", n: "Indirecta, biomecánica" },
    R46: { c: "Haugen T, Seiler S, Sandbakk Ø, Tønnessen E (2019). The training and development of elite sprint performance: an integration of scientific and best practice literature. Sports Medicine – Open 5:44.", u: "https://doi.org/10.1186/s40798-019-0221-0", n: "Revisión aplicada" },
    R48: { c: "Paavolainen L, et al. (1999). Explosive-strength training improves 5-km running time by improving running economy and muscle power. Journal of Applied Physiology 86(5):1527–1533.", u: "https://doi.org/10.1152/jappl.1999.86.5.1527", n: "Indirecta" },
    R49: { c: "Balsalobre-Fernández C, Santos-Concejero J, Grivas GV (2016). Effects of strength training on running economy in highly trained runners: a systematic review with meta-analysis of controlled trials. Journal of Strength and Conditioning Research 30(8):2361–2368.", u: "https://doi.org/10.1519/JSC.0000000000001316", n: "Revisión" },
    R56: { c: "Brandt T, et al. (2025). Acute physiological responses and performance determinants in Hyrox© – a new running-focused high intensity functional fitness trend. Frontiers in Physiology 16:1519240.", u: "https://doi.org/10.3389/fphys.2025.1519240", n: "Directa, pequeña" },
    R59: { c: "Bogdanis GC, et al. (1996). Effects of active recovery on power output during repeated maximal sprint cycling. European Journal of Applied Physiology 74:461–469.", u: "https://doi.org/10.1007/BF02337727", n: "Mecanística" },
    X01: { c: 'Storey A, Smith HK (2012). Unique aspects of competitive weightlifting: performance, training and physiology. Sports Medicine.', u: 'https://pubmed.ncbi.nlm.nih.gov/22873835/', n: 'Revisión (halterofilia): indirecta para CrossFit' },
    X02: { c: 'Suchomel TJ, Nimphius S, Stone MH (2016). The importance of muscular strength in athletic performance. Sports Medicine.', u: 'https://doi.org/10.1007/s40279-016-0486-0', n: 'Revisión: indirecta' },
    X03: { c: 'Suchomel TJ, Comfort P, Lake JP (2017). Enhancing the force-velocity profile of athletes using weightlifting derivatives. Strength and Conditioning Journal 39(1):10–20.', u: 'https://doi.org/10.1519/SSC.0000000000000275', n: 'Revisión aplicada: indirecta' },
    X04: { c: 'Claudino JG, Gabbett TJ, Bourgeois F, et al. (2018). CrossFit overview: systematic review and meta-analysis. Sports Medicine – Open 4:11.', u: 'https://doi.org/10.1186/s40798-018-0124-5', n: 'Directa CrossFit; calidad de evidencia baja' },
    X05: { c: 'Feito Y, Heinrich KM, Butcher SJ, Poston WSC (2018). High-intensity functional training (HIFT): definition and research implications for improved fitness. Sports 6(3):76.', u: 'https://doi.org/10.3390/sports6030076', n: 'Directa HIFT (definición)' },
    X06: { c: 'Falk Neto JH, Kennedy MD (2019). The multimodal nature of high-intensity functional training: potential applications to improve sport performance. Sports 7(2):33.', u: 'https://doi.org/10.3390/sports7020033', n: 'Directa HIFT (revisión narrativa)' },
    X07: { c: 'Fyfe JJ, Bishop DJ, Stepto NK (2014). Interference between concurrent resistance and endurance exercise: molecular bases and the role of individual training variables. Sports Medicine.', u: 'https://doi.org/10.1007/s40279-014-0162-1', n: 'Revisión mecanística: indirecta' },
    X08: { c: 'Gabbett TJ (2016). The training–injury prevention paradox: should athletes be training smarter and harder? British Journal of Sports Medicine 50(5):273–280.', u: 'https://doi.org/10.1136/bjsports-2015-095788', n: 'Revisión: indirecta (deportes de equipo)' },
    X09: { c: 'Gibala MJ, Little JP, MacDonald MJ, Hawley JA (2012). Physiological adaptations to low-volume, high-intensity interval training in health and disease. Journal of Physiology 590(5):1077–1084.', u: 'https://doi.org/10.1113/jphysiol.2011.224725', n: 'Revisión: indirecta' },
    X10: { c: 'Fredericson M, Cookingham CL, Chaudhari AM, et al. (2000). Hip abductor weakness in distance runners with iliotibial band syndrome. Clinical Journal of Sport Medicine.', u: 'https://pubmed.ncbi.nlm.nih.gov/10959926/', n: 'Indirecta: corredores, serie sin grupo control' },
    X11: { c: 'Lack S, Barton C, Sohan O, Crossley K, Morrissey D (2015). Proximal muscle rehabilitation is effective for patellofemoral pain: a systematic review with meta-analysis. British Journal of Sports Medicine 49(21):1365–1376.', u: 'https://doi.org/10.1136/bjsports-2015-094723', n: 'Revisión con metaanálisis: indirecta' },
    X12: { c: 'McKeon PO, Hertel J, Bramble D, Davis I (2015). The foot core system: a new paradigm for understanding intrinsic foot muscle function. British Journal of Sports Medicine.', u: 'https://pubmed.ncbi.nlm.nih.gov/24659509/', n: 'Revisión conceptual: indirecta' },
    X13: { c: 'Hibbs AE, Thompson KG, French D, Wrigley A, Spears I (2008). Optimizing performance by improving core stability and core strength. Sports Medicine 38(12):995–1008.', u: 'https://doi.org/10.2165/00007256-200838120-00004', n: 'Revisión: indirecta' },
    X14: { c: 'Kibler WB, Press J, Sciascia A (2006). The role of core stability in athletic function. Sports Medicine 36(3):189–198.', u: 'https://doi.org/10.2165/00007256-200636030-00001', n: 'Revisión conceptual: indirecta' },
    X15: { c: 'Markovic G (2007). Does plyometric training improve vertical jump height? A meta-analytical review. British Journal of Sports Medicine 41(6):349–355.', u: 'https://doi.org/10.1136/bjsm.2007.035113', n: 'Metaanálisis: indirecta' },
    X16: { c: 'Gastin PB (2001). Energy system interaction and relative contribution during maximal exercise. Sports Medicine 31(10):725–741.', u: 'https://doi.org/10.2165/00007256-200131100-00003', n: 'Revisión fisiológica: indirecta' },
    X18: { c: 'Meixner B, Filipas L, Holmberg HC, Sperlich B (2025). Zone 2 intensity: a critical comparison of individual variability in different submaximal exercise intensity boundaries. Translational Sports Medicine.', u: 'https://doi.org/10.1155/tsm2/2008291', n: 'Indirecta: 50 ciclistas' },
    X20: { c: 'Behm DG, Blazevich AJ, Kay AD, McHugh M (2016). Acute effects of muscle stretching on physical performance, range of motion, and injury incidence in healthy active individuals: a systematic review. Applied Physiology, Nutrition, and Metabolism 41(1):1–11.', u: 'https://pubmed.ncbi.nlm.nih.gov/26642915/', n: 'Revisión sistemática: indirecta' },
    X21: { c: 'Williamson T, Price P (2021). A comparison of muscle activity between strict, kipping and butterfly pull-ups. Journal of Sport and Exercise Science 5(2):149–155.', u: 'https://doi.org/10.36905/jses.2021.02.08', n: 'Directa en el gesto, n = 11 (EMG)' },
    X22: { c: 'Scapula kinematics of pull-up techniques: avoiding impingement risk with training changes (2016). Journal of Science and Medicine in Sport 19(8):629–635.', u: 'https://doi.org/10.1016/j.jsams.2015.08.002', n: 'Directa en el gesto, n = 11 (cinemática)' },
    X23: { c: 'Devise M, Lechaptois C, Berton E, Vigouroux L (2022). Effects of different hangboard training intensities on finger grip strength, stamina, and endurance. Frontiers in Sports and Active Living 4:862782.', u: 'https://doi.org/10.3389/fspor.2022.862782', n: 'Indirecta: 54 escaladores, ensayo aleatorizado' },
    X24: { c: 'Lyons TS, Navalta JW, Stone WJ (2020). Evaluation of repetitive jumping intensity on the Digi-Jump machine. International Journal of Exercise Science 13(2):818–825.', u: 'https://doi.org/10.70252/WPMP5316', n: 'Indirecta: salto repetitivo, no comba real' }
  },

  // tipos antiguos de 06 (tipoBloque_) → ficha por defecto
  alias: { gimnasticos: 'gimnastico_tiron', metcon: 'metcon_medio' },

  tipos: {
    haltero: {
      nombre: 'Halterofilia (snatch · clean · jerk)',
      rendimiento: 'Barra más rápida y estable en snatch, clean y jerk; las cargas fijas de los WODs pesan menos en términos relativos y la fuerza se convierte en potencia útil.',
      porque: 'El haltero es lo más técnico y veloz del día: se trabaja en fresco, con descansos amplios y calidad, porque la velocidad de barra y la posición mandan más que la fatiga. Bien hecho construye potencia (fuerza × velocidad) con poco daño muscular.',
      ciencia: 'Técnica: barra cerca, extensión completa, segundo tirón veloz y recepción estable; se aprende en fresco porque la fatiga entorpece la adquisición de la habilidad [R18]. Fisiología: los derivados del halterofilia se eligen por su perfil fuerza-velocidad (más carga para fuerza, menos carga y más velocidad para tasa de desarrollo de fuerza y potencia) [X03], y la fuerza máxima se asocia a mejor salto, sprint y cambio de dirección [X02]. Biología: la ganancia de potencia con entrenamiento balístico es mayor cuanto más fuerte se parte [R14], y la adaptación es sobre todo neural (reclutamiento y frecuencia de disparo de unidades de alto umbral), con poca hipertrofia. El levantamiento olímpico tiene exigencias propias de técnica y potencia que justifican trabajarlo aparte de la fuerza general [X01].',
      mejora: 'Porcentaje de repeticiones válidas en las series pesadas (≥80 %); 1RM o mejor marca a cargas medias; velocidad o altura de barra (o vídeo lateral cada 8 semanas); menos fallos de posición cuando hay fatiga.',
      evidencia: 'Mixta. Indirecta (halterofilia y deporte de potencia) para casi todo; directa solo en que la fuerza predice WODs con barra, con muestras pequeñas.',
      f: ['X01', 'X03', 'X02', 'R14', 'R18']
    },
    fuerza: {
      nombre: 'Fuerza (sentadilla · peso muerto · press)',
      rendimiento: 'Las cargas fijas de WOD (thruster, clean, peso muerto) cuestan menos esfuerzo relativo; más potencia de pierna y cadera; reserva que sostiene el resto de la semana.',
      porque: 'La fuerza máxima es la reserva sobre la que se apoya todo lo demás: con más fuerza, cada carga de un WOD es un porcentaje menor de tu máximo. Se entrena con calidad y sin fallo, y se mantiene con menos volumen si se conserva la intensidad.',
      ciencia: 'Técnica: trayectoria estable, bracing y recorrido completo en cada repetición. Fisiología: la fuerza se asocia a mejor salto, sprint, cambio de dirección y rendimiento deportivo [X02]; en crossfitters entrenados la sentadilla predijo Fran y la fuerza predijo Grace y Fran, mientras que VO₂máx o Wingate no lo hicieron [R12] [R13]. Biología: reclutamiento de unidades de alto umbral y, con más volumen, hipertrofia; el resultado depende de la dosis (series, carga, cercanía al fallo) y no existe un único rango de repeticiones óptimo [R03]. El mantenimiento exige conservar la intensidad más que el volumen [R15].',
      mejora: 'RM estimado o carga en repeticiones fijas (p. ej. 3×5) a RIR 1–2; velocidad de barra a carga fija; tiempo en un WOD con carga fija (menos pausas).',
      evidencia: 'Directa solo para la asociación fuerza–benchmarks (14–17 atletas, transversal: orienta, no demuestra causa); la dosis y el mantenimiento son evidencia indirecta (población general).',
      f: ['X02', 'R12', 'R13', 'R03', 'R15']
    },
    gimnastico_tiron: {
      nombre: 'Gimnástico de tirón (RMU · BMU · C2B · cuerda · T2B)',
      rendimiento: 'Más repeticiones sin romper en WODs de tirón, transición del muscle-up fiable con fatiga y menos energía por repetición (kip eficiente).',
      porque: 'Son habilidades de coordinación y fuerza relativa: se practican en fresco y se llevan a la fatiga solo cuando el patrón está consolidado. El kip eficiente ahorra energía y el tirón estricto lastrado construye el margen de fuerza.',
      ciencia: 'Técnica: el kipping y el butterfly trasladan trabajo a caderas y piernas y reducen la demanda del tren superior frente al estricto; en una muestra pequeña la activación del tren superior fue menor y la del inferior mayor con kip [X21]. Fisiología: en gimnásticos de volumen (Cindy) ninguna medida fisiológica clásica predijo el resultado, lo que apunta a habilidad, eficiencia y resistencia local específicas [R12]; que el agarre falle antes que el dorsal es una hipótesis de trabajo (interpretación). Biología: la práctica frecuente con poca fatiga consolida el patrón motor, y la fatiga empeora el aprendizaje [R18]. Los agarres anchos o invertidos se asocian a una cinemática de escápula con más riesgo de pinzamiento, por eso se cuida el rango y el volumen [X22]. No hay ensayos específicos de RMU, BMU o cuerda: la progresión estricto lastrado → kip → fatiga es una aplicación.',
      mejora: 'Repeticiones sin romper en fresco y tras un esfuerzo previo (misma anilla y separación); asistencia necesaria en estricto (banda → sin banda); 3RM de dominada y fondo lastrados; tiempo a altura fija en cuerda.',
      evidencia: 'Indirecta: EMG y cinemática del gesto en 11 personas más aplicación del manual; sin estudios directos de muscle-up o cuerda en CrossFit.',
      f: ['X21', 'X22', 'R18', 'R12']
    },
    empuje_invertido: {
      nombre: 'Empuje invertido (HSPU · pino · HSW)',
      rendimiento: 'Más HSPU y metros de HSW sin caída ni singles cuando hay fatiga; hombro y muñeca preparados para el volumen.',
      porque: 'El empuje invertido limita por la fuerza de bloqueo (tríceps, deltoides), el control escapular y el equilibrio. Se reparte en series cortas con pausa y se cuida el volumen semanal para que el hombro llegue fresco.',
      ciencia: 'Técnica: cuerpo en línea, manos a la anchura de hombros y control de la cabeza y del apoyo; holds y wall climbs entrenan la posición. Fisiología: en gimnásticos de volumen ninguna medida fisiológica clásica predijo el rendimiento, lo que apunta a resistencia local de hombro y tríceps y a habilidad [R12], y la fuerza general se asocia a mejor rendimiento deportivo [X02]. Biología: aprender con poca fatiga y consolidar con fatiga moderada, porque la fatiga perjudica la adquisición de la habilidad [R18]. Salir en series submáximas (≈30–40 % del máximo estricto en 1′) es una regla operativa de pacing, alineada con que una estrategia controlada conservó mejor la producción que salir al máximo en un benchmark de CrossFit [R19]. No hemos hallado estudios que midan HSPU o HSW de forma directa en CrossFit, y los EMG de flexiones no equivalen al pino (interpretación).',
      mejora: 'Repeticiones por serie en fatiga sin singles; HSPU estrictos frescos (con déficit creciente); metros de HSW sin caída y tiempo por tramo; tramos sin apnea.',
      evidencia: 'Indirecta y de aplicación: sin estudios directos de HSPU/HSW; el pacing se apoya en un estudio directo pequeño (13 competidores) [R19].',
      f: ['R12', 'X02', 'R18', 'R19']
    },
    metcon_corto: {
      nombre: 'Metcon corto (<8′)',
      rendimiento: 'Potencia y capacidad glucolítica en esfuerzos cortos; mejor reparto de series y transiciones en WODs que dependen de la fuerza con barra.',
      porque: 'En menos de 8′ mandan la fuerza y la capacidad de sostener potencia alta: se sale fuerte pero sin llegar al fallo en la primera serie. Es duro y necesita 24–48 h antes de repetir algo igual.',
      ciencia: 'Técnica: tandas decididas de antemano (se rompe antes del fallo) y transiciones cortas. Fisiología: en esfuerzos máximos la contribución aeróbica y la anaeróbica se igualan hacia los 75 s, antes de lo que se creía [X16]; en un benchmark corto con barra (Fran) la sentadilla fue el mejor predictor de entre varias medidas [R12]. Biología: fosfocreatina y glucólisis dominan los primeros minutos, y la fatiga se relaciona más con protones, fosfato inorgánico y manejo iónico que con el lactato en sí [R43]. El HIFT es multimodal y mejora capacidad aeróbica, anaeróbica y resistencia muscular sobre todo en población recreativa, con resultados mixtos en fuerza y potencia [X06]; en CrossFit la calidad de la evidencia disponible es baja [X04].',
      mejora: 'Tiempo o repeticiones en un WOD corto de referencia con la misma carga; diferencia entre la primera y la última serie (≤10 %, regla operativa); RPE a ritmo comparable.',
      evidencia: 'Directa pero débil (HIFT/CrossFit, muestras pequeñas y calidad baja [X04]); los mecanismos son indirectos.',
      f: ['X16', 'R12', 'X06', 'R43', 'X04']
    },
    metcon_medio: {
      nombre: 'Metcon medio (8–20′)',
      rendimiento: 'Capacidad de repetir esfuerzos y sostener un ritmo mixto; transiciones eficientes; menos caída de potencia de una ronda a otra.',
      porque: 'Es el territorio central del CrossFit: la clave es el ritmo y el fraccionamiento, no el sprint inicial. Entrenas a decidir tandas y pausas antes de que el cuerpo lo imponga.',
      ciencia: 'Técnica: fraccionar en series sostenibles (p. ej. 4-4-3 mejor que 6 más singles) y no mantener la intensidad máxima desde el primer minuto. Fisiología: pasados ~75 s la contribución aeróbica pasa a ser la mayor [X16], y en WODs con carrera el VO₂máx explicó ~68 % de la varianza en un estudio pequeño (Nancy) [R12]. Biología: la fatiga se relaciona más con protones, fosfato y manejo iónico que con el lactato [R43], y el lactato se oxida como combustible mientras se sigue trabajando [R42]. En Fight Gone Bad (13 competidores regionales) la estrategia controlada conservó mejor la producción en las últimas rondas que la salida all-out [R19].',
      mejora: 'Mismo tiempo de trabajo en cada ronda (diferencia ≤10 %, regla operativa); rondas y repeticiones en un WOD de referencia; RPE a ritmo comparable; segundos de transición entre estaciones.',
      evidencia: 'Mixta: directa (CrossFit) para el pacing y la predicción por VO₂máx, ambas con n pequeño; la fisiología es indirecta.',
      f: ['X16', 'R12', 'R19', 'R43', 'R42']
    },
    metcon_largo: {
      nombre: 'Metcon largo (>20′)',
      rendimiento: 'Resistencia muscular y aeróbica en WODs largos y en formatos tipo HYROX; durabilidad (menos deterioro del ritmo tras trabajo prolongado).',
      porque: 'Pasados 20′ manda el motor aeróbico y el pacing. Se entrena a un ritmo sostenible: salir fuerte hipoteca el final.',
      ciencia: 'Técnica: ritmo constante, respiración controlada y pausas planificadas. Fisiología: a partir de ~2′ la contribución aeróbica es la mayor [X16], y el VO₂máx predijo el WOD largo con carrera (Nancy) [R12]. Biología: el volumen aeróbico acumulado aumenta mitocondrias y capilares [R26]; la durabilidad (cuánto cae el rendimiento tras un trabajo previo prolongado) es un concepto distinto del VO₂máx en fresco y se evalúa comparando condiciones [R44]. En HYROX, un estudio de simulación con 11 recreativos describe las respuestas fisiológicas agudas y los determinantes del rendimiento de un formato centrado en la carrera (muestra pequeña) [R56].',
      mejora: 'Ritmo medio por tercios (el último no peor que el primero −5 %, regla operativa); FC y RPE a ritmo fijo; tiempo total en el WOD de referencia; técnica en el último cuarto.',
      evidencia: 'Mixta: directa (CrossFit/HYROX) pero pequeña y observacional; la durabilidad y la adaptación mitocondrial son indirectas.',
      f: ['X16', 'R12', 'R26', 'R44', 'R56']
    },
    interferencia_emom: {
      nombre: 'Interferencia / EMOM',
      rendimiento: 'Mantener técnica y potencia con fatiga cruzada (DU→thruster, carrera→thruster, assault→OH) y tolerar la fatiga entre movimientos.',
      porque: 'Un EMOM de interferencia encadena un movimiento que cansa con otro que lo necesita y obliga a gestionar ritmo y técnica con fatiga real. Se programa con carga moderada: el objetivo es la calidad, no el fallo.',
      ciencia: 'Técnica: carga ligera o media y repeticiones fijas por minuto que dejen 10–20″ libres; si la técnica se rompe, se corta. Fisiología: el HIFT combina movimientos multimodales y estresa varios sistemas a la vez [X05] [X06]. Biología: la fatiga perjudica la adquisición de habilidades, por eso la práctica técnica va en fresco y la de fatiga se dosifica aparte [R18]. Respecto a la interferencia con otros estímulos: el entrenamiento concurrente es compatible con ganar fuerza e hipertrofia, pero la potencia explosiva es lo más vulnerable [R07], y las variables de cada sesión (modalidad, intensidad, volumen, frecuencia, orden) modulan cuánto interfiere [X07]. No hay ensayos de EMOMs de interferencia como tales: el formato es una aplicación.',
      mejora: 'Último minuto igual de rápido que el primero; repeticiones válidas por minuto; minutos con ≥10″ libres; fallos técnicos.',
      evidencia: 'Indirecta: HIFT general y entrenamiento concurrente en otras poblaciones; el EMOM de interferencia es una aplicación del manual.',
      f: ['X05', 'X06', 'R18', 'R07', 'X07']
    },
    z2_carrera: {
      nombre: 'Z2 de carrera',
      rendimiento: 'Base aeróbica: recuperar antes entre rondas, tramos de carrera (300–600 m) de un WOD con menos coste y más tolerancia al impacto; en HYROX, sostener el ritmo en los kilómetros.',
      porque: 'La Z2 es volumen aeróbico con poca perturbación aguda: se acumula mucho tiempo sin comprometer la fuerza de los días clave. Tiene que ser realmente suave (test del habla); si no, se convierte en otra sesión media.',
      ciencia: 'Técnica: cadencia cómoda, zancada corta y relajada; se guía por sensación y FC, no por un ritmo fijo (el calor lo sube). Fisiología: por debajo del primer umbral se puede hablar con frases completas (test del habla) [R28], y los marcadores de «zona 2» (%FCmáx, lactato, VT1, FatMax) varían mucho entre personas, así que conviene individualizarlos [X18]. Biología: el volumen se asocia a más contenido mitocondrial y la intensidad a mejor función respiratoria [R27]; el entrenamiento continuo y el interválico aumentan mitocondrias y capilares, y la ventaja de la Z2 es acumular volumen con poca perturbación [R26]. En deportistas de resistencia, un predominio de trabajo fácil con poca intensidad funciona, sin que haya un modelo universalmente superior [R22].',
      mejora: 'Ritmo a FC fija más rápido semana a semana (o menor RPE al mismo ritmo); eficiencia (m/min por latido) estable o al alza; minutos de Z2 reales (no Z3 disfrazada); deriva de FC pequeña en la segunda mitad.',
      evidencia: 'Indirecta (deportistas de resistencia, ciclistas); directa en HYROX solo para el contexto de carrera, con muestras pequeñas.',
      f: ['R28', 'X18', 'R27', 'R26', 'R22']
    },
    z2_ergo: {
      nombre: 'Z2 en ergómetro',
      rendimiento: 'Volumen aeróbico extra sin impacto de carrera; calorías de bike, remo o ski en WODs a menor coste; recuperación activa entre sesiones duras.',
      porque: 'Suma minutos aeróbicos con otro patrón mecánico y casi sin frenado excéntrico: útil cuando la carrera ya acumula impacto. Aun así, remo y SkiErg cargan espalda, brazos y agarre.',
      ciencia: 'Técnica: remo con piernas primero y tirón largo; bici con cadencia fluida; SkiErg con bisagra de cadera; esfuerzo RPE 2–3 con test del habla [R28]. Fisiología: el ergómetro añade demanda oxidativa sin impacto, y en el entrenamiento concurrente correr interfiere más que pedalear [R21]. Biología: continuo e interválico aumentan mitocondrias y capilares, y la transferencia entre modalidades es parcial [R26]. La recuperación activa cambia la cinética aguda del lactato, pero no repara el daño muscular ni devuelve la potencia por sí sola [R59] [R42].',
      mejora: 'Vatios o ritmo/500 m a FC fija; RPE a potencia comparable; calorías a RPE 3 sin deriva; sin fatiga residual de dorsal o agarre al día siguiente.',
      evidencia: 'Indirecta (otras poblaciones y mecanismos); el reparto Z2/ergo es una aplicación del manual.',
      f: ['R28', 'R21', 'R26', 'R59', 'R42']
    },
    z4_umbral: {
      nombre: 'Z4 · umbral (tempo · fartlek · cruise)',
      rendimiento: 'Velocidad sostenible más alta (ritmo de 10 km), tramos cíclicos del WOD más controlados y más margen al salir de la carrera hacia una estación.',
      porque: 'El umbral marca el techo del esfuerzo que puedes sostener durante mucho tiempo. Trabajar justo debajo (RPE 6–7) sube ese techo con menos coste de recuperación que las series de VO₂máx.',
      ciencia: 'Técnica: ritmo estable por repetición (cruise intervals o tempo), sin acelerar al final. Fisiología: VT2, máximo estado estable de lactato y velocidad crítica son conceptos relacionados pero no idénticos, y los 2 y 4 mmol/L son solo aproximaciones [R29], por eso se prescribe por RPE y respiración y no por un número fijo. Biología: entrenar cerca del umbral eleva la velocidad sostenible y se apoya en el reciclaje de lactato como combustible (lanzadera de lactato) [R42]. Su ventaja frente a un modelo polarizado o piramidal depende de la población y del nivel [R22] [R23].',
      mejora: 'Ritmo medio de los bloques a RPE 6–7 con FC estable; si el rango obliga a superar RPE 8, se corre 5–10″/km más lento y se mantiene la dosis; tiempo en un test de 10 km.',
      evidencia: 'Indirecta (corredores y ciclistas); el ritmo exacto del umbral individual no está medido sin prueba de laboratorio.',
      f: ['R29', 'R42', 'R22', 'R23']
    },
    z5_vo2max: {
      nombre: 'Z5 · VO₂máx / series a ritmo de 2 km',
      rendimiento: 'Techo aeróbico (VO₂máx) y ritmo de 2–5 km; repetir esfuerzos exigentes cuando la respiración limita.',
      porque: 'Las series de 2–5′ cerca del VO₂máx son el estímulo más eficaz para subir el techo aeróbico. Cuestan: una sola plaza de calidad por semana, con calentamiento y vuelta a la calma.',
      ciencia: 'Técnica: mecánica a ritmo de 2–3 km, zancada elástica y relajada, sin tensar hombros. Fisiología: intervalos de 4′ al 90–95 % de la FCmáx mejoraron el VO₂máx más que el trabajo moderado [R33], y HIIT y sprints repetidos no son intercambiables porque difieren en tiempo cerca del VO₂máx, fatiga y coste neuromuscular [R34], así que se elige por especificidad y coste. Biología: mejora del gasto cardiaco (volumen sistólico), de la extracción periférica y de la función mitocondrial; un HIIT de bajo volumen produce adaptaciones musculares comparables a las del continuo moderado con mucho menos tiempo [X09]. Con calor o fatiga acumulada el ritmo se ajusta por RPE y no por el reloj (interpretación: el ritmo exacto de VO₂máx individual no está medido sin prueba).',
      mejora: 'Tiempo por repetición estable (la última igual que la primera ±2–3 %, regla operativa); RPE 8–9 sin llegar a 10; ritmo del test de 2 km y de 400 m repetidos; recuperación de FC entre series.',
      evidencia: 'Indirecta (corredores y atletas de resistencia).',
      nota: 'Reintroducción progresiva tras un parón sin correr: no se vuelve con series. Primero rodajes suaves o alternar caminar y correr durante 2–3 semanas sin dolor, luego progresivos o cuestas suaves y solo después series cortas a ritmo controlado. Sube una sola variable por semana (volumen o intensidad) y retrocede un escalón si aparece dolor o rigidez a las 24 h. En deportes de equipo, los aumentos bruscos de carga explican gran parte de la lesión no por contacto y una carga crónica sólida protege [X08]; el tejido tendinoso necesita semanas de exposición progresiva para adaptarse [R17].',
      f: ['R33', 'R34', 'X09', 'X08', 'R17']
    },
    p1_z6: {
      nombre: 'P1 · Z6 potencia con fatiga local',
      rendimiento: 'Potencia con fatiga local de piernas (wall balls, thrusters y lunges tras una máquina) y transiciones a estaciones de pierna en HYROX.',
      porque: 'Mezcla una máquina intensa con trabajo de piernas para producir potencia cuando el cuádriceps ya está cargado. Rondas de 40–50″ y se corta cuando la técnica se deforma.',
      ciencia: 'Técnica: mantener la mecánica del wall ball y del salto con piernas cargadas; se corta si una ronda pasa de 55″ o se deforma la técnica. Fisiología: los intervalos intensos de bajo volumen y el sprint interval training producen adaptaciones musculares y de rendimiento similares a las del entrenamiento de resistencia tradicional con mucho menos volumen [R30] [R31] [R32] [X09]. Biología: es plausible que mejore la tolerancia a la fatiga local y la extracción de oxígeno, pero sin medirlo (por ejemplo con NIRS) no se puede afirmar cuánto se desoxigena el músculo, ni que produzca una adaptación molecular concreta; no es un protocolo de restricción de flujo. P1 es una intención de entrenamiento, no un protocolo validado tal cual en un ensayo.',
      mejora: 'Tiempo de cada ronda estable (≤55″) con repeticiones o calorías reales; RPE local; técnica en la última ronda; respuesta a las 24 h.',
      evidencia: 'Indirecta (HIIT/SIT en otras poblaciones); el mecanismo de fatiga local es interpretación.',
      f: ['R30', 'R31', 'R32', 'X09']
    },
    p2_rsa: {
      nombre: 'P2 · Z7–Z8 sprints repetidos (RSA)',
      rendimiento: 'Repetir picos de potencia con recuperación incompleta: calorías cortas de bike, sprints finales y mantener la potencia ronda tras ronda.',
      porque: 'Sprints de ~15″ con ~1′45″ de recuperación entrenan a repetir potencia cuando la fosfocreatina aún no se ha repuesto del todo. Se corta cuando la potencia cae ~10 % o cambia la mecánica.',
      ciencia: 'Técnica: sprint en bici o ergómetro con cadencia alta desde el primer segundo y recuperación pasiva o en Z1. Fisiología: la resíntesis de fosfocreatina depende sobre todo del metabolismo oxidativo y no es completa a los 80–105″; en sprints repetidos cae la potencia y sube la contribución aeróbica [R37] [R38]. Biología: las recomendaciones para entrenar sprints repetidos combinan sprints con trabajo interválico aeróbico para mejorar la recuperación entre esfuerzos [R39]; el entrenamiento intenso puede modificar transportadores de lactato y proteínas de transporte iónico, con una respuesta específica de cada protocolo [R40] [R41]. El corte del 10 % es una regla operativa propuesta, no un valor validado.',
      mejora: 'Potencia pico y media por sprint (W) con caída <10 %; número de sprints antes del corte; potencia del último respecto al primero.',
      evidencia: 'Indirecta y mecanística (sprints repetidos en deportistas de otros deportes).',
      f: ['R37', 'R38', 'R39', 'R40', 'R41']
    },
    p3_contraste: {
      nombre: 'P3 · Z8 contraste potencia-velocidad',
      rendimiento: 'Barra más rápida con cargas medias, arrancadas explosivas y aceleración corta.',
      porque: 'Alterna una levantada ligera a máxima velocidad con un sprint breve: lo neural va en fresco y sin acumular repeticiones. Es el protocolo que menos fatiga, pero sí fatiga.',
      ciencia: 'Técnica: intención de velocidad máxima en cada repetición (power snatch o clean al 40–50 %) y sprint de 6–10″ o aceleración de 15–20 m; se corta si baja la velocidad de barra o de sprint [R06]. Fisiología: una actividad previa puede potenciar de forma transitoria un gesto explosivo (PAPE), pero también fatigarlo: depende de la carga, el descanso y el nivel [R05]. Biología: favorece el reclutamiento de unidades motoras de alto umbral y la frecuencia de disparo; la potencia depende de fuerza y velocidad y los más fuertes ganan más potencia con entrenamiento balístico [R14]. Un esfuerzo máximo de 10–12″ ya tiene contribución glucolítica: «aláctico» describe una dosis breve, no ausencia de lactato [R38].',
      mejora: 'Velocidad (o altura) de barra y tiempo de 15–20 m estables o mejores a lo largo de las rondas; sin pérdida de velocidad apreciable (>10 %, regla operativa).',
      evidencia: 'Indirecta (PAPE y potencia en deportistas); el formato P3 es una aplicación.',
      f: ['R05', 'R14', 'R38', 'R06']
    },
    p4_modelado: {
      nombre: 'P4 · modelado de potencia en metcon (VT2 ↔ Z6)',
      rendimiento: 'Seguir trabajando tras un pico de barra y mantener la potencia ronda tras ronda (la caída tras las primeras rondas).',
      porque: 'Alterna minutos de trabajo controlado y minutos de pico (snatch ligero): es el formato real de muchos WODs. El criterio de éxito es que el último minuto sea tan rápido como el primero.',
      ciencia: 'Técnica: minuto controlado a ritmo sostenible y minuto de pico con barra ligera que deje 15–20″ libres; respiración alta en el snatch. Fisiología: el lactato se transporta y se oxida como combustible mientras se sigue trabajando (lanzadera de lactato), y la fatiga se relaciona más con protones, fosfato inorgánico y manejo iónico que con el lactato en sí [R42] [R43]. Biología: una estrategia controlada conservó mejor la producción final que la salida all-out en Fight Gone Bad (13 competidores regionales; evidencia directa, pero pequeña) [R19]. Un número fijo de burpees no equivale a un VT2 en vatios: la etiqueta útil es «alternancia de trabajo controlado y picos». Ojo con el volumen total de snatches del EMOM (11 en 12′ son 66).',
      mejora: 'Último minuto par igual de rápido que el primero (diferencia ≤5–10 %, regla operativa); repeticiones válidas; calorías o potencia por pico; RPE al final.',
      evidencia: 'Mixta: directa para el pacing (n pequeño); mecanismos de lactato y fatiga, indirectos.',
      f: ['R42', 'R43', 'R19']
    },
    sprint_carrera: {
      nombre: 'Sprint de carrera (aceleraciones)',
      rendimiento: 'Velocidad máxima y aceleración; reserva de velocidad que abarata los ritmos submáximos; shuttle runs y tramos cortos de carrera.',
      porque: 'Pocas repeticiones de 15–30 m en fresco y con descanso completo: calidad neuromuscular sin acidosis. Cuenta como intensidad aunque dure poco.',
      ciencia: 'Técnica: aceleración progresiva con inclinación, apoyo bajo el centro de masas y contactos cortos, en superficie regular. Fisiología: el rendimiento en sprint depende sobre todo de aplicar fuerza horizontal contra el suelo, más que de la fuerza total [R45], y la práctica específica aporta una mecánica que el ergómetro no reproduce [R46]. Biología: el entrenamiento explosivo mejoró el 5 km por mejor economía de carrera y potencia muscular [R48], y la fuerza mejora la economía en corredores entrenados [R49]. Dos sesiones al mes son un mínimo organizativo, no una dosis óptima demostrada: los estudios suelen usar 2–3 por semana.',
      mejora: 'Tiempo en 20–30 m desde parado; velocidad máxima; técnica estable en la última repetición; sin molestias a las 24 h.',
      evidencia: 'Indirecta (velocistas y corredores).',
      nota: 'Reintroducción progresiva tras un parón sin correr: no se empieza por sprints. Primero rodajes y progresivos a ≤80 %, luego aceleraciones al 85–90 % y solo después ≥95 %. Una variable por semana, y se para ante dolor o rigidez creciente: los aumentos bruscos de carga se asocian a lesión (evidencia de deportes de equipo) [X08].',
      f: ['R45', 'R46', 'R48', 'R49', 'X08']
    },
    plio_baja_amplitud: {
      nombre: 'Pliometría de baja amplitud',
      rendimiento: 'Rigidez músculo-tendinosa y elasticidad (box jump, DU, burpee broad jump, shuttle) y mejor economía de carrera cuando se combina con fuerza.',
      porque: 'Los saltos de baja amplitud (pogos, DU, step-down) dan estímulo elástico con poco impacto por contacto. Se mantienen pocos contactos y se progresa por niveles, no por volumen de golpe.',
      ciencia: 'Técnica: contacto corto con rigidez de tobillo, tronco alto y aterrizaje silencioso; poca amplitud. Fisiología: la pliometría mejora el salto vertical (en torno a +8,7 % en el CMJ en un metaanálisis) [X15] y algunas tareas de sprint y cambio de dirección, sin superioridad universal sobre la fuerza [R16]. Biología: el tendón se adapta a la carga mecánica y al tiempo de exposición con cargas altas y semanas de progresión, por eso se sube poco a poco [R17]. En corredores, el entrenamiento explosivo mejoró la economía y el 5 km [R48]. Es el estímulo con más coste de impacto del plan: se cuenta junto con DU y saltos del WOD.',
      mejora: 'Contactos de calidad por semana frente a la meta; dolor a las 24 h ≤3/10 (regla operativa); tiempo de contacto o altura en un test de pogos; nivel de progresión alcanzado.',
      evidencia: 'Indirecta (jugadores de campo, corredores); la baja amplitud como regla de carga es una aplicación.',
      f: ['X15', 'R16', 'R17', 'R48']
    },
    warmup_movilidad: {
      nombre: 'Warm-up y movilidad',
      rendimiento: 'Mejor posición y velocidad en la sesión principal y rango útil (tobillo, cadera, torácica, hombro) sin perder potencia.',
      porque: 'Un calentamiento corto y específico sube la temperatura y activa la posición que vas a usar. Mejor dinámico y con carga progresiva que con estiramientos estáticos largos.',
      ciencia: 'Técnica: de general a específico, con los mismos patrones del bloque principal a carga creciente. Fisiología: el estiramiento estático prolongado (más de ~60 s por músculo) puede restar algo de rendimiento agudo en fuerza y potencia, mientras que el dinámico no tiene ese coste [X20]. Biología: el esfuerzo previo puede potenciar o fatigar un gesto explosivo (PAPE) según carga y descanso, por lo que las activaciones son breves y moderadas [R05]. Que el calentamiento reduzca lesiones tiene respaldo menos sólido que su efecto sobre el rendimiento agudo (interpretación): se mantiene por razones prácticas y de calidad de movimiento.',
      mejora: 'Rango o posición alcanzada (p. ej. rodilla a la pared, sentadilla overhead sin compensar); técnica estable en las primeras series de trabajo; RPE de la primera serie.',
      evidencia: 'Indirecta; aplicación del manual.',
      f: ['X20', 'R05']
    },
    cadena_pie_cadera: {
      nombre: 'Cadena pie-cadera (dedo gordo · glúteo medio · cintilla)',
      rendimiento: 'Estabilidad en carrera, saltos, zancadas y recepción del jerk, menos colapso de rodilla y base previa a la pliometría.',
      porque: 'Pie, tobillo, cadera y glúteo medio forman una cadena que absorbe y transmite fuerza en cada apoyo. Reforzarla de abajo arriba, sin fallo y con dosis semanal fija, prepara el tejido para el impacto.',
      ciencia: 'Técnica: de abajo arriba (dedo gordo y pie corto, tobillo-rodilla, abducción de cadera y glúteo medio, isquios, unilateral); control antes que carga. Fisiología: los músculos intrínsecos del pie forman un «sistema núcleo del pie» que sostiene el arco y contribuye a la función de la cadena [X12]. Biología: corredores con síndrome de la cintilla iliotibial mostraron abductores de cadera más débiles y 22 de 24 volvieron a correr sin dolor tras 6 semanas centradas en el glúteo medio (serie sin grupo control) [X10]; una revisión con metaanálisis halló que la rehabilitación proximal (cadera y glúteo) es eficaz en el dolor patelofemoral [X11]. La debilidad de cadera puede ser causa o consecuencia: la relación causal no está demostrada (interpretación).',
      mejora: 'Segundos o repeticiones por lado y carga en abducción, Copenhague y búlgara; lado más débil; dolor (0–10) durante y a las 24 h; step-down sin colapso de rodilla en vídeo.',
      evidencia: 'Indirecta (corredores y dolor patelofemoral, serie de casos); sin ensayos en CrossFit.',
      f: ['X12', 'X10', 'X11']
    },
    core_lowback: {
      nombre: 'Core y low back (musculatura que rodea la columna)',
      rendimiento: 'Transferir fuerza entre piernas y brazos con la columna neutra (sentadilla, peso muerto, snatch/jerk, DU, wall ball) y tolerar más volumen sin sobrecargar la zona lumbar.',
      porque: 'El core no son solo abdominales: es la musculatura profunda y superficial que rodea y estabiliza la columna. Trabajarlo en anti-flexión, anti-extensión y anti-rotación prepara la columna para los levantamientos y la fatiga.',
      ciencia: 'Técnica: bracing (presión intraabdominal) sin apnea prolongada, columna neutra y pelvis controlada; se progresa de estabilidad a carga. Fisiología: la estabilidad del core se plantea como eslabón de la cadena cinética que transfiere fuerzas entre extremidades [X14], y optimizarlo para el rendimiento exige distinguir estabilidad y fuerza del core [X13]. Biología: la columna se estabiliza con musculatura profunda y superficial que coopera, por lo que los ejercicios integrados (con carga, unilaterales) son más específicos que los aislados (interpretación). La asociación directa entre entrenamiento del core y rendimiento en CrossFit no está demostrada.',
      mejora: 'Tiempo de plank y side plank, reps controladas de Pallof, hollow o dead bug; técnica del peso muerto y la sentadilla en la última serie (columna neutra en vídeo); molestia lumbar al día siguiente.',
      evidencia: 'Indirecta (revisiones en deporte en general); sin estudios directos en CrossFit.',
      f: ['X13', 'X14']
    },
    agarre: {
      nombre: 'Agarre y antebrazo',
      rendimiento: 'Más repeticiones de tirón, peso muerto, farmer, sandbag y cuerda antes de soltar; el agarre deja de ser el limitador del WOD.',
      porque: 'Agarre y antebrazo se fatigan con colgados, tirones y cargas, y limitan muchos WODs de tirón. Se entrena con colgados y cargas a distintas intensidades, sin fallo diario.',
      ciencia: 'Técnica: agarre activo con escápulas en posición y tiza si hace falta; progresiones de colgado (tiempo), a una mano, pinza y falso agarre. Fisiología: en escaladores con experiencia, 4 semanas de colgados al 100 % y al 80 % de la fuerza máxima de dedos mejoraron la fuerza máxima, al 80 % y al 60 % mejoraron la resistencia, y el 80 % mejoró ambas [X23]. Biología: el antebrazo se adapta como cualquier músculo (carga, volumen y recuperación); en gimnásticos de volumen ninguna medida fisiológica clásica predijo el resultado, lo que apunta a resistencia local específica [R12]. No hay estudios de agarre específicos en CrossFit, así que su transferencia al tirón es una aplicación (interpretación).',
      mejora: 'Segundos de colgado activo y a una mano; repeticiones de dominada antes de perder el agarre; tiempo de farmer carry a carga fija; número de soltadas en un WOD.',
      evidencia: 'Indirecta (escalada) más interpretación.',
      f: ['X23', 'R12']
    },
    combo_du_wb_thruster_burpee: {
      nombre: 'Combinación DU · wall ball · thruster · burpee',
      rendimiento: 'Sostener comba, wall ball, thruster y burpee a ritmo constante en WODs de volumen, con menos pausas no previstas y mejor pacing.',
      porque: 'DU, wall ball, thruster y burpee comparten el patrón de piernas, hombros y respiración bajo fatiga con transiciones. Se entrenan como combinación para fraccionar y practicar la salida de un movimiento al siguiente.',
      ciencia: 'Técnica: DU con muñecas y salto bajo; wall ball con pecho alto y dos respiraciones antes de la comba; thruster con dip-drive, no con brazos. Fisiología: el salto repetitivo es un ejercicio cardiorrespiratorio exigente (VO₂ ≈57 % del máximo con FC del 75–86 % del máximo en una máquina de salto, similar a la comba) [X24]. Biología: el HIFT combina movimientos multimodales y estresa varios sistemas a la vez [X06], y fraccionar antes del fallo conservó mejor la producción final en un benchmark de CrossFit (13 competidores) [R19]. No hay estudios específicos de DU + wall ball + thruster ni de burpees en competición: el diseño por tandas es una aplicación.',
      mejora: 'Tiempo total de un mini-test (p. ej. 3×(30 WB + 60 DU)); fallos de comba y pausas no previstas; DU sin fallo tras el wall ball; ronda final frente a la primera (≤10 %).',
      evidencia: 'Indirecta: salto repetitivo y HIFT general; el pacing, directo pero pequeño.',
      f: ['X24', 'X06', 'R19']
    }
  },

  // códigos del catálogo de estímulos (06 · EST_BASE) → tipo de ficha. Los que no están aquí conservan su texto.
  codigos: {
    W01: 'z2_carrera', W02: 'z2_carrera', W03: 'z2_ergo', V01: 'sprint_carrera', W07: 'plio_baja_amplitud',
    C01: 'combo_du_wb_thruster_burpee', C03: 'combo_du_wb_thruster_burpee', T01: 'combo_du_wb_thruster_burpee', T02: 'combo_du_wb_thruster_burpee', T03: 'combo_du_wb_thruster_burpee',
    M33: 'combo_du_wb_thruster_burpee', M35: 'combo_du_wb_thruster_burpee', M32: 'combo_du_wb_thruster_burpee',
    C04: 'haltero', W20: 'haltero', W23: 'haltero', M05: 'haltero', M07: 'haltero', M10: 'haltero', M11: 'haltero', M17: 'haltero', M50: 'haltero', M51: 'haltero',
    W17: 'empuje_invertido', W15: 'empuje_invertido', W31: 'empuje_invertido', W32: 'empuje_invertido', W33: 'empuje_invertido', M56: 'empuje_invertido',
    W13: 'gimnastico_tiron', M49: 'gimnastico_tiron', M48: 'gimnastico_tiron', M01: 'gimnastico_tiron', M62: 'gimnastico_tiron', M36: 'gimnastico_tiron',
    W10: 'warmup_movilidad', M45: 'cadena_pie_cadera', M46: 'cadena_pie_cadera', M68: 'cadena_pie_cadera',
    M75: 'core_lowback', M08: 'core_lowback', M47: 'fuerza', M61: 'fuerza'
  }
};

/** Ficha de un tipo → {rendimiento, porque, ciencia, mejora, evidencia, nota, nombre, fuentes:[{id,cita,url,nivel}]}; null si el tipo no tiene ficha. */
function cienciaBloque_(tipo) {
  var B = CIENCIA_BLOQUES_, k = String(tipo == null ? '' : tipo);
  var t = B.tipos[k] || B.tipos[B.alias[k]];
  if (!t) return null;
  return {
    tipo: B.tipos[k] ? k : B.alias[k], nombre: t.nombre, rendimiento: t.rendimiento, porque: t.porque, ciencia: t.ciencia, mejora: t.mejora, evidencia: t.evidencia, nota: t.nota || '',
    fuentes: t.f.map(function (id) { var s = B.fuentes[id] || {}; return { id: id, cita: s.c || '', url: s.u || '', nivel: s.n || '' }; })
  };
}
/** Tipo fino de una fila/bloque de Fabrik a partir de su título y contenido y del tipo grueso de tipoBloque_ (06). null si no hay ficha. */
function cienciaTipoDe_(titulo, contenido, base) {
  var t = norm(String(titulo || '') + '\n' + String(contenido || '')), b = String(base || '');
  if (b === 'metcon') {
    if (/\bEMOM\b|\bE\d{1,2}MOM\b|\bEVERY\s*\d/.test(t) && /(ALTERN|ODD|EVEN|IMPAR|PAR\b|INTERFER)/.test(t)) return 'interferencia_emom';
    var m = 0; try { m = typeof minutosMetcon_ === 'function' ? minutosMetcon_(t) : 0; } catch (e) { m = 0; }
    return m && m < 8 ? 'metcon_corto' : m > 20 ? 'metcon_largo' : 'metcon_medio';
  }
  if (b === 'haltero') return 'haltero';
  if (b === 'fuerza') return 'fuerza';
  if (b === 'gimnasticos') {
    if (/HSPU|HANDSTAND|PINO\b|\bHSW\b|WALL WALK|WALL CLIMB/.test(t)) return 'empuje_invertido';
    if (/MUSCLE[\s-]*UP|\bRMU\b|\bBMU\b|\bC2B\b|CHEST TO BAR|\bT2B\b|TOES TO BAR|ROPE CLIMB|CUERDA|PULL[\s-]*UP|DOMINADA|LEGLESS|LEGLESS/.test(t)) return 'gimnastico_tiron';
    return null;
  }
  if (/WARM[\s-]*UP|CALENTAMIENTO|MOVILIDAD|MOBILITY/.test(norm(titulo))) return 'warmup_movilidad';
  if (/LOW BACK|LUMBAR|HOLLOW|PLANK|PLANCHA|PALLOF|CORE\b|\bABS\b/.test(t)) return 'core_lowback';
  if (/GRIP|AGARRE|FARMER|DEAD HANG|COLGADO/.test(t)) return 'agarre';
  return null;
}
/** Tipo de ficha de un estímulo del catálogo (código, nombre y contenido). null si no hay ficha. */
function cienciaPorCodigo_(codigo, nombre, contenido) {
  var c = String(codigo || '').split('|')[0], tx = norm(String(nombre || '') + ' ' + String(contenido || ''));
  if (c === 'W04') return /Z5|VO2|VO₂|SERIES|2 ?KM|\d+\s*[×X]\s*\d{3,4}\s*M/.test(tx) ? 'z5_vo2max' : 'z4_umbral';
  if (c === 'R01' || c === 'R04') {
    if (/\bP4\b|MODELADO|EMOM ALTERN/.test(tx)) return 'p4_modelado';
    if (/\bP3\b|CONTRASTE/.test(tx)) return 'p3_contraste';
    if (/\bP2\b|\bRSA\b|SPRINTS? REPETIDOS|ALL-OUT/.test(tx)) return 'p2_rsa';
    if (/\bP1\b|HIBRIDO|Z6/.test(tx)) return 'p1_z6';
    return null;
  }
  return CIENCIA_BLOQUES_.codigos[c] || null;
}
/** Texto de la columna «CIENCIA (técnica · fisiología · biología)»: ciencia + qué mejora + señal + nivel de evidencia + nota + fuentes con cita y enlace. */
function cienciaTexto_(f) {
  if (!f) return '';
  var o = [f.ciencia, '', 'Qué mejora: ' + f.rendimiento, 'Cómo saber si funciona: ' + f.mejora, 'Nivel de evidencia: ' + f.evidencia];
  if (f.nota) o.push('', f.nota);
  o.push('', 'Fuentes:');
  f.fuentes.forEach(function (s) { o.push('[' + s.id + '] ' + s.cita + (s.nivel ? ' (' + s.nivel + ')' : '') + (s.url ? ' ' + s.url : '')); });
  return o.join('\n');
}
