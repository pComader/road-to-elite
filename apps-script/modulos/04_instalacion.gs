// ===================== INSTALACIÓN =====================
/** Ejecutar desde el editor tras cada actualización: crea la copia semanal de vídeos (domingo 23:00) y el backup (domingo 23:30, Madrid) y comprueba accesos. */
/** v0.12.1 · El registro de «configurar» se guarda en APP · CONFIG › ultimo_configurar: Claude lo lee del Sheet y no hace falta pegarlo. */
/** v0.15.1 · Google a veces falla puntualmente al crear o borrar disparadores («error en el servidor»): se reintenta y, si sigue, se anota y se continúa. */
function reintentar_(f, que) {
  for (var i = 0; i < 4; i++) { try { return f(); } catch (e) { if (i === 3) { try { logc_('AVISO · ' + (que || 'operación') + ' no se pudo tras 4 intentos: ' + e); } catch (x) {} return null; } Utilities.sleep(1500 * (i + 1)); } }
}
function borrarDisp_(t) { return reintentar_(function () { ScriptApp.deleteTrigger(t); return true; }, 'borrar disparador ' + t.getHandlerFunction()); }
var LOGC_ = [];
function logc_(s) { Logger.log(s); LOGC_.push(String(s)); }
function configurar() {
  LOGC_ = ['configurar ' + CONFIG.VERSION + ' · ' + new Date().toISOString()];
  try { configurarSin_(); logc_('FIN · todo OK'); }
  catch (e) { logc_('ERROR · ' + (e && e.message || e) + (e && e.stack ? ' · ' + String(e.stack).split('\n').slice(0, 3).join(' | ') : '')); throw e; }
  finally { try { ponerConfig_('ultimo_configurar', LOGC_.join('\n').slice(0, 45000), 'Registro de la última ejecución de configurar (lo lee Claude)'); } catch (e2) { Logger.log('No se pudo guardar el registro: ' + e2); } }
}
function configurarSin_() {
  // Domingo: una sola tarea en cadena (cierre → vídeos → backup) en vez de tres con horarios cercanos.
  ScriptApp.getProjectTriggers().forEach(function (t) { if (['copiarVideosGabi', 'backupSemanal', 'cierreSemanal', 'domingoNoche'].indexOf(t.getHandlerFunction()) >= 0) borrarDisp_(t); });
  reintentar_(function () { return ScriptApp.newTrigger('domingoNoche').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(22).nearMinute(15).inTimezone(CONFIG.ZONA).create(); }, 'disparador');   // termina antes del informe de las 23:30
  logc_('OK · Carpeta de backups: ' + DriveApp.getFolderById(CONFIG.BACKUPS_ID).getName());
  // Pestaña «APP · SEMANA EN BLOQUES»: mover/intercambiar desde el Sheet y repintarla al abrirlo
  ScriptApp.getProjectTriggers().forEach(function (t) { if (['alEditarHoja', 'alAbrirHoja', 'alCambiarHoja'].indexOf(t.getHandlerFunction()) >= 0) borrarDisp_(t); });
  reintentar_(function () { return ScriptApp.newTrigger('alEditarHoja').forSpreadsheet(CONFIG.SHEET_ID).onEdit().create(); }, 'disparador');
  reintentar_(function () { return ScriptApp.newTrigger('alCambiarHoja').forSpreadsheet(CONFIG.SHEET_ID).onChange().create(); }, 'disparador alCambiarHoja');   // v0.44 · Sheet → app: cualquier cambio invalida la caché de la semana
  logc_('OK · Sincronización Sheet → app: disparadores alEditarHoja (onEdit) y alCambiarHoja (onChange) instalados; caché de la semana ≤9 min');
  reintentar_(function () { return ScriptApp.newTrigger('alAbrirHoja').forSpreadsheet(CONFIG.SHEET_ID).onOpen().create(); }, 'disparador');
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'revisarAvisos') borrarDisp_(t); });
  reintentar_(function () { return ScriptApp.newTrigger('revisarAvisos').timeBased().everyHours(1).create(); }, 'disparador');
  // v0.9: Fabrik → plan el domingo a las 23:15 y Google Calendar cada hora
  ScriptApp.getProjectTriggers().forEach(function (t) { if (['cargarFabrikDomingo', 'sincronizarCalendario'].indexOf(t.getHandlerFunction()) >= 0) borrarDisp_(t); });
  reintentar_(function () { return ScriptApp.newTrigger('cargarFabrikDomingo').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(23).nearMinute(15).inTimezone(CONFIG.ZONA).create(); }, 'disparador');
  reintentar_(function () { return ScriptApp.newTrigger('sincronizarCalendario').timeBased().everyHours(1).create(); }, 'disparador');
  // v0.15: motor diario (Fabrik → MOTOR · ANÁLISIS, Gemini) y backup completo de los jueves
  ScriptApp.getProjectTriggers().forEach(function (t) { if (['motorDiario', 'backupJueves'].indexOf(t.getHandlerFunction()) >= 0) borrarDisp_(t); });
  reintentar_(function () { return ScriptApp.newTrigger('motorDiario').timeBased().everyDays(1).atHour(4).inTimezone(CONFIG.ZONA).create(); }, 'disparador');
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'revisarVideosSiToca') borrarDisp_(t); });
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'competisLunes') borrarDisp_(t); });
  reintentar_(function () { return ScriptApp.newTrigger('competisLunes').timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(15).inTimezone(CONFIG.ZONA).create(); }, 'disparador');
  ScriptApp.getProjectTriggers().forEach(function (t) { if (['videosMartes', 'copiarVideosGabi'].indexOf(t.getHandlerFunction()) >= 0) borrarDisp_(t); });
  reintentar_(function () { return ScriptApp.newTrigger('videosMartes').timeBased().onWeekDay(ScriptApp.WeekDay.TUESDAY).atHour(6).nearMinute(0).inTimezone(CONFIG.ZONA).create(); }, 'disparador');
  // v0.35 · nutrición: .md diario (NUTRI_HOY.md + Diario) e índice de recetas a las 05:00
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'nutriDiario') borrarDisp_(t); });
  reintentar_(function () { return ScriptApp.newTrigger('nutriDiario').timeBased().everyDays(1).atHour(5).nearMinute(0).inTimezone(CONFIG.ZONA).create(); }, 'disparador');
  reintentar_(function () { return ScriptApp.newTrigger('backupJueves').timeBased().onWeekDay(ScriptApp.WeekDay.THURSDAY).atHour(BACKUP_HORA_).nearMinute(5).inTimezone(CONFIG.ZONA).create(); }, 'disparador');
  // v0.35 · feedback semanal con Gemini (domingo 21:30, antes del cierre de las 22:15) → INICIO y Motor › INFORMES
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'feedbackSemanalDomingo') borrarDisp_(t); });
  reintentar_(function () { return ScriptApp.newTrigger('feedbackSemanalDomingo').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(21).nearMinute(30).inTimezone(CONFIG.ZONA).create(); }, 'disparador feedbackSemanalDomingo');
  try { logc_('OK · Unificación: ' + unificar_()); } catch (e) { logc_('AVISO · Unificación (no se ha borrado nada): ' + e); }
  prepararHojas();
  try { MEMO = null; logc_('OK · Banco de pendientes (v0.44): ' + prepararBanco_()); } catch (e) { logc_('AVISO · Banco de pendientes: ' + e); }
  try { logc_('OK · Base de datos de WODs: ' + prepararBd_()); } catch (e) { logc_('AVISO · Base de datos de WODs: ' + e); }
  try { logc_('OK · Competis copiadas de ProgramAPP: ' + copiarCompetis_() + ' nuevas'); } catch (e) { logc_('AVISO · Competis: ' + e); }
  try { MEMO = null; logc_('OK · Buscador de competis (lunes 15:00 con competisLunes): ' + prepararBuscadorCompetis_()); } catch (e) { logc_('AVISO · Buscador de competis: ' + e); }
  try { MEMO = null; logc_('OK · APP · COMPETIS (filtros en el Sheet): ' + pintarCompetisSheet_() + ' competis'); } catch (e) { logc_('AVISO · APP · COMPETIS: ' + e); }
  try { MEMO = null; logc_('OK · APP · ESTÍMULOS EN BLOQUES: ' + pintarHojaEstimulos_(lunesDe_(hoyIso_())) + ' filas (marca REDUCIBLE / INCENTIVAR)'); } catch (e) { logc_('AVISO · Estímulos en bloques: ' + e); }
  try { MEMO = null; logc_('OK · MODO OPERACIÓN: ' + opPrepararConfig_() + ' claves nuevas en APP · CONFIG · ' + opPrepararCatalogo_() + ' estímulos/metas del modo · fase de hoy: ' + opDiario_()); } catch (e) { logc_('AVISO · Modo operación: ' + e); }
  try { logc_('OK · APRENDIZAJE: pestañas listas en Road to Elite · Motor (' + [HOJAS.APR_SEM, HOJAS.APR_ANA, HOJAS.APR_DN, HOJAS.APR_REG].filter(function (h) { return !!hojaMia_(h); }).length + ' de 4)'); } catch (e) { logc_('AVISO · Aprendizaje: ' + e); }
  try { MEMO = null; logc_('OK · v0.29 rendimiento: ' + prepararV29a_()); } catch (e) { logc_('AVISO · v0.29a: ' + e); }
  try { MEMO = null; logc_('OK · v0.29 competición: ' + prepararV29b_()); } catch (e) { logc_('AVISO · v0.29b: ' + e); }
  try { MEMO = null; logc_('OK · Sync con la app de Gabi (cada hora, en revisarAvisos): ' + prepararSyncGabi_()); } catch (e) { logc_('AVISO · Sync Gabi: ' + e); }
  try { logc_('OK · LESIONES · ADAPTACIONES: ' + prepararLesiones_() + ' propuestas nuevas (apruébalas en Road to Elite · Motor)'); } catch (e) { logc_('AVISO · Lesiones: ' + e); }
  try { logc_('OK · Motor: ' + prepararMotor_()); } catch (e) { logc_('AVISO · Motor: ' + e); }
  // v0.35 · uso de la app: pestañas «USO · APP» y «SALUD · LENTOS» en el Motor + usoMensual() el día 1 de cada mes a las 03:10 (orden del menú → APP · CONFIG › menu_orden)
  try { suenoHoja_(); logc_('OK · v0.36 · pestaña «APP · SUEÑO» lista · pool de carencias: ' + poolSincronizar_().length + ' filas nuevas en «MOTOR · POOL CARENCIAS»'); } catch (e) { logc_('AVISO · v0.36 sueño/pool: ' + e); }
  try { logc_('OK · Uso y tareas lentas: ' + prepararUsoSalud_()); } catch (e) { logc_('AVISO · Uso y tareas lentas: ' + e); }
  try { MEMO = null; logc_('OK · % por bloque e IA: ' + prepararPct_()); } catch (e) { logc_('AVISO · % por bloque e IA: ' + e); }   // v0.36
  try { MEMO = null; logc_('OK · Fuerza base (v0.37): ' + prepararFuerzaBase_()); } catch (e) { logc_('AVISO · Fuerza base: ' + e); }
  try { MEMO = null; logc_('OK · Dosis eficaz (v0.39): ' + prepararDosis_()); } catch (e) { logc_('AVISO · Dosis: ' + e); }
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'procesarDiferido') borrarDisp_(t); });   // v0.40 · trabajo diferido tras guardar (Gabi, RESUMEN)
  reintentar_(function () { return ScriptApp.newTrigger('procesarDiferido').timeBased().everyMinutes(1).create(); }, 'disparador procesarDiferido');
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'usoMensual') borrarDisp_(t); });
  reintentar_(function () { return ScriptApp.newTrigger('usoMensual').timeBased().onMonthDay(1).atHour(3).nearMinute(10).inTimezone(CONFIG.ZONA).create(); }, 'disparador');
  try { logc_('OK · v0.49 notas por bloque: ' + prepararNotas_()); } catch (e) { logc_('AVISO · v0.49 notas por bloque: ' + e); }
  try { logc_('OK · v0.50 notas de sesión: ' + prepararNotasSesion_()); } catch (e) { logc_('AVISO · v0.50 notas de sesión: ' + e); }
  try { logc_('OK · v0.50 caducidad de reglas: ' + prepararCaducidad_() + ' · ' + caducarReglas_()); } catch (e) { logc_('AVISO · v0.50 caducidad de reglas: ' + e); }
  try { logc_('OK · ' + prepararDepuracionV053_()); } catch (e) { logc_('AVISO · v0.53 depuración: ' + e); }
  try { logc_('OK · ' + prepararBarraPV055_()); } catch (e) { logc_('AVISO · v0.55 barra P: ' + e); }
  try { logc_('OK · ' + prepararFlujoV057_()); } catch (e) { logc_('AVISO · v0.57 flujo: ' + e); }
  try { logc_('OK · ' + prepararPendientesV058_()); } catch (e) { logc_('AVISO · v0.58 pendientes: ' + e); }
  try { logc_('OK · ' + prepararLesionesV059_()); } catch (e) { logc_('AVISO · v0.59 lesiones: ' + e); }
  try { logc_('OK · v0.48 uso de la app: ' + prepararUsoApp_()); } catch (e) { logc_('AVISO · v0.48 uso de la app: ' + e); }
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'usoDiario') borrarDisp_(t); });
  reintentar_(function () { return ScriptApp.newTrigger('usoDiario').timeBased().everyDays(1).atHour(4).nearMinute(45).inTimezone(CONFIG.ZONA).create(); }, 'disparador usoDiario');   // v0.48 · resumen de uso diario (el semanal va dentro de domingoNoche)
  logc_('OK · Estímulos sembrados: ' + sembrarEstimulos_() + ' (0 = ya estaban)');
  logc_('OK · Biblioteca Z6–Z8 y sesiones Q: ' + sembrarBiblioteca_() + ' sesiones nuevas (0 = ya estaban)');
  logc_('OK · Metas nuevas de competición (Z6–Z8 integrado, DU, front squat, burpees, hang snatch/clean): ' + sembrarMetasV12_());
  try { logc_('OK · v0.32 microbloques: ' + migrarMicrobloques_() + ' cambios (M61 front rack, RC1 a 0, M68, metas IA1/IA2/M68) · metas v0.32 nuevas: ' + sembrarMetasV32_()); } catch (e) { logc_('AVISO · v0.32 microbloques: ' + e); }
  logc_('OK · «Integrar con» y «Cómo mejorarlo» rellenados en ' + sembrarGuiaMetas_() + ' metas (solo celdas vacías)');
  if (!leerConfig_().resumen_auto) ponerConfig_('resumen_auto', 'Sí', 'Correo con los estímulos de la semana al aprobarla (Sí/No)');
  logc_('OK · «Datos a registrar» sin pulsómetro fuera de la carrera: ' + limpiarDatosRegistrar_() + ' estímulos');
  try { MEMO = null; logc_('OK · Nutrición (APP · NUTRI DÍA / NUTRI PESO / PLATOS / NUTRI FEEDBACK oculta): ' + nutriPreparar_()); } catch (e) { logc_('AVISO · Nutrición: ' + e); }
  if (!leerConfig_().peso_kg) ponerConfig_('peso_kg', '90', 'Tu peso para las pautas de combustible e hidratación (kg)');
  try { subirEventosACal_(); sincronizarCalendario(); logc_('OK · Google Calendar: ' + calendario_().getName()); } catch (e) { logc_('AVISO · Calendar: ' + e); }
  try { logc_('OK · Reels de datos: ' + ideasReels_().length + ' ideas con bloque asociable'); } catch (e) { logc_('AVISO · Reels: ' + e); }
  logc_('OK · Metas migradas desde Semana/Mes: ' + migrarMetas_() + ' (0 = ya estaban)');
  logc_('OK · Tests pasados a APP · EVENTOS: ' + migrarTestsAEventos_() + ' (0 = ya estaban)');
  try { logc_('OK · Manual v2.0: ' + aplicarManualV2_()); } catch (e) { logc_('AVISO · Manual v2.0: ' + e); }
  try { var aud = auditarProtocolosMes_(); logc_(aud.length ? 'AVISO · Meses sin algún P: ' + aud.map(function (x) { return x.mes + ' (falta ' + x.faltan.join(', ') + ')'; }).join(' · ') : 'OK · Plan de carrera: todos los meses tienen P1, P2, P3 y P4'); } catch (e) { logc_('AVISO · Auditoría de P: ' + e); }
  ['objetivo_2km', 'objetivo_10km'].forEach(function (k) {     // «45:00» se había convertido en 45 horas: se guarda como texto
    var x = listar_(HOJAS.CONFIG).filter(function (r) { return r.CLAVE === k; })[0];
    if (x && /^\d+:\d{2}:00$/.test(x.VALOR)) actualizarFila_(HOJAS.CONFIG, x._fila, { VALOR: x.VALOR.replace(/:00$/, '') });
  });
  analizarCarrera_();
  var est = estructura_(fabrik_());
  logc_('OK · Fabrik: ' + est.semanas.length + ' semanas leídas · erratas: ' + est.erratas.length);
  try { pintarHojaSemana_(lunesDe_(hoyIso_())); logc_('OK · Pestaña «APP · SEMANA EN BLOQUES» pintada'); } catch (e) { logc_('AVISO · Semana en bloques: ' + e); }
  try { pintarResumen_(); logc_('OK · Pestaña «APP · RESUMEN» pintada (mismos % que la app)'); } catch (e) { logc_('AVISO · Resumen: ' + e); }
  logc_('OK · Pestañas visibles: ' + ordenarHojas_() + ' · las internas de la app quedan ocultas');
  logc_('OK · Pestañas de la app: ' + Object.keys(HOJAS).map(function (k) { var sh = miLibro_().getSheetByName(HOJAS[k]); return sh ? sh.getName() : HOJAS[k] + ' (se crea al usarla)'; }).join(', '));
  try { logc_('OK · Base de datos Vídeos: ' + prepararVideos_()); } catch (e) { logc_('AVISO · Base de datos Vídeos: ' + e); }
}

