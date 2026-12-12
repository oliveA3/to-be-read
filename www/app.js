const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Math.random().toString(36).slice(2,9);
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const KEY='por-leer-v2',SKEY='por-leer-ajustes';
/* App instalada (Capacitor): plugins nativos para compartir, guardar archivos y botón atrás */
const CAP=(()=>{try{const C=window.Capacitor;return C&&C.isNativePlatform&&C.isNativePlatform()?C.Plugins:null}catch(e){return null}})();
async function nativeShareFile(name,text){
  await CAP.Filesystem.writeFile({path:name,data:text,directory:'CACHE',encoding:'utf8'});
  const {uri}=await CAP.Filesystem.getUri({path:name,directory:'CACHE'});
  try{await CAP.Share.share({title:name,files:[uri]})}catch(e){if(/cancel/i.test(String(e&&e.message)))return;await CAP.Share.share({title:name,url:uri})}
}
function b64utf8(str){try{return btoa(unescape(encodeURIComponent(str)))}catch(e){return btoa(str)}}
/* Guarda un archivo directo en la carpeta Descargas del teléfono (sin hoja de compartir). */
async function nativeSaveDownload(name,text,mime){
  const FO=CAP&&CAP.FileOpener;
  if(!FO||!FO.saveDownload)throw new Error('no_plugin');
  await FO.saveDownload({name,data:b64utf8(text),mime});
}
const initial=t=>esc((String(t||'').trim()[0]||'·').toUpperCase());

/* ---------- ajustes ---------- */
const DEF={thA:'20:00',thB:'07:00',lang:(navigator.language||'es').toLowerCase().startsWith('es')?'es':'en',sortPend:'alpha',sortReading:'alpha',sortDone:'dateDesc',readLast:true,innerDate:false,groupSort:'alpha',autoOpen:false,expandReading:false,strike:true,magic:true,innerGen:false,updNotify:true,autoSaga:true,theme:'system'};
const LOWEND=(()=>{try{return (navigator.deviceMemory&&navigator.deviceMemory<=2)||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=2)}catch(e){return false}})();
/* valores que ya no existen (copias antiguas) vuelven al de fábrica, para que los selectores no queden en blanco */
function cfgFix(c){const okv=(k,l)=>{if(!l.includes(c[k]))c[k]=DEF[k]};
  okv('sortPend',['alpha','rating','type']);okv('sortReading',['alpha','rating','type']);okv('sortDone',['dateDesc','dateAsc','rating','alpha','type']);okv('groupSort',['alpha','date','rating']);okv('lang',['es','en']);okv('theme',['system','light','dark','time']);   /* 'time' (Horario) faltaba aquí: al abrir la app se cambiaba solo a 'system' */
  if(!/^\d{1,2}:\d{2}$/.test(c.thA||''))c.thA=DEF.thA;if(!/^\d{1,2}:\d{2}$/.test(c.thB||''))c.thB=DEF.thB;return c}
let CFG=(()=>{try{const sv=JSON.parse(localStorage.getItem(SKEY)||'{}');const c=Object.assign({},DEF,sv);c.magic=true;
  /* migración: el viejo ajuste único "sort" se reparte en los dos nuevos si aún no se habían guardado */
  if(sv.sort!==undefined){if(sv.sortPend===undefined)c.sortPend=sv.sort==='recent'?'alpha':sv.sort;if(sv.sortDone===undefined)c.sortDone=sv.sort==='recent'?'dateDesc':sv.sort}
  /* "leyendo" tiene ahora su propio orden: los que ya tenían uno elegido para pendientes lo conservan */
  if(sv.sortReading===undefined&&sv.sortPend!==undefined)c.sortReading=sv.sortPend;
  cfgFix(c);
  return c}catch(e){return {...DEF}}})();
function saveCfg(){try{localStorage.setItem(SKEY,JSON.stringify(CFG))}catch(e){}}
let coll=new Intl.Collator(CFG.lang,{sensitivity:'base',numeric:true});

/* ---------- textos ---------- */
const pl=(n,a,b)=>`${n} ${n===1?a:b}`;
const I18N={
 es:{
  app:'To be read',search:'Buscar título, autor, serie…',all:'Todos',unread:'Sin leer',read:'Leídos',filters:'Filtros',
  pending:'pendientes',readN:'leídos',
  book:'Libro',saga:'Serie',universe:'Universo',fromFile:'Rellenar desde un archivo',fileDone:'Datos cargados',fromFileD:'.epub o .pdf: cargar datos',fileRead:'Datos leídos ✓ Revisa y edita lo que quieras',fileChange:'toca para usar otro archivo',add:'Añadir',settings:'Ajustes',
  rate:'valorar',markRead:'Marcar como leído',markUnread:'Marcar como no leído',editBook:'Editar libro',editSaga:'Editar serie',editUni:'Editar universo',
  avg:'media',readOf:(a,b)=>`${a}/${b} leídos`,sagas:n=>pl(n,'serie','series'),books:n=>pl(n,'libro','libros'),looseBooks:n=>pl(n,'libro suelto','libros sueltos'),
  empty:'vacío',emptyBody:'Aún vacío',noBooks:'Sin libros todavía',
  noMatch:'Ningún libro coincide con estos filtros.',emptyList:'Tu lista está vacía. Pulsa + para añadir tu primer libro.',
  newBook:'Nuevo libro',addCover:'Añadir portada',removeCover:'Quitar portada',detected:'Datos detectados en el archivo. Revísalos antes de guardar.',
  title:'Título',author:'Autor',status:'Estado',toRead:'Por leer',isRead:'Leído',rating:'Valoración',halfHint:'Toca la mitad izquierda de una estrella para media.',
  noSaga:'Sin serie',newSagaOpt:'Nueva serie…',sagaNo:'Orden',none:'Ninguno',uniOrder:'Orden',newSagaName:'Nombre de la nueva serie',readAtL:'Fecha de lectura',themeT:'Tema',thSys:'Sistema',thLight:'Claro',thDark:'Oscuro',thTime:'Horario',thFrom:'De noche, desde / hasta',wrapBtn:'Resumen del año',wrapNone:'Sin lecturas',wrapT:y=>`Resumen ${y}`,wrapSub:'Tu año de lectura',wrapShare:'Compartir',wrapSave:'Guardar',wrapImgT:'Compartir el resumen',wrapImgAsk:'Crea una imagen vertical con tu año de lectura para compartirla o guardarla.',wrapMaking:'Creando la imagen…',wrapSaved:'Imagen guardada en Descargas',wrapErr:'No se pudo crear la imagen',wrapImgL:'Imagen',wrapImgS:'Imagen',wrapVidS:'Video',wrapImgD:'Una imagen vertical con el resumen del año.',wrapVidD:'Un video corto que recorre todos los meses con libros.',wrapVidL:'Video desplazándose por el resumen',wrapVidT:'Video del resumen',wrapVidPrep:'Preparando…',wrapVidRec:n=>`Grabando el video… ${n}%`,wrapVidSaved:'Video guardado en Descargas',wrapVidErr:'No se pudo crear el video',wrapVidBg:'Video cancelado: no salgas de la app mientras se graba',wrapVidNo:'Este teléfono no puede crear videos desde la app',wrapImgAsk2:'Una imagen vertical con el resumen, o un video que recorre todos los meses con libros.',wrapMore:n=>`+${n} más`,keepT:'To be read · búsqueda en curso',wrapMoreW:'libros más',wrapFile:'resumen',wrapEmpty:y=>`No hay libros leídos con fecha en ${y}.`,wrapTop:'Mes con más libros',wrapTime:'Tiempo',wrapBk:n=>`${n} ${n===1?'libro':'libros'}`,noDateL:'Sin fecha',stUndated:n=>`${n} ${n===1?'libro leído sin fecha':'libros leídos sin fecha'}`,pgMissT:'Sin páginas',pgMissLead:n=>`No encontré las páginas de ${n===1?'este libro':'estos '+n+' libros'}. Si las sabes, escríbelas aquí.`,pgMissSave:'Guardar',pgMissSaved:n=>`Se guardaron ${n} ${n===1?'libro':'libros'}`,yearPrev:'Año anterior',yearNext:'Año siguiente',
  del:'Eliminar',sure:'¿Seguro?',cancel:'Cancelar',save:'Guardar',create:'Crear',
  bookDeleted:'Libro eliminado',missTitle:'Falta el título',missName:'Falta el nombre',unknown:'Autor desconocido',saved:'Cambios guardados',bookAdded:'Libro añadido',
  yourRating:'Tu valoración',ratingSaved:'Valoración guardada',
  newSaga:'Nueva serie',inSaga:n=>`${pl(n,'libro','libros')} en esta serie`,sagaSub:'Agrupa libros en orden de lectura',name:'Nombre',order:'Orden',sagaRating:'Valoración de la serie',uniRatingL:'Valoración del universo',uniRateLock:'Para calificar el universo necesitas al menos un libro leído o abandonado.',addBookBtn:'+ Añadir libro',addSagaBtn:'+ Añadir serie',
  autoHint:'Automática: media de los libros valorados. Toca las estrellas para fijarla a mano.',manual:'Fijada a mano.',backAvg:'Volver a la media',
  sagaDeleted:'Serie y sus libros eliminados',sagaUpd:'Serie actualizada',sagaNew:'Serie creada',
  newUni:'Nuevo universo',uniSub:'Un mundo con series y libros sueltos',uniDeleted:'Universo y todo su contenido eliminados',uniUpd:'Universo actualizado',uniNew:'Universo creado',
  filtSub:'Afina lo que ves en la lista',minRating:'Valoración mínima',clear:'Limpiar',apply:'Aplicar',
  scT:'Escanear carpeta',scD:'Busca los .epub y .pdf de una carpeta y los enlaza con tus libros',
  scSub:f=>f?'Carpeta: '+f:'Revisa antes de importar',
  scLooking:'Buscando archivos…',scCheck:'Comparando con tus libros…',scWork:(a,b)=>`Leyendo ${a} de ${b}…`,
  scNone:'No encontré ningún .epub ni .pdf en esa carpeta',scTreeT:'Respetar carpetas',scTreeD:'Cada carpeta es una serie: los libros de una misma carpeta van juntos. Apagado, una carpeta solo cuenta como serie si se confirma con los datos del libro o por internet',scGoBtn:'Buscar',scCut:'La carpeta es enorme: solo se revisó una parte. Escanea una subcarpeta para el resto',
  scNoNative:'El escaneo de carpetas solo funciona en la app del teléfono',
  scOld:'Instala la última versión de la app para escanear carpetas',
  scFail:'No pude leer esa carpeta',scNoSaga:'Sin serie',
  scSum:(tot,li,nu,bi)=>`${tot} ${tot===1?'encontrado':'encontrados'} · ${li} enlazar · ${nu} ${nu===1?'nuevo':'nuevos'} · ${bi} ${bi===1?'bilingüe':'bilingües'}`,
  scLinksTo:'→ Tu libro:',scLinksNew:'→ Se creará como libro nuevo',scTagNet:'web',scNetRun:(n,m)=>`Buscando en internet… ${n}/${m}`,scNetSlow:'Internet va lenta: se dejó de buscar',scNetStop:'Búsqueda en internet detenida',scNetDone:n=>`Internet ayudó a enlazar ${n} libro(s)`,
  scStGuess:'posible, ¿es este libro?',scLinkBtn:'Enlazar con un libro mío',scPkT:'Enlazar con un libro tuyo',
  scPkSearch:'Buscar en tu lista',scPkNone:'Ninguno: crear como libro nuevo',scPkEmpty:'No encontré ese libro',
  scPkHas:'ya tiene archivo',scLinked:n=>`Enlazado con «${n}»`,
  scStLink:'enlazar',scStLinkQ:'enlazar, comprueba que sea el mismo',scStLink2:'añadir 2ª versión',
  scStNew:'nuevo',scStHas:'ya enlazado',scStDup:'repetido',scStSwap:'cambiar el PDF por este EPUB',
  scVer2:'2ª versión',scSplit:'Separar',scJoin:'Juntar con otro',scPick:'Elige el otro',
  scPickHint:'Toca ⇄ en el otro libro para juntarlos',scMerged:'Juntados como dos versiones',
  scMrgLang:'Los dos archivos están en el mismo idioma',
  scMrgFull:'Un libro solo puede tener dos versiones',
  scMrgTwo:'Esos dos ya están enlazados a libros distintos',
  scInc:'Incluir',scExc:'Quitar',scLater:'Cancelar',scGo:'Importar',
  scNothing:'No hay nada marcado para importar',scImp:'Importando…',
  scDone:(li,nu,bi)=>`${li} enlazados, ${nu} creados, ${bi} bilingües`,
  pickFile:'Elige un archivo .epub o .pdf',reading:'Leyendo el archivo…',detectedT:'Datos detectados',noMeta:'No pude leer los metadatos; rellénalos a mano',noImg:'No pude leer la imagen',
  stars:n=>`${n} estrellas`,remove:'Quitar',
  setSub:'Personaliza tu biblioteca',done:'Listo',language:'Idioma',list:'Lista',sortT:'Ordenar',sortPendL:'Ordenar por leer',sortReadingL:'Ordenar leyendo',sortDoneL:'Ordenar leídos y abandonados',sAlpha:'Nombre (A–Z)',sRating:'Mejor valorados',sDateDesc:'Recientes primero',sDateAsc:'Más antiguos primero',innerDate:'Fecha en libros agrupados',innerDateD:'Los libros dentro de una serie o universo también muestran su fecha de lectura',
  readLast:'Leídos al final',readLastD:'Lo ya terminado baja al fondo de la lista',
  autoOpen:'Abrir series y universos',autoOpenD:'Mostrarlos desplegados al abrir la app',
  expandReading:'Expandir series con libros leyendo',expandReadingD:'Si una serie tiene un libro marcado como «leyendo», se muestra desplegada',
  noteBtn:'Nota',notePh:'Escribe una nota o comentario sobre el libro…',
  data:'Tus datos',export:'Exportar copia de seguridad',exportD:'Descarga un archivo .json con toda tu lista',importB:'Importar copia de seguridad',importD:'Reemplaza la lista actual por la del archivo',
  addJson:'Añadir libros desde un .json',addJsonD:'Suma universos, series y libros de un archivo a tu lista actual, sin borrar ni reemplazar nada',addedJson:n=>`Se ${n===1?'añadió 1 libro':'añadieron '+n+' libros'}`,
  addedJsonSkip:(n,s)=>`${n===0?'No se añadió ninguno':n===1?'Se añadió 1 libro':'Se añadieron '+n+' libros'}; ${s===1?'1 repetido omitido':s+' repetidos omitidos'}`,
  pagesMinL:'Desde',pagesMaxL:'Hasta',
  stLength:'Longitud',stLongest:'El más largo',stShortest:'El más corto',stAvgPages:'Media de páginas',stAvgOf:'páginas de media',pagesU:'págs.',
  back:'Volver',
  lxT:'Lector integrado',lxD:'Lee sin salir de la app',fileFiltL:'Archivo enlazado',fileWith:'Con archivo',fileWithout:'Sin archivo',fileBroken:'Enlace perdido',fileRelink:'No encuentro el archivo. Elígelo otra vez para volver a enlazarlo',fileRelinked:'Archivo enlazado de nuevo',lxUpdated:'Lector integrado actualizado',updWithLx:'Incluye la actualización del lector integrado',
  lxUpdating:'Actualizando el lector…',lxGet:'Descargar lector integrado',lxGetD:'Se baja una sola vez y queda guardado en el teléfono',
  lxWin:'Abrir el lector en ventana aparte',lxWinD:'Como una app suya: queda en los recientes y puedes fijarla; la lista se abre aparte',
  lxOn:'Usar el lector integrado',lxOnD:'Apagado, los libros se abren con tu app de lectura de siempre',
  verBoth:'Este libro tiene dos versiones (bilingüe)',lxDel:'Eliminar lector',lxDelSure:'Toca otra vez para eliminar',lxDelD:'Borra el módulo y libera el espacio',
  lxDling:'Descargando…',lxInstalled:'Lector instalado',lxRemoved:'Lector eliminado',
  lxErrNet:'No pude descargar el lector',lxErrMissing:'El lector aún no está publicado: falta lector.zip en la última release de GitHub',lxErrOff:'Necesitas conexión a internet',
  lxErrNative:'Esto solo funciona en el teléfono, no en la vista previa',lxErrOld:'Actualiza la app a la última versión para poder descargar el lector',
  lxFail:'No pude abrir el lector integrado',lxBad:'No pude leer este libro',
  lxLoading:'Abriendo el libro…',lxEmptyCh:'(capítulo vacío)',
  lxToc:'Capítulos',lxFind:'Buscar en el libro',lxFindPh:'Palabra o frase',
  lxFindHint:'Escribe al menos dos letras',lxSearching:'Buscando…',lxNoHits:'Sin resultados',
  lxNoToc:'Este libro no trae índice',lxChapter:(a,b)=>`Capítulo ${a} de ${b}`,
  lxAa:'Lectura',lxTheme:'Tema',lxSize:'Tamaño de letra',lxLine:'Interlineado',lxMargin:'Márgenes',
  lxDim:'Atenuar pantalla',lxAnim:'Animación al pasar página',
  lxAnimSlide:'Deslizar',lxAnimFade:'Fundido',lxAnimNone:'Ninguna',
  pagesL:'Páginas',pagesD:'De la edición impresa. Se deja vacío si no se conoce',
  pgT:'Rellenar las páginas',pgAsk:n=>`${n===1?'Hay 1 libro':'Hay '+n+' libros'} sin número de páginas. ¿Quieres rellenarlo automáticamente con datos de Open Library (openlibrary.org)?`,
  pgGo:'Rellenar',pgLater:'Ahora no',pgStop:'Detener',pgWork:(i,n)=>`Buscando… ${i} de ${n}`,
  pgDone:n=>n?`Se rellenaron ${n} ${n===1?'libro':'libros'}`:'No encontré las páginas de ninguno',
  pgRun:'Buscar páginas que faltan',pgRunD:'Consulta Open Library y rellena el número de páginas de los libros que no lo tengan',
  pgNone:'Todos tus libros ya tienen las páginas',pgOffline:'Necesitas conexión a internet',
  cvRun:'Buscar portadas que faltan',cvRunD:'Consulta Open Library y pone la portada de los libros que no tengan',cvT:'Rellenar las portadas',
  cvAsk:n=>`${n===1?'Hay 1 libro':'Hay '+n+' libros'} sin portada. ¿Quieres buscarlas automáticamente en Open Library (openlibrary.org)?`,
  cvDone:n=>n?`Se pusieron ${n} ${n===1?'portada':'portadas'}`:'No encontré portadas nuevas',cvNone:'Todos tus libros ya tienen portada',
  yrBooks:'libros',yrPages:'páginas',
  wipe:'Borrar todos los datos',wipeD:'Deja la lista vacía. No se puede deshacer',wipeSure:'Toca otra vez para borrar',impSure:'Reemplaza todos tus datos. Toca otra vez',wiped:'Lista borrada',
  exported:'Copia descargada',noExport:'No se pudo descargar la copia aquí',imported:'Copia importada',badBackup:'Ese archivo no es una copia válida',
  about:'Acerca de',version:'Versión',stats:(b,s,u)=>`${pl(b,'libro','libros')} · ${pl(s,'serie','series')} · ${pl(u,'universo','universos')}`,
  storage:'Los datos se guardan solo en este dispositivo.',
  genres:'Géneros',genreOther:'Otro género',genreAdd:'Añadir',genreNone:'Sin género',genrePh:'Escribe un género +',covSave:'Guardar portada',covFile:'Portada del archivo',covOther:'Buscar otra portada',covSaved:'Portada guardada en Descargas',covBad:'No se pudo guardar la portada',covNone:'No hay otra portada disponible',discardQ:'¿Descartar los cambios sin guardar?',discardOk:'Descartar',keepEditing:'Seguir editando',wipeOk:'Borrar todo',wipeQ:(b,s)=>`¿Borrar todos los datos? Se eliminarán ${b} ${b===1?'libro':'libros'}${s?` y ${s} ${s===1?'saga':'sagas'}`:''} y sus archivos vinculados. No se puede deshacer.`,genDel:'Eliminar género',genDelOk:'Eliminar',genDelQ:(g,n)=>`¿Eliminar el género «${g}»?`+(n?` Se quitará de ${n} ${n===1?'libro':'libros'}.`:''),suggAuthor:'¿Es de…?',magic:'Fondo mágico',magicD:'Degradado diagonal morado con brillos y tarjetas semitransparentes (en teléfonos muy lentos viene apagado)',fileBig:'Archivo grande: se enlazó sin leer portada ni datos',updT:'Actualizaciones',updCheck:'Buscar actualización',updInst:v=>`Versión instalada: ${v}`,updChecking:'Buscando…',updNone:'Ya tienes la última versión',updNew:(v,b)=>`Nueva versión ${v} (build ${b})`,updGet:'Toca para descargar e instalar',updWeb:'Toca para abrir la página de descargas',updGetBtn:'Instalar',updOpenBtn:'Abrir',updDl:'Descargando…',updNeedPerm:'Activa «Permitir de esta fuente» y toca de nuevo',updOpened:'Se abrió el instalador. Si no lo ves, toca Instalar otra vez: ya no se vuelve a descargar',updFail:'No pude buscar actualizaciones',updDlFail:'No pude descargar la actualización',updOffline:'Sin conexión a internet',updNotify:'Avisar de nuevas versiones',updNotifyD:'Te avisa con una notificación cuando hay una versión nueva',updNotifTitle:'Nueva versión disponible',updNotifText:v=>`To be read ${v} está lista para instalar`,updNotifDenied:'Sin permiso de notificaciones: actívalo en los ajustes de Android',updAvail:v=>`Hay una nueva versión (${v}). Ajustes → Actualizaciones`,suggGenres:'Géneros sugeridos:',strike:'Tachar libros leídos',strikeD:'Quita la línea sobre título y autor; se mantiene el tono apagado',groupSortL:'Ordenar libros sin orden',groupSortD:'Si un libro o serie agrupado no tiene un número de Orden puesto, se ordena por esto',innerGen:'Géneros en libros agrupados',innerGenD:'Los libros dentro de una serie o universo también muestran su género',autoSaga:'Crear series autodetectadas',autoSagaD:'Activado: si la serie no existe, la crea. Apagado: solo la usa si ya la tienes.',sType:'Por tipo',scanIsbn:'Escanear ISBN',scanT:'Apunta al código de barras del libro',scanManual:'O escribe el ISBN',needNet:'Necesitas conexión a internet para escanear un ISBN',isbnLook:'Buscando libro…',isbnNone:'No encontré ese ISBN',isbnBad:'ISBN no válido',camDenied:'No pude usar la cámara. Escribe el ISBN.',ok:'OK',
  g_fantasy:'Fantasía',g_scifi:'Ciencia ficción',g_romance:'Romance',g_mystery:'Policiaco',g_thriller:'Suspenso',g_horror:'Terror',g_historical:'Histórica',g_ya:'Juvenil',g_classic:'Clásico',g_dystopia:'Distopía',g_action:'Acción',g_drama:'Drama',g_nonfic:'No ficción',g_bio:'Biografía',g_selfhelp:'Desarrollo personal',g_comic:'Cómic y manga',g_poetry:'Poesía',g_adventure:'Aventura',
  statsT:'Estadísticas',rtT:'Tiempo de lectura',rtToday:'Hoy',rtWeek:'7 días',rtTotal:'Total',rtDays:'Últimos 7 días',rtBooks:'Libros a los que más tiempo has dedicado',rtNone:'Aún no hay tiempo registrado. Se cuenta mientras lees dentro del lector.',rtLess:'<1 min',rtLast:'Últimos libros abiertos',rtDayHint:'Tiempo leído por día (h:mm)',rtBook:'Tiempo de lectura',statsSub:'Tu lectura de un vistazo',stRead:'Leídos',stPending:'Pendientes',stAvg:'Nota media',stYear:'Este año',stRatings:'Tus notas',stGenres:'Géneros más leídos',stAuthors:'Autores con más libros',stMonths:'Leídos por año',stNoGenres:'Añade géneros a tus libros para ver aquí cuáles lees más.',stNoDates:'Desde ahora se guarda la fecha en que marcas un libro como leído; aquí verás tu ritmo por mes.',stEmpty:'Aún no hay libros. Añade alguno y aquí verás tus estadísticas.',stLegend:'Oscuro = leídos · claro = pendientes',stUnrated:'Sin nota',stClose:'Cerrar',
  st_unread:'Por leer',st_reading:'Leyendo',st_read:'Leído',st_dropped:'Abandonado',
  stD_unread:'Aún no lo empiezo',stD_reading:'Lo estoy leyendo ahora',stD_read:'Lo terminé',stD_dropped:'Lo dejé a medias y no pienso terminarlo',
  statusT:'Estado del libro',statusSub:'¿En qué punto está?',readingF:'Leyendo',droppedF:'Abandonados',stateL:'Estado',stateHint:'Puedes elegir varios a la vez',
  readBetweenL:'Leído entre fechas',readFromL:'Desde',readToL:'Hasta',
  secReading:'Leyendo',secPending:'Pendientes',secDone:'Terminados',
  rateLock:'Para calificar un libro debes leerlo o abandonarlo.',sagaRateLock:'Para calificar la serie necesitas al menos un libro leído o abandonado.',
  delSagaWarn:n=>n?`Al eliminar la serie se borrarán también sus ${pl(n,'libro','libros')}.`:'Al eliminar la serie se borrará todo lo que contiene.',
  delUniWarn:(s,b)=>`Al eliminar el universo se borrarán también ${pl(s,'serie','series')} y ${pl(b,'libro','libros')} (todo lo que contiene).`,
  delAllSure:'Toca otra vez: se borra todo',storageFull:'No se pudo guardar: el almacenamiento está lleno. Exporta una copia y quita portadas.',genLess:'Menos',shareJson:'Enviar copia de seguridad (.json)',shareJsonD:'Todo tu contenido, para guardarlo o mandarlo por WhatsApp',fileL:'Archivo del libro',fileAttach:'Vincular un archivo .epub o .pdf',fileAttachD:'Guarda solo el enlace (no una copia). Al tocar el libro se abre con tu app de lectura',fileOpen:'Abrir',fileLoad:'Cargar portada y datos',fileRemove:'Quitar',fileLinked:'Archivo vinculado ✓',fileLoaded:'Datos y portada cargados del archivo',fileSaving:'Guardando archivo…',fileSaveFail:'No pude guardar el archivo (el libro se guarda igual)',fileNoApp:'No hay ninguna app instalada para abrir este archivo',fileGone:'No encuentro el archivo (¿lo moviste o borraste?). Vuélvelo a vincular en Editar',fileFail:'No pude abrir el archivo',fileNoRead:'No pude leer los datos del archivo',dragMove:'Suelta para cambiar el orden',dragInto:n=>`Suelta para meterlo en «${n}»`,movedInto:n=>`Movido a «${n}»`,dragFree:'Arrastra sobre una serie o universo para meterlo',dragOut:n=>`Suelta para sacarlo de «${n}»`,dragNoFilter:'Quita la búsqueda y los filtros para reordenar',reordered:'Orden actualizado',takenOut:n=>`Sacado de «${n}»`,stReading:'Leyendo',stDropped:'Abandonados',
  share:'Compartir lista',shareSub:'Tu lista en texto, lista para enviar',shareNow:'Compartir',copy:'Copiar',saveTxt:'Guardar .txt',copied:'Lista copiada',noCopy:'No se pudo copiar; mantén pulsado el texto para copiarlo',shareTitle:'To be read',incl:'Incluir',incUnread:'Sin leer',incRead:'Leídos',shareD:'Envía tu lista en texto por WhatsApp u otra app'
 },
 en:{
  app:'To be read',search:'Search title, author, series…',all:'All',unread:'Unread',read:'Read',filters:'Filters',
  pending:'to read',readN:'read',
  book:'Book',saga:'Series',universe:'Universe',fromFile:'Fill in from a file',fileDone:'Data loaded',fromFileD:'.epub or .pdf: load data',fileRead:'Details read ✓ Check and edit anything',fileChange:'tap to use another file',add:'Add',settings:'Settings',
  rate:'rate',markRead:'Mark as read',markUnread:'Mark as unread',editBook:'Edit book',editSaga:'Edit series',editUni:'Edit universe',
  avg:'avg',readOf:(a,b)=>`${a}/${b} read`,sagas:n=>pl(n,'series','series'),books:n=>pl(n,'book','books'),looseBooks:n=>pl(n,'standalone book','standalone books'),
  empty:'empty',emptyBody:'Nothing here yet',noBooks:'No books yet',
  noMatch:'No books match these filters.',emptyList:'Your list is empty. Tap + to add your first book.',
  newBook:'New book',addCover:'Add cover',removeCover:'Remove cover',detected:'Details found in the file. Check them before saving.',
  title:'Title',author:'Author',status:'Status',toRead:'To read',isRead:'Read',rating:'Rating',halfHint:'Tap the left half of a star for a half.',
  noSaga:'No series',newSagaOpt:'New series…',sagaNo:'Order',none:'None',uniOrder:'Order',newSagaName:'New series name',readAtL:'Date read',themeT:'Theme',thSys:'System',thLight:'Light',thDark:'Dark',thTime:'Schedule',thFrom:'Night, from / to',wrapBtn:'Year wrap',wrapNone:'Nothing read',wrapT:y=>`Wrap ${y}`,wrapSub:'Your reading year',wrapShare:'Share',wrapSave:'Save',wrapImgT:'Share the wrap',wrapImgAsk:'Creates a vertical image of your reading year to share or save.',wrapMaking:'Creating the image…',wrapSaved:'Image saved to Downloads',wrapErr:'Couldn’t create the image',wrapImgL:'Image',wrapImgS:'Image',wrapVidS:'Video',wrapImgD:'A vertical image with your year summary.',wrapVidD:'A short video scrolling through every month with books.',wrapVidL:'Video scrolling through the wrap',wrapVidT:'Wrap video',wrapVidPrep:'Preparing…',wrapVidRec:n=>`Recording the video… ${n}%`,wrapVidSaved:'Video saved to Downloads',wrapVidErr:'Couldn’t create the video',wrapVidBg:'Video cancelled: stay in the app while it records',wrapVidNo:'This phone can’t create videos from the app',wrapImgAsk2:'A vertical image with the summary, or a video scrolling through every month with books.',wrapMore:n=>`+${n} more`,keepT:'To be read · search in progress',wrapMoreW:'more books',wrapFile:'wrap',wrapEmpty:y=>`No read books with a date in ${y}.`,wrapTop:'Top month',wrapTime:'Time',wrapBk:n=>`${n} ${n===1?'book':'books'}`,noDateL:'No date',stUndated:n=>`${n} ${n===1?'read book with no date':'read books with no date'}`,pgMissT:'No page count',pgMissLead:n=>`I couldn’t find the pages for ${n===1?'this book':'these '+n+' books'}. If you know them, type them here.`,pgMissSave:'Save',pgMissSaved:n=>`Saved ${n} ${n===1?'book':'books'}`,yearPrev:'Previous year',yearNext:'Next year',
  del:'Delete',sure:'Sure?',cancel:'Cancel',save:'Save',create:'Create',
  bookDeleted:'Book deleted',missTitle:'Title is missing',missName:'Name is missing',unknown:'Unknown author',saved:'Changes saved',bookAdded:'Book added',
  yourRating:'Your rating',ratingSaved:'Rating saved',
  newSaga:'New series',inSaga:n=>`${pl(n,'book','books')} in this series`,sagaSub:'Group books in reading order',name:'Name',order:'Order',sagaRating:'Series rating',uniRatingL:'Universe rating',uniRateLock:'To rate the universe you need at least one read or dropped book.',addBookBtn:'+ Add book',addSagaBtn:'+ Add series',
  autoHint:'Automatic: average of rated books. Tap the stars to set it yourself.',manual:'Set manually.',backAvg:'Back to average',
  sagaDeleted:'Series and its books deleted',sagaUpd:'Series updated',sagaNew:'Series created',
  newUni:'New universe',uniSub:'A world with series and standalone books',uniDeleted:'Universe and everything in it deleted',uniUpd:'Universe updated',uniNew:'Universe created',
  filtSub:'Narrow down what you see',minRating:'Minimum rating',clear:'Clear',apply:'Apply',
  scT:'Scan a folder',scD:'Finds the .epub and .pdf files in a folder and links them to your books',
  scSub:f=>f?'Folder: '+f:'Check before importing',
  scLooking:'Looking for files…',scCheck:'Comparing with your books…',scWork:(a,b)=>`Reading ${a} of ${b}…`,
  scNone:'I couldn’t find any .epub or .pdf in that folder',scTreeT:'Follow folders',scTreeD:'Each folder is a series: books in the same folder go together. Off, a folder only counts as a series if the book’s details or the internet confirm it',scGoBtn:'Search',scCut:'The folder is huge: only part of it was checked. Scan a subfolder for the rest',
  scNoNative:'Folder scanning only works in the phone app',
  scOld:'Install the latest version of the app to scan folders',
  scFail:'I couldn’t read that folder',scNoSaga:'No series',
  scSum:(tot,li,nu,bi)=>`${tot} found · ${li} to link · ${nu} new · ${bi} bilingual`,
  scLinksTo:'→ Your book:',scLinksNew:'→ Will be created as a new book',scTagNet:'web',scNetRun:(n,m)=>`Searching online… ${n}/${m}`,scNetSlow:'Connection is slow: stopped searching',scNetStop:'Online search stopped',scNetDone:n=>`The internet helped link ${n} book(s)`,
  scStGuess:'possible, is it this book?',scLinkBtn:'Link to one of my books',scPkT:'Link to one of your books',
  scPkSearch:'Search your list',scPkNone:'None: create as a new book',scPkEmpty:'I couldn\u2019t find that book',
  scPkHas:'already has a file',scLinked:n=>`Linked to \u201c${n}\u201d`,
  scStLink:'link',scStLinkQ:'link, check it’s the same one',scStLink2:'add 2nd version',
  scStNew:'new',scStHas:'already linked',scStDup:'duplicate',scStSwap:'replace the PDF with this EPUB',
  scVer2:'2nd version',scSplit:'Split',scJoin:'Join with another',scPick:'Pick the other',
  scPickHint:'Tap ⇄ on the other book to join them',scMerged:'Joined as two versions',
  scMrgLang:'Both files are in the same language',
  scMrgFull:'A book can only have two versions',
  scMrgTwo:'Those two are already linked to different books',
  scInc:'Include',scExc:'Remove',scLater:'Cancel',scGo:'Import',
  scNothing:'Nothing is ticked to import',scImp:'Importing…',
  scDone:(li,nu,bi)=>`${li} linked, ${nu} created, ${bi} bilingual`,
  pickFile:'Choose an .epub or .pdf file',reading:'Reading file…',detectedT:'Details found',noMeta:'Couldn’t read the details; fill them in by hand',noImg:'Couldn’t read the image',
  stars:n=>`${n} stars`,remove:'Remove',
  setSub:'Make the library yours',done:'Done',language:'Language',list:'List',sortT:'Sort',sortPendL:'Sort to read',sortReadingL:'Sort reading',sortDoneL:'Sort read & dropped',sAlpha:'Name (A–Z)',sRating:'Top rated',sDateDesc:'Newest first',sDateAsc:'Oldest first',innerDate:'Read date on grouped books',innerDateD:'Books inside a series or universe also show their read date',
  readLast:'Read books last',readLastD:'Finished books move to the bottom',
  autoOpen:'Expand series and universes',autoOpenD:'Show them open when the app starts',
  expandReading:'Expand series you’re reading',expandReadingD:'If a series has a book marked as “reading”, show it expanded',
  noteBtn:'Note',notePh:'Write a note or comment about this book…',
  data:'Your data',export:'Export backup',exportD:'Download a .json file with your whole list',importB:'Import backup',importD:'Replaces the current list with the file’s',
  addJson:'Add books from a .json',addJsonD:'Adds universes, series and books from a file to your current list, without deleting or replacing anything',addedJson:n=>`Added ${n} ${n===1?'book':'books'}`,
  addedJsonSkip:(n,s)=>`${n===0?'Nothing added':'Added '+n+' '+(n===1?'book':'books')}; ${s} duplicate${s===1?'':'s'} skipped`,
  pagesMinL:'From',pagesMaxL:'To',
  stLength:'Length',stLongest:'Longest',stShortest:'Shortest',stAvgPages:'Average pages',stAvgOf:'pages on average',pagesU:'pages',
  back:'Back',
  lxT:'Built-in reader',lxD:'Read without leaving the app',fileFiltL:'Linked file',fileWith:'With file',fileWithout:'No file',fileBroken:'Broken link',fileRelink:'I can\u2019t find the file. Pick it again to re-link it',fileRelinked:'File linked again',lxUpdated:'Built-in reader updated',updWithLx:'Includes the built-in reader update',
  lxUpdating:'Updating the reader…',lxGet:'Download built-in reader',lxGetD:'Downloaded once and kept on your phone',
  lxWin:'Open the reader in its own window',lxWinD:'Like its own app: it stays in recents and you can pin it; the list opens separately',
  lxOn:'Use the built-in reader',lxOnD:'When off, books open in your usual reading app',
  verBoth:'This book has two versions (bilingual)',lxDel:'Remove reader',lxDelSure:'Tap again to remove',lxDelD:'Deletes the module and frees the space',
  lxDling:'Downloading…',lxInstalled:'Reader installed',lxRemoved:'Reader removed',
  lxErrNet:'Couldn\u2019t download the reader',lxErrMissing:'The reader isn\u2019t published yet: lector.zip is missing from the latest GitHub release',lxErrOff:'You need an internet connection',
  lxErrNative:'This only works on the phone, not in the preview',lxErrOld:'Update the app to the latest version to download the reader',
  lxFail:'Couldn\u2019t open the built-in reader',lxBad:'Couldn\u2019t read this book',
  lxLoading:'Opening the book…',lxEmptyCh:'(empty chapter)',
  lxToc:'Chapters',lxFind:'Find in book',lxFindPh:'Word or phrase',
  lxFindHint:'Type at least two letters',lxSearching:'Searching…',lxNoHits:'No matches',
  lxNoToc:'This book has no table of contents',lxChapter:(a,b)=>`Chapter ${a} of ${b}`,
  lxAa:'Reading',lxTheme:'Theme',lxSize:'Text size',lxLine:'Line spacing',lxMargin:'Margins',
  lxDim:'Dim screen',lxAnim:'Page turn animation',
  lxAnimSlide:'Slide',lxAnimFade:'Fade',lxAnimNone:'None',
  pagesL:'Pages',pagesD:'Of the printed edition. Left empty if unknown',
  pgT:'Fill in page counts',pgAsk:n=>`${n===1?'1 book has':n+' books have'} no page count. Fill it in automatically with data from Open Library (openlibrary.org)?`,
  pgGo:'Fill in',pgLater:'Not now',pgStop:'Stop',pgWork:(i,n)=>`Looking up… ${i} of ${n}`,
  pgDone:n=>n?`Filled in ${n} ${n===1?'book':'books'}`:'I couldn’t find page counts for any of them',
  pgRun:'Look up missing page counts',pgRunD:'Checks Open Library and fills in the page count of books that don’t have one',
  pgNone:'All your books already have page counts',pgOffline:'You need an internet connection',
  cvRun:'Look up missing covers',cvRunD:'Checks Open Library and adds a cover to books that don’t have one',cvT:'Fill in covers',
  cvAsk:n=>`${n===1?'1 book has':n+' books have'} no cover. Do you want to look for them automatically on Open Library (openlibrary.org)?`,
  cvDone:n=>n?`Added ${n} ${n===1?'cover':'covers'}`:'No new covers found',cvNone:'All your books already have a cover',
  yrBooks:'books',yrPages:'pages',
  wipe:'Delete all data',wipeD:'Leaves the list empty. Can’t be undone',wipeSure:'Tap again to delete',impSure:'Replaces all your data. Tap again',wiped:'List deleted',
  exported:'Backup downloaded',noExport:'Couldn’t download the backup here',imported:'Backup imported',badBackup:'That file isn’t a valid backup',
  about:'About',version:'Version',stats:(b,s,u)=>`${pl(b,'book','books')} · ${pl(s,'series','series')} · ${pl(u,'universe','universes')}`,
  storage:'Your data is stored only on this device.',
  genres:'Genres',genreOther:'Other genre',genreAdd:'Add',genreNone:'No genre',genrePh:'Type a genre +',covSave:'Save cover',covFile:'Cover from file',covOther:'Look for another cover',covSaved:'Cover saved to Downloads',covBad:'Couldn’t save the cover',covNone:'No other cover available',discardQ:'Discard unsaved changes?',discardOk:'Discard',keepEditing:'Keep editing',wipeOk:'Delete all',wipeQ:(b,s)=>`Delete all data? ${b} ${b===1?'book':'books'}${s?` and ${s} ${s===1?'series':'series'}`:''} and their linked files will be removed. This can’t be undone.`,genDel:'Delete genre',genDelOk:'Delete',genDelQ:(g,n)=>`Delete the genre “${g}”?`+(n?` It will be removed from ${n} ${n===1?'book':'books'}.`:''),suggAuthor:'Is it by…?',magic:'Magic background',magicD:'Diagonal purple gradient with sparkles and translucent cards',fileBig:'Large file: linked without reading cover or details',updT:'Updates',updCheck:'Check for updates',updInst:v=>`Installed version: ${v}`,updChecking:'Checking…',updNone:'You have the latest version',updNew:(v,b)=>`New version ${v} (build ${b})`,updGet:'Tap to download and install',updWeb:'Tap to open the downloads page',updGetBtn:'Install',updOpenBtn:'Open',updDl:'Downloading…',updNeedPerm:'Turn on “Allow from this source” and tap again',updOpened:'The installer opened. If you don’t see it, tap Install again: it won’t download again',updFail:'Couldn’t check for updates',updDlFail:'Couldn’t download the update',updOffline:'No internet connection',updNotify:'Notify about new versions',updNotifyD:'Notifies you when a new version is available',updNotifTitle:'New version available',updNotifText:v=>`To be read ${v} is ready to install`,updNotifDenied:'Notification permission is off: enable it in Android settings',updAvail:v=>`A new version is available (${v}). Settings → Updates`,suggGenres:'Suggested genres:',strike:'Strike through read books',strikeD:'Removes the line over title and author; keeps the faded look',groupSortL:'Sort books without order',groupSortD:'If a grouped book or series has no manual Order number set, this decides how it sorts',innerGen:'Genres on grouped books',innerGenD:'Books inside a series or universe also show their genres',autoSaga:'Create auto-detected series',autoSagaD:'On: creates the detected series if it doesn’t exist. Off: only uses it if you already have it.',sType:'By type',scanIsbn:'Scan ISBN',scanT:'Point at the book’s barcode',scanManual:'Or type the ISBN',needNet:'You need an internet connection to scan an ISBN',isbnLook:'Looking up the book…',isbnNone:'I couldn’t find that ISBN',isbnBad:'Invalid ISBN',camDenied:'Couldn’t use the camera. Type the ISBN.',ok:'OK',
  g_fantasy:'Fantasy',g_scifi:'Sci-fi',g_romance:'Romance',g_mystery:'Crime',g_thriller:'Thriller',g_horror:'Horror',g_historical:'Historical',g_ya:'Juvenile',g_classic:'Classic',g_dystopia:'Dystopia',g_action:'Action',g_drama:'Drama',g_nonfic:'Non-fiction',g_bio:'Biography',g_selfhelp:'Self-help',g_comic:'Comics & manga',g_poetry:'Poetry',g_adventure:'Adventure',
  statsT:'Statistics',rtT:'Reading time',rtToday:'Today',rtWeek:'7 days',rtTotal:'Total',rtDays:'Last 7 days',rtBooks:'Books you spent the most time on',rtNone:'No time recorded yet. It is counted while you read inside the reader.',rtLess:'<1 min',rtLast:'Recently opened books',rtDayHint:'Time read per day (h:mm)',rtBook:'Reading time',statsSub:'Your reading at a glance',stRead:'Read',stPending:'To read',stAvg:'Avg rating',stYear:'This year',stRatings:'Your ratings',stGenres:'Most-read genres',stAuthors:'Most-read authors',stMonths:'Read per year',stNoGenres:'Add genres to your books to see which ones you read most.',stNoDates:'From now on the date you mark a book as read is saved; you’ll see your monthly pace here.',stEmpty:'No books yet. Add some and your statistics will show up here.',stLegend:'Dark = read · light = to read',stUnrated:'Unrated',stClose:'Close',
  st_unread:'To read',st_reading:'Reading',st_read:'Read',st_dropped:'Dropped',
  stD_unread:'Haven’t started it',stD_reading:'Reading it right now',stD_read:'Finished it',stD_dropped:'Stopped halfway and won’t finish it',
  statusT:'Book status',statusSub:'Where are you with it?',readingF:'Reading',droppedF:'Dropped',stateL:'Status',stateHint:'You can pick several at once',
  readBetweenL:'Read between dates',readFromL:'From',readToL:'To',
  secReading:'Reading',secPending:'Up next',secDone:'Finished',
  rateLock:'To rate a book you have to read it or drop it.',sagaRateLock:'To rate the series you need at least one read or dropped book.',
  delSagaWarn:n=>n?`Deleting the series will also delete its ${pl(n,'book','books')}.`:'Deleting the series deletes everything inside it.',
  delUniWarn:(s,b)=>`Deleting the universe will also delete ${pl(s,'series','series')} and ${pl(b,'book','books')} (everything inside).`,
  delAllSure:'Tap again: deletes everything',storageFull:'Couldn’t save: storage is full. Export a backup and remove covers.',genLess:'Less',shareJson:'Send backup (.json)',shareJsonD:'All your content, to keep it or send it via WhatsApp',fileL:'Book file',fileAttach:'Link an .epub or .pdf file',fileAttachD:'Saves only the link (not a copy). Tapping the book opens it in your reader app',fileOpen:'Open',fileLoad:'Load cover and details',fileRemove:'Remove',fileLinked:'File linked ✓',fileLoaded:'Details and cover loaded from the file',fileSaving:'Saving file…',fileSaveFail:'Couldn’t save the file (the book is saved anyway)',fileNoApp:'No installed app can open this file',fileGone:'I can’t find the file (moved or deleted?). Link it again in Edit',fileFail:'Couldn’t open the file',fileNoRead:'Couldn’t read the file’s details',dragMove:'Release to change the order',dragInto:n=>`Release to put it in “${n}”`,movedInto:n=>`Moved to “${n}”`,dragFree:'Drag over a series or universe to put it inside',dragOut:n=>`Release to take it out of “${n}”`,dragNoFilter:'Clear the search and filters to reorder',reordered:'Order updated',takenOut:n=>`Taken out of “${n}”`,stReading:'Reading',stDropped:'Dropped',
  share:'Share list',shareSub:'Your list as text, ready to send',shareNow:'Share',copy:'Copy',saveTxt:'Save .txt',copied:'List copied',noCopy:'Couldn’t copy; long-press the text to copy it',shareTitle:'To be read',incl:'Include',incUnread:'Unread',incRead:'Read',shareD:'Send your list as text via WhatsApp or another app'
 }
};
function t(k,...a){const v=(I18N[CFG.lang]||I18N.es)[k];return typeof v==='function'?v(...a):(v==null?k:v)}

const GENRES=['fantasy','scifi','romance','mystery','thriller','horror','historical','ya','classic','nonfic','bio','selfhelp','comic','poetry','adventure','dystopia','action','drama'];
const gname=g=>{const v=(I18N[CFG.lang]||I18N.es)['g_'+g];return typeof v==='string'?v:g};
const GHUE={fantasy:272,scifi:218,romance:335,mystery:48,thriller:176,horror:356,historical:34,ya:150,classic:85,dystopia:128,action:24,drama:195,nonfic:245,bio:110,selfhelp:310,comic:64,poetry:290,adventure:14};
/* tonos que puedes elegir al crear un género propio (se guardan en S.gcolors y viajan en la copia de seguridad) */
const GPICK=[356,24,34,48,64,110,128,150,176,195,218,245,272,290,310,335];
const gcolorOf=g=>{try{return S&&S.gcolors&&S.gcolors[g]}catch(e){return undefined}};
const ghue=g=>{const c=gcolorOf(g);if(c!=null)return c;if(GHUE[g]!=null)return GHUE[g];let h=0;for(const c2 of String(g))h=(h*31+c2.charCodeAt(0))%360;return h};
/* colores propios por género (no solo un tono/hue: también varían saturación/luz, para poder tener blanco, negro, dorado, etc.) */
const GCOLOR={
  action:{bg:'#fde2e1',fg:'#8f211d',bd:'#f2aba6',solid:'#c0291f'}, /* rojo */
  adventure:{bg:'#fde7d0',fg:'#8a4b09',bd:'#f0c488',solid:'#cc7a1e'}, /* naranja */
  bio:{bg:'#e7e7ea',fg:'#202024',bd:'#b7b7bf',solid:'#1f1f24'}, /* negro */
  classic:{bg:'#f8f6f0',fg:'#5a523f',bd:'#ddd4bd',solid:'#cabf9e',solidfg:'#3a3326'}, /* blanco */
  comic:{bg:'#fcefc0',fg:'#7a5a05',bd:'#ecce6e',solid:'#cda02a',solidfg:'#2e2205'}, /* dorado */
  mystery:{bg:'#ecdcd2',fg:'#6b3420',bd:'#cfa98f',solid:'#7a4328'}, /* marrón rojizo */
  dystopia:{bg:'#dce8da',fg:'#1f4a24',bd:'#a9c7a4',solid:'#2c5c2f'}, /* verde oscuro */
  fantasy:{bg:'#ecdffa',fg:'#5b2a7a',bd:'#c9a7e3',solid:'#6b359a'}, /* morado */
  historical:{bg:'#e7e6e4',fg:'#3a3835',bd:'#c3c0bb',solid:'#58554f'}, /* gris */
  horror:{bg:'#ecd9de',fg:'#5e1626',bd:'#cf9aa8',solid:'#6e1b2e'}, /* rojo vino */
  nonfic:{bg:'#fbf3c0',fg:'#6b5c05',bd:'#e8d875',solid:'#c9b52c',solidfg:'#3a3005'}, /* amarillo */
  poetry:{bg:'#fce7ef',fg:'#9c3f68',bd:'#f0b9cf',solid:'#e6a0c0',solidfg:'#5c1f3a'}, /* rosa claro */
  romance:{bg:'#fbdcea',fg:'#8a1253',bd:'#ef9fc7',solid:'#c21f78'}, /* rosa oscuro */
  scifi:{bg:'#dbe7fb',fg:'#1d3f80',bd:'#a6c2ef',solid:'#2b5bb5'}, /* azul */
  selfhelp:{bg:'#f2e3d2',fg:'#6b4423',bd:'#dfc1a0',solid:'#a9754a'}, /* marrón claro */
  thriller:{bg:'#dbe0f0',fg:'#1a2a66',bd:'#a7b3e0',solid:'#202f78'}, /* azul oscuro */
  ya:{bg:'#ddefd9',fg:'#255c1f',bd:'#aed7a5',solid:'#3a8a2f'}, /* verde */
  drama:{bg:'#faf5e8',fg:'#5c4d2e',bd:'#e6d9b0',solid:'#cbb67e',solidfg:'#3a301a'}, /* crema */
};
const hex2=h=>{h=String(h).replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');return [0,2,4].map(i=>parseInt(h.substr(i,2),16))};
const mixc=(a,b,k)=>{const x=hex2(a),y=hex2(b);return '#'+x.map((v,i)=>Math.round(v*(1-k)+y[i]*k).toString(16).padStart(2,'0')).join('')};
const lumi=h=>{const [r,g,b]=hex2(h);return (0.299*r+0.587*g+0.114*b)/255};
/* colores de género de noche: mismo tono, fondo oscuro, texto claro; los muy oscuros (negro, azul marino) se aclaran para verse */
function gdark(c){let sol=c.solid;const l=lumi(sol);if(l<.3)sol=mixc(sol,'#ffffff',l<.15?.38:.24);
  return {bg:mixc(sol,'#271a31',.8),fg:mixc(sol,'#ffffff',.7),bd:mixc(sol,'#271a31',.55),solid:sol,solidfg:lumi(sol)>.6?'#1a1220':'#fff'}}
const gvars=g=>{const c0=GCOLOR[g],c=c0&&effTheme()==='dark'?gdark(c0):c0;if(!c)return `--gh:${ghue(g)}`;
  return `--gh:${ghue(g)};--tbg:${c.bg};--tfg:${c.fg};--tbd:${c.bd};--tsolid:${c.solid};--tsolidfg:${c.solidfg||'#fff'}`};
const tag=g=>`<span class="tag" style="${gvars(g)}" data-a="genre-tag" data-g="${esc(g)}">${esc(gname(g))}</span>`;
const gsAgg=list=>{const m=new Map();list.forEach(b=>gsOf(b).forEach(g=>m.set(g,(m.get(g)||0)+1)));return [...m.entries()].sort((a,b)=>b[1]-a[1]||coll.compare(gname(a[0]),gname(b[0]))).map(x=>x[0])};
const gsAlpha=g=>g.slice().sort((a,b)=>coll.compare(gname(a),gname(b)));
const aggTags=g=>{if(!g.length)return '';const top=gsAlpha(g.slice(0,5)),more=g.length-5;return `<div class="bgen">${top.map(tag).join('')}${more>0?`<span class="tag" style="--gh:270;opacity:.75">+${more}</span>`:''}</div>`};
const dragAttr=(b,inSaga,inUni)=>`data-dk="b:${b.id}" data-grp="${inSaga&&b.sagaId?'s:'+b.sagaId:(inUni&&b.universeId?'u:'+b.universeId:'')}"`;
const dragAttr0=(b,inSaga,inUni)=>inSaga&&b.sagaId?`data-dk="b:${b.id}" data-grp="s:${b.sagaId}"`:(inUni&&b.universeId?`data-dk="b:${b.id}" data-grp="u:${b.universeId}"`:'');
const stOf=b=>b.status||(b.read?'read':'unread');
const fin=b=>{const x=stOf(b);return x==='read'||x==='dropped'};
const rat=b=>fin(b)?(b.rating||0):0;
const fmtTime=sec=>{const m=Math.round(sec/60);return Math.floor(m/60)+':'+String(m%60).padStart(2,'0')};   /* h:mm */
const rtSum=b=>b&&b.rt?Object.values(b.rt).reduce((a,v)=>a+(+v||0),0):0;
function setStatus(b,st){const was=stOf(b);b.status=st;b.read=st==='read';b.readAt=st==='read'?(was==='read'?(b.readAt||null):Date.now()):null}
const YA_ALIASES=new Set(['young adult','youngadult','juvenile','juvenil']);
/* valida un ISBN-13 o ISBN-10 por su dígito de control; devuelve el ISBN limpio o null.
   Va aquí arriba porque migrate() lo usa y migrate corre al cargar los datos. */
const isbnOk=v=>{v=String(v).replace(/[\s-]/g,'');if(/^97[89]\d{10}$/.test(v)){let s2=0;for(let k=0;k<12;k++)s2+=(+v[k])*(k%2?3:1);return (10-s2%10)%10===+v[12]?v:null}
  if(/^\d{9}[\dXx]$/.test(v)){let s2=0;for(let k=0;k<9;k++)s2+=(+v[k])*(10-k);s2+=/x/i.test(v[9])?10:+v[9];return s2%11===0?v.toUpperCase():null}return null};
function migrate(o){o.universes=Array.isArray(o.universes)?o.universes:[];o.sagas=Array.isArray(o.sagas)?o.sagas:[];o.books=Array.isArray(o.books)?o.books:[];
  /* colores de los géneros propios: solo se aceptan tonos 0-359 válidos */
  {const src=(o.gcolors&&typeof o.gcolors==='object')?o.gcolors:{},out={};
   Object.keys(src).forEach(k=>{const h=Math.round(Number(src[k]));if(h>=0&&h<360&&isFinite(h))out[k]=h});
   o.gcolors=out}
  /* datos que vengan dañados o escritos a mano en una copia: ids repetidos, fechas, valoraciones y tiempos inválidos */
  {const seen=new Set();let dupN=0;
   o.books.forEach(b=>{if(!b.id||seen.has(b.id))b.id='r'+Date.now().toString(36)+(dupN++).toString(36)+Math.random().toString(36).slice(2,5);seen.add(b.id);
     if(b.readAt!=null){let v=typeof b.readAt==='string'?Date.parse(b.readAt):Number(b.readAt);
       b.readAt=(isFinite(v)&&Math.abs(v)<8.6e15&&v>0)?v:null}
     if(b.rating!=null){const r=Number(b.rating);if(isFinite(r)&&r>0)b.rating=Math.min(5,r);else delete b.rating}
     if(b.rt!=null){const rt={};if(typeof b.rt==='object')for(const k in b.rt){const v=Number(b.rt[k]);if(/^\d{4}-\d{2}-\d{2}$/.test(k)&&isFinite(v)&&v>0)rt[k]=v}
       if(Object.keys(rt).length)b.rt=rt;else delete b.rt}
     if(typeof b.genres==='string')b.genres=[b.genres];
   });
   [...o.sagas,...o.universes].forEach(x=>{if(x.ratingOverride!=null){const r=Number(x.ratingOverride);if(isFinite(r)&&r>0)x.ratingOverride=Math.min(5,r);else delete x.ratingOverride}})}
  o.books.forEach(b=>{if(!b.status)b.status=b.read?'read':'unread';b.read=b.status==='read';
    /* páginas: campo nuevo. Los libros de versiones anteriores simplemente no lo traen y se quedan vacíos.
       Si viene con basura (texto, 0, negativo) se borra para que cuente como "sin dato". */
    if(b.pages!==undefined){const p=Math.round(Number(b.pages));if(p>0&&isFinite(p))b.pages=p;else delete b.pages}
    if(b.pages)delete b.pagesNo;
    /* posición de lectura del lector integrado */
    if(b.pos){const i=Math.round(Number(b.pos.i)),q=Number(b.pos.p);
      if(i>=0&&isFinite(i)){const v1=Number(b.pos.v)===1,sp1=Number(b.pos.sp)===1,oo=Math.round(Number(b.pos.o));b.pos={i,p:q>=0&&q<1&&isFinite(q)?q:0};if(oo>=0&&isFinite(oo))b.pos.o=oo;if(v1)b.pos.v=1;if(sp1)b.pos.sp=1}else delete b.pos}
    /* segunda versión del libro (modo bilingüe), marcadores y subrayados del lector: se validan al cargar */
    if(b.file2&&!(typeof b.file2==='object'&&(b.file2.uri||b.file2.idb)))delete b.file2;
    if(!b.file2&&b.pos&&b.pos.v)delete b.pos.v;
    if(b.marks!==undefined){const okv=v=>v===1?{v:1}:{};
      const m=(Array.isArray(b.marks)?b.marks:[]).map(x=>{const i=Math.round(Number(x&&x.i)),p=Number(x&&x.p);return i>=0&&isFinite(i)&&p>=0&&p<1?{id:String(x.id||('m'+Math.random().toString(36).slice(2,8))),i,p,tx:String(x.tx||'').slice(0,120),ts:Number(x.ts)||0,...okv(x.v),...(x.sp===1?{sp:1}:{})}:null}).filter(Boolean);
      if(m.length)b.marks=m;else delete b.marks}
    if(b.hl!==undefined){const m=(Array.isArray(b.hl)?b.hl:[]).map(x=>{const i=Math.round(Number(x&&x.i)),s0=Math.round(Number(x&&x.s)),e0=Math.round(Number(x&&x.e));
        return i>=0&&s0>=0&&e0>s0&&isFinite(e0)?{id:String(x.id||('h'+Math.random().toString(36).slice(2,8))),i,s:s0,e:e0,q:String(x.q||'').slice(0,200),c:'ygbp'.includes(x.c)&&x.c?x.c:'y',...(x.n?{n:String(x.n).slice(0,2000)}:{}),ts:Number(x.ts)||0,...(x.v===1?{v:1}:{}),...(x.sp===1?{sp:1}:{})}:null}).filter(Boolean);
      if(m.length)b.hl=m;else delete b.hl}
    /* ISBN: se guarda sin guiones ni espacios; si no es un ISBN válido se descarta */
    if(b.isbn!==undefined){const v=isbnOk(String(b.isbn));if(v)b.isbn=v;else delete b.isbn}
    if(Array.isArray(b.genres)){
      b.genres=b.genres.filter(g=>g!=='litfic');
      /* géneros "young adult"/"juvenile" sueltos (de versiones viejas) -> clave canónica 'ya', sin duplicar */
      b.genres=[...new Set(b.genres.map(g=>g!=='ya'&&YA_ALIASES.has(norm(g))?'ya':g))];
    }
  });return o}
const gsOf=b=>Array.isArray(b.genres)?b.genres:[];
function applyStatic(){
  document.documentElement.lang=CFG.lang;document.title=t('app');
  document.querySelectorAll('[data-t]').forEach(e=>e.textContent=t(e.dataset.t));
  $('#q').placeholder=t('search');$('#fab').setAttribute('aria-label',t('add'));$('#gear').setAttribute('aria-label',t('settings'));$('#statsbtn').setAttribute('aria-label',t('statsT'));$('#sharebtn').setAttribute('aria-label',t('share'));
}

function load(){try{const r=localStorage.getItem(KEY);if(r)return migrate(JSON.parse(r))}catch(e){}return {universes:[],sagas:[],books:[]}}
const idle=window.requestIdleCallback||(f=>setTimeout(f,1));
/* Guardado: la base de datos del navegador (IndexedDB, mucho más grande) guarda todo; en localStorage queda una copia rápida */
const TSKEY='por-leer-ts';
const DBP=(()=>{let p;const open=()=>p||(p=new Promise((ok,ko)=>{try{const r=indexedDB.open('tbr-state',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)}catch(e){ko(e)}}));
  return {get:k=>open().then(db=>new Promise((ok,ko)=>{const rq=db.transaction('s').objectStore('s').get(k);rq.onsuccess=()=>ok(rq.result);rq.onerror=()=>ko(rq.error)})),
    set:(k,v)=>open().then(db=>new Promise((ok,ko)=>{const tx=db.transaction('s','readwrite');tx.objectStore('s').put(v,k);tx.oncomplete=()=>ok();tx.onerror=()=>ko(tx.error);tx.onabort=()=>ko(tx.error)}))}})();
let svT,dirty=false,warned=false,idbReady=false,stripLocal=false;
function flush(){
  if(!dirty)return;
  if(!idbReady){clearTimeout(svT);svT=setTimeout(flush,250);return}
  dirty=false;clearTimeout(svT);
  const ts=Date.now();let json;
  try{json=JSON.stringify(S)}catch(e){return}
  let localOk=false;
  const local=strip=>{try{localStorage.setItem(KEY,strip?JSON.stringify(S,(k,v)=>k==='cover'?undefined:v):json);localStorage.setItem(TSKEY,String(ts));return true}catch(e){return false}};
  localOk=local(stripLocal);
  if(!localOk&&!stripLocal){stripLocal=true;localOk=local(true)}
  /* copia aparte de los enlaces a archivos: si por cualquier motivo un libro pierde su enlace, se recupera al abrir */
  try{const refs={};S.books.forEach(b=>{if(b.file||b.file2)refs[b.id]={f:b.file||null,g:b.file2||null,p:b.pos||null}});localStorage.setItem(REFKEY,JSON.stringify(refs))}catch(e){}
  DBP.set('main',{t:ts,json}).catch(()=>{if(!localOk&&!warned){warned=true;try{toast(t('storageFull'))}catch(_){}}});
}
function save(){dirty=true;clearTimeout(svT);svT=setTimeout(()=>idle(flush,{timeout:1500}),400)}
const REFKEY='por-leer-refs';
async function bootStore(){
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
  try{
    const rec=await DBP.get('main');
    let lts=0;try{lts=+localStorage.getItem(TSKEY)||0}catch(e){}
    if(rec&&rec.json){
      let same=false;try{const raw=localStorage.getItem(KEY);same=rec.t===lts&&!!raw&&raw.length===rec.json.length}catch(e){}
      if(same){/* la copia rápida ya es idéntica */}
      else if(rec.t>=lts&&!dirty){S=migrate(JSON.parse(rec.json));ver++;render(false)}
      else if(!dirty||rec.t<lts){
        /* la copia rápida es más nueva: se recuperan las portadas guardadas en la base de datos */
        try{const old=JSON.parse(rec.json),cov=new Map((old.books||[]).filter(b=>b.cover).map(b=>[b.id,b.cover]));
          S.books.forEach(b=>{if(!b.cover&&cov.has(b.id))b.cover=cov.get(b.id)});render(false)}catch(e){}
        dirty=true;
      }
    }else if(S.books.length||S.sagas.length||S.universes.length){dirty=true}
  }catch(e){}
  /* recupera enlaces a archivos que un libro haya perdido (el libro existe, pero ya no trae su archivo) */
  try{const refs=JSON.parse(localStorage.getItem(REFKEY)||'{}');let n=0;
    S.books.forEach(b=>{const r=refs[b.id];if(!r)return;
      if(!b.file&&r.f){b.file=r.f;n++}
      if(!b.file2&&r.g&&b.file){b.file2=r.g;n++}
      if(!b.pos&&r.p)b.pos=r.p});
    if(n){S=migrate(S);dirty=true;render(false)}}catch(e){}
  rdrPatchApply();
  idbReady=true;if(dirty)flush();
}
const rdrSaveNow=()=>{try{const L=window.__LECTOR__;if(L&&L.save)L.save()}catch(e){}};
addEventListener('pagehide',()=>{rdrSaveNow();flush()});document.addEventListener('visibilitychange',()=>{if(document.hidden){rdrSaveNow();flush()}else rdrPatchApply()});
/* en Android la vista web no siempre avisa de que la app se va: el aviso fiable es el de Capacitor */
try{if(CAP&&CAP.App&&CAP.App.addListener){CAP.App.addListener('pause',()=>{rdrSaveNow();flush()});CAP.App.addListener('resume',()=>rdrPatchApply())}}catch(e){}
/* ---- lo que guardó la ventana aparte del lector ----
   Esa ventana nunca reescribe la lista (hay dos copias en memoria y se pisarían): deja los cambios
   en una clave por libro y la app los aplica a su copia al volver. */
const PKEY='por-leer-rdr-patch',PFIELDS=['pos','marks','hl','file','file2','looks','vl','rt','rating','note'];
function rdrPatchApply(){
  let keys=[];
  try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.indexOf(PKEY+':')===0)keys.push(k)}}catch(e){return false}
  if(!keys.length)return false;
  let n=0;
  keys.forEach(k=>{
    let p=null;try{p=JSON.parse(localStorage.getItem(k)||'null')}catch(e){}
    try{localStorage.removeItem(k)}catch(e){}
    const b=p&&book(k.slice(PKEY.length+1));if(!b)return;
    PFIELDS.forEach(f=>{
      if(!(f in p))return;
      if(p[f]===null||p[f]===undefined){if(b[f]!==undefined){delete b[f];n++}}
      else if(JSON.stringify(b[f])!==JSON.stringify(p[f])){b[f]=p[f];n++}
    });
    if(p.st&&p.st!==stOf(b)){setStatus(b,p.st);n++}
    else if(!p.st&&p.read&&stOf(b)!=='read'){setStatus(b,'read');n++}
    if(b.file)BROKEN.delete(b.id);
  });
  /* se guarda ya (no con retraso): la ventana del lector lee de aquí si se vuelve a abrir enseguida */
  if(n){dirty=true;flush();render(false)}
  return n>0;
}
/* si la librería ya está en la página (vista previa con todo incrustado) no se vuelve a pedir */
const LIBG={'lib/jszip.min.js':'JSZip'};
const libs={};function lib(src){const g=LIBG[src];if(g&&window[g])return Promise.resolve();
  return libs[src]||(libs[src]=new Promise((ok,ko)=>{const x=document.createElement('script');x.src=src;x.onload=ok;x.onerror=()=>{delete libs[src];ko()};document.head.appendChild(x)}))}
let S=load();
let HD=false;try{HD=localStorage.getItem('por-leer-hd')==='1'}catch(e){}
let HP=false;try{HP=localStorage.getItem('por-leer-hp')==='1'}catch(e){}
const ui={q:'',file:'',status:['all'],min:0,author:'',genres:[],open:{},readFrom:null,readTo:null,pgMin:null,pgMax:null};
const allSt=a=>a.length===1&&a[0]==='all';

/* ---------- datos ---------- */
const IX={};function ix(k){const a=S[k],c=IX[k];if(c&&c.ref===a&&c.n===a.length)return c.m;const m=new Map(a.map(x=>[x.id,x]));IX[k]={ref:a,n:a.length,m};return m}
const saga=id=>id?ix('sagas').get(id):undefined;
const uni=id=>id?ix('universes').get(id):undefined;
const book=id=>ix('books').get(id);
let GB=null;function groups(){if(GB&&GB.ref===S.books&&GB.n===S.books.length&&GB.v===ver)return GB;const bs=new Map(),lo=new Map(),ix2=new Map();S.books.forEach((b,i)=>{ix2.set(b,i);if(saga(b.sagaId)){(bs.get(b.sagaId)||bs.set(b.sagaId,[]).get(b.sagaId)).push(b)}else if(b.universeId){(lo.get(b.universeId)||lo.set(b.universeId,[]).get(b.universeId)).push(b)}});return GB={ref:S.books,n:S.books.length,v:ver,bs,lo,ix2}}
let ver=0;
const booksOf=id=>groups().bs.get(id)||[];
const looseOf=id=>groups().lo.get(id)||[];
const uniOfBook=b=>{const s=saga(b.sagaId);return uni(s?s.universeId:b.universeId)};
const uniBooks=id=>S.sagas.filter(s=>s.universeId===id).flatMap(s=>booksOf(s.id)).concat(looseOf(id));
/* Autores distintos que hay dentro de un universo (series y libros sueltos), separados por coma
   y sin repetir. Se compara sin tildes ni mayúsculas, pero se guarda el nombre tal como se escribió. */
function uniAuthorsAuto(id){
  const seen=new Map(),add=a=>{a=(a||'').trim();if(!a||a===t('unknown'))return;const k=norm(a);if(!seen.has(k))seen.set(k,a)};
  S.sagas.filter(s=>s.universeId===id).forEach(s=>add(s.author));
  uniBooks(id).forEach(b=>add(b.author));
  return [...seen.values()].join(', ');
}
/* Mantiene al día el autor de cada universo, salvo los que tú hayas escrito a mano (authorManual) */
function syncUniAuthors(){
  S.universes.forEach(u=>{if(u.authorManual)return;const a=uniAuthorsAuto(u.id);if(a&&a!==u.author)u.author=a});
}
function avg(a){return a.length?a.reduce((x,y)=>x+y,0)/a.length:null}
function sagaAuto(s){return avg(booksOf(s.id).map(rat).filter(r=>r>0))}
function sagaRating(s){return s.ratingOverride!=null?s.ratingOverride:sagaAuto(s)}
function uniAuto(u){return avg(S.sagas.filter(s=>s.universeId===u.id).map(sagaRating).concat(looseOf(u.id).map(rat)).filter(r=>r!=null&&r>0))}
function uniRating(u){return u.ratingOverride!=null?u.ratingOverride:uniAuto(u)}
const fmt=v=>{const r=(Math.round(v*10)/10).toString();return CFG.lang==='es'?r.replace('.',','):r};
/* español: día/mes/año · inglés: mes/día/año (sigue el idioma de la app, no el del teléfono) */
const fmtDate=ts=>{try{const d=new Date(ts),p=n=>String(n).padStart(2,'0'),dd=p(d.getDate()),mm=p(d.getMonth()+1),yy=p(d.getFullYear()%100);return CFG.lang==='en'?`${mm}/${dd}/${yy}`:`${dd}/${mm}/${yy}`}catch(e){return ''}};
const dateInputVal=ts=>{const d=new Date(ts);const p=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`};
const dateFromInput=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s||'');if(!m)return Date.now();return new Date(+m[1],+m[2]-1,+m[3],12,0,0).getTime()};
function byOrder(oKey,fallback){return (a,b)=>{
  const ao=a[oKey],bo=b[oKey],ha=ao!=null&&ao!=='',hb=bo!=null&&bo!=='';
  if(ha&&hb&&ao!==bo)return ao-bo; if(ha!==hb)return ha?-1:1; return fallback(a,b);};}
const lastReadOf=list=>{let m=0;for(const b of list){if(b.readAt&&b.readAt>m)m=b.readAt}return m};
/* CFG.groupSort: criterio de orden para libros/series agrupados que NO tienen un número de Orden manual puesto.
   Cuando sí hay número de Orden, ese número siempre manda (vía byOrder); esto solo decide el criterio de respaldo. */
function groupFallbackCmp(getName,getRating,getLastRead){
  if(CFG.groupSort==='rating')return (a,b)=>((getRating(b)||0)-(getRating(a)||0))||coll.compare(getName(a),getName(b));
  if(CFG.groupSort==='date')return (a,b)=>{const la=getLastRead(a)||0,lb=getLastRead(b)||0,ha=la>0,hb=lb>0;
    if(ha&&hb&&la!==lb)return lb-la; if(ha!==hb)return ha?-1:1; return coll.compare(getName(a),getName(b))};
  return (a,b)=>coll.compare(getName(a),getName(b));
}
const idx=b=>{const v=groups().ix2.get(b);return v==null?-1:v};

/* ---------- iconos ---------- */
function stars(v,size){return `<span class="stars2" style="--v:${v}${size?';font-size:'+size+'px':''}"></span>`}
const CHECK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const PEN='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
const CHEV='<svg class="chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>';
const I_SAGA='<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="4" height="16" rx="1"/><rect x="9" y="4" width="4" height="16" rx="1"/><path d="M15.5 5.5l3.8-1 3 15.4-3.8 1z"/></svg>';
const I_UNI='<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-25 12 12)"/><circle cx="19.5" cy="6" r="1" fill="currentColor"/></svg>';
const I_FILT='<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M7 12h10M10 18h4"/></svg>';
const I_GEAR='<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';

/* ---------- filtros ---------- */
function passes(b){
  if(!allSt(ui.status)&&!ui.status.includes(stOf(b)))return false;
  if(ui.min&&rat(b)<ui.min)return false;
  if(ui.file){const has=!!b.file;if(ui.file==='with'&&!has)return false;if(ui.file==='without'&&has)return false;if(ui.file==='broken'&&!(has&&BROKEN.has(b.id)))return false}
  if(ui.author&&b.author!==ui.author)return false;
  if(ui.genres.length&&!gsOf(b).some(g=>ui.genres.includes(g)))return false;
  /* filtrar por páginas deja fuera los libros que todavía no tienen el dato */
  if(ui.pgMin!=null||ui.pgMax!=null){
    if(!(b.pages>0))return false;
    if(ui.pgMin!=null&&b.pages<ui.pgMin)return false;
    if(ui.pgMax!=null&&b.pages>ui.pgMax)return false;
  }
  if(ui.readFrom||ui.readTo){
    if(!b.readAt)return false;
    /* las fechas del filtro son días enteros: 'desde' empieza a las 00:00 y 'hasta' termina a las 23:59 */
    if(ui.readFrom){const f=new Date(ui.readFrom);f.setHours(0,0,0,0);if(b.readAt<f.getTime())return false}
    if(ui.readTo){const f=new Date(ui.readTo);f.setHours(23,59,59,999);if(b.readAt>f.getTime())return false}
  }
  if(ui.q){
    const s=saga(b.sagaId),u=uniOfBook(b);
    const hay=norm([b.title,b.author,s&&s.name,s&&s.author,u&&u.name,u&&u.author].concat(gsOf(b).map(gname)).join(' '));
    if(!ui.q.split(/\s+/).every(q=>hay.includes(norm(q))))return false;
  }
  return true;
}
const filtering=()=>!!(ui.q||ui.file||!allSt(ui.status)||ui.min||ui.author||ui.genres.length||ui.readFrom||ui.readTo||ui.pgMin!=null||ui.pgMax!=null);
const isOpen=(id,hasReading)=>ui.q?true:(ui.open[id]!=null?ui.open[id]:(CFG.autoOpen||(!!hasReading&&CFG.expandReading)));

/* ---------- render ---------- */
const COVC=new Map(),LAZY=new Map();
function covUrl(c){
  if(!c||c.slice(0,5)!=='data:')return c;
  let u=COVC.get(c);if(u)return u;
  try{const i=c.indexOf(','),bin=atob(c.slice(i+1)),a=new Uint8Array(bin.length);for(let k=0;k<bin.length;k++)a[k]=bin.charCodeAt(k);
    u=URL.createObjectURL(new Blob([a],{type:c.slice(5,c.indexOf(';'))||'image/jpeg'}));COVC.set(c,u);return u}catch(e){return c}
}
function bookRow(b,inSaga,parentAuthor,inUni,showOrd){
  const cov=b.cover?`<img src="${covUrl(b.cover)}" alt="" decoding="async" loading="lazy">`:initial(b.title);
  const sx=stOf(b),rr=rat(b);
  const rt=rr>0?stars(rr)+`<div>${fmt(rr)}</div>`:(fin(b)?`<span class="add">${SI_STAR} ${t('rate')}</span>`:'');
  const pill=(sx==='reading'||sx==='dropped')?`<span class="pill ${sx}">${t('st_'+sx)}</span>`:'';
  const gtags=((!inSaga&&!inUni)||CFG.innerGen)?(()=>{const g=gsAlpha(gsOf(b));return g.slice(0,3).map(tag).join('')+(g.length>3?`<span class="tag" style="--gh:270;opacity:.75" data-a="edit-book" data-id="${b.id}">+${g.length-3}</span>`:'')})():'';
  const rdate=(((!inSaga&&!inUni)||CFG.innerDate)&&b.readAt)?`<div class="rdate">${fmtDate(b.readAt)}</div>`:'';
  return `<div class="row ${sx} ${sx==='read'?'read':''} ${inUni?'urow':''}" ${dragAttr(b,inSaga,inUni)}>
    ${inSaga&&showOrd?`<span class="ord">${b.sagaOrder!=null&&b.sagaOrder!==''?b.sagaOrder:''}</span>`:''}
    <button class="seal" data-a="status-book" data-id="${b.id}" aria-label="${t('statusT')}: ${t('st_'+sx)}"><svg class="ico ck"><use href="#${sx==='dropped'?'i-x':'i-check'}"/></svg></button>
    <span class="cov">${cov}</span>
    <span class="bt"><div class="btitle">${esc(b.title)}</div>${parentAuthor&&norm(parentAuthor)===norm(b.author)?'':`<div class="bauth">${esc(b.author)}</div>`}${(pill||gtags)?`<div class="bgen">${pill}${gtags}</div>`:''}</span>
    <span class="br" ${rt?`data-a="rate-book" data-id="${b.id}"`:''}>${rt}</span>
    <span class="bacts">${rdate}<span class="bbtns">${b.file?`<button class="pen openb${BROKEN.has(b.id)?' brk':''}" data-a="open-file" data-id="${b.id}" aria-label="${t('fileOpen')}"><svg class="ico"><use href="#i-arrow"/></svg></button>`:''}
    <button class="pen" data-a="edit-book" data-id="${b.id}" aria-label="${t('editBook')}"><svg class="ico"><use href="#i-pen"/></svg></button></span></span>
  </div>`;
}
function sagaCard(s,vis,uniAuthor,inUni){
  const all=booksOf(s.id),done=all.length>0&&all.every(fin);
  const r=sagaRating(s),readN=all.filter(b=>stOf(b)==='read').length;
  const list=vis.slice().sort(byOrder('sagaOrder',groupFallbackCmp(b=>b.title,b=>rat(b),b=>b.readAt)));
  /* la columna del número solo existe si ALGÚN libro de la serie tiene orden; si ninguno lo tiene
     se quita y todo se corre a la izquierda, y en series mixtas el hueco queda vacío para no desalinear */
  const anyOrd=all.some(b=>b.sagaOrder!=null&&b.sagaOrder!=='');
  const open=isOpen(s.id,all.some(b=>stOf(b)==='reading')),body=()=>{const a=list.map(b=>bookRow(b,true,s.author,false,anyOrd));return a.length?a:[`<div class="empty" style="padding:14px">${t('noBooks')}</div>`]};
  if(!open)LAZY.set(s.id,body);
  return `<section class="card ${done?'done':''} ${open?'open':''}" data-dk="s:${s.id}" data-grp="${inUni?'u:'+s.universeId:''}" data-drop="s:${s.id}">
    <div class="ghead" role="button" tabindex="0" data-a="toggle-open" data-id="${s.id}">
      ${CHEV}
      <span class="ttl"><div class="gname">${esc(s.name)}</div><div class="gmeta">${t('saga')}${uniAuthor&&norm(uniAuthor)===norm(s.author)?'':' · '+esc(s.author)}</div>${aggTags(inUni?[]:gsAgg(all))}</span>
      <span class="gside">${r>0?stars(r)+`<span>${fmt(r)}${s.ratingOverride==null?` (${t('avg')})`:''}</span>`:''}<span>${t('readOf',readN,all.length)}</span></span>
      <button class="pen" data-a="edit-saga" data-id="${s.id}" aria-label="${t('editSaga')}"><svg class="ico"><use href="#i-pen"/></svg></button>
    </div>
    <div class="gbody"><div class="gbin">${open?body().join(''):''}</div></div>
  </section>`;
}
function sortItems(items){
  const alpha=(a,b)=>coll.compare(a.name,b.name),rating=(a,b)=>((b.rating||0)-(a.rating||0))||alpha(a,b),type=(a,b)=>((a.k||0)-(b.k||0))||alpha(a,b);
  /* por leer y leyendo (cada uno con su orden): solo rating, nombre o tipo (sin fecha de lectura, porque aún no tienen) */
  const pendKey={alpha,rating,type}[CFG.sortPend]||alpha;
  const readKey={alpha,rating,type}[CFG.sortReading]||alpha;
  /* leídos y abandonados: además pueden ordenarse por fecha de lectura (la más reciente que tengan dentro, si es una serie o universo) */
  const doneKey={dateDesc:(a,b)=>((b.lastRead||0)-(a.lastRead||0))||alpha(a,b),dateAsc:(a,b)=>((a.lastRead||0)-(b.lastRead||0))||alpha(a,b),alpha,rating,type}[CFG.sortDone]||alpha;
  const rank=x=>x.reading?0:(CFG.readLast&&x.done?2:1);
  items.sort((a,b)=>(rank(a)-rank(b))||(rank(a)===2?doneKey(a,b):rank(a)===0?readKey(a,b):pendKey(a,b)));
}
let rtok=0;
/* sección de cada elemento de la lista (0 leyendo, 1 pendientes, 2 leídos) y marca de fin de sección */
const HIDL=[null,null,null];
const rkTag=(h,r)=>h.replace(/^(\s*<\w+)/,'$1 data-rk="'+r+'"');
const rkEnd=r=>`<i class="rke" data-e="${r}"></i>`;
/* Mostrar u ocultar «Por leer» / «Leídos» sin rehacer la lista: ocultar es solo una clase de CSS;
   mostrar lo que aún no se había construido lo pinta por tandas para que el teléfono no se trabe. */
function toggleRank(r){
  const listEl=$('#list');if(!listEl)return;
  if(r===2)HD=!HD;else HP=!HP;
  try{localStorage.setItem(r===2?'por-leer-hd':'por-leer-hp',(r===2?HD:HP)?'1':'0')}catch(e){}
  const hide=(r===2?HD:HP)&&!ui.q&&allSt(ui.status),cls=r===2?'hd':'hp';
  const btn=listEl.querySelector('.sep.tg[data-a="'+(r===2?'tgdone':'tgpend')+'"]');
  if(btn)btn.setAttribute('aria-expanded',String(!hide));
  if(hide){listEl.classList.add(cls);return}
  const pend=HIDL[r],end=listEl.querySelector('.rke[data-e="'+r+'"]');
  const pop=()=>{let n=0;for(let e=btn&&btn.nextElementSibling;e&&n<8&&!e.classList.contains('rke')&&!e.classList.contains('sep');e=e.nextElementSibling,n++){
    e.classList.add('rkin');setTimeout(()=>e.classList.remove('rkin'),260)}};
  if(!pend||!pend.length){listEl.classList.remove(cls);pop();return}
  /* la lista aún se está pintando por tandas y la marca de fin no existe: lo más seguro es rehacerla */
  if(!end){render(false);return}
  HIDL[r]=null;listEl.classList.remove(cls);
  const tk=rtok;let i=0;
  const put=n=>{if(tk!==rtok)return;end.insertAdjacentHTML('beforebegin',pend.slice(i,i+n).map(f=>rkTag(f(),r)).join(''));i+=n};
  put(14);pop();
  const more=()=>{if(tk!==rtok||i>=pend.length)return;put(30);if(i<pend.length)idle(more,{timeout:250})};
  if(i<pend.length)idle(more,{timeout:250});
}
/* abrir un grupo cerrado: las primeras tarjetas salen enseguida y el resto va llegando */
function fillLazy(gb,parts){
  const v0=ver,FIRST=12,STEP=24;let i=FIRST;
  gb.innerHTML=parts.slice(0,FIRST).join('');
  const more=()=>{if(ver!==v0||!gb.isConnected||i>=parts.length)return;gb.insertAdjacentHTML('beforeend',parts.slice(i,i+STEP).join(''));i+=STEP;if(i<parts.length)idle(more,{timeout:200})};
  if(parts.length>FIRST)idle(more,{timeout:200});
}
function render(persist=true){
  ver++;LAZY.clear();syncUniAuthors();document.body.classList.toggle('nostrike',!CFG.strike);document.body.classList.add('magic');
  const vis=S.books.filter(passes),f=filtering();
  const visSaga=new Map(),visLoose=new Map(),standalone=[];
  vis.forEach(b=>{
    if(saga(b.sagaId)){(visSaga.get(b.sagaId)||visSaga.set(b.sagaId,[]).get(b.sagaId)).push(b)}
    else if(uni(b.universeId)){(visLoose.get(b.universeId)||visLoose.set(b.universeId,[]).get(b.universeId)).push(b)}
    else standalone.push(b);
  });
  const sagasByUni=new Map();S.sagas.forEach(s=>{if(s.universeId)(sagasByUni.get(s.universeId)||sagasByUni.set(s.universeId,[]).get(s.universeId)).push(s)});
  const items=[];
  const recentOf=list=>{let m=-1;for(const b of list){const i=idx(b);if(i>m)m=i}return m};
  S.universes.forEach(u=>{
    const usagas=sagasByUni.get(u.id)||[];
    const ss=usagas.map(s=>({s,v:visSaga.get(s.id)||[]})).filter(x=>x.v.length||!f);
    const lb=visLoose.get(u.id)||[];
    if(!ss.length&&!lb.length&&f)return;
    const all=uniBooks(u.id),nl=looseOf(u.id).length;
    const mix=ss.map(x=>({o:x.s.universeOrder,n:x.s.name,rating:sagaRating(x.s),lastRead:lastReadOf(booksOf(x.s.id)),h:()=>sagaCard(x.s,x.v,u.author,true)}))
      .concat(lb.map(b=>({o:b.universeOrder,n:b.title,rating:rat(b),lastRead:b.readAt||0,h:()=>bookRow(b,false,u.author,true)})));
    const done=all.length>0&&all.every(fin);
    const r=uniRating(u);
    mix.sort(byOrder('o',groupFallbackCmp(x=>x.n,x=>x.rating,x=>x.lastRead)));
    const nsg=usagas.length;
    const cnt=[nsg?t('sagas',nsg):'',nl?t('books',nl):''].filter(Boolean).join(' · ')||t('empty');
    const uReading=all.some(b=>stOf(b)==='reading');
    items.push({k:2,name:u.name,done,reading:uReading,rating:r,recent:recentOf(all),lastRead:lastReadOf(all),h:()=>{
      const open=isOpen(u.id,uReading),body=()=>{const a=mix.map(x=>x.h());return a.length?a:[`<div class="empty" style="padding:14px">${t('emptyBody')}</div>`]};
      if(!open)LAZY.set(u.id,body);
      return `<section class="card uni ${open?'open':''} ${done?'done':''}" data-drop="u:${u.id}">
      <div class="ghead" role="button" tabindex="0" data-a="toggle-open" data-id="${u.id}">
        ${CHEV}
        <span class="ttl"><div class="gname">${esc(u.name)}</div><div class="gmeta">${t('universe')} · ${esc(u.author)}</div>${aggTags(gsAgg(all))}</span>
        <span class="gside">${r>0?stars(r)+`<span>${fmt(r)}${u.ratingOverride==null?` (${t('avg')})`:''}</span>`:''}<span>${cnt}</span></span>
        <button class="pen" data-a="edit-uni" data-id="${u.id}" aria-label="${t('editUni')}"><svg class="ico"><use href="#i-pen"/></svg></button>
      </div>
      <div class="gbody"><div class="gbin">${open?body().join(''):''}</div></div></section>`}});
  });
  S.sagas.filter(s=>!uni(s.universeId)).forEach(s=>{
    const v=visSaga.get(s.id)||[];
    if(!v.length&&f)return;
    const all=booksOf(s.id);
    items.push({k:1,name:s.name,done:all.length>0&&all.every(fin),reading:all.some(b=>stOf(b)==='reading'),rating:sagaRating(s),recent:recentOf(all),lastRead:lastReadOf(all),h:()=>sagaCard(s,v)});
  });
  standalone.forEach(b=>items.push({k:0,name:b.title,done:fin(b),reading:stOf(b)==='reading',rating:rat(b),recent:idx(b),lastRead:b.readAt||0,h:()=>bookRow(b,false)}));
  sortItems(items);
  const rk=x=>x.reading?0:(CFG.readLast&&x.done?2:1);
  const cnt=[0,0,0];items.forEach(i=>cnt[rk(i)]++);
  const multi=cnt.filter(Boolean).length>1;
  /* pintado por tandas: lo primero aparece enseguida y el resto se añade mientras el teléfono descansa */
  const tok=++rtok,listEl=$('#list'),hideDone=HD&&multi&&!ui.q&&allSt(ui.status),hidePend=HP&&multi&&!ui.q&&allSt(ui.status);
  HIDL[1]=hidePend?[]:null;HIDL[2]=hideDone?[]:null;
  listEl.classList.remove('hd','hp');
  const sy=window.scrollY,lh=listEl.offsetHeight;
  if(!items.length){listEl.style.minHeight='';listEl.innerHTML=`<div class="empty">${f?t('noMatch'):t('emptyList')}</div>`}
  else{
    let i=0,lastR=-1;
    const build=n=>{let h='';const end=Math.min(items.length,i+n);
      for(;i<end;i++){const it=items[i],r=rk(it);
        if(r!==lastR&&lastR>=0)h+=rkEnd(lastR);
        if(multi&&r!==lastR)h+=r===2?`<button type="button" class="sep s2 tg" data-a="tgdone" aria-expanded="${!hideDone}"><svg class="chv" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>${t('secDone')}<span>${cnt[r]}</span></button>`:r===1?`<button type="button" class="sep s1 tg" data-a="tgpend" aria-expanded="${!hidePend}"><svg class="chv" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>${t('secPending')}<span>${cnt[r]}</span></button>`:`<div class="sep s${r}">${t('secReading')}<span>${cnt[r]}</span></div>`;
        lastR=r;
        /* lo que está oculto no se construye: se guarda la receta y se pinta solo cuando lo muestras */
        if(HIDL[r]){HIDL[r].push(it.h);continue}
        h+=rkTag(it.h(),r)}
      if(i>=items.length&&lastR>=0)h+=rkEnd(lastR);
      return h};
    if(lh>0&&sy>0)listEl.style.minHeight=lh+'px';
    listEl.innerHTML=build(22);
    if(sy>0)window.scrollTo({top:sy,behavior:'instant'});
    if(i>=items.length)listEl.style.minHeight='';
    const more=()=>{if(tok!==rtok)return;if(i>=items.length){listEl.style.minHeight='';return}listEl.insertAdjacentHTML('beforeend',build(40));if(i<items.length)idle(more,{timeout:300});else listEl.style.minHeight=''};
    if(i<items.length)idle(more,{timeout:300});
  }
  const nRead=S.books.filter(b=>stOf(b)==='read').length,nPend=S.books.filter(b=>{const x=stOf(b);return x==='unread'||x==='reading'}).length;
  $('#count').innerHTML=`<span>${nPend} ${t('pending')}</span><span>${nRead} ${t('readN')}</span>`;
  const nf=(ui.file?1:0)+(ui.min?1:0)+(ui.author?1:0)+ui.genres.length+(ui.status.length>1?1:0)+(ui.readFrom||ui.readTo?1:0)+(ui.pgMin!=null||ui.pgMax!=null?1:0);
  $('#chips').innerHTML=[['all',t('all')],['unread',t('unread')],['reading',t('readingF')],['read',t('read')],['dropped',t('st_dropped')]].map(([k,x])=>
    `<button class="chip" data-a="status" data-k="${k}" aria-pressed="${ui.status.length===1&&ui.status[0]===k}">${x}</button>`).join('');
  $('#filtw').innerHTML=`<button class="chip filt ${nf?'on':''}" data-a="filters" aria-label="${t('filters')}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16M7 12h10M10 18h4"/></svg>${nf?`<b>${nf}</b>`:''}</button>`;
  if(persist)save();
}

/* al borrar libros: se quitan también sus restos guardados aparte (parche del lector, respaldo del enlace, tamaños del PDF) */
function purgeBooks(ids){try{const rf=JSON.parse(localStorage.getItem(REFKEY)||'{}');let ch=false;
  ids.forEach(id=>{if(rf[id]){delete rf[id];ch=true}localStorage.removeItem(PKEY+':'+id);localStorage.removeItem('por-leer-pdfsz:'+id)});
  if(ch)localStorage.setItem(REFKEY,JSON.stringify(rf))}catch(e){}}
/* ---------- hoja inferior ---------- */
function openSheet(html){ onDismiss=null; sheetGuard=null; const sh=$('#sheet'); sh.innerHTML=html; sh.scrollTop=0; $('#back').classList.add('on'); void sh.offsetHeight; requestAnimationFrame(()=>sh.classList.add('on')); }
let onDismiss=null,sheetGuard=null;
/* ---------- vistas a pantalla completa (Ajustes, Estadísticas) ----------
   Se superponen a la lista sin destruirla, así que volver atrás no vuelve a dibujarla
   ni pierde la posición de desplazamiento. Tienen su propio onDismiss, independiente
   del de las hojas, porque desde una vista se puede abrir una hoja encima. */
let onViewDismiss=null;
const I_BACK='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
/* Modo "página" (Ajustes, Estadísticas, Wrap): la vista hace scroll como una página normal en vez de dentro de un
   contenedor propio. Así la captura de pantalla larga del teléfono puede seguir bajando todo lo que haga falta.
   Mientras está abierta se oculta la lista de debajo, y al cerrar se vuelve a la misma posición. */
let VPG_Y=0;
const inPg=()=>document.body.classList.contains('vpg');
function exitPg(){if(!inPg())return;document.body.classList.remove('vpg');window.scrollTo({top:VPG_Y,behavior:'instant'})}
const vGet=()=>{const v=$('#view');return v.classList.contains('pg')?window.scrollY:v.scrollTop};
const vSet=y=>{const v=$('#view');if(v.classList.contains('pg'))window.scrollTo({top:y,behavior:'instant'});else v.scrollTop=y};
function openView(icon,title,sub,html,page){
  onViewDismiss=null;
  const v=$('#view'),pg=!!page;
  v.classList.toggle('pg',pg);if(!pg)exitPg();
  v.innerHTML=`<div class="vhero"><div class="vhrow">`
    +`<button type="button" class="vback" id="vback" aria-label="${t('back')}">${I_BACK}</button>`
    +`${icon}<div style="min-width:0"><h2>${title}</h2><div class="hs">${sub||''}</div></div></div></div>`
    +html;
  v.scrollTop=0;
  if(pg&&inPg())window.scrollTo({top:0,behavior:'instant'});
  $('#vback').onclick=dismissView;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(pg&&!inPg()){VPG_Y=window.scrollY;document.body.classList.add('vpg');window.scrollTo({top:0,behavior:'instant'})}
    v.classList.add('on')}));
}
const viewOpen=()=>$('#view').classList.contains('on');
function closeView(){ const v=$('#view'); v.classList.remove('on'); exitPg(); onViewDismiss=null; cfgSnap=null; }
/* salir descartando (flecha, Escape, botón atrás): igual que deslizar una hoja hacia abajo */
function dismissView(){ const f=onViewDismiss; onViewDismiss=null; if(f&&f()==='keep')return; closeView(); }
function closeSheet(){ const sh=$('#sheet'),bk=$('#back'); sh.classList.remove('on','drag'); sh.style.transform=''; bk.classList.remove('on','drag'); bk.style.opacity=''; onDismiss=null; sheetGuard=null; cfgSnap=null; }
/* cerrar sin guardar (deslizar, tocar fuera, Escape) */
function dismissSheet(){
  /* con cambios sin guardar pide confirmación antes de cerrar (deslizar, tocar fuera, atrás) */
  if(sheetGuard&&sheetGuard()){const sh=$('#sheet'),bk=$('#back');sh.style.transform='';bk.style.opacity='';
    confirmDlg(t('discardQ'),t('discardOk'),()=>{sheetGuard=null;dismissSheet()},null,t('keepEditing'));return}
  const f=onDismiss; onDismiss=null; if(f)f(); closeSheet(); }
$('#back').onclick=dismissSheet;
/* deslizar hacia abajo desde la cabecera para cerrar */
(()=>{
  const sh=$('#sheet'),bk=$('#back');let y0=null,t0=0,dy=0,id=null;
  sh.addEventListener('pointerdown',e=>{if(!e.target.closest('.hero,.sgrip,.mhead')||e.target.closest('button,input,select,label'))return;
    y0=e.clientY;t0=performance.now();dy=0;id=e.pointerId;try{sh.setPointerCapture(id)}catch(_){}sh.classList.add('drag');bk.classList.add('drag')});
  sh.addEventListener('pointermove',e=>{if(y0==null||e.pointerId!==id)return;dy=Math.max(0,e.clientY-y0);
    sh.style.transform=`translate3d(0,${dy}px,0)`;bk.style.opacity=String(Math.max(0,1-dy/(sh.offsetHeight||600)))});
  const end=e=>{if(y0==null||e.pointerId!==id)return;const v=dy/Math.max(1,performance.now()-t0);y0=null;
    sh.classList.remove('drag');bk.classList.remove('drag');
    if(dy>110||(dy>30&&v>.6)){dismissSheet()}else{sh.style.transform='';bk.style.opacity=''}};
  sh.addEventListener('pointerup',end);sh.addEventListener('pointercancel',end);
})();
let tt;function toast(m){const x=$('#toast');x.textContent=m;x.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>x.classList.remove('on'),2600)}
function hero(icon,title,sub){return `<div class="hero"><div class="grip"></div><div class="hrow">${icon}<div style="min-width:0"><h2>${title}</h2><div class="hs" id="hsub">${sub||''}</div></div></div></div>`}
const medal=svg=>`<span class="medal">${svg}</span>`;
/* panelito compacto (sin cabecera morada), al estilo de la hoja de compartir del resumen:
   rayita para deslizar y una tarjeta con ícono (o portada), título, texto y lo demás dentro */
const mini=(icon,title,text,tid,inner,isCov)=>`<div class="sgrip"></div><div class="mcard"><div class="mhead"><span class="mic${isCov?' c':''}">${icon}</span><div class="mtx"><b>${title}</b>${text!=null?`<small${tid?` id="${tid}"`:''}>${text}</small>`:''}</div></div>${inner||''}</div>`;
/* búsquedas largas: con la app en segundo plano Android las congelaría; un servicio en primer plano (con su notificación)
   las deja seguir. keepRun lo enciende al empezar y lo apaga al terminar, dejando el resultado en la notificación. */
let keepMsg='';
const keepFO=()=>{try{return CAP?updPlugin():null}catch(e){return null}};
const keepSet=text=>{const fo=keepFO();if(fo&&fo.keepAlive)fo.keepAlive({on:true,title:t('keepT'),text}).catch(()=>{})};
async function keepRun(text,fn){
  keepMsg='';const fo=keepFO();
  if(fo&&fo.keepAlive){try{await fo.keepAlive({on:true,title:t('keepT'),text})}catch(e){}}
  try{return await fn()}
  finally{if(fo&&fo.keepAlive){try{await fo.keepAlive({on:false,done:true,title:'To be read',text:keepMsg||text})}catch(e){}}}
}
const mprog=(el,a,b)=>{el.textContent=t('pgWork',a,b);if(document.hidden)keepSet(el.textContent);const i=$('#mbar');if(i)i.style.width=Math.round(a/Math.max(1,b)*100)+'%'};

/* estrellas editables: cada estrella tiene dos zonas táctiles (media y entera) */
function rateWidget(id,val,onChange){
  const box=$('#'+id);
  const paint=()=>{
    let h='';for(let i=0;i<5;i++){const f=Math.max(0,Math.min(1,val-i));
      h+=`<span class="rs">★<b style="width:${f*100}%">★</b><button type="button" class="h l" data-v="${i+.5}" aria-label="${t('stars',i+.5)}"></button><button type="button" class="h r" data-v="${i+1}" aria-label="${t('stars',i+1)}"></button></span>`}
    box.innerHTML=`<span style="display:inline-flex">${h}</span><span class="val">${val>0?fmt(val):'—'}</span>${val>0?`<button type="button" class="mini" data-clear>${t('remove')}</button>`:''}`;
  };
  box.onclick=e=>{
    if(e.target.closest('[data-clear]')){val=0;onChange(0);paint();return}
    const x=e.target.closest('[data-v]');if(!x)return;
    const n=parseFloat(x.dataset.v);val=(val===n)?0:n;onChange(val);paint();
  };
  paint();return {set(v){val=v;paint()}};
}
/* ventana de confirmación propia (confirm() lo bloquea el visor) */
function confirmDlg(msg,okLabel,onOk,onCancel,cancelLabel){
  document.querySelectorAll('.cfm').forEach(x=>x.remove());
  const o=document.createElement('div');o.className='cfm';
  o.innerHTML=`<div class="cfmb" role="alertdialog"><p></p><div class="cfmr"><button type="button" class="btn" data-c></button><button type="button" class="btn del" data-o></button></div></div>`;
  o.querySelector('p').textContent=msg;o.querySelector('[data-o]').textContent=okLabel;o.querySelector('[data-c]').textContent=cancelLabel||t('cancel');
  const close=()=>o.remove();
  o.onclick=e=>{if(e.target===o){close();onCancel&&onCancel()}else if(e.target.closest('[data-c]')){close();onCancel&&onCancel()}else if(e.target.closest('[data-o]')){close();onOk()}};
  document.body.appendChild(o);
}
/* borrar con doble toque (sin confirm(), que el visor bloquea) */
function armDelete(btn,fn,label,armedLabel){
  let armed=false,tm;const orig=btn.innerHTML;
  btn.onclick=()=>{
    if(armed){clearTimeout(tm);fn();return}
    armed=true;btn.classList.add('arm');btn.textContent=armedLabel||t('sure');
    tm=setTimeout(()=>{armed=false;btn.classList.remove('arm');btn.innerHTML=orig},3000);
  };
}


/* ---------- archivos de los libros (copia guardada en la app; en el navegador, IndexedDB) ---------- */
const FICON='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>';
const NATIVE=!!(CAP&&(CAP.FileOpener||(window.Capacitor&&window.Capacitor.registerPlugin)));
const MAXMETA=24*1024*1024; /* tope para el respaldo de "leer el archivo entero" si la lectura por trozos falla */
const FS=(()=>{
  const idb=()=>new Promise((ok,ko)=>{const r=indexedDB.open('tbr-files',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)});
  const op=(mode,fn)=>idb().then(db=>new Promise((ok,ko)=>{const tx=db.transaction('f',mode),rq=fn(tx.objectStore('f'));tx.oncomplete=()=>ok(rq&&rq.result);tx.onerror=()=>ko(tx.error)}));
  const FO=()=>(CAP&&CAP.FileOpener)||(window.Capacitor&&window.Capacitor.registerPlugin?window.Capacitor.registerPlugin('FileOpener'):null);
  const mime=n=>/\.pdf$/i.test(n)?'application/pdf':'application/epub+zip';
  const why=e=>String(e&&(e.message||e));
  return {
    /* Android: abre el selector del sistema y guarda el enlace (uri) con permiso permanente; no copia el archivo */
    async pickNative(){
      const fo=FO();if(!fo)throw new Error('fail');
      let r;try{r=await fo.pick()}catch(e){throw new Error(/cancel/i.test(why(e))?'cancelled':'fail')}
      const type=r.type&&r.type!=='application/octet-stream'?r.type:mime(r.name||'');
      const ref={name:r.name||'libro',type,uri:r.uri};
      const size=+r.size||0;
      return {file:{name:ref.name,size,rf:FS.range(ref,size),fallback:size&&size<=MAXMETA?async()=>new File([await FS.get(ref)],ref.name,{type}):null},ref};
    },
    /* tamaño del archivo enlazado: el que se sepa o, si el sistema no lo dio, averiguado leyendo 1 byte en
       distintos sitios (unas 30 lecturas mínimas). Se recuerda (lo comparte el lector) para no repetirlo. */
    async size(ref){
      if(!ref||!ref.uri)return 0;if(+ref.size>0)return +ref.size;
      const fo=FO();if(!fo||!fo.readRange)return 0;
      let m={};try{m=JSON.parse(localStorage.getItem('tbr-fsz')||'{}')||{}}catch(e){}
      if(+m[ref.uri]>0)return +m[ref.uri];
      const has=async o=>{try{return !!(await fo.readRange({uri:ref.uri,offset:o,length:1})).data}catch(e){throw new Error(/not_found|permission|security/i.test(why(e))?'gone':'fail')}};
      if(!(await has(0)))return 0;
      let lo=0,hi=1<<20;
      while(await has(hi)){lo=hi;hi*=2;if(hi>4294967296)return 0}
      while(hi-lo>1){const mid=Math.floor((lo+hi)/2);if(await has(mid))lo=mid;else hi=mid}
      try{m[ref.uri]=lo+1;const k=Object.keys(m);if(k.length>300)delete m[k[0]];localStorage.setItem('tbr-fsz',JSON.stringify(m))}catch(e){}
      return lo+1;
    },
    /* lectura por trozos: solo se piden al sistema los bytes que hacen falta (nunca el archivo entero) */
    range(ref,size){
      const fo=FO();
      return {size,async read(off,len){
        const r=await fo.readRange({uri:ref.uri,offset:off,length:len});
        const bin=atob(r.data),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u}};
    },
    /* navegador (vista previa): no existen enlaces a archivos del dispositivo, se guarda en IndexedDB */
    async put(id,file){await op('readwrite',st=>st.put(file,id));return {name:file.name,type:mime(file.name),idb:id}},
    async get(ref){
      if(ref.uri){const fo=FO();if(!fo)throw new Error('fail');
        /* por trozos de 8 MB: un libro grande ya no congela la app leyéndolo de golpe */
        if(fo.readRange){
          try{
            const parts=[],CH=8*1024*1024;let off=0;
            for(;;){
              const r=await fo.readRange({uri:ref.uri,offset:off,length:CH});
              const bin=atob(r.data),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
              if(u.length)parts.push(u);off+=u.length;
              if(u.length<CH)break;
              await new Promise(z=>setTimeout(z,0));
            }
            if(parts.length)return new Blob(parts,{type:ref.type})
          }catch(e){if(/not_found|permission|security/i.test(why(e)))throw new Error('gone')}
        }
        let r;try{r=await fo.read({uri:ref.uri})}catch(e){throw new Error(/not_found|permission|security/i.test(why(e))?'gone':'fail')}
        const bin=atob(r.data),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return new Blob([u],{type:ref.type})}
      if(ref.idb){const f=await op('readonly',st=>st.get(ref.idb));if(f)return f}
      throw new Error('gone');
    },
    async open(ref){
      if(ref.uri){const fo=FO();if(!fo)throw new Error('fail');
        try{await fo.open({uri:ref.uri,type:ref.type})}
        catch(e){const m=why(e);throw new Error(/no_app/.test(m)?'noapp':/not_found|permission|security/i.test(m)?'gone':'fail')}
        return}
      if(!ref.idb)throw new Error('gone');
      const f=await op('readonly',st=>st.get(ref.idb));if(!f)throw new Error('gone');
      const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([f],{type:ref.type}));a.target='_blank';a.rel='noopener';a.download=ref.name;
      document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),8000);
    },
    async del(ref){try{if(!ref)return;if(ref.uri){const fo=FO();if(fo)await fo.release({uri:ref.uri})}else if(ref.idb)await op('readwrite',st=>st.delete(ref.idb))}catch(e){}},
    /* URIs con permiso de lectura que el sistema todavía conserva (para detectar enlaces que se perdieron) */
    async grantedUris(){
      const fo=FO();if(!fo)return null;
      try{const r=await fo.grantedUris();return new Set(r&&r.uris||[])}catch(e){return null}
    },
    /* elegir una CARPETA: el permiso queda sobre toda la carpeta, así que sirve para todos los archivos de dentro */
    async pickTree(){
      const fo=FO();if(!fo)throw new Error('fail');
      let r;try{r=await fo.pickTree()}catch(e){const w=why(e);
        throw new Error(/cancel/i.test(w)?'cancelled':/implement|not available/i.test(w)?'oldapk':'fail')}
      return {uri:r.uri,name:r.name||''};
    },
    /* recorre la carpeta y las subcarpetas; devuelve {uri,name,size,path} de cada .epub */
    async scanTree(uri){
      const fo=FO();if(!fo)throw new Error('fail');
      let r;try{r=await fo.scanTree({uri})}catch(e){const w=why(e);
        throw new Error(/implement|not available/i.test(w)?'oldapk':/permission/i.test(w)?'gone':'fail')}
      const out=(r&&r.files)||[];out.cut=!!(r&&r.cut);return out;
    },
    scanCancel(){try{const fo=FO();if(fo&&fo.scanCancel)fo.scanCancel().catch(()=>{})}catch(e){}},
    /* descarga de un archivo pequeño desde GitHub hecha por el teléfono (la web no puede: CORS bloquea las descargas de GitHub) */
    async download(url){
      const fo=FO();if(!fo)throw new Error('fail');
      let r;try{r=await fo.download({url})}catch(e){const w=why(e);
        throw new Error(/implement|not available/i.test(w)?'oldapk':/http_404/.test(w)?'missing':'net')}
      const bin=atob(r.data),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
      return new Blob([u]);
    },
    /* abre el libro en una PANTALLA aparte de Android (tarjeta propia en los recientes, una por libro) */
    async openReader(b){
      const fo=FO();if(!fo||!fo.openReader)throw new Error('oldapk');
      try{await fo.openReader({id:b.id,title:b.title||''})}
      catch(e){const w=why(e);throw new Error(/implement|not available/i.test(w)?'oldapk':'fail')}
    },
    /* un .epub encontrado al escanear se enlaza igual que uno elegido a mano */
    treeRef(f){return {name:f.name||'libro',type:mime(f.name||''),uri:f.uri}}
  };
})();
const BROKEN=new Set();
async function checkFileLinks(){
  if(!NATIVE)return;
  const granted=await FS.grantedUris();if(!granted)return;
  /* Un archivo cuenta como accesible si su enlace está guardado tal cual o si cae dentro de una carpeta
     a la que el sistema todavía da permiso (los enlaces hechos con carpetas viejas son de este tipo). */
  const covered=uri=>{
    if(granted.has(uri))return true;
    try{
      const m=/^(content:\/\/[^/]+)\/(?:tree\/[^/]+\/)?document\/(.+)$/.exec(uri);if(!m)return false;
      const doc=decodeURIComponent(m[2]);
      for(const g of granted){const gm=/^(content:\/\/[^/]+)\/tree\/([^/]+)$/.exec(g);
        if(gm&&gm[1]===m[1]){const td=decodeURIComponent(gm[2]);if(doc===td||doc.startsWith(td+'/'))return true}}
    }catch(e){}
    return false;
  };
  let changed=false;
  S.books.forEach(b=>{if(b.file&&b.file.uri){const bad=!covered(b.file.uri);if(bad!==BROKEN.has(b.id)){if(bad)BROKEN.add(b.id);else BROKEN.delete(b.id);changed=true}}});
  if(changed)render(false);
}
/* elegir un archivo: en el teléfono con el selector nativo (enlace), en el navegador con el input de siempre */
async function pickBook(cb){
  if(NATIVE){
    try{const {file,ref}=await FS.pickNative();await processPicked(file,ref,cb)}
    catch(e){if(String(e&&e.message)!=='cancelled')toast(t('fileFail'))}
    return;
  }
  pickTarget=cb;$('#file').click();
}
/* ---------- lector integrado (módulo opcional) ----------
   El módulo NO viaja en la app: se descarga aparte y se guarda en el teléfono.
   Mientras no esté instalado y encendido, "Ir" abre el lector externo de siempre. */
const RDR_DIR='lector',RDR_FILES=['lector.js','lector.css'];
/* se arma al descargar, porque REPO se define más abajo en el archivo */
const rdrUrl=()=>'https://github.com/'+REPO+'/releases/latest/download/lector.zip';
let RDR=null; /* módulo ya cargado en memoria */
const rdrReady=()=>!!(window.__LECTOR__||RDR);
/* instalado = marcado en ajustes, o ya presente junto a la página (pruebas y vista previa) */
let RDR_GONE=false;
const rdrInstalled=()=>!RDR_GONE&&(!!CFG.rdrVer||!!window.__LECTOR__);
const rdrActive=()=>rdrInstalled()&&CFG.rdrOn!==false;
/* lo que el módulo necesita de la app base; es su única superficie de contacto */
function rdrBridge(){window.TBR={FS,lib,book,save,t,esc,norm,toast,CFG,saveCfg,I18N,CAP,FO:()=>(CAP&&CAP.FileOpener)||(window.Capacitor&&window.Capacitor.registerPlugin?window.Capacitor.registerPlugin('FileOpener'):null),relink:b=>relinkBook(b),isRead:b=>stOf(b)==='read',status:b=>stOf(b),setStatus:(b,st)=>{setStatus(b,st);save();render(false)},markRead:b=>{setStatus(b,'read');save();render(false)}}}
async function rdrLoad(){
  if(window.__LECTOR__)return window.__LECTOR__;
  rdrBridge();
  /* el plugin de archivos, igual que FO: si no aparece en Capacitor.Plugins se pide por su nombre */
  const FSP=(()=>{try{return (CAP&&CAP.Filesystem)||(window.Capacitor&&window.Capacitor.registerPlugin?window.Capacitor.registerPlugin('Filesystem'):null)}catch(e){return null}})();
  if(FSP&&FSP.readFile&&CFG.rdrVer){
    /* el módulo descargado vive fuera del APK: se lee y se ejecuta desde un blob */
    const rd=async n=>(await FSP.readFile({path:RDR_DIR+'/'+n,directory:'DATA',encoding:'utf8'})).data;
    const css=await rd('lector.css'),js=await rd('lector.js');
    const st=document.createElement('style');st.id='lxCss';st.textContent=css;document.head.appendChild(st);
    const u=URL.createObjectURL(new Blob([js],{type:'text/javascript'}));
    try{await import(u)}finally{setTimeout(()=>URL.revokeObjectURL(u),4000)}
  }else{
    /* respaldo: carpeta lector/ junto a la página (para probar sin descargar) */
    const l=document.createElement('link');l.rel='stylesheet';l.href='lector/lector.css';document.head.appendChild(l);
    await import(new URL('lector/lector.js',document.baseURI).href);
  }
  return window.__LECTOR__;
}
/* descarga el .zip del módulo y lo descomprime en el almacenamiento de la app */
async function rdrInstall(onProg){
  if(navigator.onLine===false)throw new Error('offline');
  if(!(CAP&&CAP.Filesystem))throw new Error('nonative');
  let buf;
  if(NATIVE){
    /* en el teléfono la descarga la hace el sistema, no la página web */
    if(onProg)onProg(-1);
    buf=await FS.download(rdrUrl());
  }else{
    let r;try{r=await fetch(rdrUrl(),{redirect:'follow'})}catch(e){throw new Error('net')}
    if(!r.ok)throw new Error(r.status===404?'missing':'net');
    const total=+r.headers.get('content-length')||0;
    if(r.body&&r.body.getReader){
      const rd=r.body.getReader(),parts=[];let got=0;
      for(;;){const {done,value}=await rd.read();if(done)break;parts.push(value);got+=value.length;
        if(onProg)onProg(total?Math.min(99,Math.round(got/total*100)):-1)}
      buf=new Blob(parts);
    }else buf=await r.blob();
  }
  if(onProg)onProg(100);
  await lib('lib/jszip.min.js');
  const z=await JSZip.loadAsync(buf);
  for(const n of RDR_FILES){
    /* el zip puede traer los archivos sueltos o dentro de una carpeta */
    const f=z.file(n)||z.file(RDR_DIR+'/'+n)||z.file(new RegExp('(^|/)'+n.replace('.','\\.')+'$'))[0];
    if(!f)throw new Error('zip');
    await CAP.Filesystem.writeFile({path:RDR_DIR+'/'+n,data:await f.async('string'),directory:'DATA',encoding:'utf8',recursive:true});
  }
  RDR_GONE=false;CFG.rdrVer=VERSION;if(CFG.rdrOn===undefined)CFG.rdrOn=true;saveCfg();
}
async function rdrRemove(){
  try{if(CAP&&CAP.Filesystem)await CAP.Filesystem.rmdir({path:RDR_DIR,directory:'DATA',recursive:true})}catch(e){}
  RDR_GONE=true;delete CFG.rdrVer;saveCfg();
}
/* idiomas de las versiones de un libro bilingüe (se leen del propio epub una sola vez y se recuerdan) */
const VLC=new Map();
async function verLang(ref){
  const k=ref.name+'|'+(ref.uri||ref.idb||'');
  if(VLC.has(k))return VLC.get(k);
  let lg='';try{const m=await scanRead(ref,0,true);lg=(m&&m.lang||'').slice(0,2).toUpperCase()}catch(e){}
  VLC.set(k,lg);return lg;
}
async function verBadges(b,el){
  if(!el)return;
  el.innerHTML='<span class="vb">…</span>';
  const a=await verLang(b.file),c=await verLang(b.file2);
  if(!el.isConnected)return;
  const vl=b.vl||[];el.innerHTML=[vl[0]||a||'A',vl[1]||c||'B'].map(x=>`<span class="vb">${esc(String(x).toUpperCase())}</span>`).join('');
  el.title=t('verBoth');
}
/* ---------- un único punto de entrada para abrir un libro ---------- */
async function openBookFile(b){
  if(!b||!b.file)return;
  const esEpub=/\.epub$/i.test(b.file.name||'')||/epub/i.test(b.file.type||'')||/\.pdf$/i.test(b.file.name||'')||/pdf/i.test(b.file.type||'');   /* el lector abre epub y pdf */
  if(esEpub&&rdrActive()){
    /* ventana aparte (pantalla propia de Android). Si el APK es viejo o falla, se abre dentro de la app */
    if(NATIVE&&CFG.rdrWin!==false){
      try{await FS.openReader(b);return}catch(e){}
    }
    try{
      const L=await rdrLoad();
      if(L&&L.open){await L.open(b);return}
    }catch(e){toast(t('lxFail'))}
  }
  try{await FS.open(b.file)}catch(e){const m=String(e&&e.message);
    if(m==='gone'&&NATIVE){toast(t('fileRelink'));if(await relinkBook(b))return openBookFile(b);return}
    toast(t(m==='noapp'?'fileNoApp':m==='gone'?'fileGone':'fileFail'))}
}
/* Si el enlace a un archivo se perdió, se vuelve a elegir el archivo y el libro queda enlazado otra vez */
async function relinkBook(b){
  if(!b||!NATIVE)return false;
  try{const {ref}=await FS.pickNative();b.file=ref;BROKEN.delete(b.id);save();render(false);toast(t('fileRelinked'));return true}
  catch(e){if(String(e&&e.message)!=='cancelled')toast(t('fileFail'));return false}
}
let pickTarget=null;

/* ---------- escanear una carpeta llena de EPUB ----------
   Recorre la carpeta y sus subcarpetas y lee SOLO los datos de cada .epub (nunca el archivo entero).
   Lo que cruza con un libro que ya tienes queda enlazado a su archivo; lo que no existe se crea.
   Dos archivos del mismo libro en distinto idioma se juntan en un libro con las dos versiones del lector. */
const I_FOLD='<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7.5A1.5 1.5 0 0 1 4.5 6h4l2 2.2h7A1.5 1.5 0 0 1 19 9.7v2"/><path d="M3 7.5v10A1.5 1.5 0 0 0 4.5 19h7.6"/><circle cx="17.3" cy="16.3" r="3.2"/><path d="M19.7 18.7L22 21"/></svg>';
/* clave de comparación: sin acentos, sin signos y sin artículos, para que «El Hobbit» y «hobbit,» coincidan */
const skey=s=>norm(s).replace(/[^a-z0-9 ]+/g,' ').replace(/\b(el|la|los|las|lo|un|una|the|a|an)\b/g,' ').replace(/\s+/g,' ').trim();
/* el autor se compara con sus palabras ordenadas, así «Rowling, J. K.» y «J. K. Rowling» dan lo mismo */
const akey=s=>skey(s).split(' ').filter(Boolean).sort().join(' ');
let SCAN=null;
/* lee los datos de un .epub: por trozos (lo normal) y, si el proveedor no da el tamaño, leyéndolo entero */
/* Un .pdf casi nunca trae serie; el título y el autor, si están, se sacan de sus datos (se leen solo el principio y el final del archivo).
   Si el PDF los guarda comprimidos o vacíos, se usa el nombre del archivo. */
function pdfStr(raw){
  raw=String(raw||'').trim();if(!raw)return '';
  let b;
  if(raw[0]==='<'){const h=raw.replace(/[^0-9a-fA-F]/g,'');b=[];for(let i=0;i+1<h.length;i+=2)b.push(parseInt(h.substr(i,2),16))}
  else{b=[];raw=raw.replace(/^\(|\)$/g,'');for(let i=0;i<raw.length;i++){let c=raw.charCodeAt(i);
    if(c===92&&i+1<raw.length){const n=raw[++i];if(n==='n')c=10;else if(n==='r')c=13;else if(n==='t')c=9;else if(/[0-7]/.test(n)){let o=n;while(o.length<3&&/[0-7]/.test(raw[i+1]||''))o+=raw[++i];c=parseInt(o,8)&255}else c=n.charCodeAt(0)}
    b.push(c&255)}}
  let out='';
  if(b[0]===0xFE&&b[1]===0xFF){for(let i=2;i+1<b.length;i+=2)out+=String.fromCharCode(b[i]<<8|b[i+1])}
  else if(b[0]===0xEF&&b[1]===0xBB&&b[2]===0xBF){try{out=new TextDecoder('utf-8').decode(new Uint8Array(b.slice(3)))}catch(e){}}
  else out=b.map(c=>String.fromCharCode(c)).join('');
  return out.replace(/[\u0000-\u001f]+/g,' ').replace(/\s+/g,' ').trim();
}
async function scanReadPdf(ref,size){
  if(!(size>0)&&ref&&ref.uri){try{size=await FS.size(ref)}catch(e){}}
  if(!(size>0))return null;
  const rf=FS.range(ref,size),dec=u=>{let o='';for(let i=0;i<u.length;i+=8192)o+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return o};
  let txt='';
  try{txt=dec(await rf.read(Math.max(0,size-24576),Math.min(size,24576)));
    if(!/\/Title|\/Author/.test(txt)&&size>24576)txt+=dec(await rf.read(0,Math.min(size,16384)))}catch(e){return null}
  /* el título bueno está en el diccionario «Info» del PDF; los marcadores también tienen /Title («Capítulo 1») y no sirven */
  const val=(src,k)=>{const m=new RegExp('/'+k+'\\s*(\\((?:\\\\.|[^\\\\)])*\\)|<[0-9a-fA-F\\s]*>)').exec(src);return m?pdfStr(m[1]):''};
  let info='';
  const ir=/\/Info\s+(\d+)\s+(\d+)\s+R/.exec(txt);
  if(ir){const o=new RegExp('(?:^|[^0-9])'+ir[1]+'\\s+'+ir[2]+'\\s+obj\\s*<<([\\s\\S]*?)>>\\s*endobj').exec(txt);if(o)info=o[1]}
  /* sin referencia legible: solo vale un diccionario con datos de documento (autor, programa, fechas), nunca uno de marcador */
  if(!info){const re=/<<((?:(?!<<|>>)[\s\S]){0,4000})>>/g;let m;
    while((m=re.exec(txt))){if(/\/(Title|Author)\b/.test(m[1])&&/\/(Author|Producer|Creator|CreationDate|ModDate)\b/.test(m[1])&&!/\/(Parent|Dest|First|Next|Prev)\b/.test(m[1])){info=m[1];break}}}
  let title=val(info,'Title'),author=val(info,'Author');
  /* títulos que no dicen nada: el nombre del archivo es mejor */
  if(/^(untitled|sin t[ií]tulo|microsoft word|document\d*|scan|scanned|portada|cover|\S+\.(docx?|pdf|indd|tmp))\b/i.test(title)||title.length<2)title='';
  if(/^(unknown|desconocido|admin|user|usuario|owner|pc|windows user)$/i.test(author))author='';
  return {title,author,lang:'',pdf:true};
}
async function scanRead(ref,size,light){
  if(/\.pdf$/i.test(ref&&ref.name||'')){
    if(light)return await scanReadPdf(ref,size);
    /* al importar: la primera página como portada (con tiempo límite, un PDF raro no detiene todo) */
    if(!(size>0)&&ref&&ref.uri){try{size=await FS.size(ref)}catch(e){return null}}
    if(!(size>0))return null;
    try{return await Promise.race([readPdf({rf:FS.range(ref,size)}),new Promise(z=>setTimeout(()=>z(null),20000))])}catch(e){return null}
  }
  /* sin tamaño se averigua: leer un epub grande entero congelaba la app */
  if(!(size>0)&&ref&&ref.uri){try{size=await FS.size(ref)}catch(e){if(e&&e.message==='gone')return null}}
  if(size>0){try{return await readEpub({rf:FS.range(ref,size)},light)}catch(e){}}
  if(size&&size>MAXMETA)return null;
  try{const blob=await FS.get(ref);return await readEpub(new File([blob],ref.name,{type:ref.type}),light)}catch(e){}
  return null;
}
/* ---- ayudas para comparar títulos y autores con tolerancia ---- */
const isbn13=v=>{v=String(v||'').replace(/[\s-]/g,'').toUpperCase();
  if(/^97[89]\d{10}$/.test(v))return v;
  if(/^\d{9}[\dX]$/.test(v)){const b='978'+v.slice(0,9);let s=0;for(let i=0;i<12;i++)s+=(+b[i])*(i%2?3:1);return b+((10-s%10)%10)}
  return ''};
/* El mismo título puede venir escrito de varias formas: «01 - Nombre», «Nombre (Spanish Edition)», «Serie 3: Nombre»,
   «Nombre: una novela»… Se sacan todas las variantes razonables (la primera es el título tal cual). */
const NOISE2=/^(?:a|an|una|un)?\s*(?:novel|novela|story|historia|edition|edicion|special|illustrated|ilustrad[ao]|anniversary|aniversario|spanish|english|espanol|ingles|kindle|ebook|epub|libro|book)\b/;
function tvars(title){
  const out=[];
  const add=(s,force)=>{const k=skey(s);if(k&&(force||k.length>=6||k.split(' ').length>=2)&&!out.includes(k))out.push(k)};
  let s=String(title||'').trim(),num=null;
  add(s,true);
  s=s.replace(/\s*[\(\[][^\)\]]*[\)\]]\s*/g,' ').trim();
  add(s);
  const m=/^\s*(?:(?:libro|book|vol(?:umen|ume)?\.?|tomo|parte|part|n[ºo°]\.?|#)\s*)?(\d{1,3})\s*(?:[-–—.:)_]\s*|\s+)(?=\S)/i.exec(s);
  if(m){num=parseFloat(m[1]);s=s.slice(m[0].length);add(s)}
  const m2=/^(.*\S)\s*[-–—#]\s*(\d{1,3})\s*$/.exec(s);
  if(m2){if(num==null)num=parseFloat(m2[2]);s=m2[1];add(s)}
  const m3=/^.{2,}?\s(?:libro|book|vol(?:umen|ume)?\.?|tomo|#)?\s*\d{1,3}\s*[-–—:.]\s+(?=\S)/i.exec(s);
  if(m3)add(s.slice(m3[0].length));
  const sp=/^(.+?)\s*(?::|\s[-–—]\s)\s*(.+)$/.exec(s);
  if(sp){add(sp[2]);if(NOISE2.test(norm(sp[2])))add(sp[1])}
  return {vars:out,num};
}
const cleanTitle=t=>String(t||'').replace(/\s*[\(\[][^\)\]]*[\)\]]\s*/g,' ')
  .replace(/^\s*(?:(?:libro|book|vol(?:umen|ume)?\.?|tomo|parte|part|n[ºo°]\.?|#)\s*)?\d{1,3}\s*(?:[-–—.:)_]\s*|\s+)(?=[^\d\s])/i,'')
  .replace(/\s*[-–—#]\s*\d{1,3}\s*$/,'').replace(/\s+/g,' ').trim();
const atoks=s=>{const a=norm(s).replace(/[^a-z0-9]+/g,' ').split(' ').filter(Boolean),o=[];let run=false;
  /* iniciales sueltas seguidas ("T. J.") se unen: así "T. J. Klune" y "TJ Klune" son la misma persona */
  a.forEach(x=>{if(x.length===1&&run)o[o.length-1]+=x;else{o.push(x);run=x.length===1}});return o};
const asplit=s=>String(s||'').split(/\s*(?:;|&|\/|\||\by\b|\band\b)\s*/i).map(atoks).filter(x=>x.length);
function aSimT(A,B){
  if(!A.length||!B.length)return false;
  const sa=new Set(A),sb=new Set(B);
  if(sa.size===sb.size&&[...sa].every(x=>sb.has(x)))return true;
  const [s1,s2]=sa.size<=sb.size?[sa,sb]:[sb,sa];
  let shared=0;for(const x of s1)if(s2.has(x)&&x.length>1)shared++;
  if(!shared)return false;
  for(const x of s1){if(s2.has(x))continue;let ok=false;for(const y of s2){if(y[0]===x[0]){ok=true;break}}if(!ok)return false}
  return true;
}
const aSim=(a,b)=>{const pa=asplit(a),pb=asplit(b);return pa.some(x=>pb.some(y=>aSimT(x,y)))};
function simil(a,b){
  if(a===b)return 1;const n=a.length,m=b.length;if(!n||!m)return 0;
  let prev=Array.from({length:m+1},(_,j)=>j);
  for(let i=1;i<=n;i++){const cur=[i];for(let j=1;j<=m;j++)cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));prev=cur}
  return 1-prev[m]/Math.max(n,m);
}
/* índices de la lista actual, para cruzar cada archivo sin recorrerla una y otra vez */
function scanIx(){
  const byTA=new Map(),byT=new Map(),byV=new Map(),byI=new Map(),bySO=new Map(),sgK=new Map(),byA=new Map(),tokIx=new Map(),ba=new Map();
  S.sagas.forEach(s=>{const k=skey(s.name);if(k&&!sgK.has(k))sgK.set(k,s)});
  S.books.forEach(b=>{
    const tk=skey(b.title),ak=akey(b.author);
    if(ak){if(!byA.has(ak))byA.set(ak,[]);byA.get(ak).push(b)}
    if(tk){const k=tk+'|'+ak;if(!byTA.has(k))byTA.set(k,b);
      if(!byT.has(tk))byT.set(tk,[]);byT.get(tk).push(b)}
    tvars(b.title).vars.forEach(v=>{if(!byV.has(v))byV.set(v,[]);const l=byV.get(v);if(!l.includes(b))l.push(b)});
    const i13=isbn13(b.isbn);if(i13&&!byI.has(i13))byI.set(i13,b);
    if(b.sagaId&&b.sagaOrder!=null){const k=b.sagaId+'#'+b.sagaOrder;if(!bySO.has(k))bySO.set(k,b)}
    const parts=asplit(b.author);ba.set(b.id,parts);
    parts.forEach(pt=>pt.forEach(w=>{if(w.length>=3){if(!tokIx.has(w))tokIx.set(w,new Set());tokIx.get(w).add(b)}}));
  });
  const cand=author=>{
    const pa=asplit(author),seen=new Set(),out=[];
    pa.forEach(pt=>pt.forEach(w=>{const set=w.length>=3&&tokIx.get(w);if(set)set.forEach(b=>{
      if(seen.has(b.id))return;seen.add(b.id);
      if((ba.get(b.id)||[]).some(x=>pa.some(y=>aSimT(x,y))))out.push(b)})}));
    return out;
  };
  return {byTA,byT,byV,byI,bySO,sgK,byA,cand};
}
function scanFind(ix,q){
  const sorder=q.sorder!=null?q.sorder:(q.nhint!=null?q.nhint:null);
  if(q.isbn){const b=ix.byI.get(isbn13(q.isbn));if(b)return {target:b,fuzzy:false,how:'isbn'}}
  let t=ix.byTA.get(q.tk+'|'+q.ak);
  if(t)return {target:t,fuzzy:false,how:'title'};
  for(const v of q.vars){
    const c=(ix.byV.get(v)||[]).filter(x=>aSim(x.author,q.author));
    if(c.length===1)return {target:c[0],fuzzy:false,how:'title'};
  }
  for(const v of q.vars){
    const c=ix.byV.get(v)||[];
    if(c.length===1&&(!q.author||!c[0].author||v===q.tk))return {target:c[0],fuzzy:true,how:'title'};
    if(c.length>1&&q.sg){const inS=c.filter(x=>x.sagaId===q.sg.id);if(inS.length===1)return {target:inS[0],fuzzy:true,how:'title'}}
  }
  if(q.sg&&sorder!=null){
    const b=ix.bySO.get(q.sg.id+'#'+sorder);
    if(b&&(!q.author||!b.author||aSim(b.author,q.author)))return {target:b,fuzzy:true,how:'serie'};
  }
  if(q.author&&q.tk.length>=8){
    let best=null,bs=0,second=0;
    for(const x of ix.cand(q.author)){
      const k=skey(x.title);if(!k||Math.abs(k.length-q.tk.length)>3)continue;
      const s=simil(k,q.tk);if(s>bs){second=bs;bs=s;best=x}else if(s>second)second=s;
    }
    if(best&&bs>=0.86&&bs-second>=0.06)return {target:best,fuzzy:true,how:'typo'};
  }
  return {target:null,fuzzy:false,how:''};
}
function scanMkRow(ix,item){
  const m=item.meta||{};
  const title=String(item.title||'').trim(),author=String(item.author||'').trim();
  const folder=String(item.path||'').split('/').filter(Boolean).pop()||'';
  /* la carpeta solo es la serie si así lo pediste («Respetar carpetas»); si no, queda como candidata y se confirma después */
  const metaS=String(m.sagaName||'').trim(),useF=!metaS&&!!folder&&SCOPT.tree;
  const sname=metaS||(useF?folder:'');
  const sg=sname?(ix.sgK.get(skey(sname))||null):null;
  const tv=tvars(title),fv=tvars(item.base||'');
  let sorder=m.sagaOrder!=null?m.sagaOrder:null;
  if(sorder==null&&useF&&fv.num!=null)sorder=fv.num;
  const nhint=tv.num!=null?tv.num:(fv.num!=null?fv.num:null);
  const tk=skey(title),ak=akey(author);
  const f=scanFind(ix,{title,author,tk,ak,vars:tv.vars,isbn:m.isbn||'',sg,sorder,nhint});
  return {id:uid(),target:f.target,fuzzy:f.fuzzy,how:f.how,tk,ak,sname,sorder,sg,isbn:m.isbn||'',items:[item],
    folder:!metaS&&!useF?folder:'',fpath:String(item.path||''),fnum:fv.num!=null?fv.num:tv.num,fst:!metaS&&!useF&&folder?'?':''};
}
function scanRows(items){
  const ix=scanIx();
  const rows=items.map(it=>{
    const m=it.meta||{};
    let title=String(m.title||it.base||'').trim()||it.base,author=String(m.author||'').trim();
    const nameOnly=!it.linked&&!author;
    if(nameOnly){const g=nameGuess(it.base,ix);if(g){author=g.author;if(!m.title||skey(m.title)===skey(it.base))title=g.title}}
    return scanMkRow(ix,{ref:it.ref,size:+it.file.size||0,name:it.file.name,path:it.file.path||'',
      lang:m.lang||'',title,author,meta:m,base:it.base,linked:it.linked||null,nameOnly:nameOnly&&!author});
  });
  /* Sin coincidencia por título ni por serie (típico de un libro suelto con el título traducido): si el autor tiene
     en tu lista UN solo libro que podría ser este, se propone como posible. Nunca se aplica solo: queda apagado
     hasta que lo confirmes. Si hay duda (varios libros del autor, o varios archivos sin pareja) no se propone nada. */
  {const claimed=new Set(rows.filter(r=>r.target).map(r=>r.target.id)),un=new Map();
   rows.forEach(r=>{if(!r.target&&r.ak){if(!un.has(r.ak))un.set(r.ak,[]);un.get(r.ak).push(r)}});
   un.forEach((g,ak)=>{
     const ok=g.length===1||(g.length===2&&g[0].items[0].lang&&g[1].items[0].lang&&g[0].items[0].lang!==g[1].items[0].lang);
     if(!ok)return;
     const c=ix.cand(g[0].items[0].author).filter(b=>!claimed.has(b.id)&&!(b.file&&b.file2));
     if(c.length!==1)return;
     g.forEach(r=>{r.target=c[0];r.fuzzy=true;r.guess=true;r.how='author'});
   })}
  /* archivos que ya están enlazados a un libro tuyo: no se leyeron, se reconocen por su enlace */
  rows.forEach(r=>{const lb=r.items[0].linked;if(lb){r.target=lb;r.fuzzy=false;r.guess=false;r.how='file'}});
  const out=scanPair(rows);
  scanFolders(out);
  scanMarkDup(out);
  return out;
}
/* ---- ¿la carpeta es una serie? ----
   Nunca: nombres genéricos (Libros, Descargas…), el nombre del autor o el del propio libro (Calibre guarda cada libro en su carpeta).
   Sí, sin internet: si el título lo contiene («Harry Potter y…» en «Harry Potter»), si otro archivo de la carpeta trae esa serie en
   sus datos, o si hay al menos dos libros del mismo autor con número. Lo que quede en duda lo comprueba internet (scanNet). */
let SCOPT={tree:false};
const GENERIC_DIR=/^(libros?|books?|e ?books?|epubs?|pdfs?|downloads?|descargas?|documentos?|documents?|docs|biblioteca|library|calibre( library)?|lecturas?|leer|por leer|to read|reading|novelas?|novels?|varios|misc|otros|others?|nuevos?|new|old|viejos|sd|sd ?card|tarjeta( sd)?|card|storage|almacenamiento|interno|internal|kindle|mis libros|my books|archivos|files|import(ados)?|backup|respaldo|temp|tmp)$/;
function scanFolderOk(rs,F){
  const fk=skey(F);
  if(!fk||GENERIC_DIR.test(norm(F).replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim()))return 'no';
  if(rs.some(r=>r.items[0].author&&aSim(F,r.items[0].author)))return 'no';
  /* carpeta con el nombre del propio libro (Calibre: «Título (123)»), aunque dentro esté en EPUB y PDF */
  const fb=skey(F.replace(/\s*[\(\[][^\)\]]*[\)\]]\s*/g,' '));
  if(fb&&rs.every(r=>r.tk&&(r.tk===fb||tvars(r.items[0].title).vars.includes(fb))))return 'no';
  if(rs.some(r=>{const ms=String(r.items[0].meta&&r.items[0].meta.sagaName||'');return ms&&skey(ms)===fk}))return 'ok';
  if(fk.length>=4&&rs.some(r=>r.tk&&r.tk!==fk&&(' '+r.tk+' ').includes(' '+fk+' ')))return 'ok';
  const byA=new Map();rs.forEach(r=>{if(r.ak&&r.fnum!=null){if(!byA.has(r.ak))byA.set(r.ak,new Set());byA.get(r.ak).add(r.fnum)}});
  for(const v of byA.values())if(v.size>=2)return 'ok';
  return '?';
}
function scanSetSeries(r,name,order){
  r.sname=name;if(r.sorder==null&&order!=null)r.sorder=order;
  const ix=scanIx();r.sg=ix.sgK.get(skey(name))||null;r.fst='ok';
}
function scanFolders(rows){
  const g=new Map();
  rows.forEach(r=>{if(r.fst==='?'&&!r.manual){const k=r.fpath;if(!g.has(k))g.set(k,[]);g.get(k).push(r)}});
  g.forEach(rs=>{
    const F=rs[0].folder,v=scanFolderOk(rs,F);
    if(v==='ok')rs.forEach(r=>scanSetSeries(r,F,r.fnum));
    else if(v==='no')rs.forEach(r=>{r.fst='no'});
  });
}
/* sin autor en los datos: el nombre del archivo suele ser «Autor - Título» (o al revés). Se decide por los autores que ya tienes;
   si no hay forma de saberlo, se deja el nombre entero como título y lo resuelve internet */
function nameGuess(base,ix){
  const b=String(base||'').replace(/[\(\[][^\)\]]*[\)\]]/g,' ').replace(/\s+/g,' ').trim();
  const m=/^(.+?)\s+[-–—]\s+(.+)$/.exec(b);if(!m)return null;
  const A=m[1].trim(),B=m[2].trim(),isA=x=>!/\d/.test(x)&&ix.cand(x).length>0;
  if(isA(A)&&!isA(B))return {author:A,title:B};
  if(isA(B)&&!isA(A))return {author:B,title:A};
  return null;
}
/* internet: busca el nombre del archivo en Open Library y acepta el resultado solo si su título y su autor salen en el nombre */
async function olName(base,net){
  const q=String(base||'').replace(/[\(\[][^\)\]]*[\)\]]/g,' ').replace(/[_.]+/g,' ').replace(/\b(epub|pdf|ebook|spanish|espanol|español)\b/gi,' ').replace(/\s+/g,' ').trim();
  if(q.length<4)return null;
  const key='n:'+skey(q),c=OLQ.get(key);if(c!==undefined)return c;
  if(net.q>=net.max)return null;
  net.q++;
  const j=await olGet('https://openlibrary.org/search.json?limit=5&fields=key,title,author_name&q='+encodeURIComponent(q));
  const qs=new Set(wtoks(q)),hit=(j&&j.docs||[]).find(d=>{
    const tt=wtoks(d.title||'');if(!tt.length||!tt.every(x=>[...qs].some(y=>tokEq(x,y))))return false;
    return (d.author_name||[]).some(a=>atoks(a).filter(x=>x.length>=3).some(x=>[...qs].some(y=>tokEq(x,y))));
  });
  const v=hit?{title:hit.title,author:(hit.author_name||[]).find(a=>atoks(a).some(x=>x.length>=3&&[...qs].some(y=>tokEq(x,y))))||hit.author_name[0],wk:hit.key}:null;
  OLQ.set(key,v);return v;
}
/* cambia título/autor de una fila y la vuelve a cruzar con tu lista */
function scanRetitle(r,title,author){
  const p=r.items[0];p.title=title;p.author=author;p.nameOnly=false;
  const ix=scanIx(),tv=tvars(title);
  r.tk=skey(title);r.ak=akey(author);
  if(!r.manual&&(!r.target||r.guess)){
    const f=scanFind(ix,{title,author,tk:r.tk,ak:r.ak,vars:tv.vars,isbn:r.isbn,sg:r.sg,sorder:r.sorder,nhint:tv.num});
    if(f.target){r.target=f.target;r.fuzzy=f.fuzzy;r.how=f.how;r.guess=false}
  }
}
/* dos archivos que son el mismo libro y no se pudieron juntar (mismo idioma): el segundo sobra.
   Los enlazados a mano van primero para que ganen ellos. */
function scanMarkDup(rows){
  const ya=new Set();
  rows.forEach(r=>{r.dup=false});
  /* si hay EPUB y PDF del mismo libro gana el EPUB: el PDF es el que queda como repetido */
  const pdfL=r=>/\.pdf$/i.test(r.items[0]&&r.items[0].ref&&r.items[0].ref.name||'')?1:0;
  const auto=rows.filter(r=>!r.manual).sort((a,b)=>pdfL(a)-pdfL(b));
  rows.filter(r=>r.manual).concat(auto).forEach(r=>{
    const k=r.target?('b:'+r.target.id):(r.tk?'n:'+r.tk+'|'+r.ak:'');
    if(!k)return;
    if(ya.has(k))r.dup=true;else ya.add(k);
  });
}
/* junta en una sola fila los dos archivos del mismo libro en distinto idioma */
function scanPair(rows){
  const out=[],used=new Set();
  const can=(a,b)=>{
    const la=a.items[0].lang,lb=b.items[0].lang;
    if(!la||!lb||la===lb)return false;        /* sin idioma, o el mismo: no son dos versiones */
    /* si los dos ya apuntan a un libro, solo se juntan si es el mismo libro */
    if(a.target&&b.target)return a.target===b.target;
    /* lo normal es que solo una versión esté en la lista (la del idioma de la app) y la otra no:
       entonces deciden el autor junto con el título o con la serie y su número */
    if(!a.ak||!(a.ak===b.ak||aSim(a.items[0].author,b.items[0].author)))return false;       /* distinto autor: no se arriesga */
    if(a.tk&&a.tk===b.tk)return true;         /* mismo título, distinto idioma */
    return !!(a.sname&&b.sname&&skey(a.sname)===skey(b.sname)&&a.sorder!=null&&a.sorder===b.sorder);
  };
  rows.forEach((r,i)=>{
    if(used.has(i))return;
    for(let j=i+1;j<rows.length;j++){
      if(used.has(j)||r.items.length>1||rows[j].items.length>1||!can(r,rows[j]))continue;
      used.add(j);scanJoin(r,rows[j]);break;
    }
    out.push(r);
  });
  return out;
}
/* el archivo en el idioma de la app es la versión principal; el otro queda como segunda versión */
function scanJoin(a,b){
  a.items=a.items.concat(b.items).slice(0,2);
  a.items.sort((x,y)=>(y.lang===CFG.lang?1:0)-(x.lang===CFG.lang?1:0));
  if(!a.target&&b.target){a.target=b.target;a.fuzzy=b.fuzzy}
  if(!a.sname&&b.sname){a.sname=b.sname;a.sorder=b.sorder;a.sg=b.sg}
  if(a.sorder==null&&b.sorder!=null)a.sorder=b.sorder;
  a.tk=skey(a.items[0].title);a.ak=akey(a.items[0].author);
}
/* saca la segunda versión de una fila y la vuelve a cruzar con la lista por su cuenta */
function scanSplit(r){
  if(r.items.length<2)return;
  const q=r.items.pop(),ix=scanIx();
  r.tk=skey(r.items[0].title);r.ak=akey(r.items[0].author);
  const nr=scanMkRow(ix,q);
  nr.dup=!!(nr.target&&r.target===nr.target);
  SCAN.rows.push(nr);
}
function scanCanJoin(a,b){
  if(a.items.length>1||b.items.length>1)return 'scMrgFull';
  const la=a.items[0].lang,lb=b.items[0].lang;
  if(la&&lb&&la===lb)return 'scMrgLang';
  if(a.target&&b.target&&a.target!==b.target)return 'scMrgTwo';
  return '';
}
/* qué va a pasar con esta fila al importar */
function scState(r){
  if(r.dup)return 'dup';
  const b=r.target;
  if(!b)return 'new';
  if(!b.file||BROKEN.has(b.id))return r.guess?'guess':(r.fuzzy?'linkq':'link');
  if(r.items.length>1&&!b.file2)return 'link2';
  /* el libro tiene un PDF y aquí está su EPUB: se propone cambiarlo */
  if(/\.pdf$/i.test(b.file.name||'')&&!/\.pdf$/i.test(r.items[0].ref.name||'')&&b.file.uri!==r.items[0].ref.uri)return 'swap';
  /* el libro ya tiene su archivo y este es OTRO archivo en OTRO idioma: pasa a ser la segunda versión del lector.
     Si el idioma es el mismo (o no se pudo saber) es una copia repetida y no se toca nada. */
  const p=r.items[0];
  if(r.items.length===1&&!b.file2&&r.tLang&&p.lang&&r.tLang!==p.lang&&b.file.uri!==p.ref.uri)return 'link2';
  return 'has';
}
/* Para saber si un EPUB es la "otra versión" de un libro que ya tiene archivo hay que conocer el idioma de ese archivo.
   Se lee (solo los datos, sin portada) únicamente para las filas que coinciden con un libro con archivo y de uno en uno. */
async function scanTargetLangs(rows){
  const cache=new Map();
  for(const r of rows){
    const b=r.target;
    if(!b||!b.file||b.file2||BROKEN.has(b.id)||r.items.length>1)continue;
    if(b.file.uri&&b.file.uri===r.items[0].ref.uri)continue;
    if(!/epub/i.test((b.file.type||'')+(b.file.name||'')))continue;
    if(!cache.has(b.id)){
      let lg='';
      try{const m=await scanRead(b.file,0,true);lg=(m&&m.lang)||''}catch(e){}
      cache.set(b.id,lg);
    }
    r.tLang=cache.get(b.id);
  }
}
/* por defecto se deja apagado lo que no aporta nada: ya enlazado y repetido */
/* el cambio de PDF a EPUB viene encendido salvo que ya hayas leído o subrayado el PDF en el lector (eso no pasa al EPUB) */
const pdfUsed=b=>!!(b&&(b.pos&&b.pos.i>0||(b.marks&&b.marks.length)||(b.hl&&b.hl.length)));
const scanOff=r=>r.off===undefined?(scState(r)==='has'||scState(r)==='dup'||!!r.guess||(scState(r)==='swap'&&pdfUsed(book(r.target.id)))):!!r.off;
const SC_ST={guess:'scStGuess',link:'scStLink',linkq:'scStLinkQ',link2:'scStLink2',swap:'scStSwap',new:'scStNew',has:'scStHas',dup:'scStDup'};
/* ---- ayuda de Open Library: solo con internet, pocas consultas pequeñas y con caché ---- */
const OLQ={m:null,tm:0,
  load(){if(!this.m){try{this.m=JSON.parse(localStorage.getItem('tbr-olc')||'{}')||{}}catch(e){this.m={}}}return this.m},
  get(k){const e=this.load()[k];if(!e)return undefined;if(Date.now()-e.t>(e.v&&e.v.length?90:14)*864e5)return undefined;return e.v},
  set(k,v){this.load()[k]={t:Date.now(),v};clearTimeout(this.tm);this.tm=setTimeout(()=>this.save(),700)},
  save(){const m=this.load(),ks=Object.keys(m);
    if(ks.length>700)ks.sort((a,b)=>m[a].t-m[b].t).slice(0,ks.length-600).forEach(k=>delete m[k]);
    try{localStorage.setItem('tbr-olc',JSON.stringify(m))}catch(e){}}};
/* si Android cierra la app de golpe, lo consultado no se pierde */
addEventListener('pagehide',()=>{try{if(OLQ.m)OLQ.save()}catch(e){}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)try{if(OLQ.m)OLQ.save()}catch(e){}});
async function olGet(url){
  const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),8000);
  try{const r=await fetch(url,{signal:ac.signal});
    if(r.status===429||r.status>=500)throw new Error('rate');
    if(!r.ok)throw new Error('http');
    return await r.json()}
  finally{clearTimeout(tm)}
}
/* devuelve [{k,t,a}] (puede estar vacío) o null si ya no queda presupuesto de consultas */
async function olLook(title,author,isbn,net){
  const i13=isbn13(isbn),ct=cleanTitle(title);
  const key=i13?'i:'+i13:'t:'+skey(ct)+'|'+akey(author);
  const c=OLQ.get(key);if(c!==undefined)return c;
  if(i13?false:!skey(ct))return [];
  if(net.q>=net.max)return null;
  net.q++;
  const au=String(author||'').split(/;|&|\//)[0].trim();
  const url='https://openlibrary.org/search.json?fields=key,title,author_name&'
    +(i13?'limit=1&q=isbn:'+i13:'limit=3&title='+encodeURIComponent(ct)+(au?'&author='+encodeURIComponent(au):''));
  const j=await olGet(url);
  const v=(j&&j.docs||[]).slice(0,3).map(d=>({k:d.key,t:d.title||'',a:(d.author_name||[]).slice(0,3).join(';')}));
  OLQ.set(key,v);return v;
}
/* ¿a cuál de tus libros (aún sin enlazar) corresponde esta fila según Open Library? */
async function olMatch(r,net,ix,claimed){
  const p=r.items[0];
  let docs=[];
  if(r.isbn){docs=await olLook(p.title,p.author,r.isbn,net);if(docs===null)return null}
  if(!docs.length){docs=await olLook(p.title,p.author,'',net);if(docs===null)return null}
  if(!docs.length)return null;
  const free=b=>!claimed.has(b.id);
  for(const d of docs){
    for(const v of tvars(d.t).vars){
      const c=(ix.byV.get(v)||[]).filter(b=>free(b)&&b.author&&d.a&&aSim(b.author,d.a));
      if(c.length===1)return {b:c[0],wk:docs[0].k};
    }
  }
  /* el título de OL no coincide con el tuyo: se mira cómo conoce OL a los libros del mismo autor (pocos, con caché) */
  const cs=ix.cand(p.author||docs[0].a).filter(free).slice(0,4);
  for(const b of cs){
    const dd=await olLook(b.title,b.author,b.isbn,net);
    if(dd===null)break;
    if(dd.length&&dd[0].k===docs[0].k)return {b,wk:docs[0].k};
  }
  return {b:null,wk:docs[0].k};
}
/* dos filas sueltas (otro idioma) que apuntan al mismo libro o a la misma obra en OL pasan a ser dos versiones */
function scanAutoJoin(){
  const used=new Set(),out=[],keyOf=new Map();
  const ks=r=>[r.target?'b:'+r.target.id:'',r.wk?'w:'+r.wk:''].filter(Boolean);
  SCAN.rows.forEach(r=>ks(r).forEach(k=>{if(!keyOf.has(k))keyOf.set(k,[]);keyOf.get(k).push(r)}));
  SCAN.rows.forEach(a=>{
    if(used.has(a))return;
    if(a.items.length>1||a.manual){out.push(a);return}
    const la=a.items[0].lang;
    let mate=null;
    if(la)for(const k of ks(a)){
      mate=(keyOf.get(k)||[]).find(b=>b!==a&&!used.has(b)&&!b.manual&&b.items.length===1&&b.items[0].lang&&b.items[0].lang!==la
        &&(!a.target||!b.target||a.target===b.target)&&aSim(a.items[0].author,b.items[0].author));
      if(mate)break;
    }
    if(mate){used.add(mate);scanJoin(a,mate)}
    out.push(a);
  });
  SCAN.rows=out;scanMarkDup(out);
}
async function scanNet(){
  const sc=SCAN;
  if(!sc||navigator.onLine===false||typeof fetch!=='function')return;
  const pre=sc.rows.filter(r=>!r.manual&&r.items[0].nameOnly);
  const fg=new Map();sc.rows.forEach(r=>{if(r.fst==='?'&&!r.manual){if(!fg.has(r.fpath))fg.set(r.fpath,[]);fg.get(r.fpath).push(r)}});
  const rows0=sc.rows.filter(r=>!r.manual&&r.off===undefined&&(!r.target||r.guess)&&r.items[0].title);
  if(!rows0.length&&!pre.length&&!fg.size)return;
  const net=sc.net={q:0,max:120,n:0,total:pre.length+Math.min(fg.size,40)+rows0.length,fail:0,hits:0,stop:false,state:'run'};
  const show0=()=>{if(SCAN===sc&&sc.upNet)sc.upNet()},paint0=()=>{if(SCAN===sc&&sc.paint)sc.paint()};
  /* 1) libros sin autor en sus datos: el nombre del archivo buscado en internet da título y autor */
  for(const r of pre){
    if(SCAN!==sc||net.stop||net.fail>=3)break;
    try{const v=await olName(r.items[0].base,net);net.fail=0;
      if(v&&r.items[0].nameOnly){scanRetitle(r,v.title,v.author);r.wk=v.wk;net.hits++}}
    catch(e){net.fail++;if(String(e&&e.message)==='rate')net.fail=3}
    net.n++;show0();await new Promise(z=>setTimeout(z,130));
  }
  /* 2) carpetas en duda: si internet dice que sus libros son de esa serie, la carpeta es la serie (hasta 3 libros por carpeta) */
  let gi=0;
  for(const rs of fg.values()){
    if(SCAN!==sc||net.stop||net.fail>=3||gi++>=40)break;
    const F=rs[0].folder,fk=skey(F);let ok=false;
    for(const r of rs.slice(0,3)){
      if(r.fst!=='?')continue;
      try{const se=await lookupSeriesByTitle(cleanTitle(r.items[0].title),r.items[0].author);
        if(se&&se.name){const sk=skey(se.name);
          if(sk===fk||(fk.length>=4&&(sk.includes(fk)||fk.includes(sk)))||simil(sk,fk)>=.8){ok=true;scanSetSeries(r,F,se.order!=null?se.order:r.fnum)}
          else scanSetSeries(r,se.name,se.order);}   /* internet conoce otra serie para este libro: se usa esa */
      }catch(e){}
      await new Promise(z=>setTimeout(z,130));
    }
    if(ok)rs.forEach(r=>{if(r.fst==='?')scanSetSeries(r,F,r.fnum)});
    rs.forEach(r=>{if(r.fst==='?')r.fst='no'});
    net.n++;show0();paint0();
  }
  if(SCAN!==sc)return;
  paint0();
  const rows=sc.rows.filter(r=>!r.manual&&r.off===undefined&&(!r.target||r.guess)&&r.items[0].title);
  rows.sort((a,b)=>(b.isbn?1:0)-(a.isbn?1:0));
  net.total=net.n+rows.length;
  const ix=scanIx();let i=0,tm=0;
  const show=()=>{if(SCAN===sc&&sc.upNet)sc.upNet()};
  const rp=()=>{if(tm)return;tm=setTimeout(()=>{tm=0;if(SCAN===sc&&sc.paint)sc.paint()},600)};
  const worker=async()=>{
    while(SCAN===sc&&!net.stop&&net.fail<3){
      const r=rows[i++];if(!r)return;
      if(r.manual||r.off!==undefined||(r.target&&!r.guess))continue;
      try{
        const claimed=new Set(sc.rows.filter(y=>y!==r&&y.target&&!y.guess).map(y=>y.target.id));
        const m=await olMatch(r,net,ix,claimed);
        net.fail=0;
        if(m&&SCAN===sc){
          r.wk=m.wk;
          if(m.b&&!r.manual&&r.off===undefined){
            r.target=m.b;r.fuzzy=false;r.guess=false;r.how='net';r.tLang=undefined;net.hits++;
            await scanTargetLangs([r]);rp();
          }
        }
      }catch(e){net.fail++;if(String(e&&e.message)==='rate')net.fail=3}
      net.n++;show();
      await new Promise(z=>setTimeout(z,130));
    }
  };
  await Promise.all([worker(),worker()]);
  if(SCAN!==sc)return;
  net.state=net.stop?'stop':net.fail>=3?'slow':'done';
  clearTimeout(tm);
  scanAutoJoin();scanMarkDup(sc.rows);
  if(sc.paint)sc.paint();show();
}
async function scanStart(){
  if(!NATIVE){toast(t('scNoNative'));return}
  let tree;
  try{tree=await FS.pickTree()}
  catch(e){const m=String(e&&e.message);if(m!=='cancelled')toast(t(m==='oldapk'?'scOld':'scFail'));return}
  /* después de elegir la carpeta y antes de buscar: ¿cada carpeta es una serie? (se recuerda la última elección) */
  const go=await new Promise(res=>{
    openSheet(mini(I_FOLD,t('scT'),esc(tree.name||''),null,`<div class="group" style="margin:12px 0 0"><label class="srow" for="sctree"><div class="stx"><div>${t('scTreeT')}</div><small>${t('scTreeD')}</small></div>${sw('sctree',!!CFG.scanTree)}</label></div>
      <div class="btns mbtns"><button type="button" class="btn" id="scno">${t('cancel')}</button><button type="button" class="btn main" id="scyes">${t('scGoBtn')}</button></div>`));
    onDismiss=()=>res(false);
    $('#sctree').onclick=e=>{e.preventDefault();CFG.scanTree=!CFG.scanTree;e.currentTarget.setAttribute('aria-checked',CFG.scanTree);saveCfg()};
    $('#scno').onclick=()=>{res(false);closeSheet()};
    $('#scyes').onclick=()=>res(true);
  });
  if(!go)return;
  SCOPT={tree:!!CFG.scanTree};
  let stop=false;
  openSheet(mini(I_FOLD,t('scT'),t('scLooking'),'sctx',`<div class="wvbar on"><i id="scbar" style="width:3%"></i></div>
    <div class="btns mbtns"><button type="button" class="btn" id="scstop">${t('pgStop')}</button></div>`));
  const bar=n=>{const e=$('#scbar');if(e)e.style.width=Math.max(3,Math.min(100,n))+'%'};
  $('#scstop').onclick=()=>{stop=true;FS.scanCancel()};
  let files;
  try{files=await FS.scanTree(tree.uri)}
  catch(e){closeSheet();toast(t(String(e&&e.message)==='oldapk'?'scOld':'scFail'));return}
  if(stop){closeSheet();return}
  if(!files.length){closeSheet();toast(t('scNone'));return}
  if(files.cut)setTimeout(()=>toast(t('scCut')),1200);
  const items=[];let done=0;
  /* lo que ya está enlazado a un libro tuyo no se vuelve a leer; y una copia idéntica (mismo nombre y tamaño) usa lo leído de la otra */
  const lk=new Map();S.books.forEach(b=>[b.file,b.file2].forEach(x=>{if(x&&x.uri)lk.set(x.uri,b)}));
  const twins=new Map();
  const one=async f=>{
    const ref=FS.treeRef(f);
    const base=String(f.name||'').replace(/\.\w+$/,'').replace(/[_]+/g,' ').trim();
    const lb=lk.get(f.uri);
    if(lb){items.push({ref,file:f,base,linked:lb,meta:{title:lb.title,author:lb.author||'',lang:''}});
      done++;const tx=$('#sctx');if(tx)tx.textContent=t('scWork',done,files.length);bar(done/files.length*100);return}
    const tk=(f.name||'')+'|'+(+f.size||0);
    if(!twins.has(tk))twins.set(tk,scanRead(ref,+f.size||0,true));
    const meta0=await twins.get(tk),meta=meta0?Object.assign({},meta0):null;
    items.push({ref,file:f,base,meta:meta&&meta.title?meta:Object.assign({},meta||{},{title:base})});
    done++;const tx=$('#sctx');if(tx)tx.textContent=t('scWork',done,files.length);bar(done/files.length*100);
  };
  /* de tres en tres: aprovecha la espera del disco sin ahogar un teléfono lento */
  for(let i=0;i<files.length&&!stop;i+=3)await Promise.all(files.slice(i,i+3).map(one));
  if(!items.length){closeSheet();toast(t('scNone'));return}
  const rows0=scanRows(items);
  {const tx=$('#sctx');if(tx)tx.textContent=t('scCheck');bar(100)}
  await scanTargetLangs(rows0);
  if(stop){closeSheet();return}
  SCAN={folder:tree.name||'',rows:rows0,mrg:null};
  closeSheet();scanForm();
}
function scanSum(){
  let li=0,nu=0,bi=0;
  SCAN.rows.forEach(r=>{if(scanOff(r))return;
    const s=scState(r);if(s==='new')nu++;else if(s!=='has'&&s!=='dup')li++;
    if(r.items.length>1||s==='link2')bi++});
  return t('scSum',SCAN.rows.length,li,nu,bi);
}
function scanRow(r){
  const off=scanOff(r),st=scState(r),p=r.items[0],q=r.items[1]||null;
  const langs=r.items.map(x=>x.lang?x.lang.toUpperCase():'?').join('+');
  const mrg=SCAN.mrg===r.id;
  /* la carpeta solo se enseña si aporta algo: si es la misma que el título del grupo, sobra */
  const verRuta=p.path&&skey(p.path)!==skey(r.sname||'');
  /* si coincide con un libro tuyo se muestra TU título (el del archivo puede estar en otro idioma) */
  const mio=r.target?String(r.target.title||''):'';
  const sub=[p.author||t('unknown'),t(SC_ST[st])].concat(verRuta?[p.path]:[]).join(' · ');
  const how=r.how==='isbn'?'ISBN':r.how==='net'?t('scTagNet'):'';
  const lk=mio?`<small class="sclk">${t('scLinksTo')} «${esc(mio)}»</small>`:(st==='new'?`<small class="sclk nw">${t('scLinksNew')}</small>`:'');
  return `<div class="srow scrow${off?' scoff':''}">`
    +`<button type="button" class="scck${off?'':' on'}" data-sc="tog" data-r="${r.id}" aria-label="${t(off?'scInc':'scExc')}">${off?'':CHECK}</button>`
    +`<div class="stx" data-sc="tog" data-r="${r.id}"><div>${esc(p.title||p.name)}`
    +`<span class="sctag">${langs}</span>${how?`<span class="sctag">${how}</span>`:''}${(st==='linkq'||r.guess)?'<span class="sctag scq">?</span>':''}</div>`
    +lk+`<small>${esc(sub)}</small>`+(q?`<small>${t('scVer2')}: ${esc(q.name)}</small>`:'')+`</div>`
    +`<span class="scbs"><button type="button" class="scb${r.target?' on':''}" data-sc="lnk" data-r="${r.id}" aria-label="${t('scLinkBtn')}">${I_LINK}</button>`
    +(q?`<button type="button" class="scb" data-sc="spl" data-r="${r.id}">${t('scSplit')}</button>`
       :`<button type="button" class="scb${mrg?' on':''}" data-sc="mrg" data-r="${r.id}" aria-label="${t('scJoin')}">${mrg?t('scPick'):SI_SWAP}</button>`)
    +`</span></div>`;
}
function scanList(){
  const gr=new Map();
  SCAN.rows.forEach(r=>{const k=r.sname||'';if(!gr.has(k))gr.set(k,[]);gr.get(k).push(r)});
  const keys=[...gr.keys()].sort((a,b)=>(a&&b)?coll.compare(a,b):(a?-1:1));
  return keys.map(k=>{
    const rs=gr.get(k).slice().sort((a,b)=>{
      if(a.sorder!=null&&b.sorder!=null&&a.sorder!==b.sorder)return a.sorder-b.sorder;
      if((a.sorder!=null)!==(b.sorder!=null))return a.sorder!=null?-1:1;
      return coll.compare(a.items[0].title||'',b.items[0].title||'');
    });
    return `<div class="sec">${k?esc(k):t('scNoSaga')}</div><div class="group">`+rs.map(scanRow).join('')+'</div>';
  }).join('');
}
const I_LINK='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.1 0l3-3a5 5 0 0 0-7.1-7.1l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.1 0l-3 3a5 5 0 0 0 7.1 7.1l1.7-1.7"/></svg>';
/* Enlazar a mano una fila con un libro de tu lista (para lo que la app no pudo reconocer por sí sola) */
function scanPicker(r,done){
  const p=r.items[0];
  openSheet(mini(I_LINK.replace('width="16" height="16"','width="26" height="26"'),t('scPkT'),esc(p.title||p.name),null,`
    <div class="f"><input type="text" id="scpq" placeholder="${t('scPkSearch')}" autocomplete="off"></div>
    <div class="group" id="scpl" style="max-height:46vh;overflow:auto"></div>
    ${r.target?`<div class="btns mbtns"><button type="button" class="btn" id="scpn">${t('scPkNone')}</button></div>`:''}`));
  const paint=()=>{
    const toks=skey($('#scpq').value).split(' ').filter(Boolean);
    const bs=S.books.filter(b=>{const hay=skey(b.title+' '+b.author);return toks.every(x=>hay.includes(x))});
    bs.sort((a,b)=>((akey(b.author)===r.ak?1:0)-(akey(a.author)===r.ak?1:0))||coll.compare(a.title,b.title));
    $('#scpl').innerHTML=bs.length?bs.slice(0,50).map(b=>
      `<button type="button" class="srow" data-pk="${b.id}"><div class="stx"><div>${esc(b.title)}</div><small>${esc(b.author)}${b.file?' · '+t('scPkHas'):''}</small></div>${r.target&&r.target.id===b.id?`<span class="sic">${CHECK.replace('<svg','<svg width="16" height="16"')}</span>`:''}</button>`).join('')
      :`<div class="empty" style="padding:14px">${t('scPkEmpty')}</div>`;
  };
  paint();
  let qT;$('#scpq').oninput=()=>{clearTimeout(qT);qT=setTimeout(paint,120)};
  $('#scpl').onclick=async e=>{
    const x=e.target.closest('[data-pk]');if(!x)return;const b=book(x.dataset.pk);if(!b)return;
    r.target=b;r.fuzzy=false;r.guess=false;r.manual=true;r.off=false;r.tLang=undefined;
    closeSheet();
    await scanTargetLangs([r]);
    /* otro archivo suelto del mismo libro en el otro idioma: se junta como segunda versión */
    const o=SCAN.rows.find(y=>y!==r&&y.target===b&&y.items.length===1&&r.items.length===1&&y.items[0].lang&&r.items[0].lang&&y.items[0].lang!==r.items[0].lang);
    if(o){scanJoin(r,o);SCAN.rows=SCAN.rows.filter(y=>y!==o)}
    scanMarkDup(SCAN.rows);done();toast(t('scLinked',b.title));
  };
  const n=$('#scpn');
  if(n)n.onclick=()=>{r.target=null;r.fuzzy=false;r.guess=false;r.manual=false;r.off=undefined;r.tLang=undefined;
    scanMarkDup(SCAN.rows);closeSheet();done()};
}
function scanForm(){
  openView(medal(I_FOLD),t('scT'),t('scSub',SCAN.folder),
    `<p class="lead" id="scsum">${scanSum()}</p><p class="lead scnet" id="scnet" hidden></p>`
    +`<div id="sclist">${scanList()}</div>`
    +`<div class="btns"><button type="button" class="btn" id="sccan">${t('scLater')}</button>`
    +`<button type="button" class="btn main" id="scok">${t('scGo')}</button></div>`);
  const paint=()=>{const l=$('#sclist');if(!l)return;l.innerHTML=scanList();$('#scsum').textContent=scanSum()};
  const upNet=()=>{
    const el=$('#scnet'),n=SCAN&&SCAN.net;if(!el||!n)return;
    const tx=n.state==='run'?t('scNetRun',n.n,n.total):n.state==='slow'?t('scNetSlow'):n.state==='stop'?t('scNetStop'):n.hits?t('scNetDone',n.hits):'';
    el.hidden=!tx;
    el.innerHTML=esc(tx)+(n.state==='run'?` <button type="button" class="scb" id="scnx">${t('pgStop')}</button>`:'');
  };
  SCAN.paint=paint;SCAN.upNet=upNet;
  $('#scnet').onclick=e=>{if(e.target.closest('#scnx')&&SCAN&&SCAN.net)SCAN.net.stop=true};
  $('#sclist').onclick=e=>{
    const x=e.target.closest('[data-sc]');if(!x)return;
    const r=SCAN.rows.find(y=>y.id===x.dataset.r);if(!r)return;
    const a=x.dataset.sc;
    if(a==='tog'){r.off=!scanOff(r);SCAN.mrg=null;paint();return}
    if(a==='spl'){scanSplit(r);scanMarkDup(SCAN.rows);SCAN.mrg=null;paint();return}
    if(a==='lnk'){SCAN.mrg=null;scanPicker(r,paint);return}
    if(a!=='mrg')return;
    if(SCAN.mrg===r.id){SCAN.mrg=null;paint();return}
    if(!SCAN.mrg){SCAN.mrg=r.id;paint();toast(t('scPickHint'));return}
    const o=SCAN.rows.find(y=>y.id===SCAN.mrg);SCAN.mrg=null;
    if(!o||o===r){paint();return}
    const bad=scanCanJoin(o,r);
    if(bad){paint();toast(t(bad));return}
    scanJoin(o,r);SCAN.rows=SCAN.rows.filter(y=>y!==r);scanMarkDup(SCAN.rows);paint();toast(t('scMerged'));
  };
  $('#sccan').onclick=()=>{SCAN=null;closeView()};
  $('#scok').onclick=scanImport;
  scanNet();
}
async function scanImport(){
  /* lo que el lector haya guardado y aún no esté en la lista se aplica antes, para no pisarlo después */
  try{rdrPatchApply()}catch(e){}
  const rows=SCAN.rows.filter(r=>!scanOff(r));
  if(!rows.length){toast(t('scNothing'));return}
  const btns=$('#view').querySelector('.btns');
  if(btns)btns.innerHTML=`<div class="lead" id="scpg">${t('scImp')}</div>`;
  const sgK=new Map();S.sagas.forEach(s=>{const k=skey(s.name);if(k&&!sgK.has(k))sgK.set(k,s)});
  let li=0,made=0,bi=0,n=0;
  for(const r of rows){
    n++;const pg=$('#scpg');if(pg)pg.textContent=t('scWork',n,rows.length);
    const p=r.items[0],q=r.items[1]||null,st=scState(r);
    if(r.target){
      const b=book(r.target.id);if(!b)continue;
      if(st==='link'||st==='linkq'||st==='guess'){
        /* el enlace viejo estaba roto o apuntaba a otro sitio: se suelta y se pone el nuevo */
        if(b.file&&b.file.uri&&b.file.uri!==p.ref.uri)FS.del(b.file);
        b.file=p.ref;BROKEN.delete(b.id);li++;
        if(p.meta&&p.meta.isbn&&p.meta.isbn!==b.isbn)b.isbn=p.meta.isbn;
        if(q&&!b.file2){b.file2=q.ref;bi++}
      }else if(st==='link2'){b.file2=(q||p).ref;bi++;li++}
      else if(st==='swap'){
        /* lo leído y subrayado en el PDF no sirve en el EPUB (otras páginas): se guarda aparte por si vuelves al PDF */
        const old={file:b.file};['pos','marks','hl','looks'].forEach(k=>{if(b[k]!==undefined){old[k]=b[k];delete b[k]}});
        b.pdfOld=old;b.file=p.ref;BROKEN.delete(b.id);li++;
        if(p.meta&&p.meta.isbn&&!b.isbn)b.isbn=p.meta.isbn;
      }
      /* al enlazar un archivo, si el libro no tiene portada se toma la del archivo (la que ya tenía no se toca) */
      if(!b.cover){try{const full=await scanRead(p.ref,p.size,false);if(full&&full.cover)b.cover=full.cover}catch(e){}}
      continue;
    }
    const nb={id:uid(),title:p.title||p.name,author:p.author||t('unknown'),status:'unread',read:false,readAt:null,
      rating:0,genres:[],sagaId:'',sagaOrder:null,universeId:'',universeOrder:null,cover:null,file:p.ref};
    if(p.meta&&p.meta.isbn)nb.isbn=p.meta.isbn;
    if(q){nb.file2=q.ref;bi++}
    if(r.sname){
      const ex=sgK.get(skey(r.sname));
      if(ex){nb.sagaId=ex.id;if(r.sorder!=null)nb.sagaOrder=r.sorder}
      /* la serie que no existe solo se crea si el ajuste «Crear series autodetectadas» está activado */
      else if(CFG.autoSaga){
        const ns={id:uid(),name:r.sname,author:nb.author,universeId:'',universeOrder:null,ratingOverride:null};
        S.sagas.push(ns);sgK.set(skey(r.sname),ns);nb.sagaId=ns.id;if(r.sorder!=null)nb.sagaOrder=r.sorder}
    }
    /* la portada se saca solo de los libros nuevos: es la parte lenta y los que ya tienes ya la tienen */
    const full=await scanRead(p.ref,p.size,false);
    if(full&&full.cover)nb.cover=full.cover;
    S.books.push(nb);made++;
  }
  SCAN=null;ui.open={};save();render();closeView();
  toast(t('scDone',li,made,bi));
  checkFileLinks();
}

/* selector de géneros: una sola línea con los más usados y un "···" que despliega el resto */
function genPicker(box,order,isOn,toggle,X){
  /* X (solo en el editor del libro): {ph, add(texto), own(g), editStart(g), editEnd(), save(g,nuevo), remove(g)} */
  let open=false,editing=null,held=0;
  const alpha=(x,y)=>coll.compare(x.dataset.n,y.dataset.n);
  const fold=()=>{
    const more=box.querySelector('[data-more]');
    if(!more)return;
    const add=box.querySelector('[data-add]');
    const chips=[...box.querySelectorAll('[data-g]')].sort((x,y)=>x.dataset.i-y.dataset.i);
    chips.forEach(c=>{box.insertBefore(c,more);c.hidden=false});more.hidden=false;
    const putAdd=()=>{if(add)box.insertBefore(add,more)};
    if(open){chips.slice().sort(alpha).forEach(c=>box.insertBefore(c,more));putAdd();more.innerHTML=t('genLess')+' '+SI_UP;return}
    /* primero se mide todo de una vez: así el bucle empieza ya cerca del número que cabe (antes medía la página hasta 20 veces) */
    let k=chips.length;
    if(k>1){const t0=chips[0].offsetTop;let n=0;while(n<chips.length&&chips[n].offsetTop===t0)n++;k=Math.max(1,Math.min(chips.length,n))}
    for(;k>=1;k--){
      chips.forEach((c,i)=>c.hidden=i>=k);
      const hid=chips.length-k;more.hidden=hid===0;more.textContent=hid?'··· +'+hid:'';
      const top=chips[0].offsetTop;
      if(add)box.insertBefore(add,more);
      if(chips.slice(0,k).every(c=>c.offsetTop===top)&&(!add||add.offsetTop===top)&&(hid===0||more.offsetTop===top))break;
    }
    if(k<1)k=1;
    [...chips.slice(0,k).sort(alpha),...chips.slice(k).sort(alpha)].forEach(c=>box.insertBefore(c,more));putAdd();
  };
  const paint=()=>{
    box.innerHTML=order.map((g,i)=>g===editing
      ?`<span class="chip editc" style="${gvars(g)}" data-i="${i}" data-n="${esc(gname(g))}" data-g="${esc(g)}" aria-pressed="true"><input class="gedit" type="text" value="${esc(gname(g))}" enterkeyhint="done" autocomplete="off"></span>`
      :`<button type="button" class="chip" style="${gvars(g)}" data-i="${i}" data-n="${esc(gname(g))}" data-g="${esc(g)}" aria-pressed="${isOn(g)}">${esc(gname(g))}</button>`).join('')
      +(X&&X.add?`<div class="chip addc" data-add><input id="bgi" type="text" autocomplete="off" enterkeyhint="done" placeholder="${esc(X.ph)}"></div>`:'')
      +(order.length>1?`<button type="button" class="chip more" data-more></button>`:'');
    const ai=box.querySelector('#bgi');if(ai){const w=()=>{ai.style.width=Math.max(X.ph.length,ai.value.length+1)+'ch'};w();
      ai.addEventListener('input',()=>{w();X.typing&&X.typing(ai.value)});
      ai.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();X.add(ai.value.trim())}})}
    const ei=box.querySelector('.gedit');if(ei){const w=()=>{ei.style.width=Math.max(4,ei.value.length+1)+'ch'};w();
      ei.addEventListener('input',w);
      ei.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();commit()}else if(e.key==='Escape'){stop()}});
      ei.addEventListener('blur',()=>setTimeout(()=>{if(editing&&document.activeElement!==ei&&!(document.activeElement&&document.activeElement.closest&&document.activeElement.closest('#bgp')))commit()},220));
      setTimeout(()=>{ei.focus();ei.select()},30)}
    fold();
  };
  const stop=()=>{if(editing===null)return;editing=null;X.editEnd();paint()};
  const commit=()=>{if(editing===null)return;const ei=box.querySelector('.gedit'),g=editing,v=ei?ei.value.trim():'';editing=null;X.editEnd();
    if(v){X.save(g,v);paint();return}
    /* nombre vacío = borrar el género (con confirmación, porque se quita de todos los libros) */
    paint();confirmDlg(t('genDelQ',gname(g),X.count(g)),t('genDelOk'),()=>{X.remove(g);paint()});};
  /* mantener pulsado un género propio: editarlo */
  if(X&&X.own){
    let tm=0,sx=0,sy=0;
    box.addEventListener('pointerdown',e=>{const c=e.target.closest('[data-g]:not(.editc)');if(!c||editing!==null||!X.own(c.dataset.g))return;sx=e.clientX;sy=e.clientY;clearTimeout(tm);
      tm=setTimeout(()=>{held=Date.now();editing=c.dataset.g;X.editStart(editing);paint()},480)});
    box.addEventListener('pointermove',e=>{if(tm&&Math.abs(e.clientX-sx)+Math.abs(e.clientY-sy)>10){clearTimeout(tm);tm=0}});
    ['pointerup','pointercancel','pointerleave'].forEach(n=>box.addEventListener(n,()=>{clearTimeout(tm);tm=0}));
    box.addEventListener('contextmenu',e=>{if(e.target.closest('[data-g]'))e.preventDefault()});
  }
  box.onclick=e=>{
    if(e.target.closest('[data-more]')){open=!open;fold();return}
    if(Date.now()-held<700)return;
    const x=e.target.closest('[data-g]');if(!x||x.classList.contains('editc'))return;
    toggle(x.dataset.g);x.setAttribute('aria-pressed',String(isOn(x.dataset.g)));
  };
  paint();requestAnimationFrame(fold);
  try{document.fonts&&document.fonts.ready&&document.fonts.ready.then(()=>{if(box.isConnected)fold()})}catch(e){}
  setTimeout(()=>{if(box.isConnected)fold()},350);
  try{let w=box.clientWidth;const ro=new ResizeObserver(()=>{if(!box.isConnected){ro.disconnect();return}if(box.clientWidth!==w){w=box.clientWidth;fold()}});ro.observe(box)}catch(e){}
  return {paint,expand(){open=true;fold()},focusAdd(){const a=box.querySelector('#bgi');if(a)a.focus()},refocus(){const a=box.querySelector('.gedit');if(a)a.focus()}};
}
/* ---- Libro ---- */
let curNew=null,curFill=null;
function bookForm(b,pre){
  const origFile=b&&b.file;
  const d=b?{...b}:Object.assign({id:null,title:'',author:'',status:'unread',read:false,rating:0,sagaId:'',sagaOrder:null,cover:null,genres:[],file:null},pre||{});
  d.genres=gsOf(d).slice();d.status=stOf(d);
  let newSaga='';
  if(pre){
    if(d.sagaId){d.sagaOrder=null} /* se precargó desde una serie/universo existente: el orden queda en blanco */
    else if(d.sagaName){
      const ex=S.sagas.find(s=>norm(s.name)===norm(d.sagaName));
      if(ex){d.sagaId=ex.id;d.sagaOrder=d.sagaOrder!=null?d.sagaOrder:null}
      else if(CFG.autoSaga){newSaga=d.sagaName;d.sagaId='__new'}
      else d.sagaOrder=null;
    }else d.sagaOrder=null;
  }
  d.sagaName=undefined;
  const s0=d.sagaId&&saga(d.sagaId),uSel=(s0?s0.universeId:d.universeId)||'',uoInit=s0?s0.universeOrder:d.universeOrder;
  const opts=S.sagas.slice().sort((a,b)=>coll.compare(a.name,b.name)).map(s=>`<option value="${s.id}" ${d.sagaId===s.id?'selected':''}>${esc(s.name)}</option>`).join('');
  curNew=b?null:d;curFill=null;
  openSheet(`<div class="hero"><div class="grip"></div><div class="hrow">
      <span class="cov" id="hcov"></span>
      <div style="min-width:0;flex:1"><h2 id="htt"></h2><div class="hs" id="hau"></div>
        ${b&&b.file2?'<div class="vbadges" id="bvers"></div>':''}
        <button type="button" class="covbtn" id="covb"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 8"/></svg><span id="covt"></span></button> <button type="button" class="covbtn" id="covf" hidden><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg><span>${t('covFile')}</span></button>
      </div></div></div>
    <div class="ffrow"><label class="fromfile" for="file"><span class="ic"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M12 17v-6M9 14l3-3 3 3"/></svg></span><span><b>${t('fromFile')}</b><small>${t('fromFileD')}</small></span></label><button type="button" class="isbnb" id="bisbn" aria-label="${t('scanIsbn')}" title="${t('scanIsbn')}" ${navigator.onLine===false?'hidden':''}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2"/><path d="M8 8v8M11 8v8M14 8v8M17 8v8"/></svg><span>ISBN</span></button></div>
    ${pre&&pre.fromFile?`<p class="lead">${t('detected')}</p>`:''}
    <div class="f" id="bfw" style="display:none"><span class="lbl">${t('fileL')}</span><div id="bfile"></div></div>
    <div class="two pair">
      <div class="f"><label for="bt">${t('title')}</label><input id="bt" type="text" value="${esc(d.title)}"></div>
      <div class="f"><label for="bpg">${t('pagesL')}</label><input id="bpg" type="number" min="1" step="1" inputmode="numeric" value="${d.pages||''}" title="${t('pagesD')}"></div>
    </div>
    <div class="f"><label for="ba">${t('author')}</label><input id="ba" type="text" value="${esc(d.author)}" autocomplete="off"><div class="sugg" id="bsug"></div></div>
    <div class="f"><span class="lbl">${t('genres')}</span><div class="gchips" id="bgen"></div>
<div class="sugg" id="gsug"></div>
      <div class="gpal" id="bgp" hidden>${GPICK.map((h,i)=>`<button type="button" data-h="${h}" style="--gh:${h}" aria-pressed="${i===0}"></button>`).join('')}</div>
    </div>
    <div class="two pair" id="bsw">
      <div class="f"><label for="bs">${t('saga')}</label><select id="bs"><option value="">${t('noSaga')}</option>${opts}<option value="__new" ${d.sagaId==='__new'?'selected':''}>${t('newSagaOpt')}</option></select></div>
      <div class="f" id="bordw"><label for="bo">${t('sagaNo')}</label><input id="bo" type="number" step="any" inputmode="decimal" value="${d.sagaOrder!=null?d.sagaOrder:''}"></div>
    </div>
    <div class="f" id="bnew" style="display:none"><label for="bn">${t('newSagaName')}</label><input id="bn" type="text" value="${esc(newSaga)}"></div>
    <div class="two pair" id="buw">
      <div class="f"><label for="bu">${t('universe')}</label><select id="bu"><option value="">${t('none')}</option>${S.universes.slice().sort((a,b)=>coll.compare(a.name,b.name)).map(u=>`<option value="${u.id}" ${uSel===u.id?'selected':''}>${esc(u.name)}</option>`).join('')}</select></div>
      <div class="f" id="buow"><label for="buo">${t('uniOrder')}</label><input id="buo" type="number" step="any" inputmode="decimal" value="${uoInit!=null?uoInit:''}"></div>
    </div>
    <div class="f"><span class="lbl lblrow"><span>${t('status')}</span>${rtSum(d)>=20?`<span class="rtc">${t('rtBook')} <b>${fmtTime(rtSum(d))}</b></span>`:''}</span><div class="seg four" id="bseg">
      ${['unread','reading','read','dropped'].map(k=>`<button type="button" data-s="${k}">${t('st_'+k)}</button>`).join('')}</div></div>
    <div class="statrow"><div class="f" id="breadatw" style="display:none"><span class="lbl"><label for="breadat">${t('readAtL')}</label></span><div class="ndrow"><input id="breadat" type="date" value="${esc(dateInputVal(d.readAt||Date.now()))}"><button type="button" class="ndbtn" id="bnodate" aria-pressed="false" aria-label="${t('noDateL')}" title="${t('noDateL')}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M8 3v4M16 3v4M3 21L21 3"/></svg></button></div></div><div class="f" id="bnotew"><button type="button" class="notebtn" id="bnoteb" aria-expanded="false"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg><span>${t('noteBtn')}</span></button></div></div>
    <textarea id="bnote" rows="2" placeholder="${t('notePh')}" style="display:${d.note&&d.note.trim()?'block':'none'}">${esc(d.note||'')}</textarea>
    <div class="f"><span class="lbl">${t('rating')}</span><div class="box" id="brbox"><div class="rate" id="brate"></div><div class="hint" id="bhalf">${t('halfHint')}</div><div class="lockmsg">${t('rateLock')}</div></div></div>
    <div class="btns">${b?`<button type="button" class="btn del" id="bdel">${t('del')}</button>`:''}<button type="button" class="btn" id="bcan">${t('cancel')}</button><button type="button" class="btn main" id="bok">${b?t('save'):t('add')}</button></div>`);
  /* ¿la portada del libro es la del epub enlazado? Se comprueba UNA vez y el resultado se guarda en el libro (cvf);
     mientras no cambie ni el archivo ni la portada, abrir el editor no vuelve a leer el epub. */
  let fcCur=null,fcInfo=null,fcSig='',fcWant='',fcQ=0;   /* fcCur: portada del epub (null = aún sin leer, '' = no tiene) */
  const covSig=c=>{if(!c)return '0';let h=0;for(let i=0;i<c.length;i+=61)h=(h*31+c.charCodeAt(i))|0;return c.length+'.'+h};
  const fcKey=()=>d.file?(d.file.uri||d.file.name||''):'';
  const fcEpub=()=>!!d.file&&(/\.epub$/i.test(d.file.name||'')||/epub/i.test(d.file.type||''));
  const EPC=window.__EPC||(window.__EPC=new Map());
  const fcLoad=async()=>{
    if(fcCur!==null)return fcCur;
    const key=fcKey();let cv=EPC.get(key);
    if(cv===undefined){try{const m=await scanRead(d.file,0,false);cv=(m&&m.cover)||''}catch(e){cv=''}EPC.set(key,cv)}
    return fcCur=cv;
  };
  const fcOffer=()=>!!(fcInfo&&fcInfo.has&&!fcInfo.same&&fcSig===covSig(d.cover)&&fcEpub());
  const paintHero=()=>{
    const ti=$('#bt').value.trim(),a=$('#ba').value.trim();
    $('#htt').textContent=ti||(b?t('editBook'):t('newBook'));
    $('#hau').textContent=a;
    $('#hcov').innerHTML=d.cover?`<img src="${d.cover}" alt="">`:initial(ti||'✦');
    $('#covt').textContent=d.cover?t('removeCover'):t('addCover');
    const bf=$('#covf');if(bf)bf.hidden=!fcOffer();
    if(bf&&fcEpub()&&fcWant!==covSig(d.cover))setTimeout(()=>fcEval(),0);
  };
  $('#bt').oninput=paintHero;$('#ba').oninput=paintHero;paintHero();
  if(b&&b.file2)verBadges(b,$('#bvers'));
  /* portada propuesta (solo con internet): se pone sola si el libro no tiene; mantener pulsada la portada la abre grande */
  let covLock=!!d.cover,covList=[],covKey='',covI=-1,covQ=0;
  const covNeed=()=>{const ti=$('#bt')?$('#bt').value.trim():'';return ti.length>=3&&navigator.onLine!==false};
  const covPick=async(step)=>{
    const ti=$('#bt').value.trim(),au=$('#ba').value.trim(),key=norm(ti)+'|'+norm(au);
    if(key!==covKey){covKey=key;covList=await olCoverIds(ti,au);covI=-1}
    if(!covList.length)return null;
    for(let k=0;k<covList.length;k++){
      covI=(covI+1)%covList.length;
      try{const u=await olCoverImg(covList[covI]);if(u&&u!==d.cover)return u}catch(e){}
    }
    return null;
  };
  const covAuto=()=>{
    clearTimeout(covAuto.t);
    if(covLock||d.cover||!covNeed())return;
    const my=++covQ;
    covAuto.t=setTimeout(async()=>{
      if(!$('#bt')||covLock||d.cover)return;
      if(!(await netOk()))return;
      let u=null;try{u=await covPick()}catch(e){}
      if(my!==covQ||!$('#bt')||covLock||d.cover||!u)return;
      /* una portada puesta sola no cuenta como cambio tuyo (no pregunta al salir) */
      const clean=sig0!==null&&sig()===sig0;d.cover=u;if(clean)sig0=sig();paintHero();
    },1100);
  };
  $('#bt').addEventListener('input',covAuto);$('#ba').addEventListener('input',covAuto);covAuto();
  {const hc=$('#hcov');let lt=0,sx=0,sy=0,off=null;
   /* la hoja captura el puntero al tocar la cabecera (para arrastrar y cerrar), así que el seguimiento se hace en window */
   const stop=()=>{clearTimeout(lt);lt=0;if(off){off();off=null}};
   hc.addEventListener('contextmenu',e=>e.preventDefault());
   hc.addEventListener('pointerdown',e=>{stop();if(!d.cover)return;sx=e.clientX;sy=e.clientY;
     const mv=ev=>{if(Math.abs(ev.clientX-sx)>10||Math.abs(ev.clientY-sy)>10)stop()};
     window.addEventListener('pointermove',mv,true);['pointerup','pointercancel'].forEach(n=>window.addEventListener(n,stop,true));
     off=()=>{window.removeEventListener('pointermove',mv,true);['pointerup','pointercancel'].forEach(n=>window.removeEventListener(n,stop,true))};
     lt=setTimeout(()=>{lt=0;if(off){off();off=null}if(!d.cover)return;
       covView(d.cover,$('#bt').value.trim(),async()=>{const u=await covPick();if(u){d.cover=u;covLock=true;paintHero()}return u},fcOffer()?async()=>{const cv=await fcLoad();if(!cv)return null;d.cover=cv;covLock=true;paintHero();return cv}:null);
     },450)});}
  const noteBtn=$('#bnoteb'),noteArea=$('#bnote');
  const noteSync=()=>{noteBtn.classList.toggle('has',!!(d.note&&d.note.trim()));noteBtn.setAttribute('aria-expanded',noteArea.style.display!=='none'?'true':'false')};
  noteSync();
  let noteAn=null;
  noteBtn.onclick=()=>{
    const show=noteArea.style.display==='none';
    if(noteAn){try{noteAn.cancel()}catch(e){}noteAn=null}
    const fx=!!noteArea.animate&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
    if(show){
      noteArea.style.display='block';noteSync();
      if(!fx){noteArea.focus();return}
      /* aparece creciendo y sin que salga el teclado a la vez: primero se abre el cuadro, luego se enfoca */
      const h=noteArea.offsetHeight;
      noteArea.style.overflow='hidden';
      const an=noteAn=noteArea.animate([{height:'0px',minHeight:'0px',marginTop:'0px',paddingTop:'0px',paddingBottom:'0px',opacity:0},{height:h+'px',minHeight:'50px',marginTop:'8px',paddingTop:'8px',paddingBottom:'8px',opacity:1}],{duration:200,easing:'cubic-bezier(.3,.7,.3,1)'});
      an.onfinish=()=>{if(noteAn!==an)return;noteAn=null;noteArea.style.overflow='';try{noteArea.focus({preventScroll:true})}catch(e){noteArea.focus()}setTimeout(()=>{try{noteArea.scrollIntoView({block:'nearest',behavior:'smooth'})}catch(e){}},260)};
      an.oncancel=()=>{noteArea.style.overflow=''};
    }else{
      if(document.activeElement===noteArea)noteArea.blur();
      if(!fx){noteArea.style.display='none';noteSync();return}
      const h=noteArea.offsetHeight;noteArea.style.overflow='hidden';
      const an=noteAn=noteArea.animate([{height:h+'px',opacity:1},{height:'0px',minHeight:'0px',marginTop:'0px',paddingTop:'0px',paddingBottom:'0px',opacity:0}],{duration:160,easing:'ease-in'});
      an.onfinish=()=>{if(noteAn!==an)return;noteAn=null;noteArea.style.overflow='';noteArea.style.display='none';noteSync()};
      noteSync();
    }
  };
  noteArea.oninput=()=>{d.note=noteArea.value;noteSync()};
  $('#covb').onclick=()=>{covLock=true;if(d.cover){d.cover=null;paintHero()}else{
    const fi=$('#covfile');fi.onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
      try{d.cover=await shrink(URL.createObjectURL(f));paintHero()}catch(err){toast(t('noImg'))}};fi.click()}};
  /* géneros */
  const usage=new Map();S.books.forEach(b2=>gsOf(b2).forEach(g=>usage.set(g,(usage.get(g)||0)+1)));
  const gorder=[...new Set([...GENRES,...usage.keys(),...d.genres])].map((g,i)=>[g,i])
    .sort((x,y)=>(d.genres.includes(y[0])-d.genres.includes(x[0]))||((usage.get(y[0])||0)-(usage.get(x[0])||0))||x[1]-y[1]).map(x=>x[0]);
  let pickHue=GPICK[0],editG=null;
  const ownG=g=>!GENRES.includes(g)&&!GCOLOR[g]&&GHUE[g]==null;
  const gp=genPicker($('#bgen'),gorder,g=>d.genres.includes(g),g=>{const i=d.genres.indexOf(g);if(i>=0)d.genres.splice(i,1);else d.genres.push(g)},{
    ph:t('genrePh'),
    add:v=>addGen(v),
    typing:v=>syncPal(v),
    own:ownG,
    count:g=>S.books.filter(x=>gsOf(x).includes(g)).length,
    editStart:g=>{editG=g;const c=gcolorOf(g);pickHue=c!=null?c:GPICK[0];paintPal();pal.hidden=false},
    editEnd:()=>{editG=null;pal.hidden=true},
    save:(g,v)=>{
      const o=gorder.find(x=>x!==g&&norm(gname(x))===norm(v)),k=o||v;
      const sw=a=>{if(!Array.isArray(a))return a;const r=a.map(x=>x===g?k:x);return r.filter((x,i)=>r.indexOf(x)===i)};
      if(k!==g){S.books.forEach(x=>{if(Array.isArray(x.genres)&&x.genres.includes(g))x.genres=sw(x.genres)});d.genres=sw(d.genres);
        const ix=gorder.indexOf(g);if(ix>=0)gorder.splice(ix,1);if(gorder.indexOf(k)<0)gorder.splice(Math.max(ix,0),0,k);
        if(S.gcolors){delete S.gcolors[g]}}
      if(!o){if(!S.gcolors)S.gcolors={};S.gcolors[k]=pickHue}
      save();render()},
    remove:g=>{S.books.forEach(x=>{if(Array.isArray(x.genres))x.genres=x.genres.filter(y=>y!==g)});
      d.genres=d.genres.filter(y=>y!==g);const ix=gorder.indexOf(g);if(ix>=0)gorder.splice(ix,1);
      if(S.gcolors)delete S.gcolors[g];save();render()}
  });
  const addG=k=>{if(!d.genres.includes(k))d.genres.push(k);
    const ix=gorder.indexOf(k);if(ix<0)gorder.unshift(k);else if(ix>0){gorder.splice(ix,1);gorder.unshift(k)}gp.paint()};
  /* ¿lo que está escrito es un género que ya existe, o uno nuevo? */
  const matchGen=v=>GENRES.find(g=>norm(gname(g))===norm(v))||gorder.find(g=>norm(gname(g))===norm(v))||null;
  const pal=$('#bgp');
  const paintPal=()=>pal.querySelectorAll('[data-h]').forEach(b2=>b2.setAttribute('aria-pressed',String(+b2.dataset.h===pickHue)));
  pal.onclick=e=>{const x=e.target.closest('[data-h]');if(!x)return;pickHue=+x.dataset.h;paintPal();if(editG!==null)gp.refocus()};
  /* la fila de colores solo se enseña cuando el nombre escrito no coincide con ningún género ya existente */
  const syncPal=v=>{if(editG!==null)return;v=(v||'').trim();pal.hidden=!v||!!matchGen(v)};
  const addGen=v=>{if(!v)return;
    const k=matchGen(v)||v;
    if(!GCOLOR[k]&&GHUE[k]==null&&!(S.gcolors&&S.gcolors[k]!=null)){if(!S.gcolors)S.gcolors={};S.gcolors[k]=pickHue}
    addG(k);syncPal('');gp.focusAdd()};
  pal.hidden=true;
  /* géneros sugeridos (solo con internet) */
  let gq=0;
  const gsug=$('#gsug'),showGen=list=>{const l=(list||[]).filter(g=>!d.genres.includes(g));
    if(!l.length){gsug.classList.remove('on');gsug.innerHTML='';return}
    gsug.innerHTML=`<span>${t('suggGenres')}</span>`+l.map(g=>`<button type="button" data-g="${esc(g)}">+ ${esc(gname(g))}</button>`).join('');gsug.classList.add('on')};
  gsug.onclick=e=>{const x=e.target.closest('[data-g]');if(!x)return;addG(x.dataset.g);x.remove();if(!gsug.querySelector('[data-g]')){gsug.classList.remove('on');gsug.innerHTML=''}};
  const askGen=()=>{const mine=++gq;clearTimeout(askGen.t);
    askGen.t=setTimeout(async()=>{if(!$('#bt'))return;const r=await suggestGenres($('#bt').value);if(mine===gq&&$('#bt'))showGen(r)},900)};
  $('#bt').addEventListener('input',askGen);
  if(b&&d.title&&!d.genres.length)askGen();
  /* escanear ISBN */
  $('#bisbn').onclick=()=>{
    if(navigator.onLine===false){toast(t('needNet'));return}
    openScanner(async isbn=>{
      toast(t('isbnLook'));
      /* el ISBN se guarda aunque la búsqueda falle: sirve para encontrar las páginas
         por lotes y para reconocer el mismo libro al importar desde otro dispositivo */
      d.isbn=String(isbn).replace(/[\s-]/g,'').toUpperCase();
      const r=await isbnLookup(isbn);
      if(!$('#bt'))return;
      if(!r){toast(t('isbnNone'));return}
      const put=(id,v)=>{const el=$(id);if(!v||el.value.trim())return;el.value=v;el.classList.remove('filled');void el.offsetWidth;el.classList.add('filled')};
      put('#bt',r.title);put('#ba',r.author);paintHero();hideSug();
      showGen(genresFromSubjects(r.subjects));
      if(r.cover&&!d.cover){try{const rr=await fetch(r.cover),bl=await rr.blob();d.cover=await shrink(URL.createObjectURL(bl));paintHero()}catch(e){}}
      fillSaga(r.sagaName,r.sagaOrder);
    });
  };
  /* sugerencia de autor (solo con internet; sin conexión no hace nada) */
  let sq=0;
  const sug=$('#bsug'),hideSug=()=>{sug.classList.remove('on');sug.innerHTML=''};
  const askSug=()=>{
    const mine=++sq;
    if($('#ba').value.trim()){hideSug();return}
    clearTimeout(askSug.t);
    askSug.t=setTimeout(async()=>{
      if(!$('#bt')||!$('#ba'))return;
      const r=await suggestAuthors($('#bt').value);
      if(mine!==sq||!$('#ba')||$('#ba').value.trim()||!r.length){if(mine===sq&&!r.length)hideSug();return}
      sug.innerHTML=`<span>${t('suggAuthor')}</span>`+r.map(a=>`<button type="button" data-s="${esc(a)}">${esc(a)}</button>`).join('');
      sug.classList.add('on');
    },650);
  };
  sug.onclick=e=>{const x=e.target.closest('[data-s]');if(!x)return;const el=$('#ba');el.value=x.dataset.s;el.classList.remove('filled');void el.offsetWidth;el.classList.add('filled');hideSug();paintHero()};
  $('#bt').addEventListener('input',askSug);$('#ba').addEventListener('input',()=>{if($('#ba').value.trim())hideSug();else askSug()});
  if(!b&&!d.title)hideSug();
  const segPaint=()=>{$('#bseg').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.s===d.status)));
    $('#brbox').classList.toggle('lock',!(d.status==='read'||d.status==='dropped'));
    $('#breadatw').style.display=d.status==='read'?'':'none';
    $('.statrow').classList.toggle('solo',d.status!=='read')};
  /* 'Sin fecha': el libro cuenta como leído pero no se sabe cuándo (readAt vacío) */
  let noDate=!!(b&&stOf(b)==='read'&&!b.readAt);
  let ndPrev=$('#breadat').value;   /* la fecha que había, para devolverla si se vuelve a quitar "sin fecha" */
  const ndPaint=()=>{const di=$('#breadat');$('#bnodate').setAttribute('aria-pressed',String(noDate));
    if(noDate){if(di.value)ndPrev=di.value;di.value=''}else if(!di.value&&ndPrev)di.value=ndPrev;
    di.disabled=noDate;di.style.opacity=noDate?'.4':''};
  $('#bnodate').onclick=()=>{noDate=!noDate;ndPaint()};ndPaint();
  $('#bseg').onclick=e=>{const x=e.target.closest('[data-s]');if(!x)return;d.status=x.dataset.s;segPaint()};segPaint();
  rateWidget('brate',d.rating||0,v=>d.rating=v);
  const sync=()=>{const v=$('#bs').value,u=$('#bu').value;$('#bordw').style.display=v?'':'none';$('#bsw').classList.toggle('solo',!v);$('#bnew').style.display=v==='__new'?'':'none';
    const ex=v&&v!=='__new',so=ex?saga(v):null;$('#bu').disabled=!!(so&&so.universeId);$('#buow').style.display=(u&&!ex)?'':'none';$('#buw').classList.toggle('solo',!u||!!ex)};
  let autoAu='';
  let autoU=false;
  const fillAu=()=>{const sid=$('#bs').value,par=(sid&&sid!=='__new')?saga(sid):(!sid?uni($('#bu').value):null);
    const el=$('#ba'),cur=el.value.trim();
    if(par&&par.author&&(!cur||cur===autoAu)){el.value=par.author;autoAu=par.author;el.classList.remove('filled');void el.offsetWidth;el.classList.add('filled');paintHero();hideSug()}};
  $('#bs').onchange=()=>{const sv=$('#bs').value,so=(sv&&sv!=='__new')?saga(sv):null;if(so){$('#bu').value=so.universeId||'';autoU=true}else if(autoU){$('#bu').value='';autoU=false}sync();fillAu()};$('#bu').onchange=()=>{sync();fillAu()};sync();if(!b)fillAu();
  /* aplica una serie detectada (isbn o archivo) sin pisar una que el usuario ya haya elegido a mano */
  const fillSaga=(name,order)=>{
    if(!name||$('#bs').value)return;
    const ex=S.sagas.find(sg=>norm(sg.name)===norm(name));
    if(ex){$('#bs').value=ex.id}
    else if(CFG.autoSaga){$('#bs').value='__new';$('#bn').value=name}
    if(order!=null&&(ex||CFG.autoSaga))$('#bo').value=order;
    sync();fillAu();
  };
  const applyMeta=(m,fname,over)=>{
    const put=(id,v,force)=>{if(v==null||v==='')return;const el=$(id);if(!force&&el.value.trim())return;el.value=v;el.classList.remove('filled');void el.offsetWidth;el.classList.add('filled')};
    put('#bt',m.title,over);put('#ba',m.author,over);
    if(m.cover&&(over||!d.cover))d.cover=m.cover;
    if(m.isbn&&m.isbn!==d.isbn)d.isbn=m.isbn;   /* otro archivo = otra edición: el ISBN pasa a ser el del archivo nuevo */
    sync();paintHero();
  };
  /* archivo vinculado */
  const created=[],removed=[];
  const paintFile=()=>{
    $('#bfw').style.display=d.file?'':'none';
    const box=$('#bfile');
    box.innerHTML=d.file?`<div class="frow"><div class="fline">${FICON}<span class="fname">${esc(d.file.name)}</span></div>
      <button type="button" class="fib pri" data-f="open" aria-label="${t('fileOpen')}" title="${t('fileOpen')}">${SIC('<path d="M7 17 17 7M8 7h9v9"/>')}</button><button type="button" class="fib rm" data-f="rm" aria-label="${t('fileRemove')}" title="${t('fileRemove')}">${SIC_TRASH}</button></div>`
      :`<button type="button" class="fromfile" data-f="attach"><span class="ic">${FICON}</span><span><b>${t('fileAttach')}</b><small>${t('fileAttachD')}</small></span></button>`;
  };
  $('#bfile').onclick=async e=>{
    const x=e.target.closest('[data-f]');if(!x)return;const k=x.dataset.f;
    if(k==='attach'){pickBook(async(f,meta,ref)=>{
        if(ref){created.push(ref);d.file=ref}else return;
        applyMeta(meta,f.name,false);fillSaga(meta.sagaName,meta.sagaOrder);paintFile();fileCovSync();toast(t('fileLoaded'))});return}
    if(k==='rm'){if(d.file){removed.push(d.file);d.file=null;paintFile();fileCovSync()}return}
    if(k==='open'){try{await FS.open(d.file)}catch(err){const m=String(err&&err.message);toast(t(m==='noapp'?'fileNoApp':m==='gone'?'fileGone':'fileFail'))}return}
    if(k==='load'){try{toast(t('reading'));const isPdf=/\.pdf$/i.test(d.file.name);
        const base=d.file.name.replace(/\.\w+$/,'').replace(/[_]+/g,' ');
        /* epub: por trozos (un libro de 60 MB no se carga entero); pdf: como antes */
        const meta=await readMetaSafe(async()=>{if(!isPdf){const m=await scanRead(d.file,0,false);if(m)return m;throw new Error('gone')}return readPdf(await FS.get(d.file))},base);
        applyMeta(meta,d.file.name,true);fillSaga(meta.sagaName,meta.sagaOrder);toast(t('fileLoaded'))}
      catch(err){toast(String(err&&err.message)==='gone'?t('fileGone'):t('fileNoRead'))}}
  };
  /* si el libro está enlazado a un epub y su portada no es la del archivo, se ofrece ponérsela */
  const fcEval=async()=>{
    const sg=covSig(d.cover);
    if(fcWant===sg||!$('#covf'))return;
    fcWant=sg;const my=++fcQ;fcInfo=null;
    if(!fcEpub()){paintHero();return}
    const key=fcKey(),st=d.cvf;
    if(st&&st.f===key&&st.c===sg){fcInfo={has:st.has,same:st.same};fcSig=sg;paintHero();return}
    await new Promise(r=>setTimeout(r,350));
    if(my!==fcQ||!$('#covf'))return;
    const cv=await fcLoad();
    if(my!==fcQ||!$('#covf'))return;
    let same=false;if(cv&&d.cover){try{same=cv===d.cover||await sameCover(d.cover,cv)}catch(e){same=false}}
    if(my!==fcQ||!$('#covf'))return;
    fcInfo={has:!!cv,same};fcSig=sg;paintHero();
  };
  const fileCovSync=()=>{fcCur=null;fcInfo=null;fcWant='';fcSig='';if(d.cvf&&d.cvf.f!==fcKey())delete d.cvf;paintHero()};
  $('#covf').onclick=async()=>{const cv=await fcLoad();if(!cv)return;d.cover=cv;covLock=true;paintHero()};
  paintFile();fileCovSync();
  const ffl=$('.fromfile[for]');if(ffl)ffl.addEventListener('click',e=>{pickTarget=null;if(NATIVE){e.preventDefault();pickBook(null)}});
  curFill=(m,fname,ref)=>{
    if(ref){if(d.file&&d.file!==ref)removed.push(d.file);d.file=ref;created.push(ref)}
    applyMeta(m,fname,false);fillSaga(m.sagaName,m.sagaOrder);paintFile();fileCovSync();
    const ff=$('.fromfile[for]');if(ff){ff.classList.add('done');ff.querySelector('b').innerHTML=esc(t('fileDone'))+' '+SI_OK}
  };
  const cleanup=()=>{created.forEach(r=>{if(!(d.file&&d.file===r))FS.del(r)});};
  onDismiss=()=>{created.forEach(r=>FS.del(r))};
  const doCancel=()=>{created.forEach(r=>FS.del(r));closeSheet()};
  /* ¿hay cambios sin guardar? (se toma la foto inicial cuando el panel ya terminó de montarse) */
  const sig=()=>{try{return JSON.stringify([$('#bt').value,$('#ba').value,$('#bpg').value,d.genres,d.status,$('#breadat').value,d.rating,d.note||'',$('#bs').value,$('#bo').value,$('#bn').value,$('#bu').value,$('#buo').value,d.cover?d.cover.length:0,d.file?d.file.name:'',d.isbn||''])}catch(e){return ''}};
  let sig0=null;setTimeout(()=>{sig0=sig()},450);
  sheetGuard=()=>sig0!==null&&sig()!==sig0;
  $('#bcan').onclick=()=>{if(sheetGuard()){confirmDlg(t('discardQ'),t('discardOk'),()=>{sheetGuard=null;doCancel()},null,t('keepEditing'))}else doCancel()};
  if(b)armDelete($('#bdel'),()=>{(FS.del(b.file),FS.del(b.file2));created.forEach(r=>FS.del(r));S.books=S.books.filter(x=>x.id!==b.id);purgeBooks([b.id]);closeSheet();render();toast(t('bookDeleted'))});
  $('#bok').onclick=()=>{
    const title=$('#bt').value.trim();if(!title){toast(t('missTitle'));$('#bt').focus();return}
    d.title=title;d.author=$('#ba').value.trim()||t('unknown');
    let sid=$('#bs').value;
    if(sid==='__new'){const n=$('#bn').value.trim();
      if(n){const nu=$('#bu').value,nuo=$('#buo').value;const ns={id:uid(),name:n,author:d.author,universeId:nu,universeOrder:(nu&&nuo!=='')?parseFloat(nuo):null,ratingOverride:null};S.sagas.push(ns);sid=ns.id}else sid=''}
    d.sagaId=sid;const o=$('#bo').value;d.sagaOrder=(sid&&o!=='')?parseFloat(o):null;
    const uo=$('#buo').value;
    if(sid){
      /* el libro va en la serie; el universo (si lo hay) es el de la serie */
      const so=saga(sid),nu=$('#bu').value;
      /* si la serie ya tiene universo se mantiene (y su orden); si no tiene, se le puede asignar uno */
      if(so&&!so.universeId&&nu){so.universeId=nu;so.universeOrder=null}
      d.universeId='';d.universeOrder=null;
    }else{
      d.universeId=$('#bu').value;d.universeOrder=(d.universeId&&uo!=='')?parseFloat(uo):null;
    }
    if(!$('#ba').value.trim()){const par=saga(sid)||uni(d.universeId);if(par&&par.author)d.author=par.author}
    const noteV=$('#bnote').value.trim();if(noteV)d.note=noteV;else delete d.note;
    /* páginas: vacío = sin dato. Si lo escribes a mano se respeta y ya no se vuelve a buscar. */
    const pgV=Math.round(Number($('#bpg').value));
    if(pgV>0&&isFinite(pgV)){d.pages=pgV;delete d.pagesNo}else{delete d.pages}
    delete d.sagaName;delete d.fromFile;
    removed.forEach(r=>FS.del(r));cleanup();
    d.read=d.status==='read';d.readAt=d.status==='read'&&!noDate?dateFromInput($('#breadat').value):null;
    /* Object.assign copia claves pero no borra las que ya no están, así que las opcionales
       (nota, páginas) hay que quitarlas a mano del libro que ya existía */
    if(fcInfo&&fcSig===covSig(d.cover)&&fcEpub())d.cvf={f:fcKey(),c:fcSig,has:fcInfo.has,same:fcInfo.same};else delete d.cvf;
    if(b){const bk=book(b.id);Object.assign(bk,d);if(!noteV)delete bk.note;if(!d.cvf)delete bk.cvf;
      if(!d.pages)delete bk.pages;if(!d.pagesNo)delete bk.pagesNo;
      if(d.file!==origFile)BROKEN.delete(bk.id);
      /* quitar el enlace: sin archivo principal no se queda el segundo, y se borran la copia de respaldo y los parches del lector que lo devolverían */
      if(origFile&&!bk.file){if(bk.file2){bk.file=bk.file2;delete bk.file2}
        try{const rf=JSON.parse(localStorage.getItem(REFKEY)||'{}');delete rf[bk.id];localStorage.setItem(REFKEY,JSON.stringify(rf));localStorage.removeItem(PKEY+':'+bk.id)}catch(e){}
        if(!bk.file)delete bk.file}
    }else{d.id=uid();S.books.push(d)}
    closeSheet();render();toast(b?t('saved'):t('bookAdded'));
    if(b&&origFile&&!d.file){dirty=true;flush()}
    /* libro nuevo sin páginas: se buscan en segundo plano, sin bloquear ni avisar */
    if(!b&&!d.pages)fillPagesFor(d.id);
  };
}
/* ---- Estado del libro ---- */
function statusForm(b){
  const cur=stOf(b);
  const ico={unread:'',reading:'<span style="width:14px;height:14px;border-radius:50%;background:linear-gradient(90deg,var(--fill2) 50%,var(--surface) 50%);border:1.5px solid var(--plum2)"></span>',read:CHECK.replace('<svg','<svg width="16" height="16"'),dropped:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7l10 10M17 7L7 17"/></svg>'};
  openSheet(mini(`<span class="cov">${b.cover?`<img src="${b.cover}" alt="" decoding="async">`:initial(b.title)}</span>`,esc(b.title),t('statusSub'),null,`<div class="mopts">
    ${['unread','reading','read','dropped'].map(k=>`<button type="button" class="opt" data-s="${k}" aria-pressed="${cur===k}"><span class="oi">${ico[k]}</span><span><b>${t('st_'+k)}</b><small>${t('stD_'+k)}</small></span></button>`).join('')}</div>
    <div class="btns mbtns"><button type="button" class="btn" id="stcan">${t('cancel')}</button></div>`,true));
  $('#stcan').onclick=closeSheet;
  $('#sheet').querySelectorAll('.opt').forEach(o=>o.onclick=()=>{setStatus(book(b.id),o.dataset.s);closeSheet();render()});
}
/* ---- Valorar rápido ---- */
function rateForm(b){
  let v=rat(b);
  openSheet(mini(`<span class="cov">${b.cover?`<img src="${b.cover}" alt="" decoding="async">`:initial(b.title)}</span>`,esc(b.title),esc(b.author),null,`<div class="rate mrate" id="qrate"></div>
    <div class="btns mbtns"><button type="button" class="btn" id="qcan">${t('cancel')}</button><button type="button" class="btn main" id="qok">${t('save')}</button></div>`,true));
  rateWidget('qrate',v,x=>v=x);
  $('#qcan').onclick=closeSheet;
  $('#qok').onclick=()=>{book(b.id).rating=v;closeSheet();render();toast(t('ratingSaved'))};
}
/* ---- Saga ---- */
function sagaForm(s,pre){
  const d=s?{...s}:Object.assign({id:null,name:'',author:'',universeId:'',universeOrder:null,ratingOverride:null},pre||{});
  const uopts=S.universes.slice().sort((a,b)=>coll.compare(a.name,b.name)).map(u=>`<option value="${u.id}" ${d.universeId===u.id?'selected':''}>${esc(u.name)}</option>`).join('');
  const auto=s?sagaAuto(s):null,n=s?booksOf(s.id).length:0,canRate=s?booksOf(s.id).some(fin):false;
  openSheet(`${hero(medal(I_SAGA),s?t('editSaga'):t('newSaga'),s?t('inSaga',n):t('sagaSub'))}
    <div class="f"><label for="sn">${t('name')}</label><input id="sn" type="text" value="${esc(d.name)}"></div>
    <div class="f"><label for="sa">${t('author')}</label><input id="sa" type="text" value="${esc(d.author)}" autocomplete="off"><div class="sugg" id="ssug"></div></div>
    <div class="two pair" id="suw">
      <div class="f"><label for="su">${t('universe')}</label><select id="su"><option value="">${t('none')}</option>${uopts}</select></div>
      <div class="f" id="suow"><label for="suo">${t('order')}</label><input id="suo" type="number" step="any" inputmode="decimal" value="${d.universeOrder!=null?d.universeOrder:''}"></div>
    </div>
    <div class="f"><span class="lbl">${t('sagaRating')}</span><div class="box ${canRate?'':'lock'}"><div class="rate" id="srate"></div>
      <div class="hint" id="shint"></div><div class="lockmsg">${t('sagaRateLock')}</div></div></div>
    ${s?`<div class="btns" style="margin-top:14px"><button type="button" class="btn" id="saddbook">${t('addBookBtn')}</button></div>`:''}
    ${s?`<div class="warn">${t('delSagaWarn',n)}</div>`:''}
    <div class="btns">${s?`<button type="button" class="btn del" id="sdel">${t('del')}</button>`:''}<button type="button" class="btn" id="scan">${t('cancel')}</button><button type="button" class="btn main" id="sok">${s?t('save'):t('create')}</button></div>`);
  const shown=()=>d.ratingOverride!=null?d.ratingOverride:(auto||0);
  const hint=()=>{$('#shint').innerHTML=d.ratingOverride==null?t('autoHint'):`${t('manual')} <button type="button" class="mini" id="sauto">${t('backAvg')}${auto?' ('+fmt(auto)+')':''}</button>`;
    if($('#sauto'))$('#sauto').onclick=()=>{d.ratingOverride=null;w.set(auto||0);hint()}};
  const w=rateWidget('srate',shown(),v=>{d.ratingOverride=v>0?v:null;if(!(v>0))w&&w.set(auto||0);hint()});hint();
  const sync=()=>{const v=$('#su').value;$('#suow').style.display=v?'':'none';$('#suw').classList.toggle('solo',!v)};$('#su').onchange=sync;sync();
  $('#scan').onclick=closeSheet;
  wireAuthorSug('#sn','#sa','#ssug',()=>{const m=new Map();(s?S.books.filter(b=>b.sagaId===s.id):[]).forEach(b=>{if(b.author&&b.author!==t('unknown')&&!m.has(norm(b.author)))m.set(norm(b.author),b.author)});return [...m.values()]});
  if(s)$('#saddbook').onclick=()=>bookForm(null,{sagaId:s.id});
  if(s)armDelete($('#sdel'),()=>{S.books.filter(b=>b.sagaId===s.id).forEach(b=>(FS.del(b.file),FS.del(b.file2)));purgeBooks(S.books.filter(b=>b.sagaId===s.id).map(b=>b.id));S.books=S.books.filter(b=>b.sagaId!==s.id);S.sagas=S.sagas.filter(x=>x.id!==s.id);closeSheet();render();toast(t('sagaDeleted'))},null,t('delAllSure'));
  $('#sok').onclick=()=>{
    const nm=$('#sn').value.trim();if(!nm){toast(t('missName'));$('#sn').focus();return}
    d.name=nm;d.author=$('#sa').value.trim()||t('unknown');d.universeId=$('#su').value;
    const o=$('#suo').value;d.universeOrder=(d.universeId&&o!=='')?parseFloat(o):null;
    if(s){Object.assign(saga(s.id),d);closeSheet();render();toast(t('sagaUpd'))}
    else{d.id=uid();S.sagas.push(d);render(false);bookForm(null,{sagaId:d.id,author:d.author})}
  };
}
/* ---- Universo ---- */
function uniForm(u){
  const d=u?{...u}:{id:null,name:'',author:'',ratingOverride:null};
  const n=u?S.sagas.filter(s=>s.universeId===u.id).length:0,nl=u?looseOf(u.id).length:0,uBooks=u?uniBooks(u.id).length:0;
  const auto=u?uniAuto(u):null,canRate=u?uniBooks(u.id).some(fin):false;
  openSheet(`${hero(medal(I_UNI),u?t('editUni'):t('newUni'),u?[t('sagas',n),t('looseBooks',nl)].join(' · '):t('uniSub'))}
    <div class="f"><label for="un">${t('name')}</label><input id="un" type="text" value="${esc(d.name)}"></div>
    <div class="f"><label for="ua">${t('author')}</label><input id="ua" type="text" value="${esc(d.author)}" autocomplete="off"><div class="sugg" id="usug"></div></div>
    <div class="f"><span class="lbl">${t('uniRatingL')}</span><div class="box ${canRate?'':'lock'}"><div class="rate" id="urate"></div>
      <div class="hint" id="uhint"></div><div class="lockmsg">${t('uniRateLock')}</div></div></div>
    ${u?`<div class="btns" style="margin-top:14px"><button type="button" class="btn" id="uaddbook">${t('addBookBtn')}</button><button type="button" class="btn" id="uaddsaga">${t('addSagaBtn')}</button></div>`:''}
    ${u?`<div class="warn">${t('delUniWarn',n,uBooks)}</div>`:''}
    <div class="btns">${u?`<button type="button" class="btn del" id="udel">${t('del')}</button>`:''}<button type="button" class="btn" id="ucan">${t('cancel')}</button><button type="button" class="btn main" id="uok">${u?t('save'):t('create')}</button></div>`);
  /* valoración: por defecto el promedio de lo que contiene; si la tocas, queda la tuya hasta que vuelvas al promedio */
  const ushown=()=>d.ratingOverride!=null?d.ratingOverride:(auto||0);
  const uhint=()=>{$('#uhint').innerHTML=d.ratingOverride==null?t('autoHint'):`${t('manual')} <button type="button" class="mini" id="uauto">${t('backAvg')}${auto?' ('+fmt(auto)+')':''}</button>`;
    if($('#uauto'))$('#uauto').onclick=()=>{d.ratingOverride=null;uw.set(auto||0);uhint()}};
  const uw=rateWidget('urate',ushown(),v=>{d.ratingOverride=v>0?v:null;if(!(v>0))uw&&uw.set(auto||0);uhint()});uhint();
  $('#ucan').onclick=closeSheet;
  wireAuthorSug('#un','#ua','#usug',()=>{const m=new Map();(u?uniBooks(u.id):[]).forEach(b=>{if(b.author&&b.author!==t('unknown')&&!m.has(norm(b.author)))m.set(norm(b.author),b.author)});return [...m.values()]});
  if(u){$('#uaddbook').onclick=()=>bookForm(null,{universeId:u.id});$('#uaddsaga').onclick=()=>sagaForm(null,{universeId:u.id,author:u.author});}
  if(u)armDelete($('#udel'),()=>{const sids=new Set(S.sagas.filter(x=>x.universeId===u.id).map(x=>x.id));S.books.filter(b=>sids.has(b.sagaId)||b.universeId===u.id).forEach(b=>(FS.del(b.file),FS.del(b.file2)));purgeBooks(S.books.filter(b=>sids.has(b.sagaId)||b.universeId===u.id).map(b=>b.id));S.books=S.books.filter(b=>!sids.has(b.sagaId)&&b.universeId!==u.id);S.sagas=S.sagas.filter(x=>!sids.has(x.id));S.universes=S.universes.filter(x=>x.id!==u.id);closeSheet();render();toast(t('uniDeleted'))},null,t('delAllSure'));
  $('#uok').onclick=()=>{const nm=$('#un').value.trim();if(!nm){toast(t('missName'));$('#un').focus();return}
    d.name=nm;
    /* Si lo que hay escrito coincide con los autores que se calculan solos, se deja en automático
       y se seguirá actualizando. Si lo cambiaste, se marca como manual y ya no se sobrescribe.
       Vaciar el campo lo devuelve a automático. */
    const typed=$('#ua').value.trim(),auto=u?uniAuthorsAuto(u.id):'';
    d.author=typed||auto||t('unknown');
    d.authorManual=!!typed&&norm(typed)!==norm(auto);
    if(u){Object.assign(uni(u.id),d);closeSheet();render();toast(t('uniUpd'))}
    else{d.id=uid();S.universes.push(d);render(false);bookForm(null,{universeId:d.id,author:d.author})}
  };
}
/* ---- Filtros ---- */
function filterForm(){
  const authors=[...new Set(S.books.map(b=>b.author))].sort(coll.compare);
  const gs=[...new Set([...S.books.flatMap(gsOf),...GENRES])].sort((a,b)=>coll.compare(gname(a),gname(b)));
  let stt=new Set(allSt(ui.status)?[]:ui.status),m=ui.min,sel=new Set(ui.genres),fl=ui.file;
  const states=[['all',t('all')],['unread',t('unread')],['reading',t('readingF')],['read',t('read')],['dropped',t('droppedF')]];
  const stPressed=k=>k==='all'?stt.size===0:stt.has(k);
  openSheet(`${hero(medal(I_FILT),t('filters'),t('filtSub'))}
    <div class="f"><span class="lbl">${t('stateL')}</span><div class="chk fil n5" id="fst">${states.map(([k,x])=>`<button type="button" class="chip" data-k="${k}" aria-pressed="${stPressed(k)}">${x}</button>`).join('')}</div><div class="hint">${t('stateHint')}</div></div>
    <div class="f"><span class="lbl">${t('fileFiltL')}</span><div class="chk fil n4" id="ffile">${[['',t('all')],['with',t('fileWith')],['without',t('fileWithout')],['broken',t('fileBroken')]].map(([k,x])=>`<button type="button" class="chip" data-k="${k}" aria-pressed="${fl===k}">${x}</button>`).join('')}</div></div>
    <div class="f"><span class="lbl">${t('genres')}</span><div class="gchips" id="fgen"></div></div>
    <div class="f"><span class="lbl">${t('minRating')}</span><div class="box"><div class="rate" id="frate"></div></div></div>
    <div class="f"><label for="fa">${t('author')}</label><select id="fa"><option value="">${t('all')}</option>${authors.map(a=>`<option ${ui.author===a?'selected':''} value="${esc(a)}">${esc(a)}</option>`).join('')}</select></div>
    <div class="f"><span class="lbl">${t('readBetweenL')}</span><div class="fpair"><label><small>${t('readFromL')}</small><input id="frfrom" type="date" value="${ui.readFrom?esc(dateInputVal(ui.readFrom)):''}" style="width:100%"></label><label><small>${t('readToL')}</small><input id="frto" type="date" value="${ui.readTo?esc(dateInputVal(ui.readTo)):''}" style="width:100%"></label></div></div>
    <div class="f"><span class="lbl">${t('pagesL')}</span><div class="fpair"><label><small>${t('pagesMinL')}</small><input id="fpgmin" type="number" min="1" step="1" inputmode="numeric" value="${ui.pgMin!=null?ui.pgMin:''}" style="width:100%"></label><label><small>${t('pagesMaxL')}</small><input id="fpgmax" type="number" min="1" step="1" inputmode="numeric" value="${ui.pgMax!=null?ui.pgMax:''}" style="width:100%"></label></div></div>
    <div class="btns"><button type="button" class="btn" id="fclr">${t('clear')}</button><button type="button" class="btn main" id="fok">${t('apply')}</button></div>`);
  rateWidget('frate',m,v=>m=v);
  $('#ffile').onclick=e=>{const x=e.target.closest('[data-k]');if(!x)return;fl=x.dataset.k;$('#ffile').querySelectorAll('[data-k]').forEach(c=>c.setAttribute('aria-pressed',String(c.dataset.k===fl)))};
  $('#fst').onclick=e=>{const x=e.target.closest('[data-k]');if(!x)return;const k=x.dataset.k;
    if(k==='all')stt.clear();else{if(stt.has(k))stt.delete(k);else stt.add(k)}
    $('#fst').querySelectorAll('[data-k]').forEach(c=>c.setAttribute('aria-pressed',String(stPressed(c.dataset.k))))};
  if($('#fgen')){const cnt=new Map();S.books.forEach(b2=>gsOf(b2).forEach(g=>cnt.set(g,(cnt.get(g)||0)+1)));const gi=g=>{const i=GENRES.indexOf(g);return i<0?99:i};const ord=gs.slice().sort((x,y)=>(sel.has(y)-sel.has(x))||(cnt.get(y)-cnt.get(x))||(gi(x)-gi(y))||coll.compare(gname(x),gname(y)));
    genPicker($('#fgen'),ord,g=>sel.has(g),g=>{if(sel.has(g))sel.delete(g);else sel.add(g)})}
  $('#fclr').onclick=()=>{ui.file='';ui.min=0;ui.author='';ui.genres=[];ui.status=['all'];ui.readFrom=null;ui.readTo=null;ui.pgMin=null;ui.pgMax=null;closeSheet();render(false)};
  $('#fok').onclick=()=>{ui.file=fl;ui.min=m;ui.author=$('#fa').value;ui.genres=[...sel];ui.status=stt.size?[...stt]:['all'];
    ui.readFrom=$('#frfrom').value?dateFromInput($('#frfrom').value):null;ui.readTo=$('#frto').value?dateFromInput($('#frto').value):null;
    const pn=x=>{const v=Math.round(Number(x));return v>0&&isFinite(v)?v:null};
    let a=pn($('#fpgmin').value),z=pn($('#fpgmax').value);
    if(a!=null&&z!=null&&a>z){const w=a;a=z;z=w} /* si los pones al revés se corrigen solos */
    ui.pgMin=a;ui.pgMax=z;
    closeSheet();render(false)};
}
/* ---- Sugerencia de autor (Open Library). Sin internet: no hace nada ---- */
const OLC={};
/* lo que devuelve Open Library se guarda recortado: así la misma búsqueda no se repite
   nunca (ni tras cerrar la app) y sigue funcionando sin conexión */
const olSlim=d=>({title:d.title,author_name:(d.author_name||[]).slice(0,3),subject:(d.subject||[]).slice(0,14),cover_i:d.cover_i});
function olSearch(title){
  const q=String(title||'').trim(),nq=norm(q);
  if(nq.length<3)return Promise.resolve([]);
  if(OLC[nq])return OLC[nq];
  const ck='s:'+nq,cv=OLQ.get(ck);
  if(cv!==undefined)return (OLC[nq]=Promise.resolve(cv));
  if(navigator.onLine===false)return Promise.resolve([]);
  const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),6000);
  const pr=(async()=>{
    try{
      const r=await fetch('https://openlibrary.org/search.json?limit=8&fields=title,author_name,subject,cover_i&title='+encodeURIComponent(q),{signal:ctl.signal});
      if(!r.ok)throw 0;
      const j=await r.json(),docs=(j.docs||[]).filter(d=>d.author_name&&d.author_name.length).map(olSlim);
      docs.sort((a,b)=>(norm(b.title).includes(nq)?1:0)-(norm(a.title).includes(nq)?1:0));
      OLQ.set(ck,docs);
      return docs;
    }catch(e){delete OLC[nq];return []}finally{clearTimeout(to)}
  })();
  OLC[nq]=pr;return pr;
}
async function suggestAuthors(title){
  const docs=await olSearch(title),seen=new Set(),out=[];
  for(const d of docs){const a=String(d.author_name[0]).trim();if(a&&!seen.has(norm(a))){seen.add(norm(a));out.push(a)}if(out.length>=4)break}
  return out;
}
/* temas de Open Library (en inglés casi siempre) -> nuestros géneros */
const GMAP=[['fantasy',/fantas|magic|wizard|dragon|fairy|sorcer|brujer|hechic/],['scifi',/science fiction|sci-fi|scifi|ciencia ficci|space opera|aliens|extraterrestr|cyberpunk/],
 ['romance',/romanc|love stor|romantic|amor/],['mystery',/mystery|detective|crime|whodunit|murder|policia|policial|misterio|novela negra/],
 ['thriller',/thriller|suspense|espionage|spy |spies|espionaje/],['horror',/horror|ghost|vampire|zombie|haunted|terror|gothic|g[oó]tic/],
 ['historical',/historical|hist[oó]rica|historic fiction/],['ya',/young adult|juvenile|teen|juvenil|children/],['classic',/classic|cl[aá]sic/],
 ['nonfic',/nonfiction|non-fiction|essays|ensayo|no ficci/],['bio',/biograph|memoir|biograf|autobiograph/],['selfhelp',/self-help|self help|autoayuda|personal development|motivation|desarrollo personal/],
 ['comic',/comic|graphic novel|manga|c[oó]mic|historieta/],['poetry',/poetry|poems|poes[ií]a|poemas/],['adventure',/adventure|aventura/],
 ['dystopia',/dystopi|distop/],['action',/\baction\b|acci[oó]n/],['drama',/\bdrama\b|\bplays\b/]];
function genresFromSubjects(subs){
  const sc=new Map();
  (subs||[]).forEach(x=>{const t2=String(x&&x.name||x).toLowerCase();GMAP.forEach(([g,re])=>{if(re.test(t2))sc.set(g,(sc.get(g)||0)+1)})});
  return [...sc.entries()].sort((a,b)=>b[1]-a[1]).map(x=>x[0]).slice(0,5);
}
async function suggestGenres(title){
  const docs=await olSearch(title),nq=norm(title);
  let pick=docs.filter(d=>norm(d.title).includes(nq)||nq.includes(norm(d.title))).slice(0,3);
  if(!pick.length)pick=docs.slice(0,2);
  return genresFromSubjects(pick.flatMap(d=>d.subject||[]));
}

/* ---- portadas propuestas (solo con internet; nunca bloquean: cada llamada tiene su tiempo límite) ---- */
async function olCoverIds(title,author){
  const docs=await olSearch(title),nq=norm(title),na=norm(author||'');
  const sc=d=>(norm(d.title)===nq?4:norm(d.title).includes(nq)||nq.includes(norm(d.title))?2:0)+(na&&d.author_name.some(a=>norm(a).includes(na)||na.includes(norm(a)))?3:0);
  const out=[];
  docs.filter(d=>d.cover_i).sort((a,b)=>sc(b)-sc(a)).forEach(d=>{if(!out.includes(d.cover_i))out.push(d.cover_i)});
  return out.slice(0,8);
}
const OLI={};
/* ¿hay internet de verdad? (el aviso del teléfono dice "conectado" también con wifi sin salida): una prueba pequeña
   con tiempo límite, que se recuerda unos segundos para no repetirla */
const NET={ok:null,t:0,p:null};
function netOk(){
  if(navigator.onLine===false){NET.ok=false;NET.t=Date.now();return Promise.resolve(false)}
  if(NET.p)return NET.p;
  if(NET.ok!==null&&Date.now()-NET.t<(NET.ok?45000:8000))return Promise.resolve(NET.ok);
  const ac=typeof AbortController==='function'?new AbortController():null,tm=setTimeout(()=>{try{ac&&ac.abort()}catch(e){}},3000);
  NET.p=fetch('https://openlibrary.org/static/images/openlibrary-logo-tighter.svg',{mode:'no-cors',cache:'no-store',signal:ac?ac.signal:undefined}).then(()=>true,()=>false).then(ok=>{clearTimeout(tm);NET.ok=ok;NET.t=Date.now();NET.p=null;return ok});
  return NET.p;
}
addEventListener('online',()=>{NET.ok=null});addEventListener('offline',()=>{NET.ok=false;NET.t=Date.now()});
async function olCoverImg(id){
  if(OLI[id])return OLI[id];
  if(navigator.onLine===false)throw 0;
  const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),9000);
  try{
    const r=await fetch('https://covers.openlibrary.org/b/id/'+id+'-M.jpg?default=false',{signal:ctl.signal});
    if(!r.ok)throw 0;
    const bl=await r.blob();if(bl.size<1500)throw 0;
    const u=URL.createObjectURL(bl);
    try{return OLI[id]=await shrink(u)}finally{URL.revokeObjectURL(u)}
  }finally{clearTimeout(to)}
}
const CV_X='<path d="M6 6l12 12M18 6L6 18"/>',CV_DL='<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',CV_FILE='<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',CV_RE='<path d="M20 11a8 8 0 1 0-2.2 5.7M20 4v7h-7"/>';
/* compara dos portadas por su aspecto (miniatura 16x24 en grises): true si son la misma imagen */
async function sameCover(a,b){
  const load=u=>new Promise((ok,ko)=>{const im=new Image();im.onload=()=>ok(im);im.onerror=ko;im.src=u});
  const px=im=>{const c=document.createElement('canvas');c.width=16;c.height=24;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,16,24);const d=x.getImageData(0,0,16,24).data,o=[];for(let i=0;i<d.length;i+=4)o.push(d[i]*.3+d[i+1]*.59+d[i+2]*.11);return o};
  const [A,B]=await Promise.all([load(a).then(px),load(b).then(px)]);
  let s=0;for(let i=0;i<A.length;i++)s+=Math.abs(A[i]-B[i]);
  return s/A.length<14;
}
function closeCovView(){const v=$('#covv');if(v){v.classList.remove('on');setTimeout(()=>v.remove(),160)}}
/* portada a pantalla completa: guardar en Descargas y (con internet) buscar otra */
function covView(src,title,other,useFile){
  closeCovView();
  const ic=d=>`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const v=document.createElement('div');v.id='covv';v.className='covv';
  v.innerHTML=`<img alt="" src="${src}"><div class="covvb"><button type="button" data-c="x" aria-label="X">${ic(CV_X)}</button><button type="button" data-c="dl" aria-label="${t('covSave')}">${ic(CV_DL)}</button>${other?`<button type="button" data-c="re" aria-label="${t('covOther')}" hidden>${ic(CV_RE)}</button>`:''}${useFile?`<button type="button" data-c="file" aria-label="${t('covFile')}">${ic(CV_FILE)}</button>`:''}</div>`;
  const reB=v.querySelector('[data-c=re]');if(reB)netOk().then(ok=>{if(ok&&v.isConnected)reB.hidden=false});
  const t0=performance.now();let cur=src,busy=false;
  v.onclick=async e=>{
    if(performance.now()-t0<400)return;
    const b=e.target.closest('[data-c]'),k=b&&b.dataset.c;
    if(k==='dl'){
      try{
        const data=cur.split(',')[1]||'',name=(String(title||'portada').replace(/[\\/:*?"<>|]+/g,' ').trim().slice(0,60)||'portada')+'.jpg',FO=CAP&&CAP.FileOpener;
        if(FO&&FO.saveDownload)await FO.saveDownload({name,data,mime:'image/jpeg'});
        else{const a=document.createElement('a');a.href=cur;a.download=name;document.body.appendChild(a);a.click();a.remove()}
        toast(t('covSaved'));
      }catch(err){toast(t('covBad'))}
      return;
    }
    if(k==='file'){const n=useFile&&await useFile();if(n){cur=n;v.querySelector('img').src=n;b.remove()}return}
    if(k==='re'){
      if(busy)return;busy=true;b.classList.add('spin');
      try{const n=await other();if(n&&$('#covv')===v){cur=n;v.querySelector('img').src=n}else if(!n)toast(t('covNone'))}catch(err){toast(t('covNone'))}
      busy=false;b.classList.remove('spin');return;
    }
    closeCovView();
  };
  document.body.appendChild(v);requestAnimationFrame(()=>v.classList.add('on'));
}
/* sugerencia de autor para sagas y universos (primero los autores que ya tienes ahí, luego Open Library) */
function wireAuthorSug(nId,aId,sId,local){
  const sug=$(sId);if(!sug||!$(nId)||!$(aId))return;
  let q=0,tm=0;const hide=()=>{sug.classList.remove('on');sug.innerHTML=''};
  const empty=()=>{const v=$(aId).value.trim();return !v||v===t('unknown')};
  const ask=()=>{
    const mine=++q;clearTimeout(tm);
    if(!empty()){hide();return}
    tm=setTimeout(async()=>{
      if(!$(nId)||!$(aId))return;
      const r=local?local().slice(0,4):[];
      const nm=$(nId).value;
      if(navigator.onLine!==false&&nm.trim().length>=3){try{(await suggestAuthors(nm)).forEach(a=>{if(!r.some(x=>norm(x)===norm(a)))r.push(a)})}catch(e){}}
      if(mine!==q||!$(aId)||!empty())return;
      if(!r.length){hide();return}
      sug.innerHTML=`<span>${t('suggAuthor')}</span>`+r.slice(0,4).map(a=>`<button type="button" data-s="${esc(a)}">${esc(a)}</button>`).join('');
      sug.classList.add('on');
    },650);
  };
  sug.onclick=e=>{const x=e.target.closest('[data-s]');if(!x)return;const el=$(aId);el.value=x.dataset.s;el.classList.remove('filled');void el.offsetWidth;el.classList.add('filled');hide()};
  $(nId).addEventListener('input',ask);$(aId).addEventListener('input',ask);ask();
}
/* ISBN -> datos del libro (solo con internet) */
const parseSeries=raw=>{ /* "Harry Potter #1" -> {name:'Harry Potter', order:1} */
  if(!raw)return null;const s=String(Array.isArray(raw)?raw[0]:raw).trim();if(!s)return null;
  const m=/^(.*?)[,#]?\s*#?\s*(\d+(?:\.\d+)?)$/.exec(s);
  return m&&m[1].trim()?{name:m[1].trim(),order:parseFloat(m[2])}:{name:s};
};
/* Muchos .epub/.pdf no traen la serie en sus metadatos (solo la traen si se etiquetó con Calibre).
   Si el título y el autor sí se leyeron bien del archivo, buscamos la serie en Open Library por título. */
async function lookupSeriesByTitle(title,author){
  if(!title)return null;
  const ck='se:'+norm(title)+'|'+norm(author||''),cv=OLQ.get(ck);
  if(cv!==undefined)return cv;
  if(navigator.onLine===false)return null;
  const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),6000);
  try{
    const r=await fetch('https://openlibrary.org/search.json?limit=5&fields=title,author_name,series&title='+encodeURIComponent(title),{signal:ctl.signal});
    if(!r.ok)return null;
    const j=await r.json(),docs=j.docs||[],nt=norm(title),na=norm(author||'');
    let d=docs.find(x=>norm(x.title)===nt&&(!na||(x.author_name||[]).some(a=>norm(a)===na)));
    if(!d&&!na)d=docs.find(x=>norm(x.title)===nt);
    const out=d?parseSeries(d.series):null;
    OLQ.set(ck,out);
    return out;
  }catch(e){return null}finally{clearTimeout(to)}
}
/* ---------- páginas ---------- */
/* Los .epub no traen el número de páginas impresas (no existe ese campo en el estándar), así que
   se consulta Open Library. number_of_pages_median es la mediana entre todas las ediciones, que es
   lo más cercano a "la edición impresa normal" y no depende de la edición concreta que tengas. */
/* El título del epub suele traer cosas que no están en las bases de datos: subtítulo, la serie entre paréntesis,
   "(Spanish Edition)"… Se comparan sin eso, y sin artículos iniciales, para que "El nombre del viento" y
   "El nombre del viento: Crónica del asesino de reyes 1" cuenten como el mismo libro. */
const coreTitle=t=>norm(t).replace(/&/g,' and ').replace(/[\(\[][^\)\]]*[\)\]]/g,' ').split(/\s[:\-–—]\s|:/)[0].replace(/^(the|a|an|el|la|los|las|un|una)\s+/,'').replace(/['’‘`´]/g,'').replace(/[^a-z0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
const titleOk=(a,b)=>{const x=coreTitle(a),y=coreTitle(b);if(!x||!y)return false;return x===y||(Math.min(x.length,y.length)>=8&&(x.startsWith(y)||y.startsWith(x)))};
const RN={i:1,ii:2,iii:3,iv:4,v:5,vi:6,vii:7,viii:8,ix:9,x:10};
/* número de tomo de un título ("Volume II", "Vol. 3", "Libro 2", "… III"), o 0 si no trae */
const volOf=t=>{const n=norm(t).replace(/[^a-z0-9]+/g,' ');
  const m=/\b(?:volume|vol|book|libro|tomo|part|parte)\s+(\d+|[ivx]+)\b/.exec(n)||/\b([ivx]{1,4}|\d{1,2})\s*$/.exec(n);
  if(!m)return 0;const v=m[1];return /^\d+$/.test(v)?+v:(RN[v]||0)};
/* si los dos títulos traen tomo, deben ser el mismo */
const volOk=(a,b)=>{const x=volOf(a),y=volOf(b);return !x||!y||x===y};
/* Coincidencia flexible de títulos, SOLO para candidatos cuyo autor ya coincide: la misma obra suele tener varios
   títulos ("The Tuesday Night Club" = "The Tuesday Club Murders" = "The Thirteen Problems"). Se comparan las palabras
   que importan; si comparten casi todas las del título más corto, es el mismo libro. */
const STOPW=new Set('the a an of and el la los las un una de del y en le les der die das'.split(' '));
const wtoks=t=>norm(t).replace(/[\(\[][^\)\]]*[\)\]]/g,' ').replace(/['’‘`´]/g,'').replace(/[^a-z0-9 ]+/g,' ').split(' ').filter(x=>x.length>=3&&!STOPW.has(x));
/* palabras «iguales» aunque tengan una errata (Nigth/Night), les falte la plural (club/clubs) o una letra */
const lev=(a,b)=>{const m=a.length,n=b.length;let p=Array.from({length:n+1},(_,j)=>j);
  for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[n]};
const tokEq=(x,y)=>{if(x===y)return true;const m=Math.max(x.length,y.length);if(m<4||Math.abs(x.length-y.length)>2)return false;
  if(Math.min(x.length,y.length)>=4&&(x.startsWith(y)||y.startsWith(x))&&m-Math.min(x.length,y.length)<=2)return true;
  if(x.length===y.length){let i=0;while(i<x.length&&x[i]===y[i])i++;if(i<x.length-1&&x[i]===y[i+1]&&x[i+1]===y[i]&&x.slice(i+2)===y.slice(i+2))return true}   /* letras cambiadas de sitio: Nigth/Night */
  return lev(x,y)<=(m>=9?2:1)};
const titleLoose=(a,b)=>{
  if(titleOk(a,b)&&volOk(a,b))return true;
  if(!volOk(a,b))return false;
  const A=[...new Set(wtoks(a))],B=[...new Set(wtoks(b))];if(!A.length||!B.length)return false;
  const sh=A.filter(x=>B.some(y=>tokEq(x,y))).length,m=Math.min(A.length,B.length);
  return m>=2?(sh>=2&&sh/m>=.66):(sh===1&&A.length===B.length);
};
const authorOk=(list,author,hasA)=>!hasA||(list||[]).some(a=>aSim(a,author));
const medianOf=a=>{const v=a.slice().sort((x,y)=>x-y);return v[v.length>>1]};
/* devuelve {ok:boolean (¿respondió el servicio?), docs:[...]} */
async function getJson(url,ms,tries){
  if(navigator.onLine===false)return null;
  /* los servicios gratuitos contestan 429/5xx cuando se les pregunta mucho seguido: se reintenta con espera */
  const T=tries||3;
  for(let k=0;k<T;k++){
    const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),ms||8000);
    try{const r=await fetch(url,{signal:ctl.signal});if(r.ok)return await r.json();if(r.status!==429&&r.status<500)return null}catch(e){}finally{clearTimeout(to)}
    if(k<T-1)await new Promise(r=>setTimeout(r,900*(k+1)));
  }
  return null;
}
/* título para PREGUNTAR a las bases de datos: sin paréntesis ni subtítulo, y con el apóstrofo normal (’ -> ') */
const queryTitle=t=>String(t||'').replace(/[’‘`´]/g,"'").replace(/\s*&\s*/g,' and ').replace(/[¿¡!?;,.…]+(\s|$)/g,'$1').replace(/[\(\[][^\)\]]*[\)\]]/g,' ').split(/\s[:\-–—]\s|:/)[0].replace(/\s+/g,' ').trim();
/* menos de 40 páginas casi siempre es un dato de muestra o de otro libro con el mismo título: mejor sin dato que uno falso */
const okPg=x=>{const n=Math.round(Number(x));return n>=40&&isFinite(n)?n:0};
/* Devuelve páginas (número), null = los servicios respondieron y no hay dato, undefined = fallo de red */
async function lookupPages(title,author){
  if(navigator.onLine===false||!title)return undefined;
  const hasA=!!author&&norm(author)!==norm(t('unknown'));
  const a1=hasA?String(author).split(/;|&|\/|,(?=\s*\S+\s+\S)| y | and /)[0].trim():'';
  const tq=queryTitle(title)||title;
  let answered=false;
  /* 1) Open Library: primero título+autor y, si no sale, solo título (el autor se comprueba después, con tolerancia) */
  const tOk=(x)=>[x.title].concat(x.alternative_title||[]).some(tt=>titleOk(tt,title)&&volOk(tt,title));
  const ol=async u=>{const j=await getJson(u);if(!j)return 0;answered=true;
    const ns=[],keys=[];(j.docs||[]).forEach(x=>{if(!(tOk(x)&&(!hasA||(x.author_name||[]).some(a=>aSim(a,author)))))return;
      const n=okPg(x.number_of_pages_median);if(n)ns.push(n);else if(x.key&&keys.length<3)keys.push(x.key)});
    if(ns.length)return medianOf(ns);
    /* muchas obras no traen la mediana en la búsqueda, pero sus ediciones sí traen páginas */
    for(const k of keys){
      const e=await getJson('https://openlibrary.org'+k+'/editions.json?limit=40',7000,1);
      const v=e&&(e.entries||[]).map(y=>okPg(y.number_of_pages)).filter(Boolean);
      if(v&&v.length)return medianOf(v)}
    return 0};
  const F='&fields=key,title,alternative_title,author_name,number_of_pages_median&limit=20';
  /* con tomo ("Volume II") se pregunta primero por el título completo, que es como lo conoce la base de datos */
  let n=0;
  if(volOf(title)&&title!==tq)n=await ol('https://openlibrary.org/search.json?title='+encodeURIComponent(String(title).replace(/[’‘`´]/g,"'"))+(a1?'&author='+encodeURIComponent(a1):'')+F);
  if(!n)n=await ol('https://openlibrary.org/search.json?title='+encodeURIComponent(tq)+(a1?'&author='+encodeURIComponent(a1):'')+F);
  if(!n&&a1)n=await ol('https://openlibrary.org/search.json?title='+encodeURIComponent(tq)+F);
  /* búsqueda libre (q=): más tolerante cuando el campo título falla */
  if(!n)n=await ol('https://openlibrary.org/search.json?q='+encodeURIComponent(tq+(a1?' '+a1:''))+F);
  if(n)return n;
  /* 1b) todas las obras del autor (una sola consulta por autor, que se guarda): encuentra el libro aunque en la base de datos
     tenga otro título o el tuyo tenga alguna errata */
  if(hasA){const ow=await olAuthorWorks(a1,title,author);if(ow&&ow.pages)return ow.pages;if(ow)answered=true}
  /* 2) Google Books: más cobertura en ediciones en español; pageCount de cada edición, se toma la mediana */
  const G='https://www.googleapis.com/books/v1/volumes?printType=books&maxResults=20&fields=items(volumeInfo(title,authors,pageCount))&q=';
  let gi=0;
  for(const q of ['intitle:'+tq+(a1?' inauthor:'+a1:''),(title+' '+a1).replace(/[’‘`´]/g,"'"),tq+(a1?' '+a1:'')]){
    const j=await getJson(G+encodeURIComponent(q),8000,gi++?1:2);
    if(!j)continue;answered=true;
    const ns=[];(j.items||[]).forEach(it=>{const v=it.volumeInfo||{},c=okPg(v.pageCount);if(c&&titleOk(v.title,title)&&volOk(v.title,title)&&(!hasA||(v.authors||[]).some(a=>aSim(a,author))))ns.push(c)});
    if(ns.length)return medianOf(ns)}
  /* 3) Wikidata: dato de una edición concreta, solo si el libro (título y autor) coincide */
  const w=await wikidataPages(tq,a1,title,hasA);
  if(w===undefined&&!answered)return undefined;
  if(w)return w;
  /* 4) más sitios, con coincidencia flexible de título (pero el autor tiene que coincidir): todas las obras del autor en
     Open Library, Google Books por autor y la ficha del libro en Wikipedia (donde sale con su otro título) */
  if(hasA){const gl=await googleLoose(a1,title,author);if(gl&&gl.pages)return gl.pages;if(gl)answered=true}
  const wk=await wikiBook(title,author,hasA,true);if(wk&&wk.pages)return wk.pages;if(wk)answered=true;
  if(/[áéíóúñ¿¡]|\b(el|la|los|las|de|del|un|una|y)\b/i.test(title)){const we=await wikiBook(title,author,hasA,true,'es');if(we&&we.pages)return we.pages;if(we)answered=true}
  return answered?null:undefined;
}
/* todas las obras del autor en Open Library; se queda con la que se parece al título. Devuelve {pages,cover} o null (sin red) */
async function olAuthorWorks(a1,title,author){
  const ck='aw:'+norm(a1);let docs=OLQ.get(ck);
  if(docs===undefined){
    const j=await getJson('https://openlibrary.org/search.json?author='+encodeURIComponent(a1)+'&limit=100&fields=key,title,alternative_title,author_name,number_of_pages_median,cover_i',9000,2);
    if(!j)return null;
    docs=(j.docs||[]).map(x=>({key:x.key,title:x.title,alternative_title:(x.alternative_title||[]).slice(0,6),author_name:(x.author_name||[]).slice(0,3),number_of_pages_median:x.number_of_pages_median,cover_i:x.cover_i}));
    OLQ.set(ck,docs);
  }
  const out={pages:0,cover:0};
  for(const x of docs){
    if(!authorOk(x.author_name,author,true))continue;
    if(![x.title].concat(x.alternative_title||[]).some(tt=>titleLoose(tt,title)))continue;
    if(!out.cover&&x.cover_i)out.cover=x.cover_i;
    let n=okPg(x.number_of_pages_median);
    if(!n&&x.key){const e=await getJson('https://openlibrary.org'+x.key+'/editions.json?limit=40',7000,1);const v=e&&(e.entries||[]).map(y=>okPg(y.number_of_pages)).filter(Boolean);if(v&&v.length)n=medianOf(v)}
    if(n&&!out.pages)out.pages=n;
    if(out.pages&&out.cover)break;
  }
  return out;
}
/* Google Books por autor y palabras del título (sin exigir el título exacto) */
async function googleLoose(a1,title,author){
  const words=wtoks(title).slice(0,4).join(' ');
  const j=await getJson('https://www.googleapis.com/books/v1/volumes?printType=books&maxResults=20&fields=items(volumeInfo(title,authors,pageCount,imageLinks))&q='+encodeURIComponent(words+' inauthor:'+a1),8000,2);
  if(!j)return null;
  const ns=[];let cover='';
  for(const it of (j.items||[])){const v=it.volumeInfo||{};
    if(!authorOk(v.authors,author,true)||!titleLoose(v.title,title))continue;
    const c=okPg(v.pageCount);if(c)ns.push(c);
    const l=v.imageLinks&&(v.imageLinks.thumbnail||v.imageLinks.smallThumbnail);if(l&&!cover)cover=l.replace(/^http:/,'https:').replace(/&edge=curl/,'').replace(/zoom=\d/,'zoom=1')}
  return {pages:ns.length?medianOf(ns):0,cover};
}
/* Wikipedia: busca la ficha del libro (aunque se llame distinto), comprueba que habla de ese autor y de ese título,
   y saca de ella el número de páginas de la ficha y la imagen de portada */
async function wikiBook(title,author,hasA,wantPages,lang){
  lang=lang||'en';
  const last=hasA?wtoks(author).pop():'';
  const q=encodeURIComponent((queryTitle(title)||title)+' '+(hasA?author:'')+' book novel');
  const j=await getJson('https://'+lang+'.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=4&gsrsearch='+q+'&prop=extracts|pageimages&exintro=1&explaintext=1&exlimit=4&exchars=900&piprop=thumbnail&pithumbsize=420',8000,1);
  if(!j)return null;
  const out={pages:0,cover:'',page:''},T=[...new Set(wtoks(title))];
  const pgs=Object.values((j.query&&j.query.pages)||{}).sort((a,b)=>(a.index||9)-(b.index||9));
  for(const pg of pgs){
    const ex=norm(pg.extract||''),tt=pg.title||'';
    if(last&&!ex.includes(last))continue;
    const inEx=T.length?T.filter(x=>ex.includes(x)).length/T.length:0;
    if(!(titleLoose(tt,title)||inEx>=.99))continue;
    out.page=tt;if(pg.thumbnail&&pg.thumbnail.source)out.cover=pg.thumbnail.source;
    if(wantPages){
      const w=await getJson('https://'+lang+'.wikipedia.org/w/api.php?action=parse&format=json&origin=*&prop=wikitext&section=0&redirects=1&page='+encodeURIComponent(tt),8000,1);
      const wt=w&&w.parse&&w.parse.wikitext&&(w.parse.wikitext['*']||w.parse.wikitext)||'';
      const m=/\|\s*(?:pages|p[aá]ginas|paginas)\s*=\s*\[?\[?\s*(\d{2,4})/i.exec(String(wt));
      if(m)out.pages=okPg(m[1]);
    }
    break;
  }
  return out;
}
async function wikidataPages(tq,a1,title,hasA){
  const W='https://www.wikidata.org/w/api.php?format=json&origin=*&';
  const s=await getJson(W+'action=wbsearchentities&type=item&language=en&limit=10&search='+encodeURIComponent(tq),6000,1);
  if(!s)return undefined;
  const ids=(s.search||[]).map(x=>x.id).filter(Boolean);
  if(!ids.length)return 0;
  const e=await getJson(W+'action=wbgetentities&props=claims|labels|aliases|descriptions&languages=en&ids='+ids.join('|'),6000,1);
  if(!e||!e.entities)return undefined;
  const last=hasA?norm(a1).split(/\s+/).filter(x=>x.length>2).pop():'';
  const vals=[];
  Object.values(e.entities).forEach(it=>{
    const lb=it.labels&&it.labels.en&&it.labels.en.value,als=((it.aliases&&it.aliases.en)||[]).map(z=>z.value);if(!lb||![lb].concat(als).some(z=>titleOk(z,title)&&volOk(z,title)))return;
    const ds=norm(it.descriptions&&it.descriptions.en&&it.descriptions.en.value);
    if(last&&!ds.includes(last))return;
    const c=it.claims&&it.claims.P1104;if(!c)return;
    c.forEach(cl=>{const v=cl.mainsnak&&cl.mainsnak.datavalue&&cl.mainsnak.datavalue.value;const n=okPg(v&&v.amount);if(n)vals.push(n)});
  });
  if(!vals.length)return 0;
  /* nada de promedios: el valor que más se repite; si todos son distintos, el primero que devolvió Wikidata */
  const cnt=new Map();vals.forEach(v=>cnt.set(v,(cnt.get(v)||0)+1));
  return [...cnt.entries()].sort((a,b)=>b[1]-a[1])[0][0];
}
/* Varios ISBN en una sola petición: Open Library acepta una lista de bibkeys y devuelve
   las páginas de cada edición. Devuelve un Map isbn -> páginas (solo los que trajeron dato). */
async function lookupPagesByIsbns(isbns){
  const list=[...new Set((isbns||[]).filter(Boolean))];
  if(!list.length)return new Map();
  if(navigator.onLine===false)return null;
  const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),15000);
  try{
    const r=await fetch('https://openlibrary.org/api/books?format=json&jscmd=data&bibkeys='+list.map(x=>'ISBN:'+encodeURIComponent(x)).join(','),{signal:ctl.signal});
    if(!r.ok)return null;
    const j=await r.json(),out=new Map();
    list.forEach(x=>{const e=j['ISBN:'+x];const n=Math.round(Number(e&&e.number_of_pages));if(n>=40&&isFinite(n))out.set(x,n)});
    return out;
  }catch(e){return null}finally{clearTimeout(to)}
}
/* libros a los que les falta el dato y que todavía no se han intentado buscar (esto NO usa red) */
const pagesMissing=retry=>S.books.filter(b=>b.title&&!b.pages&&(retry||!b.pagesNo));
/* busca las páginas de UN libro en segundo plano, sin bloquear nada (al guardar un libro nuevo) */
async function fillPagesFor(id){
  const b0=book(id);if(!b0||b0.pages||b0.pagesNo)return;
  /* si el libro trae ISBN se pregunta por él, que es más fiable que buscar por título */
  let n=b0.isbn?(await lookupPagesByIsbns([b0.isbn]))?.get(b0.isbn):0;
  if(!n)n=await lookupPages(b0.title,b0.author);
  const b=book(id);if(!b||b.pages)return;
  /* sin conexión o con error de red NO se marca: se volverá a intentar más adelante */
  if(n)b.pages=n;else if(n===null)b.pagesNo=true;
  save();
}
/* Modal de relleno en lote.
   El conteo de arriba es LOCAL (no gasta red): si da 0, la modal ni se crea, así que no puede
   salir "por error" cuando ya están todos rellenados. La red solo se usa al pulsar Rellenar. */
const I_PG='<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z"/></svg>';
function pagesForm(manual){
  /* al pulsarlo a mano también se reintentan los que antes no dieron resultado (internet lento o sin dato) */
  const miss=pagesMissing(!!manual);
  if(!miss.length){if(manual)toast(t('pgNone'));return}
  if(navigator.onLine===false){if(manual)toast(t('pgOffline'));return}
  if(!manual&&slowNet())return;   /* con la red muy lenta no se ofrece sola: se busca cuando tú quieras */
  openSheet(mini(I_PG,t('pgT'),t('pgAsk',miss.length),'pgtx',`<div class="wvbar"><i id="mbar"></i></div>
    <div class="btns mbtns"><button type="button" class="btn" id="pgno">${t('pgLater')}</button><button type="button" class="btn main" id="pgyes">${t('pgGo')}</button></div>`));
  $('#pgno').onclick=()=>{if(!manual){CFG.pgSkip=true;saveCfg()}closeSheet()};
  $('#pgyes').onclick=()=>keepRun(t('pgT'),async()=>{
    let stop=false,found=0;
    const tx=$('#pgtx'),btns=$('#sheet').querySelector('.btns');
    btns.innerHTML=`<button type="button" class="btn" id="pgstop">${t('pgStop')}</button>`;
    $('#pgstop').onclick=()=>{stop=true};const mb=$('#sheet .wvbar');if(mb)mb.classList.add('on');
    /* Los que tienen ISBN se resuelven en bloques de 50 con UNA sola petición cada bloque,
       que es muchísimo más barato que preguntar por título libro a libro. */
    const conIsbn=miss.filter(b=>b.isbn),sinIsbn=miss.filter(b=>!b.isbn);
    let done=0;
    for(let i=0;i<conIsbn.length&&!stop;i+=50){
      const lote=conIsbn.slice(i,i+50);
      if(tx)mprog(tx,Math.min(done+1,miss.length),miss.length);
      const mapa=await lookupPagesByIsbns(lote.map(b=>b.isbn));
      lote.forEach(x=>{const b=book(x.id);if(!b||b.pages)return;
        const n=mapa&&mapa.get(b.isbn);
        if(n){b.pages=n;found++}else sinIsbn.push(b)});   /* esa edición no trae páginas (o falló la red): se prueba por título */
      done+=lote.length;
      if(i+50<conIsbn.length&&!stop)await new Promise(r=>setTimeout(r,120));
    }
    /* los que no tienen ISBN siguen buscándose por título, uno a uno */
    const again=[];
    for(let i=0;i<sinIsbn.length&&!stop;i++){
      if(tx)mprog(tx,Math.min(done+1,miss.length),miss.length);
      const b=book(sinIsbn[i].id);done++;if(!b||b.pages)continue;
      const n=await lookupPages(b.title,b.author);
      if(n){b.pages=n;found++}else if(n===null)b.pagesNo=true;else again.push(b.id);   /* undefined = fallo de red: no se marca */
      /* pequeña pausa para no castigar una API gratuita con cientos de peticiones seguidas */
      if(i<sinIsbn.length-1&&!stop)await new Promise(r=>setTimeout(r,300));
    }
    /* los que fallaron por red/saturación se reintentan una vez, más despacio */
    if(again.length&&!stop)await new Promise(r=>setTimeout(r,3000));
    for(let i=0;i<again.length&&!stop;i++){
      if(tx)mprog(tx,Math.min(miss.length-again.length+i+1,miss.length),miss.length);
      const b=book(again[i]);if(!b||b.pages)continue;
      const n=await lookupPages(b.title,b.author);
      if(n){b.pages=n;found++}else if(n===null)b.pagesNo=true;
      if(i<again.length-1&&!stop)await new Promise(r=>setTimeout(r,700));
    }
    CFG.pgSkip=false;saveCfg();
    save();render();
    /* solo si lo pediste tú a mano: lista de los que siguen sin páginas, para escribirlas */
    const left=manual&&!stop?miss.map(x=>book(x.id)).filter(x=>x&&!x.pages):[];
    keepMsg=t('pgDone',found);
    if(left.length){pagesMissingList(left);toast(t('pgDone',found))}
    else{closeSheet();toast(t('pgDone',found))}
  });
}
/* ---- rellenar portadas que faltan (a mano, desde Ajustes) ---- */
const coversMissing=()=>S.books.filter(b=>b.title&&!b.cover);
/* devuelve una portada (dataURL), null = Open Library no la tiene, undefined = falló la red */
async function lookupCover(b){
  if(navigator.onLine===false)return undefined;
  let fail=false;
  const isbn=String(b.isbn||'').replace(/[^0-9Xx]/g,'');
  if(isbn.length>=10){
    const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),9000);
    try{
      const r=await fetch('https://covers.openlibrary.org/b/isbn/'+isbn+'-M.jpg?default=false',{signal:ctl.signal});
      if(r.ok){const bl=await r.blob();if(bl.size>=1500){const u=URL.createObjectURL(bl);try{return await shrink(u)}finally{URL.revokeObjectURL(u)}}}
      else if(r.status>=500)fail=true;
    }catch(e){fail=true}finally{clearTimeout(to)}
  }
  /* por título y autor: solo se acepta si el título coincide, para no poner la portada de otro libro */
  try{
    const docs=await olSearch(b.title),nq=norm(b.title),na=norm(b.author||'');
    const ok=docs.filter(d=>d.cover_i&&(norm(d.title)===nq||norm(d.title).includes(nq)||nq.includes(norm(d.title)))&&(!na||d.author_name.some(a=>norm(a).includes(na)||na.includes(norm(a)))));
    for(const d of ok.slice(0,3)){try{return await olCoverImg(d.cover_i)}catch(e){fail=true}}
  }catch(e){fail=true}
  /* otras webs de libros (solo en la app instalada, que puede descargar sus imágenes): Google Books y, con ISBN, Amazon */
  if(CAP){
    const g=await googleCover(b,isbn);
    if(g)return g;
    if(g===undefined)fail=true;
    const i10=isbn10(isbn);
    if(i10){const am=await nativeImg('https://images-na.ssl-images-amazon.com/images/P/'+i10+'.01.LZZZZZZZ.jpg');if(am)return am}
  }
  /* más sitios, con coincidencia flexible de título (el autor tiene que coincidir): obras del autor en Open Library,
     Google Books por autor, Apple Books y la ficha del libro en Wikipedia */
  const hasA=!!b.author&&norm(b.author)!==norm(t('unknown')),a1=hasA?String(b.author).split(/;|&|\/|,(?=\s*\S+\s+\S)| y | and /)[0].trim():'';
  const fetchImg=async u=>{if(!u)return null;
    try{const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),9000);try{const r=await fetch(u,{signal:ctl.signal});if(r.ok){const bl=await r.blob();if(bl.size>=1500){const o=URL.createObjectURL(bl);try{return await shrink(o)}finally{URL.revokeObjectURL(o)}}}}finally{clearTimeout(to)}}catch(e){}
    return CAP?await nativeImg(u):null};
  if(hasA){
    try{const ow=await olAuthorWorks(a1,b.title,b.author);if(ow===null)fail=true;else if(ow.cover){try{return await olCoverImg(ow.cover)}catch(e){fail=true}}}catch(e){fail=true}
    try{const gl=await googleLoose(a1,b.title,b.author);if(gl===null)fail=true;else if(gl.cover){const im=await fetchImg(gl.cover);if(im)return im}}catch(e){fail=true}
    try{
      const it=await getJson('https://itunes.apple.com/search?media=ebook&entity=ebook&limit=10&term='+encodeURIComponent(queryTitle(b.title)+' '+a1),8000,1);
      if(it)for(const r of (it.results||[])){
        if(!titleLoose(r.trackName,b.title)||!aSim(r.artistName||'',b.author))continue;
        const u=String(r.artworkUrl100||r.artworkUrl60||'').replace(/\/\d+x\d+(bb)?\.(jpg|png)$/,'/400x600bb.jpg'),im=await fetchImg(u);if(im)return im}
    }catch(e){}
  }
  try{const wk=await wikiBook(b.title,b.author,hasA,false);if(wk&&wk.cover){const im=await fetchImg(wk.cover);if(im)return im}}catch(e){}
  if(/[áéíóúñ¿¡]|\b(el|la|los|las|de|del|un|una|y)\b/i.test(b.title||'')){try{const we=await wikiBook(b.title,b.author,hasA,false,'es');if(we&&we.cover){const im=await fetchImg(we.cover);if(im)return im}}catch(e){}}
  if(fail)return undefined;
  return (await netOk())?null:undefined;
}
/* descarga una portada con el plugin nativo (sin CORS) y la reduce; null si no hay o es un marcador vacío */
async function nativeImg(url){
  const fo=CAP?updPlugin():null;if(!fo||!fo.fetchImage)return null;
  try{
    const r=await fo.fetchImage({url});
    if(!r||!r.data||r.data.length<2000)return null;      /* menos de ~1,5 KB: es el "sin imagen" de la tienda */
    return await shrink('data:'+(r.mime||'image/jpeg')+';base64,'+r.data);
  }catch(e){return null}
}
const isbn10=i=>{i=String(i||'').replace(/[^0-9Xx]/g,'');if(i.length===10)return i.toUpperCase();
  if(i.length===13&&i.startsWith('978')){const b=i.slice(3,12);let s=0;for(let k=0;k<9;k++)s+=(10-k)*(+b[k]);const c=(11-s%11)%11;return b+(c===10?'X':String(c))}return ''};
/* Google Books: portada por ISBN o, sin él, por título y autor (se exige que coincidan) */
async function googleCover(b,isbn){
  const a1=String(b.author||'').split(/;|&|\/|,(?=\s*\S+\s+\S)| y | and /)[0].trim();
  const q=isbn&&isbn.length>=10?'isbn:'+isbn:'intitle:'+queryTitle(b.title)+(a1?' inauthor:'+a1:'');
  const j=await getJson('https://www.googleapis.com/books/v1/volumes?printType=books&maxResults=10&fields=items(volumeInfo(title,authors,imageLinks))&q='+encodeURIComponent(q),8000,2);
  if(!j)return undefined;
  for(const it of (j.items||[])){
    const v=it.volumeInfo||{},l=v.imageLinks&&(v.imageLinks.thumbnail||v.imageLinks.smallThumbnail);if(!l)continue;
    if(!(isbn&&isbn.length>=10)){
      if(!titleOk(v.title,b.title))continue;
      if(a1&&!(v.authors||[]).some(x=>aSim(x,b.author)))continue;
    }
    const u=l.replace(/^http:/,'https:').replace(/&edge=curl/,'').replace(/zoom=\d/,'zoom=1');
    const img=await nativeImg(u);if(img)return img;
  }
  return null;
}
const I_CV='<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="9" cy="9" r="1.6"/><path d="M20 16l-4.5-4.5L7 20"/></svg>';
function coversForm(){
  const miss=coversMissing();
  if(!miss.length){toast(t('cvNone'));return}
  if(navigator.onLine===false){toast(t('pgOffline'));return}
  openSheet(mini(I_CV,t('cvT'),t('cvAsk',miss.length),'cvtx',`<div class="wvbar"><i id="mbar"></i></div>
    <div class="btns mbtns"><button type="button" class="btn" id="cvno">${t('pgLater')}</button><button type="button" class="btn main" id="cvyes">${t('pgGo')}</button></div>`));
  $('#cvno').onclick=closeSheet;
  $('#cvyes').onclick=()=>keepRun(t('cvT'),async()=>{
    let stop=false,found=0;
    const tx=$('#cvtx'),btns=$('#sheet').querySelector('.btns');
    btns.innerHTML=`<button type="button" class="btn" id="cvstop">${t('pgStop')}</button>`;
    $('#cvstop').onclick=()=>{stop=true};const mb=$('#sheet .wvbar');if(mb)mb.classList.add('on');
    for(let i=0;i<miss.length&&!stop;i++){
      if(tx)mprog(tx,i+1,miss.length);
      const b=book(miss[i].id);if(!b||b.cover)continue;
      const u=await lookupCover(b);
      if(u&&!b.cover){b.cover=u;found++;if(found%5===0){save();render(false)}}
      if(i<miss.length-1&&!stop)await new Promise(r=>setTimeout(r,300));
    }
    keepMsg=t('cvDone',found);
    save();render();closeSheet();toast(t('cvDone',found));
  });
}
function pagesMissingList(list){
  openSheet(`${hero(medal(I_PG),t('pgMissT'),'')}
    <p class="lead">${t('pgMissLead',list.length)}</p>
    <div class="pgmiss">${list.map(b=>`<div class="pgm"><span class="pgmt"><b>${esc(b.title)}</b><small>${esc(b.author||'')}</small></span><input type="number" min="1" step="1" inputmode="numeric" data-id="${esc(b.id)}" placeholder="—" aria-label="${esc(b.title)}"></div>`).join('')}</div>
    <div class="btns"><button type="button" class="btn" id="pgmno">${t('done')}</button><button type="button" class="btn main" id="pgmyes">${t('pgMissSave')}</button></div>`);
  $('#pgmno').onclick=closeSheet;
  $('#pgmyes').onclick=()=>{let n=0;
    $('#sheet').querySelectorAll('.pgm input').forEach(i=>{const v=Math.round(Number(i.value)),b=book(i.dataset.id);if(b&&v>0&&isFinite(v)){b.pages=v;delete b.pagesNo;n++}});
    if(n){save();render()}
    closeSheet();if(n)toast(t('pgMissSaved',n))};
}
/* Un ISBN identifica una EDICIÓN concreta, y el título de la edición está en el idioma de esa edición
   (el ISBN de un libro en español trae el título en español). La "obra", en cambio, suele estar en inglés.
   Por eso se pregunta primero por la edición y la obra se usa solo de respaldo y para la serie/temas. */
async function isbnLookup(isbn){
  if(navigator.onLine===false)return null;
  const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),8000);
  const get=async u=>{try{const r=await fetch(u,{signal:ctl.signal});return r.ok?await r.json():null}catch(e){return null}};
  try{
    const [k,j]=await Promise.all([
      get('https://openlibrary.org/api/books?format=json&jscmd=data&bibkeys=ISBN:'+encodeURIComponent(isbn)),
      get('https://openlibrary.org/search.json?limit=1&fields=title,author_name,subject,cover_i,series&q=isbn:'+encodeURIComponent(isbn))
    ]);
    const e=k&&k['ISBN:'+isbn],d=j&&(j.docs||[])[0];
    if(!e&&!d)return null;
    const sg=d?parseSeries(d.series):null;
    return {
      /* el título de la edición manda; si no viene, se cae al de la obra */
      title:(e&&e.title)||(d&&d.title)||'',
      author:(e&&((e.authors||[])[0]||{}).name)||(d&&(d.author_name||[])[0])||'',
      /* los temas se juntan: alimentan genresFromSubjects, que devuelve claves ya traducibles */
      subjects:[].concat((e&&e.subjects)||[],(d&&d.subject)||[]),
      cover:(e&&e.cover&&(e.cover.medium||e.cover.small))||(d&&d.cover_i?'https://covers.openlibrary.org/b/id/'+d.cover_i+'-M.jpg':''),
      sagaName:sg&&sg.name,sagaOrder:sg&&sg.order!=null?sg.order:null
    };
  }catch(e){return null}finally{clearTimeout(to)}
}
/* ---- Lector de código de barras EAN-13 (ISBN) sin librerías ---- */
const EANL=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
const EANP=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
const runsOfBits=s=>{const r=[];let c=s[0],n=1;for(let i=1;i<s.length;i++){if(s[i]===c)n++;else{r.push(n);c=s[i];n=1}}r.push(n);return r};
const EANT={L:EANL.map(runsOfBits),
  R:EANL.map(x=>runsOfBits([...x].map(c=>c==='0'?'1':'0').join(''))),
  G:EANL.map(x=>runsOfBits([...x].map(c=>c==='0'?'1':'0').reverse().join('')))};
function eanDigit(w,tabs){
  const T=w[0]+w[1]+w[2]+w[3],u=T/7;let best=null,be=9;
  for(const k of tabs)for(let d=0;d<10;d++){const tb=EANT[k][d];let e=0;for(let j=0;j<4;j++)e+=Math.abs(w[j]/u-tb[j]);if(e<be){be=e;best=[d,k]}}
  return be<1.8?best:null;
}
function eanFromRuns(runs,startDark){
  for(let i=startDark?0:1;i+58<runs.length;i+=2){
    const a=runs[i],b=runs[i+1],c=runs[i+2],m=(a+b+c)/3;
    if(m<1||a>m*1.7||b>m*1.7||c>m*1.7||a<m*.45||b<m*.45||c<m*.45)continue;
    const dg=[];let par='',ok=true;
    for(let k=0;k<6&&ok;k++){const r=eanDigit(runs.slice(i+3+4*k,i+7+4*k),['L','G']);if(!r)ok=false;else{dg.push(r[0]);par+=r[1]}}
    if(!ok)continue;
    const f=EANP.indexOf(par);if(f<0)continue;
    for(let k=0;k<6&&ok;k++){const r=eanDigit(runs.slice(i+32+4*k,i+36+4*k),['R']);if(!r)ok=false;else dg.push(r[0])}
    if(!ok)continue;
    const all=[f,...dg];let sum=0;for(let k=0;k<12;k++)sum+=all[k]*(k%2?3:1);
    if((10-sum%10)%10!==all[12])continue;
    const str=all.join('');if(!/^97[89]/.test(str))continue;
    return str;
  }
  return null;
}
function eanFromRow(g,W){
  const pre=new Float64Array(W+1);for(let x=0;x<W;x++)pre[x+1]=pre[x]+g[x];
  const win=Math.max(20,W>>3),bits=new Uint8Array(W);
  for(let x=0;x<W;x++){const a=Math.max(0,x-win),b=Math.min(W,x+win),mean=(pre[b]-pre[a])/(b-a);bits[x]=g[x]<mean*.9?1:0}
  const runs=[];let c=bits[0],n=1;for(let x=1;x<W;x++){if(bits[x]===c)n++;else{runs.push(n);c=bits[x];n=1}}runs.push(n);
  const first=bits[0]===1;
  let r=eanFromRuns(runs,first);if(r)return r;
  const rev=runs.slice().reverse(),lastDark=(runs.length%2===1)?first:!first;
  return eanFromRuns(rev,lastDark);
}
function eanFromImage(ctx,W,H){
  const img=ctx.getImageData(0,0,W,H).data,g=new Float64Array(W);
  for(let k=0;k<45;k++){
    const y=Math.round(H*(.22+.56*((k*0.618)%1)));
    for(let x=0;x<W;x++){const o=(y*W+x)*4;g[x]=img[o]*.3+img[o+1]*.59+img[o+2]*.11}
    const r=eanFromRow(g,W);if(r)return r;
  }
  return null;
}
let scanState=null;
function closeScanner(){const sc=$('#scan');if(scanState){scanState.stop=true;clearTimeout(scanState.t);try{scanState.stream&&scanState.stream.getTracks().forEach(x=>x.stop())}catch(e){}}scanState=null;sc.classList.remove('on');const v=$('#scv');try{v.pause();v.srcObject=null}catch(e){}}
async function openScanner(onIsbn){
  const sc=$('#scan'),v=$('#scv'),msg=$('#scmsg'),inp=$('#scisbn');
  $('#scx').textContent=t('cancel');$('#scgo').textContent=t('ok');inp.placeholder=t('scanManual');msg.textContent=t('scanT');inp.value='';
  sc.classList.add('on');
  const st=scanState={stop:false,t:0,stream:null};
  const done=isbn=>{if(st.stop)return;closeScanner();onIsbn(isbn)};
  $('#scx').onclick=closeScanner;
  const manual=()=>{const k=isbnOk(inp.value);if(!k){toast(t('isbnBad'));return}done(k)};
  $('#scgo').onclick=manual;inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();manual()}};
  try{
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw 0;
    st.stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false});
    if(st.stop){st.stream.getTracks().forEach(x=>x.stop());return}
    v.srcObject=st.stream;await v.play();
  }catch(e){msg.textContent=t('camDenied');return}
  let det=null;try{if('BarcodeDetector' in window)det=new BarcodeDetector({formats:['ean_13']})}catch(e){}
  const cv=document.createElement('canvas'),ctx=cv.getContext('2d',{willReadFrequently:true});
  const tick=async()=>{
    if(st.stop)return;
    try{
      if(v.videoWidth){
        const W=Math.min(800,v.videoWidth),H=Math.round(v.videoHeight/v.videoWidth*W);cv.width=W;cv.height=H;ctx.drawImage(v,0,0,W,H);
        let code=null;
        if(det){try{const r=await det.detect(cv);if(r&&r[0]){const k=isbnOk(r[0].rawValue);if(k)code=k}}catch(e){det=null}}
        if(!code){const r=eanFromImage(ctx,W,H);if(r&&isbnOk(r))code=r}
        if(code){done(code);return}
      }
    }catch(e){}
    st.t=setTimeout(tick,140);
  };
  tick();
}

/* ---- Estadísticas ---- */
/* Las etiquetas de los cuadros no se parten nunca: si la más larga ("Abandonados") no cabe en el
   ancho de la pantalla, se baja el tamaño de letra de las cuatro por igual hasta que quepa. */
function fitTileLabels(){
  const sps=[...document.querySelectorAll('.tiles .tile span')];
  if(!sps.length)return;
  let size=9;
  const set=()=>sps.forEach(s=>s.style.fontSize=size+'px');
  set();
  while(size>6.5&&sps.some(s=>s.scrollWidth>s.clientWidth+.5)){size-=.5;set()}
}
/* ---- Wrap: dibujo compartido por la imagen y el video ----
   Misma estética en los dos: título a un tamaño normal (no a todo el ancho), los números en una
   tarjeta de filas como en la app (con 1, 2, 3 o 4 datos nunca queda un hueco) y portadas parejas. */
const WSER="Fraunces, Georgia, serif",WSANS="'DM Sans', system-ui, sans-serif";
async function wrapFonts(){try{await Promise.race([Promise.all([document.fonts.load('600 90px Fraunces'),document.fonts.load('600 40px "DM Sans"'),document.fonts.load('500 40px "DM Sans"')]),new Promise(r=>setTimeout(r,1200))])}catch(e){}}
const wrapLoad=u=>new Promise(res=>{if(!u)return res(null);const im=new Image();if(!/^data:|^blob:/.test(u))im.crossOrigin='anonymous';im.onload=()=>res(im);im.onerror=()=>res(null);im.src=u});
function wrapKit(x){
  const rr=(px,py,w,h,r)=>{x.beginPath();x.moveTo(px+r,py);x.arcTo(px+w,py,px+w,py+h,r);x.arcTo(px+w,py+h,px,py+h,r);x.arcTo(px,py+h,px,py,r);x.arcTo(px,py,px+w,py,r);x.closePath()};
  /* baja la letra hasta que el texto quepa en el ancho dado; deja puesta la fuente final */
  const fit=(txt,w,px,min,font)=>{let n=px;for(;n>min;n-=2){x.font=font(n);if(x.measureText(txt).width<=w)break}x.font=font(n);return n};
  const ell=(txt,max)=>{txt=String(txt||'');if(x.measureText(txt).width<=max)return txt;while(txt.length>1&&x.measureText(txt+'…').width>max)txt=txt.slice(0,-1);return txt.trimEnd()+'…'};
  const spaced=(txt,px,py,ls)=>{if('letterSpacing' in x){x.letterSpacing=ls+'px';x.fillText(txt,px,py);x.letterSpacing='0px'}else x.fillText(txt,px,py)};
  return {rr,fit,ell,spaced};
}
function wrapBg(x,W,H){
  const L=Math.min(H,3600),g=x.createLinearGradient(0,0,W*.35,L);g.addColorStop(0,'#5a2580');g.addColorStop(.5,'#38144f');g.addColorStop(1,'#1c0a29');x.fillStyle=g;x.fillRect(0,0,W,H);
  if(H>L){x.fillStyle='#1c0a29';x.fillRect(0,L,W,H-L)}
  const glow=(cx,cy,r,a)=>{const rg=x.createRadialGradient(cx,cy,0,cx,cy,r);rg.addColorStop(0,`rgba(214,160,255,${a})`);rg.addColorStop(1,'rgba(214,160,255,0)');x.fillStyle=rg;x.fillRect(Math.max(0,cx-r),Math.max(0,cy-r),r*2,r*2)};
  glow(W*.95,-40,900,.26);
  for(let y=1500;y<H;y+=1800)glow(((y/1800)|0)%2?-60:W+60,y,820,.13);
}
/* cabecera: «TU AÑO DE LECTURA» pequeño y espaciado, y debajo «Resumen 2026» a un tamaño razonable */
function wrapHead(x,K,o,W,P,y,center){
  x.textBaseline='alphabetic';x.textAlign=center?'center':'left';const cx=center?W/2:P;
  x.fillStyle='rgba(255,255,255,.66)';x.font=`600 27px ${WSANS}`;K.spaced(String(o.sub).toUpperCase(),cx,y,4);
  x.fillStyle='#fff';K.fit(o.title,W-2*P,96,56,n=>`600 ${n}px ${WSER}`);x.fillText(o.title,cx,y+104);
  x.textAlign='left';return y+104;
}
function wrapStats(x,K,o,W,P,y){
  const T=o.tiles.slice(0,4),rh=104,w=W-2*P,h=T.length*rh;if(!T.length)return y;
  x.fillStyle='rgba(255,255,255,.09)';K.rr(P,y,w,h,32);x.fill();
  x.strokeStyle='rgba(255,255,255,.16)';x.lineWidth=2;K.rr(P,y,w,h,32);x.stroke();
  T.forEach((it,i)=>{const ry=y+i*rh;
    if(i){x.strokeStyle='rgba(255,255,255,.12)';x.lineWidth=2;x.beginPath();x.moveTo(P+36,ry);x.lineTo(P+w-36,ry);x.stroke()}
    x.textAlign='left';x.fillStyle='rgba(255,255,255,.72)';x.font=`500 32px ${WSANS}`;x.fillText(K.ell(it[0],w*.56),P+40,ry+rh/2+11);
    x.textAlign='right';x.fillStyle='#fff';K.fit(String(it[1]),w*.38,52,28,n=>`600 ${n}px ${WSER}`);x.fillText(String(it[1]),P+w-40,ry+rh/2+17)});
  x.textAlign='left';return y+h;
}
/* una portada: se recorta para llenar la casilla (no se deforma); sin imagen, la inicial sobre un degradado */
function wrapCov(x,K,b,im,px,py,w,h,r){
  x.save();x.shadowColor='rgba(0,0,0,.38)';x.shadowBlur=22;x.shadowOffsetY=10;x.fillStyle='#2a0f3b';K.rr(px,py,w,h,r);x.fill();x.restore();
  x.save();K.rr(px,py,w,h,r);x.clip();
  if(im&&im.width){const s=Math.max(w/im.width,h/im.height),dw=im.width*s,dh=im.height*s;x.drawImage(im,px+(w-dw)/2,py+(h-dh)/2,dw,dh)}
  else{let hh=0;for(const c of String(b.title||''))hh=(hh*31+c.charCodeAt(0))%360;const g=x.createLinearGradient(px,py,px+w,py+h);g.addColorStop(0,`hsl(${hh} 42% 44%)`);g.addColorStop(1,`hsl(${(hh+40)%360} 48% 26%)`);x.fillStyle=g;x.fillRect(px,py,w,h);
    x.fillStyle='rgba(255,255,255,.92)';x.textAlign='center';x.font=`600 ${Math.round(w*.4)}px ${WSER}`;x.fillText((String(b.title||'·').trim()[0]||'·').toUpperCase(),px+w/2,py+h/2+w*.14);x.textAlign='left'}
  x.restore();x.strokeStyle='rgba(255,255,255,.16)';x.lineWidth=2;K.rr(px,py,w,h,r);x.stroke();
}
/* casilla «+N»: los libros que no caben, dentro de la cuadrícula (no un texto suelto en una esquina) */
function wrapMoreCell(x,K,o,n,px,py,w,h,r){
  x.fillStyle='rgba(255,255,255,.1)';K.rr(px,py,w,h,r);x.fill();x.strokeStyle='rgba(255,255,255,.2)';x.lineWidth=2;K.rr(px,py,w,h,r);x.stroke();
  x.fillStyle='#fff';x.textAlign='center';K.fit('+'+n,w-24,Math.round(w*.34),28,s=>`600 ${s}px ${WSER}`);x.fillText('+'+n,px+w/2,py+h/2+w*.06);
  x.fillStyle='rgba(255,255,255,.7)';x.font=`500 ${Math.max(20,Math.round(w*.11))}px ${WSANS}`;x.fillText(K.ell(o.moreW,w-20),px+w/2,py+h/2+w*.06+Math.max(34,Math.round(w*.2)));x.textAlign='left';
}
/* cuadrícula centrada (o alineada a la izquierda desde x0); si sobran libros, la última casilla es «+N» */
function wrapGrid(x,K,o,books,imgs,W,y0,cols,cw,ch,gap,maxCells,label,x0){
  const n0=books.length,more=n0>maxCells?n0-(maxCells-1):0,list=books.slice(0,more?maxCells-1:n0),cells=list.length+(more?1:0),lh=label?58:0;
  for(let i=0;i<cells;i++){const r=Math.floor(i/cols),inRow=Math.min(cols,cells-r*cols),rowW=inRow*cw+(inRow-1)*gap,px=(x0!=null?x0:Math.round((W-rowW)/2))+(i%cols)*(cw+gap),py=y0+r*(ch+lh+gap);
    if(i<list.length){wrapCov(x,K,list[i],imgs.get(list[i]),px,py,cw,ch,16);
      if(label){x.fillStyle='rgba(255,255,255,.86)';x.font=`500 26px ${WSANS}`;x.fillText(K.ell(list[i].title,cw),px,py+ch+40)}}
    else wrapMoreCell(x,K,o,more,px,py,cw,ch,16)}
  const rows=Math.ceil(cells/cols);return y0+rows*(ch+lh)+(rows-1)*gap;
}
function wrapFoot(x,W,y){x.fillStyle='rgba(255,255,255,.5)';x.font=`600 24px ${WSANS}`;x.textAlign='center';x.fillText('To be read',W/2,y);x.textAlign='left'}
/* Imagen del Wrap: tarjeta vertical 1080x1920 (tipo historia) dibujada a propósito, no una captura de la pantalla */
async function wrapCard(o){
  const W=1080,H=1920,P=84,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),K=wrapKit(x);
  await wrapFonts();wrapBg(x,W,H);
  let y=wrapHead(x,K,o,W,P,170);
  y=wrapStats(x,K,o,W,P,y+66);
  /* portadas: las más grandes que dejen ver todos los libros; si no caben todos, 5 columnas y la última casilla es «+N» */
  const top=y+72,bot=H-128,avail=bot-top,w=W-2*P,gap=22,n0=o.books.length;
  let G=null;
  for(const cols of [2,3,4,5]){const cw=Math.floor((w-(cols-1)*gap)/cols),ch=Math.round(cw*1.5),rows=Math.max(1,Math.floor((avail+gap)/(ch+gap)));G={cols,cw,ch,cap:cols*rows};if(G.cap>=n0)break}
  const shown=o.books.slice(0,n0>G.cap?G.cap-1:n0),imgs=new Map();
  await Promise.all(shown.map(async b=>{imgs.set(b,await wrapLoad(b.cover))}));
  const cells=Math.min(n0,G.cap),rows=Math.ceil(cells/G.cols),gh=rows*G.ch+(rows-1)*gap;
  wrapGrid(x,K,o,o.books,imgs,W,top+Math.max(0,Math.round((avail-gh)/2)),G.cols,G.cw,G.ch,gap,G.cap,false);
  wrapFoot(x,W,H-70);
  return await new Promise((res,rej)=>c.toBlob(b=>b?res(b):rej(new Error('blob')),'image/jpeg',.92));
}
const blobB64=bl=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]||'');r.onerror=rej;r.readAsDataURL(bl)});
async function wrapImage(o,mode){
  try{
    toast(t('wrapMaking'));
    const blob=await wrapCard(o),name=`${t('wrapFile')}-${o.year}.jpg`;
    if(mode==='save'){
      const FO=CAP&&CAP.FileOpener;
      if(FO&&FO.saveDownload){await FO.saveDownload({name,data:await blobB64(blob),mime:'image/jpeg'});toast(t('wrapSaved'))}
      else{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
      return;
    }
    if(CAP&&CAP.Filesystem&&CAP.Share){
      await CAP.Filesystem.writeFile({path:name,data:await blobB64(blob),directory:'CACHE'});
      const {uri}=await CAP.Filesystem.getUri({path:name,directory:'CACHE'});
      try{await CAP.Share.share({title:name,files:[uri]})}catch(e){if(/cancel/i.test(String(e&&(e.message||e))))return;throw e}
      return;
    }
    const f=new File([blob],name,{type:'image/jpeg'});
    if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:name})}catch(e){if(e&&e.name==='AbortError')return;throw e}}
    else{const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
  }catch(e){toast(t('wrapErr'))}
}
/* Video del resumen: una portada (título, números y los libros mejor valorados), los meses con libros
   (hasta 8 portadas por mes; el resto en una casilla «+N») y un cierre. Todo se dibuja en un lienzo largo
   que el video recorre de arriba abajo, con una pausa en cada mes. Se graba del lienzo con MediaRecorder. */
async function wrapLong(o){
  const W=1080,P=84,VH=1920,cols=4,gap=22,cw=Math.floor((W-2*P-(cols-1)*gap)/cols),ch=Math.round(cw*1.5),MAXM=8,MON_GAP=120;
  await wrapFonts();
  const months=o.months.filter(m=>m.books.length),best=o.books.slice(0,4),imgs=new Map(),all=new Set(best);
  months.forEach(m=>m.books.slice(0,MAXM).forEach(b=>all.add(b)));
  await Promise.all([...all].map(async b=>{imgs.set(b,await wrapLoad(b.cover))}));
  /* cada mes es una «página» de una pantalla completa: título y portadas centrados, sin huecos. El video salta de una a otra */
  const dimC=(m,cl)=>{const n=Math.min(m.books.length,MAXM),w=Math.floor((W-2*P-(cl-1)*gap)/cl),h=Math.round(w*1.5),rows=Math.ceil(n/cl);return {cl,w,h,tot:150+rows*(h+58)+(rows-1)*gap}};
  const dim=m=>{const n=Math.min(m.books.length,MAXM);return dimC(m,n<=2?2:n<=6?3:4)};
  /* meses seguidos con pocos libros comparten página (hasta 3, si caben con portadas de 4 columnas) */
  const SEP=70,BUD=VH-340,groups=[];
  months.forEach(m=>{const g=groups[groups.length-1],t4=dimC(m,4).tot;
    if(g&&g.ms.length<3&&g.sum+SEP+t4<=BUD){g.ms.push(m);g.sum+=SEP+t4}else groups.push({ms:[m],sum:t4})});
  const tops=groups.map((g,i)=>VH*(i+1)),H=Math.min(30000,VH*(groups.length+2)),endTop=VH*(groups.length+1);
  const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),K=wrapKit(x);
  wrapBg(x,W,H);
  /* portada, centrada en la primera pantalla */
  const nT=Math.min(4,o.tiles.length),headH=104+66+nT*104+(best.length?72+ch:0);
  let y=wrapHead(x,K,o,W,P,Math.max(190,Math.round((VH-headH)/2)-40));
  y=wrapStats(x,K,o,W,P,y+66);
  if(best.length)wrapGrid(x,K,o,best,imgs,W,y+72,cols,cw,ch,gap,4,false);
  /* meses */
  groups.forEach((g,gi)=>{const one=g.ms.length===1;let my=tops[gi]+Math.max(150,Math.round((VH-(one?dim(g.ms[0]).tot:g.sum))/2)-30);
    g.ms.forEach(m=>{const d=one?dim(m):dimC(m,4);
      x.fillStyle='rgba(214,160,255,.75)';K.rr(P,my+2,8,62,4);x.fill();
      x.textAlign='left';x.fillStyle='#fff';x.font=`600 60px ${WSER}`;x.fillText(m.name,P+30,my+54);
      x.fillStyle='rgba(255,255,255,.7)';x.font=`500 30px ${WSANS}`;x.fillText(K.ell(m.sum,W-2*P-30),P+30,my+102);
      wrapGrid(x,K,o,m.books,imgs,W,my+150,d.cl,d.w,d.h,gap,MAXM,true,P);my+=d.tot+SEP})});
  /* cierre */
  if(endTop+VH<=H){const ey=endTop+Math.round(VH/2)-90;
    wrapHead(x,K,o,W,P,ey,true);
    if(o.endT){x.fillStyle='rgba(255,255,255,.74)';x.font=`500 36px ${WSANS}`;x.textAlign='center';x.fillText(K.ell(o.endT,W-2*P),W/2,ey+180);x.textAlign='left'}
    wrapFoot(x,W,H-110)}
  return {c,stops:tops.concat([endTop]),H};
}
function vidMime(){
  if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)return null;
  for(const m of ['video/mp4;codecs=avc1.42E01E','video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm']){try{if(MediaRecorder.isTypeSupported(m))return m}catch(e){}}
  return null;
}
/* línea de tiempo del recorrido: pausa al principio, paradas en cada mes (con su título arriba), pausa en el cierre.
   Después se ajusta todo a unos 15 s (nunca menos de 6) para que quepa en una historia. */
function wrapPlan(stops,H,VH){
  const max=Math.max(0,H-VH),pts=[0];
  stops.forEach(s=>{const y=Math.min(max,Math.max(0,s));if(y-pts[pts.length-1]>120)pts.push(y)});
  const hold=1.7,first=1.8,last=2,move=.5;
  const seg=[{t0:0,t1:first,a:0,b:0}];let t=first;
  for(let i=1;i<pts.length;i++){seg.push({t0:t,t1:t+move,a:pts[i-1],b:pts[i]});t+=move;
    const hd=i===pts.length-1?last:hold;seg.push({t0:t,t1:t+hd,a:pts[i],b:pts[i]});t+=hd}
  if(pts.length===1){seg.push({t0:t,t1:t+last,a:0,b:0});t+=last}
  const dur=Math.min(45,Math.max(6,t)),k=dur/t;
  seg.forEach(g=>{g.t0*=k;g.t1*=k});
  return {seg,dur};
}
/* El MP4 que graba el navegador viene «fragmentado» y su cabecera dice que dura una fracción de segundo
   (y el WebM directamente no dice cuánto dura). Muchos reproductores y galerías de Android leen ese dato
   y lo muestran como un video de 1 segundo. Aquí se escribe la duración real en la cabecera, sin recodificar nada. */
function mp4FixDur(u,ms){
  const N=u.length,dv=new DataView(u.buffer,u.byteOffset,N),typ=p=>String.fromCharCode(u[p+4],u[p+5],u[p+6],u[p+7]);
  const kids=(s,e)=>{const out=[];let p=s;while(p+8<=e){let sz=dv.getUint32(p),hd=8;if(sz===1){sz=dv.getUint32(p+8)*4294967296+dv.getUint32(p+12);hd=16}else if(sz===0)sz=e-p;if(sz<8||p+sz>e)break;out.push({p,sz,hd,t:typ(p)});p+=sz}return out};
  const inner=b=>kids(b.p+b.hd,b.p+b.sz),v1=b=>u[b.p+8]===1;
  const top=kids(0,N),moov=top.find(b=>b.t==='moov');if(!moov||moov.hd!==8)return null;
  const mv=inner(moov),mvhd=mv.find(b=>b.t==='mvhd'),trak=mv.find(b=>b.t==='trak'),mvex=mv.find(b=>b.t==='mvex');if(!mvhd||!trak)return null;
  const tk=inner(trak),tkhd=tk.find(b=>b.t==='tkhd'),mdia=tk.find(b=>b.t==='mdia'),mdhd=mdia&&inner(mdia).find(b=>b.t==='mdhd');if(!tkhd||!mdhd)return null;
  const mts=dv.getUint32(mdhd.p+(v1(mdhd)?28:20)),mvts=dv.getUint32(mvhd.p+(v1(mvhd)?28:20));
  const trex=mvex&&inner(mvex).find(b=>b.t==='trex'),defDur=trex?dv.getUint32(trex.p+20):0;
  /* duración real = suma de las muestras de todos los fragmentos */
  let tot=0,rel=true;
  top.filter(b=>b.t==='moof').forEach(mf=>inner(mf).filter(b=>b.t==='traf').forEach(tf=>{
    const tb=inner(tf),tfhd=tb.find(b=>b.t==='tfhd');let dd=defDur;
    if(tfhd){const fl=dv.getUint32(tfhd.p+8)&0xffffff;if(fl&1)rel=false;let q=tfhd.p+16;if(fl&1)q+=8;if(fl&2)q+=4;if(fl&8)dd=dv.getUint32(q)}
    tb.filter(b=>b.t==='trun').forEach(tr=>{const fl=dv.getUint32(tr.p+8)&0xffffff,n=dv.getUint32(tr.p+12);let q=tr.p+16;if(fl&1)q+=4;if(fl&4)q+=4;
      const per=(fl&0x100?4:0)+(fl&0x200?4:0)+(fl&0x400?4:0)+(fl&0x800?4:0);
      if(fl&0x100){for(let k=0;k<n;k++){tot+=dv.getUint32(q);q+=per}}else tot+=n*dd})}));
  const sec=tot>0&&mts>0?tot/mts:ms/1000;if(!(sec>0)||!mvts)return null;
  const put=(b,o0,o1,val)=>{const v=Math.round(val);if(v1(b)){dv.setUint32(b.p+o1,Math.floor(v/4294967296));dv.setUint32(b.p+o1+4,v>>>0)}else dv.setUint32(b.p+o0,Math.min(v,4294967295))};
  put(mvhd,24,32,sec*mvts);put(tkhd,28,36,sec*mvts);put(mdhd,24,32,sec*mts);
  /* «mehd» (duración total de los fragmentos): se añade dentro de mvex. Insertar bytes ahí no mueve nada
     porque cada fragmento cuenta sus datos desde su propio moof (si no, solo se deja lo de arriba) */
  if(!mvex||mvex.hd!==8||!rel||inner(mvex).some(b=>b.t==='mehd'))return u;
  const add=new Uint8Array(20),ad=new DataView(add.buffer),fd=Math.round(sec*mvts);
  ad.setUint32(0,20);add.set([109,101,104,100],4);ad.setUint32(8,0x01000000);ad.setUint32(12,Math.floor(fd/4294967296));ad.setUint32(16,fd>>>0);
  const at=mvex.p+8,out=new Uint8Array(N+20),od=new DataView(out.buffer);
  out.set(u.subarray(0,at),0);out.set(add,at);out.set(u.subarray(at),at+20);
  od.setUint32(moov.p,moov.sz+20);od.setUint32(mvex.p,mvex.sz+20);
  return out;
}
function webmFixDur(u,ms){
  const N=u.length,vl=b=>{for(let i=0;i<8;i++)if(b&(0x80>>i))return i+1;return 0};
  const el=p=>{if(p>=N)return null;const il=vl(u[p]);if(!il||il>4)return null;let id=0;for(let i=0;i<il;i++)id=id*256+u[p+i];
    const sl=vl(u[p+il]);if(!sl)return null;let v=u[p+il]&(0xFF>>sl),unk=v===(0xFF>>sl);for(let i=1;i<sl;i++){v=v*256+u[p+il+i];if(u[p+il+i]!==255)unk=false}
    return {p,id,il,sl,ds:p+il+sl,sz:unk?-1:v}};
  let p=0,seg=null;
  while(p<N){const e=el(p);if(!e)return null;if(e.id===0x18538067){seg=e;break}if(e.sz<0)return null;p=e.ds+e.sz}
  if(!seg)return null;
  let info=null,seek=false;p=seg.ds;
  while(p<N){const e=el(p);if(!e||e.sz<0)return null;if(e.id===0x114D9B74)seek=true;if(e.id===0x1549A966){info=e;break}p=e.ds+e.sz}
  if(!info)return null;
  const end=info.ds+info.sz;let scale=1000000,dur=null;p=info.ds;
  while(p<end){const e=el(p);if(!e||e.sz<0)break;if(e.id===0x2AD7B1){scale=0;for(let i=0;i<e.sz;i++)scale=scale*256+u[e.ds+i]}if(e.id===0x4489)dur=e;p=e.ds+e.sz}
  const val=ms*1e6/(scale||1000000),dv=new DataView(u.buffer,u.byteOffset,N);
  if(dur&&dur.sz===8){dv.setFloat64(dur.ds,val);return u}
  if(dur&&dur.sz===4){dv.setFloat32(dur.ds,val);return u}
  /* no trae Duration: se rehace Info con ella (con un índice de posiciones no se toca, se descuadraría) */
  if(seek)return null;
  const body=u.subarray(info.ds,end),nb=body.length+11;
  const head=new Uint8Array([0x15,0x49,0xA9,0x66,0x10|((nb>>>24)&15),(nb>>>16)&255,(nb>>>8)&255,nb&255]);
  const du=new Uint8Array(11);du.set([0x44,0x89,0x88]);new DataView(du.buffer).setFloat64(3,val);
  const delta=head.length+nb-(end-info.p),out=new Uint8Array(N+delta);let o=0;
  out.set(u.subarray(0,info.p),o);o+=info.p;out.set(head,o);o+=head.length;out.set(body,o);o+=body.length;out.set(du,o);o+=11;out.set(u.subarray(end),o);
  /* Segment con tamaño conocido: se corrige (MediaRecorder normalmente lo deja «desconocido») */
  if(seg.sz>=0){const ns=seg.sz+delta,q=seg.p+seg.il;if(ns>=Math.pow(2,7*seg.sl)-1)return null;
    let v=ns;for(let i=seg.sl-1;i>=0;i--){out[q+i]=i?v&255:((v&(0xFF>>seg.sl))|(0x80>>(seg.sl-1)));v=Math.floor(v/256)}}
  return out;
}
async function vidFix(blob,type,ms){
  try{const u=new Uint8Array(await blob.arrayBuffer()),r=/mp4/.test(type)?mp4FixDur(u,ms):webmFixDur(u,ms);return r?new Blob([r],{type}):blob}catch(e){return blob}
}
async function wrapVideo(o,mode){
  const mime=vidMime();if(!mime){toast(t('wrapVidNo'));return}
  let cancel=false;
  openSheet(mini('<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="13" height="14" rx="2"/><path d="M16 10l5-3v10l-5-3z"/></svg>',t('wrapVidT'),t('wrapVidPrep'),'wvp',`<div class="wvbar on"><i id="wvb"></i></div>
    <div class="btns mbtns"><button type="button" class="btn" id="wvx">${t('cancel')}</button></div>`));
  onDismiss=()=>{cancel=true};
  $('#wvx').onclick=()=>{cancel=true;closeSheet()};
  /* si la app pasa a segundo plano el lienzo deja de dibujarse y el video saldría a saltos: se cancela */
  const onHide=()=>{if(document.hidden&&!cancel){cancel=true;try{closeSheet()}catch(e){}toast(t('wrapVidBg'))}};document.addEventListener('visibilitychange',onHide);
  let v=null;
  try{
    const L=await wrapLong(o);if(cancel)return;
    const VW=720,VH=1280,k=VW/1080,srcH=Math.round(VH/k);
    /* el lienzo va dentro de la página (casi invisible): en algunos WebView un lienzo suelto no entrega fotogramas al grabador */
    v=document.createElement('canvas');v.width=VW;v.height=VH;v.style.cssText='position:fixed;left:0;bottom:0;width:4px;height:4px;opacity:.01;pointer-events:none;z-index:-1';document.body.appendChild(v);const x=v.getContext('2d');
    const plan=wrapPlan(L.stops,L.H,srcH);
    const ease=p=>p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;
    const yAt=s=>{for(const g of plan.seg)if(s<=g.t1){const p=g.t1>g.t0?(s-g.t0)/(g.t1-g.t0):1;return g.a+(g.b-g.a)*ease(Math.min(1,Math.max(0,p)))}return plan.seg[plan.seg.length-1].b};
    const draw=s=>{const y=Math.round(yAt(s));x.drawImage(L.c,0,y,1080,srcH,0,0,VW,VH);
      const f=s<.4?1-s/.4:s>plan.dur-.5?(s-(plan.dur-.5))/.5:0;if(f>0){x.fillStyle=`rgba(20,8,30,${Math.min(1,f)})`;x.fillRect(0,0,VW,VH)}};
    draw(0);
    const st=v.captureStream(30),rec=new MediaRecorder(st,{mimeType:mime,videoBitsPerSecond:6000000}),parts=[];
    rec.ondataavailable=e=>{if(e.data&&e.data.size)parts.push(e.data)};
    const done=new Promise(r=>rec.onstop=r);
    rec.start(500);
    const t0=performance.now();
    await new Promise(res=>{const step=()=>{if(cancel){res();return}const s=(performance.now()-t0)/1000;draw(Math.min(s,plan.dur));
      const pc=Math.min(100,Math.round(s/plan.dur*100)),pe=$('#wvp'),pb=$('#wvb');if(pe)pe.textContent=t('wrapVidRec',pc);if(pb)pb.style.width=pc+'%';
      if(s>=plan.dur+.15){res();return}requestAnimationFrame(step)};requestAnimationFrame(step)});
    document.removeEventListener('visibilitychange',onHide);
    const recMs=performance.now()-t0;
    rec.stop();await done;try{st.getTracks().forEach(tr=>tr.stop())}catch(e){}
    if(cancel)return;
    const type=mime.split(';')[0],ext=type==='video/mp4'?'mp4':'webm',blob=await vidFix(new Blob(parts,{type}),type,recMs),name=`${t('wrapFile')}-${o.year}.${ext}`;
    closeSheet();
    if(mode==='save'){
      const FO=CAP&&CAP.FileOpener;
      if(FO&&FO.saveDownload){await FO.saveDownload({name,data:await blobB64(blob),mime:type});toast(t('wrapVidSaved'))}
      else{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
      return;
    }
    if(CAP&&CAP.Filesystem&&CAP.Share){
      await CAP.Filesystem.writeFile({path:name,data:await blobB64(blob),directory:'CACHE'});
      const {uri}=await CAP.Filesystem.getUri({path:name,directory:'CACHE'});
      try{await CAP.Share.share({title:name,files:[uri]})}catch(e){if(/cancel/i.test(String(e&&(e.message||e))))return;throw e}
      return;
    }
    const f=new File([blob],name,{type});
    if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:name})}catch(e){if(e&&e.name==='AbortError')return;throw e}}
    else{const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
  }catch(e){try{closeSheet()}catch(x){}toast(t('wrapVidErr'))}
  finally{try{v&&v.remove()}catch(e){}}
}
/* Wrap del año: los libros leídos ese año (por su fecha de lectura) agrupados por mes, con sus páginas y,
   si lo tienen registrado, el tiempo de lectura. Los leídos "sin fecha" no entran (no se sabe de qué año son). */
function wrapForm(year){
  try{rdrPatchApply()}catch(e){}
  const bs=S.books.filter(b=>stOf(b)==='read'&&b.readAt&&new Date(b.readAt).getFullYear()===year).sort((a,z)=>a.readAt-z.readAt);
  const pg=b=>b.pages>0?b.pages:0,tm=b=>{const x=rtSum(b);return x>=20?x:0};
  const mname=new Intl.DateTimeFormat(CFG.lang,{month:'long'});
  const cap=x=>x.charAt(0).toUpperCase()+x.slice(1);
  const byM=Array.from({length:12},()=>[]);bs.forEach(b=>byM[new Date(b.readAt).getMonth()].push(b));
  const totP=bs.reduce((a,b)=>a+pg(b),0),totT=bs.reduce((a,b)=>a+tm(b),0);
  let top=-1;byM.forEach((l,i)=>{if(l.length&&(top<0||l.length>byM[top].length))top=i});
  /* en el wrap el tiempo se escribe completo: 1 h 30 min */
  const ft=sec=>{const m=Math.max(1,Math.round(sec/60)),h=Math.floor(m/60),r=m%60;return h?`${h} h${r?' '+r+' min':''}`:`${r} min`};
  /* resumen en una tarjeta de filas (icono + nombre a la izquierda, valor a la derecha): aguanta texto grande sin cortarse */
  const WI=d=>`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const tiles=[[WI('<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H20v14H5.5A1.5 1.5 0 0 0 4 19.5z"/><path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H20v-3"/>'),t('yrBooks'),bs.length]];
  if(totP>0)tiles.push([WI('<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/>'),t('yrPages'),totP.toLocaleString(CFG.lang)]);
  if(totT>0)tiles.push([WI('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 3h5"/>'),t('wrapTime'),ft(totT)]);
  if(top>=0)tiles.push([WI('<path d="M12 3.5l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6L3.4 9.8l6-.8z"/>'),t('wrapTop'),cap(mname.format(new Date(year,top,1)))]);
  const card=b=>{const p=pg(b),x=tm(b);
    return `<div class="lcard"><span class="cov">${b.cover?`<img src="${b.cover}" alt="" decoding="async">`:initial(b.title)}</span><span class="lct">${esc(b.title||'')}</span>`
      +(p?`<span class="lcm"><b>${p.toLocaleString(CFG.lang)}</b> ${t('pagesU')}</span>`:'')+(x?`<span class="lcm"><b>${ft(x)}</b></span>`:'')+`</div>`};
  /* se muestran todos los meses hasta hoy (año en curso) o hasta diciembre (años pasados); los vacíos con 'Sin lecturas' */
  const lastM=year===new Date().getFullYear()?Math.max(new Date().getMonth(),byM.reduce((a,l,i)=>l.length?i:a,0)):11;
  const mon=byM.map((l,i)=>{if(i>lastM)return '';
    if(!l.length)return `<div class="wmon wnone"><h3>${esc(cap(mname.format(new Date(year,i,1))))}</h3><small>${t('wrapNone')}</small></div>`;
    const mp=l.reduce((a,b)=>a+pg(b),0),mt=l.reduce((a,b)=>a+tm(b),0);
    const sm=[t('wrapBk',l.length)];if(mp)sm.push(mp.toLocaleString(CFG.lang)+' '+t('pagesU'));if(mt)sm.push(ft(mt));
    return `<div class="wmon"><h3>${esc(cap(mname.format(new Date(year,i,1))))}</h3><small>${sm.join(' · ')}</small></div><div class="lcards">${l.map(card).join('')}</div>`}).join('');
  const I='<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/></svg>';
  openView(medal(I),t('wrapT',year),t('wrapSub'),
    bs.length?`<div class="wsum">${tiles.map(([ic,l,v])=>`<div><span class="wsi">${ic}</span><span class="wsl">${esc(cap(String(l)))}</span><b>${esc(String(v))}</b></div>`).join('')}</div>${mon}`:`<p class="lead">${t('wrapEmpty',year)}</p>`,true);
  /* la flecha (y el botón atrás del teléfono) vuelve a Estadísticas, en el mismo año */
  onViewDismiss=()=>{statsForm(year);return 'keep'};
  fitTileLabels();
  if(bs.length){
    /* para la imagen: lo mejor valorado primero (a igual valoración, por fecha) */
    const ranked=bs.slice().sort((a,z)=>((z.rating||0)-(a.rating||0))||(a.readAt-z.readAt));
    const months=byM.map((l,i)=>{const mp=l.reduce((a,b)=>a+pg(b),0),mt=l.reduce((a,b)=>a+tm(b),0),sm=[t('wrapBk',l.length)];if(mp)sm.push(mp.toLocaleString(CFG.lang)+' '+t('pagesU'));if(mt)sm.push(ft(mt));return {name:cap(mname.format(new Date(year,i,1))),sum:sm.join(' · '),books:l}});
    const info={months,year,title:t('wrapT',year),sub:t('wrapSub'),tiles:tiles.map(([ic,l,v])=>[cap(String(l)),String(v)]),books:ranked,moreW:t('wrapMoreW'),endT:[t('wrapBk',bs.length)].concat(totP>0?[totP.toLocaleString(CFG.lang)+' '+t('pagesU')]:[]).join(' · '),foot:'To be read'};
    /* botón de compartir en la cabecera; abre una hoja con las dos opciones */
    const hr=document.querySelector('#view .vhrow');
    if(hr){
      hr.insertAdjacentHTML('beforeend',`<button type="button" class="vback vact" id="wimg" aria-label="${esc(t('wrapShare'))}">${WI('<path d="M12 15V4M8 8l4-4 4 4M5 14v5h14v-5"/>').replace('width="18" height="18"','width="20" height="20"')}</button>`);
      $('#wimg').onclick=()=>{
        const IS=WI('<path d="M12 15V4M8 8l4-4 4 4M5 14v5h14v-5"/>').replace('width="18" height="18"','width="20" height="20"'),ID=WI('<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>').replace('width="18" height="18"','width="20" height="20"');
        const card=(k,lab,play)=>`<div class="wcard"><div class="wth${play?' v':''}"><i></i><i></i><i></i><i></i><i></i><i></i>${play?'<b></b>':''}</div><div class="wcl">${lab}</div>
          <div class="wci"><button type="button" class="wb main" data-a="share" data-k="${k}" aria-label="${esc(t('wrapShare'))}">${IS}</button><button type="button" class="wb" data-a="save" data-k="${k}" aria-label="${esc(t('wrapSave'))}">${ID}</button></div></div>`;
        openSheet(`<div class="sgrip"></div><div class="wcards">${card('img',t('wrapImgS'),0)}${card('vid',t('wrapVidS'),1)}</div>`);
        document.querySelectorAll('.wcards .wb').forEach(x=>x.onclick=()=>{const k=x.dataset.k,m=x.dataset.a;closeSheet();if(k==='img')wrapImage(info,m);else setTimeout(()=>wrapVideo(info,m),320)});
      };
    }
  }
}
function statsForm(yr){
  const I_ST='<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 20V11M12 20V4M19 20v-6"/></svg>';
  try{rdrPatchApply()}catch(e){}   /* lo último que anotó el lector (tiempo, progreso) entra antes de contar */
  const B=S.books,readB=B.filter(b=>stOf(b)==='read'),nReading=B.filter(b=>stOf(b)==='reading').length,nDropped=B.filter(b=>stOf(b)==='dropped').length,nUnread=B.filter(b=>stOf(b)==='unread').length;
  if(!B.length){openView(medal(I_ST),t('statsT'),t('statsSub'),`<p class="lead">${t('stEmpty')}</p>`,true);return}
  /* la barra se escala por libros LEÍDOS (no por el total que tienes en la lista) */
  const bar=(name,tot,rd,max,styleVars)=>`<div class="bar" ${styleVars!=null?`style="${styleVars}"`:''}><span class="bn">${esc(name)}</span><span class="bt2"><i style="width:${Math.max(4,Math.round(rd/max*100))}%"><b style="width:100%"></b></i></span><span class="bv">${rd}/${tot}</span></div>`;
  /* géneros */
  const gm=new Map();B.forEach(b=>gsOf(b).forEach(g=>{const o=gm.get(g)||{t:0,r:0};o.t++;if(stOf(b)==='read')o.r++;gm.set(g,o)}));
  const gl=[...gm.entries()].sort((a,b)=>b[1].r-a[1].r||b[1].t-a[1].t||coll.compare(gname(a[0]),gname(b[0]))).slice(0,8);
  const gmax=gl.length?Math.max(1,...gl.map(x=>x[1].r)):1;
  /* autores */
  const am=new Map();B.forEach(b=>{if(!b.author||b.author===t('unknown'))return;const k=b.author;const o=am.get(k)||{t:0,r:0};o.t++;if(stOf(b)==='read')o.r++;am.set(k,o)});
  const al=[...am.entries()].sort((a,b)=>b[1].r-a[1].r||b[1].t-a[1].t||coll.compare(a[0],b[0])).slice(0,5);
  const amax=al.length?Math.max(1,...al.map(x=>x[1].r)):1;
  /* meses, por año navegable */
  const now=new Date(),curYear=now.getFullYear();
  const datedYears=readB.filter(b=>b.readAt).map(b=>new Date(b.readAt).getFullYear());
  const hasAnyDated=datedYears.length>0;
  const undated=readB.filter(b=>!b.readAt).length;
  const minYear=hasAnyDated?Math.min(curYear,...datedYears):curYear,maxYear=hasAnyDated?Math.max(curYear,...datedYears):curYear;
  let statsYear=(yr&&yr>=minYear&&yr<=maxYear)?yr:maxYear;
  const mn=new Intl.DateTimeFormat(CFG.lang,{month:'narrow'});
  const monthsGrid=year=>{const ms=[];for(let m=0;m<12;m++)ms.push({m,n:0});
    readB.forEach(b=>{if(!b.readAt)return;const d=new Date(b.readAt);if(d.getFullYear()!==year)return;ms[d.getMonth()].n++});
    const mmax=Math.max(1,...ms.map(x=>x.n));
    return `<div class="months">${ms.map(x=>`<div class="${x.n?'':'z'}"><span>${x.n||''}</span><i style="height:${x.n?Math.max(8,Math.round(x.n/mmax*62)):3}px"></i><span>${esc(mn.format(new Date(year,x.m,1)))}</span></div>`).join('')}</div>`};
  /* longitud: solo sobre los libros LEÍDOS que tengan las páginas registradas.
     Si ninguno las tiene, la sección entera no se muestra. */
  const conPg=readB.filter(b=>b.pages>0);
  const lenRows=(()=>{
    if(!conPg.length)return '';
    const orden=conPg.slice().sort((a,b)=>a.pages-b.pages);
    const corto=orden[0],largo=orden[orden.length-1];
    const media=Math.round(conPg.reduce((s,b)=>s+b.pages,0)/conPg.length);
    const cv=b=>`<span class="cov sm">${b.cover?`<img src="${b.cover}" alt="" decoding="async">`:initial(b.title)}</span>`;
    const fila=(lbl,b)=>`<div class="lbk">${cv(b)}<span class="lbt"><small>${esc(lbl)}</small><b>${esc(b.title||'')}</b></span><span class="lbn">${b.pages.toLocaleString(CFG.lang)}<small>${t('pagesU')}</small></span></div>`;
    return `<div class="sec">${t('stLength')}</div>`
      +`<div class="avgbig"><b>${media.toLocaleString(CFG.lang)}</b><span>${t('stAvgOf')}</span></div>`
      +fila(t('stLongest'),largo)
      +(orden.length>1?fila(t('stShortest'),corto):'');
  })();
  /* resumen del año: libros leídos y suma de páginas. Solo cuenta las páginas que están registradas;
     si ningún libro leído ese año tiene el dato, la línea de páginas no se muestra. */
  const yearSum=year=>{const bs=readB.filter(b=>b.readAt&&new Date(b.readAt).getFullYear()===year);
    const pg=bs.reduce((s,b)=>s+(b.pages>0?b.pages:0),0);
    return `<div>${t('yrBooks')}: <b>${bs.length}</b></div>`+(pg>0?`<div>${t('yrPages')}: <b>${pg.toLocaleString(CFG.lang)}</b></div>`:'')};
  const months=hasAnyDated?`<div class="myear">
      <button type="button" class="yarr" id="yprev" aria-label="${t('yearPrev')}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg></button>
      <div class="mwrap"><div class="myrhead"><button type="button" class="ywrap" id="ywrap" aria-label="${t('wrapBtn')}"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg><span>Wrap</span></button><div class="myrlabel" id="myrlabel">${statsYear}</div><div class="myrsum" id="myrsum">${yearSum(statsYear)}</div></div><div id="mgrid">${monthsGrid(statsYear)}</div></div>
      <button type="button" class="yarr" id="ynext" aria-label="${t('yearNext')}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></button>
    </div>`:`<p class="note">${t('stNoDates')}</p>`;
  /* tiempo de lectura: sale del lector (cada libro guarda los segundos por día) */
  const fmtT=fmtTime;
  const dk=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  const dayTot={};B.forEach(b=>{if(b.rt)for(const k in b.rt)dayTot[k]=(dayTot[k]||0)+(+b.rt[k]||0)});
  const totAll=Object.values(dayTot).reduce((a,v)=>a+v,0);
  const timeSec=(()=>{
    if(totAll<20)return `<p class="note">${t('rtNone')}</p>`;
    const wd=new Intl.DateTimeFormat(CFG.lang,{weekday:'narrow'}),last=[];
    for(let i=6;i>=0;i--){const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()-i);last.push({d,s:dayTot[dk(d)]||0})}
    const wk=last.reduce((a,x)=>a+x.s,0),mx=Math.max(1,...last.map(x=>x.s));
    /* últimos libros abiertos: leyendo o terminados hace poco, ordenados por la última fecha con tiempo de lectura */
    const lastDay=b=>{let m='';if(b.rt)for(const k in b.rt)if((+b.rt[k]||0)>0&&k>m)m=k;return m};
    /* se calcula una vez por libro (dentro del orden se repetía miles de veces con bibliotecas grandes) */
    /* solo los que estás leyendo y los terminados en los últimos 30 días, y que tengan tiempo medido */
    const recent=b=>{const st=stOf(b);return st==='reading'||(st==='read'&&b.readAt&&now.getTime()-b.readAt<=30*864e5)};
    const lr=B.filter(recent).map(b=>({b,d:lastDay(b)})).filter(x=>x.d).map(x=>(x.s=rtSum(x.b),x)).sort((a,z)=>(z.d<a.d?-1:z.d>a.d?1:0)||z.s-a.s).slice(0,3).map(x=>x.b);
    return `<div class="tiles" style="grid-template-columns:repeat(3,1fr)">
        <div class="tile"><b>${fmtT(last[6].s)}</b><span>${t('rtToday')}</span></div>
        <div class="tile"><b>${fmtT(wk)}</b><span>${t('rtWeek')}</span></div>
        <div class="tile"><b>${fmtT(totAll)}</b><span>${t('rtTotal')}</span></div></div>
      <div class="months wk">${last.map(x=>`<div class="${x.s?'':'z'}"><span>${x.s?fmtT(Math.max(60,x.s)):''}</span><i style="height:${x.s?Math.max(8,Math.round(x.s/mx*62)):3}px"></i><span>${esc(wd.format(x.d))}</span></div>`).join('')}</div>
      <div class="note" style="text-align:center;font-size:12px;margin:6px 0 10px">${t('rtDayHint')}</div>
      ${lr.length?`<div class="sec">${t('rtLast')}</div>`+(lr.length===1
        ?`<div class="lbk">${lr.map(b=>`<span class="cov sm">${b.cover?`<img src="${b.cover}" alt="" decoding="async">`:initial(b.title)}</span><span class="lbt"><b>${esc(b.title||'')}</b></span><span class="lbn">${rtSum(b)>0?fmtT(Math.max(60,rtSum(b))):'—'}</span>`).join('')}</div>`
        :`<div class="lcards" style="grid-template-columns:repeat(${lr.length},minmax(0,1fr))">`+lr.map(b=>`<div class="lcard"><span class="cov">${b.cover?`<img src="${b.cover}" alt="" decoding="async">`:initial(b.title)}</span><span class="lct">${esc(b.title||'')}</span><b>${rtSum(b)>0?fmtT(Math.max(60,rtSum(b))):'—'}</b></div>`).join('')+`</div>`):''}`;
  })();
  openView(medal(I_ST),t('statsT'),t('statsSub'),`
    <div class="tiles">
      <div class="tile"><b>${readB.length}</b><span>${t('stRead')}</span></div>
      <div class="tile"><b>${nUnread}</b><span>${t('stPending')}</span></div>
      <div class="tile"><b>${nReading}</b><span>${t('stReading')}</span></div>
      <div class="tile"><b>${nDropped}</b><span>${t('stDropped')}</span></div>
    </div>
    <div class="sec">${t('stMonths')}</div>${months}${undated?`<p class="note" style="text-align:center">${t('stUndated',undated)}</p>`:''}
    <div class="sec">${t('rtT')}</div>${timeSec}
    <div class="sec">${t('stGenres')}</div>
    ${gl.length?gl.map(([g,o])=>bar(gname(g),o.t,o.r,gmax,gvars(g))).join(''):`<p class="note">${t('stNoGenres')}</p>`}
    ${al.length?`<div class="sec">${t('stAuthors')}</div>`+al.map(([a,o])=>bar(a,o.t,o.r,amax)).join(''):''}
    ${lenRows}
`,true);
  fitTileLabels();
  if(hasAnyDated){
    const hasYear=y=>readB.some(b=>b.readAt&&new Date(b.readAt).getFullYear()===y);
    const paintYear=()=>{$('#myrlabel').textContent=statsYear;$('#mgrid').innerHTML=monthsGrid(statsYear);$('#ywrap').style.visibility=hasYear(statsYear)?'':'hidden';
      $('#myrsum').innerHTML=yearSum(statsYear);
      $('#yprev').disabled=statsYear<=minYear;$('#ynext').disabled=statsYear>=maxYear};
    paintYear();
    $('#ywrap').onclick=()=>wrapForm(statsYear);
    $('#yprev').onclick=()=>{if(statsYear>minYear){statsYear--;paintYear()}};
    $('#ynext').onclick=()=>{if(statsYear<maxYear){statsYear++;paintYear()}};
  }
}

/* copia de seguridad .json (en el teléfono: hoja de compartir; en el navegador: descarga) */
async function exportBackup(){
  /* lo último que guardó el lector (progreso, subrayados…) se aplica antes de copiar */
  try{rdrSaveNow();rdrPatchApply()}catch(e){}
  /* ajustes del lector (tema, letra, márgenes…); el brillo es del aparato y no se copia */
  let rd=null;try{rd=JSON.parse(localStorage.getItem('por-leer-lector')||'null');if(rd&&typeof rd==='object'){delete rd.bright;delete rd._t}else rd=null}catch(e){rd=null}
  const json=JSON.stringify({app:'por-leer',version:VERSION,build:BUILD,date:new Date().toISOString(),settings:CFG,reader:rd||undefined,data:S},null,1);
  const name=`to-be-read-${dateInputVal(Date.now())}.json`;   /* fecha local (con UTC salía la de mañana por las noches) */
  if(CAP){
    try{await nativeSaveDownload(name,json,'application/json');toast(t('exported'));return}catch(e){}
    try{await nativeShareFile(name,json)}catch(e){toast(t('noExport'))}
    return;
  }
  let dl=null;try{dl=window.claude&&window.claude.use?await window.claude.use('downloads'):null}catch(e){}
  if(dl){try{await dl.save({filename:name,data:json});toast(t('exported'))}catch(e){if(e&&e.code!=='declined')toast(t('noExport'))}return}
  try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([json],{type:'application/json'}));a.download=name;
    document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast(t('exported'))}catch(e){toast(t('noExport'))}
}
/* ---- Ajustes ---- */
function sw(id,on){return `<button type="button" class="switch" role="switch" id="${id}" aria-checked="${on}"><span></span></button>`}
/* la sección del lector cambia según esté sin instalar, descargando o ya instalado */
let rdrBusy=false,rdrPct=-1,rdrUpd=false;
function rdrSection(){
  if(rdrBusy)return `<div class="srow"><div class="stx"><div>${t(rdrUpd?'lxUpdating':'lxDling')}</div><small>${rdrPct>=0?rdrPct+'%':'…'}</small></div></div>`;
  if(!rdrInstalled())return `<button type="button" class="srow" id="srdrget"><div class="stx"><div>${t('lxGet')}</div><small>${t('lxGetD')}</small></div><span class="sic">${SIC_DN}</span></button>`;
  return `<label class="srow" for="srdron"><div class="stx"><div>${t('lxOn')}</div><small>${t('lxOnD')}</small></div>${sw('srdron',rdrActive())}</label>`
    +((NATIVE&&rdrActive())?`<label class="srow" for="srdrwin"><div class="stx"><div>${t('lxWin')}</div><small>${t('lxWinD')}</small></div>${sw('srdrwin',CFG.rdrWin!==false)}</label>`:'')
    +(CFG.rdrVer?`<button type="button" class="srow" id="srdrdel"><div class="stx"><div>${t('lxDel')}</div><small>${t('lxDelD')}</small></div><span class="sic">${SIC_X}</span></button>`:'');
}
function rdrPaint(){const e=$('#srdr');if(e)e.innerHTML=rdrSection();rdrWire()}
function rdrWire(){
  const g=$('#srdrget');if(g)g.onclick=async()=>{
    if(rdrBusy)return;
    if(navigator.onLine===false){toast(t('lxErrOff'));return}
    if(!(CAP&&CAP.Filesystem)){toast(t('lxErrNative'));return}
    rdrBusy=true;rdrPct=-1;rdrPaint();
    try{await rdrInstall(p=>{rdrPct=p;const e=$('#srdr .stx small');if(e)e.textContent=p>=0?p+'%':'…'});
      rdrBusy=false;rdrPaint();toast(t('lxInstalled'))}
    catch(e){rdrBusy=false;rdrPaint();{const m=String(e&&e.message);toast(t(m==='offline'?'lxErrOff':m==='missing'?'lxErrMissing':m==='oldapk'?'lxErrOld':'lxErrNet'))}}
  };
  const s=$('#srdron');if(s)s.onclick=e=>{e.preventDefault();const v=!rdrActive();
    s.setAttribute('aria-checked',v);CFG.rdrOn=v;saveCfg();rdrPaint()};
  const w=$('#srdrwin');if(w)w.onclick=e=>{e.preventDefault();const v=CFG.rdrWin===false;
    w.setAttribute('aria-checked',v);CFG.rdrWin=v;saveCfg()};
  const d=$('#srdrdel');if(d)armDelete(d,async()=>{await rdrRemove();rdrPaint();toast(t('lxRemoved'))},null,t('lxDelSure'));
}
let cfgSnap=null;
/* ---------- Tema: claro / oscuro / sistema ---------- */
const MQ_DARK=window.matchMedia?matchMedia('(prefers-color-scheme: dark)'):null;
const thMin=v=>{const m=/^(\d{1,2}):(\d{2})$/.exec(v||'');return m?(+m[1])*60+(+m[2]):null};
function thNight(){const a=thMin(CFG.thA),b=thMin(CFG.thB);if(a==null||b==null||a===b)return null;const d=new Date(),n=d.getHours()*60+d.getMinutes();return a<b?(n>=a&&n<b):(n>=a||n<b)}
const effTheme=()=>{
  if(CFG.theme==='dark')return 'dark';if(CFG.theme==='light')return 'light';
  if(CFG.theme==='time'){const n=thNight();if(n!=null)return n?'dark':'light'}
  return (MQ_DARK&&MQ_DARK.matches)?'dark':'light'};
let themeLast=null;
/* avisa a la parte nativa (fondo de ventana y pantalla de inicio): modo y horas */
function nativeNight(){try{const fo=CAP&&CAP.FileOpener;if(fo&&fo.setNight)fo.setNight({mode:CFG.theme||'system',a:CFG.thA||'20:00',b:CFG.thB||'07:00'}).catch(()=>{})}catch(x){}}
function applyTheme(rerender){
  const e=effTheme();
  const root=document.documentElement,chg=themeLast!==null&&root.getAttribute('data-theme')!==e;
  if(chg){root.classList.add('tswitch');clearTimeout(applyTheme.t);applyTheme.t=setTimeout(()=>root.classList.remove('tswitch'),380)}
  root.setAttribute('data-theme',e);
  try{const m=document.querySelector('meta[name=theme-color]');if(m)m.setAttribute('content',e==='dark'?'#1b1222':'#ece3ef')}catch(x){}
  /* el color del tema entra al instante (son variables CSS); la lista, que recalcula los
     colores de los géneros, se repinta en el fotograma siguiente: en teléfonos lentos
     el cambio se ve inmediato en vez de quedarse trabado */
  if(e!==themeLast){const first=themeLast===null;themeLast=e;
    if(!first&&rerender){clearTimeout(applyTheme.r);applyTheme.r=setTimeout(()=>{try{render(false)}catch(x){}},0)}}
  nativeNight()
}
try{MQ_DARK&&MQ_DARK.addEventListener('change',()=>{if(CFG.theme==='system')applyTheme(true)})}catch(e){}
setInterval(()=>{if(CFG.theme==='time'&&!document.hidden)applyTheme(true)},30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&CFG.theme==='time')applyTheme(true)});
function applyCfg(){applyTheme(false);saveCfg();coll=new Intl.Collator(CFG.lang,{sensitivity:'base',numeric:true});applyStatic();render(false)}
/* iconos de los ajustes: todos del mismo tamaño (18 px) y trazo */
const SICS=(d,n)=>`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px">${d}</svg>`;
const SI_UP=SICS('<path d="M6 15l6-6 6 6"/>',12),SI_STAR=SICS('<path d="M12 3.5l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6L3.4 9.8l6-.8z"/>',13),SI_OK=SICS('<path d="M5 12.5l4.5 4.5L19 7.5"/>',14),SI_SWAP=SICS('<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',16);
const SIC=d=>`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const SIC_REF=SIC('<path d="M20 11a8 8 0 0 0-14.3-4.6L4 8.5M4 4v4.5h4.5M4 13a8 8 0 0 0 14.3 4.6l1.7-2.1M20 20v-4.5h-4.5"/>'),
  SIC_UP=SIC('<path d="M12 16V4M7 9l5-5 5 5M5 20h14"/>'),
  SIC_DN=SIC('<path d="M12 4v12M7 11l5 5 5-5M5 20h14"/>'),
  SIC_PLUS=SIC('<path d="M12 5v14M5 12h14"/>'),
  SIC_X=SIC('<path d="M6 6l12 12M18 6L6 18"/>'),
  SIC_TRASH=SIC('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12.5A1.5 1.5 0 0 0 8.5 21h7a1.5 1.5 0 0 0 1.5-1.5L18 7M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7"/>');
function settingsForm(){
  if(!cfgSnap)cfgSnap={...CFG};
  openView(medal(I_GEAR),t('settings'),t('setSub'),`
    <div class="sec">${t('language')}</div>
    <div class="seg" id="slang"><button type="button" data-l="es" aria-pressed="${CFG.lang==='es'}">Español</button><button type="button" data-l="en" aria-pressed="${CFG.lang==='en'}">English</button></div>
    <div class="sec">${t('themeT')}</div>
    <div class="seg four" id="stheme">${[['light',t('thLight'),'<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>'],['dark',t('thDark'),'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>'],['system',t('thSys'),'<circle cx="12" cy="12" r="8"/><path d="M12 4v16a8 8 0 0 0 0-16z" fill="currentColor"/>'],['time',t('thTime'),'<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>']].map(([k,l,d])=>`<button type="button" data-th="${k}" aria-pressed="${CFG.theme===k}">${SICS(d,16)}<span>${l}</span></button>`).join('')}</div>
    <div class="ndrow" id="sthtm"${CFG.theme==='time'?'':' hidden'} style="display:flex;align-items:center;gap:8px;margin:8px 2px 0"><span style="flex:1;color:var(--ink2);font-size:14px">${t('thFrom')}</span><input type="time" id="sthA" value="${CFG.thA||'20:00'}"><i>→</i><input type="time" id="sthB" value="${CFG.thB||'07:00'}"></div>
    <div class="sec">${t('sortT')}</div>
    <div class="group">
      <div class="srow"><div class="stx"><div>${t('sortDoneL')}</div></div>
        <select id="ssortdone" class="ssel"><option value="dateDesc">${t('sDateDesc')}</option><option value="dateAsc">${t('sDateAsc')}</option><option value="rating">${t('sRating')}</option><option value="alpha">${t('sAlpha')}</option><option value="type">${t('sType')}</option></select></div>
      <div class="srow"><div class="stx"><div>${t('sortPendL')}</div></div>
        <select id="ssortpend" class="ssel"><option value="alpha">${t('sAlpha')}</option><option value="rating">${t('sRating')}</option><option value="type">${t('sType')}</option></select></div>
      <div class="srow"><div class="stx"><div>${t('sortReadingL')}</div></div>
        <select id="ssortreading" class="ssel"><option value="alpha">${t('sAlpha')}</option><option value="rating">${t('sRating')}</option><option value="type">${t('sType')}</option></select></div>
      <div class="srow"><div class="stx"><div>${t('groupSortL')}</div></div>
        <select id="sgsort" class="ssel"><option value="alpha">${t('sAlpha')}</option><option value="date">${t('sDateDesc')}</option><option value="rating">${t('sRating')}</option></select></div>
    </div>
    <div class="sec">${t('list')}</div>
    <div class="group">
      <label class="srow" for="sread"><div class="stx"><div>${t('readLast')}</div><small>${t('readLastD')}</small></div>${sw('sread',CFG.readLast)}</label>
      <label class="srow" for="sdate"><div class="stx"><div>${t('innerDate')}</div><small>${t('innerDateD')}</small></div>${sw('sdate',CFG.innerDate)}</label>
      <label class="srow" for="sinner"><div class="stx"><div>${t('innerGen')}</div><small>${t('innerGenD')}</small></div>${sw('sinner',CFG.innerGen)}</label>
      <label class="srow" for="sasaga"><div class="stx"><div>${t('autoSaga')}</div><small>${t('autoSagaD')}</small></div>${sw('sasaga',CFG.autoSaga)}</label>
      <label class="srow" for="sstrike"><div class="stx"><div>${t('strike')}</div><small>${t('strikeD')}</small></div>${sw('sstrike',CFG.strike)}</label>
      <label class="srow" for="sopen"><div class="stx"><div>${t('autoOpen')}</div><small>${t('autoOpenD')}</small></div>${sw('sopen',CFG.autoOpen)}</label>
      <label class="srow" for="sexpr"><div class="stx"><div>${t('expandReading')}</div><small>${t('expandReadingD')}</small></div>${sw('sexpr',CFG.expandReading)}</label>
    </div>
    <div class="sec">${t('updT')}</div>
    <div class="group">
      <button type="button" class="srow" id="supd"><div class="stx"><div id="supdT"></div><small id="supdD"></small></div><span class="sic" id="supdS">${SIC_REF}</span></button>
      <label class="srow" for="snot"><div class="stx"><div>${t('updNotify')}</div><small>${t('updNotifyD')}</small></div>${sw('snot',CFG.updNotify)}</label>
    </div>
    <div class="sec">${t('lxT')}</div>
    <div class="group" id="srdr">${rdrSection()}</div>
    <div class="sec">${t('data')}</div>
    <div class="group">
      <button type="button" class="srow" id="sscan"><div class="stx"><div>${t('scT')}</div><small>${t('scD')}</small></div><span class="sic">${I_FOLD.replace('width="26" height="26"','width="18" height="18"')}</span></button>
      <button type="button" class="srow" id="spg"><div class="stx"><div>${t('pgRun')}</div><small>${t('pgRunD')}</small></div><span class="sic"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z"/></svg></span></button>
      <button type="button" class="srow" id="scov"><div class="stx"><div>${t('cvRun')}</div><small>${t('cvRunD')}</small></div><span class="sic"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="9" cy="9" r="1.6"/><path d="M20 16l-4.5-4.5L7 20"/></svg></span></button>
      <button type="button" class="srow" id="sshare"><div class="stx"><div>${t('share')}</div><small>${t('shareD')}</small></div><span class="sic"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.8l7.4-4.3M8.3 13.2l7.4 4.3"/></svg></span></button>
      <button type="button" class="srow" id="sexp"><div class="stx"><div>${t('export')}</div><small>${t('exportD')}</small></div><span class="sic">${SIC_UP}</span></button>
      <button type="button" class="srow" id="simp"><div class="stx"><div>${t('importB')}</div><small>${t('importD')}</small></div><span class="sic">${SIC_DN}</span></button>
      <button type="button" class="srow" id="sadd"><div class="stx"><div>${t('addJson')}</div><small>${t('addJsonD')}</small></div><span class="sic">${SIC_PLUS}</span></button>
      <button type="button" class="srow danger" id="swipe"><div class="stx"><div class="wl">${t('wipe')}</div><small>${t('wipeD')}</small></div><span class="sic">${SIC_TRASH}</span></button>
    </div>
    <div class="sec">${t('about')}</div>
    <div class="group"><div class="srow"><div class="stx"><div>${t('app')} · ${t('version')} ${VERSION} <span style="color:var(--ink2)">(build ${BUILD})</span></div><small>${t('stats',S.books.length,S.sagas.length,S.universes.length)}<br>${t('storage')}</small></div></div></div>
    <div style="height:8px"></div>`,true);
  $('#ssortpend').value=CFG.sortPend;$('#ssortreading').value=CFG.sortReading;$('#ssortdone').value=CFG.sortDone;$('#sgsort').value=CFG.groupSort;
  const set=(k,v)=>{CFG[k]=v;saveCfg();render(false)};
  $('#slang').onclick=e=>{const x=e.target.closest('[data-l]');if(!x||x.dataset.l===CFG.lang)return;
    CFG.lang=x.dataset.l;applyCfg();try{updWatch(!!CFG.updNotify,false)}catch(e){}const st=vGet();settingsForm();vSet(st)};
  $('#ssortpend').onchange=e=>set('sortPend',e.target.value);
  $('#ssortreading').onchange=e=>set('sortReading',e.target.value);
  $('#ssortdone').onchange=e=>set('sortDone',e.target.value);
  $('#sgsort').onchange=e=>set('groupSort',e.target.value);
  [['sread','readLast'],['sdate','innerDate'],['sstrike','strike'],['sinner','innerGen'],['sasaga','autoSaga'],['sopen','autoOpen'],['sexpr','expandReading'],['snot','updNotify']].forEach(([id,k])=>{$('#'+id).onclick=async e=>{e.preventDefault();const sw=e.currentTarget,v=!CFG[k];sw.setAttribute('aria-checked',v);
    /* el aviso en segundo plano necesita el permiso de notificaciones de Android: se pide al encenderlo */
    if(k==='updNotify'){const ok=await updWatch(v,true);if(!ok){sw.setAttribute('aria-checked','false');toast(t('updNotifDenied'));return}}
    if(k==='autoOpen'||k==='expandReading')ui.open={};set(k,v)}});
  $('#stheme').onclick=e=>{const x=e.target.closest('[data-th]');if(!x)return;CFG.theme=x.dataset.th;saveCfg();
    $('#stheme').querySelectorAll('[data-th]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.th===CFG.theme)));
    const tm=$('#sthtm');if(tm)tm.hidden=CFG.theme!=='time';applyTheme(true)};
  [['#sthA','thA'],['#sthB','thB']].forEach(([q,k])=>{const i=$(q);if(i)i.onchange=()=>{if(/^\d{1,2}:\d{2}$/.test(i.value)){CFG[k]=i.value;saveCfg();applyTheme(true);nativeNight()}}});
  updPaint();$('#supd').onclick=updClick;
  $('#sexp').onclick=exportBackup;
  armDelete($('#simp'),()=>{const fi=$('#jsonfile');fi.onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
    try{const j=JSON.parse(await f.text()),d=j.data||j;if(!Array.isArray(d.books)||!Array.isArray(d.sagas))throw 0;
      S=migrate({books:d.books,sagas:d.sagas,universes:d.universes,gcolors:d.gcolors});if(j.settings&&typeof j.settings==='object'){CFG=Object.assign({},DEF,j.settings);if(j.settings.sortReading===undefined&&j.settings.sortPend!==undefined)CFG.sortReading=j.settings.sortPend;cfgFix(CFG);applyCfg()}if(j.reader&&typeof j.reader==='object'&&!Array.isArray(j.reader)){try{const o=Object.assign({},j.reader);delete o.bright;const cur=JSON.parse(localStorage.getItem('por-leer-lector')||'{}');if(cur&&cur.bright!=null)o.bright=cur.bright;o._t=Date.now();localStorage.setItem('por-leer-lector',JSON.stringify(o))}catch(e){}}ui.open={};render();closeView();toast(t('imported'))}catch(err){toast(t('badBackup'))}};fi.click()},null,t('impSure'));
  rdrWire();
  $('#spg').onclick=()=>pagesForm(true);
  $('#scov').onclick=()=>coversForm();
  $('#sscan').onclick=()=>{cfgSnap=null;saveCfg();scanStart()};
  $('#sadd').onclick=()=>{const fi=$('#jsonfile');fi.onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
    try{
      const j=JSON.parse(await f.text()),d=j.data||j;
      if(!Array.isArray(d.books))throw 0;
      const sagasIn=Array.isArray(d.sagas)?d.sagas:[],unisIn=Array.isArray(d.universes)?d.universes:[];
      /* Para no duplicar nada: un universo o serie que ya tengas (mismo nombre y autor) se reutiliza
         en vez de crearse otra vez, y un libro que ya tengas (mismo ISBN, o mismo título y autor)
         se salta. Así importar el mismo archivo dos veces no te llena la lista de repetidos. */
      const kNom=(n,a)=>norm(n||'')+'|'+norm(a||'');
      const kLib=b=>b.isbn?('i:'+b.isbn):('t:'+norm(b.title||'')+'|'+norm(b.author||''));
      const uYa=new Map(S.universes.map(u=>[kNom(u.name,u.author),u.id]));
      const sYa=new Map(S.sagas.map(s=>[kNom(s.name,s.author),s.id]));
      const bYa=new Set(S.books.map(kLib));
      const uMap=new Map(),sMap=new Map(),newUnis=[],newSagas=[];
      unisIn.forEach(u=>{const k=kNom(u.name,u.author);
        if(uYa.has(k)){uMap.set(u.id,uYa.get(k));return}
        const nid=uid();uMap.set(u.id,nid);uYa.set(k,nid);newUnis.push({...u,id:nid})});
      sagasIn.forEach(s=>{const k=kNom(s.name,s.author);
        if(sYa.has(k)){sMap.set(s.id,sYa.get(k));return}
        const nid=uid();sMap.set(s.id,nid);sYa.set(k,nid);
        newSagas.push({...s,id:nid,universeId:s.universeId&&uMap.has(s.universeId)?uMap.get(s.universeId):''})});
      let saltados=0;
      const newBooksRaw=[];
      d.books.forEach(b=>{const k=kLib(b);
        if(bYa.has(k)){saltados++;return}
        bYa.add(k);
        newBooksRaw.push({...b,id:uid(),sagaId:b.sagaId&&sMap.has(b.sagaId)?sMap.get(b.sagaId):'',universeId:b.universeId&&uMap.has(b.universeId)?uMap.get(b.universeId):''})});
      const mig=migrate({books:newBooksRaw,sagas:[],universes:[],gcolors:d.gcolors});
      /* los colores de géneros propios del archivo se suman sin pisar los que ya tengas */
      if(!S.gcolors)S.gcolors={};
      Object.keys(mig.gcolors).forEach(k=>{if(S.gcolors[k]==null)S.gcolors[k]=mig.gcolors[k]});
      /* una serie o universo que llegó pero cuyos libros se saltaron todos no aporta nada */
      const usadaS=new Set(mig.books.map(b=>b.sagaId).filter(Boolean));
      const usadaU=new Set(mig.books.map(b=>b.universeId).filter(Boolean).concat(newSagas.filter(s=>usadaS.has(s.id)).map(s=>s.universeId).filter(Boolean)));
      S.universes=S.universes.concat(newUnis.filter(u=>usadaU.has(u.id)));
      S.sagas=S.sagas.concat(newSagas.filter(s=>usadaS.has(s.id)));
      S.books=S.books.concat(mig.books);
      ui.open={};render();closeView();toast(saltados?t('addedJsonSkip',mig.books.length,saltados):t('addedJson',mig.books.length));
    }catch(err){toast(t('badBackup'))}};fi.click()};
  $('#swipe').onclick=()=>confirmDlg(t('wipeQ',S.books.length,S.sagas.length),t('wipeOk'),()=>{S.books.forEach(b=>(FS.del(b.file),FS.del(b.file2)));S={books:[],sagas:[],universes:[],gcolors:{}};ui.open={};render();closeView();toast(t('wiped'))});
  /* Los ajustes se guardan en cuanto los cambias: salir (Listo, flecha o atrás) no deshace nada.
     Solo se repinta la lista si cambió algo que afecta a cómo se abren los grupos. */
  const leave=()=>{const snap=cfgSnap;cfgSnap=null;saveCfg();
    if(snap&&(snap.autoOpen!==CFG.autoOpen||snap.expandReading!==CFG.expandReading)){ui.open={};render(false)}};
  $('#sshare').onclick=()=>{leave();shareForm()};
  onViewDismiss=leave;
}

/* ---- Actualizaciones desde GitHub Releases ---- */
const REPO='oliveA3/to-be-read-releases'; /* repo PÚBLICO solo de descargas; el código fuente vive en to-be-read (privado o público, aparte) */
let UPD=null,updBusy=false,updPct=-1;
const cmpVer=(a,b)=>{const x=String(a).split('.').map(Number),y=String(b).split('.').map(Number);for(let i=0;i<3;i++){const d=(x[i]||0)-(y[i]||0);if(d)return d>0?1:-1}return 0};
const updBadge=()=>{const g=$('#gear');if(g)g.classList.toggle('upd',!!(UPD&&UPD.url))};
async function checkUpdate(){
  if(navigator.onLine===false)return 'offline';
  const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),8000);
  try{
    const r=await fetch('https://api.github.com/repos/'+REPO+'/releases/latest',{signal:ctl.signal,headers:{Accept:'application/vnd.github+json'}});
    if(!r.ok)throw 0;const j=await r.json();
    const m=/(\d+\.\d+\.\d+)(?:-build(\d+))?/.exec(j.tag_name||'');if(!m)throw 0;
    const ver=m[1],bld=m[2]?+m[2]:0,newer=bld?bld>BUILD:cmpVer(ver,VERSION)>0;
    const a=(j.assets||[]).find(x=>/\.apk$/i.test(x.name||''));
    UPD=newer&&a?{ver,bld,url:a.browser_download_url,page:j.html_url,lector:!!CFG.rdrVer&&(j.assets||[]).some(x=>/^lector\.zip$/i.test(x.name||''))}:{none:true};
    try{localStorage.setItem('por-leer-upd',String(Date.now()))}catch(e){}
    updBadge();return 'ok';
  }catch(e){return 'fail'}finally{clearTimeout(to)}
}
const updPlugin=()=>(CAP&&CAP.FileOpener)||(window.Capacitor&&window.Capacitor.registerPlugin?window.Capacitor.registerPlugin('FileOpener'):null);
async function installUpdate(onProg){
  const fo=CAP?updPlugin():null;
  if(!fo){window.open(UPD.page||UPD.url,'_blank');return 'web'}
  let h=null;
  try{
    try{h=await fo.addListener('updateProgress',e=>onProg&&onProg(e.pct))}catch(e){}
    await fo.installUpdate({url:UPD.url});return 'ok';
  }catch(e){return /needs_permission/.test(String(e&&(e.message||e)))?'perm':'fail'}
  finally{try{h&&h.remove()}catch(e){}}
}
function updPaint(msg){
  const T=$('#supdT'),D=$('#supdD'),I=$('#supdS');if(!T)return;
  I.className='sic';
  if(msg){T.textContent=msg;D.textContent='';I.innerHTML=SIC_REF;return}
  if(updPct>=0){T.textContent=t('updDl');D.textContent='';I.className='sic pill';I.textContent=updPct+'%';return}
  if(UPD&&UPD.url){T.textContent=t('updNew',UPD.ver,UPD.bld);D.textContent=UPD.lector?t('updWithLx'):'';I.className='sic pill';I.textContent=CAP?t('updGetBtn'):t('updOpenBtn');return}
  T.textContent=UPD&&UPD.none?t('updNone'):t('updCheck');D.textContent=t('updInst',VERSION+' (build '+BUILD+')');I.innerHTML=SIC_REF;
}
async function updClick(){
  if(updBusy)return;
  updBusy=true;
  try{
    if(UPD&&UPD.url){
      updPct=0;updPaint();
      const r=await installUpdate(p=>{updPct=p;updPaint()});updPct=-1;
      if(r==='perm')toast(t('updNeedPerm'));else if(r==='fail')toast(t('updDlFail'));else if(r==='ok')toast(t('updOpened'));
      updPaint();return;
    }
    updPaint(t('updChecking'));
    const r=await checkUpdate();
    if(r==='offline')toast(t('updOffline'));else if(r==='fail')toast(t('updFail'));
    updPaint();
  }finally{updBusy=false}
}
/* Aviso diario en segundo plano (Android): alarma + notificación, sin abrir la app.
   on = encender/apagar; ask = pedir el permiso de notificaciones si falta. Devuelve false si se encendió sin permiso. */
async function updWatch(on,ask){
  const fo=CAP?updPlugin():null;
  if(!fo||!fo.updateWatch)return true;
  try{
    if(on){
      const r=await fo.notifPerm({ask:!!ask});
      if(!r||!r.granted)return !ask;      /* sin permiso: no se enciende (si se pidió, el interruptor vuelve a apagarse) */
    }
    await fo.updateWatch({on:!!on,repo:REPO,title:t('updNotifTitle'),text:t('updNotifText','%s')});
    return true;
  }catch(e){return true}
}
/* al abrir la app: deja la alarma como indica el ajuste. Si el ajuste ya venía encendido y nunca se pidió el permiso, se pide una vez */
async function updWatchBoot(){
  if(!CAP)return;
  let asked=false;try{asked=!!localStorage.getItem('por-leer-notifask')}catch(e){}
  await updWatch(!!CFG.updNotify,!!CFG.updNotify&&!asked);
  if(CFG.updNotify&&!asked){try{localStorage.setItem('por-leer-notifask','1')}catch(e){}}
}
/* al tocar la notificación la app se abre en Ajustes, con la fila de actualizar a la vista */
async function openUpdateRow(){
  try{closeMenu()}catch(e){}try{closeSheet()}catch(e){}
  settingsForm();
  const go=()=>{const r=$('#supd');if(r)r.scrollIntoView({block:'center'})};
  setTimeout(go,150);
  if(!(UPD&&UPD.url)){await checkUpdate();updPaint()}
  setTimeout(go,300);
}
function wireNotifOpen(){
  const fo=CAP?updPlugin():null;
  if(!fo||!fo.launchAction)return;
  try{fo.addListener('openAction',async e=>{try{await fo.launchAction()}catch(x){}if(e&&e.action==='update')openUpdateRow()})}catch(e){}
  fo.launchAction().then(r=>{if(r&&r.action==='update')setTimeout(openUpdateRow,700)}).catch(()=>{});
}
/* red muy lenta o "ahorro de datos": lo de fondo se deja para otro momento
   (lo que pidas a mano sigue funcionando igual) */
function slowNet(){try{const c=navigator.connection;return !!(c&&(c.saveData||/^(slow-)?2g$/.test(c.effectiveType||'')))}catch(e){return false}}
function autoUpdateCheck(){
  if(!CAP||!CFG.updNotify||navigator.onLine===false||slowNet())return;
  let last=0;try{last=+localStorage.getItem('por-leer-upd')||0}catch(e){}
  if(Date.now()-last<12*3600*1000)return;
  const autoUpd=async()=>{if(bgHold(autoUpd))return;if(await checkUpdate()==='ok'&&UPD&&UPD.url)toast(t('updAvail',UPD.ver))};
  setTimeout(autoUpd,3000);
}

/* ---- Compartir lista (formato "[X] Título (n) - Autor [5.0]") ---- */
function shareText(opt){
  const rows=[];const r1=v=>v>0?` [${(Math.round(v*2)/2).toFixed(1)}]`:'';
  const bookLine=b=>({done:fin(b),name:b.title,rating:rat(b),recent:idx(b),line:`[${stOf(b)==='read'?'X':stOf(b)==='dropped'?'-':' '}] ${b.title} - ${b.author}${fin(b)?r1(rat(b)):''}`});
  S.sagas.forEach(s=>{const all=booksOf(s.id);const done=all.length>0&&all.every(fin);
    /* saga a medio leer: cada libro en su línea */
    if(all.some(fin)&&!done){all.forEach(b=>rows.push(bookLine(b)));return}
    rows.push({done,name:s.name,rating:sagaRating(s)||0,recent:all.length?Math.max(...all.map(idx)):-1,line:`[${done?'X':' '}] ${s.name}${all.length>1?` (${all.length})`:''} - ${s.author}${done?r1(sagaRating(s)):''}`})});
  S.books.filter(b=>!saga(b.sagaId)).forEach(b=>rows.push(bookLine(b)));
  const f=rows.filter(x=>x.done?opt.read:opt.unread);sortItems(f);
  return f.map(x=>x.line).join('\n');
}
function shareForm(){
  const opt={unread:true,read:true};
  openSheet(mini('<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.8l7.4-4.3M8.3 13.2l7.4 4.3"/></svg>',t('share'),t('shareSub'),null,`
    <div class="chk mchk" id="shinc"><span class="mlbl">${t('incl')}</span><button type="button" class="chip" data-k="unread" aria-pressed="true">${t('incUnread')}</button><button type="button" class="chip" data-k="read" aria-pressed="true">${t('incRead')}</button></div>
    <textarea class="sharetxt" id="shtxt" readonly spellcheck="false"></textarea>
    <div class="btns mbtns" id="shbtns"><button type="button" class="btn" id="shcopy"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>${t('copy')}</button><button type="button" class="btn main" id="shgo"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V4M8 8l4-4 4 4M5 14v5h14v-5"/></svg>${t('shareNow')}</button></div>`));
  const upd=()=>{$('#shtxt').value=shareText(opt)};upd();
  $('#shinc').onclick=e=>{const x=e.target.closest('[data-k]');if(!x)return;const k=x.dataset.k,o=k==='read'?'unread':'read';if(opt[k]&&!opt[o])return;opt[k]=!opt[k];x.setAttribute('aria-pressed',opt[k]);upd()};
  const txt=()=>$('#shtxt').value;
  $('#shgo').onclick=async()=>{if(CAP){try{await CAP.Share.share({title:t('shareTitle'),text:txt(),dialogTitle:t('share')})}catch(e){if(!/cancel/i.test(String(e&&(e.message||e))))$('#shcopy').click()}return}if(navigator.share){try{await navigator.share({title:t('shareTitle'),text:txt()})}catch(e){if(e&&e.name!=='AbortError')$('#shcopy').click()}}else $('#shcopy').click()};
  $('#shcopy').onclick=async()=>{
    try{await navigator.clipboard.writeText(txt());toast(t('copied'));return}catch(e){}
    const ta=$('#shtxt');ta.removeAttribute('readonly');ta.focus();ta.select();ta.setSelectionRange(0,ta.value.length);
    let ok=false;try{ok=document.execCommand('copy')}catch(e){}ta.setAttribute('readonly','');toast(ok?t('copied'):t('noCopy'));
  };
}

/* ---------- importar .epub / .pdf ---------- */
/* Portadas ligeras: si una portada pesa demasiado se reduce (tamaño y calidad) hasta que quede pequeña */
function shrink(url,w=200,max=16000){return new Promise((res,rej)=>{const im=new Image();im.onload=()=>{
  const nw=im.naturalWidth||w,nh=im.naturalHeight||Math.round(w*1.5);let out='';
  for(const [sw,q] of [[w,.7],[Math.round(w*.85),.6],[Math.round(w*.7),.5],[Math.round(w*.6),.42]]){
    const ww=Math.max(24,Math.min(sw,nw)),c=document.createElement('canvas');c.width=ww;c.height=Math.max(1,Math.round(nh/nw*ww));
    c.getContext('2d').drawImage(im,0,0,c.width,c.height);out=c.toDataURL('image/jpeg',q);if(out.length<=max)break}
  res(out)};im.onerror=rej;im.src=url})}
/* Al abrir la app, las portadas guardadas que pesen mucho se reducen poco a poco */
const slimTried=new Set();
/* tareas de fondo: si el lector está abierto (esta ventana oculta) no se hace nada y se retoman al volver */
let bgWait=null;
const bgHold=fn=>{if(document.hidden){bgWait=fn;return true}return false};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&bgWait){const f=bgWait;bgWait=null;setTimeout(f,1500)}});
async function slimCovers(){
  if(bgHold(slimCovers))return;
  const todo=()=>S.books.filter(b=>b.cover&&b.cover.length>40000&&!slimTried.has(b.id));
  const big=todo().slice(0,20);if(!big.length)return;
  let ch=false;
  for(const b of big){if(document.hidden){bgWait=slimCovers;break}slimTried.add(b.id);try{const n=await shrink(b.cover,200);if(n.length<b.cover.length){b.cover=n;ch=true}}catch(e){}}
  if(ch){save();render(false)}
  if(todo().length)setTimeout(slimCovers,3000);
}
const fileRF=f=>({size:f.size,async read(o,l){return new Uint8Array(await f.slice(o,o+l).arrayBuffer())}});
/* Lee un .epub (zip) por trozos: directorio central + solo los archivos que se necesitan */
async function rangeZip(rf){
  await lib('lib/jszip.min.js');
  const tl=Math.min(rf.size,65557),tail=await rf.read(rf.size-tl,tl);
  let e=-1;for(let i=tail.length-22;i>=0;i--){if(tail[i]===0x50&&tail[i+1]===0x4b&&tail[i+2]===5&&tail[i+3]===6){e=i;break}}
  if(e<0)throw new Error('zip');
  const tv=new DataView(tail.buffer,tail.byteOffset,tail.byteLength);
  const n=tv.getUint16(e+10,true),cdSize=tv.getUint32(e+12,true),cdOff=tv.getUint32(e+16,true);
  if(cdSize===0xFFFFFFFF||cdOff===0xFFFFFFFF||cdSize>24*1048576)throw new Error('zip');
  const cd=await rf.read(cdOff,cdSize),dv=new DataView(cd.buffer,cd.byteOffset,cd.byteLength),dec=new TextDecoder(),ent=new Map();
  for(let p=0,k=0;k<n&&p+46<=cd.length;k++){
    if(dv.getUint32(p,true)!==0x02014b50)break;
    const nl=dv.getUint16(p+28,true),el=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true);
    ent.set(dec.decode(cd.subarray(p+46,p+46+nl)),{rec:cd.subarray(p,p+46+nl),csize:dv.getUint32(p+20,true),usize:dv.getUint32(p+24,true),off:dv.getUint32(p+42,true),nl});
    p+=46+nl+el+cl;
  }
  return {file(name){
    const en=ent.get(name);if(!en)return null;
    return {async async(type){
      if(en.csize>24*1048576)throw new Error('big');
      const lh=await rf.read(en.off,30),lv=new DataView(lh.buffer,lh.byteOffset,lh.byteLength);
      const data=await rf.read(en.off+30+lv.getUint16(26,true)+lv.getUint16(28,true),en.csize);
      /* mini-zip con un solo archivo, para que JSZip lo descomprima */
      const nl=en.nl,name8=en.rec.subarray(46,46+nl),lhLen=30+nl,cdLen=46+nl,total=lhLen+en.csize+cdLen+22,out=new Uint8Array(total),ov=new DataView(out.buffer);
      const r=en.rec,rv=new DataView(r.buffer,r.byteOffset,r.byteLength);
      ov.setUint32(0,0x04034b50,true);ov.setUint16(4,20,true);ov.setUint16(6,rv.getUint16(8,true)&~8,true);ov.setUint16(8,rv.getUint16(10,true),true);
      ov.setUint16(10,rv.getUint16(12,true),true);ov.setUint16(12,rv.getUint16(14,true),true);ov.setUint32(14,rv.getUint32(16,true),true);
      ov.setUint32(18,en.csize,true);ov.setUint32(22,en.usize,true);ov.setUint16(26,nl,true);ov.setUint16(28,0,true);
      out.set(name8,30);out.set(data,lhLen);
      const c0=lhLen+en.csize;out.set(r.subarray(0,cdLen),c0);
      ov.setUint16(c0+8,rv.getUint16(8,true)&~8,true);ov.setUint16(c0+30,0,true);ov.setUint16(c0+32,0,true);ov.setUint32(c0+42,0,true);
      const e0=c0+cdLen;ov.setUint32(e0,0x06054b50,true);ov.setUint16(e0+8,1,true);ov.setUint16(e0+10,1,true);ov.setUint32(e0+12,cdLen,true);ov.setUint32(e0+16,c0,true);
      const z=await JSZip.loadAsync(out);return z.file(dec.decode(name8)).async(type);
    }};
  }};
}
/* light = solo los datos de texto (sin portada): es lo que usa el escaneo de carpeta, que lee muchos archivos */
async function readEpub(file,light){
  await lib('lib/jszip.min.js');
  /* un archivo ya en memoria también se lee por trozos: JSZip lo recorrería entero (lento con libros grandes) */
  let zip=null;
  if(file.rf)zip=await rangeZip(file.rf);
  else{try{zip=await rangeZip({size:file.size,async read(o,l){return new Uint8Array(await file.slice(o,o+l).arrayBuffer())}})}catch(e){zip=await JSZip.loadAsync(file)}}
  const P=new DOMParser();
  const cx=P.parseFromString(await zip.file('META-INF/container.xml').async('string'),'application/xml');
  const opfPath=cx.querySelector('rootfile').getAttribute('full-path');
  const opf=P.parseFromString(await zip.file(opfPath).async('string'),'application/xml');
  const g=n=>{const e=opf.getElementsByTagNameNS('*',n)[0];return e?e.textContent.trim():''};
  const out={fromFile:true,title:g('title'),author:g('creator')};
  /* idioma del archivo ('es-ES' -> 'es'): es lo que decide qué versión es la principal al emparejar dos idiomas */
  {const lg=g('language');if(lg)out.lang=lg.trim().toLowerCase().slice(0,2)}
  /* ISBN: casi todos los EPUB lo traen en un <dc:identifier>; solo vale si pasa el dígito de control */
  try{for(const e of opf.getElementsByTagNameNS('*','identifier')){
    const tx=(e.textContent||'').trim().replace(/isbn/ig,'');
    if(/uuid|calibre|google|amazon|mobi-asin|[0-9a-f]{8}-[0-9a-f]{4}/i.test(tx))continue;
    const d=tx.replace(/[^0-9Xx]/g,'');
    if(d.length===10||d.length===13){const k=isbnOk(d);if(k){out.isbn=k;break}}
  }}catch(e){}
  let series='',ix='';
  opf.querySelectorAll('meta').forEach(m=>{
    const n=m.getAttribute('name'),p=m.getAttribute('property');
    if(n==='calibre:series')series=m.getAttribute('content');
    if(n==='calibre:series_index')ix=m.getAttribute('content');
    if(p==='belongs-to-collection'&&!series)series=m.textContent.trim();
    if(p==='group-position'&&!ix)ix=m.textContent.trim();
  });
  if(series){out.sagaName=series;if(ix&&!isNaN(parseFloat(ix)))out.sagaOrder=parseFloat(ix)}
  if(light)return out;
  try{
    const items=[...opf.getElementsByTagName('item')];
    let it=items.find(i=>(i.getAttribute('properties')||'').includes('cover-image'));
    if(!it){const cm=[...opf.querySelectorAll('meta')].find(m=>m.getAttribute('name')==='cover');
      if(cm)it=items.find(i=>i.getAttribute('id')===cm.getAttribute('content'))}
    if(!it)it=items.find(i=>/cover/i.test(i.getAttribute('id')||'')&&/image/.test(i.getAttribute('media-type')||''));
    const dir=opfPath.includes('/')?opfPath.slice(0,opfPath.lastIndexOf('/')+1):'';
    const fileOf=(base,href)=>{const parts=[];(base+decodeURIComponent(String(href).split('#')[0])).split('/').forEach(p=>{if(p==='..')parts.pop();else if(p&&p!=='.')parts.push(p)});return zip.file(parts.join('/'))};
    /* lee una imagen del epub y la ajusta al tamaño de portada (si una falla, se prueba la siguiente) */
    const imgOf=async(f,mt)=>{try{const blob=new Blob([await f.async('uint8array')],{type:mt||'image/jpeg'});const u=URL.createObjectURL(blob);try{return await shrink(u)}finally{URL.revokeObjectURL(u)}}catch(e){return ''}};
    const cands=[];
    if(it)cands.push(it);
    items.forEach(i=>{if(i!==it&&/image/.test(i.getAttribute('media-type')||'')&&/cover|portada|front/i.test((i.getAttribute('id')||'')+' '+(i.getAttribute('href')||'')))cands.push(i)});
    for(const c of cands.slice(0,4)){
      const mt=c.getAttribute('media-type')||'';
      if(/image/.test(mt)){const f=fileOf(dir,c.getAttribute('href'));if(f){const u=await imgOf(f,mt);if(u){out.cover=u;break}}}
      else if(/html/.test(mt)){
        /* la «portada» apunta a una página: se toma la primera imagen que lleva */
        const f=fileOf(dir,c.getAttribute('href'));if(!f)continue;
        const hd=P.parseFromString(await f.async('string'),'text/html'),im=hd.querySelector('img,image');
        const src=im&&(im.getAttribute('src')||im.getAttribute('xlink:href')||im.getAttribute('href'));
        if(src){const base=dir+(c.getAttribute('href').includes('/')?c.getAttribute('href').slice(0,c.getAttribute('href').lastIndexOf('/')+1):'');
          const g2=fileOf(base,src);if(g2){const u=await imgOf(g2,'image/jpeg');if(u){out.cover=u;break}}}
      }
    }
  }catch(e){}
  return out;
}
async function readPdf(file){
  const pdfjsLib=await import(new URL('lib/pdf.min.js',document.baseURI).href);
  if(!globalThis.pdfjsWorker)globalThis.pdfjsWorker=await import(new URL('lib/pdf.worker.min.js',document.baseURI).href);
  let src;
  if(file.rf){
    const rf=file.rf,tr=new pdfjsLib.PDFDataRangeTransport(rf.size,await rf.read(0,Math.min(rf.size,65536)));
    tr.requestDataRange=(b,e)=>{rf.read(b,Math.min(e,rf.size)-b).then(c=>tr.onDataRange(b,c),()=>{})};
    src={range:tr,length:rf.size,disableAutoFetch:true,disableStream:true,isEvalSupported:false};
  }else src={data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false};
  const task=pdfjsLib.getDocument(src);
  const pdf=await Promise.race([task.promise,new Promise((_,ko)=>setTimeout(()=>ko(new Error('timeout')),30000))]);
  const info=((await pdf.getMetadata()).info)||{};
  const out={fromFile:true,title:(info.Title||'').trim(),author:(info.Author||'').trim()};
  try{
    const page=await pdf.getPage(1),v0=page.getViewport({scale:1}),v=page.getViewport({scale:300/v0.width});
    const c=document.createElement('canvas');c.width=v.width;c.height=v.height;
    await page.render({canvasContext:c.getContext('2d'),viewport:v}).promise;
    out.cover=await shrink(c.toDataURL('image/jpeg',.8));
  }catch(e){}
  return out;
}
/* Lee los metadatos de un archivo ya elegido (epub/pdf) sin nunca tirar error: si algo falla,
   devuelve al menos el título sacado del nombre del archivo. Se usa al elegir el archivo
   y también al "recargar datos" de uno ya adjunto, para que ambos caminos se comporten igual. */
async function readMetaSafe(reader,base){
  let meta;
  try{
    meta=await reader();
    /* el archivo sí se pudo leer: si no trae serie, intentamos encontrarla por título (no bloquea el guardado si falla) */
    if(meta.title&&!meta.sagaName){try{const sg=await lookupSeriesByTitle(meta.title,meta.author);if(sg&&sg.name){meta.sagaName=sg.name;if(sg.order!=null&&meta.sagaOrder==null)meta.sagaOrder=sg.order}}catch(e){}}
    if(!meta.title)meta.title=base;
  }catch(err){meta={fromFile:true,title:base};
    const why=String((err&&(err.message||err))||'?').slice(0,60);
    toast(t('noMeta')+' ['+why+']')}
  return meta;
}
async function processPicked(f,ref0,cb){
  const ext=f.name.split('.').pop().toLowerCase();
  if(ext!=='epub'&&ext!=='pdf'){toast(t('pickFile'));if(ref0)FS.del(ref0);return}
  toast(t('reading'));
  const base=f.name.replace(/\.\w+$/,'').replace(/[_]+/g,' ');
  const src=f.rf||(f.size>MAXMETA?fileRF(f):null),rd=x=>ext==='epub'?readEpub(x):readPdf(x);
  const meta=await readMetaSafe(async()=>{
    if(src){
      try{return await rd({rf:src})}
      catch(e1){if(f.fallback)return await rd(await f.fallback());throw e1}
    }
    return await rd(f);
  },base);
  let ref=ref0;
  if(!ref){try{ref=await FS.put(uid(),f)}catch(err){toast(t('fileSaveFail'))}}
  if(cb){await cb(f,meta,ref);return}
  toast(t('detectedT'));
  if(curFill&&$('#sheet').classList.contains('on')&&$('.fromfile[for]')){if($('#bt').value.trim()&&meta.title===base)delete meta.title;curFill(meta,f.name,ref)}
  else bookForm(null,Object.assign(meta,{file:ref}));
}
$('#file').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';const cb=pickTarget;pickTarget=null;if(!f)return;
  await processPicked(f,null,cb);
};

/* ---------- eventos ---------- */
function closeMenu(){$('#menu').classList.remove('on');$('#fab').classList.remove('on')}
$('#fab').onclick=()=>{$('#menu').classList.toggle('on');$('#fab').classList.toggle('on')};
$('#statsbtn').onclick=()=>{closeMenu();statsForm()};
$('#gear').onclick=()=>{closeMenu();settingsForm()};
$('#sharebtn').onclick=()=>{closeMenu();shareForm()};
let qT;$('#q').addEventListener('input',e=>{clearTimeout(qT);qT=setTimeout(()=>{ui.q=e.target.value.trim();render(false)},160)});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('.ghead'))e.target.click();if(e.key==='Escape'){if(window.__LECTOR__&&window.__LECTOR__.isOpen())return;if($('#covv'))closeCovView();else if(document.querySelector('.cfm'))document.querySelector('.cfm').click();else if($('#sheet').classList.contains('on'))dismissSheet();else if(viewOpen())dismissView()}});
document.addEventListener('click',e=>{
  if(e.target.closest('#sheet'))return;
  const x=e.target.closest('[data-a]');
  if(!e.target.closest('#menu,#fab'))closeMenu();
  if(!x)return;
  const a=x.dataset.a,id=x.dataset.id;
  if(a==='status-book')return statusForm(book(id));
  if(a==='open-file')return openBookFile(book(id));
  if(a==='rate-book')return rateForm(book(id));
  if(a==='edit-book')return bookForm(book(id));
  if(a==='edit-saga')return sagaForm(saga(id));
  if(a==='edit-uni')return uniForm(uni(id));
  if(a==='toggle-open'){const card=x.parentElement;const op=!card.classList.contains('open');ui.open[id]=op;
    if(op&&LAZY.has(id)){const gb=card.querySelector(':scope>.gbody>.gbin');if(gb)fillLazy(gb,LAZY.get(id)());LAZY.delete(id)}
    card.classList.toggle('open',op);
    /* el desliz de entrada solo se pone al abrir y se quita enseguida para no dejar la capa gráfica activa */
    if(op){card.classList.add('opening');clearTimeout(card._ot);card._ot=setTimeout(()=>card.classList.remove('opening'),260)}
    return}
  if(a==='genre-tag'){const g=x.dataset.g;ui.genres=(ui.genres.length===1&&ui.genres[0]===g)?[]:[g];render(false);return}
  if(a==='tgdone')return toggleRank(2);
  if(a==='tgpend')return toggleRank(1);
  if(a==='status'){ui.status=[x.dataset.k];render(false);return}
  if(a==='filters')return filterForm();
  if(a==='new-book'){closeMenu();return bookForm(null)}
  if(a==='new-saga'){closeMenu();return sagaForm(null)}
  if(a==='new-uni'){closeMenu();return uniForm(null)}
  if(a==='scan-folder'){closeMenu();return scanStart()}
  if(a==='import'){setTimeout(closeMenu,50)}
});
if(CAP&&CAP.App)CAP.App.addListener('backButton',()=>{if(window.__LECTOR__&&window.__LECTOR__.isOpen()){if(!(window.__LECTOR__.back&&window.__LECTOR__.back()))window.__LECTOR__.close()}else if($('#scan').classList.contains('on'))closeScanner();else if($('#covv'))closeCovView();else if(document.querySelector('.cfm'))document.querySelector('.cfm').click();else if($('#sheet').classList.contains('on'))dismissSheet();else if(viewOpen())dismissView();else if($('#menu').classList.contains('on'))closeMenu();else CAP.App.exitApp()});

/* ---------- mantener pulsado: reordenar o sacar de una saga/universo ---------- */
(function(){
  const list=$('#list'),bar=$('#dragbar');
  let pend=null,tm=null,D=null,swallowAt=0,rafId=0,lastY=0,lastX=0;
  const cancel=()=>{clearTimeout(tm);tm=null;pend=null};
  const parentOf=grp=>grp[0]==='s'?saga(grp.slice(2)):uni(grp.slice(2));
  const objOf=dk=>dk[0]==='b'?book(dk.slice(2)):saga(dk.slice(2));
  list.addEventListener('pointerdown',e=>{
    if(D||!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0))return;
    const el=e.target.closest('[data-dk]');if(!el)return;
    if(e.target.closest('.pen,.seal,.br,.tag'))return;
    cancel();pend={el,x:e.clientX,y:e.clientY};lastY=e.clientY;lastX=e.clientX;
    tm=setTimeout(begin,430);
  });
  document.addEventListener('pointermove',e=>{
    lastY=e.clientY;lastX=e.clientX;
    if(pend&&!D){if(Math.abs(e.clientX-pend.x)>9||Math.abs(e.clientY-pend.y)>9)cancel();return}
    if(D){update()}
  });
  document.addEventListener('touchmove',e=>{if(D&&e.cancelable)e.preventDefault()},{passive:false});
  list.addEventListener('contextmenu',e=>{if(pend||D)e.preventDefault()});
  document.addEventListener('click',e=>{if(performance.now()-swallowAt<450){e.preventDefault();e.stopPropagation()}},true);
  function begin(){
    tm=null;if(!pend)return;const el=pend.el;pend=null;
    if(filtering()){toast(t('dragNoFilter'));return}
    const grp=el.dataset.grp||'',sibs=grp?[...list.querySelectorAll('[data-grp="'+grp+'"]')]:[el];
    if(sibs.length<1)return;
    const sy=scrollY,r=sibs.map(x=>{const b=x.getBoundingClientRect();return {top:b.top+sy,h:b.height}});
    const i0=sibs.indexOf(el),cs=getComputedStyle(el);
    const cb=grp?el.parentElement.getBoundingClientRect():{top:0,bottom:0};
    D={el,grp,dk:el.dataset.dk,sibs,r,i0,ni:i0,out:false,y0:lastY,s0:sy,
       h:r[i0].h+(parseFloat(cs.marginTop)||0)+(parseFloat(cs.marginBottom)||0),
       ctop:cb.top+sy,cbot:cb.bottom+sy,pname:grp?((parentOf(grp)||{}).name||''):'',tgt:null,tgtKey:null};
    document.body.classList.add('dragging');
    D.anc=[];for(let n=el.parentElement;n&&n!==list;n=n.parentElement){if(n.classList&&n.classList.contains('card')){n.classList.add('dg-anc');D.anc.push(n)}}
    sibs.forEach(x=>{if(x!==el)x.classList.add('dsib')});el.classList.add('lift');
    try{navigator.vibrate&&navigator.vibrate(18)}catch(_){}
    bar.textContent=grp?t('dragMove'):t('dragFree');bar.classList.remove('out');bar.classList.add('on');
    loop();update();
  }
  function update(){
    if(!D)return;
    const sy=scrollY,dy=(lastY-D.y0)+(sy-D.s0);
    D.el.style.transform='translateY('+dy+'px)';
    const c=D.r[D.i0].top+D.r[D.i0].h/2+dy;
    let ni=0;D.r.forEach((q,j)=>{if(j!==D.i0&&q.top+q.h/2<c)ni++});
    const py=lastY+sy;
    let out=D.grp?(py<D.ctop-30||py>D.cbot+30):false;
    /* ¿está encima de una saga/universo donde se pueda meter? (solo fuera de su propio contenedor) */
    let tgt=null;
    if(!D.grp||out){
      const isBook=D.dk[0]==='b';
      const els=document.elementsFromPoint(lastX,lastY);
      for(const e0 of els){
        if(D.el.contains(e0))continue;
        let n=e0.closest('[data-drop]');
        while(n){const k=n.dataset.drop;
          if(!D.el.contains(n)&&k!==D.grp&&(isBook||k[0]==='u')){tgt=n;break}
          n=n.parentElement?n.parentElement.closest('[data-drop]'):null}
        if(tgt)break;
      }
    }
    if(tgt!==D.tgt){
      if(D.tgt)D.tgt.classList.remove('droptgt');
      D.tgt=tgt;D.tgtKey=tgt?tgt.dataset.drop:null;
      if(tgt)tgt.classList.add('droptgt');
    }
    if(tgt){const o=D.tgtKey[0]==='s'?saga(D.tgtKey.slice(2)):uni(D.tgtKey.slice(2));
      bar.textContent=t('dragInto',(o&&o.name)||'');bar.classList.remove('out');D.el.classList.remove('out');D.out=false;out=false}
    else if(out!==D.out||D.was!==(tgt?1:0)){D.out=out;D.el.classList.toggle('out',out);bar.classList.toggle('out',out);bar.textContent=out?t('dragOut',D.pname):(D.grp?t('dragMove'):t('dragFree'))}
    D.was=tgt?1:0;
    if(out||tgt)ni=D.i0;
    D.ni=ni;
    D.sibs.forEach((x,j)=>{if(j===D.i0)return;let sh=0;
      if(ni>D.i0&&j>D.i0&&j<=ni)sh=-D.h;else if(ni<D.i0&&j>=ni&&j<D.i0)sh=D.h;
      x.style.transform=sh?'translateY('+sh+'px)':''});
  }
  function loop(){
    cancelAnimationFrame(rafId);
    const f=()=>{if(!D)return;const H=innerHeight;
      if(Math.abs(lastY-D.y0)>10)D.moved=true;
      if(D.moved){if(lastY<110)scrollBy(0,-Math.min(16,(110-lastY)/6+2));else if(lastY>H-140)scrollBy(0,Math.min(16,(lastY-(H-140))/6+2))}
      update();rafId=requestAnimationFrame(f)};
    rafId=requestAnimationFrame(f);
  }
  function finish(ok){
    cancel();if(!D)return;const d=D;D=null;cancelAnimationFrame(rafId);
    d.sibs.forEach(x=>{x.style.transform='';x.classList.remove('dsib')});
    d.el.style.transform='';d.el.classList.remove('lift','out');
    document.body.classList.remove('dragging');bar.classList.remove('on');(d.anc||[]).forEach(n=>n.classList.remove('dg-anc'));
    swallowAt=performance.now();
    if(d.tgt)d.tgt.classList.remove('droptgt');
    if(!ok)return;
    if(d.tgtKey){
      const o=objOf(d.dk);if(!o)return;const id=d.tgtKey.slice(2);
      if(d.tgtKey[0]==='s'){
        const mx=Math.max(0,...booksOf(id).map(x=>+x.sagaOrder||0));
        o.sagaId=id;o.sagaOrder=mx+1;o.universeId='';o.universeOrder=null;
      }else{
        const mx=Math.max(0,...S.sagas.filter(x=>x.universeId===id).map(x=>+x.universeOrder||0),...looseOf(id).map(x=>+x.universeOrder||0));
        if(d.dk[0]==='b'){o.sagaId='';o.sagaOrder=null}
        o.universeId=id;o.universeOrder=mx+1;
      }
      ui.open[id]=true;
      const tg=d.tgtKey[0]==='s'?saga(id):uni(id);
      render();toast(t('movedInto',(tg&&tg.name)||''));return;
    }
    if(d.out){
      const o=objOf(d.dk);if(!o)return;
      if(d.dk[0]==='b'){
        if(d.grp[0]==='s'){const sg=saga(o.sagaId);o.sagaId='';o.sagaOrder=null;
          if(sg&&sg.universeId){o.universeId=sg.universeId;o.universeOrder=null}}
        else{o.universeId='';o.universeOrder=null}
      }else{o.universeId='';o.universeOrder=null}
      render();toast(t('takenOut',d.pname));return;
    }
    if(d.ni!==d.i0){
      const order=d.sibs.map(x=>x.dataset.dk);const [m]=order.splice(d.i0,1);order.splice(d.ni,0,m);
      order.forEach((k,i)=>{const o=objOf(k);if(!o)return;if(d.grp[0]==='s')o.sagaOrder=i+1;else o.universeOrder=i+1});
      render();toast(t('reordered'));
    }
  }
  document.addEventListener('pointerup',()=>finish(true));
  document.addEventListener('pointercancel',()=>finish(false));
  addEventListener('blur',()=>finish(false));
})();
(function(){const st=$('#stick'),se=$('#sent');
  try{new IntersectionObserver(en=>{st.classList.toggle('on',!en[0].isIntersecting)},{threshold:0}).observe(se)}catch(e){}})();
/* el puente queda listo desde el principio (es solo asignar un objeto); así el módulo
   del lector puede cargarse por cualquier vía sin depender del orden */
rdrBridge();
applyTheme(false);applyStatic();
render(false);
bootStore().then(()=>{setTimeout(slimCovers,4000);checkFileLinks();
  /* si ya dijiste "ahora no" no se vuelve a preguntar sola (queda la fila en Ajustes);
     y si no falta ningún libro, pagesForm ni siquiera abre nada */
  if(!CFG.pgSkip)setTimeout(()=>pagesForm(false),2500);
});
autoUpdateCheck();
setTimeout(()=>{try{updWatchBoot()}catch(e){}try{wireNotifOpen()}catch(e){}},1200);
/* Si el lector está instalado pero es de una versión anterior a la app (porque la app se actualizó),
   se baja el lector nuevo en segundo plano. Si el lector no está instalado no se hace nada. */
function rdrAutoUpdate(){
  if(!CAP||!CFG.rdrVer||CFG.rdrVer===VERSION||navigator.onLine===false)return;
  /* con la red muy lenta o en ahorro de datos no se descarga sola: se deja para la próxima
     vez que abras la app con buena conexión (en Ajustes puedes actualizarlo a mano cuando quieras) */
  if(slowNet())return;
  setTimeout(async()=>{
    if(rdrBusy||document.hidden||slowNet())return;
    /* mientras se actualiza, la sección del lector en Ajustes lo dice */
    rdrBusy=true;rdrUpd=true;rdrPct=-1;rdrPaint();
    try{await rdrInstall(p=>{rdrPct=p;const e=$('#srdr .stx small');if(e)e.textContent=p>=0?p+'%':'…'});toast(t('lxUpdated'))}catch(e){}
    rdrBusy=false;rdrUpd=false;rdrPaint();
  },5000);
}
rdrAutoUpdate();
