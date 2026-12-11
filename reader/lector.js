/* ------------------------------------------------------------------
   Lector integrado de "To be read" — módulo opcional.
   No se carga nunca al arrancar la app: solo cuando se abre un libro
   con el lector activado. Se apoya en el puente window.TBR que expone
   la app base (JSZip por trozos, acceso al archivo, textos, ajustes).
   ------------------------------------------------------------------ */
(() => {
'use strict';
const API = window.TBR;
if (!API) { console.warn('[lector] falta el puente TBR'); return; }
const { FS, lib, book, save, t, esc, norm, toast, CFG } = API;

const $ = (s, r) => (r || document).querySelector(s);
const SVG = (d, w) => `<svg width="${w || 21}" height="${w || 21}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const I = {
  rl:   SVG('<path d="M15 6l-6 6 6 6"/>', 16),
  rr:   SVG('<path d="M9 6l6 6-6 6"/>', 16),
  dn:   SVG('<path d="M6 9l6 6 6-6"/>', 18),
  back: SVG('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
  toc:  SVG('<path d="M3 6h11M3 12h11M3 18h11"/><circle cx="19" cy="6" r=".9" fill="currentColor"/><circle cx="19" cy="12" r=".9" fill="currentColor"/><circle cx="19" cy="18" r=".9" fill="currentColor"/>'),
  find: SVG('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>'),
  findbk: SVG('<path d="M2.5 9.5c2.1-.9 4.4-.9 6.3.4V21c-1.9-1.2-4.2-1.2-6.3-.3z"/><path d="M8.8 9.9c1.9-1.3 4.1-1.4 6-.6V20c-2-.8-4.1-.7-6 .9"/><circle cx="16" cy="8" r="4.3" fill="var(--lx-bar,#fff)"/><path d="M19.2 11.2l3 3"/>', 20),
  aa:   SVG('<path d="M3 6c2.6-1 5.4-1 8 .6V20c-2.6-1.6-5.4-1.6-8-.6z"/><path d="M11 6.6c2-1.2 4-1.4 6-.9"/><path d="M20.5 9.5l-7.7 7.7-3 .6.6-3 7.7-7.7a1.4 1.4 0 0 1 2 0l.4.4a1.4 1.4 0 0 1 0 2z" fill="var(--lx-bar,#fff)"/><path d="M17.4 8.6l2.1 2.1"/>'),
  rot:  SVG('<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M3 9a8 8 0 0 1 3-4M21 15a8 8 0 0 1-3 4"/>'),
  bm:   SVG('<path d="M6 3h12v18l-6-4.5L6 21z"/>'),
  chk: SVG('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 18),
  chev: SVG('<path d="M9 6l6 6-6 6"/>', 16),
  dl: SVG('<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', 18),
  more: SVG('<circle cx="12" cy="5" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="12" cy="19" r="1.2"/>'),
  play: SVG('<path d="M7 4l13 8-13 8z"/>', 20),
  pause: SVG('<path d="M8 4v16M16 4v16"/>', 20),
  stop: SVG('<rect x="5" y="5" width="14" height="14" rx="2"/>', 20),
  x:    SVG('<path d="M6 6l12 12M18 6L6 18"/>', 18),
};

/* ---------- textos propios del módulo (con respaldo en los de la app) ---------- */
const X = {
  es: {
    pdfPage: n => `Página ${n}`, pdfPages: 'Páginas', pdfInv: 'Invertir colores en oscuro', pdfOn: 'Sí', pdfOff: 'No',
    pdfInvHint: 'En los temas oscuros la página se invierte (texto claro sobre fondo oscuro). Las imágenes pueden verse en negativo.',
    pdfFit: 'Ajuste de la página', pdfFitPage: 'Entera', pdfFitWidth: 'Al ancho',
    pdfZoomHint: 'Pellizca para hacer zoom. Doble toque en el centro: acercar o volver.',
    pdfGoPh: n => `Ir a la página (1–${n})`, pdfNoToc: 'Este PDF no tiene índice.', pdfTabToc: 'Índice',
    pdfNoText: 'Sin resultados. Si el PDF es un escaneo (solo imágenes) no tiene texto que buscar.',
    lxAnimCurl: 'Pasar hoja', lxMode: 'Modo de lectura', lxModePage: 'Páginas', lxModeScroll: 'Desplazar',
    tabCh: 'Capítulos', tabMarks: 'Marcadores', tabNotes: 'Subrayados',
    noMarks: 'Aún no hay marcadores. Toca el marcador de arriba para guardar esta página.',
    noNotes: 'Aún no hay subrayados. Mantén pulsado un texto para subrayarlo o ponerle una nota.',
    bmAdd: 'Marcador guardado', bmDel: 'Marcador quitado', bm: 'Marcador',
    more: 'Más', listen: 'Escuchar en voz alta', stopListen: 'Detener la lectura',
    noTts: 'Este teléfono no tiene voz para leer en voz alta',
    swapHere: 'Cambiar de versión desde aquí', selNext: 'Seguir seleccionando en la página siguiente', selPrev: 'Seguir seleccionando en la página anterior', addWidget: 'Añadir widget al escritorio', widgetAsk: 'Confirma en el cuadro de Android para colocarlo', widgetNo: 'Tu pantalla de inicio no permite añadirlo sola. Añade el widget «To be read» desde la lista de widgets y mostrará este libro', widgetBad: 'No se pudo crear el widget', qcard: 'Tarjeta', qMeta: 'Mostrar título y autor', qShare: 'Compartir', qSave: 'Guardar', qSaved: 'Imagen guardada en Descargas', qBad: 'No se pudo crear la imagen', markAs: 'Marcar como…', stUnread: 'Por leer', stReading: 'Leyendo', stRead: 'Leído', stDropped: 'Abandonado', markedAs: x => `Marcado como «${x}»`, lxSbar: 'Barra de estado', sbHide: 'Oculta', sbShow: 'Visible', qSize: 'Tamaño de letra', qAuto: 'Auto', imgSave: 'Descargar imagen', imgSaved: 'Imagen guardada en Descargas', imgBad: 'No se pudo guardar la imagen', covSave: 'Guardar portada', covSaved: 'Portada guardada en Descargas', covBad: 'No se pudo guardar la portada', lxFg: 'Color de letra', lxFont: 'Tipo de letra', fgAuto: 'Del tema', lxParas: 'Párrafos', parInd: 'Con sangría', parSp: 'Separados', tr: 'Traducir', tabLooks: 'Búsquedas', noLooks: 'Aquí saldrán las palabras y frases que busques en el diccionario o traduzcas.', kD: 'Diccionario', kT: 'Traducción', noTr: 'No hay ninguna app de traducción. Texto copiado', again: 'Buscar otra vez', lxCols: 'Columnas en horizontal', lxChb: 'Barra de progreso del capítulo', colsTwo: 'Dos', colsOne: 'Una', bright: 'Brillo', brAuto: 'Auto', noDict: 'No hay ninguna app de diccionario. Palabra copiada', about: 'Acerca del documento', share: 'Compartir archivo', pageOf: (a, b) => `${a} de ${b}`, pgShort: n => `pág. ${n}`, orient: 'Girar pantalla', needApk: 'Esto necesita la última versión de la app (instala el APK nuevo)', shareBad: 'No se pudo compartir el archivo',
    aTitle: 'Título', aAuthor: 'Autor', aPub: 'Editorial', aLang: 'Idioma', aDate: 'Fecha', aId: 'Identificador', aSubj: 'Temas', aDesc: 'Descripción', aRights: 'Derechos', aVer: 'Versión de EPUB', aCh: 'Capítulos', aFile: 'Archivo', aSize: 'Tamaño', aNone: 'Este archivo no trae datos', addVer: 'Añadir otra versión (bilingüe)', delVer: 'Quitar la segunda versión',
    verPrep: 'Preparando las dos versiones…', verAdded: 'Versión añadida. Toca ES/EN para cambiar',
    verBad: 'No pude leer ese epub', verDel: 'Segunda versión quitada', verAsk: 'Elige el mismo libro en otro idioma',
    note: 'Nota', notePh: 'Escribe una nota…', save: 'Guardar', del: 'Eliminar', edit: 'Editar',
    dict: 'Diccionario', dictPick: 'Elige tu diccionario', trPick: 'Elige tu traductor', pickHint: 'Se usará siempre esta app. Para cambiarla, mantén pulsado el botón.', pickHow: 'Última forma de abrirla', pickSys: 'Preguntar cada vez (selector de Android)', pickNone: 'No encontré apps instaladas para esto.', copy: 'Copiar', copied: 'Copiado', dictPaste: 'Palabra copiada: pégala en el buscador del diccionario', hlDel: 'Quitar',
    c_y: 'Amarillo', c_g: 'Verde', c_b: 'Azul', c_p: 'Rosa',
    relink: 'Elegir el archivo otra vez', finished: 'Llegaste al final del libro', rdAsk: '¿Marcar este libro como leyendo?', wayAsk: '¿Salió la palabra buscada?', wayYes: 'Sí', wayNext: 'Probar otra forma', pickNext: n => `En ${n} no sale la palabra: probar otra forma`, rdYes: 'Sí, leyendo', markRead: 'Marcar como leído', notNow: 'Ahora no', finT: 'Has completado', finSub: 'Terminaste este libro', finTime: 'Tiempo leído', finDaysAll: 'Días en total', finDaysRd: 'Días leyendo', finHl: 'Subrayados', finRate: 'Tu valoración', finNotePh: 'Un comentario sobre el libro (opcional)', finDone: 'Listo', finHr: 'h', finLess: '<1 min', schT: 'Modo según la hora', schOff: 'Apagado', schSys: 'Del sistema', schTime: 'Horario', schFrom: 'De noche, desde / hasta', schNight: 'Tema de noche', schDayT: 'Tema de día', schBr: 'Brillo de noche', schNoBr: 'sin cambios', schHint: 'De día se usa el tema de día y vuelve tu brillo de siempre.', srPrev: 'Resultado anterior', srNext: 'Resultado siguiente', srList: 'Volver a la lista de resultados', srExit: 'Salir de la búsqueda', markedRead: 'Marcado como leído', prevCh: 'Capítulo anterior', nextCh: 'Capítulo siguiente', speed: 'Velocidad', speaking: 'Leyendo en voz alta',
    ver: n => n === 0 ? 'Versión 1' : 'Versión 2',
  },
  en: {
    pdfPage: n => `Page ${n}`, pdfPages: 'Pages', pdfInv: 'Invert colors in dark', pdfOn: 'On', pdfOff: 'Off',
    pdfInvHint: 'In dark themes the page is inverted (light text on a dark background). Images may look like negatives.',
    pdfFit: 'Page fit', pdfFitPage: 'Whole page', pdfFitWidth: 'Fit width',
    pdfZoomHint: 'Pinch to zoom. Double-tap the center to zoom in or back.',
    pdfGoPh: n => `Go to page (1–${n})`, pdfNoToc: 'This PDF has no table of contents.', pdfTabToc: 'Contents',
    pdfNoText: 'No results. If the PDF is a scan (images only) it has no text to search.',
    lxAnimCurl: 'Page curl', lxMode: 'Reading mode', lxModePage: 'Pages', lxModeScroll: 'Scroll',
    tabCh: 'Chapters', tabMarks: 'Bookmarks', tabNotes: 'Highlights',
    noMarks: 'No bookmarks yet. Tap the bookmark above to save this page.',
    noNotes: 'No highlights yet. Long-press some text to highlight it or add a note.',
    bmAdd: 'Bookmark saved', bmDel: 'Bookmark removed', bm: 'Bookmark',
    more: 'More', listen: 'Read aloud', stopListen: 'Stop reading',
    noTts: 'This phone has no voice to read aloud',
    swapHere: 'Switch version from here', selNext: 'Keep selecting on the next page', selPrev: 'Keep selecting on the previous page', addWidget: 'Add widget to home screen', widgetAsk: 'Confirm in the Android dialog to place it', widgetNo: 'Your home screen can’t add it automatically. Add the “To be read” widget from the widget list and it will show this book', widgetBad: 'Couldn’t create the widget', qcard: 'Card', qMeta: 'Show title and author', qShare: 'Share', qSave: 'Save', qSaved: 'Image saved to Downloads', qBad: 'Couldn’t create the image', markAs: 'Mark as…', stUnread: 'To read', stReading: 'Reading', stRead: 'Read', stDropped: 'Dropped', markedAs: x => `Marked as “${x}”`, lxSbar: 'Status bar', sbHide: 'Hidden', sbShow: 'Visible', qSize: 'Font size', qAuto: 'Auto', imgSave: 'Download image', imgSaved: 'Image saved to Downloads', imgBad: 'Couldn’t save the image', covSave: 'Save cover', covSaved: 'Cover saved to Downloads', covBad: 'Couldn’t save the cover', lxFg: 'Text colour', lxFont: 'Font', fgAuto: 'From theme', lxParas: 'Paragraphs', parInd: 'Indented', parSp: 'Spaced', tr: 'Translate', tabLooks: 'Lookups', noLooks: 'Words and phrases you look up in the dictionary or translate will show up here.', kD: 'Dictionary', kT: 'Translation', noTr: 'No translator app found. Text copied', again: 'Look up again', lxCols: 'Columns in landscape', lxChb: 'Chapter progress bar', colsTwo: 'Two', colsOne: 'One', bright: 'Brightness', brAuto: 'Auto', noDict: 'No dictionary app found. Word copied', about: 'About document', share: 'Share file', pageOf: (a, b) => `${a} of ${b}`, pgShort: n => `p. ${n}`, orient: 'Rotate screen', needApk: 'This needs the latest app version (install the new APK)', shareBad: 'Could not share the file',
    aTitle: 'Title', aAuthor: 'Author', aPub: 'Publisher', aLang: 'Language', aDate: 'Date', aId: 'Identifier', aSubj: 'Subjects', aDesc: 'Description', aRights: 'Rights', aVer: 'EPUB version', aCh: 'Chapters', aFile: 'File', aSize: 'Size', aNone: 'This file has no data', addVer: 'Add another version (bilingual)', delVer: 'Remove the second version',
    verPrep: 'Preparing both versions…', verAdded: 'Version added. Tap ES/EN to switch',
    verBad: 'Couldn’t read that epub', verDel: 'Second version removed', verAsk: 'Pick the same book in another language',
    note: 'Note', notePh: 'Write a note…', save: 'Save', del: 'Delete', edit: 'Edit',
    dict: 'Dictionary', dictPick: 'Choose your dictionary', trPick: 'Choose your translator', pickHint: 'This app will always be used. To change it, press and hold the button.', pickHow: 'Last way it was opened', pickSys: 'Ask every time (Android chooser)', pickNone: 'No installed apps found for this.', copy: 'Copy', copied: 'Copied', dictPaste: 'Word copied: paste it in the dictionary’s search box', hlDel: 'Remove',
    c_y: 'Yellow', c_g: 'Green', c_b: 'Blue', c_p: 'Pink',
    relink: 'Pick the file again', finished: 'You reached the end of the book', rdAsk: 'Mark this book as reading?', wayAsk: 'Did the word show up?', wayYes: 'Yes', wayNext: 'Try another way', pickNext: n => `The word doesn’t show up in ${n}: try another way`, rdYes: 'Yes, reading', markRead: 'Mark as read', notNow: 'Not now', finT: 'You completed', finSub: 'You finished this book', finTime: 'Time read', finDaysAll: 'Days in total', finDaysRd: 'Days reading', finHl: 'Highlights', finRate: 'Your rating', finNotePh: 'A comment about the book (optional)', finDone: 'Done', finHr: 'h', finLess: '<1 min', schT: 'Mode by time of day', schOff: 'Off', schSys: 'System', schTime: 'Schedule', schFrom: 'Night, from / to', schNight: 'Night theme', schDayT: 'Day theme', schBr: 'Night brightness', schNoBr: 'unchanged', schHint: 'By day the day theme is used and your usual brightness comes back.', srPrev: 'Previous result', srNext: 'Next result', srList: 'Back to the results list', srExit: 'Leave search', markedRead: 'Marked as read', prevCh: 'Previous chapter', nextCh: 'Next chapter', speed: 'Speed', speaking: 'Reading aloud',
    ver: n => n === 0 ? 'Version 1' : 'Version 2',
  }
};
const isEn = () => { try { return API.I18N && API.I18N.en && API.I18N.en.back === t('back') && API.I18N.es.back !== t('back'); } catch (e) { return false; } };
const T = (k, ...a) => {
  const v = X[isEn() ? 'en' : 'es'][k];
  if (v === undefined) return t(k, ...a);
  return typeof v === 'function' ? v(...a) : v;
};

const DEF = { theme:'light', fs:18, lh:1.55, pad:22, anim:'slide', dim:0, mode:'page', rate:1, cols:2, bright:null, paras:'indent', fg:'', font:'serif', sbar:'hide', chb:'hide', sch:'off', schA:'20:00', schB:'07:00', schTh:'dark', schDay:'light', schBr:25, schS:'', dayTh:'', dayBr:null };
const CK = 'por-leer-lector';
let P = (() => { try { return Object.assign({}, DEF, JSON.parse(localStorage.getItem(CK) || '{}')); } catch (e) { return { ...DEF }; } })();
if (P.anim === 'fade') P.anim = 'slide';   /* el efecto "desvanecer" ya no existe */
/* Ajustes globales: se guardan en localStorage y en una copia nativa; al abrir cualquier libro se toma la más reciente */
const savePrefs = () => {
  P._t = Date.now();
  let j = ''; try { j = JSON.stringify(P); localStorage.setItem(CK, j); } catch (e) {}
  try { const fo = window.TBR && window.TBR.FO && window.TBR.FO(); if (fo && fo.prefsSet) fo.prefsSet({ json: j }).catch(() => {}); } catch (e) {}
};
async function prefsSync() {
  try {
    const fo = window.TBR && window.TBR.FO && window.TBR.FO(); if (!fo || !fo.prefsGet) return false;
    const r = await fo.prefsGet(); const n = r && r.json ? JSON.parse(r.json) : null;
    if (n && typeof n === 'object' && (n._t || 0) > (P._t || 0)) { Object.assign(P, DEF, n); try { localStorage.setItem(CK, JSON.stringify(P)); } catch (e) {} return true; }
    if (!n || (n._t || 0) < (P._t || 0)) savePrefs();
  } catch (e) {}
  return false;
}
addEventListener('pagehide', () => { try { savePrefs(); } catch (e) {} });
document.addEventListener('visibilitychange', () => { if (document.hidden) try { savePrefs(); } catch (e) {} });

/* ---------- lectura del epub ---------- */
const XML = new DOMParser();
const dirOf = p => p.includes('/') ? p.slice(0, p.lastIndexOf('/') + 1) : '';
/* resuelve "../Text/a.xhtml" relativo a la carpeta del OPF */
function resolve(base, rel) {
  if (!rel) return '';
  rel = rel.split('#')[0];
  if (!rel) return '';
  if (/^[a-z]+:/i.test(rel)) return rel;
  const parts = (base + rel).split('/'), out = [];
  for (const s of parts) {
    if (s === '.' || s === '') continue;
    if (s === '..') out.pop(); else out.push(s);
  }
  return out.join('/');
}
const decU = s => { try { return decodeURIComponent(s); } catch (e) { try { return decodeURI(s); } catch (e2) { return s; } } };
const nk = s => decU(String(s || '')).toLowerCase();
const fragOf = rel => { const q = String(rel || '').split('#')[1]; return q ? decU(q) : ''; };
const MIME = n => {
  const e = (n.split('.').pop() || '').toLowerCase();
  return { jpg:'image/jpeg', jpeg:'image/jpeg', png:'image/png', gif:'image/gif',
           svg:'image/svg+xml', webp:'image/webp' }[e] || 'application/octet-stream';
};

/* ---------- el archivo, por trozos ----------
   Un epub grande (60 MB o más) ya no se carga entero: se lee el índice del zip (unos KB) y luego, solo
   cuando hace falta, el capítulo o la imagen que toca. Así abrir un libro enorme no congela ni llena la memoria. */
const b64u8 = d => {
  if (!d) return new Uint8Array(0);
  if (Uint8Array.fromBase64) { try { return Uint8Array.fromBase64(d); } catch (e) {} }
  const bin = atob(d), u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u;
};
const blobRF = b => ({ size: b.size, async read(o, l) { return new Uint8Array(await b.slice(o, o + l).arrayBuffer()); } });
const goneErr = e => new Error(/not_found|permission|security/i.test(String(e && (e.message || e))) ? 'gone' : 'fail');
function nativeRF(fo, uri, size) {
  const one = async (o, l) => { try { return b64u8((await fo.readRange({ uri, offset: o, length: l })).data); } catch (e) { throw goneErr(e); } };
  return { size, async read(off, len) {
    if (len <= 4194304) return one(off, len);
    const out = new Uint8Array(len); let got = 0;
    while (got < len) { const u = await one(off + got, Math.min(4194304, len - got)); out.set(u, got); got += u.length; if (!u.length) break; }
    return got < len ? out.subarray(0, got) : out;
  } };
}
/* tamaño del archivo: el que se sepa, o se averigua leyendo 1 byte en distintos sitios (unas 30 lecturas mínimas) */
const FSZ = 'tbr-fsz';
async function sizeOf(fo, ref) {
  if (+ref.size > 0) return +ref.size;
  let m = {}; try { m = JSON.parse(localStorage.getItem(FSZ) || '{}') || {}; } catch (e) {}
  if (+m[ref.uri] > 0) return +m[ref.uri];
  const has = async o => { try { return (await fo.readRange({ uri: ref.uri, offset: o, length: 1 })).data ? true : false; } catch (e) { throw goneErr(e); } };
  if (!(await has(0))) return 0;
  let lo = 0, hi = 1 << 20;
  while (await has(hi)) { lo = hi; hi *= 2; if (hi > 4294967296) return 0; }
  while (hi - lo > 1) { const mid = Math.floor((lo + hi) / 2); if (await has(mid)) lo = mid; else hi = mid; }
  const size = lo + 1;
  try { m[ref.uri] = size; const k = Object.keys(m); if (k.length > 300) delete m[k[0]]; localStorage.setItem(FSZ, JSON.stringify(m)); } catch (e) {}
  return size;
}
function forgetSize(ref) { try { const m = JSON.parse(localStorage.getItem(FSZ) || '{}') || {}; delete m[ref.uri]; localStorage.setItem(FSZ, JSON.stringify(m)); } catch (e) {} }
/* índice del zip leído por trozos; cada archivo se descomprime aparte (con JSZip, sobre un zip mínimo de un solo archivo) */
const RAW_OK = (() => { try { new DecompressionStream('deflate-raw'); return true; } catch (e) { return false; } })();
async function rangeZip(rf) {
  const tl = Math.min(rf.size, 65557), tail = await rf.read(rf.size - tl, tl);
  let e = -1;
  for (let i = tail.length - 22; i >= 0; i--) { if (tail[i] === 0x50 && tail[i + 1] === 0x4b && tail[i + 2] === 5 && tail[i + 3] === 6) { e = i; break; } }
  if (e < 0) throw new Error('zip');
  const tv = new DataView(tail.buffer, tail.byteOffset, tail.byteLength);
  const n = tv.getUint16(e + 10, true), cdSize = tv.getUint32(e + 12, true), cdOff = tv.getUint32(e + 16, true);
  if (cdSize === 0xFFFFFFFF || cdOff === 0xFFFFFFFF || cdSize > 24 * 1048576 || cdOff + cdSize > rf.size) throw new Error('zip');
  const cd = await rf.read(cdOff, cdSize), dv = new DataView(cd.buffer, cd.byteOffset, cd.byteLength), dec = new TextDecoder(), ent = new Map();
  for (let p = 0, k = 0; k < n && p + 46 <= cd.length; k++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const nl = dv.getUint16(p + 28, true), el2 = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true);
    ent.set(dec.decode(cd.subarray(p + 46, p + 46 + nl)), { rec: cd.subarray(p, p + 46 + nl), csize: dv.getUint32(p + 20, true), usize: dv.getUint32(p + 24, true), off: dv.getUint32(p + 42, true), nl });
    p += 46 + nl + el2 + cl;
  }
  if (!ent.size) throw new Error('zip');
  const fileOf = name => {
    const en = ent.get(name); if (!en) return null;
    return { _data: { uncompressedSize: en.usize }, async async(type) {
      if (en.csize > 48 * 1048576) throw new Error('big');
      const lh = await rf.read(en.off, 30), lv = new DataView(lh.buffer, lh.byteOffset, lh.byteLength);
      if (lh.length < 30 || lv.getUint32(0, true) !== 0x04034b50) throw new Error('zip');
      const data = await rf.read(en.off + 30 + lv.getUint16(26, true) + lv.getUint16(28, true), en.csize);
      const r = en.rec, rv = new DataView(r.buffer, r.byteOffset, r.byteLength), method = rv.getUint16(10, true);
      /* guardado sin comprimir: se devuelve tal cual */
      if (method === 0) {
        if (type === 'string') return dec.decode(data);
        if (type === 'blob') return new Blob([data]);
        return data;
      }
      /* «deflate» (lo normal en un epub): el navegador lo descomprime por sí solo, sin cargar JSZip, mucho más rápido */
      if (method === 8 && RAW_OK) {
        try {
          const u = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
          if (type === 'string') return dec.decode(u);
          if (type === 'blob') return new Blob([u]);
          return u;
        } catch (e) { /* si algo raro falla, abajo se intenta con JSZip */ }
      }
      await lib('lib/jszip.min.js');
      const nl = en.nl, name8 = r.subarray(46, 46 + nl), lhLen = 30 + nl, cdLen = 46 + nl, total = lhLen + en.csize + cdLen + 22, out = new Uint8Array(total), ov = new DataView(out.buffer);
      ov.setUint32(0, 0x04034b50, true); ov.setUint16(4, 20, true); ov.setUint16(6, rv.getUint16(8, true) & ~8, true); ov.setUint16(8, method, true);
      ov.setUint16(10, rv.getUint16(12, true), true); ov.setUint16(12, rv.getUint16(14, true), true); ov.setUint32(14, rv.getUint32(16, true), true);
      ov.setUint32(18, en.csize, true); ov.setUint32(22, en.usize, true); ov.setUint16(26, nl, true); ov.setUint16(28, 0, true);
      out.set(name8, 30); out.set(data, lhLen);
      const c0 = lhLen + en.csize; out.set(r.subarray(0, cdLen), c0);
      ov.setUint16(c0 + 8, rv.getUint16(8, true) & ~8, true); ov.setUint16(c0 + 30, 0, true); ov.setUint16(c0 + 32, 0, true); ov.setUint32(c0 + 42, 0, true);
      const e0 = c0 + cdLen; ov.setUint32(e0, 0x06054b50, true); ov.setUint16(e0 + 8, 1, true); ov.setUint16(e0 + 10, 1, true); ov.setUint32(e0 + 12, cdLen, true); ov.setUint32(e0 + 16, c0, true);
      const z = await JSZip.loadAsync(out);
      return z.file(dec.decode(name8)).async(type);
    } };
  };
  return { file: fileOf, _lazy: true, _names: () => [...ent.keys()] };
}
/* lo que se abre: por trozos si se puede; si no (zip raro, sin plugin), entero como antes */
async function bookSrc(ref) {
  const fo = API.FO && API.FO();
  if (ref && ref.uri && fo && fo.readRange) {
    let size = 0;
    try { size = await sizeOf(fo, ref); } catch (e) { if (e.message === 'gone') throw e; }
    if (size > 0) return { rf: nativeRF(fo, ref.uri, size), ref };
  }
  return { blob: await FS.get(ref), ref };
}
async function openEpub(src) {
  if (src instanceof Blob) src = { blob: src };
  let zip = null;
  try { zip = await rangeZip(src.rf || blobRF(src.blob)); }
  catch (e) {
    if (e && e.message === 'gone') throw e;
    if (src.rf && src.ref) { forgetSize(src.ref); src.blob = await FS.get(src.ref); }
    if (!src.blob) throw e;
  }
  if (!zip) { await lib('lib/jszip.min.js'); zip = await JSZip.loadAsync(src.blob); }
  const blob = src.blob || { size: src.rf.size };
  /* nombres dentro del zip: el manifiesto los escribe con %20, %C3%AD… y a veces con otras mayúsculas */
  let zNm = null;
  const zf = p => {
    let f = zip.file(p); if (f) return f;
    const d = decU(p); if (d !== p && (f = zip.file(d))) return f;
    if (!zNm) zNm = new Map((zip._names ? zip._names() : Object.keys(zip.files || {})).map(k => [k.toLowerCase(), k]));
    const k = zNm.get(d.toLowerCase()); return k ? zip.file(k) : null;
  };
  const grab = async p => { const f = zf(p); return f ? await f.async('string') : ''; };

  const cx = XML.parseFromString(await grab('META-INF/container.xml'), 'application/xml');
  const rf = cx.querySelector('rootfile');
  if (!rf) throw new Error('epub');
  const opfPath = rf.getAttribute('full-path'), base = dirOf(opfPath);
  const opf = XML.parseFromString(await grab(opfPath), 'application/xml');

  /* manifiesto: id -> {href, type, props} */
  const man = new Map();
  [...opf.getElementsByTagName('item')].forEach(it => {
    man.set(it.getAttribute('id'), {
      href: resolve(base, it.getAttribute('href') || ''),
      type: it.getAttribute('media-type') || '',
      props: it.getAttribute('properties') || ''
    });
  });
  /* lomo: el orden real de lectura */
  const spine = [...opf.getElementsByTagName('itemref')]
    .map(ir => man.get(ir.getAttribute('idref')))
    .filter(x => x && /html|xml/.test(x.type));
  if (!spine.length) throw new Error('epub');

  const gmeta = n => { const e = opf.getElementsByTagNameNS('*', n)[0]; return e ? e.textContent.trim() : ''; };
  /* portada: la que declara el OPF (epub2: meta cover; epub3: cover-image) o, si no, una imagen que se llame "cover" */
  let coverIt = null;
  try {
    const cm = [...opf.getElementsByTagName('meta')].find(m => m.getAttribute('name') === 'cover');
    coverIt = cm && man.get(cm.getAttribute('content'));
    if (!coverIt || !/image/.test(coverIt.type)) coverIt = [...man.values()].find(x => /cover-image/.test(x.props));
    if (!coverIt) coverIt = [...man.values()].find(x => /image/.test(x.type) && /cover|portada/i.test(x.href));
  } catch (e) { coverIt = null; }

  /* índice: primero el nav.xhtml de epub3, si no el NCX de epub2 */
  let toc = [];
  const navItem = [...man.values()].find(x => /nav/.test(x.props));
  if (navItem) {
    const d = XML.parseFromString(await grab(navItem.href), 'application/xhtml+xml');
    const nav = [...d.getElementsByTagName('nav')].find(n => (n.getAttribute('epub:type') || n.getAttribute('type') || '').includes('toc')) || d.querySelector('nav');
    /* nivel de cada entrada = cuántas listas anidadas tiene por encima (capítulo, apéndice > sección…) */
    const lvl = a => { let n = 0, e = a.parentNode; while (e && e !== nav) { if (/^(ol|ul)$/i.test(e.localName || '')) n++; e = e.parentNode; } return Math.max(0, n - 1); };
    if (nav) toc = [...nav.querySelectorAll('a')].map(a => ({
      label: (a.textContent || '').trim().replace(/\s+/g, ' '),
      href: resolve(dirOf(navItem.href), a.getAttribute('href') || ''),
      f: fragOf(a.getAttribute('href')),
      d: lvl(a)
    }));
  }
  if (!toc.length) {
    const ncx = [...man.values()].find(x => /ncx/.test(x.type));
    if (ncx) {
      const d = XML.parseFromString(await grab(ncx.href), 'application/xml');
      toc = [...d.getElementsByTagName('navPoint')].map(np => {
        const c = np.getElementsByTagName('content')[0];
        const lb = np.getElementsByTagName('text')[0];
        let d = 0, e = np.parentNode; while (e) { if (e.localName === 'navPoint') d++; e = e.parentNode; }
        return { label: lb ? lb.textContent.trim().replace(/\s+/g, ' ') : '', href: resolve(dirOf(ncx.href), c ? c.getAttribute('src') : ''), f: fragOf(c ? c.getAttribute('src') : ''), d };
      });
    }
  }
  /* si el índice nuevo (nav) viene plano pero el NCX antiguo sí trae niveles, se toman los niveles del NCX */
  if (navItem && toc.length && !toc.some(x => x.d > 0)) {
    try {
      const ncx = [...man.values()].find(x => /ncx/.test(x.type));
      if (ncx) {
        const d = XML.parseFromString(await grab(ncx.href), 'application/xml'), lv = new Map();
        [...d.getElementsByTagName('navPoint')].forEach(np => {
          const c = np.getElementsByTagName('content')[0]; if (!c) return;
          let n = 0, e = np.parentNode; while (e) { if (e.localName === 'navPoint') n++; e = e.parentNode; }
          const h = nk(resolve(dirOf(ncx.href), c.getAttribute('src') || '')); if (!lv.has(h)) lv.set(h, n);
        });
        if ([...lv.values()].some(n => n > 0)) toc.forEach(x => { x.d = lv.get(nk(x.href)) || 0; });
      }
    } catch (e) {}
  }
  toc = toc.filter(x => x.label && x.href);
  /* a qué hoja del lomo apunta cada entrada del índice */
  const idx = new Map(); spine.forEach((s, i) => { const k = nk(s.href); if (!idx.has(k)) idx.set(k, i); });
  toc.forEach(x => { const k = nk(x.href); x.i = idx.has(k) ? idx.get(k) : -1; });
  toc = toc.filter(x => x.i >= 0);
  toc.forEach(x => { if (junkLabel(x.label)) x.junk = true; });
  /* varios capítulos dentro del mismo archivo (se distinguen por el ancla #id): se ubican por su posición en el texto */
  { const cnt = new Map(); toc.forEach(x => cnt.set(x.i, (cnt.get(x.i) || 0) + 1)); toc.forEach(x => { if (x.f && cnt.get(x.i) > 1) x.sh = true; }); }

  const all = n => [...opf.getElementsByTagNameNS('*', n)].map(e => e.textContent.trim()).filter(Boolean);
  /* tamaño de cada hoja del lomo: sirve para repartir el progreso del libro (si no se sabe, todas pesan igual) */
  const w = spine.map(sp => { try { const f = zf(sp.href); const n = f && f._data && f._data.uncompressedSize; return n > 0 ? n : 1; } catch (e) { return 1; } });
  /* Archivos enormes (libros que traen todo, o media novela, en un solo archivo): se parten en varias "hojas".
     Maquetar cientos de páginas de golpe hace lento todo (pasar página, abrir las barras…). El número de partes
     sale SOLO del tamaño del archivo, así los índices de hoja no cambian de una vez a otra; dónde se corta se
     decide al leer el archivo (por bloques enteros, a ser posible donde empieza un capítulo). */
  const orig = [], sp2 = [], w2 = [];
  spine.forEach((it, i) => {
    const n = w[i] > SPLIT_MIN ? Math.ceil(w[i] / SPLIT_PART) : 1;
    orig.push({ b: sp2.length, n });
    if (n === 1) { sp2.push(it); w2.push(w[i]); return; }
    const F = { href: it.href, n, size: w[i], b: sp2.length, parts: null, len: null, prom: null };
    for (let k = 0; k < n; k++) { sp2.push({ ...it, F, k }); w2.push(w[i] / n); }
  });
  toc.forEach(x => { const g = orig[x.i]; if (sp2[g.b].F) x.F = sp2[g.b].F; x.i = g.b; });
  spine.length = 0; sp2.forEach(x => spine.push(x)); w.length = 0; w2.forEach(x => w.push(x));
  if (sp2.length !== orig.length) { const cnt = new Map(); toc.forEach(x => cnt.set(x.i, (cnt.get(x.i) || 0) + 1)); toc.forEach(x => { x.sh = !!(x.f && cnt.get(x.i) > 1); }); }
  const meta = {
    title: gmeta('title'), creators: all('creator'), publisher: gmeta('publisher'), date: gmeta('date'),
    ids: all('identifier'), description: gmeta('description'), subjects: all('subject'), rights: gmeta('rights'),
    lang: all('language')[0] || '', version: (opf.documentElement && opf.documentElement.getAttribute('version')) || ''
  };
  return { zip, spine, toc, w, orig, split: sp2.length !== orig.length, meta, size: blob && blob.size || 0, cover: coverIt || null, title: gmeta('title'), lang: (gmeta('language') || '').slice(0, 2).toLowerCase(), grab,
    async bin(p) { const f = zf(p); return f ? await f.async('blob') : null; } };
}

/* Cuerpo del capítulo ya limpio: fuera scripts, estilos propios y enlaces.
   La vista de lectura usa SIEMPRE la tipografía del lector, para que se lea igual
   en todos los libros y para no pagar el coste de estilos ajenos. */
/* Estilos del propio libro. No se cargan sus hojas de estilo (cada libro se vería distinto y algunas rompen la
   paginación), pero sí se leen las cosas que cambian el sentido del texto y que el libro suele poner con clases:
   sangrías a la izquierda y sangría francesa (listas por niveles, poemas), centrado o a la derecha, cursiva,
   negrita, versalitas, mayúsculas, subrayado/tachado, superíndices, letra algo más pequeña dentro de la línea
   y lo que el libro esconde. La letra, el interlineado y los espacios verticales siguen siendo del lector. */
function indVal(v) {
  const m = /^(-?\d*\.?\d+)(em|rem|%|px|pt)?$/.exec(String(v || '').trim());
  if (!m) return null;
  let n = +m[1]; const u = m[2] || (n === 0 ? 'em' : 'px');
  if (u === 'px') n /= 16; else if (u === 'pt') n /= 12; else if (u === '%') n *= 0.3;   /* % del ancho: ~0,3 em por punto en un móvil */
  return Math.max(-6, Math.min(8, n));
}
function styDecl(txt) {
  const o = {};
  String(txt || '').split(';').forEach(d => {
    const k = d.indexOf(':'); if (k < 0) return;
    const p = d.slice(0, k).trim().toLowerCase(), v = d.slice(k + 1).replace(/!important/i, '').trim().toLowerCase();
    if (p === 'margin' || p === 'padding') {
      const xs = v.split(/\s+/); const left = xs.length === 1 ? xs[0] : xs.length === 2 || xs.length === 3 ? xs[1] : xs[3];
      const n = indVal(left); if (n != null) o[p + '-left'] = n;
    } else if (p === 'margin-left' || p === 'padding-left' || p === 'text-indent') { const n = indVal(v); if (n != null) o[p] = n; }
    else if (p === 'text-align') { if (/^(center|right|left|justify|start|end)$/.test(v)) o.ta = v === 'end' ? 'right' : v === 'start' ? 'left' : v; }
    else if (p === 'font-style') { if (/^(italic|oblique)$/.test(v)) o.fs = 'italic'; else if (v === 'normal') o.fs = 'normal'; }
    else if (p === 'font-weight') { const n = v === 'bold' || v === 'bolder' ? 700 : v === 'normal' || v === 'lighter' ? 400 : parseInt(v, 10); if (n >= 600) o.fw = 'bold'; else if (n > 0 && n <= 500) o.fw = 'normal'; }
    else if (p === 'font-variant' || p === 'font-variant-caps') { if (/small-caps/.test(v)) o.fv = 'small-caps'; else if (v === 'normal') o.fv = 'normal'; }
    else if (p === 'text-transform') { if (/^(uppercase|lowercase|capitalize|none)$/.test(v)) o.tt = v; }
    else if (p === 'text-decoration' || p === 'text-decoration-line') { if (/underline/.test(v)) o.td = 'underline'; else if (/line-through/.test(v)) o.td = 'line-through'; }
    else if (p === 'vertical-align') { if (/^(super|sub)$/.test(v)) o.va = v; }
    else if (p === 'display') { if (v === 'none') o.dn = 1; }
    else if (p === 'visibility') { if (v === 'hidden') o.dn = 1; }
    else if (p === 'font-size') {
      let n = null; const m = /^(\d*\.?\d+)(em|%|rem)$/.exec(v);
      if (m) n = m[2] === '%' ? +m[1] / 100 : +m[1];
      else n = { 'xx-small': 0.6, 'x-small': 0.7, small: 0.85, smaller: 0.85, medium: 1, large: 1.15, larger: 1.15 }[v] || null;
      if (n) o.fz = Math.max(0.6, Math.min(1.25, n));
    }
  });
  return o;
}
async function bookCss(b, doc, base) {
  b.cssC = b.cssC || new Map();
  const rules = [];
  const add = txt => {
    txt = String(txt || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/@media([^{]*)\{([\s\S]*?\})\s*\}/g, (m0, q, body) => /screen|all/i.test(q) && !/amzn|kindle|mobi/i.test(q) ? body : '').replace(/@[a-z-]+[^{;]*;/gi, '');
    const re = /([^{}]+)\{([^{}]*)\}/g; let m;
    while ((m = re.exec(txt))) {
      const d = styDecl(m[2]); if (!Object.keys(d).length) continue;
      m[1].split(',').forEach(sel => {
        sel = sel.trim();
        /* solo selectores simples: .clase, p.clase, p.a.b, p (los compuestos dependen de dónde está cada cosa) */
        const q = /^([a-z][a-z0-9]*)?((?:\.[\w-]+)*)$/i.exec(sel);
        if (q && (q[1] || q[2])) rules.push({ tag: (q[1] || '').toLowerCase(), cls: q[2] ? q[2].slice(1).split('.') : [], d });
      });
    }
  };
  for (const ln of [...doc.querySelectorAll('link')]) {
    if (!/stylesheet/i.test(ln.getAttribute('rel') || '') || !ln.getAttribute('href')) continue;
    const p = resolve(base, ln.getAttribute('href'));
    if (!b.cssC.has(p)) { let t = ''; try { t = await b.grab(p); } catch (e) {} b.cssC.set(p, t || ''); }
    add(b.cssC.get(p));
  }
  doc.querySelectorAll('style').forEach(st => add(st.textContent));
  return rules;
}
const BLK = /^(p|div|li|dd|dt|blockquote|h[1-6]|section|center|address|figure|figcaption|ul|ol|dl|table|td|th|pre|article|aside|header|footer)$/;
const NOSTY = /^(html|body|head|img|image|svg|br|hr)$/;
function applySty(body, rules) {
  const got = [];
  body.querySelectorAll('*').forEach(n => {
    const tg = (n.localName || n.tagName || '').toLowerCase();
    if (NOSTY.test(tg)) return;
    const cl = (n.getAttribute('class') || '').split(/\s+/).filter(Boolean);
    const d = {};
    for (const r of rules) {
      if (r.tag && r.tag !== tg) continue;
      if (r.cls.some(c => !cl.includes(c))) continue;
      Object.assign(d, r.d);
    }
    if (n.getAttribute('style')) Object.assign(d, styDecl(n.getAttribute('style')));
    if (!Object.keys(d).length) return;
    got.push({ n, tg, blk: BLK.test(tg), d, ml: (d['margin-left'] || 0) + (d['padding-left'] || 0) });
  });
  /* lo que llevan casi todos los párrafos es el estilo "normal" del libro (márgenes, justificado, letra):
     eso no se copia, si no todo el libro saldría corrido, centrado o en cursiva */
  const ps = got.filter(g => g.tg === 'p'), nP = body.querySelectorAll('p').length || 1;
  const most = f => ps.filter(f).length > nP * 0.6;
  const mn = ps.length ? Math.min(...ps.map(g => g.ml)) : 0;
  const base = mn > 0 && ps.filter(g => g.ml === mn).length >= nP / 2 ? mn : 0;
  const skipP = { ta: most(g => g.d.ta === 'center' || g.d.ta === 'right'), fs: most(g => g.d.fs === 'italic'), fw: most(g => g.d.fw === 'bold'), fz: most(g => g.d.fz != null), tt: most(g => g.d.tt && g.d.tt !== 'none'), fv: most(g => g.d.fv === 'small-caps') };
  for (const g of got) {
    const d = g.d, st = [], isP = g.tg === 'p';
    if (d.dn) { g.n.setAttribute('data-lxdel', '1'); continue; }
    if (g.blk) {
      const ml = g.ml - base, ti = d['text-indent'];
      /* solo lo que de verdad escalona: un margen pequeño no se nota y se ignora */
      if (ml >= 0.6) {
        st.push('margin-left:' + Math.min(8, ml).toFixed(2) + 'em');
        if (ti != null && ti < -0.2) st.push('text-indent:' + Math.max(-ml, ti).toFixed(2) + 'em');
        else if (ti != null && ti <= 0.05) st.push('text-indent:0');
      }
      if ((d.ta === 'center' || d.ta === 'right') && !(isP && skipP.ta)) st.push('text-align:' + d.ta, 'text-indent:0');
    }
    if (d.fs && !(isP && skipP.fs)) st.push('font-style:' + d.fs);
    if (d.fw && !(isP && skipP.fw)) st.push('font-weight:' + d.fw);
    if (d.fv && !(isP && skipP.fv)) st.push('font-variant:' + d.fv);
    if (d.tt && !(isP && skipP.tt)) st.push('text-transform:' + d.tt);
    if (d.td) st.push('text-decoration:' + d.td);
    /* el tamaño solo dentro de la línea (no cambia el interlineado ni la cuenta de renglones por página) */
    if (d.fz && !g.blk && d.fz !== 1) st.push('font-size:' + d.fz + 'em');
    if (d.va && !g.blk) st.push('position:relative', 'top:' + (d.va === 'super' ? '-.45em' : '.22em'), 'font-size:.72em');
    if (st.length) g.n.setAttribute('data-lxsty', st.join(';'));
  }
}

async function bodyOf(b, item) {
  const raw = await b.grab(item.href);
  if (!raw) return null;
  let doc;
  try { doc = XML.parseFromString(raw, 'application/xhtml+xml'); } catch (e) { doc = null; }
  if (!doc || doc.getElementsByTagName('parsererror').length) doc = new DOMParser().parseFromString(raw, 'text/html');
  const body = doc.body || doc.querySelector('body');
  if (!body) return null;
  try { applySty(body, await bookCss(b, doc, dirOf(item.href))); } catch (e) {}
  body.querySelectorAll('script,style,link,iframe,object,embed,audio,video,form,input,button,noscript,template').forEach(n => n.remove());
  /* lo que el libro esconde (hidden, display:none) también se quita: al no cargar sus estilos, saldría a la vista
     (típico: la misma portada otra vez en pequeño, o un marcador para lectores antiguos) */
  /* lo que el libro esconde con sus clases (solo cosas cortas: un bloque largo escondido suele ser para otro tipo de lector) */
  body.querySelectorAll('[data-lxdel]').forEach(n => { if (n.textContent.length < 300 && !n.querySelector('[data-lxid]')) n.remove(); else n.removeAttribute('data-lxdel'); });
  body.querySelectorAll('[hidden],[style]').forEach(n => {
    if (n.hasAttribute('hidden') || /display\s*:\s*none|visibility\s*:\s*hidden/i.test(n.getAttribute('style') || '')) n.remove();
  });
  body.querySelectorAll('*').forEach(n => {
    /* las anclas (#id) se guardan aparte: el índice apunta a ellas para saber dónde empieza cada capítulo */
    const aid = n.getAttribute('id') || (n.tagName.toLowerCase() === 'a' ? n.getAttribute('name') : null);
    if (aid) n.setAttribute('data-lxid', aid);
    [...n.attributes].forEach(a => {
      const an = a.name.toLowerCase();
      if (an.startsWith('on') || an === 'style' || an === 'class' || an === 'id') n.removeAttribute(a.name);
    });
  });
  body.querySelectorAll('[data-lxsty]').forEach(n => { n.setAttribute('style', n.getAttribute('data-lxsty')); n.removeAttribute('data-lxsty'); });
  /* huecos que el libro hacía con estilos (que aquí no se cargan): bloques vacíos o solo con <br> y saltos repetidos.
     Sin esto, alrededor de las fotos salen separaciones enormes */
  const MEDIA = 'img,image,svg,table,hr,video,audio';
  for (let k = 0; k < 3; k++) {
    body.querySelectorAll('p,div,span,section,blockquote,center,figure').forEach(n => {
      if (n === body || n.textContent.trim() || n.querySelector(MEDIA)) return;
      /* si era el destino de una entrada del índice, el ancla se conserva (sin ocupar sitio) */
      const keep = [n, ...n.querySelectorAll('[data-lxid]')].filter(x => x.hasAttribute('data-lxid'));
      keep.forEach(x => { const a = body.ownerDocument.createElementNS(n.namespaceURI || 'http://www.w3.org/1999/xhtml', 'a'); a.setAttribute('data-lxid', x.getAttribute('data-lxid')); n.before(a); });
      n.remove();
    });
  }
  body.querySelectorAll('br').forEach(n => {
    let p = n.previousSibling;
    while (p && p.nodeType === 3 && !p.textContent.trim()) p = p.previousSibling;
    if (p && p.nodeType === 1 && p.tagName.toLowerCase() === 'br') n.remove();
    else if (!p && n.parentNode && n.parentNode !== body) n.remove();
  });
  return body;
}

/* los "párrafos" que sirven de ancla para alinear dos versiones y para leer en voz alta */
const PSEL = 'p,h1,h2,h3,h4,h5,h6,li,blockquote';
const leafParas = root => [...root.querySelectorAll(PSEL)].filter(e => !e.querySelector(PSEL) && e.textContent.trim());

const urlCache = new Map();
async function chapterHtml(b, item, vid) {
  const body = item.F ? await partBody(b, item) : await bodyOf(b, item);
  if (!body) return '';
  /* imágenes: se sacan del zip como blob y se cachean (cada versión con su propia clave) */
  const base = dirOf(item.href);
  const imgs = [...body.querySelectorAll('img,image')];
  for (const im of imgs) {
    const src = im.getAttribute('src') || im.getAttribute('xlink:href') || im.getAttribute('href');
    if (!src) { im.remove(); continue; }
    const path = resolve(base, src), key = vid + '|' + path;
    try {
      let u = urlCache.get(key);
      if (!u) {
        const bl = await b.bin(path);
        if (!bl) { im.remove(); continue; }
        u = URL.createObjectURL(new Blob([bl], { type: MIME(path) }));
        urlCache.set(key, u);
      }
      if (im.tagName.toLowerCase() === 'image') { im.removeAttribute('xlink:href'); im.setAttribute('href', u); }
      else { im.setAttribute('src', u); im.removeAttribute('xlink:href'); im.removeAttribute('href'); im.removeAttribute('srcset'); }
    } catch (e) { im.remove(); }
  }
  /* la misma imagen dos veces seguidas, sin texto en medio (grande y otra vez pequeña debajo): se deja una sola */
  const seen = [...body.querySelectorAll('img,image')].filter(x => x.isConnected);
  let prev = null;
  for (const im of seen) {
    const u = im.getAttribute('src') || im.getAttribute('href');
    if (prev && prev.u === u && im.isConnected && prev.el.isConnected) {
      let gap = '';
      try { const r = body.ownerDocument.createRange(); r.setStartAfter(prev.el); r.setEndBefore(im); gap = r.toString().replace(/\s|&nbsp;|\u00a0/g, ''); } catch (e) { gap = 'x'; }
      if (!gap) {
        let rm = im;
        while (rm.parentElement && rm.parentElement !== body && !rm.parentElement.contains(prev.el) && rm.parentElement.children.length === 1 && !rm.parentElement.textContent.trim()) rm = rm.parentElement;
        const svg = im.closest('svg');
        if (svg && !svg.contains(prev.el) && svg.querySelectorAll('image').length === 1) rm = svg.parentElement && svg.parentElement !== body && !svg.parentElement.contains(prev.el) && svg.parentElement.children.length === 1 && !svg.parentElement.textContent.trim() ? svg.parentElement : svg;
        rm.remove(); continue;
      }
    }
    prev = { u, el: im };
  }
  body.querySelectorAll('a').forEach(a => a.removeAttribute('href'));
  chapBreaks(b, item, body);
  return body.innerHTML;
}

/* Varios capítulos dentro de un mismo archivo: cada uno empieza en página nueva, como en el libro impreso.
   Si no, al ir a un capítulo desde el índice aparecía arriba el final del anterior y parecía que caías a la mitad. */
const INL = /^(a|span|b|i|em|strong|small|font|u|s|sup|sub|abbr|cite|q|code|br)$/i;
function chapBreaks(b, item, body) {
  try {
    const idx = b.spine.indexOf(item);
    if (idx < 0) return;
    const xs = b.toc.filter(x => x.i === idx && x.sh && x.f);
    if (!xs.length) return;
    const doc = body.ownerDocument;
    for (const x of xs) {
      let t = null;
      for (const e of body.querySelectorAll('[data-lxid]')) if (e.getAttribute('data-lxid') === x.f) { t = e; break; }
      if (!t) continue;
      /* sube mientras el ancla sea lo primero de su contenedor (así se corta antes del bloque entero del capítulo) */
      const before = (p, c) => { const r = doc.createRange(); r.setStart(p, 0); r.setEndBefore(c); return r.toString().trim() || r.cloneContents().querySelector && r.cloneContents().querySelector('img,image,svg,table,hr'); };
      while (t.parentNode && t.parentNode !== body && !before(t.parentNode, t)) t = t.parentNode;
      /* un ancla suelta en línea (<a id> vacío): el corte va en el bloque que la sigue */
      if (INL.test(t.localName || t.tagName)) {
        let nx = t.nextElementSibling;
        while (nx && INL.test(nx.localName || nx.tagName) && !nx.textContent.trim()) nx = nx.nextElementSibling;
        if (!nx || INL.test(nx.localName || nx.tagName)) continue;
        t = nx;
      }
      /* lo primero del archivo ya empieza en página nueva */
      if (!before(body, t)) continue;
      t.setAttribute('class', ((t.getAttribute('class') || '') + ' lx-chbrk').trim());
    }
  } catch (e) {}
}

/* ---------- archivos partidos en varias hojas ---------- */
const SPLIT_MIN = 120000, SPLIT_PART = 80000;
/* parte el cuerpo (ya limpio) en n trozos de texto parecido, por bloques enteros. Devuelve el HTML de cada uno.
   Los contenedores que lo envuelven todo (<div class="capitulo">…) se repiten en cada trozo, para no perder sus estilos. */
function splitBody(body, n, want) {
  const doc = body.ownerDocument;
  let box = body; const path = [];
  for (let d = 0; d < 6; d++) {
    const tot = box.textContent.length, els = [...box.children];
    const big = els.find(e => e.textContent.length >= tot * 0.9);
    if (!big || big.children.length < 2) break;
    path.push(big); box = big;
  }
  const units = [...box.childNodes], lens = units.map(u => u.textContent.length), tot = lens.reduce((a, z) => a + z, 0) || 1;
  /* dónde empieza cada capítulo del índice (para cortar ahí si cae cerca) */
  const starts = new Set();
  if (want && want.size) units.forEach((u, j) => { if (u.nodeType !== 1) return; const id = u.getAttribute('data-lxid'); if ((id && want.has(id)) || [...u.querySelectorAll('[data-lxid]')].slice(0, 3).some(e => want.has(e.getAttribute('data-lxid')) && !textBefore(u, e))) starts.add(j); });
  const cuts = []; let acc = 0, j = 0;
  const cum = []; for (const L of lens) { cum.push(acc); acc += L; }
  for (let k = 1; k < n; k++) {
    const tg = tot * k / n, lo = tot * (k - 0.4) / n, hi = tot * (k + 0.4) / n;
    let best = -1, bd = Infinity;
    for (let q = Math.max(j + 1, 1); q < units.length; q++) {
      if (cum[q] > hi) break;
      if (cum[q] < lo) continue;
      const dd = Math.abs(cum[q] - tg) * (starts.has(q) ? 0.25 : 1);
      if (dd < bd) { bd = dd; best = q; }
    }
    if (best < 0) { best = j + 1; while (best < units.length && cum[best] < tg) best++; }
    best = Math.min(units.length, Math.max(j, best));
    cuts.push(best); j = best;
  }
  const bounds = [0, ...cuts, units.length];
  const out = [];
  for (let k = 0; k < n; k++) {
    /* lo que está fuera del contenedor (antes o después de él) va en el primer o el último trozo */
    let inner = doc.createElement('div');
    units.slice(bounds[k], bounds[k + 1]).forEach(u => inner.appendChild(u.cloneNode(true)));
    let node = inner, html;
    for (let p = path.length - 1; p >= 0; p--) {
      const c = path[p].cloneNode(false); while (node.firstChild) c.appendChild(node.firstChild);
      const wrap = doc.createElement('div');
      const par = p ? path[p - 1] : body;
      const kids = [...par.childNodes], at = kids.indexOf(path[p]);
      if (k === 0) kids.slice(0, at).forEach(x => wrap.appendChild(x.cloneNode(true)));
      wrap.appendChild(c);
      if (k === n - 1) kids.slice(at + 1).forEach(x => wrap.appendChild(x.cloneNode(true)));
      node = wrap;
    }
    html = node.innerHTML;
    out.push({ html, len: node.textContent.length });
  }
  return out;
}
function textBefore(root, el) { try { const r = root.ownerDocument.createRange(); r.setStart(root, 0); r.setEndBefore(el); return !!r.toString().trim(); } catch (e) { return true; } }
function ensureSplit(b, F) {
  if (F.parts) return Promise.resolve(F);
  if (!F.prom) F.prom = (async () => {
    const body = await bodyOf(b, { href: F.href });
    const want = new Set(b.toc.filter(x => x.F === F && x.f).map(x => x.f));
    const ps = body ? splitBody(body, F.n, want) : Array.from({ length: F.n }, () => ({ html: '', len: 0 }));
    F.parts = ps.map(p => p.html); F.len = ps.map(p => p.len);
    const tl = F.len.reduce((a, z) => a + z, 0) || 1;
    /* peso real de cada trozo (para el progreso) y a qué trozo apunta cada entrada del índice */
    F.len.forEach((L, k) => { b.w[F.b + k] = Math.max(1, F.size * L / tl); });
    b.cum = null;
    for (const x of b.toc) {
      if (x.F !== F) continue;
      let k = 0;
      if (x.f) { const key = 'data-lxid="' + String(x.f).replace(/&/g, '&amp;').replace(/"/g, '&quot;') + '"'; const q = F.parts.findIndex(h => h.includes(key)); if (q >= 0) k = q; }
      x.i = F.b + k;
    }
    const cnt = new Map(); b.toc.forEach(x => cnt.set(x.i, (cnt.get(x.i) || 0) + 1)); b.toc.forEach(x => { x.sh = !!(x.f && cnt.get(x.i) > 1); });
    b.fragP = null; b.fragPg = null;
    return F;
  })();
  return F.prom;
}
async function partBody(b, item) {
  const F = await ensureSplit(b, item.F);
  const d = document.implementation.createHTMLDocument('');
  d.body.innerHTML = F.parts[item.k] || '';
  return d.body;
}
/* Libros abiertos antes de partir sus archivos grandes: la posición, marcadores, subrayados y búsquedas guardados
   apuntan a la hoja "entera". Se pasan una vez a la hoja-trozo que toca (y quedan marcados con sp:1). */
async function migrateRecs(b, kb, v) {
  if (!b || !kb || !kb.split) return false;
  const mine = r => r && !r.sp && verOf(r) === v && typeof r.i === 'number';
  const recs = [b.pos, ...(b.marks || []), ...(b.hl || []), ...(b.looks || [])].filter(mine);
  if (!recs.length) return false;
  for (const r of recs) {
    const g = kb.orig[r.i];
    if (!g) { r.sp = 1; continue; }
    if (g.n === 1) { r.i = g.b; r.sp = 1; continue; }
    const F = await ensureSplit(kb, kb.spine[g.b].F);
    const tl = F.len.reduce((a, z) => a + z, 0) || 1;
    const at = off => { let c = 0; for (let k = 0; k < F.n; k++) { if (off < c + F.len[k] || k === F.n - 1) return { k, c }; c += F.len[k]; } return { k: 0, c: 0 }; };
    if (r.s != null && r.e != null) {
      const { k, c } = at(r.s); r.i = g.b + k; r.e = Math.max(r.s - c + 1, Math.min(r.e - c, F.len[k])); r.s = r.s - c;
    } else {
      const off = typeof r.o === 'number' ? r.o : (+r.p || 0) * tl;
      const { k, c } = at(off); r.i = g.b + k;
      r.p = +Math.max(0, Math.min(0.9999, (off - c) / Math.max(1, F.len[k]))).toFixed(4);
      if (typeof r.o === 'number') r.o = Math.max(0, Math.round(off - c));
    }
    r.sp = 1;
  }
  return true;
}

/* ---------- estado ---------- */
let el = null, bk = null, bks = [null, null], ver = 0, cur = null, si = 0, page = 0, pages = 1;
let srAway = false, srOrig = null, panelKind = null;   /* srAway: estás en un resultado de búsqueda sin haberlo confirmado con la X; srOrig: dónde leías antes */
let busy = false, curling = false, searchTok = 0, sr = null, lastS = null, srEl = null, srHl = false, chapHtml = '', selInfo = null, hlEdit = null, finAsked = false;
/* referencias fijas: se buscan una sola vez al construir la vista, no en cada cuadro */
let wrapEl, moveEl, colEl, dimEl, loadEl, panelEl, authEl, chapEl, pgEl, pctEl, trkEl, segsEl, dotEl, dockEl, menuEl, titleEl, bmEl, ribEl, langEl, navEl, cvEl, cviEl, csEl, flapEl, flapIn, fshEl;
let trkW = 0, fadeA = null, trk2El, dot2El, seg2El, drag2 = false;

const curBook = () => book(cur);
const hasContent = h => /<(img|image|svg|video|table|hr)\b/i.test(h) || h.replace(/<[^>]*>/g, '').replace(/&nbsp;|\s/g, '').length > 3;
let openedAt = 0, uiWas = false;
const verOf = x => x.v === 1 ? 1 : 0;

/* ---------- la vista ---------- */
function build() {
  el = document.createElement('div');
  el.className = 'lx';
  el.innerHTML = `
    <div class="lx-bar">
      <button type="button" class="lx-ico" data-x="close" aria-label="${esc(t('back'))}">${I.back}</button>
      <div class="lx-t"><b id="lxTitle"></b><small id="lxAuthor"></small><small id="lxChap"></small></div>
      <button type="button" class="lx-ico" data-x="bm" id="lxBm" aria-label="${esc(T('bm'))}">${I.bm}</button>
      <button type="button" class="lx-ico" data-x="toc" aria-label="${esc(t('lxToc'))}">${I.toc}</button>
      <button type="button" class="lx-ico" data-x="find" aria-label="${esc(t('lxFind'))}">${I.find}</button>
      <button type="button" class="lx-ico" data-x="set" aria-label="${esc(t('lxAa'))}">${I.aa}</button>
      <button type="button" class="lx-ico" data-x="more" aria-label="${esc(T('more'))}">${I.more}</button>
    </div>
    <div class="lx-wrap" id="lxWrap">
      <div class="lx-move" id="lxMove"><div class="lx-col" id="lxCol"></div>
        <div class="lx-chnav" id="lxNav"><button type="button" data-x="chprev">${esc(T('prevCh'))}</button><button type="button" data-x="chnext">${esc(T('nextCh'))}</button></div></div>
      <div class="lx-tap l" data-x="prev"></div>
      <div class="lx-tap r" data-x="next"></div>
      <div class="lx-rib" id="lxRib" hidden></div>
      <div class="lx-csh" id="lxCs"></div>
      <div class="lx-cv" id="lxCv"><div class="lx-cvi" id="lxCvi"></div></div>
      <div class="lx-cf" id="lxCf"><div class="lx-cfi" id="lxCfi"><i class="lx-fsh" id="lxFsh"></i></div></div>
      <div class="lx-dim" id="lxDim"></div>
      <div class="lx-load" id="lxLoad">${esc(t('lxLoading'))}</div>
      <div class="lx-bpill" id="lxBpill"></div>
    </div>
    <button type="button" class="lx-lang" id="lxLang" data-x="lang" hidden></button>
    <div class="lx-srb" id="lxSr" hidden>
      <button type="button" class="lx-ico" data-x="srprev" aria-label="${esc(T('srPrev'))}">${SVG('<path d="M15 6l-6 6 6 6"/>', 22)}</button>
      <span class="lx-srn" id="lxSrN"></span>
      <button type="button" class="lx-ico" data-x="srnext" aria-label="${esc(T('srNext'))}">${SVG('<path d="M9 6l6 6-6 6"/>', 22)}</button>
      <button type="button" class="lx-ico" data-x="srlist" aria-label="${esc(T('srList'))}">${I.findbk}</button>
      <button type="button" class="lx-ico" data-x="srx" aria-label="${esc(T('srExit'))}">${I.x}</button>
    </div>
    <div class="lx-dock" id="lxDock"></div>
    <div class="lx-foot">
      <div class="lx-fi"><span id="lxPg"></span><span class="lx-sep">·</span><span id="lxPct"></span>
        <button type="button" class="lx-ico lx-orient" data-x="orient" aria-label="${esc(T('orient'))}">${I.rot}</button></div>
      <div class="lx-trk lx-trk2" id="lxTrk2"><span class="lx-segs"><i id="lxSeg2" class="part"></i></span><b id="lxDot2"></b></div>
      <div class="lx-trk" id="lxTrk"><span class="lx-segs" id="lxSegs"></span><b id="lxDot"></b></div>
    </div>
    <div class="lx-menu" id="lxMenu"></div>
    <div class="lx-panel" id="lxP"></div>`;
  document.body.appendChild(el);
  wrapEl = $('#lxWrap', el); moveEl = $('#lxMove', el); colEl = $('#lxCol', el);
  dimEl = $('#lxDim', el); loadEl = $('#lxLoad', el); panelEl = $('#lxP', el);
  authEl = $('#lxAuthor', el); chapEl = $('#lxChap', el); pgEl = $('#lxPg', el); pctEl = $('#lxPct', el);
  trkEl = $('#lxTrk', el); segsEl = $('#lxSegs', el); dotEl = $('#lxDot', el); wireTrack(); trk2El = $('#lxTrk2', el); dot2El = $('#lxDot2', el); seg2El = $('#lxSeg2', el); wireTrack2();
  dockEl = $('#lxDock', el); menuEl = $('#lxMenu', el); titleEl = $('#lxTitle', el);
  bmEl = $('#lxBm', el); ribEl = $('#lxRib', el); langEl = $('#lxLang', el); srEl = $('#lxSr', el);
  navEl = $('#lxNav', el); cvEl = $('#lxCv', el); cviEl = $('#lxCvi', el); csEl = $('#lxCs', el); flapEl = $('#lxCf', el); flapIn = $('#lxCfi', el); fshEl = $('#lxFsh', el);
  el.addEventListener('click', onTap);
  /* Flechas "seguir seleccionando": un toque normal fuera del texto hace que Android quite las asas de la
     selección. Se consume el toque (sin "click") y la acción se hace al soltar, así las asas siguen y
     aparecen en la página nueva. Mantener pulsado Diccionario/Traducir abre la lista para cambiar de app. */
  let dkX = null, lpT = 0, lpDone = false;
  dockEl.addEventListener('touchstart', e => {
    const sx = e.target.closest('[data-x="selnext"],[data-x="selprev"]');
    if (sx) { e.preventDefault(); dkX = sx; return; }
    const lk = e.target.closest('[data-x="dict"],[data-x="tr"]');
    lpDone = false; clearTimeout(lpT);
    if (lk) lpT = setTimeout(() => { lpDone = true; if (selInfo) appPicker(lk.dataset.x === 'tr' ? 't' : 'd', selInfo.q); }, 550);
  }, { passive: false });
  dockEl.addEventListener('touchmove', () => clearTimeout(lpT), { passive: true });
  dockEl.addEventListener('touchend', e => {
    clearTimeout(lpT);
    if (lpDone) { e.preventDefault(); lpDone = false; return; }
    if (!dkX) return;
    const b = dkX; dkX = null; e.preventDefault();
    const t = e.changedTouches && e.changedTouches[0], r = b.getBoundingClientRect();
    if (t && (t.clientX < r.left - 12 || t.clientX > r.right + 12 || t.clientY < r.top - 12 || t.clientY > r.bottom + 12)) return;
    selCross(b.dataset.x === 'selnext' ? 1 : -1);
  }, { passive: false });
  dockEl.addEventListener('touchcancel', () => { dkX = null; clearTimeout(lpT); });
  dockEl.addEventListener('contextmenu', e => { if (e.target.closest('[data-x="dict"],[data-x="tr"]')) e.preventDefault(); });
  /* en modo páginas nada se desplaza: al seleccionar, el sistema movía el contenedor y el texto se iba hacia arriba */
  el.addEventListener('scroll', () => {
    if (P.mode === 'scroll') return;
    /* Android intenta desplazar el texto hacia la derecha: es que el asa de selección está apretada contra el borde */
    unscroll();
  }, true);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && el.classList.contains('on')) { schTick(); rtLast = Date.now(); if (wayAsk) setTimeout(wayCheck, 350); } });
  try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (P.sch === 'sys' && el.classList.contains('on')) schTick(); }); } catch (e) {}
  document.addEventListener('visibilitychange', () => { if (document.hidden && el.classList.contains('on') && (bk || PM)) { clearTimeout(posT); if (PM) pdfWritePos(); else writePos(); } });

  const w = wrapEl;
  /* tocar a los lados pasa página; mantener pulsado selecciona texto (no hay capas encima) */
  /* Un toque se atiende al soltar el dedo (no se espera al "click" del sistema, que a veces se pierde justo
     después de pasar página); el click que llegue después se ignora. */
  let tapDone = -1e9;
  const tapAt = (tg, cx, cy) => {
    if (PM) return;
    const hm = tg.closest && tg.closest('mark.lx-hl');
    if (hm && !hasSel()) { openHlEditor(hm.dataset.id); return; }
    if (hasSel()) return;
    if (performance.now() - openedAt < 500) return;
    if (menuEl.classList.contains('on')) { hideMenu(); return; }   /* con el menú abierto, el toque de fuera solo lo cierra */
    hideDock();
    if (tg.closest && tg.closest('[data-x]')) return;
    /* toda la pantalla es el libro; las barras salen al tocar el centro (o en cualquier parte si es desplazar) */
    if (P.mode === 'scroll') { toggleUi(); return; }
    const r = w.getBoundingClientRect(), x = (cx - r.left) / r.width;
    tapY = cy - r.top;
    if (x < 0.3) go(-1); else if (x > 0.7) go(1); else toggleUi();
    tapY = null;
  };
  w.addEventListener('click', e => { if (PM || performance.now() - tapDone < 700) return; tapAt(e.target, e.clientX, e.clientY); });
  /* deslizar para pasar página. Con "pasar hoja" la hoja sigue al dedo mientras arrastras */
  let x0 = null, y0 = null, lx = 0, lt = 0, t0 = 0, vx = 0, drag = false, bz = null, sd = null, selTouch = false, lateDrag = false, menuWas = false;
  w.addEventListener('touchstart', e => {
    if (PM) return;
    if (e.touches.length !== 1) { lpStop(); if (drag) { drag = false; curlSettle(false); } if (sd) slideEnd(0, true); x0 = null; return; }
    const tch = e.touches[0]; x0 = tch.clientX; y0 = tch.clientY; lx = x0; lt = performance.now(); t0 = lt; vx = 0; drag = false; lpFire = false; lateDrag = false; selTouch = hasSel(); menuWas = menuEl.classList.contains('on'); lpStart(e, tch);
    bz = null;
  }, { passive: true });
  w.addEventListener('touchmove', e => {
    if (PM || x0 == null || menuWas) return;
    if (lpT && (Math.abs(e.touches[0].clientX - x0) > 10 || Math.abs(e.touches[0].clientY - y0) > 10)) lpStop();
    /* un arrastre que empieza mucho después de posar el dedo es de las pinzas de selección, no un pase de página */
    if (!drag && !sd && !bz && !lateDrag && performance.now() - t0 > 350
      && (Math.abs(e.touches[0].clientX - x0) > 10 || Math.abs(e.touches[0].clientY - y0) > 10)) lateDrag = true;
    /* brillo: deslizar arriba/abajo por el lado izquierdo (en modo páginas) */
    if (P.mode !== 'scroll' && !drag && !selTouch && !hasSel()) {
      const tch = e.touches[0], dy = tch.clientY - y0, dx = tch.clientX - x0;
      if (!bz && x0 - w.getBoundingClientRect().left < w.clientWidth * 0.22 && Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx) * 1.5) {
        bz = { v0: brightNow(), y0: tch.clientY }; hideUi();
      }
      if (bz) { setBright(Math.max(0.02, Math.min(1, bz.v0 - (tch.clientY - bz.y0) / (w.clientHeight * 0.8))), true); return; }
    }
    if (hasSel()) selTouch = true;
    if (P.mode === 'scroll' || selTouch || lateDrag || (P.anim !== 'curl' && P.anim !== 'slide')) return;
    const tch = e.touches[0], dx = tch.clientX - x0, dy = tch.clientY - y0, now = performance.now();
    vx = (tch.clientX - lx) / Math.max(1, now - lt) * 0.6 + vx * 0.4; lx = tch.clientX; lt = now;
    /* "deslizar": la página sigue al dedo; al soltar se completa o vuelve */
    if (P.anim === 'slide') {
      if (!sd) {
        if (busy || curling || Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
        ttsStop(); hideUi();
        if (stk && stk.fin) stDone(stk.ok);
        const d0 = dx < 0 ? 1 : -1, n0 = page + d0;
        if (n0 >= 0 && n0 < pages) { if (stBegin(d0, n0)) sd = { stk: true, w: wrapEl.clientWidth }; }
        else if (stBegin(d0, page, true)) sd = { stk: true, w: wrapEl.clientWidth };
      }
      if (sd && sd.stk) { stMove(dx); return; }
      if (!sd) {
        let b0 = -page * wrapEl.clientWidth;
        try { const m = new DOMMatrix(getComputedStyle(moveEl).transform); if (isFinite(m.m41)) b0 = m.m41; } catch (e2) {}
        sd = { b: b0, w: wrapEl.clientWidth };
        moveEl.style.transition = 'none';
      }
      const d = dx < 0 ? 1 : -1, n = page + d;
      moveEl.style.transform = `translate3d(${(sd.b + ((n < 0 || n >= pages) ? dx * 0.3 : dx)).toFixed(1)}px,0,0)`;
      return;
    }
    if (!drag) {
      if (busy || Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      const d = dx < 0 ? 1 : -1, n = page + d;
      if (n < 0 || n >= pages) return;            /* al cambiar de capítulo se usa el gesto normal al soltar */
      ttsStop(); hideUi();
      if (!curlBegin(d, n, y0 - w.getBoundingClientRect().top)) return;
      drag = true;
    }
    curlDragMove(dx, dy);
  }, { passive: true });
  w.addEventListener('touchcancel', () => { if (PM) return; realign(); lpStop(); selTouch = false; lateDrag = false; if (drag) { drag = false; curlSettle(false); } if (sd) slideEnd(0, true); if (bz) { bz = null; savePrefs(); } x0 = null; }, { passive: true });
  w.addEventListener('touchend', e => {
    if (PM) return;
    realign();
    if (x0 == null) return;
    if (bz) { bz = null; x0 = null; savePrefs(); return; }
    if (menuWas) { menuWas = false; x0 = null; hideMenu(); tapDone = performance.now(); return; }
    const tch = e.changedTouches[0], dx = tch.clientX - x0, dy = tch.clientY - y0;
    x0 = null;
    if (sd) { slideEnd(dx, false, vx); return; }
    if (drag) {
      drag = false;
      const g = cg;
      if (g) { const pr = curlProg(g); curlSettle(pr > 0.1 || (pr > 0.02 && Math.abs(vx) > 0.28 && (vx < 0) === (g.d > 0))); }
      return;
    }
    lpStop();
    if (lpFire) { lpFire = false; tapDone = performance.now(); return; }
    /* si había texto seleccionado (o se seleccionó con este gesto), el toque solo quita la selección:
       ni pasa página ni saca las barras, y tampoco lo hace el "click" que llega después */
    if (selTouch || hasSel()) { selTouch = false; lateDrag = false; tapDone = performance.now(); return; }
    if (lateDrag) { lateDrag = false; tapDone = performance.now(); return; }
    if (P.mode === 'scroll') return;
    if (Math.abs(dx) < 12 && Math.abs(dy) < 12 && performance.now() - t0 < 450) { tapDone = performance.now(); tapAt(e.target, tch.clientX, tch.clientY); return; }
    if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy) * 1.3) { dx < 0 ? go(1) : go(-1); }
  }, { passive: true });
  /* suelta la página arrastrada: si pasó de cierta distancia (o fue un gesto rápido) se completa con la animación normal; si no, vuelve */
  function slideEnd(dx, cancel, v) {
    const s = sd; sd = null; if (!s) return;
    if (s.stk) {
      const q = stk; if (!q) return;
      const fast = Math.abs(v || 0) > 0.22 && Math.abs(q.x) > 8 && (v < 0) === (q.d > 0);
      const okk = !cancel && (Math.abs(q.x) > Math.min(s.w * 0.1, 56) || fast);
      /* en el borde: se suelta la capa y el cambio de capítulo sigue desde donde quedó, con el vecino ya debajo */
      if (q.bound && okk) { const x = q.x, d = q.d; stDone(false); go(d, false, x); return; }
      stFinish(okk);
      return;
    }
    const base = -page * wrapEl.clientWidth, d = dx < 0 ? 1 : -1, n = page + d;
    moveEl.style.transition = '';
    if (!cancel && n >= 0 && n < pages && (Math.abs(dx) > Math.min(s.w * 0.1, 56) || (Math.abs(v || 0) > 0.22 && Math.abs(dx) > 8 && (v < 0) === (d > 0)))) { go(d, true); return; }
    if (!cancel && (n < 0 || n >= pages) && Math.abs(dx) > 32) {
      /* en el borde del capítulo: el cambio de capítulo sigue desde donde quedó la página arrastrada, sin saltos */
      const can = !busy && ((d > 0 && si < bk.spine.length - 1) || (d < 0 && si > 0));
      moveEl.style.transform = `translate3d(${base}px,0,0)`;
      if (can) { go(d, false, dx * 0.3); return; }
      if (d > 0 && !busy) go(d);               /* último capítulo: ofrece marcar como leído */
      return;
    }
    moveEl.style.transform = `translate3d(${base}px,0,0)`;
  }
  /* modo desplazar: el avance se calcula al mover el scroll */
  let raf = 0;
  w.addEventListener('scroll', () => {
    if (PM) return;
    if (P.mode !== 'scroll') {
      if (w.scrollTop) w.scrollTop = 0; if (w.scrollLeft) w.scrollLeft = 0;
      return;
    }
    if (raf) return;
    hideUi();
    raf = requestAnimationFrame(() => { raf = 0; paint(); });
  }, { passive: true });
  /* barra de subrayar al seleccionar */
  let st = null;
  document.addEventListener('selectionchange', () => {
    if (!el || !el.classList.contains('on')) return;
    if (PM) { clearTimeout(st); st = setTimeout(pdfSelection, 220); return; }
    guardBigSel();
    clearTimeout(st);
    st = setTimeout(onSelection, 220);
    /* pasar de página arrastrando el asa al borde quedó quitado: solo con las flechas de la barra */
  });
  let rzT = 0, rzW = 0, rzH = 0;
  /* al cambiar el tamaño se vuelve a paginar, salvo que haya texto seleccionado: el teclado o la barra
     del sistema cambian el alto y el texto saltaría en mitad de la selección (se espera a que se suelte) */
  const onResize = () => {
    clearTimeout(rzT);
    rzT = setTimeout(() => {
      if (!el || !el.classList.contains('on')) return;
      const w2 = wrapEl.clientWidth, h2 = wrapEl.clientHeight;
      if (w2 === rzW && h2 === rzH) return;
      if (hasSel()) { rzT = setTimeout(onResize, 400); return; }
      rzW = w2; rzH = h2; if (PM) { pdfResize(); return; } ensureOff(); relayout(true);
    }, 160);
  };
  addEventListener('resize', onResize);
  try { if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => { if (el && el.classList.contains('on') && bk && !busy) { ensureOff(); relayout(true); } }); } catch (e) {}
}

/* barras superior e inferior: ocultas mientras lees */
const toggleUi = () => { if (!el) return; const on = el.classList.toggle('ui'); if (on) { trkW = trkEl.clientWidth || trkW; showProgress(gdone()); paintCh(); } };
const hideUi = () => { if (el && el.classList.contains('ui')) el.classList.remove('ui'); };

const unscroll = () => { if (!wrapEl || P.mode === 'scroll') return; if (wrapEl.scrollTop) wrapEl.scrollTop = 0; if (wrapEl.scrollLeft) wrapEl.scrollLeft = 0; if (el.scrollTop) el.scrollTop = 0; if (el.scrollLeft) el.scrollLeft = 0; };
const hasSel = () => { const s = getSelection(); return !!(s && !s.isCollapsed && s.toString().trim()); };

function applyPrefs() {
  el.dataset.theme = P.theme;
  ['slide', 'fade', 'curl'].forEach(a => el.classList.toggle('lx-anim-' + a, P.anim === a));
  wrapEl.classList.toggle('lx-scrollmode', P.mode === 'scroll');
  el.classList.toggle('lx-chb', P.chb === 'show');
  const c = colEl;
  c.style.setProperty('--lx-fs', P.fs + 'px');
  c.style.setProperty('--lx-lh', P.lh);
  c.style.setProperty('--lx-pad', P.pad + 'px');
  c.classList.remove('lx-sp');
  c.style.setProperty('--lx-font', FONTS[P.font] || FONTS.serif);
  if (P.fg) c.style.setProperty('--lx-text', P.fg); else c.style.removeProperty('--lx-text');
  dimEl.style.opacity = !nativeBr() && P.bright != null ? (1 - P.bright) * 0.75 : 0;
  if (PM) pdfApply();
}

/* fracción del capítulo donde está el principio de lo que se ve */
function frac() {
  if (PM) return P.mode === 'scroll' ? (PM.fr || 0) : 0;
  if (P.mode === 'scroll') {
    const w = wrapEl;
    return w.scrollHeight > 0 ? Math.min(0.9999, w.scrollTop / w.scrollHeight) : 0;
  }
  return pages > 1 ? page / pages : 0;
}
/* tramo [a,b) del capítulo que se ve ahora */
function viewRange() {
  if (PM) { const f = P.mode === 'scroll' ? (PM.fr || 0) : 0; return [f, Math.min(1, f + 0.0001)]; }
  if (P.mode === 'scroll') {
    const w = wrapEl, h = Math.max(1, w.scrollHeight);
    return [w.scrollTop / h, (w.scrollTop + w.clientHeight) / h];
  }
  return [page / pages, (page + 1) / pages];
}

/* El texto se reparte en columnas del ancho de la pantalla y se avanza
   moviendo el carro. Es la forma más barata de paginar: el navegador hace
   el reparto una vez y pasar página es solo un transform. */
/* Holgura (px) del alto útil: los renglones se colocan con decimales y, tras muchos, el redondeo puede
   sumar algún píxel; sin esto el último renglón saltaría a la página siguiente y quedaría un hueco. */
const SLACK = 3;
/* Las imágenes ocupan un número entero de renglones (con el hueco repartido arriba y abajo).
   Si no, todo lo que va después en esa página queda descuadrado; y una imagen a la que no le cabe
   el margen se "parte" entre dos páginas y parece que sale doble. */
function snapImgs(lhp, ch) {
  const ims = [...colEl.querySelectorAll('img,svg')].filter(x => x.tagName.toLowerCase() === 'svg' || !x.closest('svg'));
  ims.forEach(x => { x.style.marginTop = ''; x.style.marginBottom = ''; });
  if (!lhp || !ims.length) return;
  const hs = ims.map(x => x.getBoundingClientRect().height);
  ims.forEach((x, k) => {
    const h = hs[k];
    if (!(h > 0)) return;
    let tot = Math.ceil(h / lhp - 0.02) * lhp;
    if (tot > ch) tot = h;               /* la imagen llena la página: sin márgenes */
    const ex = Math.max(0, tot - h);
    x.style.marginTop = (ex / 2) + 'px'; x.style.marginBottom = (ex / 2) + 'px';
  });
}
/* Algunos epub traen la misma ilustración dos veces seguidas (grande y pequeña, o la portada repetida).
   Se ven las dos porque el lector no carga los estilos del libro, que escondían una. Como pueden ser
   archivos distintos con el mismo dibujo, no basta comparar el nombre: se comparan las imágenes de
   verdad, reducidas a 8x8 en blanco y negro, y si son la misma se deja solo la grande. */
const AH = new Map();
/* huella de una imagen: se reduce a 16x16 en gris y se normaliza (se le quita su brillo y su contraste medios).
   Dos huellas se comparan por correlación, que aguanta bien que una sea la versión pequeña de la otra;
   el método anterior (blanco o negro según la mediana) fallaba justo con los dibujos a línea. */
function aSig(im) {
  const k = im.currentSrc || im.src || '';
  if (k && AH.has(k)) return AH.get(k);
  let out = null;
  try {
    const M = 64, T = 16;
    let w = im.naturalWidth, h = im.naturalHeight;
    if (!w || !h) return null;
    /* se baja de tamaño a la mitad cada vez: de golpe, el navegador se salta píxeles y la versión grande
       y la pequeña del mismo dibujo salen distintas */
    let cur = im;
    while (w > M * 2 && h > M * 2) {
      const nw = Math.max(M, w >> 1), nh = Math.max(M, h >> 1);
      const c2 = document.createElement('canvas'); c2.width = nw; c2.height = nh;
      const x2 = c2.getContext('2d');
      x2.imageSmoothingEnabled = true; try { x2.imageSmoothingQuality = 'high'; } catch (e) {}
      x2.fillStyle = '#fff'; x2.fillRect(0, 0, nw, nh);   /* lo transparente cuenta como blanco */
      x2.drawImage(cur, 0, 0, nw, nh);
      cur = c2; w = nw; h = nh;
    }
    const cv = document.createElement('canvas'); cv.width = M; cv.height = M;
    const c = cv.getContext('2d', { willReadFrequently: true });
    c.imageSmoothingEnabled = true; try { c.imageSmoothingQuality = 'high'; } catch (e) {}
    c.fillStyle = '#fff'; c.fillRect(0, 0, M, M);
    c.drawImage(cur, 0, 0, M, M);
    const d = c.getImageData(0, 0, M, M).data, g = new Float64Array(T * T), B = M / T;
    let sum = 0;
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      let v = 0;
      for (let b = 0; b < B; b++) for (let a = 0; a < B; a++) {
        const p = ((y * B + b) * M + (x * B + a)) * 4;
        v += d[p] * 0.299 + d[p + 1] * 0.587 + d[p + 2] * 0.114;
      }
      v /= B * B; g[y * T + x] = v; sum += v;
    }
    const mean = sum / g.length;
    let vr = 0;
    for (let i = 0; i < g.length; i++) { g[i] -= mean; vr += g[i] * g[i]; }
    const sd = Math.sqrt(vr / g.length);
    /* una imagen casi lisa (un color de fondo) se parecería a cualquier otra: no sirve para comparar */
    if (sd >= 6) { for (let i = 0; i < g.length; i++) g[i] /= sd; out = g; }
  } catch (e) { out = null; }
  if (k) AH.set(k, out);
  return out;
}
/* 1 = iguales, 0 = nada que ver */
const aCorr = (a, z) => { let n = 0; for (let i = 0; i < a.length; i++) n += a[i] * z[i]; return n / a.length; };
/* ¿hay texto de verdad entre estas dos imágenes? */
function textBetween(a, z) {
  try { const r = document.createRange(); r.setStartAfter(a); r.setEndBefore(z); return !!r.toString().replace(/[\s ]/g, ''); }
  catch (e) { return true; }
}
/* la imagen y, si está sola dentro, su envoltorio (para no dejar un hueco en blanco) */
function dropImg(im, bound) {
  bound = bound || colEl;
  let rm = im;
  while (rm.parentElement && rm.parentElement !== bound && rm.parentElement.children.length === 1 && !rm.parentElement.textContent.trim()) rm = rm.parentElement;
  rm.remove();
}
let twins = null, origImgs = [], origGap = [], lateT = 0;
const imgsOf = root => [...root.querySelectorAll('img')];
/* ¿cuáles de estas imágenes consecutivas son la misma ilustración? (índices de las que sobran) */
function dupIdx(list, gap, out) {
  out = out || new Set();
  let added = false;
  for (let i = 0; i + 1 < list.length; i++) {
    const a = list[i], b = list[i + 1];
    if (gap[i]) continue;
    if (!a.naturalWidth || !b.naturalWidth) continue;
    const ra = a.naturalWidth / a.naturalHeight, rb = b.naturalWidth / b.naturalHeight;
    if (Math.abs(ra - rb) > Math.max(ra, rb) * 0.08) continue;
    const sa = aSig(a), sb = aSig(b);
    if (!sa || !sb || aCorr(sa, sb) < 0.85) continue;
    /* se queda la de más resolución */
    const small = a.naturalWidth * a.naturalHeight >= b.naturalWidth * b.naturalHeight ? i + 1 : i;
    if (!out.has(small)) { out.add(small); added = true; }
  }
  return added ? out : (out.size ? out : null);
}
/* espera (un rato como mucho) a que las imágenes de un trozo de capítulo carguen y se descodifiquen */
async function settleImgs(root, ms) {
  const ims = imgsOf(root);
  const pend = ims.filter(i => !i.complete);
  if (pend.length) await Promise.race([Promise.all(pend.map(i => new Promise(r => { i.onload = i.onerror = r; }))), sleep(ms)]);
  const dec = ims.filter(i => i.decode);
  if (dec.length) await Promise.race([Promise.all(dec.map(i => i.decode().catch(() => {}))), sleep(Math.round(ms / 2))]);
}
/* se busca por capítulo y se recuerda cuáles sobran. Si alguna imagen tardó en cargar (libros pesados, móvil
   lento), se vuelve a mirar un par de veces más tarde en vez de quedarse con las dos */
function findTwins() {
  origImgs = imgsOf(colEl);
  origGap = origImgs.map((a, i) => i + 1 < origImgs.length ? textBetween(a, origImgs[i + 1]) : true);
  twins = new Set();
  dupIdx(origImgs, origGap, twins);
  applyTwins();
  clearTimeout(lateT);
  const mine = twins;
  const unsure = () => origImgs.length > 1 && origImgs.some((im, i) => !mine.has(i) && !origGap[i] && (!im.naturalWidth || !aSig(im)));
  let tries = 0;
  const again = async () => {
    if (twins !== mine || !unsure() || ++tries > 4) return;
    await settleImgs(colEl, 1500);
    if (twins !== mine) return;
    /* las huellas fallidas no se quedan recordadas */
    origImgs.forEach(im => { const k = im.currentSrc || im.src || ''; if (k && AH.get(k) === null) AH.delete(k); });
    const n = mine.size;
    dupIdx(origImgs, origGap, mine);
    if (mine.size > n && !busy) repaintHl();
    lateT = setTimeout(again, 1500);
  };
  if (unsure()) lateT = setTimeout(again, 800);
}
function applyTwins() {
  if (!twins || !twins.size) return;
  imgsOf(colEl).forEach((im, i) => { if (twins.has(i)) dropImg(im); });
}
function relayout(keepPct) {
  if (!el || !cur || !bk) return;
  /* solo se corta una animación de capítulo si el relayout viene de fuera (girar, ajustes),
     no del propio show() que está cargando el capítulo nuevo debajo de la foto */
  if (chapDone && !busy) chapDone();
  curlDrop();
  const wrap = wrapEl, col = colEl;
  applyPrefs();
  if (P.mode === 'scroll') {
    const f = keepPct === true ? frac() : null;
    col.style.width = ''; col.style.columnWidth = ''; col.style.columnCount = ''; col.style.paddingBottom = ''; col.style.removeProperty('--lx-ch');
    snapImgs(0, 0);
    pages = 1; page = 0; colsNow = 1;
    moveEl.style.transform = '';
    if (f != null) wrap.scrollTop = f * wrap.scrollHeight;
    paint();
    return;
  }
  trkW = dotEl.parentElement.clientWidth;
  const w = wrap.clientWidth, gap = P.pad * 2;
  const off = keepPct === true ? curOff : null;
  const pct = keepPct === true && pages > 1 ? page / pages : null;
  /* en horizontal se parte en dos columnas (cada "página" es un par); el hueco entre columnas es el mismo que entre páginas */
  const two = String(P.cols) !== '1' && w > wrap.clientHeight && w >= 560;
  col.style.setProperty('--lx-gap', gap + 'px');
  col.style.width = w + 'px';
  colsNow = two ? 2 : 1;
  if (two) { col.style.columnCount = '2'; col.style.columnWidth = 'auto'; }
  else { col.style.columnCount = 'auto'; col.style.columnWidth = w - (P.pad * 2) + 'px'; }
  /* el alto útil se ajusta a un número entero de renglones: si sobra casi un renglón abajo, se aprovecha */
  col.style.paddingBottom = '';
  let cs = getComputedStyle(col);
  const lhp = parseFloat(cs.lineHeight) || P.fs * P.lh, pb = parseFloat(cs.paddingBottom);
  const avail = wrap.clientHeight - parseFloat(cs.paddingTop) - pb, res = avail - Math.floor(avail / lhp) * lhp;
  /* el alto útil se deja en un número EXACTO de renglones: si no, los decimales se acumulan y unas
     páginas entran un renglón más que otras. Si abajo sobra casi un renglón entero, se aprovecha. */
  if (res > 0.05) {
    const up = res > lhp * 0.7 && pb - (lhp - res) >= 26;
    /* medio píxel de más: justo lo que falta para que el último renglón no se vaya a la página siguiente */
    col.style.paddingBottom = Math.max(0, pb + (up ? res - lhp : res) - SLACK) + 'px';
  }
  cs = getComputedStyle(col);
  const chpx = Math.max(80, wrap.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom));
  col.style.setProperty('--lx-ch', chpx + 'px');
  snapImgs(lhp, chpx - SLACK);
  pages = Math.max(1, Math.round((col.scrollWidth + P.pad) / w));
  if (off != null) { const pg = pageOfOff(off); page = pg != null ? pg : Math.min(pages - 1, Math.round((pct || 0) * pages)); }
  else if (pct != null) page = Math.min(pages - 1, Math.round(pct * pages));
  page = Math.max(0, Math.min(page, pages - 1));
  paint();
  curlWarm();
}
let lastBm = null, drag = null, curOff = null, anchorT = 0;
const ensureOff = () => { if (curOff == null) curOff = anchorOff(); };
/* posición (en caracteres) de lo primero que se lee en pantalla: sobrevive a cambios de letra, giro o imágenes que cargan */
/* Ancla de la página: cuántos caracteres del capítulo hay antes del primero que se ve.
   Se calcula con la posición de cada texto DENTRO de la columna (no con lo que hay bajo un punto de la
   pantalla), así sale bien aunque la página aún se esté deslizando o doblando. */
const pageOfRect = (r, cr, ww) => Math.floor((r.left - cr.left) / ww + 0.001);
function colTexts() {
  const out = [], w = document.createTreeWalker(colEl, NodeFilter.SHOW_TEXT);
  let n; while ((n = w.nextNode())) if (n.nodeValue.length) out.push(n);
  return out;
}
function nodePages(n, cr, ww) {
  const rg = document.createRange(); rg.selectNodeContents(n);
  const rs = [...rg.getClientRects()].filter(r => r.width > 0 || r.height > 0);
  if (!rs.length) return null;
  return [pageOfRect(rs[0], cr, ww), pageOfRect(rs[rs.length - 1], cr, ww)];
}
function anchorOff() {
  if (P.mode === 'scroll' || !colEl.firstChild) return null;
  try {
    const cr = colEl.getBoundingClientRect(), ww = wrapEl.clientWidth;
    if (!ww) return null;
    if (page <= 0) return 0;
    const ns = colTexts();
    /* primer texto que acaba en esta página o más allá */
    let lo = 0, hi = ns.length - 1, at = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1, pg = nodePages(ns[mid], cr, ww);
      if (pg && pg[1] >= page) { at = mid; hi = mid - 1; }
      else if (!pg) {
        /* texto sin caja (espacios entre bloques): se mira el siguiente que sí tenga */
        let k = mid + 1, q = null; while (k <= hi && !(q = nodePages(ns[k], cr, ww))) k++;
        if (q && q[1] >= page) { at = k; hi = mid - 1; } else lo = k + 1;
      } else lo = mid + 1;
    }
    if (at < 0) return null;
    let acc = 0; for (let k = 0; k < at; k++) acc += ns[k].nodeValue.length;
    const n = ns[at], len = n.nodeValue.length, rg = document.createRange();
    /* dentro del texto: primer carácter que cae en esta página */
    let a = 0, b = len - 1, first = 0;
    while (a <= b) {
      const m = (a + b) >> 1; rg.setStart(n, m); rg.setEnd(n, m + 1);
      const r = [...rg.getClientRects()].find(x => x.width > 0 || x.height > 0);
      if (r && pageOfRect(r, cr, ww) >= page) { first = m; b = m - 1; } else a = m + 1;
    }
    return acc + first;
  } catch (e) { return null; }
}
function pageOfOff(off) {
  try {
    const cr = colEl.getBoundingClientRect(), ww = wrapEl.clientWidth;
    const w = document.createTreeWalker(colEl, NodeFilter.SHOW_TEXT);
    let n, acc = 0;
    while ((n = w.nextNode())) {
      const l = n.nodeValue.length;
      if (acc + l > off) {
        const rg = document.createRange(), k = Math.max(0, Math.min(l - 1, off - acc));
        rg.setStart(n, k); rg.setEnd(n, Math.min(l, k + 1));
        const r = [...rg.getClientRects()].find(x => x.width > 0 || x.height > 0);
        if (!r) { acc += l; continue; }
        return Math.max(0, Math.min(pages - 1, pageOfRect(r, cr, ww)));
      }
      acc += l;
    }
    /* un desplazamiento justo al final del capítulo: es el último carácter */
    if (off >= acc && acc > 0) return pageOfOff(acc - 1);
  } catch (e) {}
  return null;
}
/* progreso del libro entero: cada hoja pesa lo que ocupa; así 40% es 40% del texto y no "capítulo 3 de 8" */
function wts() {
  if (!bk.cum) { let a = 0; bk.cum = bk.w.map(n => (a += n) - n); bk.W = a || 1; }
  return bk;
}
let colsNow = 1;
const chPages = () => P.mode === 'scroll' ? Math.max(1, Math.round(wrapEl.scrollHeight / Math.max(1, wrapEl.clientHeight))) : Math.max(1, pages * colsNow);
function gdone() { if (PM) return pdfF(); wts(); return Math.min(1, (bk.cum[si] + frac() * bk.w[si]) / bk.W); }
/* páginas del libro: estimadas con cuánto texto cabe en una página con la letra elegida */
function pageEst(f) {
  wts();
  const n = chPages();
  /* texto por página: media de TODOS los capítulos medidos con esta misma maquetación (letra, márgenes, tamaño de pantalla),
     no solo del último visto; así el total no baila al cambiar de capítulo */
  const sig = [P.font, P.size, P.lh, P.pad, P.mode, colsNow, wrapEl.clientWidth, wrapEl.clientHeight].join('|');
  if (bk.msig !== sig) { bk.msig = sig; bk.meas = {}; bk.cpp = 0; }
  if (n >= 3) { bk.meas[si] = [bk.w[si], n]; let cw = 0, cn = 0; for (const k in bk.meas) { cw += bk.meas[k][0]; cn += bk.meas[k][1]; } bk.cpp = cw / Math.max(1, cn); }
  /* mientras no se haya medido ningún capítulo largo, una estimación por la geometría (un capítulo de 1 página medio vacío daría un total absurdo) */
  let cpp = bk.cpp;
  if (!cpp) {
    const cs = getComputedStyle(colEl), fsz = parseFloat(cs.fontSize) || 18, lhp = parseFloat(cs.lineHeight) || fsz * 1.5;
    const aw = Math.max(100, wrapEl.clientWidth - 2 * (+P.pad || 0)), ah = Math.max(100, wrapEl.clientHeight);
    cpp = Math.max(200, (aw / (fsz * 0.5)) * Math.floor(ah / lhp) * colsNow * 1.1);
  }
  const total = Math.max(1, Math.round(bk.W / cpp));
  return { cur: Math.min(total, Math.round(f * total) + 1), total };
}
function paint() {
  if (P.mode !== 'scroll') moveEl.style.transform = `translate3d(${-page * wrapEl.clientWidth}px,0,0)`;
  if (!drag) {
    if (!trkW) trkW = trkEl.clientWidth;
    dotEl.style.transform = `translate3d(${(gdone() * trkW).toFixed(1)}px,0,0)`;
  }
  paintBm();
  paintCh();
  if (bk && bk.fragShared) syncLabel();
  /* el ancla se calcula con calma (obliga a maquetar): no en el cuadro en que se pasa la página */
  curOff = null; clearTimeout(anchorT); anchorT = setTimeout(() => { curOff = anchorOff(); }, 160);
  rtMark(); savePos();
  adjSched();
  /* la copia de la página para deslizar se rehace en un rato libre (es de una sola página) */
  if (P.anim === 'slide' && slA && !slA.dataset.all) slWarm();
}
/* barra de progreso del capítulo (opcional): mismo punto y mismo arrastre que la del libro, pero solo dentro del capítulo actual */
function paintCh() {
  if (PM) return;
  if (P.chb !== 'show' || !dot2El) return;
  if (!trkW) trkW = trkEl.clientWidth;
  const f = frac();
  dot2El.style.transform = `translate3d(${(f * trkW).toFixed(1)}px,0,0)`;
  seg2El.style.setProperty('--p', (f * 100).toFixed(1) + '%');
}
function wireTrack2() {
  const at = e => { const r = trk2El.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width))); };
  const mv = f => {
    ttsStop();
    if (P.mode === 'scroll') wrapEl.scrollTop = f * wrapEl.scrollHeight;
    else { const n = Math.max(0, Math.min(pages - 1, Math.round(f * pages))); if (n !== page) { page = n; paint(); } }
    paintCh();
    showProgress(gdone());
  };
  let tap = null;
  const grab = e => { if (!tap) return; clearTimeout(tap.tm); tap = null; drag2 = true; mv(at(e)); };
  trk2El.addEventListener('pointerdown', e => {
    if (!el.classList.contains('ui') || !bk) return;
    trkW = trkEl.clientWidth || trkW;
    try { trk2El.setPointerCapture(e.pointerId); } catch (x) {}
    tap = { x: e.clientX, e, tm: setTimeout(() => { if (tap) grab(tap.e); }, 230) };
    e.preventDefault();
  });
  trk2El.addEventListener('pointermove', e => {
    if (tap) { tap.e = e; if (Math.abs(e.clientX - tap.x) > 8) grab(e); return; }
    if (drag2) mv(at(e));
  });
  const end = () => { if (tap) { clearTimeout(tap.tm); tap = null; } drag2 = false; };
  trk2El.addEventListener('pointerup', end); trk2El.addEventListener('pointercancel', end);
}
/* texto y barra de capítulos (solo con las barras visibles) */
function showProgress(f) {
  if (PM) return pdfProgress(f);
  const e = pageEst(f);
  pgEl.textContent = T('pageOf', e.cur, e.total);
  pctEl.textContent = Math.round(f * 100) + '%';
  paintSegs(f);
}
let segsFor = null, segNodes = [], segStart = [];
function paintSegs(f) {
  wts();
  if (segsFor !== bk) {
    segsFor = bk;
    const d0 = Math.min(...bk.toc.map(x => x.d || 0)), top0 = bk.toc.filter(x => (x.d || 0) === d0);
    let st = [...new Set((top0.length > 1 ? top0 : bk.toc).map(x => x.i))].sort((a, z) => a - z);
    if (!st.length || st[0] > 0) st.unshift(0);
    /* con muchos capítulos los tramos quedarían de un pelo: se agrupan para que se vean */
    if (st.length > 60) { const k = Math.ceil(st.length / 60); st = st.filter((_, i) => i % k === 0); }
    segStart = st;
    const W = bk.W || 1;
    segsEl.style.setProperty('--lx-sgap', (st.length > 40 ? 1 : 2) + 'px');
    segsEl.innerHTML = st.map((a, i) => {
      const z = i + 1 < st.length ? bk.cum[st[i + 1]] : bk.W, x = bk.cum[a];
      return `<i style="left:${(x / W * 100).toFixed(3)}%;width:calc(${((z - x) / W * 100).toFixed(3)}% - var(--lx-sgap))"></i>`;
    }).join('');
    segNodes = [...segsEl.children];
  }
  const pos = f * bk.W;
  segNodes.forEach((n, i) => {
    const a = bk.cum[segStart[i]], z = i + 1 < segStart.length ? bk.cum[segStart[i + 1]] : bk.W;
    if (pos >= z) { if (n.className !== 'done') { n.className = 'done'; n.style.removeProperty('--p'); } }
    else if (pos > a) { n.className = 'part'; n.style.setProperty('--p', ((pos - a) / Math.max(1, z - a) * 100).toFixed(1) + '%'); }
    else if (n.className) { n.className = ''; n.style.removeProperty('--p'); }
  });
}
/* arrastrar el punto: salta de verdad al soltar (a medio camino solo se ve dónde caería) */
function wireTrack() {
  const at = e => { const r = trkEl.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width))); };
  /* Mientras arrastras, dentro del mismo capítulo las páginas pasan de verdad y el punto se pega a la página
     que vas a dejar: así no "retrocede" al soltar (una página es un salto, no un punto cualquiera de la barra). */
  const move = f => {
    wts();
    const pos = f * bk.W;
    let i = 0; while (i < bk.cum.length - 1 && bk.cum[i + 1] <= pos) i++;
    drag.i = i;
    if (i === si && P.mode === 'page' && pages > 0) {
      const p = (pos - bk.cum[i]) / Math.max(1, bk.w[i]);
      const n = Math.max(0, Math.min(pages - 1, Math.round(p * pages)));
      if (n !== page) { page = n; paint(); }
      f = (bk.cum[i] + n / pages * bk.w[i]) / bk.W;
      drag.here = true;
    } else drag.here = false;
    drag.f = f;
    dotEl.style.transform = `translate3d(${(f * trkW).toFixed(1)}px,0,0)`;
    showProgress(f);
  };
  /* un toque suelto en la barra no hace nada (antes pasaba página sin querer al tocar el pie);
     para moverse hay que arrastrar el punto o mantener apretado */
  let tap = null;
  const grab = e => { if (!tap) return; clearTimeout(tap.tm); tap = null; drag = { f: 0 }; move(at(e)); };
  trkEl.addEventListener('pointerdown', e => {
    if (!el.classList.contains('ui') || !bk) return;
    trkW = trkEl.clientWidth || trkW;
    try { trkEl.setPointerCapture(e.pointerId); } catch (x) {}
    tap = { x: e.clientX, e, tm: setTimeout(() => { if (tap) grab(tap.e); }, 230) };
    e.preventDefault();
  });
  trkEl.addEventListener('pointermove', e => {
    if (tap) { tap.e = e; if (Math.abs(e.clientX - tap.x) > 8) grab(e); return; }
    if (drag) move(at(e));
  });
  const end = e => {
    if (tap) { clearTimeout(tap.tm); tap = null; return; }
    if (!drag) return;
    const f = drag.f, here = drag.here; drag = null;
    if (e.type === 'pointercancel') { paint(); return; }
    if (here) { paint(); showProgress(gdone()); return; }   /* ya estás ahí: solo falta fijar el punto */
    jumpTo(f);
  };
  trkEl.addEventListener('pointerup', end); trkEl.addEventListener('pointercancel', end);
}
async function jumpTo(f) {
  wts();
  ttsStop();
  const pos = f * bk.W;
  let i = 0; while (i < bk.cum.length - 1 && bk.cum[i + 1] <= pos) i++;
  const p = Math.max(0, Math.min(1, (pos - bk.cum[i]) / Math.max(1, bk.w[i])));
  if (i === si) { gotoFrac(p, true); showProgress(gdone()); }
  else { await show(i, { pct: p, near: true }); showProgress(gdone()); }
}

let posT = null;
/* ---------- tiempo de lectura ----------
   Cada página pasada (o desplazamiento) suma el rato desde la anterior. Si pasó más de 2 minutos y medio sin
   tocar nada, se entiende que dejaste el teléfono y ese rato NO se cuenta (antes se contaban 2 minutos de
   más cada vez). Al salir del lector, o de la app, se suma el rato de la página en la que estabas.
   Al desplazarse por el texto los avisos llegan muy seguidos: no se pierden, se van acumulando hasta que
   pasa medio segundo. Se guarda por día dentro del libro: b.rt = { 'AAAA-MM-DD': segundos }. */
const RT_CAP = 150000;
let rtLast = 0, rtSv = 0;
const dayKey = d => { const x = d || new Date(); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
function rtMark(end) {
  const now = Date.now(), b = curBook();
  if (!b || !el || !el.classList.contains('on')) { rtLast = 0; return; }
  if (!rtLast) { rtLast = end ? 0 : now; return; }
  const gap = now - rtLast;
  if (gap < 500 && !end) return;             /* se sigue acumulando desde la última marca */
  rtLast = end ? 0 : now;
  if (gap > RT_CAP || gap < 500) return;     /* rato de ausencia: no cuenta */
  const secs = gap / 1000;
  const rt = b.rt || (b.rt = {}), k = dayKey();
  rt[k] = +((rt[k] || 0) + secs).toFixed(1);
  if (now - rtSv > 20000) { rtSv = now; try { save(); } catch (e) {} }
}
const rtTotal = b => { let n = 0; const rt = b && b.rt; if (rt) for (const k in rt) n += +rt[k] || 0; return n; };
function savePos() {
  clearTimeout(posT);
  /* guardar toda la biblioteca en cada página sería pesado: se espera a que dejes de pasar páginas */
  posT = setTimeout(writePos, 1200);
}
function writePos() {
  const b = curBook();
  if (!b || !bk) return;
  if (srAway) return;      /* de visita en un resultado de búsqueda: el progreso solo se mueve al confirmar con la X */
  b.pos = { i: si, p: +frac().toFixed(4), sp: 1 };
  /* ancla: el carácter con el que empieza la página. Al volver a abrir (con otra altura de pantalla,
     otra barra del sistema…) se vuelve a esa misma frase y no a "la página 7", que puede ser otra */
  let off = null;
  if (P.mode === 'page') { off = curOff != null ? curOff : anchorOff(); }
  if (off != null && off >= 0 && isFinite(off)) b.pos.o = Math.round(off);
  if (ver === 1) b.pos.v = 1;
  try { save(); } catch (e) {}
}

/* Va a una posición dentro del capítulo ya pintado */
function gotoFrac(p, near) {
  if (P.mode === 'scroll') {
    const w = wrapEl;
    w.scrollTop = p >= 1 ? w.scrollHeight : p * w.scrollHeight;
  } else {
    page = p >= 1 ? pages - 1 : Math.max(0, Math.min(pages - 1, near ? Math.round(p * pages) : Math.floor(p * pages + 0.001)));
  }
  paint();
}
const paras = () => leafParas(colEl);
function elPage(e) {
  const wrap = wrapEl, w = wrap.clientWidth, wr = wrap.getBoundingClientRect();
  const r = (e.getClientRects()[0]) || e.getBoundingClientRect();
  return Math.max(0, Math.min(pages - 1, Math.floor((r.left - wr.left + page * w) / w + 0.001)));
}
function gotoPara(k) {
  const e = paras()[Math.max(0, k)];
  if (!e) return;
  if (P.mode === 'scroll') {
    const wrap = wrapEl;
    wrap.scrollTop += e.getBoundingClientRect().top - wrap.getBoundingClientRect().top - 8;
  } else page = elPage(e);
  paint();
}
/* índice del primer párrafo que se ve en pantalla */
function topPara() {
  const wrap = wrapEl, wr = wrap.getBoundingClientRect(), list = paras();
  for (let k = 0; k < list.length; k++) {
    for (const r of list[k].getClientRects()) {
      if (P.mode === 'scroll' ? (r.bottom > wr.top + 6 && r.top < wr.bottom) : (r.right > wr.left + 8 && r.left < wr.right - 8)) return k;
    }
  }
  return 0;
}

/* ---------- capítulo vecino a mano ----------
   Se guarda el HTML de los capítulos de al lado y, al llegar a la última (o primera) página, se maqueta en un
   rato libre la primera (o última) página del capítulo vecino. Así, al pasar de capítulo ya hay "algo debajo"
   y la animación empieza al instante en vez de esperar a cargar y maquetar el capítulo nuevo. */
const chCache = new Map();
let chCacheBk = null, adj = null, adjT = 0, adjBusy = false;
async function chHtml(i) {
  if (chCacheBk !== bk) { chCache.clear(); chCacheBk = bk; }
  const k = ver + '|' + i;
  if (chCache.has(k)) return chCache.get(k);
  const h = await chapterHtml(bk, bk.spine[i], ver);
  if (chCacheBk === bk) { chCache.set(k, h); while (chCache.size > 6) chCache.delete(chCache.keys().next().value); }
  return h;
}
/* red de seguridad: pasado un momento tras soltar el dedo, si no hay ninguna animación en marcha,
   la página tiene que estar en su sitio y sin capas encima (por si un gesto se cortó a medias) */
let realT = 0;
function realign() {
  clearTimeout(realT);
  realT = setTimeout(() => {
    if (!el || !el.classList.contains('on') || !bk || P.mode !== 'page') return;
    if (busy || stk || chapDone || curling || fadeA) { realign(); return; }
    const want = `translate3d(${-page * wrapEl.clientWidth}px,0,0)`;
    if (moveEl.style.transform.replace(/\s/g, '') !== want.replace(/\s/g, '')) { moveEl.style.transition = 'none'; moveEl.style.transform = want; void moveEl.offsetWidth; moveEl.style.transition = ''; }
    if (moveEl.style.opacity && moveEl.style.opacity !== '1') moveEl.style.opacity = '';
    if (slv && slv.classList.contains('on')) { slv.classList.remove('on'); slSh.classList.remove('on'); }
    if (adj && adj.el.style.transform === 'none') adj.el.style.transform = ADJ_OFF;
    wrapEl.querySelectorAll('.lx-snap').forEach(x => x.remove());
  }, 700);
}
/* la capa del capítulo vecino espera fuera de la pantalla (no con visibility: se hereda y re-estiliza todo su contenido) */
const ADJ_OFF = 'translate3d(0,-200%,0)';
function adjDrop() {
  clearTimeout(adjT);
  if (adj) { adj.el.remove(); if (adj.top) adj.top.remove(); adj = null; }
}
/* lo que cambia la maquetación: si cambia, lo preparado de antemano ya no vale */
const laySig = () => [P.fs, P.lh, P.pad, P.font, P.paras, P.cols, P.mode, wrapEl ? wrapEl.clientWidth : 0, wrapEl ? wrapEl.clientHeight : 0].join('|');
/* foto de la página actual, para que al cambiar de capítulo la animación arranque sin tener que copiar el capítulo entero en ese momento */
function mkSnap(tx, clip) {
  const snap = moveEl.cloneNode(true);
  snap.removeAttribute('id'); snap.querySelectorAll('[id]').forEach(x => x.removeAttribute('id'));
  const nv = snap.querySelector('.lx-chnav'); if (nv) nv.remove();
  snap.className = 'lx-cp lx-snap';
  snap.style.cssText = 'position:absolute;top:0;bottom:0;left:0;transition:none;pointer-events:none;background:var(--lx-bg);width:' + snapW() + 'px';
  if (clip && snap.firstElementChild) {
    /* marco del tamaño de la pantalla que recorta, con la columna movida por dentro: se pinta una sola página */
    snap.style.cssText = 'position:absolute;inset:0;transition:none;pointer-events:none;overflow:hidden;contain:paint;background:var(--lx-bg)';
    snap.firstElementChild.style.transform = `translate3d(${tx}px,0,0)`;
    return snap;
  }
  snap.style.transform = `translate3d(${tx}px,0,0)`;
  return snap;
}
function adjSched() {
  clearTimeout(adjT);
  if (!el || !bk || P.mode === 'scroll' || P.anim === 'none' || REDUCE) { if (adj) adjDrop(); return; }
  if (adj && (adj.si !== si || adj.page !== page || adj.sig !== laySig())) adjDrop();
  const d = page >= pages - 1 && si < bk.spine.length - 1 ? 1 : page === 0 && si > 0 ? -1 : 0;
  /* sin tocar nada se precarga el HTML del siguiente para que abrirlo no espere */
  adjT = setTimeout(() => {
    const run = async () => {
      if (!el || !el.classList.contains('on') || !bk || busy || curling || stk) return;
      const s0 = si, p0 = page;
      if (si + 1 < bk.spine.length) { try { await chHtml(si + 1); } catch (e) {} }
      if (d && !adj) await adjPrep(d, s0, p0);
    };
    (window.requestIdleCallback ? requestIdleCallback(() => run(), { timeout: 1200 }) : run());
  }, 350);
}
async function adjPrep(d, s0, p0) {
  if (adjBusy) return; adjBusy = true;
  try {
    const i = s0 + d;
    let html = ''; try { html = await chHtml(i); } catch (e) { html = ''; }
    if (si !== s0 || page !== p0 || busy || !hasContent(html)) return;
    const W = wrapEl.clientWidth; if (!W) return;
    /* capa opaca del tamaño de la pantalla (tapa la página actual) con el capítulo vecino dentro */
    const c = document.createElement('div'); c.className = 'lx-adj';
    c.style.cssText = 'position:absolute;inset:0;overflow:hidden;background:var(--lx-bg);pointer-events:none;transform:' + ADJ_OFF;
    const mv = document.createElement('div'); mv.className = 'lx-move';
    mv.style.cssText = 'position:absolute;inset:0;transition:none';
    const col = colEl.cloneNode(false); col.removeAttribute('id');
    const tmp = document.createElement('div'); tmp.innerHTML = html;
    /* del capítulo siguiente solo hace falta la primera página: se recorta el resto para maquetar poco */
    if (d > 0 && tmp.textContent.length > 9000) {
      const tw = document.createTreeWalker(tmp, NodeFilter.SHOW_TEXT); let n, acc = 0, cut = null;
      while ((n = tw.nextNode())) { acc += n.nodeValue.length; if (acc > 9000) { cut = n; break; } }
      if (cut) { const r = document.createRange(); r.setStart(cut, cut.nodeValue.length); r.setEnd(tmp, tmp.childNodes.length); r.deleteContents(); }
    }
    col.innerHTML = tmp.innerHTML;
    col.lang = colEl.lang;
    /* también en el capítulo vecino: si no, al deslizar se ve la ilustración repetida un instante */
    if (col.querySelectorAll('img').length > 1) {
      await settleImgs(col, 700);
      if (si !== s0 || page !== p0 || busy) return;
      const L = imgsOf(col), D = dupIdx(L, L.map((a, i) => i + 1 < L.length ? textBetween(a, L[i + 1]) : true));
      if (D) L.forEach((im, i) => { if (D.has(i)) dropImg(im, col); });
    }
    mv.appendChild(col); c.appendChild(mv);
    moveEl.after(c);
    let tx = 0;
    if (d < 0) {
      const pg = Math.max(1, Math.round((col.scrollWidth + P.pad) / W)); tx = -(pg - 1) * W;
      /* del capítulo anterior solo hace falta su última página: se deja solo esa (pesa mucho menos) */
      try {
        const pc = pageCol(pg - 1, col);
        if (pc) { pc.style.transform = `translate3d(${tx}px,0,0)`; mv.appendChild(pc); if (pageColOk(pc, pg - 1, col)) { col.remove(); pc.style.transform = ''; } else pc.remove(); }
      } catch (e2) {}
    }
    mv.style.transform = `translate3d(${tx}px,0,0)`;
    adjDrop(); adj = { d, si: s0, page: p0, el: c, sig: laySig() };
    /* la foto de la página que sale, ya maquetada y escondida encima (solo para deslizar) */
    if (P.anim === 'slide' && P.mode === 'page') {
      const top = document.createElement('div'); top.className = 'lx-slv';
      const sn = mkSnap(-p0 * W, true); top.appendChild(sn); c.after(top); adj.top = top;
      /* la foto de la página que sale: solo esa página, si sale igual */
      try {
        const pc = pageCol(p0);
        if (pc) { const old = sn.firstElementChild; pc.style.transform = `translate3d(${-p0 * W}px,0,0)`; sn.appendChild(pc); if (pageColOk(pc, p0)) old.remove(); else pc.remove(); }
      } catch (e2) {}
    }
  } catch (e) { /* sin vecino preparado se usa la carga normal */ }
  finally { adjBusy = false; }
}

async function show(i, o) {
  o = o || {};
  if (busy) return;
  busy = true;
  const load = loadEl;
  const move = moveEl;
  si = Math.max(0, Math.min(bk.spine.length - 1, i));
  if (chapDone && !o.snap) chapDone();
  if (P.anim === 'fade' && !o.snap) move.classList.add('lx-out');
  /* el aviso de "cargando" solo aparece si el capítulo tarda de verdad */
  const lt = setTimeout(() => { if (load.hidden) loadShow(); }, 180);
  let html = '';
  try { html = await chHtml(si); } catch (e) { html = ''; }
  clearTimeout(lt); loadDone();
  /* hojas sin nada que leer (portadas vacías, separadores): se saltan en el sentido en que vas */
  if (!hasContent(html) && o.para == null && !o.noSkip) {
    const nx = si + (o.end ? -1 : 1);
    if (nx >= 0 && nx < bk.spine.length) { busy = false; return show(nx, o); }
  }
  curlDrop();
  chapHtml = html || `<p>${esc(t('lxEmptyCh'))}</p>`;
  const col = colEl;
  /* el carro vuelve al inicio sin animación (antes "rebobinaba" todas las páginas al cambiar de capítulo) */
  const prevTr = move.style.transition;
  move.style.transition = 'none';
  if (fadeA) { fadeA.cancel(); fadeA = null; } fadeN = null;
  col.innerHTML = chapHtml;
  twins = null;
  col.lang = (bk.meta && bk.meta.lang) || bk.lang || (isEn() ? 'en' : 'es');
  applyHl();
  page = 0; curOff = null;
  wrapEl.scrollTop = 0;
  /* con imágenes, se espera a que carguen para contar bien las páginas */
  const pend = [...col.querySelectorAll('img')].filter(i => !i.complete);
  if (pend.length) await Promise.race([Promise.all(pend.map(i => new Promise(r => { i.onload = i.onerror = r; }))), sleep(1800)]);
  /* descodificadas de verdad: si no, la huella de la imagen sale vacía y no se detecta la repetida */
  const ims0 = [...col.querySelectorAll('img')].slice(0, 12).filter(i => i.decode);
  if (ims0.length) await Promise.race([Promise.all(ims0.map(i => i.decode().catch(() => {}))), sleep(700)]);
  findTwins();
  relayout();
  if (o.para != null) { if (o.pf != null) goPoint(o.para, o.pf); else gotoPara(o.para); }
  else if (o.end) gotoFrac(1);
  else if (o.pct != null && o.pct > 0) gotoFrac(o.pct, o.near);
  if (o.off != null && P.mode === 'page') { const pg = pageOfOff(o.off); if (pg != null) { page = pg; paint(); } }
  /* entrada del índice con ancla: se va a la página exacta donde está */
  if (o.frag) {
    const a = anchorEl(o.frag);
    if (a && P.mode === 'page') { const pg = anchorPage(a); if (pg != null) { page = pg; paint(); } }
    else if (a) { try { wrapEl.scrollTop = Math.max(0, a.getBoundingClientRect().top - wrapEl.getBoundingClientRect().top + wrapEl.scrollTop - 8); } catch (e) {} }
  }
  void move.offsetWidth;
  move.style.transition = prevTr;
  fragPages();
  const ch = tocAt(si, frac(), null, page);
  paintHead(ch && ch.label); lastLb = ch && ch.label;
  fragPcts(bk);
  move.classList.remove('lx-out');
  const nav = navEl;
  nav.querySelector('[data-x="chprev"]').hidden = si <= 0;
  const last = si >= bk.spine.length - 1, cb = curBook(), fin = last && cb && API.isRead && !API.isRead(cb);
  const nx = nav.querySelector('[data-x="chnext"],[data-x="finish"]');
  nx.hidden = last && !fin;
  nx.dataset.x = last ? 'finish' : 'chnext';
  nx.textContent = last ? T('markRead') : T('nextCh');
  busy = false;
}

function paintHead(label) {
  const b = curBook(), m = bk.meta || {};
  titleEl.textContent = (b && b.title) || m.title || bk.title || '';
  authEl.textContent = (b && b.author) || (m.creators && m.creators[0]) || '';
  const n = t('lxChapter', si + 1, bk.spine.length);
  chapEl.textContent = label || n;
}

/* fundido real entre páginas: sale la actual, entra la nueva (antes solo se notaba al cambiar de capítulo) */
/* destino de un desvanecido en marcha: un toque rápido cuenta desde ahí (antes se perdía el segundo toque) */
let fadeN = null;
function fadeSettle() { if (fadeA) { try { fadeA.cancel(); } catch (e) {} fadeA = null; } if (fadeN != null) { page = fadeN; fadeN = null; paint(); } }
function fadeTurn(n) {
  if (fadeA) { fadeA.cancel(); fadeA = null; fadeN = null; page = n; paint(); fadeA = moveEl.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 140 }); const b = fadeA; b.onfinish = () => { if (fadeA === b) fadeA = null; }; return; }
  fadeN = n;
  const a = fadeA = moveEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, fill: 'forwards' });
  a.onfinish = () => {
    if (fadeA !== a) return;
    fadeN = null; page = n; paint(); a.cancel();
    const b = fadeA = moveEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 170 });
    b.onfinish = () => { if (fadeA === b) fadeA = null; };
  };
}
/* Cambio de capítulo con la misma animación que entre páginas: se deja una foto de la página que sale encima,
   se carga el capítulo nuevo debajo y la foto sale (deslizar, desvanecer o pasar hoja). */
let chapDone = null;
/* la foto de la página que sale lleva fondo opaco en TODO su ancho (todas las páginas del capítulo):
   si no, al estar desplazada hacia la izquierda, la última página quedaba sin fondo y se veía el capítulo nuevo debajo */
const snapW = () => Math.max(wrapEl.clientWidth, (pages + 1) * wrapEl.clientWidth, colEl.scrollWidth + wrapEl.clientWidth);
function snapHold(snap) {
  const h = document.createElement('div');
  h.className = 'lx-snap';
  h.style.cssText = 'position:absolute;inset:0;overflow:hidden;background:var(--lx-bg);pointer-events:none;z-index:2';
  h.appendChild(snap);
  return h;
}
async function chapTurn(d, i, o, from) {
  o = o || {}; from = +from || 0;
  if (P.anim === 'none' || REDUCE || P.mode === 'scroll' || !moveEl.animate || !wrapEl.clientWidth) return show(i, o);
  if (curling && curlEnd) curlEnd();
  const W = wrapEl.clientWidth, H = wrapEl.clientHeight, oldTx = -page * W, ty = tapY, was = si;
  /* con el capítulo vecino ya preparado la animación empieza al instante y el capítulo se carga al terminar */
  if (adj && adj.d === d && adj.si === si && adj.page === page && adj.sig === laySig()) { const A = adj; adj = null; return chapTurnA(A, d, i, o, from, W, oldTx, ty, was); }
  const snap = moveEl.cloneNode(true);
  snap.removeAttribute('id'); snap.querySelectorAll('[id]').forEach(x => x.removeAttribute('id'));
  const nv = snap.querySelector('.lx-chnav'); if (nv) nv.remove();
  snap.className = 'lx-cp lx-snap';
  snap.style.cssText = 'position:absolute;top:0;bottom:0;left:0;transition:none;pointer-events:none;background:var(--lx-bg);width:' + snapW() + 'px';
  snap.style.transform = `translate3d(${oldTx + from}px,0,0)`;
  /* la foto va dentro de una caja opaca del tamaño de la pantalla: el texto de la página está fuera de la caja
     del clon (desplazado), así que el fondo del clon no lo tapaba y el capítulo nuevo se veía debajo, superpuesto */
  const hold = snapHold(snap);
  moveEl.after(hold);
  let done = false; const anims = [];
  const fin = () => {
    if (done) return; done = true; chapDone = null;
    anims.forEach(a => { try { a.cancel(); } catch (e) {} });
    if (curlEnd && cg && cg.chap) curlEnd();
    snap.remove(); hold.remove();
  };
  chapDone = fin;
  try { await show(i, { ...o, snap: true }); } catch (e) { fin(); return; }
  if (done) return;
  if (si === was) { fin(); return; }
  const bx = -page * W, tr = x => ({ transform: `translate3d(${x}px,0,0)` });
  let anim = P.anim;
  if (anim === 'curl' && colEl.textContent.length > 60000) anim = 'fade';
  if (anim === 'curl') {
    const g = curlChap(d, snap, oldTx, ty);
    if (g) { hold.remove(); curlRun(curlGone(g), window.__LXDUR || (from ? 460 : 560), fin, 0.16); return; }
    if (!hold.contains(snap)) hold.appendChild(snap);
    anim = 'fade';
  }
  if (anim === 'slide') {
    /* en pila: la página vieja (encima) se va; la nueva queda quieta debajo y se descubre */
    const opt = { duration: from ? 440 : 600, easing: 'cubic-bezier(.3,.5,.25,1)', fill: 'forwards' };
    const top = document.createElement('div'), sh = document.createElement('div');
    top.className = 'lx-slv on'; sh.className = 'lx-slsh on'; sh.style.opacity = SL_SH;
    snap.style.transform = `translate3d(${oldTx}px,0,0)`;
    moveEl.after(sh); sh.after(top); top.appendChild(snap); hold.remove();
    const cl = fin0 => { top.remove(); sh.remove(); };
    const f0 = fin; chapDone = () => { cl(); f0(); };
    anims.push(sh.animate([{ opacity: SL_SH * (1 - Math.min(1, Math.abs(from) / W)) }, { opacity: 0 }], opt));
    const a = top.animate([tr(from), tr(-d * W)], opt); anims.push(a); a.onfinish = () => { cl(); f0(); };
  } else {
    const opt = { duration: from ? 160 : 210, easing: 'ease-out', fill: 'forwards' };
    anims.push(hold.animate([{ opacity: 1 }, { opacity: 0 }], opt));
    const a = moveEl.animate([{ opacity: 0 }, { opacity: 1 }], opt); anims.push(a); a.onfinish = fin;
  }
}
function chapTurnA(A, d, i, o, from, W, oldTx, ty, was) {
  const pre = P.anim === 'slide' && A.top && A.top.firstChild ? A.top : null;
  const snap = pre ? pre.firstChild : mkSnap(oldTx);
  const hold = pre ? document.createElement('div') : snapHold(snap);
  A.el.style.transform = 'none';
  let done = false; const anims = [], extra = [];
  busy = true;                                  /* durante la animación no se aceptan más gestos */
  const finish = () => {
    if (done) return; done = true; chapDone = null;
    anims.forEach(a => { try { a.cancel(); } catch (e) {} });
    if (curlEnd && cg && cg.chap) curlEnd();
    extra.forEach(x => x.remove()); snap.remove(); hold.remove(); A.el.remove(); if (A.top) A.top.remove();
  };
  const after = async () => {
    if (done) return;
    busy = false;
    try { await show(i, { ...o, snap: true }); } catch (e) {}
    finish();
  };
  chapDone = () => {                            /* algo interrumpe (girar, cerrar…): se deja el capítulo nuevo cargado */
    if (done) return; finish(); busy = false;
    if (si === was && el && el.classList.contains('on')) show(i, o);
  };
  const tr = x => ({ transform: `translate3d(${x}px,0,0)` });
  let anim = P.anim;
  if (anim === 'curl') {
    A.el.after(hold);
    const g = curlChap(d, snap, oldTx, ty);
    if (g) { hold.remove(); curlRun(curlGone(g), window.__LXDUR || (from ? 460 : 560), after, 0.16); return; }
    if (!hold.contains(snap)) hold.appendChild(snap);
    anim = 'fade';
  }
  if (anim === 'slide') {
    /* misma duración que un pase de página normal (al soltar un arrastre, lo que falta de recorrido) */
    const opt = { duration: from ? Math.max(170, Math.round(480 * (W - Math.min(W, Math.abs(from))) / W)) : 600, easing: 'cubic-bezier(.3,.5,.25,1)', fill: 'forwards' };
    const top = pre || document.createElement('div'), sh = document.createElement('div');
    top.className = 'lx-slv on'; sh.className = 'lx-slsh on';
    sh.style.opacity = SL_SH * (1 - Math.min(1, Math.abs(from) / W));
    if (pre) { top.before(sh); extra.push(sh, top); }
    else { A.el.after(sh); sh.after(top); top.appendChild(snap); extra.push(sh, top); }
    anims.push(sh.animate([{ opacity: sh.style.opacity }, { opacity: 0 }], opt));
    const a = top.animate([tr(from), tr(-d * W)], opt); anims.push(a);
    /* el capítulo nuevo se monta DEBAJO mientras la hoja se desliza (la animación va por la tarjeta gráfica y no se
       frena); así al terminar ya está listo y no hay un parón entre la animación y poder seguir leyendo */
    let shown = null;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (done || shown) return;
      busy = false;
      shown = show(i, { ...o, snap: true }).catch(() => {});
    }));
    a.onfinish = async () => { if (done) return; if (shown) { await shown; finish(); } else after(); };
  } else {
    const opt = { duration: from ? 160 : 210, easing: 'ease-out', fill: 'forwards' };
    if (!hold.isConnected) A.el.after(hold);
    const a = hold.animate([{ opacity: 1 }, { opacity: 0 }], opt); anims.push(a); a.onfinish = after;
  }
}
function go(d, keepUi, from) {
  if (PM) return pdfGo(d);
  if (busy || P.mode === 'scroll') return;
  if (stk && stk.fin) stDone(stk.ok);
  if (chapDone) chapDone();
  if (curling && curlEnd) curlEnd();
  ttsStop(); if (!keepUi) hideUi();
  const n = (fadeA && fadeN != null ? fadeN : page) + d;
  if (n >= 0 && n < pages) {
    if (P.anim === 'curl') return curl(d, n);
    if (P.anim === 'fade' && !REDUCE && moveEl.animate) return fadeTurn(n);
    if (P.anim === 'slide') { if (stk) stDone(stk.ok); if (stBegin(d, n)) { stFinish(true, true); return; } }
    page = n; paint(); return;
  }
  fadeSettle();
  if (d > 0 && si < bk.spine.length - 1) return chapTurn(1, si + 1, null, from);
  if (d > 0) return askFinish();
  if (d < 0 && si > 0) return chapTurn(-1, si - 1, { end: true }, from);
}

/* Al abrir un libro que está en "por leer" o "abandonado" se ofrece marcarlo como "leyendo".
   Una vez por sesión de lectura; si se dice que no, no se vuelve a preguntar hasta pasadas unas horas (al día siguiente). */
const RDQ_MS = 12 * 3600 * 1000;
function askReading(bid) {
  const b = curBook();
  if (!b || b.id !== bid || !API.status || !API.setStatus || !el || !el.classList.contains('on')) return;
  const st = API.status(b);
  if (st !== 'unread' && st !== 'dropped') return;
  try { const t0 = +localStorage.getItem('por-leer-rdq:' + b.id); if (t0 && Date.now() - t0 < RDQ_MS) return; } catch (e) {}
  if (dockEl.classList.contains('on') || panelEl.classList.contains('on')) return;
  dock(`<span class="lx-dlbl">${esc(T('rdAsk'))}</span>
    <button type="button" class="lx-dbtn pri" data-x="rdyes">${esc(T('rdYes'))}</button>
    <button type="button" class="lx-dbtn" data-x="rdno">${esc(T('notNow'))}</button>`);
}
/* Al llegar al final del último capítulo se ofrece marcar el libro como leído */
function askFinish(force) {
  const b = curBook();
  if (!b || !API.markRead || API.isRead(b) || (finAsked && !force)) return;
  finAsked = true;
  dock(`<span class="lx-dlbl">${esc(T('finished'))}</span>
    <button type="button" class="lx-dbtn pri" data-x="finyes">${esc(T('markRead'))}</button>
    <button type="button" class="lx-dbtn" data-x="dockx">${esc(T('notNow'))}</button>`);
}

/* ---------- animación "pasar hoja" ----------
   La hoja que sale se dobla: la parte sin doblar es una copia del capítulo
   recortada por la línea del doblez, y el triángulo doblado se dibuja como
   el reverso del papel, con su sombra. Debajo ya está la página nueva.
   La copia se prepara UNA vez por capítulo y se reutiliza, así cada página
   cuesta solo dos recortes por cuadro y ningún cálculo de maquetación. */
function clipRect(W, H, q, n, keepNeg) {
  /* recorta el rectángulo con el semiplano dot(p-q,n) <0 (o >=0 si keepNeg es falso) */
  const pts = [[0, 0], [W, 0], [W, H], [0, H]];
  const f = p => (keepNeg ? -1 : 1) * ((p[0] - q[0]) * n[0] + (p[1] - q[1]) * n[1]);
  const out = [];
  for (let i = 0; i < 4; i++) {
    const a = pts[i], b = pts[(i + 1) % 4], fa = f(a), fb = f(b);
    if (fa >= 0) out.push(a);
    if ((fa >= 0) !== (fb >= 0)) { const k = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); }
  }
  return out;
}
const poly = pts => pts.length < 3 ? 'polygon(0 0,0 0,0 0)' : 'polygon(' + pts.map(p => p[0].toFixed(1) + 'px ' + p[1].toFixed(1) + 'px').join(',') + ')';

let curlA = null, curlB = null, curlRaf = 0, curlEnd = null, cg = null, dragRaf = 0, warmT = 0, tapY = null;
const REDUCE = (() => { try { return matchMedia('(prefers-reduced-motion:reduce)').matches; } catch (e) { return false; } })();
const curlHide = () => { if (cvEl) { cvEl.classList.remove('lx-run'); flapEl.classList.remove('lx-run'); csEl.classList.remove('lx-run'); } };

/* ---------- "deslizar" en pila ----------
   La página que se va queda ENCIMA y se desplaza con el dedo; la de debajo está quieta (tenue) y se va descubriendo.
   La de encima es una copia del capítulo (maquetada una sola vez, en un rato libre) recortada a una página;
   la de debajo es el propio texto, colocado ya en la página de destino. Todo son transformaciones. */
let slv = null, slA = null, slSh = null, stk = null, slT = 0;
const SL_SH = 0.42;
/* Copia de UNA página: solo los bloques que se ven en ella, con un relleno delante que ocupa exactamente lo
   que ocupaba el texto anterior. Así la página sale idéntica, pero la copia pesa una página y no el capítulo
   entero (en capítulos con muchas piezas, como listas de personajes, la copia entera hacía lento todo).
   Se comprueba que la página copiada coincide con la de verdad; si no, se usa la copia entera. */
function pageCol(pg, col) {
  col = col || colEl;
  const kids = [...col.children];
  if (kids.length < 40 || P.mode === 'scroll') return null;
  const W = wrapEl.clientWidth, cr = col.getBoundingClientRect();
  let a = -1, z = -1;
  for (let i = 0; i < kids.length; i++) {
    const rs = kids[i].getClientRects(); if (!rs.length) continue;
    const p0 = pageOfRect(rs[0], cr, W), p1 = pageOfRect(rs[rs.length - 1], cr, W);
    if (p0 > pg) break;
    if (p1 >= pg && a < 0) a = i;
    if (a >= 0) z = i;
  }
  if (a < 0 || z < a) return null;
  const cs = getComputedStyle(col), pt = parseFloat(cs.paddingTop) || 0;
  const chH = parseFloat(col.style.getPropertyValue('--lx-ch')) || (col.clientHeight - pt - (parseFloat(cs.paddingBottom) || 0));
  const r0 = kids[a].getClientRects()[0];
  /* posición del primer bloque en el "hilo" de columnas: columnas enteras antes + altura dentro de la suya */
  const colW = W / Math.max(1, colsNow);
  const ci = Math.floor((r0.left - cr.left) / colW + 0.001);
  const flow = ci * chH + (r0.top - cr.top - pt);
  if (!(flow >= 0) || !isFinite(flow)) return null;
  const c = col.cloneNode(false); c.removeAttribute('id'); c._lx = { a, z };
  const sp = document.createElement('div'); sp.style.cssText = 'height:' + flow.toFixed(2) + 'px;margin:0;padding:0;break-inside:auto';
  c.appendChild(sp);
  for (let i = a; i <= z; i++) {
    const k = kids[i].cloneNode(true);
    if (k.nodeType === 1) { k.removeAttribute('id'); k.querySelectorAll('[id]').forEach(x => x.removeAttribute('id')); }
    if (i === a) {
      /* el relleno sustituye al margen de arriba, y la sangría se copia tal cual (dependía del bloque anterior) */
      const ks = getComputedStyle(kids[i]);
      k.style.marginTop = '0px'; k.style.textIndent = ks.textIndent;
    }
    c.appendChild(k);
  }
  return c;
}
/* ¿la copia de la página coincide con la de verdad? Se comparan, texto a texto, los trozos que caen en esa página */
function pageColOk(copy, pg, live) {
  live = live || colEl;
  try {
    const W = wrapEl.clientWidth, lo = copy._lx;
    if (!lo) return false;
    const texts = root => { const out = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (n.nodeValue.trim()) out.push(n); return out; };
    const A = [], B = [];
    for (let i = lo.a; i <= lo.z; i++) A.push(...texts(live.children[i]));
    [...copy.children].slice(1).forEach(k => B.push(...texts(k)));
    if (!A.length || A.length !== B.length) return false;
    const ca = live.getBoundingClientRect(), cb = copy.getBoundingClientRect();
    const box = (n, c) => { const rg = document.createRange(); rg.selectNodeContents(n); return [...rg.getClientRects()].filter(r => r.width && pageOfRect(r, c, W) === pg).map(r => [r.left - c.left, r.top - c.top]); };
    let seen = 0;
    for (const k of [0, A.length >> 1, A.length - 1]) {
      const x = box(A[k], ca), y = box(B[k], cb);
      if (x.length !== y.length) return false;
      for (let q = 0; q < x.length; q++) if (Math.abs(x[q][0] - y[q][0]) > 1 || Math.abs(x[q][1] - y[q][1]) > 1) return false;
      seen += x.length;
    }
    return seen > 0;
  } catch (e) { return false; }
}
function slPrep() {
  if (slA) { if (!slA.dataset.all && slA.dataset.pg !== String(page)) slFill(); return true; }
  if (P.mode === 'scroll' || REDUCE || !moveEl.animate || !wrapEl.clientWidth) return false;
  /* en capítulos muy largos la copia costaría más que la animación: se usa el deslizar sencillo */
  if (colEl.textContent.length > 60000) return false;
  const c = moveEl.cloneNode(false);
  c.removeAttribute('id');
  c.className = 'lx-cp lx-sla'; c.style.cssText = 'position:absolute;inset:0;transition:none;overflow:hidden;contain:paint';
  slSh = document.createElement('div'); slSh.className = 'lx-slsh';
  slv = document.createElement('div'); slv.className = 'lx-slv'; slv.appendChild(c);
  moveEl.after(slSh); slSh.after(slv); slA = c;
  slFill();
  return true;
}
/* mete en la copia la página actual (solo esa página si se puede; si no, el capítulo entero, una vez) */
function slFill() {
  if (!slA) return;
  const pg = page;
  let colc = pageCol(pg);
  if (colc) {
    slA.replaceChildren(colc);
    colc.style.transform = slX(-pg * wrapEl.clientWidth);
    if (pageColOk(colc, pg)) { slA.dataset.pg = String(pg); delete slA.dataset.all; return; }
  }
  if (slA.dataset.all) return;
  colc = colEl.cloneNode(true); colc.removeAttribute('id'); colc.querySelectorAll('[id]').forEach(x => x.removeAttribute('id'));
  slA.replaceChildren(colc);
  slA.dataset.all = '1'; slA.dataset.pg = 'all';
}
function slWarm() {
  clearTimeout(slT);
  if (P.anim !== 'slide' || P.mode === 'scroll') return;
  if (slA && (slA.dataset.all || slA.dataset.pg === String(page))) return;
  slT = setTimeout(() => {
    const run = () => { if (el && el.classList.contains('on') && bk && P.anim === 'slide' && !stk && !busy) slPrep(); };
    (window.requestIdleCallback ? requestIdleCallback(run, { timeout: 1500 }) : run());
  }, 250);
}
function slDrop() {
  clearTimeout(slT);
  if (stk) { stk.anims.forEach(a => { try { a.cancel(); } catch (e) {} }); stk = null; if (moveEl) { moveEl.style.transition = ''; } }
  if (slv) { slv.remove(); slSh.remove(); slv = slA = slSh = null; }
}
const slX = (x) => `translate3d(${x.toFixed(1)}px,0,0)`;
/* d: +1 = la página sale por la izquierda (siguiente), -1 = por la derecha (anterior) */
function stBegin(d, n, bound) {
  const W = wrapEl.clientWidth;
  /* bound: se arrastra la última (o primera) página del capítulo y debajo se ve la del capítulo vecino */
  if (bound && !(adj && adj.d === d && adj.si === si && adj.page === page)) return false;
  if (!slPrep()) return false;
  if (stk) stDone(stk.ok);
  stk = { d, n, W, x: 0, fin: false, ok: false, anims: [], bound: !!bound };
  /* se mueve la columna DENTRO de un marco del tamaño de la pantalla (que recorta): así solo se pinta una página, no las cientos del capítulo */
  const sc = slA.firstElementChild; if (sc) sc.style.transform = slX(-page * W);
  slv.style.transform = slX(0); slv.classList.add('on');
  slSh.style.opacity = SL_SH; slSh.classList.add('on');
  if (bound) adj.el.style.transform = 'none';
  else { moveEl.style.transition = 'none'; moveEl.style.transform = slX(-n * W); }
  return true;
}
function stMove(dx) {
  const s = stk; if (!s || s.fin) return;
  const d = dx < 0 ? 1 : -1, W = s.W;
  if (d !== s.d) {
    const n = page + d;
    if (s.bound || n < 0 || n >= pages) { dx = 0; }
    else { s.d = d; s.n = n; moveEl.style.transform = slX(-n * W); }
  }
  const x = s.d > 0 ? Math.max(-W, Math.min(0, dx)) : Math.max(0, Math.min(W, dx));
  s.x = x; slv.style.transform = slX(x);
  slSh.style.opacity = (SL_SH * (1 - Math.abs(x) / W)).toFixed(3);
}
function stFinish(ok, tap) {
  const s = stk; if (!s || s.fin) return;
  s.fin = true; s.ok = ok;
  if (tap) { void slv.offsetWidth; stRun(s, ok, 600); return; }
  stRun(s, ok, 0);
}
function stRun(s, ok, fixed) {
  const W = s.W, to = ok ? (s.d > 0 ? -W : W) : 0, from = s.x;
  const dur = fixed || Math.max(170, Math.round(480 * Math.abs(to - from) / W));
  const opt = { duration: dur, easing: 'cubic-bezier(.3,.5,.25,1)', fill: 'forwards' };
  const a1 = slv.animate([{ transform: slX(from) }, { transform: slX(to) }], opt);
  const o0 = parseFloat(slSh.style.opacity) || 0;
  const a2 = slSh.animate([{ opacity: o0 }, { opacity: ok ? 0 : SL_SH }], opt);
  s.anims = [a1, a2];
  a1.onfinish = () => { if (stk === s) stDone(ok); };
}
function stDone(ok) {
  const s = stk; if (!s) return;
  stk = null;
  s.anims.forEach(a => { try { a.cancel(); } catch (e) {} });
  slv.classList.remove('on'); slSh.classList.remove('on');
  if (s.bound) { if (adj) adj.el.style.transform = ADJ_OFF; return; }
  moveEl.style.transition = 'none';
  if (ok) { page = s.n; paint(); } else moveEl.style.transform = slX(-page * s.W);
  void moveEl.offsetWidth; moveEl.style.transition = '';
}

/* la copia deja de servir cuando cambia el capítulo, la letra o los subrayados */
function curlDrop() {
  slDrop(); adjDrop();
  if (cg && cg.chap) return;      /* una hoja de cambio de capítulo en marcha sigue hasta el final */
  if (curlEnd) curlEnd();
  if (curlA) { curlA.remove(); curlA = null; }
  if (curlB) { curlB.remove(); curlB = null; }
  cg = null;
  clearTimeout(warmT);
  curlHide();
}
/* Copia del capítulo para la hoja que sale (lx-cv) y otra para su reverso (lx-cfi): el reverso deja ver
   el texto del otro lado en espejo, como el papel de verdad. Las dos se maquetan UNA vez por capítulo y se
   quedan ocultas con visibility (no display), así pasar página solo cambia recortes y una transformación. */
function curlPrep() {
  if (curlA) return true;
  /* en capítulos muy largos la copia costaría más que la animación: se pasa a deslizar */
  if (colEl.textContent.length > 60000) return false;
  const mk = cls => {
    const c = moveEl.cloneNode(true);
    c.removeAttribute('id');
    c.querySelectorAll('[id]').forEach(x => x.removeAttribute('id'));
    const nv = c.querySelector('.lx-chnav'); if (nv) nv.remove();
    c.className = cls;
    c.style.cssText = 'position:absolute;inset:0;transition:none';
    return c;
  };
  curlA = mk('lx-cp'); cviEl.appendChild(curlA);
  curlB = mk('lx-cp lx-cpb'); flapIn.insertBefore(curlB, fshEl);
  return true;
}
/* se prepara en un rato libre justo tras maquetar, para que la primera hoja no tenga que esperar */
function curlWarm() {
  clearTimeout(warmT);
  if (P.anim !== 'slide') slDrop(); else slWarm();
  if (P.anim !== 'curl' || P.mode === 'scroll' || curlA) return;
  warmT = setTimeout(() => {
    const run = () => { if (el && el.classList.contains('on') && bk && P.anim === 'curl' && !curling) curlPrep(); };
    (window.requestIdleCallback ? requestIdleCallback(run, { timeout: 1500 }) : run());
  }, 250);
}
/* Geometría de la hoja: la esquina C se levanta y va hasta F (el dedo). El doblez es la mediatriz de C-F;
   lo que queda del lado de la esquina se refleja sobre el doblez (el reverso) y deja ver la página nueva. */
/* Solo transformaciones (las mueve la tarjeta gráfica, sin volver a pintar texto en cada cuadro):
   - lx-cv: un "marco" enorme girado con su borde sobre el doblez y overflow:hidden; dentro, la página que sale
     con la transformación inversa, así queda quieta y solo se ve la parte que aún no se ha doblado.
   - lx-cf: otro marco igual con el reverso dentro, reflejado sobre el doblez (texto en espejo, tenue).
   - las sombras son tiras con un degradado fijo, colocadas sobre el doblez con una transformación. */
const mat = m => `matrix(${m[0].toFixed(5)},${m[1].toFixed(5)},${m[2].toFixed(5)},${m[3].toFixed(5)},${m[4].toFixed(2)},${m[5].toFixed(2)})`;
const mmul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
const minv = M => { const d = M[0] * M[3] - M[1] * M[2], a = M[3] / d, b = -M[1] / d, c = -M[2] / d, e = M[0] / d; return [a, b, c, e, -(a * M[4] + c * M[5]), -(b * M[4] + e * M[5])]; };
/* marco con origen en q, eje x a lo largo de (ux,uy) y el borde (u=0) sobre el doblez, centrado en vertical */
const frame = (ux, uy, q, S) => [ux, uy, -uy, ux, q[0] + uy * S / 2, q[1] - ux * S / 2];
let curlLast = 0, curlSlow = 0;
function curlApply(g) {
  const { W, H, C, S } = g;
  /* teléfono lento: si los cuadros tardan, el reverso deja de llevar el texto en espejo */
  const now = performance.now();
  if (curlLast && now - curlLast < 200) { curlSlow = now - curlLast > 34 ? curlSlow + 1 : Math.max(0, curlSlow - 1); if (curlSlow >= 4 && !flapEl.classList.contains('lx-lite')) flapEl.classList.add('lx-lite'); }
  curlLast = now;
  let fx = g.F[0], fy = g.F[1];
  /* el papel no se estira: la esquina no puede alejarse del lomo más que el ancho de la página */
  const sx = C[0] === W ? 0 : W, sy = C[1];
  let dx = fx - sx, dy = fy - sy, r = Math.hypot(dx, dy);
  if (r > W) { fx = sx + dx / r * W; fy = sy + dy / r * W; }
  const oy = H - C[1], R2 = Math.hypot(W, H);
  dx = fx - sx; dy = fy - oy; r = Math.hypot(dx, dy);
  if (r > R2) { fx = sx + dx / r * R2; fy = oy + dy / r * R2; }
  let vx = C[0] - fx, vy = C[1] - fy, len = Math.hypot(vx, vy);
  if (len < 0.5) { vx = C[0] === W ? 1 : -1; vy = 0; len = 0; fx = C[0]; fy = C[1]; }
  const nx = len ? vx / len : vx, ny = len ? vy / len : 0, q = [(C[0] + fx) / 2, (C[1] + fy) / 2];
  /* lo que queda plano: marco orientado hacia el lado contrario a la esquina */
  const K = frame(-nx, -ny, q, S);
  cvEl.style.transform = mat(K);
  cviEl.style.transform = mat(minv(K));
  /* reverso: mismo marco, contenido reflejado sobre el doblez */
  const nq = nx * q[0] + ny * q[1];
  const R = [1 - 2 * nx * nx, -2 * nx * ny, -2 * nx * ny, 1 - 2 * ny * ny, 2 * nx * nq, 2 * ny * nq];
  flapEl.style.transform = cvEl.style.transform;
  flapIn.style.transform = mat(mmul(minv(K), R));
  flapEl.style.opacity = len ? '1' : '0';
  /* sombras: sobre el reverso (oscuro junto al doblez) y la que cae sobre la página nueva */
  const G = frame(nx, ny, q, S), k = Math.min(1, len / (W * 0.6));
  fshEl.style.transform = mat(G) + ` scale(${Math.max(0.05, Math.min(1, len / (W * 0.9))).toFixed(3)},1)`;
  csEl.style.transform = mat(G) + ` scale(${(0.2 + 0.8 * k).toFixed(3)},1)`;
  csEl.style.opacity = (0.45 + 0.55 * k).toFixed(2);
}
/* empieza una hoja (por toque o por arrastre); devuelve null si no se puede y entonces se cambia sin animar.
   y: altura donde empezó el gesto (arriba levanta la esquina de arriba, abajo la de abajo) */
function curlBegin(d, n, y) {
  const W = wrapEl.clientWidth, H = wrapEl.clientHeight;
  if (REDUCE || !W || !H || !curlPrep()) return null;
  if (curlEnd) curlEnd();
  curlA.style.transform = curlB.style.transform = `translate3d(${-page * W}px,0,0)`;
  const top = y != null && y < H * 0.4;
  const C = [d > 0 ? W : 0, top ? 0 : H];
  const S = Math.ceil(Math.hypot(W, H) * 2.2);
  if (wrapEl.dataset.cs !== W + 'x' + H) {
    wrapEl.dataset.cs = W + 'x' + H;
    wrapEl.style.setProperty('--lx-S', S + 'px'); wrapEl.style.setProperty('--lx-W', W + 'px'); wrapEl.style.setProperty('--lx-H', H + 'px');
  }
  const g = cg = { d, n, old: page, W, H, C, S, F: [C[0], C[1]], y0: y, cancel: false };
  cvEl.classList.add('lx-run'); flapEl.classList.add('lx-run'); csEl.classList.add('lx-run');
  curlApply(g);                           /* el primer cuadro ya está cubierto por la hoja */
  page = n; paint();                      /* la página nueva ya está debajo */
  curling = true;
  curlEnd = () => {
    if (curlRaf) cancelAnimationFrame(curlRaf);
    if (dragRaf) cancelAnimationFrame(dragRaf);
    curlRaf = dragRaf = 0; curlEnd = null; curling = false; curlLast = 0;
    curlHide(); cg = null;
    if (g.cancel) { page = g.old; paint(); }   /* soltaste antes de pasar la hoja: se queda donde estaba */
  };
  return g;
}
/* hoja que sale al cambiar de capítulo: la copia ya es la foto de la página vieja y la nueva ya está debajo */
function curlChap(d, snap, tx, y) {
  const W = wrapEl.clientWidth, H = wrapEl.clientHeight;
  if (!W || !H) return null;
  if (curlEnd) curlEnd();
  if (curlA) { curlA.remove(); curlA = null; }
  if (curlB) { curlB.remove(); curlB = null; }
  snap.className = 'lx-cp'; curlA = snap; cviEl.appendChild(curlA);
  curlB = snap.cloneNode(true); curlB.className = 'lx-cp lx-cpb'; flapIn.insertBefore(curlB, fshEl);
  curlA.style.transform = curlB.style.transform = `translate3d(${tx}px,0,0)`;
  const C = [d > 0 ? W : 0, y != null && y < H * 0.4 ? 0 : H], S = Math.ceil(Math.hypot(W, H) * 2.2);
  if (wrapEl.dataset.cs !== W + 'x' + H) {
    wrapEl.dataset.cs = W + 'x' + H;
    wrapEl.style.setProperty('--lx-S', S + 'px'); wrapEl.style.setProperty('--lx-W', W + 'px'); wrapEl.style.setProperty('--lx-H', H + 'px');
  }
  const g = cg = { d, n: page, old: page, W, H, C, S, F: [C[0], C[1]], y0: y, cancel: false, chap: true };
  cvEl.classList.add('lx-run'); flapEl.classList.add('lx-run'); csEl.classList.add('lx-run');
  curlApply(g);
  curling = true;
  curlEnd = () => {
    if (curlRaf) cancelAnimationFrame(curlRaf);
    curlRaf = 0; curlEnd = null; curling = false; curlLast = 0;
    curlHide(); cg = null;
    if (curlA) { curlA.remove(); curlA = null; }
    if (curlB) { curlB.remove(); curlB = null; }
    curlWarm();
  };
  return g;
}
/* cuánto se ha pasado la hoja (0 = plana, 1 = pasada) */
const curlProg = g => Math.max(0, Math.min(1, Math.abs(g.C[0] - g.F[0]) / (g.W * 1.6)));
/* anima la esquina desde donde está hasta "to"; con lift, describe un arco (como al tirar de la esquina) */
function curlRun(to, dur, done, lift) {
  const g = cg, T0 = performance.now(), F0 = [g.F[0], g.F[1]];
  const ease = u => u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  const up = g.C[1] === 0 ? 1 : -1;
  const frame = now => {
    if (cg !== g) return;
    const k = dur > 0 ? Math.min(1, (now - T0) / dur) : 1, e = ease(k);
    g.F[0] = F0[0] + (to[0] - F0[0]) * e;
    g.F[1] = F0[1] + (to[1] - F0[1]) * e + (lift ? up * Math.sin(Math.PI * e) * g.H * lift : 0);
    curlApply(g);
    if (k < 1) curlRaf = requestAnimationFrame(frame); else { curlRaf = 0; done(); }
  };
  curlRaf = requestAnimationFrame(frame);
}
const curlGone = g => [g.d > 0 ? -g.W : 2 * g.W, g.C[1]];
function curl(d, n) {
  const g = curlBegin(d, n, tapY);
  if (!g) { page = n; paint(); return; }
  /* toque: la esquina se levanta un poco hacia dentro y la hoja pasa entera */
  curlRun(curlGone(g), window.__LXDUR || 560, () => { if (curlEnd) curlEnd(); }, 0.16);
}
/* arrastre: la esquina sigue al dedo; al soltar, la hoja termina de pasar o vuelve */
function curlDragMove(dx, dy) {
  const g = cg; if (!g) return;
  g.F[0] = g.C[0] + dx;
  g.F[1] = g.C[1] + dy * 0.9 + (g.C[1] === 0 ? 1 : -1) * Math.min(Math.abs(dx) * 0.12, g.H * 0.08);
  if (!dragRaf) dragRaf = requestAnimationFrame(() => { dragRaf = 0; if (cg === g) curlApply(g); });
}
function curlSettle(commit) {
  const g = cg; if (!g) return;
  if (dragRaf) { cancelAnimationFrame(dragRaf); dragRaf = 0; }
  if (curlRaf) { cancelAnimationFrame(curlRaf); curlRaf = 0; }
  g.cancel = !commit;
  const pr = curlProg(g);
  curlRun(commit ? curlGone(g) : [g.C[0], g.C[1]], Math.max(110, (commit ? 1 - pr : pr) * 420), () => { if (curlEnd) curlEnd(); });
}

/* ---------- marcadores ---------- */
function marksHere() {
  const b = curBook();
  if (!b || !b.marks) return [];
  const [a, z] = viewRange();
  return b.marks.filter(m => verOf(m) === ver && m.i === si && m.p >= a - 0.0005 && m.p < z - 0.0005);
}
function paintBm() {
  if (PM) return pdfBmPaint();
  const on = marksHere().length > 0;
  if (on === lastBm) return;
  lastBm = on;
  bmEl.classList.toggle('on', on);
  ribEl.hidden = !on;
}
function snippetAt(p) {
  const text = (colEl.textContent || '').replace(/\s+/g, ' ');
  let at = Math.floor(p * text.length);
  const sp = text.lastIndexOf(' ', at); if (sp >= 0 && at - sp < 24) at = sp + 1;
  return text.slice(at, at + 80).trim();
}
function toggleBm() {
  if (PM) return pdfToggleBm();
  const b = curBook(); if (!b) return;
  const here = marksHere();
  if (here.length) {
    b.marks = b.marks.filter(m => !here.includes(m));
    if (!b.marks.length) delete b.marks;
    toast(T('bmDel'));
  } else {
    const [a] = viewRange();
    (b.marks = b.marks || []).push({ id: 'm' + Date.now().toString(36), i: si, sp: 1, p: +a.toFixed(4), tx: snippetAt(a), ts: Date.now(), ...(ver ? { v: 1 } : {}) });
    toast(T('bmAdd'));
  }
  try { save(); } catch (e) {}
  paintBm();
}

/* ---------- subrayados y notas ---------- */
const HC = ['y', 'g', 'b', 'p'];
function textNodes(root) {
  const out = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let n, pos = 0;
  while ((n = w.nextNode())) { out.push({ n, s: pos, e: pos + n.data.length }); pos += n.data.length; }
  return out;
}
function wrapRange(col, s, e, h) {
  for (const o of textNodes(col)) {
    if (o.e <= s || o.s >= e) continue;
    let n = o.n;
    const a = Math.max(s, o.s) - o.s, b = Math.min(e, o.e) - o.s;
    if (!n.data.slice(a, b).trim()) continue;
    if (a > 0) n = n.splitText(a);
    if (b - a < n.data.length) n.splitText(b - a);
    const m = document.createElement('mark');
    m.className = 'lx-hl'; m.dataset.id = h.id; m.dataset.c = h.c;
    if (h.n) m.dataset.n = '1';
    n.parentNode.insertBefore(m, n); m.appendChild(n);
  }
}
function applyHl() {
  const b = curBook(); if (!b || !b.hl) return;
  const col = colEl;
  b.hl.filter(h => verOf(h) === ver && h.i === si).forEach(h => wrapRange(col, h.s, h.e, h));
}
/* vuelve a pintar el capítulo sin perder la posición */
function repaintHl() {
  const col = colEl, p = P.mode === 'scroll' ? wrapEl.scrollTop : 0;
  col.innerHTML = chapHtml;
  applyHl();
  applyTwins();
  curlDrop();
  relayout(false);
  if (P.mode === 'scroll') wrapEl.scrollTop = p;
  paint();
}
function selOffsets() {
  const sel = getSelection();
  if (!sel || !sel.rangeCount || sel.isCollapsed) return null;
  const r = sel.getRangeAt(0), col = colEl;
  if (!col.contains(r.startContainer) || !col.contains(r.endContainer)) return null;
  const pre = document.createRange();
  pre.selectNodeContents(col); pre.setEnd(r.startContainer, r.startOffset);
  const s = pre.toString().length, q = r.toString();
  if (!q.trim()) return null;
  const k = paras().findIndex(p => p.contains(r.startContainer));
  return { s, e: s + q.length, q: q.replace(/\s+/g, ' ').trim(), k, raw: (sel.toString() || q) };
}
/* Si el asa de selección se arrastra más allá del borde de la página, el navegador intenta desplazar el texto
   (aquí está bloqueado) y el extremo de la selección queda en la página vecina: se pasa la página sin soltar. */
let selEdgeQ = 0, edgeT = 0, edgeD = 0, edgeSel = '';
let edgeRetry = 0, dwellT = 0, selFirst = '';
/* el extremo de la selección que se está arrastrando (el "foco"): ¿es el final o el principio? */
function focusIsEnd(sel) {
  try { const rg = sel.getRangeAt(0); return sel.focusNode === rg.endContainer && sel.focusOffset === rg.endOffset; } catch (e) { return true; }
}
/* ¿la selección llega ya al último carácter de la página (d=1) o al primero (d=-1)? Medido dentro de la columna */
function selAtEdge(so, d) {
  const c = d > 0 ? charNear(so.e, 1) : charNear(so.s, -1);
  if (!c) return false;
  const p = pageOfRect(c.rect, colEl.getBoundingClientRect(), wrapEl.clientWidth);
  return d > 0 ? p > page : p < page;
}
/* el asa está apretada contra el borde derecho: si la selección ya llega al final de la página, se cruza ya */
function selPush() {
  if (Date.now() - edgeT < 600 || busy || curling || P.mode === 'scroll') return;
  const sel = getSelection(); if (!sel || !sel.rangeCount || sel.isCollapsed || !focusIsEnd(sel)) return;
  const so = selOffsets(); if (!so) return;
  const key = so.s + '|' + so.e;
  if (key === selFirst || key === edgeSel || !selAtEdge(so, 1)) return;
  clearTimeout(dwellT);
  edgeT = Date.now();
  selGrow(1);
}
function selEdge() {
  clearTimeout(dwellT);
  if (!el || !el.classList.contains('on') || P.mode === 'scroll' || busy || curling || (stk && stk.fin) || panelEl.classList.contains('on')) return;
  const sel = getSelection();
  if (!sel || !sel.rangeCount || sel.isCollapsed || !sel.focusNode || !colEl.contains(sel.focusNode)) { selFirst = ''; return; }
  /* recién cruzada una página se espera un poco; si el asa sigue quieta no llegaría otro aviso,
     así que se vuelve a mirar solo al acabar la espera (antes el gesto a veces "no hacía nada") */
  const wait = 600 - (Date.now() - edgeT);
  if (wait > 0) { clearTimeout(edgeRetry); edgeRetry = setTimeout(selEdge, wait + 20); return; }
  /* al llevar el asa al borde, Android desplaza el contenedor para enseñar más texto (aunque no tenga barras):
     se deshace ANTES de medir. Si no, el texto parecía estar en la página anterior y se cruzaba hacia atrás,
     una vez tras otra mientras el dedo seguía en el borde. */
  unscroll();
  const so = selOffsets(); if (!so) return;
  const key = so.s + '|' + so.e;
  if (!selFirst) selFirst = key;
  let r;
  try { const rg = document.createRange(); rg.setStart(sel.focusNode, sel.focusOffset); rg.collapse(true); r = rg.getBoundingClientRect(); } catch (e) { return; }
  if (!r || (!r.left && !r.right)) return;
  /* en qué página está el extremo que se arrastra, medido DENTRO de la columna (no contra la pantalla):
     así no lo engaña ni un desplazamiento del contenedor ni la subida del texto al seleccionar */
  const cr = colEl.getBoundingClientRect(), fp = pageOfRect(r, cr, wrapEl.clientWidth);
  let d = fp > page ? 1 : fp < page ? -1 : 0;
  if (!d) {
    /* Android no deja que el asa salga de la página: se queda en la última (o primera) letra. Si se arrastró
       hasta ahí y se mantiene un momento, cuenta como "seguir en la página siguiente". No vale para una palabra
       recién seleccionada con pulsación larga (eso no es arrastrar): la selección tiene que haber cambiado. */
    if (key === selFirst || key === edgeSel) return;
    const fe = focusIsEnd(sel), dd = fe ? 1 : -1;
    if (!selAtEdge(so, dd)) return;
    dwellT = setTimeout(() => {
      const s2 = getSelection(), so2 = s2 && s2.rangeCount && !s2.isCollapsed ? selOffsets() : null;
      if (!so2 || so2.s + '|' + so2.e !== key || busy || curling || P.mode === 'scroll') return;
      edgeT = Date.now();
      selGrow(dd);
    }, 650);
    return;
  }
  const n = page + d;
  if (n < 0 || n >= pages) return;
  /* no se vuelve a la página anterior mientras la selección siga siendo la que dejó el cruce:
     si no, el asa que queda junto al borde hace ir y venir entre dos páginas. En cuanto se arrastra
     de verdad hacia atrás, la selección cambia y sí se cruza. */
  if (d === -edgeD && key === edgeSel) return;
  /* y nunca más de una página por cruce, aunque el asa aparezca lejos */
  edgeT = Date.now();
  /* se pasa de página Y la selección se alarga hasta la primera palabra de la página nueva, para que su
     asa quede a la vista y se pueda seguir arrastrando sin soltar */
  if (selGrow(d)) return;
  edgeD = d;
  page = n; paint(); unscroll();
  selLiftSoon();
}
function onSelection() {
  if (!el || !el.classList.contains('on') || panelEl.classList.contains('on')) return;
  unscroll();
  const so = selOffsets();
  if (!so) { if (!hlEdit) hideDock(); return; }
  selInfo = so; hlEdit = null;
  dockSel();
}
function colorsRow(act, cur2) {
  return `<div class="lx-cols">${HC.map(c => `<button type="button" class="lx-cdot ${c} ${cur2 === c ? 'on' : ''}" data-x="${act}" data-c="${c}" aria-label="${esc(T('c_' + c))}"></button>`).join('')}</div>`;
}
/* Al seleccionar cerca del final de la página el panel de abajo tapaba el texto: la página sube lo justo
   (con la propiedad "translate", sin tocar la maquetación) para que se vea lo seleccionado y sus asas.
   Solo sube, nunca baja, mientras dura la selección; al cerrar el panel vuelve a su sitio. */
let liftY = 0;
function selUnlift() {
  if (!colEl || !liftY) return;
  liftY = 0; colEl.style.translate = '';
}
function selLift(rects) {
  if (!dockEl || !dockEl.classList.contains('on') || !rects || !rects.length || P.mode === 'scroll') return;
  const first = rects[0], last = rects[rects.length - 1], dRect = dockEl.getBoundingClientRect();
  const wr = wrapEl.getBoundingClientRect();
  if (dockEl.classList.contains('lx-dtop')) {
    /* panel arriba tapando el inicio de la selección: el texto baja lo justo (sin sacar el final de la pantalla) */
    let need = dRect.bottom + 16 - first.top;
    need = Math.min(need, wr.bottom - 12 - last.bottom);
    if (need <= 1) return;
    liftY = Math.round(liftY - need);
    colEl.style.transition = 'translate .2s ease';
    colEl.style.translate = `0 ${-liftY}px`;
    return;
  }
  const dTop = dRect.top;
  let want = liftY + (last.bottom + 42 - (dTop - 6));
  want = Math.min(want, liftY + (first.top - (wr.top + 96)));     /* sin subir tanto que el inicio quede arriba del todo */
  if (want <= liftY + 1) return;
  liftY = Math.round(want);
  colEl.style.transition = 'translate .2s ease';
  colEl.style.translate = `0 ${-liftY}px`;
}
function selLiftSoon() {
  requestAnimationFrame(() => {
    try {
      const sel = getSelection(); let rs = null;
      if (sel && sel.rangeCount && !sel.isCollapsed) rs = [...sel.getRangeAt(0).getClientRects()].filter(r => r.width > 0);
      else if (hlEdit) { const m = colEl.querySelector(`mark.lx-hl[data-id="${hlEdit.id}"]`); if (m) rs = [...m.getClientRects()]; }
      /* solo cuenta lo que se ve en esta página: una selección que viene de la página anterior (o sigue en la
         siguiente) tiene trozos fuera de la pantalla que descolocaban el panel */
      if (rs && rs.length) { const wv = wrapEl.getBoundingClientRect(); const vis = rs.filter(r => r.right > wv.left + 1 && r.left < wv.right - 1); if (vis.length) rs = vis; }
      /* el panel sale en la mitad contraria a la del texto: texto arriba -> panel abajo; texto abajo -> panel arriba */
      if (rs && rs.length && P.mode !== 'scroll') {
        const wr = wrapEl.getBoundingClientRect();
        const mid = (rs[0].top + rs[rs.length - 1].bottom) / 2;
        const top = mid > wr.top + wr.height / 2;
        dockEl.classList.toggle('lx-dtop', top);
        if ((top && liftY > 0) || (!top && liftY < 0)) selUnlift();
      } else dockEl.classList.remove('lx-dtop');
      selLift(rs);
    } catch (e) {}
  });
}
/* ---------- seleccionar de una página a otra ----------
   Las asas de selección las mueve Android y no pueden salir de la página. Cuando la selección llega al final
   (o al principio) de la página, el panel ofrece una flecha: pasa la página SIN soltar la selección y la alarga
   hasta la primera palabra de la siguiente, para que su asa quede a la vista y se pueda seguir arrastrando. */
function textAt(off) {
  const w = document.createTreeWalker(colEl, NodeFilter.SHOW_TEXT); let n, acc = 0, last = null;
  while ((n = w.nextNode())) { const L = n.nodeValue.length; if (off <= acc + L) return { n, o: off - acc }; acc += L; last = n; }
  return last ? { n: last, o: last.nodeValue.length } : null;
}
/* siguiente (d=1) o anterior (d=-1) carácter visible desde un desplazamiento del capítulo: su posición y su caja */
function charNear(off, d) {
  const w = document.createTreeWalker(colEl, NodeFilter.SHOW_TEXT), nodes = []; let n, acc = 0;
  while ((n = w.nextNode())) { nodes.push([n, acc]); acc += n.nodeValue.length; }
  let k = nodes.findIndex(([x, a]) => off < a + x.nodeValue.length || (d < 0 && off <= a + x.nodeValue.length));
  if (k < 0) k = nodes.length - 1;
  for (let steps = 0; k >= 0 && k < nodes.length && steps < 4000; k += d) {
    const [x, a] = nodes[k], v = x.nodeValue;
    let i = d > 0 ? Math.max(0, off - a) : Math.min(v.length, off - a) - 1;
    for (; i >= 0 && i < v.length; i += d, steps++) {
      if (/\s/.test(v[i])) continue;
      const r = document.createRange(); r.setStart(x, i); r.setEnd(x, i + 1);
      const q = r.getClientRects()[0] || r.getBoundingClientRect();
      if (q && (q.width || q.height)) return { off: a + i, rect: q, n: x, i };
    }
    if (d > 0) off = a + v.length; else off = a;
  }
  return null;
}
function selEnds() {
  if (!selInfo || P.mode === 'scroll' || !pages) return { next: false, prev: false };
  const wr = wrapEl.getBoundingClientRect();
  const a = page < pages - 1 ? charNear(selInfo.e, 1) : null, b2 = page > 0 ? charNear(selInfo.s, -1) : null;
  return { next: !!(a && a.rect.left >= wr.right - 2), prev: !!(b2 && b2.rect.right <= wr.left + 2) };
}
/* Pasa una página y alarga la selección hasta el final de la primera palabra de la página nueva
   (o el principio de la última de la anterior). Devuelve false si no se pudo, sin tocar nada. */
function selGrow(d) {
  if (P.mode === 'scroll' || !pages) return false;
  const n = page + d; if (n < 0 || n >= pages) return false;
  /* la posición exacta se mide ahora: al arrastrar, selInfo puede ir unas décimas por detrás */
  const so = selOffsets() || selInfo; if (!so) return false;
  let ns = so.s, ne = so.e;
  if (d > 0) { const c = charNear(so.e, 1); if (!c) return false; let k = c.i; const v = c.n.nodeValue; while (k < v.length && !/\s/.test(v[k])) k++; ne = c.off + (k - c.i); }
  else { const c = charNear(so.s, -1); if (!c) return false; let k = c.i; const v = c.n.nodeValue; while (k > 0 && !/\s/.test(v[k - 1])) k--; ns = c.off - (c.i - k); }
  if (ne <= ns) return false;
  const A = textAt(ns), Z = textAt(ne); if (!A || !Z) return false;
  const sel = getSelection(); if (!sel) return false;
  page = n; paint(); unscroll();
  /* sin vaciar antes la selección: si se vacía, Android quita sus asas y ya no se puede seguir alargando */
  try { if (d > 0) sel.setBaseAndExtent(A.n, A.o, Z.n, Z.o); else sel.setBaseAndExtent(Z.n, Z.o, A.n, A.o); } catch (er) { return false; }
  edgeT = Date.now(); edgeD = d; edgeSel = ns + '|' + ne;
  onSelection();
  chShow(d);
  return true;
}
/* ---------- asa propia para seguir seleccionando tras cruzar de página ----------
   Las asas nativas de Android a veces no reaparecen en la página nueva. Tras cruzar con la flecha se dibuja
   una asa propia en el extremo que sigue "abierto": se arrastra para alargar la selección y, si se lleva al
   borde, pasa la página sola. Desaparece en cuanto la selección cambia por otro camino (asas nativas, nueva selección). */
let chEl = null, chD = 0, chKey = '', chDrag = null, chTm = 0, chEdgeT = 0;
function chHide() { chD = 0; chKey = ''; chDrag = null; clearInterval(chTm); chTm = 0; if (chEl) chEl.classList.remove('on'); }
function chPlace() {
  if (!chD || !chEl) return;
  const sel = getSelection();
  if (!sel || !sel.rangeCount || sel.isCollapsed) { chHide(); return; }
  const rs = [...sel.getRangeAt(0).getClientRects()].filter(r => r.width > 0 && r.height > 0);
  if (!rs.length) return;
  const r = chD > 0 ? rs[rs.length - 1] : rs[0];
  chEl.style.left = Math.round(chD > 0 ? r.right : r.left) + 'px';
  chEl.style.top = Math.round(r.bottom) + 'px';
}
function chTick() {
  if (!chD || !el || !el.classList.contains('on') || P.mode === 'scroll') { chHide(); return; }
  const sel = getSelection();
  if (!sel || !sel.rangeCount || sel.isCollapsed) { chHide(); return; }
  if (!chDrag) { const so = selOffsets(); if (!so || so.s + '|' + so.e !== chKey) { chHide(); return; } }
  chPlace();
}
function chShow(d) {
  if (!el) return;
  if (!chEl) { chEl = document.createElement('div'); chEl.className = 'lx-ch'; chEl.innerHTML = '<i></i>'; el.appendChild(chEl); chWire(); }
  chD = d; const so = selOffsets(); chKey = so ? so.s + '|' + so.e : '';
  chEl.classList.add('on'); chPlace();
  clearInterval(chTm); chTm = setInterval(chTick, 140);
}
function chMove(x, y) {
  const sel = getSelection(), wr = wrapEl.getBoundingClientRect(); if (!sel || !chDrag) return;
  const cx = Math.min(Math.max(x, wr.left + 1), wr.right - 1), cy = Math.min(Math.max(y - 40, wr.top + 1), wr.bottom - 1);   /* el dedo tapa el texto: se apunta un poco más arriba */
  let cr = null; try { cr = document.caretRangeFromPoint(cx, cy); } catch (e) {}
  if (cr && colEl.contains(cr.startContainer) && cr.startContainer.nodeType === 3) {
    let n = cr.startContainer, o = cr.startOffset; const v = n.nodeValue;
    let after = true;
    try { const a = document.createRange(); a.setStart(chDrag.an, chDrag.ao); a.collapse(true); after = a.comparePoint(n, o) >= 0; } catch (e) {}
    /* se ajusta a palabra entera */
    if (after) { while (o < v.length && !/\s/.test(v[o])) o++; } else { while (o > 0 && !/\s/.test(v[o - 1])) o--; }
    if (!(n === chDrag.an && o === chDrag.ao)) { try { sel.setBaseAndExtent(chDrag.an, chDrag.ao, n, o); } catch (e) {} }
  }
  chPlace();
  /* llevada al borde: pasa la página (una vez cada poco) y sigue alargando */
  const now = Date.now();
  if (now - chEdgeT > 800 && P.mode !== 'scroll' && !busy && !curling) {
    const so = selOffsets();
    if (so) {
      const d = x > wr.right - 46 ? 1 : x < wr.left + 46 ? -1 : 0;
      if (d && d === chD && selAtEdge(so, d)) {
        chEdgeT = now;
        if (selGrow(d)) { const s2 = getSelection(); if (s2 && chDrag) { chDrag.an = s2.anchorNode; chDrag.ao = s2.anchorOffset; } }
      }
    }
  }
}
function chWire() {
  chEl.addEventListener('touchstart', e => {
    const t = e.touches[0], sel = getSelection(); if (!t || !sel || !sel.rangeCount) return;
    e.preventDefault(); e.stopPropagation();
    chDrag = { an: sel.anchorNode, ao: sel.anchorOffset };
  }, { passive: false });
  chEl.addEventListener('touchmove', e => {
    if (!chDrag) return; const t = e.touches[0]; if (!t) return;
    e.preventDefault(); e.stopPropagation(); chMove(t.clientX, t.clientY);
  }, { passive: false });
  const fin = e => {
    if (!chDrag) return; chDrag = null; e.preventDefault(); e.stopPropagation();
    const so = selOffsets(); chKey = so ? so.s + '|' + so.e : ''; onSelection();
  };
  chEl.addEventListener('touchend', fin, { passive: false });
  chEl.addEventListener('touchcancel', fin, { passive: false });
  chEl.addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); });
}
/* ---------- selección "de toda la página" ----------
   A veces, al mantener pulsado sobre el último texto de la página, el sistema marca un trozo enorme (hasta toda la
   página) en vez de una palabra. Una pulsación larga nueva siempre es UNA palabra: si sale mucho más, se deja solo
   la palabra que está bajo el dedo. */
let lpTouch = null, selWas = false;
document.addEventListener('touchstart', e => { const t = e.touches && e.touches[0]; lpTouch = t && e.touches.length === 1 && wrapEl && wrapEl.contains(e.target) ? { x: t.clientX, y: t.clientY, t: Date.now(), mv: false } : null; }, { capture: true, passive: true });
document.addEventListener('touchmove', e => { const t = e.touches && e.touches[0]; if (lpTouch && t && (Math.abs(t.clientX - lpTouch.x) > 14 || Math.abs(t.clientY - lpTouch.y) > 14)) lpTouch.mv = true; }, { capture: true, passive: true });
const lpEnd = () => { if (lpTouch) lpTouch.up = true; };
document.addEventListener('touchend', lpEnd, { capture: true, passive: true });
document.addEventListener('touchcancel', lpEnd, { capture: true, passive: true });
let selPrev = null;
function guardBigSel() {
  const sel = getSelection(), now = !!(sel && sel.rangeCount && !sel.isCollapsed);
  const fresh = now && !selWas; selWas = now;
  if (!now) { selPrev = null; return; }
  const len = sel.toString().length;
  if (!el || !el.classList.contains('on')) return;
  /* Arrastrando el asa con el dedo aún puesto, la selección no puede pasar de golpe de unas pocas letras a toda la página
     (pasa cuando el gesto se desliza un poco más allá de la última palabra de la página): se vuelve a lo último razonable */
  if (!fresh && selPrev && len > 90 && len - selPrev.len > 70 && lpTouch && !lpTouch.up && Date.now() - lpTouch.t < 10000) {
    try { sel.setBaseAndExtent(selPrev.an, selPrev.ao, selPrev.fn, selPrev.fo); } catch (e) {}
    return;
  }
  if (len <= 90 && sel.anchorNode) selPrev = { len, an: sel.anchorNode, ao: sel.anchorOffset, fn: sel.focusNode, fo: sel.focusOffset };
  /* una selección nueva ya enorme (se mueve el dedo un poco al mantener pulsado): se queda solo la palabra del punto donde se tocó */
  if (!fresh || !lpTouch || Date.now() - lpTouch.t > 3000) return;
  if (len <= 90) return;
  let cr = null; try { cr = document.caretRangeFromPoint(lpTouch.x, lpTouch.y); } catch (e) {}
  if (!cr || !colEl.contains(cr.startContainer) || cr.startContainer.nodeType !== 3) { try { sel.removeAllRanges(); } catch (e) {} return; }
  const n = cr.startContainer, v = n.nodeValue, W = /[\p{L}\p{N}'’-]/u;
  let a = Math.min(cr.startOffset, v.length), b = a;
  if (a >= v.length || !W.test(v[a])) { if (a > 0 && W.test(v[a - 1])) { a--; b = a; } else { try { sel.removeAllRanges(); } catch (e) {} return; } }
  while (a > 0 && W.test(v[a - 1])) a--;
  b = Math.max(b, a); while (b < v.length && W.test(v[b])) b++;
  if (b <= a) { try { sel.removeAllRanges(); } catch (e) {} return; }
  try { sel.setBaseAndExtent(n, a, n, b); selWas = true; } catch (e) {}
}
function selCross(d) {
  if (!selInfo || P.mode === 'scroll') return;
  selGrow(d);
}
function dockSel() {
  const one = !/\s/.test(selInfo.q), ends = selEnds();
  dock(`${colorsRow('hl', null)}
    <button type="button" class="lx-dbtn" data-x="hlnote">${esc(T('note'))}</button>
    ${one ? `<button type="button" class="lx-dbtn" data-x="dict">${esc(T('dict'))}</button>` : ''}
    <button type="button" class="lx-dbtn" data-x="tr">${esc(T('tr'))}</button>
    <button type="button" class="lx-dbtn" data-x="copy">${esc(T('copy'))}</button>
    <button type="button" class="lx-dbtn" data-x="qcard">${esc(T('qcard'))}</button>
    ${(curBook() || {}).file2 && selInfo.k >= 0 ? `<button type="button" class="lx-lang lx-lang-in" data-x="lang" aria-label="${esc(T('swapHere'))}">${esc(langCode(ver))}</button>` : ''}
    ${ends.prev ? `<button type="button" class="lx-dbtn ico lx-selx" data-x="selprev" aria-label="${esc(T('selPrev'))}">${I.rl}</button>` : ''}
    ${ends.next ? `<button type="button" class="lx-dbtn ico lx-selx" data-x="selnext" aria-label="${esc(T('selNext'))}">${I.rr}</button>` : ''}`);
  selLiftSoon();
}
function addHl(c, note) {
  const b = curBook(); if (!b || !selInfo) return;
  const { s, e, q } = selInfo;
  /* un subrayado nuevo reemplaza a los que se le crucen */
  b.hl = (b.hl || []).filter(h => !(verOf(h) === ver && h.i === si && h.s < e && h.e > s));
  b.hl.push({ id: 'h' + Date.now().toString(36), i: si, sp: 1, s, e, q: q.slice(0, 160), c, ...(note ? { n: note } : {}), ts: Date.now(), ...(ver ? { v: 1 } : {}) });
  try { save(); } catch (e2) {}
  const sel = getSelection(); if (sel) sel.removeAllRanges();
  selInfo = null; hideDock();
  repaintHl();
}
function openHlEditor(id) {
  const b = curBook(), h = b && (b.hl || []).find(x => x.id === id);
  if (!h) return;
  hlEdit = h; selInfo = null;
  dock(`${colorsRow('hlc', h.c)}
    <button type="button" class="lx-dbtn" data-x="hlnote">${esc(h.n ? T('edit') : T('note'))}</button>
    <button type="button" class="lx-dbtn" data-x="qcard">${esc(T('qcard'))}</button>
    <button type="button" class="lx-dbtn" data-x="hldel">${esc(T('hlDel'))}</button>
    <button type="button" class="lx-dbtn lx-dx" data-x="dockx" aria-label="x">${I.x}</button>`);
  selLiftSoon();
}
function noteSheet(onSave, text, onDel) {
  panel(`<div class="lx-phead"><button type="button" class="lx-ico" data-x="pclose">${I.back}</button><b>${esc(T('note'))}</b></div>
    <div class="lx-nbox"><textarea id="lxNt" rows="6" placeholder="${esc(T('notePh'))}">${esc(text || '')}</textarea>
    <div class="lx-nbtns">${onDel ? `<button type="button" class="lx-dbtn" id="lxNd">${esc(T('del'))}</button>` : ''}<button type="button" class="lx-dbtn pri" id="lxNs">${esc(T('save'))}</button></div></div>`);
  $('#lxNs', el).onclick = () => { const v = $('#lxNt', el).value.trim(); closePanel(); onSave(v); };
  if (onDel) $('#lxNd', el).onclick = () => { closePanel(); onDel(); };
  setTimeout(() => { const ta = $('#lxNt', el); if (ta) ta.focus(); }, 120);
}
function dock(html) { const d = dockEl; d.innerHTML = html; d.classList.remove('lx-dtop'); d.classList.add('on'); }
function hideDock() { const d = dockEl; if (!d) return; selUnlift(); chHide(); if (tts && tts.on) { ttsDock(); return; } d.classList.remove('on'); hlEdit = null; }

/* ---------- paneles ---------- */
function panel(html) {
  const p = panelEl; panelPos = null; panelKind = null;
  if (!p.classList.contains('on')) {
    uiWas = el.classList.contains('ui');
  }
  p.innerHTML = html;
  p.classList.add('on');
  hideMenu(); hideUi();
}
/* al volver de un panel (ajustes, índice…) las barras vuelven a estar como estaban */
let panelPos = null;
const closePanel = () => {
  const p = panelEl, pk = panelKind; panelKind = null; p.classList.remove('on');
  if (panelPos && bk && !busy && P.mode === 'page' && si === panelPos.si) {
    try { const pg = pageOfOff(panelPos.o); if (pg != null && pg !== page) { page = Math.max(0, Math.min(pages - 1, pg)); paint(); } } catch (e) {}
  }
  panelPos = null;
  /* cerrar la lista de búsqueda con la flecha (sin elegir un resultado) devuelve a donde leías antes de buscar */
  if (pk === 'find' && srAway && srOrig) { srReturn(); return; }
  if (uiWas) { uiWas = false; el.classList.add('ui'); trkW = trkEl.clientWidth || trkW; showProgress(gdone()); }
  setTimeout(() => { if (!p.classList.contains('on')) p.innerHTML = ''; }, 200);
};
/* botón "atrás" de Android: primero cierra lo que esté abierto encima; si no hay nada, devuelve false para que cierre el libro */
function back() {
  if (!el || !el.classList.contains('on')) return false;
  if (ivEl) { ivClose(); return true; }
  if (menuEl.classList.contains('on')) { hideMenu(); return true; }
  if (panelEl.classList.contains('on')) { closePanel(); return true; }
  if (dockEl.classList.contains('on') && (selInfo || hlEdit)) { const sl = getSelection(); if (sl) sl.removeAllRanges(); selInfo = null; hideDock(); return true; }
  return false;
}

const when = ts => { try { const d = new Date(ts), p = n => String(n).padStart(2, '0'); return isEn() ? p(d.getMonth() + 1) + '/' + p(d.getDate()) + '/' + p(d.getFullYear() % 100) : p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + p(d.getFullYear() % 100); } catch (e) { return ''; } };
/* ---- varios capítulos en un mismo archivo: posición de cada ancla dentro de su hoja ---- */
const tagless = tx => tx.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ');
function rawFragPct(raw, f) {
  const re = new RegExp('\\b(?:id|name|data-lxid)\\s*=\\s*["\']' + f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '["\']');
  const m = re.exec(raw); if (!m) return 0;
  const st = raw.lastIndexOf('<', m.index);
  const total = tagless(raw).length || 1;
  return Math.max(0, Math.min(0.9999, tagless(raw.slice(0, st < 0 ? m.index : st)).length / total));
}
function fragPcts(b) {
  if (!b) return null;
  if (b.fragP) return b.fragP;
  const grp = new Map(); b.toc.forEach(x => { if (x.sh) (grp.get(x.i) || grp.set(x.i, []).get(x.i)).push(x); });
  if (!grp.size && !b.toc.some(x => x.F)) return (b.fragP = Promise.resolve());
  b.fragP = (async () => {
    /* primero se parten los archivos grandes a los que apunta el índice: así cada entrada sabe en qué trozo está */
    for (const F of new Set(b.toc.filter(x => x.F).map(x => x.F))) { try { await ensureSplit(b, F); } catch (e) {} }
    const grp2 = new Map(); b.toc.forEach(x => { if (x.sh) (grp2.get(x.i) || grp2.set(x.i, []).get(x.i)).push(x); });
    for (const [i, xs] of grp2) { let raw = ''; try { const it = b.spine[i]; raw = it.F ? (it.F.parts[it.k] || '') : await b.grab(it.href); } catch (e) {} xs.forEach(x => { x.pct = raw ? rawFragPct(raw, x.f) : 0; }); }
    b.fragShared = true;
    if (bk === b && el && el.classList.contains('on')) syncLabel(true);
  })();
  return b.fragP;
}
/* entrada del índice en la que se está: la última que empieza antes (en el mismo archivo, según el punto del texto) */
function tocAt(i, f, list, pg) {
  let r = null;
  /* en el capítulo abierto se usa la página real de cada ancla (medida en pantalla); en los demás, el punto estimado del texto */
  const here = pg != null && i === si && bk.fragPg === fragSig();
  const L = (list || bk.toc).filter(x => x.i <= i);
  for (const x of L) {
    if (x.i < i) { if (!r || r.i <= x.i) r = x; continue; }
    if (!x.sh) { r = x; continue; }
    const ok = here && x.pg != null ? x.pg <= pg : (x.pct == null || x.pct <= f + 0.0004);
    if (ok) r = x;
  }
  return r;
}
/* página de cada ancla del índice en el capítulo abierto (se recalcula al cambiar letra, giro, etc.) */
const fragSig = () => si + '|' + pages + '|' + (wrapEl ? wrapEl.clientWidth : 0) + '|' + P.fs + '|' + P.lh + '|' + P.pad + '|' + P.font + '|' + P.mode;
function anchorEl(f) {
  try { return colEl.querySelector('[data-lxid="' + (window.CSS && CSS.escape ? CSS.escape(f) : f.replace(/["\\]/g, '\\$&')) + '"]'); } catch (e) { return null; }
}
/* página donde empieza un ancla: su primer trozo con caja; si está vacía (<a id> suelto), el texto que la sigue */
function anchorPage(a) {
  if (!a) return null;
  const cr = colEl.getBoundingClientRect(), ww = wrapEl.clientWidth;
  if (!ww) return null;
  let r = [...a.getClientRects()].find(x => x.width > 0 && x.height > 0);
  if (!r) {
    const w = document.createTreeWalker(colEl, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    w.currentNode = a;
    let n;
    while (!r && (n = w.nextNode())) {
      if (n.nodeType === 3 && !n.nodeValue.trim()) continue;
      if (n.nodeType === 1 && !/^(img|svg|image|hr)$/i.test(n.tagName)) continue;
      if (n.nodeType === 3) { const rg = document.createRange(); rg.selectNodeContents(n); r = [...rg.getClientRects()].find(x => x.width > 0 || x.height > 0); }
      else r = [...n.getClientRects()].find(x => x.width > 0 && x.height > 0);
    }
  }
  if (!r) return null;
  return Math.max(0, Math.min(pages - 1, pageOfRect(r, cr, ww)));
}
/* desplazamiento en caracteres de un ancla: así su punto en el capítulo es exacto (el del archivo crudo se desvía con las imágenes) */
function anchorChars(a) {
  const w = document.createTreeWalker(colEl, NodeFilter.SHOW_TEXT);
  let n, acc = 0, tot = 0, at = null;
  while ((n = w.nextNode())) {
    if (at == null && (a.compareDocumentPosition(n) & (Node.DOCUMENT_POSITION_FOLLOWING | Node.DOCUMENT_POSITION_CONTAINED_BY))) at = acc;
    acc += n.nodeValue.length;
  }
  tot = acc;
  return { o: at == null ? tot : at, tot };
}
function fragPages() {
  if (!bk || !colEl || P.mode !== 'page') { if (bk) bk.fragPg = null; return; }
  const sig = fragSig();
  if (bk.fragPg === sig) return;
  for (const x of bk.toc) {
    if (x.i !== si || !x.f) continue;
    const a = anchorEl(x.f);
    if (!a) { x.pg = null; continue; }
    x.pg = anchorPage(a);
    try { const c = anchorChars(a); x.o = c.o; if (x.sh) x.pct = Math.max(0, Math.min(0.9999, c.o / Math.max(1, c.tot))); } catch (e) {}
  }
  bk.fragPg = sig;
}
let lastLb = null;
function syncLabel(force) {
  if (!bk || !bk.fragShared) return;
  fragPages();
  const ch = tocAt(si, frac(), null, page), lb = ch && ch.label;
  if (force || lb !== lastLb) { lastLb = lb; paintHead(lb); }
}
const chLabel = (i, p) => { const ch = tocAt(i, p || 0); return (ch && ch.label) || t('lxChapter', i + 1, bk.spine.length); };

/* Entradas del índice que no son parte del libro: derechos, créditos, portada, "índice" dentro del índice…
   Se esconden de la lista de capítulos (el libro sigue teniéndolas y se pueden pasar de página). */
const JUNK = /^\s*(?:©\s*)?(?:copyright|copy\s*right|derechos(?:\s+de\s+autor)?|todos\s+los\s+derechos|all\s+rights|aviso\s+legal|legal(?:\s+(?:notice|page|information|disclaimer))?|p[aá]gina\s+legal|licen[cs]e|licencia|colof[oó]n|colophon|imprint|cr[eé]ditos?(?:\s+de\s+(?:la\s+)?edici[oó]n)?|credits?|ficha\s+t[eé]cnica|isbn|cover(?:\s+page)?|portada|portadilla|contraportada|back\s+cover|title\s+page|half[\s-]?title|p[aá]gina\s+de\s+t[ií]tulo|t[ií]tulo|table\s+of\s+contents|contents|[ií]ndice|tabla\s+de\s+contenidos?|contenido|dedicatorias?|dedications?|agradecimientos?|acknowledge?ments?|sobre\s+(?:el|la)\s+(?:autor|autora)|acerca\s+de\s+(?:el|la)\s+(?:autor|autora)|about\s+the\s+authors?|mapas?|maps?|about\s+(?:the\s+)?publisher|sobre\s+(?:la|el)\s+editor(?:ial)?|also\s+by|otros\s+(?:t[ií]tulos|libros)\s+de.*|more\s+books\s+by.*|newsletter|ebook\s+edition|edici[oó]n\s+digital|nota\s+legal|publisher|editorial)\s*\.?\s*$/i;
const junkLabel = lb => JUNK.test(String(lb || '').replace(/\s+/g, ' '));
/* pistas dentro de la propia hoja: una hoja corta con © o "todos los derechos reservados" no es un capítulo */
const LEGAL = /©|\bcopyright\b|all\s+rights\s+reserved|todos\s+los\s+derechos|derechos\s+reservados|\bisbn\b|reservados\s+todos/i;
async function markJunk(b) {
  if (!b || b.junkDone) return;
  b.junkDone = true;
  let changed = false;
  for (const x of b.toc) {
    if (x.junk || (b.w[x.i] || 0) > 9000) continue;
    try {
      const raw = await b.grab(b.spine[x.i].href);
      const txt = raw.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/\s+/g, ' ').trim();
      if (txt.length < 2200 && LEGAL.test(txt)) { x.junk = true; changed = true; }
    } catch (e) {}
  }
  if (changed && panelEl && panelEl.classList.contains('on') && tocTab === 'ch' && bk === b) tocPanel('ch');
}
let tocTab = 'ch';
const tocOpen = new Set();
function tocPanel(tab) {
  tocTab = tab || tocTab;
  const b = curBook();
  const shown = bk.toc.filter(x => !x.junk), tocList = shown.length ? shown : bk.toc;
  fragPages();
  const cuRow = tocAt(si, frac(), tocList, page);
  const marks = ((b && b.marks) || []).filter(m => verOf(m) === ver).sort((a, z) => a.i - z.i || a.p - z.p);
  const hls = ((b && b.hl) || []).filter(h => verOf(h) === ver).sort((a, z) => a.i - z.i || a.s - z.s);
  const lks = ((b && b.looks) || []).slice().sort((a, z) => z.ts - a.ts);
  let body;
  if (tocTab === 'ch') {
    /* índice con niveles: lo que cuelga de otra entrada (secciones de un apéndice…) se despliega; cerrado por defecto,
       salvo el camino hasta el capítulo donde estás */
    const n = tocList.length, dep = tocList.map(x => x.d || 0), par = new Array(n).fill(-1), kids = new Array(n).fill(0), stack = [];
    for (let j = 0; j < n; j++) {
      while (stack.length && dep[stack[stack.length - 1]] >= dep[j]) stack.pop();
      if (stack.length) { par[j] = stack[stack.length - 1]; kids[par[j]]++; }
      stack.push(j);
    }
    const cj = cuRow ? tocList.indexOf(cuRow) : -1;
    for (let q = cj >= 0 ? par[cj] : -1; q >= 0; q = par[q]) tocOpen.add(bk.toc.indexOf(tocList[q]));
    const lv = new Array(n).fill(0); for (let j = 0; j < n; j++) lv[j] = par[j] >= 0 ? lv[par[j]] + 1 : 0;
    const vis = j => { for (let q = par[j]; q >= 0; q = par[q]) if (!tocOpen.has(bk.toc.indexOf(tocList[q]))) return false; return true; };
    /* página (estimada, la misma cuenta del pie) en la que empieza cada entrada */
    let tpTot = 0; try { wts(); tpTot = pageEst(0).total; } catch (e) {}
    const tocPg = x => tpTot && bk.cum && bk.cum[x.i] != null ? Math.min(tpTot, Math.round((bk.cum[x.i] + (x.sh && x.pct ? x.pct * (bk.w[x.i] || 0) : 0)) / Math.max(1, bk.W) * tpTot) + 1) : 0;
    body = n
      ? tocList.map((x, j) => {
        if (!vis(j)) return '';
        const k = bk.toc.indexOf(x), open = tocOpen.has(k);
        return `<div class="lx-irow lx-lv${Math.min(lv[j], 3)}"><button type="button" class="lx-item lx-tl ${x === cuRow ? 'cur' : ''}" data-go="${x.i}"${x.f ? ` data-tk="${k}"` : ''}><span class="lx-tlt">${esc(x.label)}</span>${tocPg(x) ? `<span class="lx-tpg">${tocPg(x)}</span>` : ''}</button>${kids[j] ? `<button type="button" class="lx-tg ${open ? 'open' : ''}" data-tg="${k}" aria-expanded="${open}">${I.dn}</button>` : ''}</div>`;
      }).join('')
      : `<p class="lx-note">${esc(t('lxNoToc'))}</p>`;
  } else if (tocTab === 'bm') {
    body = marks.length ? marks.map(m => `<div class="lx-irow"><button type="button" class="lx-item" data-go="${m.i}" data-pct="${m.p}">${esc(m.tx || '…')}<small>${esc(chLabel(m.i, m.p))} · ${esc(when(m.ts))}</small></button><button type="button" class="lx-rm" data-rmm="${m.id}" aria-label="${esc(T('del'))}">${I.x}</button></div>`).join('')
      : `<p class="lx-note">${esc(T('noMarks'))}</p>`;
  } else if (tocTab === 'lk') {
    body = lks.length ? lks.map(x => `<div class="lx-irow"><button type="button" class="lx-item" ${verOf(x) === ver ? `data-go="${x.i}" data-pct="${x.p}"` : ''}><span class="lx-lk ${x.k}">${esc(T(x.k === 't' ? 'kT' : 'kD'))}</span> ${esc(x.q)}<small>${esc(verOf(x) === ver ? chLabel(x.i) : langCode(verOf(x)))} · ${esc(when(x.ts))}</small></button><button type="button" class="lx-rm" data-relk="${x.id}" aria-label="${esc(T('again'))}">${I.find}</button><button type="button" class="lx-rm" data-rml="${x.id}" aria-label="${esc(T('del'))}">${I.x}</button></div>`).join('')
      : `<p class="lx-note">${esc(T('noLooks'))}</p>`;
  } else {
    body = hls.length ? hls.map(h => `<div class="lx-irow"><button type="button" class="lx-item hl" data-go="${h.i}" data-hl="${h.id}"><span class="lx-q ${h.c}">${esc(h.q)}</span>${h.n ? `<em>${esc(h.n)}</em>` : ''}<small>${esc(chLabel(h.i))} · ${esc(when(h.ts))}</small></button><button type="button" class="lx-rm" data-rmh="${h.id}" aria-label="${esc(T('del'))}">${I.x}</button></div>`).join('')
      : `<p class="lx-note">${esc(T('noNotes'))}</p>`;
  }
  const tab2 = (k, lb, n) => `<button type="button" data-tab="${k}" aria-pressed="${tocTab === k}">${esc(lb)}${n ? ` <small>${n}</small>` : ''}</button>`;
  panel(`<div class="lx-phead"><button type="button" class="lx-ico" data-x="pclose">${I.back}</button><b>${esc(t('lxToc'))}</b></div>
    <div class="lx-tabs">${tab2('ch', T('tabCh'))}${tab2('bm', T('tabMarks'), marks.length)}${tab2('hl', T('tabNotes'), hls.length)}${tab2('lk', T('tabLooks'), lks.length)}</div>
    <div class="lx-plist">${body}</div>`);
  /* el índice se abre centrado en el capítulo donde estás */
  if (tocTab === 'ch') {
    const c = panelEl.querySelector('.lx-item.cur'), l = panelEl.querySelector('.lx-plist');
    if (c && l) { const cr = c.getBoundingClientRect(), lr = l.getBoundingClientRect(); l.scrollTop += cr.top - lr.top - (l.clientHeight - cr.height) / 2; }
  }
}

/* ---------- pantalla de felicitación al terminar un libro ----------
   Sale solo al marcar como leído desde el aviso del final. La valoración y el comentario se guardan al momento. */
let finCovU = null, finNoteT = 0;
const fmtDur = sec => { const m = Math.round(sec / 60); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };   /* h:mm */
function finStars(v) {
  let h = '';
  for (let i = 0; i < 5; i++) {
    const f = Math.max(0, Math.min(1, v - i));
    h += `<span class="lx-st"><span>★</span><b style="width:${f * 100}%">★</b><button type="button" data-fv="${i + .5}" aria-label="${i + .5}"></button><button type="button" data-fv="${i + 1}" aria-label="${i + 1}"></button></span>`;
  }
  return h;
}
function finSave(b, k, v) {
  if (v === '' || v == null || v === 0) delete b[k]; else b[k] = v;
  try { API.touch && API.touch(k); save(); } catch (e) {}
}
async function celebrate(b) {
  const rt = b.rt || {}, keys = Object.keys(rt).sort(), tot = rtTotal(b);
  const first = keys.length ? new Date(keys[0] + 'T00:00:00') : null;
  const t0 = new Date(); t0.setHours(0, 0, 0, 0);
  const span = first && !isNaN(first) ? Math.max(1, Math.round((t0 - first) / 864e5) + 1) : 0;
  const nh = (b.hl || []).length, tiles = [];
  if (tot >= 30) tiles.push([fmtDur(tot), T('finTime')]);
  if (span > 1) tiles.push([span, T('finDaysAll')]); else if (keys.length) tiles.push([keys.length, T('finDaysRd')]);
  if (nh) tiles.push([nh, T('finHl')]); else if (span > 1 && keys.length && keys.length !== span) tiles.push([keys.length, T('finDaysRd')]);
  let cov = '';
  if (finCovU) { try { URL.revokeObjectURL(finCovU); } catch (e) {} finCovU = null; }
  if (bk && bk.cover) {
    try { const raw = await bk.bin(bk.cover.href); if (raw) finCovU = URL.createObjectURL(new Blob([raw], { type: raw.type || MIME(bk.cover.href) })); } catch (e) { finCovU = null; }
  }
  cov = finCovU ? `<img src="${finCovU}" alt="">` : `<div class="lx-fcl">${esc((b.title || '?').trim().charAt(0).toUpperCase())}</div>`;
  const cols = ['#e8b84a', '#c9a6e3', '#7fc4a0', '#f08a9f', '#8ab4e8'];
  const conf = REDUCE ? '' : Array.from({ length: 22 }, (_, i) => `<i style="left:${(i * 4.7 + (i % 3) * 3).toFixed(1)}%;background:${cols[i % 5]};animation-delay:${((i * 0.13) % 1.1).toFixed(2)}s;animation-duration:${(2 + (i % 4) * 0.35).toFixed(2)}s;--r:${(i * 47) % 360}deg"></i>`).join('');
  panel(`<div class="lx-fin"><div class="lx-conf">${conf}</div>
    <h2>${esc(T('finT'))}</h2><p class="lx-fsub lx-fbk">«${esc(b.title || '')}»</p>
    <div class="lx-fcov">${cov}</div>
    ${b.author ? `<div class="lx-ftit"><small>${esc(b.author)}</small></div>` : ''}
    ${tiles.length ? `<div class="lx-ftiles">${tiles.map(([v, l]) => `<div><b>${esc(String(v))}</b><span>${esc(l)}</span></div>`).join('')}</div>` : ''}
    <div class="lx-frate"><span>${esc(T('finRate'))}</span><div id="lxFst" class="lx-fst">${finStars(+b.rating || 0)}</div></div>
    <textarea id="lxFnote" rows="3" placeholder="${esc(T('finNotePh'))}">${esc(b.note || '')}</textarea>
    <button type="button" class="lx-dbtn pri lx-fdone" data-x="finx">${esc(T('finDone'))}</button></div>`);
  const st = $('#lxFst', el), ta = $('#lxFnote', el);
  st.addEventListener('click', e => {
    const bt = e.target.closest('[data-fv]'); if (!bt) return;
    const v = +bt.dataset.fv; const nv = (+b.rating || 0) === v ? 0 : v;
    finSave(b, 'rating', nv); st.innerHTML = finStars(nv);
  });
  ta.addEventListener('input', () => { clearTimeout(finNoteT); finNoteT = setTimeout(() => finSave(b, 'note', ta.value.trim()), 500); });
  toast(T('markedRead'));
}
function finClose() {
  const b = curBook(), ta = $('#lxFnote', el);
  clearTimeout(finNoteT);
  if (b && ta) finSave(b, 'note', ta.value.trim());
  closePanel();
  setTimeout(() => { if (finCovU) { try { URL.revokeObjectURL(finCovU); } catch (e) {} finCovU = null; } }, 400);
}

/* ---------- tarjeta de cita: el subrayado como imagen para compartir ---------- */
const QSTY = {
  plum:  { bg: ['#6a2f8f', '#2a1245'], fg: '#ffffff', ac: '#e3c6ff', soft: '#d8c0ee' },
  light: { bg: '#f8f3f8', fg: '#2a1d33', ac: '#5b2a7a', soft: '#6b587a' },
  sepia: { bg: '#f3e9d6', fg: '#3b3222', ac: '#7a4a2a', soft: '#7a6b53' },
  dark:  { bg: '#1d1626', fg: '#e8deef', ac: '#c9a6e3', soft: '#a994b8' },
  paper: { bg: '#ffffff', fg: '#111111', ac: '#111111', soft: '#666666' }
};
let qc = null;
function qWrap(c, text, maxW) {
  const out = []; let line = '';
  for (const w of text.split(' ')) {
    const t = line ? line + ' ' + w : w;
    if (line && c.measureText(t).width > maxW) { out.push(line); line = w; } else line = t;
  }
  if (line) out.push(line);
  return out;
}
function drawQuote(cv, q) {
  const W = 1080, H = 1350, pad = 104, s = QSTY[q.sty] || QSTY.plum, fam = FONTS[P.font] || FONTS.serif;
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  if (Array.isArray(s.bg)) { const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, s.bg[0]); g.addColorStop(1, s.bg[1]); c.fillStyle = g; } else c.fillStyle = s.bg;
  c.fillRect(0, 0, W, H);
  c.textBaseline = 'alphabetic'; c.textAlign = 'left';
  c.fillStyle = s.ac; c.font = `bold 230px ${fam}`; c.fillText('\u201C', pad - 10, pad + 200);
  const top = 340, bottom = H - (q.meta ? 330 : 150), maxW = W - pad * 2, areaH = bottom - top;
  /* se respetan los saltos de línea del texto; cada línea se ajusta al ancho por separado */
  const wrapAll = () => q.text.split('\n').flatMap(pr => qWrap(c, pr, maxW));
  let size = q.size || 68, lines;
  if (q.size) { c.font = `${size}px ${fam}`; lines = wrapAll(); }
  else {
    for (; size >= 32; size -= 2) {
      c.font = `${size}px ${fam}`; lines = wrapAll();
      if (lines.length * size * 1.4 <= areaH) break;
    }
    q.auto = size;
  }
  const fit = Math.max(1, Math.floor(areaH / (size * 1.4)));
  if (lines.length > fit) { lines = lines.slice(0, fit); let l = lines[fit - 1]; while (l.length > 1 && c.measureText(l + '\u2026').width > maxW) l = l.slice(0, -1); lines[fit - 1] = l.replace(/[ ,;:.]+$/, '') + '\u2026'; }
  c.fillStyle = s.fg; c.font = `${size}px ${fam}`;
  const y0 = top + Math.max(0, (areaH - lines.length * size * 1.4) / 2 - 20);   /* las citas cortas quedan centradas */
  lines.forEach((l, i) => c.fillText(l, pad, y0 + size + i * size * 1.4));
  if (q.meta && (q.title || q.author)) {
    c.fillStyle = s.ac; c.fillRect(pad, H - 290, 120, 5);
    const fit1 = (txt, px, wt) => { c.font = `${wt} ${px}px ${fam}`; let t = txt; while (t.length > 1 && c.measureText(t).width > maxW) t = t.slice(0, -1); return t.length < txt.length ? t.trim() + '\u2026' : t; };
    c.fillStyle = s.fg; c.fillText(fit1(q.title || '', 44, 'bold'), pad, H - 220);
    if (q.author) { c.fillStyle = s.soft; c.fillText(fit1(q.author, 34, 'normal'), pad, H - 164); }
  }
}
function quotePanel(text) {
  const b = curBook() || {};
  qc = { text: text.split(/\n+/).map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n').slice(0, 700), sty: 'plum', meta: true, size: 0, auto: 68, title: b.title || '', author: b.author || '' };
  if (!qc.text) return;
  const sw = k => { const a = QSTY[k].bg; return Array.isArray(a) ? `linear-gradient(135deg,${a[0]},${a[1]})` : a; };
  panel(`<div class="lx-phead"><button type="button" class="lx-ico" data-x="pclose">${I.back}</button><b>${esc(T('qcard'))}</b></div>
    <div class="lx-qc">
      <div class="lx-qprev"><canvas id="lxQc"></canvas></div>
      <div class="lx-qsty">${Object.keys(QSTY).map(k => `<button type="button" data-x="qs-${k}" aria-pressed="${k === qc.sty}" aria-label="${k}" style="background:${sw(k)}"></button>`).join('')}</div>
      <div class="lx-row lx-qsz"><span>${esc(T('qSize'))}</span>${rng('lxQz', 'lxQzV', 28, 90, 2, '68', '')}<button type="button" class="lx-dbtn" data-x="qauto">${esc(T('qAuto'))}</button></div>
      <label class="lx-qmeta"><input type="checkbox" id="lxQm" checked> ${esc(T('qMeta'))}</label>
      <div class="lx-qact"><button type="button" class="lx-dbtn pri" data-x="qshare">${esc(T('qShare'))}</button><button type="button" class="lx-dbtn" data-x="qsave">${esc(T('qSave'))}</button></div>
    </div>`);
  const cv = $('#lxQc', el); drawQuote(cv, qc);
  const qz = $('#lxQz', el), qzv = $('#lxQzV', el);
  qz.value = qc.auto; qzv.textContent = qc.auto;
  qz.addEventListener('input', () => { qc.size = +qz.value; qzv.textContent = qz.value; drawQuote(cv, qc); });
  $('#lxQm', el).addEventListener('change', e => { qc.meta = e.target.checked; drawQuote(cv, qc); });
}
const qBlob = () => new Promise((ok, ko) => { const cv = $('#lxQc', el); if (!cv) return ko(new Error('x')); cv.toBlob(b => b ? ok(b) : ko(new Error('x')), 'image/png'); });
const blobB64 = bl => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = ko; r.readAsDataURL(bl); });
const qName = () => (qc.title || 'cita').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 40) + ' - cita.png';
async function quoteOut(share) {
  try {
    const bl = await qBlob(), name = qName(), CAP = API.CAP;
    if (CAP) {
      const b64 = await blobB64(bl);
      if (share && CAP.Filesystem && CAP.Share) {
        await CAP.Filesystem.writeFile({ path: 'cita.png', data: b64, directory: 'CACHE' });
        const { uri } = await CAP.Filesystem.getUri({ path: 'cita.png', directory: 'CACHE' });
        try { await CAP.Share.share({ title: name, files: [uri] }); } catch (e) { if (/cancel|dismiss/i.test(String(e && (e.message || e)))) return; throw e; }
        return;
      }
      const fo = API.FO && API.FO();
      if (fo && fo.saveDownload) { await fo.saveDownload({ name, data: b64, mime: 'image/png' }); toast(T('qSaved')); return; }
    }
    const f = new File([bl], name, { type: 'image/png' });
    if (share && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch (e) { if (!/abort|cancel/i.test(String(e && e.name || e))) throw e; } return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 8000);
    if (!share) toast(T('qSaved'));
  } catch (e) { toast(T('qBad')); }
}
const fsize = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
function aboutPanel() {
  const b = curBook(), m = bk.meta || {}, ref = b && (ver && b.file2 ? b.file2 : b.file);
  const plain = h => { try { return (new DOMParser().parseFromString(h, 'text/html').body.textContent || '').replace(/\s+/g, ' ').trim(); } catch (e) { return h; } };
  const rows = [
    ['aTitle', m.title], ['aAuthor', (m.creators || []).join(', ')], ['aPub', m.publisher], ['aLang', m.lang],
    ['aDate', (m.date || '').slice(0, 10)], ['aId', (m.ids || []).join('\n')], ['aSubj', (m.subjects || []).join(', ')],
    ['aDesc', plain(m.description || '')], ['aRights', m.rights], ['aVer', m.version], ['aCh', String(bk.spine.length)],
    ['aFile', ref && ref.name], ['aSize', bk.size ? fsize(bk.size) : '']
  ].filter(r => r[1]);
  panel(`<div class="lx-phead"><button type="button" class="lx-ico" data-x="pclose">${I.back}</button><b>${esc(T('about'))}</b></div>
    <div class="lx-plist lx-about"><div class="lx-cover" id="lxCov" hidden></div>${rows.length ? rows.map(([k, v]) => `<div class="lx-kv"><small>${esc(T(k))}</small><div>${esc(v)}</div></div>`).join('') : `<p class="lx-note">${esc(T('aNone'))}</p>`}</div>`);
  aboutCover();
}
/* Widget del libro: la portada tal cual (rectangular, sin borde); si no tiene, un rectángulo morado con la inicial */
async function widgetCircle() {
  const b = curBook() || {}, MAXH = 360, MAXW = 360;
  let img = null, u = null;
  if (bk && bk.cover) {
    try {
      const raw = await bk.bin(bk.cover.href);
      if (raw) {
        u = URL.createObjectURL(new Blob([raw], { type: raw.type || MIME(bk.cover.href) }));
        img = await new Promise((ok, ko) => { const im = new Image(); im.onload = () => ok(im); im.onerror = ko; im.src = u; });
      }
    } catch (e) { img = null; }
  }
  const cv = document.createElement('canvas'), c = cv.getContext('2d');
  if (img && img.width > 0 && img.height > 0) {
    const r = Math.min(MAXW / img.width, MAXH / img.height, 1);
    cv.width = Math.max(1, Math.round(img.width * r)); cv.height = Math.max(1, Math.round(img.height * r));
    c.drawImage(img, 0, 0, cv.width, cv.height);
  } else {
    cv.width = 240; cv.height = 360;
    const g = c.createLinearGradient(0, 0, cv.width, cv.height); g.addColorStop(0, '#6a2f8f'); g.addColorStop(1, '#2a1245');
    c.fillStyle = g; c.fillRect(0, 0, cv.width, cv.height);
    c.fillStyle = '#fff'; c.font = 'bold 130px Georgia,serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(((b.title || '?').trim()[0] || '?').toUpperCase(), cv.width / 2, cv.height / 2 + 8);
  }
  if (u) URL.revokeObjectURL(u);
  return cv.toDataURL('image/png').split(',')[1];
}
async function addWidget() {
  const b = curBook(), fo = API.FO && API.FO();
  if (!b) return;
  if (!fo || !fo.pinWidget) { toast(T('needApk')); return; }
  try {
    const cover = await widgetCircle();
    await fo.pinWidget({ id: b.id, title: b.title || '', cover });
    toast(T('widgetAsk'));
  } catch (e) {
    const m = String(e && (e.message || e));
    toast(T(/not_supported/.test(m) ? 'widgetNo' : /implement|not available/i.test(m) ? 'needApk' : 'widgetBad'));
  }
}
let covBlob = null, covName = 'cover.jpg';
async function aboutCover() {
  const box = $('#lxCov', el), it = bk.cover;
  if (!box || !it) return;
  try {
    const raw = await bk.bin(it.href); if (!raw || !box.isConnected) return;
    covBlob = new Blob([raw], { type: raw.type || MIME(it.href) });
    covName = (((curBook() || {}).title || 'cover').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 60) || 'cover') + '.' + ((it.href.split('.').pop() || 'jpg').toLowerCase());
    const u = URL.createObjectURL(covBlob);
    box.innerHTML = `<img alt="" src="${u}"><button type="button" class="lx-covdl" data-x="covsave" aria-label="${esc(T('covSave'))}">${I.dl}</button>`;
    box.hidden = false;
  } catch (e) {}
}
/* ---------- imagen a pantalla completa (mantener pulsada una imagen) ---------- */
let ivEl = null, ivT = 0, lpT = 0, lpImg = null, lpFire = false;
function lpStart(e, tch) {
  lpStop();
  const im = e.target && e.target.closest && e.target.closest('img');
  if (!im || !colEl.contains(im) || !im.src) return;
  lpImg = im; lpT = setTimeout(() => { lpT = 0; if (!lpImg) return; lpFire = true; const q = lpImg; lpImg = null; const sl = getSelection(); if (sl) sl.removeAllRanges(); ivOpen(q); }, 480);
}
function lpStop() { if (lpT) { clearTimeout(lpT); lpT = 0; } lpImg = null; }
async function ivOpen(im) {
  ivClose();
  ivEl = document.createElement('div'); ivEl.className = 'lx-iv';
  ivEl.innerHTML = `<img alt=""><div class="lx-ivb"><button type="button" class="lx-ivbtn" data-iv="x" aria-label="X">${I.x}</button><button type="button" class="lx-ivbtn" data-iv="dl" aria-label="${esc(T('imgSave'))}">${I.dl}</button></div>`;
  ivEl.querySelector('img').src = im.currentSrc || im.src;
  ivT = performance.now();
  ivEl.addEventListener('click', e => {
    if (performance.now() - ivT < 450) return;
    const b = e.target.closest('[data-iv]');
    if (b && b.dataset.iv === 'dl') { ivSave(im); return; }
    ivClose();
  });
  el.appendChild(ivEl);
  requestAnimationFrame(() => ivEl && ivEl.classList.add('on'));
}
function ivClose() { if (ivEl) { const e2 = ivEl; ivEl = null; e2.classList.remove('on'); setTimeout(() => e2.remove(), 160); } }
async function ivSave(im) {
  try {
    const bl = await (await fetch(im.currentSrc || im.src)).blob();
    const ext = ((bl.type || '').split('/')[1] || 'png').replace('jpeg', 'jpg').replace(/\+.*/, '');
    const name = 'imagen-' + Date.now().toString(36) + '.' + ext;
    const fo = API.FO && API.FO();
    if (API.CAP && fo && fo.saveDownload) {
      const b64 = await new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = ko; r.readAsDataURL(bl); });
      await fo.saveDownload({ name, data: b64, mime: bl.type || 'image/png' });
    } else {
      const a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 8000);
    }
    toast(T('imgSaved'));
  } catch (e) { toast(T('imgBad')); }
}
async function saveCover() {
  if (!covBlob) return;
  try {
    const fo = API.FO && API.FO();
    if (API.CAP && fo && fo.saveDownload) {
      const b64 = await new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = ko; r.readAsDataURL(covBlob); });
      await fo.saveDownload({ name: covName, data: b64, mime: covBlob.type || 'image/jpeg' });
    } else {
      const a = document.createElement('a'); a.href = URL.createObjectURL(covBlob); a.download = covName; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 8000);
    }
    toast(T('covSaved'));
  } catch (e) { toast(T('covBad')); }
}
async function shareFile() {
  const b = curBook(), ref = b && (ver && b.file2 ? b.file2 : b.file);
  if (!ref) return;
  const fo = API.FO && API.FO();
  try {
    if (ref.uri) {
      if (!fo) throw new Error('apk');
      await fo.shareFile({ uri: ref.uri, type: ref.type || 'application/epub+zip', name: ref.name });
      return;
    }
    const blob = await FS.get(ref), f = new File([blob], ref.name, { type: ref.type || 'application/epub+zip' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = ref.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 8000);
  } catch (e) {
    const m = String(e && (e.message || e));
    if (/cancel|abort/i.test(m)) return;
    toast(T(/implement|not available|apk/i.test(m) ? 'needApk' : 'shareBad'));
  }
}
let orientSet = false;
async function toggleOrient() {
  const fo = API.FO && API.FO();
  if (!fo || !fo.setOrientation) { toast(T('needApk')); return; }
  try { await fo.setOrientation({ mode: innerWidth > innerHeight ? 'portrait' : 'landscape' }); orientSet = true; }
  catch (e) { toast(T('needApk')); }
}
/* barra de estado de Android (hora, batería…): oculta mientras lees; sale con las barras del lector y se vuelve a ocultar pasados unos segundos */
let sbHide = null, sbT = 0, sbObs = null;
function sbSet(hide) {
  if (sbHide === hide) return; sbHide = hide;
  try { const fo = API.FO && API.FO(); if (fo && fo.immersive) fo.immersive({ hide }).catch(() => {}); } catch (e) {}
}
function sbSync() {
  clearTimeout(sbT);
  if (!el) return;
  const on = el.classList.contains('on');
  /* la barra de acciones de selección y la imagen a pantalla completa NO sacan la barra de estado:
     hacerlo redimensiona la ventana y el texto se recolocaría en mitad de la selección */
  const busyUi = el.classList.contains('ui') || panelEl.classList.contains('on') || menuEl.classList.contains('on');
  if (!on || P.sbar !== 'hide') { sbSet(false); return; }
  if (busyUi) { sbSet(false); return; }
  if (sbHide) return;
  sbT = setTimeout(() => { if (el.classList.contains('on') && P.sbar === 'hide' && !el.classList.contains('ui') && !panelEl.classList.contains('on') && !menuEl.classList.contains('on')) sbSet(true); }, 2500);

}
function sbWatch() {
  if (sbObs) return;
  sbObs = new MutationObserver(sbSync);
  [el, panelEl, menuEl].forEach(x => x && sbObs.observe(x, { attributes: true, attributeFilter: ['class'] }));
  sbSync();
}
function orientBack() {
  if (!orientSet) return;
  orientSet = false;
  try { const fo = API.FO && API.FO(); if (fo && fo.setOrientation) fo.setOrientation({ mode: 'auto' }); } catch (e) {}
}

function findPanel(restore) {
  panel(`<div class="lx-phead"><button type="button" class="lx-ico" data-x="pclose">${I.back}</button><b>${esc(t('lxFind'))}</b></div>
    <div class="lx-sbox"><input id="lxQ" type="search" autocomplete="off" placeholder="${esc(t('lxFindPh'))}"></div>
    <div class="lx-plist" id="lxR"><p class="lx-note">${esc(t('lxFindHint'))}</p></div>`);
  panelKind = 'find';
  const q = $('#lxQ', el);
  if (restore && lastS) {
    q.value = lastS.q; const bx = $('#lxR', el); bx.innerHTML = lastS.html || bx.innerHTML; srMarkCur();
    const c = bx.querySelector('.cur'); if (c) c.scrollIntoView({ block: 'center' });
  } else q.focus();
  let tm = null;
  q.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => runSearch(q.value.trim()), 350); });
  q.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(tm); runSearch(q.value.trim()); } });
}

/* Busca capítulo a capítulo y va pintando resultados según los encuentra,
   para que no haya que esperar a recorrer el libro entero. */
async function runSearch(q) {
  const box = $('#lxR', el);
  if (!box) return;
  const tok = ++searchTok;
  if (q.length < 2) { box.innerHTML = `<p class="lx-note">${esc(t('lxFindHint'))}</p>`; return; }
  box.innerHTML = `<p class="lx-note">${esc(t('lxSearching'))}</p>`;
  const nq = norm(q), mine = bk;
  let found = 0, html = '', pgTot = 0;
  try { pgTot = pageEst(0).total; } catch (e) {}
  /* página aproximada del resultado: misma estimación que el contador del pie (cur de total) */
  const hitPg = (i, pct) => { try { wts(); const f = Math.min(1, (mine.cum[i] + pct * mine.w[i]) / mine.W); return Math.min(pgTot, Math.round(f * pgTot) + 1); } catch (e) { return 0; } };
  const S0 = lastS = { q, items: [], html: '', done: false, cur: -1 };
  const put = h => { S0.html = h; const bx = $('#lxR', el); if (tok === searchTok && bx && lastS === S0) { bx.innerHTML = h; if (sr === S0) srMarkCur(); } };
  for (let i = 0; i < mine.spine.length; i++) {
    if (tok !== searchTok || bk !== mine || !el || !el.classList.contains('on')) return;
    let text = '';
    try {
      const raw = await mine.grab(mine.spine[i].href);
      const d = new DOMParser().parseFromString(raw, 'text/html');
      d.body.querySelectorAll('script,style').forEach(n => n.remove());
      /* textContent pega el final de un bloque con el principio del siguiente
         ("distinto.Mariela"), así que se separan antes de extraer */
      d.body.querySelectorAll('p,div,br,li,tr,h1,h2,h3,h4,h5,h6,blockquote').forEach(n => n.insertAdjacentText('afterend', ' '));
      text = (d.body.textContent || '').replace(/\s+/g, ' ').trim();
    } catch (e) { continue; }
    const nt = norm(text);
    let from = 0, hits = 0, at;
    while ((at = nt.indexOf(nq, from)) >= 0 && hits < 6 && found < 120) {
      const a = Math.max(0, at - 48), b = Math.min(text.length, at + nq.length + 64);
      const frag = (a > 0 ? '… ' : '') + esc(text.slice(a, at)) + '<mark>' + esc(text.slice(at, at + nq.length)) + '</mark>' + esc(text.slice(at + nq.length, b)) + (b < text.length ? ' …' : '');
      const ch = mine.toc.filter(x => x.i <= i).pop();
      S0.items.push({ i, n: hits, pct: +(at / Math.max(1, text.length)).toFixed(4) });
      if (sr === S0) srPaint();
      html += `<button type="button" class="lx-item" data-sr="${S0.items.length - 1}" data-go="${i}" data-pct="${(at / Math.max(1, text.length)).toFixed(4)}">${frag}<small>${esc((ch && ch.label) || t('lxChapter', i + 1, mine.spine.length))}${pgTot ? ' · ' + esc(T('pgShort', hitPg(i, at / Math.max(1, text.length)))) : ''}</small></button>`;
      from = at + nq.length; hits++; found++;
    }
    if (found && (i % 3 === 0 || found >= 120)) put(html);
    if (found >= 120) break;
    /* respiro para que la interfaz no se congele en libros largos */
    if (i % 4 === 3) await new Promise(r => setTimeout(r, 0));
  }
  S0.done = true; if (sr === S0) srPaint();
  if (tok !== searchTok) return;
  put(found ? html : `<p class="lx-note">${esc(t('lxNoHits'))}</p>`);
}

/* ---------- navegar entre los resultados de la búsqueda ---------- */
const srFold1 = c => { const d = c.normalize('NFD')[0] || c; return d.toLowerCase()[0] || d; };
function srFoldStr(str) { let o = '', sp = true; for (let j = 0; j < str.length; j++) { const c = str[j]; if (/\s/.test(c)) { if (!sp) { o += ' '; sp = true; } } else { o += srFold1(c); sp = false; } } return o.trim(); }
/* busca en el texto ya pintado la aparición número "n" (la misma que contó la búsqueda) */
function srFind(q, n, pct) {
  const fq = srFoldStr(q); if (!fq) return null;
  const w = document.createTreeWalker(colEl, NodeFilter.SHOW_TEXT);
  let s = '', map = [], acc = 0, sp = true, node;
  while ((node = w.nextNode())) {
    const d = node.nodeValue;
    for (let j = 0; j < d.length; j++) {
      const c = d[j];
      if (/\s/.test(c)) { if (!sp) { s += ' '; map.push(acc + j); sp = true; } }
      else { s += srFold1(c); map.push(acc + j); sp = false; }
    }
    acc += d.length;
  }
  const at = []; let f = 0, x;
  while ((x = s.indexOf(fq, f)) >= 0 && at.length < 400) { at.push(x); f = x + Math.max(1, fq.length); }
  if (!at.length) return null;
  let a = at[n];
  if (a == null) { const tg = (pct || 0) * s.length; a = at.reduce((m, v) => Math.abs(v - tg) < Math.abs(m - tg) ? v : m, at[0]); }
  return { s: map[a], e: map[Math.min(map.length - 1, a + fq.length - 1)] + 1 };
}
function srRange(s0, e0) {
  const w = document.createTreeWalker(colEl, NodeFilter.SHOW_TEXT), rg = document.createRange();
  let n, acc = 0, a = false;
  while ((n = w.nextNode())) {
    const l = n.nodeValue.length;
    if (!a && acc + l > s0) { rg.setStart(n, s0 - acc); a = true; }
    if (a && acc + l >= e0) { rg.setEnd(n, e0 - acc); return rg; }
    acc += l;
  }
  return a ? rg : null;
}
function srUnmark() {
  if (srHl) { try { CSS.highlights.delete('lx-sr'); } catch (e) {} srHl = false; }
  if (colEl) colEl.querySelectorAll('mark.lx-srm').forEach(m => { const p = m.parentNode; if (!p) return; while (m.firstChild) p.insertBefore(m.firstChild, m); p.removeChild(m); });
}
/* respaldo para WebView antiguos sin resaltado por rangos: se envuelve el texto en un <mark> */
function srWrap(s0, e0) {
  for (const o of textNodes(colEl)) {
    if (o.e <= s0 || o.s >= e0) continue;
    let n = o.n; const a = Math.max(s0, o.s) - o.s, b = Math.min(e0, o.e) - o.s;
    if (!n.data.slice(a, b).trim()) continue;
    if (a > 0) n = n.splitText(a);
    if (b - a < n.data.length) n.splitText(b - a);
    const m = document.createElement('mark'); m.className = 'lx-srm';
    n.parentNode.insertBefore(m, n); m.appendChild(n);
  }
}
function srMarkAt(h) {
  srUnmark(); if (!h) return;
  let ok = false;
  try { const rg = srRange(h.s, h.e); if (rg && window.CSS && CSS.highlights && window.Highlight) { CSS.highlights.set('lx-sr', new Highlight(rg)); srHl = true; ok = true; } } catch (e) {}
  if (!ok) { try { srWrap(h.s, h.e); } catch (e) {} }
  flashAt(h.s);
}
function srPaint() {
  if (!srEl) return;
  if (!sr) { srEl.hidden = true; return; }
  srEl.hidden = false;
  const n = $('#lxSrN', el); if (n) n.textContent = `${sr.cur + 1}/${sr.items.length}${sr.done ? '' : '+'}`;
}
function srMarkCur() {
  const bx = $('#lxR', el); if (!bx || !sr) return;
  bx.querySelectorAll('.cur').forEach(b => b.classList.remove('cur'));
  const b = bx.querySelector(`[data-sr="${sr.cur}"]`); if (b && lastS === sr) b.classList.add('cur');
}
let srBusy = false;
async function srGo(k, fromList) {
  if (srBusy) return;
  const S = fromList ? lastS : sr;
  if (!S || !S.items.length) return;
  srBusy = true;
  try { await srGo2(S, k, fromList); } finally { srBusy = false; }
}
async function srGo2(S, k, fromList) {
  k = Math.max(0, Math.min(S.items.length - 1, k));
  const it = S.items[k]; if (!it) return;
  sr = S; S.cur = k; srPaint();
  /* al salir de tu sitio de lectura se anota dónde estabas (y se guarda ese progreso) */
  if (!srAway) {
    try { writePos(); } catch (e) {}
    srOrig = { si, p: +frac().toFixed(4), o: P.mode === 'page' ? (curOff != null ? curOff : anchorOff()) : null };
  }
  srAway = true;
  if (fromList) { uiWas = false; panelKind = null; closePanel(); }
  if (it.i !== si) await show(it.i, { pct: it.pct });
  const h = srFind(S.q, it.n, it.pct);
  if (h) { const p = herePos(h.s); goPoint(p.k, p.f); srMarkAt(h); }
  else if (it.i === si) gotoFrac(it.pct);
}
function srExit(commit) {
  sr = null; srUnmark(); srPaint();
  const was = srAway; srAway = false; srOrig = null;
  /* la X confirma: el progreso pasa al sitio donde estás. Cerrar el libro o salir de otra forma lo deja donde leías */
  if (commit && was) { try { writePos(); } catch (e) {} }
}
/* vuelve a donde leías antes de buscar */
async function srReturn() {
  const o = srOrig; srAway = false; srOrig = null; srUnmark();
  if (!o || !bk) return;
  uiWas = false;
  try {
    if (o.si !== si) await show(o.si, { pct: o.p, off: o.o != null && o.o >= 0 ? o.o : undefined });
    else if (P.mode === 'page' && o.o != null && o.o >= 0) { const pg = pageOfOff(o.o); if (pg != null) { page = Math.max(0, Math.min(pages - 1, pg)); paint(); } else gotoFrac(o.p); }
    else gotoFrac(o.p);
  } catch (e) {}
}

const FONTS = {
  serif: "Georgia,'Times New Roman',serif", book: "'Noto Serif','Droid Serif',Cambria,serif",
  sans: "Roboto,'Noto Sans',system-ui,'Segoe UI',sans-serif", light: "'Roboto Light','sans-serif-light',Roboto,'Segoe UI Light',sans-serif",
  cond: "'sans-serif-condensed','Roboto Condensed','Arial Narrow',sans-serif", mono: "'Courier New','Droid Sans Mono',monospace",
  casual: "'casual','Comic Sans MS',cursive"
};
const FONT_LB = { serif: 'Georgia', book: 'Noto Serif', sans: 'Roboto', light: 'Roboto Light', cond: 'Roboto Condensed', mono: 'Courier New', casual: 'Casual' };
const FGS = ['', '#111111', '#3a3a3a', '#4b3621', '#ffffff', '#e8e4dc', '#bdbdbd', '#e0c27a', '#a8c7a0', '#9db8d9', '#c9a6e3'];
/* deslizador con botones < > en los extremos: suben o bajan un paso sin arrastrar */
const rng = (id, out, min, max, step, val, label) => `<div class="lx-range"><button type="button" class="lx-rb" data-rs="${id}" data-dir="-1" aria-label="−">${I.rl}</button><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"><button type="button" class="lx-rb" data-rs="${id}" data-dir="1" aria-label="+">${I.rr}</button><b id="${out}">${label}</b></div>`;
function setPanel() {
  /* al cerrar los ajustes se vuelve a la misma frase donde estabas */
  let pp = null; try { const o = P.mode === 'page' && bk ? (curOff != null ? curOff : anchorOff()) : null; pp = o != null && o >= 0 ? { si, o } : null; } catch (e) {}
  const seg = (name, opts, val) => `<div class="lx-seg">${opts.map(([v, lb]) =>
    `<button type="button" data-set="${name}" data-v="${v}" aria-pressed="${String(val) === String(v)}">${esc(lb)}</button>`).join('')}</div>`;
  panel(`<div class="lx-phead"><button type="button" class="lx-ico" data-x="pclose">${I.back}</button><b>${esc(t('lxAa'))}</b></div>
    <div class="lx-set">
      <div class="lx-row"><span>${esc(T('schT'))}</span>${seg('sch',[['off',T('schOff')],['sys',T('schSys')],['time',T('schTime')]],P.sch)}</div>
      <div id="lxSchBox"${P.sch === 'off' ? ' hidden' : ''}>
        <div class="lx-row" id="lxSchTm"${P.sch === 'time' ? '' : ' hidden'}><span>${esc(T('schFrom'))}</span><div class="lx-tm"><input type="time" id="lxSchA" value="${esc(P.schA)}"><i>→</i><input type="time" id="lxSchB" value="${esc(P.schB)}"></div></div>
        <div class="lx-row"><span>${esc(T('schDayT'))}</span><div class="lx-th">
          ${[['light','#fdfcfa','#22202b'],['sepia','#f3e9d6','#3b3222']]
            .map(([v,bg,fg])=>`<button type="button" data-set="schDay" data-v="${v}" aria-pressed="${(P.schDay||'light')===v}" style="background:${bg};color:${fg}">Aa</button>`).join('')}
        </div></div>
        <div class="lx-row"><span>${esc(T('schNight'))}</span><div class="lx-th">
          ${[['dark','#20202a','#ddd9e4'],['amoled','#000','#cfcbd6'],['sepia','#f3e9d6','#3b3222']]
            .map(([v,bg,fg])=>`<button type="button" data-set="schTh" data-v="${v}" aria-pressed="${P.schTh===v}" style="background:${bg};color:${fg}">Aa</button>`).join('')}
        </div></div>
        <div class="lx-row"><span>${esc(T('schBr'))}</span>${rng('lxSchBr','lxSchBrV',0,100,5,`${P.schBr}`,`${P.schBr > 0 ? P.schBr + '%' : esc(T('schNoBr'))}`)}</div>
        <p class="lx-note" style="margin:2px 0 6px">${esc(T('schHint'))}</p>
      </div>
      <div class="lx-row"><span>${esc(t('lxTheme'))}</span><div class="lx-th">
        ${[['light','#fdfcfa','#22202b'],['sepia','#f3e9d6','#3b3222'],['dark','#20202a','#ddd9e4'],['amoled','#000','#cfcbd6']]
          .map(([v,bg,fg])=>`<button type="button" data-set="theme" data-v="${v}" aria-pressed="${P.theme===v}" style="background:${bg};color:${fg}">Aa</button>`).join('')}
      </div></div>
      <div class="lx-row"><span>${esc(T('lxFont'))}</span><div class="lx-fonts">
        ${Object.keys(FONTS).map(k => `<button type="button" data-set="font" data-v="${k}" aria-pressed="${(FONTS[P.font] ? P.font : 'serif') === k}"><i style="font-family:${FONTS[k].replace(/"/g, "'")}">Aa</i><span>${esc(FONT_LB[k])}</span></button>`).join('')}
      </div></div>
      <div class="lx-row"><span>${esc(T('lxFg'))}</span><div class="lx-fgs">
        ${FGS.map(c => `<button type="button" data-set="fg" data-v="${c}" aria-pressed="${(P.fg || '') === c}" aria-label="${esc(c || T('fgAuto'))}" class="${c ? '' : 'auto'}" ${c ? `style="background:${c}"` : ''}>${c ? '' : 'A'}</button>`).join('')}
      </div></div>
      <div class="lx-row"><span>${esc(t('lxSize'))}</span>${rng('lxFs','lxFsV',13,30,1,`${P.fs}`,`${P.fs}`)}</div>
      <div class="lx-row"><span>${esc(t('lxLine'))}</span>${rng('lxLh','lxLhV',120,220,5,`${Math.round(P.lh*20)*5}`,`${P.lh.toFixed(2)}`)}</div>
      <div class="lx-row"><span>${esc(t('lxMargin'))}</span>${rng('lxPd','lxPdV',10,46,2,`${P.pad}`,`${P.pad}`)}</div>
      <div class="lx-row"><span>${esc(T('bright'))}</span>${rng('lxBrR','lxBrV',2,100,1,`${Math.round((P.bright != null ? P.bright : (curBright != null ? curBright : 0.5)) * 100)}`,`${P.bright == null ? esc(T('brAuto')) : Math.round(P.bright * 100) + '%'}`)}</div>
      <div class="lx-row"><span>${esc(T('lxSbar'))}</span>${seg('sbar',[['hide',T('sbHide')],['show',T('sbShow')]],P.sbar)}</div>
      <div class="lx-row"><span>${esc(T('lxChb'))}</span>${seg('chb',[['hide',T('sbHide')],['show',T('sbShow')]],P.chb)}</div>
      <div class="lx-row" id="lxColsRow"${P.mode === 'page' ? '' : ' hidden'}><span>${esc(T('lxCols'))}</span>${seg('cols',[['1',T('colsOne')],['2',T('colsTwo')]],String(P.cols) === '1' ? 1 : 2)}</div>
      <div class="lx-row"><span>${esc(T('lxMode'))}</span>${seg('mode',[['page',T('lxModePage')],['scroll',T('lxModeScroll')]],P.mode)}</div>
      <div class="lx-row" id="lxAnimRow"${P.mode === 'page' ? '' : ' hidden'}><span>${esc(t('lxAnim'))}</span>${seg('anim',[['slide',t('lxAnimSlide')],['curl',T('lxAnimCurl')],['none',t('lxAnimNone')]],P.anim)}</div>
    </div>`);
  panelPos = pp;
  const bind = (id, out, fn) => {
    const r = $('#' + id, el); if (!r) return;
    r.addEventListener('input', () => { ensureOff(); fn(+r.value); applyPrefs(); $('#' + out, el).textContent = fn.label(+r.value); });
    r.addEventListener('change', () => { savePrefs(); relayout(true); });
  };
  const mk = (f, l) => { f.label = l; return f; };
  bind('lxFs','lxFsV', mk(v => { P.fs = v; }, v => v));
  bind('lxLh','lxLhV', mk(v => { P.lh = v / 100; }, v => (v / 100).toFixed(2)));
  bind('lxPd','lxPdV', mk(v => { P.pad = v; }, v => v));
  const sa = $('#lxSchA', el), sb = $('#lxSchB', el), sbr = $('#lxSchBr', el);
  [[sa, 'schA'], [sb, 'schB']].forEach(([inp, k]) => inp && inp.addEventListener('change', () => { if (/^\d{1,2}:\d{2}$/.test(inp.value)) { P[k] = inp.value; savePrefs(); schTick(true); } }));
  if (sbr) {
    sbr.addEventListener('input', () => { P.schBr = +sbr.value; $('#lxSchBrV', el).textContent = P.schBr > 0 ? P.schBr + '%' : T('schNoBr'); });
    sbr.addEventListener('change', () => { savePrefs(); if (P.schS === 'night') schTick(true); });
  }
  const br = $('#lxBrR', el);
  if (br) {
    br.addEventListener('input', () => { setBright(br.value / 100); $('#lxBrV', el).textContent = br.value + '%'; });
    br.addEventListener('change', savePrefs);
  }
}

/* menú de "más" */
function menu() {
  if (PM) return pdfMenu();
  const b = curBook(), m = menuEl;
  if (m.classList.contains('on')) return hideMenu();
  const items = [];
  items.push(tts && tts.on ? ['tts', T('stopListen')] : ['tts', T('listen')]);
  items.push(b && b.file2 ? ['delver', T('delVer')] : ['addver', T('addVer')]);
  items.push(['widget', T('addWidget')]);
  items.push(['mark', T('markAs') + ' ' + I.chev]);
  items.push(['share', T('share')]);
  items.push(['about', T('about')]);
  m.innerHTML = items.map(([a, lb]) => a === 'mark' ? `<button type="button" class="lx-mk" data-x="m-mark"><span>${esc(T('markAs'))}</span>${I.chev}</button>` : `<button type="button" data-x="m-${a}">${esc(lb)}</button>`).join('');
  m.classList.add('on');
}
function hideMenu() { const m = menuEl; if (m) m.classList.remove('on'); }
/* "Marcar como…": se cierra el menú de los tres puntos y se abre este panelito */
const STS = [['unread', 'stUnread'], ['reading', 'stReading'], ['read', 'stRead'], ['dropped', 'stDropped']];
function markMenu() {
  const b = curBook(); if (!b) return;
  const now = API.status ? API.status(b) : (API.isRead && API.isRead(b) ? 'read' : 'unread'), m = menuEl;
  m.innerHTML = STS.map(([k, lb]) => `<button type="button" class="lx-mk${k === now ? ' cur' : ''}" data-x="mk-${k}"><span>${esc(T(lb))}</span>${k === now ? I.chk : ''}</button>`).join('');
  m.classList.add('on');
}
function markAs(k) {
  const b = curBook(); if (!b || !API.setStatus) return;
  try { API.setStatus(b, k); } catch (e) { return; }
  const f = STS.find(x => x[0] === k);
  toast(T('markedAs', T(f[1])));
}

/* ---------- leer en voz alta ---------- */
let tts = null;
const synth = () => window.speechSynthesis || null;
function ttsStart() {
  if (!synth() || typeof SpeechSynthesisUtterance === 'undefined') { toast(T('noTts')); return; }
  ttsStop();
  tts = { on: true, k: topPara(), tok: 0, paused: false };
  ttsGo(tts.k);
}
function ttsStop() {
  if (!tts) return;
  tts.on = false; tts.tok++;
  try { synth().cancel(); } catch (e) {}
  const c = el && colEl; if (c) c.querySelectorAll('.lx-spk').forEach(n => n.classList.remove('lx-spk'));
  tts = null;
  const d = dockEl; if (d && !hlEdit && !selInfo) d.classList.remove('on');
}
function ttsDock() {
  dock(`<span class="lx-dlbl">${esc(T('speaking'))}</span>
    <button type="button" class="lx-dbtn ico" data-x="tpause" aria-label="pause">${tts && tts.paused ? I.play : I.pause}</button>
    <button type="button" class="lx-dbtn" data-x="trate">${P.rate}×</button>
    <button type="button" class="lx-dbtn ico" data-x="tstop" aria-label="stop">${I.stop}</button>`);
}
function chunks(txt) {
  const parts = txt.replace(/\s+/g, ' ').match(/[^.!?…]+[.!?…]*["»”)]*\s*/g) || [txt];
  const out = []; let acc = '';
  for (const p of parts) {
    if ((acc + p).length > 220 && acc) { out.push(acc.trim()); acc = ''; }
    acc += p;
  }
  if (acc.trim()) out.push(acc.trim());
  return out;
}
function ttsGo(k) {
  if (!tts || !tts.on) return;
  const list = paras();
  if (k >= list.length) {
    if (si < bk.spine.length - 1) {
      const my = ++tts.tok;
      show(si + 1).then(() => { if (tts && tts.on && tts.tok === my) ttsGo(0); });
    } else ttsStop();
    return;
  }
  tts.k = k;
  const e = list[k], my = ++tts.tok;
  colEl.querySelectorAll('.lx-spk').forEach(n => n.classList.remove('lx-spk'));
  e.classList.add('lx-spk');
  /* la página sigue a la voz */
  if (P.mode === 'scroll') { const w = wrapEl; const r = e.getBoundingClientRect(), wr = w.getBoundingClientRect(); if (r.top < wr.top || r.bottom > wr.bottom) w.scrollTop += r.top - wr.top - 24; }
  else { const n = elPage(e); if (n !== page) { page = n; paint(); } }
  ttsDock();
  const parts = chunks(e.textContent || '');
  let j = 0;
  const next = () => {
    if (!tts || !tts.on || tts.tok !== my) return;
    if (j >= parts.length) return ttsGo(k + 1);
    const u = new SpeechSynthesisUtterance(parts[j++]);
    u.lang = (bk.lbl || bk.lang || (isEn() ? 'en' : 'es'));
    u.rate = P.rate;
    u.onend = next;
    u.onerror = ev => { if (!ev || (ev.error !== 'interrupted' && ev.error !== 'canceled')) ttsStop(); };
    try { synth().speak(u); } catch (er) { ttsStop(); }
  };
  next();
}

/* ---------- versión bilingüe ---------- */
const IDBN = 'tbr-lector';
const idb = () => new Promise((ok, ko) => {
  const r = indexedDB.open(IDBN, 1);
  r.onupgradeneeded = () => r.result.createObjectStore('al');
  r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
});
const idbGet = async k => { try { const db = await idb(); return await new Promise(ok => { const q = db.transaction('al').objectStore('al').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); }); } catch (e) { return null; } };
const idbPut = async (k, v) => { try { const db = await idb(); await new Promise(ok => { const tx = db.transaction('al', 'readwrite'); if (v === null) tx.objectStore('al').delete(k); else tx.objectStore('al').put(v, k); tx.oncomplete = ok; tx.onerror = ok; }); } catch (e) {} };

const alKey = b => `${b.id}|${(b.file && b.file.name) || ''}|${(b.file2 && b.file2.name) || ''}`;
const vOpening = [null, null];
async function openVersion(v) {
  if (bks[v]) return bks[v];
  if (vOpening[v]) return vOpening[v];
  const b = curBook(), ref = v ? b.file2 : b.file;
  const pr = (async () => { const k = await openEpub(await bookSrc(ref)); try { if (await migrateRecs(b, k, v)) save(); } catch (e) {} if (curBook() === b) { bks[v] = k; setTimeout(() => markJunk(k), 900); } return k; })();
  vOpening[v] = pr;
  try { return await pr; } finally { if (vOpening[v] === pr) vOpening[v] = null; }
}
/* ---------- alineación de las dos versiones ----------
   Una traducción conserva bastante la longitud de cada párrafo (con una proporción casi fija entre los
   dos idiomas) y deja igual lo que no se traduce: nombres propios, números, diálogos. Con eso se
   emparejan primero los capítulos (saltando los que solo existen en una versión: prólogos, notas del
   traductor, índices) y luego los párrafos, aunque una versión parta o junte alguno. Es el método
   clásico de los alineadores de textos paralelos (Gale y Church), con las anclas como pista extra.
   Sale una tabla de equivalencias que se calcula una vez por libro y se guarda. */
const ALV = 'a4';
const alKey2 = b => alKey(b) + '|' + ALV;
const nrm = s => String(s || '').replace(/\s+/g, ' ').trim();
/* Todo el cálculo va autocontenido aquí: se ejecuta en un hilo aparte (Web Worker) para que el lector
   no se trabe mientras se prepara; si el aparato no deja crear el hilo, se ejecuta en este. */
function alignKit() {
  const NC = new Map();
  const nz = w => { let k = NC.get(w); if (k === undefined) { k = w.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); if (NC.size < 300000) NC.set(w, k); } return k; };
  const WRE = /[\p{L}\p{N}][\p{L}\p{N}'’]*/gu;
  const SENT = /(^|[.!?…:;—–―"“«(\[]\s*)$/;
  const DLG = /^[—–―\-"“«‘']/;
  function eachWord(s, fn) { WRE.lastIndex = 0; let m; while ((m = WRE.exec(s))) fn(m[0], m.index); }
  /* nombres propios de una versión: palabras en mayúscula a mitad de frase que casi nunca salen en minúscula */
  function namesOf(chs) {
    const cap = new Map(), low = new Map();
    for (const ps of chs) for (const p of ps) eachWord(p, (w, at) => {
      if (w.length < 3) return;
      const c = w.charCodeAt(0); if (c >= 48 && c <= 57) return;
      const k = nz(w);
      if (w[0] !== w[0].toLowerCase()) { if (!SENT.test(p.slice(Math.max(0, at - 3), at))) cap.set(k, (cap.get(k) || 0) + 1); }
      else low.set(k, (low.get(k) || 0) + 1);
    });
    const out = new Set();
    cap.forEach((n, k) => { if (n >= 2 && (low.get(k) || 0) <= n * 0.15) out.add(k); });
    return out;
  }
  const numKey = w => { const d = w.replace(/\D/g, ''); return d.length >= 2 ? '#' + d : null; };
  function numsOf(chs) {
    const s = new Set();
    for (const ps of chs) for (const p of ps) eachWord(p, w => { const c = w.charCodeAt(0); if (c >= 48 && c <= 57) { const k = numKey(w); if (k) s.add(k); } });
    return s;
  }
  /* anclas de un texto: solo las que existen en las dos versiones (dict) */
  function anchorsOf(p, dict) {
    const out = [];
    eachWord(p, w => {
      const c = w.charCodeAt(0);
      const k = c >= 48 && c <= 57 ? numKey(w) : (w.length >= 3 ? nz(w) : null);
      if (k == null) return;
      const id = dict.get(k);
      if (id != null && out.indexOf(id) < 0) out.push(id);
    });
    return out;
  }
  /* Programación dinámica: empareja X[0..n) con Y[0..m) en "cuentas" de 1-1, 1-0, 0-1, 2-1, 1-2 o 2-2.
     Solo se miran las casillas cerca de "cen" (el camino que marca la longitud acumulada del texto). */
  const MV = [[1, 1], [1, 0], [0, 1], [2, 1], [1, 2], [2, 2]];
  function dpAlign(n, m, cost, cen, band) {
    if (!n || !m) {
      const out = [];
      for (let i = 0; i < n; i++) out.push([i, 1, m, 0]);
      for (let j = 0; j < m; j++) out.push([n, 0, j, 1]);
      return out;
    }
    const lo = new Int32Array(n + 1), hi = new Int32Array(n + 1), off = new Int32Array(n + 2);
    for (let i = 0; i <= n; i++) {
      const c = cen ? cen[i] : Math.round(i * m / n);
      lo[i] = band ? Math.max(0, c - band) : 0; hi[i] = band ? Math.min(m, c + band) : m;
      if (i === n) hi[i] = m;
      if (i === 0) lo[i] = 0;
      off[i + 1] = off[i] + Math.max(0, hi[i] - lo[i] + 1);
    }
    const at = (i, j) => (j < lo[i] || j > hi[i]) ? -1 : off[i] + j - lo[i];
    const D = new Float64Array(off[n + 1]).fill(Infinity), Bk = new Uint8Array(off[n + 1]);
    D[at(0, 0)] = 0;
    for (let i = 0; i <= n; i++) for (let j = lo[i]; j <= hi[i]; j++) {
      if (!i && !j) continue;
      let best = Infinity, bm = 0;
      for (let q = 0; q < 6; q++) {
        const di = MV[q][0], dj = MV[q][1];
        if (i < di || j < dj) continue;
        const y = at(i - di, j - dj); if (y < 0) continue;
        const p = D[y]; if (p === Infinity) continue;
        const c = p + cost(i - di, di, j - dj, dj);
        if (c < best) { best = c; bm = q; }
      }
      const x = at(i, j); D[x] = best; Bk[x] = bm;
    }
    const e = at(n, m);
    if (e < 0 || D[e] === Infinity) return null;
    const out = []; let i = n, j = m;
    while (i > 0 || j > 0) { const q = Bk[at(i, j)]; i -= MV[q][0]; j -= MV[q][1]; out.push([i, MV[q][0], j, MV[q][1]]); }
    return out.reverse();
  }
  /* coste de emparejar párrafos: longitud parecida (en proporción), anclas en común, diálogo con diálogo */
  function parCost(X, Y, r) {
    const lr = Math.log(r), LX = X.map(p => Math.log(p.n + 25)), LY = Y.map(p => Math.log(p.n + 25));
    return (i, di, j, dj) => {
      if (!di) return 4.6 + Math.min(4, Y[j].n / 400);
      if (!dj) return 4.6 + Math.min(4, X[i].n / 400);
      let g;
      if (di === 1 && dj === 1) g = LY[j] - LX[i] - lr;
      else { const la = di === 1 ? X[i].n : X[i].n + X[i + 1].n, lb = dj === 1 ? Y[j].n : Y[j].n + Y[j + 1].n; g = Math.log((lb + 25) / (r * (la + 25))); }
      let c = g * g * 5.5556;               /* = g²/(2·0,3²): la traducción varía ±30 % por párrafo */
      if (di + dj === 3) c += 2.3; else if (di + dj === 4) c += 4.4;
      const xa = X[i].a, ya = Y[j].a, xb = di === 2 ? X[i + 1].a : null, yb = dj === 2 ? Y[j + 1].a : null;
      const na = xa.length + (xb ? xb.length : 0), nb = ya.length + (yb ? yb.length : 0);
      if (na || nb) {
        let mm = 0;
        for (let t = 0; t < 2; t++) {
          const src = t ? xb : xa; if (!src) continue;
          for (let q = 0; q < src.length; q++) { const v = src[q]; if (ya.indexOf(v) >= 0 || (yb && yb.indexOf(v) >= 0)) mm++; }
        }
        const un = Math.max(0, na + nb - 2 * mm);
        c += -1.1 * Math.min(4, mm) + 0.5 * Math.min(4, un);
      }
      if (di === 1 && dj === 1 && X[i].d !== Y[j].d) c += 0.7;
      return c;
    };
  }
  /* coste de emparejar capítulos: longitud total y nombres que salen en cada uno */
  function chCost(X, Y, r) {
    const uni = (Z, i, d) => { if (d === 1) return Z[i].s; const s = new Set(Z[i].s); Z[i + 1].s.forEach(v => s.add(v)); return s; };
    return (i, di, j, dj) => {
      const la = di ? X[i].n + (di === 2 ? X[i + 1].n : 0) : 0, lb = dj ? Y[j].n + (dj === 2 ? Y[j + 1].n : 0) : 0;
      if (!di) return lb < 300 ? 0.2 : 1.5 + Math.min(8, lb / 1500);
      if (!dj) return la < 300 ? 0.2 : 1.5 + Math.min(8, la / 1500);
      const g = Math.log((lb + 300) / (r * (la + 300)));
      let c = g * g * 12.5;                 /* = g²/(2·0,2²) */
      if (di + dj === 3) c += 2; else if (di + dj === 4) c += 4;
      const A = uni(X, i, di), B = uni(Y, j, dj);
      if (A.size >= 3 && B.size >= 3) { let mm = 0; A.forEach(v => { if (B.has(v)) mm++; }); c += 3 * (1 - mm / (A.size + B.size - mm)); }
      return c;
    };
  }
  /* el camino que marca la longitud: para cada párrafo de X, el de Y que está a la misma altura del texto */
  function lenCenter(X, Y, r) {
    const n = X.length, m = Y.length, cen = new Int32Array(n + 1);
    let px = 0, py = 0, j = 0;
    for (let i = 0; i <= n; i++) {
      const want = px * r;
      while (j < m && py + Y[j].n / 2 < want) { py += Y[j].n; j++; }
      cen[i] = j;
      if (i < n) px += X[i].n;
    }
    cen[0] = 0; cen[n] = m;
    return cen;
  }
  function build(tx, ty) {
    const nx = namesOf(tx), ny = namesOf(ty), kx = numsOf(tx), ky = numsOf(ty);
    const dict = new Map(), an = [];
    nx.forEach(k => { if (ny.has(k)) { dict.set(k, an.length); an.push(k); } });
    kx.forEach(k => { if (ky.has(k)) { dict.set(k, an.length); an.push(k); } });
    const items = chs => chs.map(ps => ps.map(p => ({ n: p.length || 1, a: anchorsOf(p, dict), d: DLG.test(p) })));
    const IX = items(tx), IY = items(ty);
    const cum = I => { const c = [0]; I.forEach(ps => c.push(c[c.length - 1] + ps.length)); return c; };
    const ca = cum(IX), cb = cum(IY), la = [], lb = [];
    IX.forEach(ps => ps.forEach(p => la.push(p.n))); IY.forEach(ps => ps.forEach(p => lb.push(p.n)));
    const tA = la.reduce((s, n) => s + n, 0) || 1, tB = lb.reduce((s, n) => s + n, 0) || 1;
    /* 1) capítulos */
    const chs = I => I.map(ps => { const s = new Set(); let n = 0; ps.forEach(p => { n += p.n; p.a.forEach(v => s.add(v)); }); return { n, s }; });
    const CX = chs(IX), CY = chs(IY);
    const cbd = dpAlign(CX.length, CY.length, chCost(CX, CY, tB / tA), null, 0) || [[0, CX.length, 0, CY.length]];
    /* proporción real entre los dos idiomas, medida solo en los capítulos emparejados */
    let mA = 0, mB = 0;
    cbd.forEach(([i, di, j, dj]) => { if (di && dj) { for (let q = 0; q < di; q++) mA += CX[i + q].n; for (let q = 0; q < dj; q++) mB += CY[j + q].n; } });
    const r = mA && mB ? mB / mA : tB / tA;
    /* 2) párrafos, dentro de cada pareja de capítulos */
    const bd = [];
    for (const [i, di, j, dj] of cbd) {
      const X = [], Y = [];
      for (let q = 0; q < di; q++) X.push(...IX[i + q]);
      for (let q = 0; q < dj; q++) Y.push(...IY[j + q]);
      const a0 = ca[i], b0 = cb[j];
      if (!X.length || !Y.length) { bd.push(a0, X.length, b0, Y.length); continue; }
      const N = Math.max(X.length, Y.length), cost = parCost(X, Y, r), cen = lenCenter(X, Y, r);
      let pb = null;
      for (const band of [Math.max(25, Math.min(120, Math.ceil(0.04 * N))), Math.max(60, Math.ceil(0.2 * N)), 0]) {
        pb = dpAlign(X.length, Y.length, cost, band ? cen : null, band);
        if (pb) break;
      }
      if (!pb) pb = [[0, X.length, 0, Y.length]];
      for (const [x, dx, y, dy] of pb) bd.push(a0 + x, dx, b0 + y, dy);
    }
    return { ca, cb, la, lb, bd, an, r };
  }
  return { build, anchorsOf, eachWord, nz };
}
const AK = alignKit();
/* el cálculo en un hilo aparte; si no se puede (o falla), aquí mismo */
function alignAway(tx, ty) {
  return new Promise((ok, ko) => {
    let w = null, done = false;
    const end = (f, v) => { if (done) return; done = true; clearTimeout(tm); try { if (w) w.terminate(); } catch (e) {} f(v); };
    const tm = setTimeout(() => end(ko, new Error('tiempo')), 120000);
    try {
      const src = alignKit.toString() + '\nconst K = alignKit();\nonmessage = e => { try { postMessage({ ok: K.build(e.data.tx, e.data.ty) }); } catch (er) { postMessage({ err: String((er && er.message) || er) }); } };';
      const u = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
      w = new Worker(u);
      setTimeout(() => { try { URL.revokeObjectURL(u); } catch (e) {} }, 10000);
    } catch (e) { return end(ko, e); }
    w.onmessage = e => { const d = e.data || {}; if (d.ok) end(ok, d.ok); else end(ko, new Error(d.err || 'worker')); };
    w.onerror = ev => { try { ev.preventDefault(); } catch (e) {} end(ko, new Error('worker')); };
    w.postMessage({ tx, ty });
  });
}
/* todo el texto de una versión, párrafo a párrafo, capítulo a capítulo (los mismos párrafos que se ven al leer) */
async function bookTexts(x) {
  const out = [];
  for (let i = 0; i < x.spine.length; i++) {
    let ps = [];
    try { const body = await bodyOf(x, x.spine[i]); if (body) ps = leafParas(body).map(e => nrm(e.textContent)); } catch (e) {}
    out.push(ps);
    if (i % 2 === 1) await sleep(0);
  }
  return out;
}
let alWhere = '';
async function buildAlign() {
  const tx = await bookTexts(await openVersion(0)), ty = await bookTexts(await openVersion(1));
  let core;
  try { core = await alignAway(tx, ty); alWhere = 'hilo'; }
  catch (e) { await sleep(0); core = AK.build(tx, ty); alWhere = 'principal'; }
  return Object.assign({ v: ALV, ts: Date.now() }, core);
}
let alP = null, alFor = '';
async function getAlign(force) {
  const b = curBook(), key = alKey2(b);
  if (!force && alP && alFor === key) return alP;
  alFor = key;
  const pr = (async () => {
    if (!force) { const c = await idbGet(key); if (c && c.v === ALV && c.bd) return c; }
    const al = await buildAlign();
    await idbPut(key, al);
    return al;
  })();
  alP = pr;
  try { return await pr; } catch (e) { if (alP === pr) alP = null; throw e; }
}
/* De (capítulo, párrafo, punto dentro del párrafo) en una versión al mismo sitio en la otra.
   Dentro de cada pareja de párrafos se reparte por caracteres, así que también acierta a mitad de párrafo. */
function alPos(al, from, i, k, f) {
  const SC = from ? al.cb : al.ca, TC = from ? al.ca : al.cb, SL = from ? al.lb : al.la, TL = from ? al.la : al.lb;
  const bd = al.bd, nb = bd.length / 4, so = from ? 2 : 0, to = from ? 0 : 2;
  const totS = SC[SC.length - 1], totT = TC[TC.length - 1];
  if (!nb || !totT) return { i: 0, k: 0, f: 0 };
  const g = Math.max(0, Math.min(totS - 1, SC[Math.max(0, Math.min(i, SC.length - 2))] + Math.max(0, k)));
  let lo = 0, hi = nb - 1, b = 0;
  while (lo <= hi) { const mid = (lo + hi) >> 1; if (bd[mid * 4 + so] <= g) { b = mid; lo = mid + 1; } else hi = mid - 1; }
  while (b > 0 && !(g < bd[b * 4 + so] + bd[b * 4 + so + 1])) b--;
  const sS = bd[b * 4 + so], sN = bd[b * 4 + so + 1], tS = bd[b * 4 + to], tN = bd[b * 4 + to + 1];
  let tot = 0, before = 0;
  for (let x = 0; x < sN; x++) { const l = SL[sS + x] || 1; if (sS + x < g) before += l; else if (sS + x === g) before += l * (f || 0); tot += l; }
  const fr = tot ? before / tot : 0;
  let tg = Math.min(tS, totT - 1), tf = 0;
  if (tN > 0) {
    let T = 0; for (let x = 0; x < tN; x++) T += TL[tS + x] || 1;
    const want = fr * T; let acc = 0;
    for (let x = 0; x < tN; x++) {
      const l = TL[tS + x] || 1;
      if (acc + l > want || x === tN - 1) { tg = tS + x; tf = Math.max(0, Math.min(0.999, (want - acc) / l)); break; }
      acc += l;
    }
  }
  let j = 0; while (j < TC.length - 2 && TC[j + 1] <= tg) j++;
  return { i: j, k: tg - TC[j], f: tf };
}
const langCode = v => (((curBook() || {}).vl || [])[v] || (bks[v] && bks[v].lang) || (v ? 'B' : 'A')).toUpperCase();
/* idioma de verdad: se mira el texto (los metadatos de muchos epub mienten o faltan) y solo si no se distingue se usa el metadato */
const STOP = {
  es: 'de la que el en y los se del las un por con no una su para es al lo como más pero sus le ya este sí porque esta entre cuando muy sin sobre también me hasta hay donde quien desde todo nos durante era fue había',
  en: 'the of and to in that is was he for it with as his on be at by had not are but from or have an they which one you were her all she there would their we him been has when who will more if out so said what up its about into than them can only',
  fr: 'de la le les et des en un du une que est pour qui dans ce il pas plus par sur se ne au avec son sont mais ou comme nous vous elle était',
  pt: 'de que e o a do da em um para é com não uma os no se na por mais as dos como mas foi ao ele das tem seu sua ou ser quando muito havia',
  it: 'di che e la il un per in è non una sono con le si da come ma del lo al più gli suo era',
  de: 'der die und in den von zu das mit sich des auf für ist im dem nicht ein eine als auch es an werden aus er hat dass sie nach wird bei war',
  ca: 'de la que el i en a els les un per amb no una és al es del com més però'
};
const STOPS = Object.keys(STOP).map(k => [k, new Set(STOP[k].split(' '))]);
function detectLang(text) {
  const w = (text.toLowerCase().match(/[a-záéíóúàèìòùâêîôûäëïöüçñãõß']+/g) || []);
  if (w.length < 80) return '';
  const sc = STOPS.map(([k, set]) => { let n = 0; for (const x of w) if (set.has(x)) n++; return [k, n / w.length]; }).sort((a, z) => z[1] - a[1]);
  return sc[0][1] >= 0.1 && sc[0][1] >= sc[1][1] * 1.2 ? sc[0][0] : '';
}
async function sampleLang(b) {
  const n = b.spine.length, tries = [Math.floor(n * 0.4), Math.floor(n * 0.6), 1, 2, Math.floor(n * 0.2)];
  for (const i of tries) {
    const it = b.spine[i]; if (!it || (b.w[i] || 0) < 2500) continue;
    try {
      const raw = await b.grab(it.href);
      const txt = raw.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ');
      const lg = detectLang(txt.slice(0, 9000)); if (lg) return lg;
    } catch (e) {}
  }
  return '';
}
async function labelVers() {
  const b = curBook(); if (!b) return;
  const vl = (b.vl || []).slice(0, 2);
  for (const v of b.file2 ? [0, 1] : [0]) {
    if (!bks[v] && vl[v] == null) { try { await openVersion(v); } catch (e) { continue; } }
    const k = bks[v]; if (!k) continue;
    if (k.lbl === undefined) k.lbl = (await sampleLang(k)) || (k.lang || '');
    vl[v] = k.lbl;
  }
  if (!b.file2) { if (b.vl) { delete b.vl; try { save(); } catch (e) {} } return; }
  if (JSON.stringify(vl) !== JSON.stringify(b.vl || [])) { b.vl = vl; try { save(); } catch (e) {} }
  paintLang();
}
function paintLang() {
  const b = curBook(), btn = langEl;
  if (!btn) return;
  btn.hidden = !(b && b.file2);
  if (b && b.file2) {
    btn.textContent = langCode(ver);
    btn.setAttribute('aria-label', langCode(1 - ver));
  }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
/* preparar la alineación puede tardar: sin esto, dos toques seguidos lanzan dos cambios a la vez
   y la versión y el texto acaban descolocados */
let swapping = false, lastSwap = null;
/* dónde empieza cada párrafo de la columna (en caracteres del texto del capítulo) */
function paraMap() {
  const list = paras(), idx = new Map(list.map((e, k) => [e, k]));
  const st = new Array(list.length).fill(-1), ln = new Array(list.length).fill(0);
  let acc = 0;
  for (const n of colTexts()) {
    let p = n.parentNode; while (p && p !== colEl && !idx.has(p)) p = p.parentNode;
    if (p && idx.has(p)) { const k = idx.get(p); if (st[k] < 0) st[k] = acc; ln[k] += n.nodeValue.length; }
    acc += n.nodeValue.length;
  }
  return { list, st, ln };
}
/* el punto de partida: el principio de lo seleccionado o, si no hay nada, el principio de la página */
function herePos(selS) {
  const pm = paraMap(), n = pm.list.length;
  if (!n) return { k: 0, f: 0 };
  let off = selS;
  if (off == null && P.mode !== 'scroll') off = anchorOff();
  if (off == null) {
    const k = topPara(), e = pm.list[k];
    let f = 0;
    if (e && P.mode === 'scroll') { const r = e.getBoundingClientRect(), wr = wrapEl.getBoundingClientRect(); if (r.height > 0) f = Math.max(0, Math.min(0.999, (wr.top - r.top) / r.height)); }
    return { k, f };
  }
  for (let k = 0; k < n; k++) {
    if (pm.st[k] < 0) continue;
    if (off < pm.st[k]) return { k, f: 0 };
    if (off < pm.st[k] + pm.ln[k]) return { k, f: (off - pm.st[k]) / Math.max(1, pm.ln[k]) };
  }
  return { k: n - 1, f: 0.999 };
}
function offOfPara(k, f) {
  const pm = paraMap(); if (!pm.list.length) return null;
  k = Math.max(0, Math.min(pm.list.length - 1, k));
  if (pm.st[k] < 0) return null;
  return pm.st[k] + Math.min(Math.max(0, pm.ln[k] - 1), Math.floor((f || 0) * pm.ln[k]));
}
/* la caja del carácter número "off" de la columna */
function rectAt(off) {
  const w = document.createTreeWalker(colEl, NodeFilter.SHOW_TEXT); let n, acc = 0;
  while ((n = w.nextNode())) {
    const l = n.nodeValue.length;
    if (acc + l > off) {
      const rg = document.createRange(), k = Math.max(0, off - acc);
      rg.setStart(n, k); rg.setEnd(n, Math.min(l, k + 1));
      const r = [...rg.getClientRects()].find(x => x.width > 0 || x.height > 0);
      if (r) return r;
    }
    acc += l;
  }
  return null;
}
/* lleva la vista a un punto concreto de un párrafo (no solo a su principio) */
function goPoint(k, f) {
  const off = offOfPara(k, f);
  if (off == null) { gotoPara(k); return null; }
  if (P.mode === 'scroll') {
    const r = rectAt(off);
    if (r) { wrapEl.scrollTop += r.top - wrapEl.getBoundingClientRect().top - 24; paint(); } else gotoPara(k);
    return off;
  }
  const pg = pageOfOff(off);
  if (pg != null) { page = pg; paint(); } else gotoPara(k);
  return off;
}
/* resalta en morado la línea a la que se ha saltado */
function flashAt(off) {
  if (off == null || !el) return;
  const r = rectAt(off); if (!r) return;
  const pm = paraMap(); let fr = null;
  for (let k = 0; k < pm.list.length && !fr; k++) {
    if (pm.st[k] < 0 || off < pm.st[k] || off >= pm.st[k] + pm.ln[k]) continue;
    fr = [...pm.list[k].getClientRects()].find(q => r.left >= q.left - 2 && r.right <= q.right + 2 && r.top >= q.top - 2 && r.bottom <= q.bottom + 2) || null;
  }
  const L = fr ? fr.left : r.left, Wd = fr ? fr.width : Math.max(40, r.width);
  const root = el.getBoundingClientRect();
  const d = document.createElement('div');
  d.className = 'lx-flash';
  d.style.cssText = `left:${(L - root.left - 4).toFixed(1)}px;top:${(r.top - root.top - 1).toFixed(1)}px;width:${(Wd + 8).toFixed(1)}px;height:${(r.height + 2).toFixed(1)}px`;
  el.appendChild(d);
  setTimeout(() => d.remove(), 1700);
}
/* ---- afinado con internet (solo con texto seleccionado y si hay conexión) ----
   Se traduce SOLO el trozo seleccionado (o su frase) con MyMemory y se busca en los párrafos vecinos
   cuál dice lo mismo. Si no hay conexión o tarda, se queda lo que calculó la alineación. */
const isoOf = v => {
  const b = curBook() || {}, x = String(((b.vl || [])[v]) || (bks[v] && (bks[v].lbl || bks[v].lang)) || '').toLowerCase().slice(0, 2);
  return /^[a-z]{2}$/.test(x) ? x : '';
};
const TRC = new Map();
async function webTr(q, from, to) {
  if (!q || !from || !to || from === to || navigator.onLine === false || typeof fetch !== 'function') return null;
  const s = q.slice(0, 480), key = from + '|' + to + '|' + s;
  if (TRC.has(key)) return TRC.get(key);
  const ac = typeof AbortController === 'function' ? new AbortController() : null;
  const tm = setTimeout(() => { try { if (ac) ac.abort(); } catch (e) {} }, 4000);
  try {
    const r = await fetch('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(s) + '&langpair=' + from + '|' + to, ac ? { signal: ac.signal } : {});
    if (!r.ok) return null;
    const j = await r.json();
    const out = j && j.responseData && +j.responseStatus === 200 ? String(j.responseData.translatedText || '') : '';
    if (!out || /MYMEMORY WARNING|QUERY LENGTH|INVALID/i.test(out)) return null;
    TRC.set(key, out);
    return out;
  } catch (e) { return null; } finally { clearTimeout(tm); }
}
/* la frase que contiene la selección, para traducir algo con sentido si se seleccionó poco */
function sentAround(t, s, e) {
  let a = Math.max(0, s), z = Math.max(a, e);
  while (a > 0 && !/[.!?…]/.test(t[a - 1])) a--;
  while (z < t.length && !/[.!?…]/.test(t[z])) z++;
  return t.slice(a, Math.min(t.length, z + 1)).trim();
}
const STN = new Map();
const stopOf = lg => { if (!STN.has(lg)) { const x = STOPS.find(s => s[0] === lg); STN.set(lg, x ? new Set([...x[1]].map(w => norm(w))) : null); } return STN.get(lg); };
/* palabras con contenido (raíz de 5 letras, para que "relojes" y "reloj" cuenten igual) */
function keysOf(s, lg) {
  const st = stopOf(lg), out = new Set();
  AK.eachWord(s, w => { const k = norm(w); if (k.length >= 4 && !(st && st.has(k))) out.add(k.slice(0, 5)); });
  return out;
}
/* cuánto de la traducción aparece junto en un párrafo, y dónde */
function overlapAt(t, W, lg) {
  const st = stopOf(lg), toks = [];
  AK.eachWord(t, (w, at) => { const k = norm(w); if (k.length >= 4 && !(st && st.has(k))) toks.push([k.slice(0, 5), at]); });
  if (!toks.length || !W.size) return { ov: 0, f: null };
  const L = Math.max(4, W.size + 3);
  let bc = 0, bi = 0;
  for (let i = 0; i < toks.length; i++) {
    if (!W.has(toks[i][0])) continue;
    const got = new Set();
    for (let j = i; j < Math.min(toks.length, i + L); j++) if (W.has(toks[j][0])) got.add(toks[j][0]);
    if (got.size > bc) { bc = got.size; bi = i; }
  }
  return { ov: bc / W.size, f: bc ? toks[bi][1] / Math.max(1, t.length) : null };
}
/* con texto seleccionado: entre los párrafos vecinos del calculado, el que de verdad dice lo mismo.
   Pistas: los nombres y números de lo seleccionado y, si hay, su traducción. Sin una mejora clara no se mueve. */
function refineSel(al, m, q, tr, lgT) {
  const list = paras(); if (!list.length) return m;
  if (!al._d) { al._d = new Map(); (al.an || []).forEach((k, i) => al._d.set(k, i)); }
  const dict = al._d, sa = AK.anchorsOf(q, dict), W = tr ? keysOf(tr, lgT) : null;
  const k0 = Math.max(0, Math.min(list.length - 1, m.k)), cand = [];
  for (let c = Math.max(0, k0 - 5); c <= Math.min(list.length - 1, k0 + 5); c++) {
    const t = list[c].textContent || '';
    let am = 0;
    if (sa.length) { const ca = AK.anchorsOf(t, dict); for (const v of sa) if (ca.indexOf(v) >= 0) am++; }
    const o = W && W.size >= 2 ? overlapAt(t, W, lgT) : { ov: 0, f: null };
    cand.push({ c, am, ov: o.ov, f: o.f, d: Math.abs(c - k0) });
  }
  const sc = x => 6 * x.ov + 1.5 * x.am - 0.3 * x.d;
  const me = cand.find(x => x.c === k0);
  let best = me;
  for (const x of cand) if (sc(x) > sc(best)) best = x;
  if (best !== me && (best.ov - me.ov) * 6 + (best.am - me.am) * 1.5 < 0.9) best = me;
  /* dentro del párrafo: donde aparece la traducción; si no, el punto calculado */
  const f = best.f != null && best.ov >= 0.3 ? best.f : (best === me ? m.f : 0);
  return { i: m.i, k: best.c, f };
}
/* Cambiar de versión. Sin selección: el sitio equivalente al principio de la página.
   Con selección: el párrafo equivalente a lo seleccionado (afinado con internet si hay). */
async function switchVer(sel) {
  srExit();
  const b = curBook();
  if (!b || !b.file2 || busy || swapping) return;
  const from = ver, to = 1 - ver, move = moveEl;
  swapping = true;
  if (chapDone) chapDone();
  ttsStop();
  try {
    const here = herePos(sel ? sel.s : null), src = { i: si, k: here.k, f: here.f };
    /* si no te moviste desde el último cambio, se vuelve al punto exacto de antes (ida y vuelta sin derivas) */
    const back = !sel && lastSwap && lastSwap.to === from && lastSwap.si === si && lastSwap.page === page && lastSwap.mode === P.mode ? lastSwap.back : null;
    /* con selección: se pide la traducción ya, mientras se prepara todo lo demás */
    let trP = null, q = '';
    const lgT = isoOf(to);
    if (sel && sel.q) {
      const pe = paras()[here.k];
      q = sel.q;
      if (pe && q.split(/\s+/).length < 4) {
        const pm = paraMap(), st = pm.st[here.k] >= 0 ? pm.st[here.k] : 0;
        q = sentAround(pe.textContent || '', sel.s - st, sel.e - st) || q;
      }
      trP = webTr(nrm(q), isoOf(from), lgT);
    }
    const slow = setTimeout(() => toast(T('verPrep')), 500);
    let al;
    try { al = await getAlign(); await openVersion(to); } catch (e) { clearTimeout(slow); toast(T('verBad')); return; }
    clearTimeout(slow);
    if (!curBook() || curBook() !== b || !b.file2) return;   /* se cerró el libro o se quitó la versión */
    const m = back || alPos(al, from, si, here.k, here.f);
    writePos();
    move.style.transition = 'opacity .2s linear'; move.style.opacity = '0';
    await sleep(200);
    ver = to; bk = bks[to];
    await show(m.i, { para: m.k, pf: m.f });
    let land = m, late = false;
    if (sel && !back) {
      /* la traducción se pidió al principio: se le da un momento (sin dejar la pantalla en blanco más de
         la cuenta); si llega después, se corrige sola, pero solo si no has pasado página */
      const tr = trP ? await Promise.race([trP, sleep(600).then(() => undefined)]) : null;
      if (tr === undefined) late = true;
      const r2 = refineSel(al, m, q || sel.q, tr || null, lgT);
      if (r2.k !== m.k || Math.abs(r2.f - m.f) > 0.04) { land = r2; goPoint(r2.k, r2.f); }
    }
    move.style.opacity = '1';
    await sleep(210);
    paintLang();
    writePos();
    flashAt(offOfPara(land.k, land.f));
    lastSwap = { to, si, page, mode: P.mode, back: src };
    if (late) trP.then(tr => {
      if (!tr || ver !== to || !lastSwap || lastSwap.si !== si || lastSwap.page !== page || busy || swapping) return;
      const r3 = refineSel(al, land, q || sel.q, tr, lgT);
      if (r3.k === land.k) return;
      goPoint(r3.k, r3.f); lastSwap.page = page; writePos();
      flashAt(offOfPara(r3.k, r3.f));
    });
  } finally {
    move.style.transition = ''; move.style.opacity = '';
    swapping = false;
  }
}
function pickWeb() {
  return new Promise((ok, ko) => {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = '.epub,application/epub+zip';
    inp.onchange = async () => {
      const f = inp.files && inp.files[0];
      if (!f) return ko(new Error('cancelled'));
      try { ok(await FS.put('v2-' + cur + '-' + Date.now(), f)); } catch (e) { ko(e); }
    };
    inp.click();
  });
}
async function addVersion() {
  const b = curBook(); if (!b || swapping) return;
  toast(T('verAsk'));
  let ref;
  try {
    if (API.CAP && FS.pickNative) ref = (await FS.pickNative()).ref;
    else ref = await pickWeb();
  } catch (e) { if (!/cancel/i.test(String(e && e.message))) toast(T('verBad')); return; }
  b.file2 = ref; bks[1] = null;
  toast(T('verPrep'));
  try {
    await openVersion(1);
    await getAlign(true);
  } catch (e) {
    FS.del(ref); delete b.file2; bks[1] = null;
    toast(T('verBad')); return;
  }
  try { save(); } catch (e) {}
  paintLang();
  labelVers();
  toast(T('verAdded'));
}
async function delVersion() {
  const b = curBook(); if (!b || !b.file2 || swapping) return;
  if (ver === 1) { await switchVer(); if (ver === 1) return; }
  FS.del(b.file2);
  idbPut(alKey(b), null); idbPut(alKey2(b), null); alP = null; lastSwap = null;
  delete b.file2; delete b.vl; bks[1] = null;
  b.marks = (b.marks || []).filter(m => verOf(m) === 0); if (!b.marks.length) delete b.marks;
  b.hl = (b.hl || []).filter(h => verOf(h) === 0); if (!b.hl.length) delete b.hl;
  try { save(); } catch (e) {}
  paintLang();
  toast(T('verDel'));
}

/* ---------- interacción ---------- */
function onTap(e) {
  if (PM && pdfTapHook(e)) return;
  const rb = e.target.closest('[data-rs]');
  if (rb) {
    const r = $('#' + rb.dataset.rs, el); if (!r) return;
    const stp = +r.step || 1, v = Math.max(+r.min, Math.min(+r.max, (+r.value) + stp * (+rb.dataset.dir)));
    if (v !== +r.value) { r.value = v; r.dispatchEvent(new Event('input')); r.dispatchEvent(new Event('change')); }
    return;
  }
  const s = e.target.closest('[data-set]');
  if (s) {
    const thChg = s.dataset.set === 'theme' && s.dataset.v !== P.theme;
    /* Dónde vas se mide ANTES de tocar P.mode: frac() responde según el modo,
       así que medirlo después daba siempre 0 y al cambiar de modo volvías al principio. */
    const fPrev = s.dataset.set === 'mode' && s.dataset.v !== P.mode ? frac() : null;
    P[s.dataset.set] = s.dataset.v;
    if (thChg && P.fg) {      /* al cambiar de tema, el color de letra vuelve a "automático" (el que mejor va con ese fondo); después se puede cambiar */
      P.fg = '';
      el.querySelectorAll('[data-set="fg"]').forEach(b2 => b2.setAttribute('aria-pressed', String((b2.dataset.v || '') === '')));
    }
    savePrefs();
    s.parentElement.querySelectorAll('[data-set]').forEach(b2 => b2.setAttribute('aria-pressed', String(b2.dataset.v === s.dataset.v)));
    if (s.dataset.set === 'mode') {
      const f = fPrev != null ? fPrev : frac(); applyPrefs();
      const ar = $('#lxAnimRow', el); if (ar) ar.hidden = P.mode !== 'page';
      const cr = $('#lxColsRow', el); if (cr) cr.hidden = P.mode !== 'page';
      relayout(false); gotoFrac(f);
    } else applyPrefs();
    if (s.dataset.set === 'sbar') { sbHide = null; sbSync(); }
    if (s.dataset.set === 'chb') paintCh();
    if (s.dataset.set === 'sch') { const bx = $('#lxSchBox', el); if (bx) bx.hidden = P.sch === 'off'; const tm = $('#lxSchTm', el); if (tm) tm.hidden = P.sch !== 'time'; schTick(true); }
    if (s.dataset.set === 'schTh' || s.dataset.set === 'schDay') schTick(true);
    if (s.dataset.set === 'anim') curlWarm();
    if (s.dataset.set === 'cols' || s.dataset.set === 'paras' || s.dataset.set === 'font') { ensureOff(); relayout(true); }
    return;
  }
  const tb = e.target.closest('[data-tab]');
  if (tb) return tocPanel(tb.dataset.tab);
  const rm = e.target.closest('[data-rmm]');
  if (rm) { const b = curBook(); b.marks = b.marks.filter(m => m.id !== rm.dataset.rmm); if (!b.marks.length) delete b.marks; try { save(); } catch (e2) {} paintBm(); return tocPanel('bm'); }
  const rl = e.target.closest('[data-rml]');
  if (rl) { const b = curBook(); b.looks = (b.looks || []).filter(x => x.id !== rl.dataset.rml); if (!b.looks.length) delete b.looks; try { save(); } catch (e2) {} return tocPanel('lk'); }
  const rk = e.target.closest('[data-relk]');
  if (rk) { const x = ((curBook() || {}).looks || []).find(z => z.id === rk.dataset.relk); if (x) lookUp(x.q, x.k); return; }
  const rh = e.target.closest('[data-rmh]');
  if (rh) { const b = curBook(); b.hl = b.hl.filter(h => h.id !== rh.dataset.rmh); if (!b.hl.length) delete b.hl; try { save(); } catch (e2) {} repaintHl(); return tocPanel('hl'); }
  const sg = e.target.closest('[data-sr]');
  if (sg) { srGo(+sg.dataset.sr, true); return; }
  const tg = e.target.closest('[data-tg]');
  if (tg) {
    const k = +tg.dataset.tg; if (tocOpen.has(k)) tocOpen.delete(k); else tocOpen.add(k);
    const l = panelEl.querySelector('.lx-plist'), st0 = l ? l.scrollTop : 0;
    tocPanel('ch'); const l2 = panelEl.querySelector('.lx-plist'); if (l2) l2.scrollTop = st0;
    return;
  }
  const g = e.target.closest('[data-go]');
  if (g) {
    let pct = g.dataset.pct != null ? +g.dataset.pct : null;
    if (g.dataset.tk != null) {
      const tx = bk.toc[+g.dataset.tk], idxGo = +g.dataset.go;
      const go2 = async () => { try { await fragPcts(bk); } catch (er) {} uiWas = false; closePanel(); show(idxGo, { pct: tx && tx.sh && tx.pct != null ? tx.pct : null, frag: tx && tx.f ? tx.f : null }); };
      go2(); return;
    }
    let para = null;
    if (g.dataset.hl) {
      const h = (curBook().hl || []).find(x => x.id === g.dataset.hl);
      /* un subrayado se ubica por su posición en el texto del capítulo */
      if (h) pct = null, para = { s: h.s };
    }
    uiWas = false; closePanel();
    if (para) return showAtOffset(+g.dataset.go, para.s);
    show(+g.dataset.go, { pct }); return;
  }
  const x = e.target.closest('[data-x]');
  if (!x) { hideMenu(); return; }
  const a = x.dataset.x;
  if (a !== 'more') hideMenu();
  if (a.slice(0, 3) === 'mk-') return markAs(a.slice(3));
  if (a.slice(0, 3) === 'qs-' && qc) {
    qc.sty = a.slice(3); const cv = $('#lxQc', el); if (cv) drawQuote(cv, qc);
    panelEl.querySelectorAll('.lx-qsty button').forEach(bn => bn.setAttribute('aria-pressed', String(bn.dataset.x === a)));
    return;
  }
  switch (a) {
    case 'close': return close();
    case 'pclose': return closePanel();
    case 'toc': return tocPanel('ch');
    case 'find': return findPanel();
    case 'srprev': return sr && srGo((sr.cur - 1 + sr.items.length) % sr.items.length);
    case 'srnext': return sr && srGo((sr.cur + 1) % sr.items.length);
    case 'srlist': return findPanel(true);
    case 'srx': return srExit(true);
    case 'set': return setPanel();
    case 'prev': return go(-1);
    case 'next': return go(1);
    case 'bm': return toggleBm();
    case 'more': return menu();
    case 'lang': { const sv = selInfo && selInfo.k >= 0 ? { s: selInfo.s, e: selInfo.e, q: selInfo.q, k: selInfo.k } : null; if (sv) { const sl = getSelection(); if (sl) sl.removeAllRanges(); selInfo = null; hideDock(); } return switchVer(sv); }
    case 'chprev': return show(si - 1);
    case 'chnext': return show(si + 1);
    case 'm-tts': return tts && tts.on ? ttsStop() : ttsStart();
    case 'm-addver': return addVersion();
    case 'm-mark': hideMenu(); return setTimeout(markMenu, 130);
    case 'm-widget': hideMenu(); return addWidget();
    case 'covsave': return saveCover();
    case 'qauto': { qc.size = 0; const cv = $('#lxQc', el); drawQuote(cv, qc); const z = $('#lxQz', el); if (z) { z.value = qc.auto; $('#lxQzV', el).textContent = qc.auto; } return; }
    case 'qshare': return quoteOut(true);
    case 'qsave': return quoteOut(false);
    case 'qcard': {
      let tx = selInfo ? (selInfo.raw || selInfo.q) : '';
      const sl = getSelection();
      /* un subrayado guardado: se vuelve a seleccionar su texto para conservar los saltos de línea */
      if (!tx && hlEdit) {
        try { const rg = srRange(hlEdit.s, hlEdit.e); if (rg && sl) { sl.removeAllRanges(); sl.addRange(rg); tx = sl.toString(); } } catch (e2) {}
        if (!tx.trim()) tx = (colEl.textContent || '').slice(hlEdit.s, hlEdit.e) || hlEdit.q || '';
      }
      if (sl) sl.removeAllRanges();
      selInfo = null; hideDock();
      return quotePanel(tx);
    }
    case 'm-about': hideMenu(); return aboutPanel();
    case 'm-share': hideMenu(); return shareFile();
    case 'orient': return toggleOrient();
    case 'm-delver': return delVersion();
    case 'tpause': if (!tts) return; if (tts.paused) { tts.paused = false; ttsGo(tts.k); } else { tts.paused = true; tts.tok++; try { synth().cancel(); } catch (e2) {} ttsDock(); } return;
    case 'trate': { const rs = [0.8, 1, 1.25, 1.5, 2]; P.rate = rs[(rs.indexOf(P.rate) + 1) % rs.length]; savePrefs(); if (tts && !tts.paused) ttsGo(tts.k); else ttsDock(); return; }
    case 'tstop': return ttsStop();
    case 'dockx': hlEdit = null; return hideDock();
    case 'wayok': { const a = wayAsk; wayAsk = null; if (a) { if (!P.dictOk || typeof P.dictOk !== 'object') P.dictOk = {}; P.dictOk[a.pkg] = 1; savePrefs(); } return hideDock(); }
    case 'waynext': { const a = wayAsk; wayAsk = null; hideDock(); const fo = API.FO && API.FO(); if (a && fo && fo.textOpen) { openIn(fo, a.pkg, a.text, a.kind, true).catch(() => {}); } return; }
    case 'rdyes': hideDock(); return markAs('reading');
    case 'rdno': { const b = curBook(); try { if (b) localStorage.setItem('por-leer-rdq:' + b.id, String(Date.now())); } catch (e) {} return hideDock(); }
    case 'finyes': { const b = curBook(); hideDock(); if (b) { API.markRead(b); celebrate(b); } return; }
    case 'finx': return finClose();
    case 'finish': return askFinish(true);
    case 'hl': return addHl(x.dataset.c, '');
    case 'hlc': { const b = curBook(); if (hlEdit) { hlEdit.c = x.dataset.c; try { save(); } catch (e2) {} repaintHl(); openHlEditor(hlEdit.id); } return; }
    case 'hldel': { const b = curBook(); if (hlEdit) { b.hl = b.hl.filter(h => h !== hlEdit); if (!b.hl.length) delete b.hl; try { save(); } catch (e2) {} hlEdit = null; hideDock(); repaintHl(); } return; }
    case 'hlnote': {
      if (hlEdit) { const h = hlEdit; return noteSheet(v => { if (v) h.n = v; else delete h.n; try { save(); } catch (e2) {} repaintHl(); openHlEditor(h.id); }, h.n || '', h.n ? () => { delete h.n; try { save(); } catch (e2) {} repaintHl(); } : null); }
      if (selInfo) { const keep = selInfo; return noteSheet(v => { selInfo = keep; addHl('y', v); }, ''); }
      return;
    }
    case 'relink': { const b = curBook(); return API.relink(b).then(ok => { if (ok) open(curBook()); }); }
    case 'dict': return dictionary();
    case 'tr': return translate();
    case 'copy': return copySel();
    case 'selnext': return selCross(1);
    case 'selprev': return selCross(-1);
  }
}
async function showAtOffset(i, off) {
  await show(i);
  const len = Math.max(1, (colEl.textContent || '').length);
  gotoFrac(off / len);
}
/* Diccionario y traductor: Android muestra las apps del teléfono que aceptan "procesar texto";
   con "traducir" solo salen los traductores y con "diccionario" el resto. Cada búsqueda queda guardada en el libro. */
async function lookUp(q, kind) {
  const text = kind === 'd' ? q.replace(/^[\W_]+|[\W_]+$/g, '') : q.replace(/\s+/g, ' ').trim();
  if (!text) return;
  addLook(text, kind);
  const fo = API.FO && API.FO();
  /* como ReadEra: la app elegida se abre directamente con la palabra; la primera vez se elige de una lista propia */
  if (fo && fo.textApps && fo.textOpen) {
    const key = kind === 't' ? 'trApp' : 'dictApp', ch = P[key];
    if (ch === 'sys') return sysLookup(fo, text, kind);
    if (ch && ch.pkg) {
      try { await openIn(fo, ch.pkg, text, kind); return; }
      catch (e) { delete P[key]; savePrefs(); }     /* la app ya no está (otro teléfono, desinstalada): se vuelve a elegir */
    }
    return appPicker(kind, text, true);
  }
  return sysLookup(fo, text, kind);
}
async function sysLookup(fo, text, kind) {
  if (fo && fo.lookup) {
    try {
      const r = await fo.lookup({ text, mode: kind === 't' ? 'translate' : 'define' });
      /* algún diccionario de la lista solo se puede abrir (no acepta la palabra): se copió para pegarla en su buscador */
      if (r && r.copied) toast(T('dictPaste'));
      return;
    }
    catch (e) {
      const m = String(e && (e.message || e));
      if (/cancel|abort/i.test(m)) return;
      copyText(text, true);
      toast(T(/no_app/i.test(m) ? (kind === 't' ? 'noTr' : 'noDict') : /implement|not available/i.test(m) ? 'needApk' : 'copied'));
      return;
    }
  }
  copyText(text);
}
function addLook(q, k) {
  const b = curBook(); if (!b) return;
  const [a] = viewRange();
  const key = norm(q);
  const old = (b.looks || []).find(x => x.k === k && norm(x.q) === key);
  b.looks = (b.looks || []).filter(x => x !== old);
  b.looks.push({ id: old ? old.id : 'l' + Date.now().toString(36), q: q.slice(0, 160), k, i: si, sp: 1, p: +a.toFixed(4), ts: Date.now(), ...(ver ? { v: 1 } : {}) });
  if (b.looks.length > 300) b.looks = b.looks.slice(-300);
  try { save(); } catch (e) {}
}
/* lista propia de apps (icono + nombre). La elegida se guarda en los ajustes del lector (van en la copia de seguridad) */
async function appPicker(kind, q, fresh) {
  const fo = API.FO && API.FO(); if (!fo || !fo.textApps) return sysLookup(fo, q, kind);
  const text = kind === 'd' ? q.replace(/^[\W_]+|[\W_]+$/g, '') : q.replace(/\s+/g, ' ').trim();
  if (!text) return;
  if (!fresh) addLook(text, kind);
  let apps = [];
  try { const r = await fo.textApps({ mode: kind === 't' ? 'translate' : 'define' }); apps = (r && r.apps) || []; } catch (e) { apps = []; }
  const key = kind === 't' ? 'trApp' : 'dictApp', cur = P[key];
  const row = (a, i) => `<button type="button" class="lx-item lx-app${cur && cur.pkg === a.pkg ? ' cur' : ''}" data-app="${i}">${a.icon ? `<img src="${a.icon}" alt="">` : `<i>${esc(String(a.label || a.pkg).trim().charAt(0).toUpperCase())}</i>`}<span>${esc(a.label || a.pkg)}</span></button>`;
  panel(`<div class="lx-phead"><button type="button" class="lx-ico" data-x="pclose">${I.back}</button><b>${esc(T(kind === 't' ? 'trPick' : 'dictPick'))}</b></div>
    <div class="lx-plist">${apps.length ? apps.map(row).join('') : `<p class="lx-note">${esc(T('pickNone'))}</p>`}
    <button type="button" class="lx-item lx-app${cur === 'sys' ? ' cur' : ''}" data-app="sys"><i class="g">?</i><span>${esc(T('pickSys'))}</span></button>
    ${cur && cur.pkg && apps.some(a => a.pkg === cur.pkg) ? `<button type="button" class="lx-item lx-app" data-app="next"><i class="g">↻</i><span>${esc(T('pickNext', cur.label || cur.pkg))}</span></button>` : ''}
    <p class="lx-note">${esc(T('pickHint'))}</p>${P.lookHow ? `<p class="lx-note" style="opacity:.6;font-size:12px">${esc(T('pickHow'))}: ${esc(P.lookHow)}</p>` : ''}</div>`);
  panelEl.querySelectorAll('[data-app]').forEach(b => b.onclick = async () => {
    const v = b.dataset.app; closePanel();
    if (v === 'sys') { P[key] = 'sys'; savePrefs(); return sysLookup(fo, text, kind); }
    if (v === 'next') { try { await openIn(fo, cur.pkg, text, kind, true); } catch (e) { sysLookup(fo, text, kind); } return; }
    const a = apps[+v]; if (!a) return;
    P[key] = { pkg: a.pkg, label: a.label }; if (P.dictOk && typeof P.dictOk === 'object') delete P.dictOk[a.pkg]; savePrefs();
    try { await openIn(fo, a.pkg, text, kind); }
    catch (e) { delete P[key]; savePrefs(); sysLookup(fo, text, kind); }
  });
}
/* Cada app entiende la palabra de una forma distinta. Se usa la forma que funcionó la última vez con esa app;
   al volver al libro se pregunta si salió la palabra buscada y, si no, se prueba la forma siguiente (hasta acertar). */
let wayAsk = null;
async function openIn(fo, pkg, text, kind, next) {
  /* v3: la forma de abrir cambió (como ReadEra: «procesar texto» primero, lanzado como lo hace Android): lo recordado de antes ya no sirve */
  if (P.dictWayV !== 4) { P.dictWay = {}; P.dictOk = {}; P.dictWayV = 4; }
  const ways = P.dictWay && typeof P.dictWay === 'object' ? P.dictWay : (P.dictWay = {});
  const oks = P.dictOk && typeof P.dictOk === 'object' ? P.dictOk : (P.dictOk = {});
  /* el traductor guarda su forma aparte (clave «t2:»): así vuelve a la ventanita flotante aunque antes se recordara otra */
  const key = kind === 't' ? 't2:' + pkg : pkg;
  const w = (ways[key] | 0) + (next ? 1 : 0);
  const r = await fo.textOpen({ pkg, text, mode: kind === 't' ? 'translate' : 'define', way: w });
  if (r && r.how) P.lookHow = r.how;
  if (r && typeof r.way === 'number') ways[key] = r.way;
  if (next) delete oks[key];
  savePrefs();
  if (r && r.copied) { toast(T('dictPaste')); return; }
  /* ya no se pregunta «¿salió la palabra?» al volver: si alguna vez no sale, la forma se cambia a mano
     manteniendo pulsado el botón (opción «probar otra forma» de la lista) */
  wayAsk = null;
}
function wayCheck() {
  const a = wayAsk; if (!a) return;
  if (Date.now() - a.t > 10 * 60 * 1000) { wayAsk = null; return; }
  if (panelEl.classList.contains('on')) return;
  dock(`<span class="lx-dlbl">${esc(T('wayAsk'))}</span>
    <button type="button" class="lx-dbtn pri" data-x="wayok">${esc(T('wayYes'))}</button>
    <button type="button" class="lx-dbtn" data-x="waynext">${esc(T('wayNext'))} (${a.w + 2 > a.n ? 1 : a.w + 2}/${a.n})</button>`);
}
function dictionary() { if (selInfo) lookUp(selInfo.q, 'd'); }
function translate() { if (selInfo) lookUp(selInfo.q, 't'); }

/* ---------- brillo de la pantalla (real, vía Android; en el navegador se simula con una capa oscura) ---------- */
let curBright = null, brRaf = 0, brPillT = 0;
const nativeBr = () => !!(API.CAP && API.FO && API.FO());
const brightNow = () => P.bright != null ? P.bright : (curBright != null ? curBright : 0.5);
async function startBright() {
  if (nativeBr()) {
    try { const fo = API.FO(); if (P.bright != null) await fo.brightness({ value: P.bright }); const r = await fo.brightness({}); if (r && typeof r.value === 'number' && P.bright == null) curBright = r.value; }
    catch (e) {}
  }
  applyPrefs();
}
function setBright(v, pill) {
  P.bright = v;
  if (nativeBr()) {
    if (!brRaf) brRaf = requestAnimationFrame(() => { brRaf = 0; try { API.FO().brightness({ value: P.bright == null ? -1 : P.bright }).catch(() => {}); } catch (e) {} });
  } else applyPrefs();
  if (pill) {
    const b = $('#lxBpill', el); if (!b) return;
    b.textContent = '☀ ' + Math.round(v * 100) + '%'; b.classList.add('on');
    clearTimeout(brPillT); brPillT = setTimeout(() => b.classList.remove('on'), 900);
  }
}
function brightBack() {
  if (P.bright == null || !nativeBr()) return;
  try { API.FO().brightness({ value: -1 }).catch(() => {}); } catch (e) {}
}
/* ---------- modo y brillo según la hora ---------- */
let schT = 0;
function schWant() {
  if (P.sch === 'sys') { try { return matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'day'; } catch (e) { return null; } }
  if (P.sch !== 'time') return null;
  const mn = v => { const m = /^(\d{1,2}):(\d{2})$/.exec(v || ''); return m ? (+m[1]) * 60 + (+m[2]) : null; };
  const a = mn(P.schA), b = mn(P.schB); if (a == null || b == null || a === b) return null;
  const d = new Date(), m = d.getHours() * 60 + d.getMinutes();
  return (a < b ? (m >= a && m < b) : (m >= a || m < b)) ? 'night' : 'day';
}
/* de noche pone el tema y el brillo elegidos; de día vuelve a los de siempre (los guarda al entrar en la noche) */
function schTick(force) {
  if (!el) return;
  if (!P.sch || P.sch === 'off') { if (P.schS) { P.schS = ''; savePrefs(); } return; }
  const w = schWant(); if (!w) return;
  if (w === P.schS && !force) return;
  if (w === 'night') {
    if (P.schS !== 'night') { P.dayTh = P.theme; P.dayBr = P.bright; }
    P.theme = P.schTh || 'dark'; P.fg = '';
    if (P.schBr > 0) setBright(P.schBr / 100);
  } else {
    /* de día siempre se usa el tema de día (aunque antes tuvieras uno oscuro puesto) */
    const dt = P.schDay || 'light';
    if (P.theme !== dt) { P.theme = dt; P.fg = ''; }
    if (P.schS === 'night') setBright(P.dayBr == null ? null : P.dayBr);
  }
  P.schS = w; savePrefs(); applyPrefs();
  const tb = panelEl && panelEl.querySelectorAll('[data-set="theme"]');
  if (tb) tb.forEach(b2 => b2.setAttribute('aria-pressed', String(b2.dataset.v === P.theme)));
}
function copyText(s, quiet) {
  const ok = () => { if (!quiet) toast(T('copied')); };
  try { navigator.clipboard.writeText(s).then(ok, () => {}); }
  catch (e) { try { document.execCommand('copy'); ok(); } catch (e2) {} }
}
function copySel() { if (selInfo) copyText(selInfo.q); }

const onKey = e => {
  if (!el || !el.classList.contains('on')) return;
  if (panelEl.classList.contains('on')) { if (e.key === 'Escape') closePanel(); return; }
  if (e.key === 'Escape') close();
  else if (e.key === 'ArrowRight' || e.key === 'PageDown') go(1);
  else if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(-1);
};

/* mientras el lector está abierto, la lista de atrás no se desplaza
   (si no, al arrastrar en vertical se movía la página de debajo sin motivo) */
let pageY = 0;
function lockPage(on) {
  const h = document.documentElement;
  try {
    if (on) { pageY = window.scrollY || h.scrollTop || 0; h.classList.add('lx-open'); }
    else if (h.classList.contains('lx-open')) { h.classList.remove('lx-open'); window.scrollTo(0, pageY); }
  } catch (e) {}
}
function close() {
  clearTimeout(posT);
  if (chapDone) chapDone();
  if (moveEl) { moveEl.style.transition = ''; moveEl.style.opacity = ''; }
  orientBack(); brightBack();
  clearTimeout(sbT); sbSet(false); sbHide = null;
  lockPage(false);
  ttsStop();
  if (PM) { rtMark(true); pdfWritePos(); } else if (bk) { rtMark(true); writePos(); }
  panelKind = null; closePanel(); hideMenu(); hideDock(); srExit(); lastS = null; clearInterval(schT);
  el.classList.remove('on');
  document.removeEventListener('keydown', onKey);
  setTimeout(() => {
    urlCache.forEach(u => { try { URL.revokeObjectURL(u); } catch (e) {} });
    urlCache.clear(); AH.clear(); twins = null;
    const c = colEl; if (c) c.innerHTML = '';
    pdfDrop();
    curlDrop();
    bk = null; bks = [null, null]; cur = null; chapHtml = '';
  }, 300);
}

/* pantalla de carga: solo una barra cíclica (sin porcentaje, como la de ReadEra) */
let ldT = 0;
function loadShow() {
  loadEl.hidden = false;
  if (!loadEl.querySelector('.lx-lbar')) loadEl.innerHTML = `<div class="lx-lbar" role="progressbar" aria-label="${esc(t('lxLoading'))}"><i></i></div>`;
}
const loadStage = () => {};
function loadDone() { if (loadEl) loadEl.hidden = true; }
/* si el archivo no se puede abrir: aviso y, si el enlace se perdió, botón para elegirlo otra vez */
function loadErr(e) {
  const gone = /gone/.test(String(e && e.message)), ld = loadEl;
  const m = String((e && e.message) || e || '').slice(0, 160);
  /* el motivo técnico, en pequeño: sin él no hay forma de saber qué falló en otro aparato */
  const det = !gone && m ? `<br><small style="opacity:.7;font-size:12px;word-break:break-word">${esc(m)}</small>` : '';
  clearInterval(ldT);
  ld.hidden = false;
  ld.innerHTML = `<div>${esc(gone ? t('fileGone') : t('lxBad'))}${det}${gone && API.relink ? `<br><button type="button" class="lx-dbtn pri" data-x="relink" style="margin-top:14px">${esc(T('relink'))}</button>` : ''}</div>`;
}

/* =====================================================================
   LECTOR DE PDF (mismo lector, otro motor)
   Reusa la ventana del lector (barras, ajustes, brillo, horario, progreso, marcadores, avisos) y
   cambia lo que hay debajo: en vez del texto de un epub se dibujan las páginas del PDF con pdf.js.
   Dos modos: "Páginas" (una página entera, con zoom) y "Desplazar" (todas las páginas en una columna).
   Posición guardada: b.pos = { i: página (desde 0), p: fracción dentro de la página }.
   ===================================================================== */
let PM = null;                       /* motor activo (null = no se está leyendo un PDF) */
const isPdfBook = b => !!(b && b.file && (/\.pdf$/i.test(b.file.name || '') || /pdf/i.test(b.file.type || '')));
let pdfjsP = null;
function pdfLib() {
  if (!pdfjsP) pdfjsP = (async () => {
    const L = await import(new URL('lib/pdf.min.js', document.baseURI).href);
    if (!globalThis.pdfjsWorker) globalThis.pdfjsWorker = await import(new URL('lib/pdf.worker.min.js', document.baseURI).href);
    return L;
  })().catch(e => { pdfjsP = null; throw e; });
  return pdfjsP;
}
async function pdfOpenDoc(b) {
  const L = await pdfLib(), s0 = await bookSrc(b.file);
  let src;
  if (s0.rf) {
    const rf = s0.rf, tr = new L.PDFDataRangeTransport(rf.size, await rf.read(0, Math.min(rf.size, 65536)));
    tr.requestDataRange = (a, z) => { rf.read(a, Math.min(z, rf.size) - a).then(c => tr.onDataRange(a, c), () => {}); };
    src = { range: tr, length: rf.size, disableAutoFetch: true, disableStream: true, isEvalSupported: false };
  } else src = { data: new Uint8Array(await s0.blob.arrayBuffer()), isEvalSupported: false };
  const task = L.getDocument(src);
  const doc = await Promise.race([task.promise, new Promise((_, ko) => setTimeout(() => ko(new Error('timeout')), 45000))]);
  return { L, doc, size: s0.rf ? s0.rf.size : (s0.blob && s0.blob.size) || 0 };
}
const pdfCl = (v, a, z) => Math.max(a, Math.min(z, v));
const pdfSz = i => (PM.sz[i] || PM.def);
/* tamaños de las páginas del PDF, guardados por libro (como la caché de «estructuras» de ReadEra): al reabrirlo las alturas son
   las reales desde el principio y el desplazamiento y los saltos de página no «bailan» mientras se van descubriendo */
const szKey = m => 'por-leer-pdfsz:' + (m.bid || '');
function szLoad(m) {
  try {
    const o = JSON.parse(localStorage.getItem(szKey(m)) || 'null');
    if (!o || o.n !== m.n || o.k !== m.size || !Array.isArray(o.s)) return;
    let i = 0; for (const [w, h, c] of o.s) { for (let j = 0; j < c && i < m.n; j++, i++) if (w > 0 && h > 0 && !m.sz[i]) m.sz[i] = [w, h]; }
    if (o.d && !m.sz.length) m.def = o.d;
  } catch (e) {}
}
function szSave(m) {
  try {
    clearTimeout(m.szT); if (!m.bid || !m.szDirty) return; m.szDirty = false;
    const s = []; let lw = -1, lh = -1;
    for (let i = 0; i < m.n; i++) { const z = m.sz[i], w = z ? Math.round(z[0] * 10) / 10 : 0, h = z ? Math.round(z[1] * 10) / 10 : 0; if (w === lw && h === lh) s[s.length - 1][2]++; else { s.push([w, h, 1]); lw = w; lh = h; } }
    localStorage.setItem(szKey(m), JSON.stringify({ n: m.n, k: m.size, d: m.def, s }));
  } catch (e) {}
}
const pdfVw = () => wrapEl.clientWidth, pdfVh = () => wrapEl.clientHeight;
/* una página (con caché corta: no se guardan cientos de páginas en memoria) */
async function pdfPage(i) {
  const m = PM; if (!m) throw new Error('closed');
  let p = m.pages.get(i);
  if (!p) {
    p = await m.doc.getPage(i + 1);
    if (PM !== m) throw new Error('closed');
    m.pages.set(i, p);
    const v = p.getViewport({ scale: 1 });
    const o = m.sz[i]; if (!o || Math.abs(o[0] - v.width) > .5 || Math.abs(o[1] - v.height) > .5) { m.sz[i] = [v.width, v.height]; m.szDirty = true; clearTimeout(m.szT); m.szT = setTimeout(() => szSave(m), 2500); }
    if (m.pages.size > 14) { const k = m.pages.keys().next().value; if (k !== i) { try { m.pages.get(k).cleanup(); } catch (e) {} m.pages.delete(k); } }
  }
  return p;
}
const pdfFit = i => { const s = pdfSz(i), W = pdfVw(), H = pdfVh(); return P.pfit === 'width' || P.mode === 'scroll' ? W / s[0] : Math.min(W / s[0], H / s[1]); };

/* ---- dibujo de una página en un lienzo (+ capa de texto para seleccionar) ---- */
async function pdfDraw(host, i, css) {
  /* host: contenedor .lxp-in; css: ancho en px con el que se muestra */
  const m = PM, my = host._tk = (host._tk || 0) + 1;
  host.dataset.i = i;
  const page = await pdfPage(i); if (PM !== m || host._tk !== my) return;
  const s = pdfSz(i), sc = css / s[0];
  const k0 = Math.min(window.devicePixelRatio || 1, 2.5), mx = 4096 / Math.max(s[0] * sc, s[1] * sc), k = Math.min(k0, mx);
  const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(s[0] * sc * k)); cv.height = Math.max(1, Math.round(s[1] * sc * k));
  cv.style.width = '100%'; cv.style.height = '100%';
  try { if (host._rt) host._rt.cancel(); } catch (e) {}
  const rt = host._rt = page.render({ canvasContext: cv.getContext('2d'), viewport: page.getViewport({ scale: sc * k }), background: 'rgb(255,255,255)' });
  try { await rt.promise; } catch (e) { return; }
  if (PM !== m || host._tk !== my) return;
  const old = host.querySelector('canvas'); if (old) host.replaceChild(cv, old); else host.insertBefore(cv, host.firstChild);
  host._css = css;
  try { rtMark(); } catch (e) {}
  pdfText(host, page, sc, my);
}
async function pdfText(host, page, sc, my) {
  const m = PM; let tl = host.querySelector('.textLayer');
  if (!tl) { tl = document.createElement('div'); tl.className = 'textLayer'; host.appendChild(tl); }
  tl.innerHTML = '';
  tl.style.setProperty('--scale-factor', sc); tl.style.setProperty('--total-scale-factor', sc);
  try {
    const t = new m.L.TextLayer({ textContentSource: page.streamTextContent(), container: tl, viewport: page.getViewport({ scale: sc }) });
    await t.render();
    if (PM !== m || host._tk !== my) return;
    if (m.hlq && String(m.hlPg) === host.dataset.i) pdfHits(tl);
  } catch (e) {}
}
function pdfHits(tl) {
  if (!PM || !PM.hlq) return;
  tl.querySelectorAll('span').forEach(s => { if (norm(s.textContent || '').includes(PM.hlq)) s.classList.add('lxp-hit'); });
}

/* ---- modo páginas: tres huecos (anterior, actual, siguiente) en una pista que se desliza ---- */
function pdfMkSlot(k) {
  const s = document.createElement('div'); s.className = 'lxp-sl'; s.dataset.s = k; s.style.transform = `translate3d(${k * 100}%,0,0)`;
  s.innerHTML = '<div class="lxp-in"></div>'; return s;
}
function pdfBuildPage() {
  const r = PM.root; r.innerHTML = '';
  const tk = document.createElement('div'); tk.className = 'lxp-trk';
  PM.slots = [pdfMkSlot(-1), pdfMkSlot(0), pdfMkSlot(1)]; PM.slots.forEach(s => tk.appendChild(s));
  r.appendChild(tk); PM.trk = tk;
}
/* tamaño y sitio de la página dentro de su hueco. z solo vale para la actual */
function pdfPlace(slot, i, z) {
  const inn = slot.firstChild, sc = pdfFit(i) * z, s = pdfSz(i), cw = s[0] * sc, ch = s[1] * sc, W = pdfVw(), H = pdfVh();
  inn.style.width = cw + 'px'; inn.style.height = ch + 'px';
  let x, y;
  if (slot === PM.slots[1]) {
    x = cw <= W ? (W - cw) / 2 : pdfCl(PM.tx, W - cw, 0);
    y = ch <= H ? (H - ch) / 2 : pdfCl(PM.ty, H - ch, 0);
    PM.tx = x; PM.ty = y;
  } else { x = cw <= W ? (W - cw) / 2 : 0; y = ch <= H ? (H - ch) / 2 : 0; }
  inn.style.left = x + 'px'; inn.style.top = y + 'px';
  const tl = inn.querySelector('.textLayer'); if (tl) { tl.style.setProperty('--scale-factor', sc); tl.style.setProperty('--total-scale-factor', sc); }
  return cw;
}
function pdfFill(redraw) {
  if (!PM || P.mode === 'scroll') return;
  const m = PM, tk = m.fillTk = (m.fillTk || 0) + 1, idx = [m.pg - 1, m.pg, m.pg + 1];
  /* se dibuja primero la actual y luego las vecinas */
  [1, 0, 2].forEach(async k => {
    const slot = m.slots[k], i = idx[k], inn = slot.firstChild;
    if (i < 0 || i >= m.n) { inn._tk = (inn._tk || 0) + 1; inn.innerHTML = ''; inn.dataset.i = ''; inn._css = 0; inn.style.width = '0'; return; }
    try { await pdfPage(i); } catch (e) { return; }
    if (PM !== m || m.fillTk !== tk) return;
    const z = k === 1 ? m.z : 1, cw = pdfPlace(slot, i, z);
    if (redraw || inn.dataset.i !== String(i) || !inn._css || Math.abs(inn._css - cw) > 1) {
      if (inn.dataset.i !== String(i)) { inn._tk = (inn._tk || 0) + 1; inn.innerHTML = ''; inn._css = 0; }
      pdfDraw(inn, i, cw);
    }
  });
}
function pdfSettle(n) {
  /* la pista termina en la página n (n = pg ± 1): se recolocan los huecos y se limpia lo que sobra */
  const d = n - PM.pg;
  if (d === 1) PM.slots.push(PM.slots.shift()); else if (d === -1) PM.slots.unshift(PM.slots.pop());
  PM.slots.forEach((s, k) => { s.dataset.s = k - 1; s.style.transform = `translate3d(${(k - 1) * 100}%,0,0)`; });
  PM.trk.style.transition = 'none'; PM.trk.style.transform = 'translate3d(0,0,0)';
  PM.pg = n; PM.z = 1; PM.tx = 0; PM.ty = 0;
  pdfFill();
  pdfAfter();
}
function pdfGo(d, anim) {
  if (!PM || PM.busy) return;
  if (P.mode === 'scroll') { const w = wrapEl; w.scrollBy({ top: d * w.clientHeight * 0.9, behavior: 'smooth' }); return; }
  const n = PM.pg + d;
  if (n < 0) return;
  if (n >= PM.n) { askFinish(); return; }
  hideDock(); ttsStopSafe();
  if (P.anim === 'none' || anim === false || (PM.z > 1 && false)) { pdfSettleTo(n, 0); return; }
  PM.busy = true;
  PM.trk.style.transition = 'transform .22s cubic-bezier(.4,0,.2,1)';
  PM.trk.style.transform = `translate3d(${-d * 100}%,0,0)`;
  let done = false;
  const fin = () => { if (done) return; done = true; PM.trk.removeEventListener('transitionend', fin); PM.busy = false; if (PM) pdfSettleTo(n, d); };
  PM.trk.addEventListener('transitionend', fin); setTimeout(fin, 320);
}
const ttsStopSafe = () => { try { if (tts) ttsStop(); } catch (e) {} };
function pdfSettleTo(n, d) {
  if (Math.abs(d) === 1) pdfSettle(n);
  else {                       /* salto de varias páginas: se rehace todo */
    PM.pg = pdfCl(n, 0, PM.n - 1); PM.z = 1; PM.tx = 0; PM.ty = 0;
    PM.trk.style.transition = 'none'; PM.trk.style.transform = 'translate3d(0,0,0)';
    PM.slots.forEach(s => { s.firstChild.dataset.i = ''; });
    pdfFill(true); pdfAfter();
  }
}
/* ---- modo desplazar ---- */
function pdfBuildScroll() {
  const r = PM.root; r.innerHTML = '';
  const col = document.createElement('div'); col.className = 'lxp-col'; r.appendChild(col); PM.col = col; PM.ph = [];
  for (let i = 0; i < PM.n; i++) { const d = document.createElement('div'); d.className = 'lxp-ph'; d.dataset.i = i; d.innerHTML = '<div class="lxp-in"></div>'; col.appendChild(d); PM.ph.push(d); }
  pdfScLayout();
}
const PDF_GAP = 8;
function pdfScLayout() {
  const W = pdfVw() * PM.zc;
  PM.col.style.width = W + 'px';
  let y = 0; PM.tops = [];
  for (let i = 0; i < PM.n; i++) {
    const s = pdfSz(i), h = Math.round(W * s[1] / s[0]);
    const ph = PM.ph[i]; ph.style.height = h + 'px'; ph._h = h; PM.tops.push(y); y += h + PDF_GAP;
    const inn = ph.firstChild; inn.style.width = W + 'px'; inn.style.height = h + 'px';
    const tl = inn.querySelector('.textLayer'); if (tl) { const sc = W / s[0]; tl.style.setProperty('--scale-factor', sc); tl.style.setProperty('--total-scale-factor', sc); }
  }
  PM.totH = y;
}
function pdfScVisible() {
  const w = wrapEl, t = w.scrollTop, b = t + w.clientHeight;
  let lo = 0, hi = PM.n - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (PM.tops[mid] <= t) lo = mid; else hi = mid - 1; }
  let a = lo, z = lo; while (z + 1 < PM.n && PM.tops[z + 1] < b) z++;
  return [a, z];
}
function pdfScPaint() {
  if (!PM || P.mode !== 'scroll' || !PM.tops) return;
  const [a, z] = pdfScVisible(), W = pdfVw() * PM.zc;
  for (let i = Math.max(0, a - 1); i <= Math.min(PM.n - 1, z + 1); i++) {
    const inn = PM.ph[i].firstChild;
    if (inn._want !== W || inn.dataset.i !== String(i)) { inn._want = W; pdfDraw(inn, i, W).then(() => { if (PM) pdfScFix(i); }).catch(() => {}); }
  }
  /* lo lejano se suelta (el lienzo ocupa memoria) */
  PM.ph.forEach((ph, i) => { if ((i < a - 5 || i > z + 5) && ph.firstChild.firstChild) { const inn = ph.firstChild; inn._tk = (inn._tk || 0) + 1; inn.innerHTML = ''; inn._want = 0; inn._css = 0; } });
}
/* una página de otro tamaño que la primera: se corrige su alto y se compensa el desplazamiento */
function pdfScFix(i) {
  if (!PM || !PM.tops) return;
  const W = pdfVw() * PM.zc, s = pdfSz(i), h = Math.round(W * s[1] / s[0]), ph = PM.ph[i];
  if (h === ph._h) return;
  const dh = h - ph._h, above = PM.tops[i] + ph._h <= wrapEl.scrollTop + 1;
  const keep = wrapEl.scrollTop;
  pdfScLayout();
  if (above) wrapEl.scrollTop = keep + dh;
}
function pdfScPos() {
  const w = wrapEl, t = w.scrollTop + Math.min(40, w.clientHeight * 0.1);
  let lo = 0, hi = PM.n - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (PM.tops[mid] <= t) lo = mid; else hi = mid - 1; }
  return { i: lo, p: pdfCl((t - PM.tops[lo]) / Math.max(1, PM.ph[lo]._h), 0, 0.9999) };
}
function pdfScTo(i, p) {
  PM.pg = pdfCl(i, 0, PM.n - 1);
  wrapEl.scrollTop = PM.tops[PM.pg] + (p || 0) * PM.ph[PM.pg]._h;
  pdfScPaint(); pdfAfter();
}
function pdfScScroll() {
  if (!PM || P.mode !== 'scroll') return;
  if (PM.raf) return;
  hideUi();
  PM.raf = requestAnimationFrame(() => {
    PM.raf = 0; if (!PM) return;
    const pos = pdfScPos(); PM.pg = pos.i; PM.fr = pos.p;
    pdfScPaint(); pdfAfter(true);
    if (wrapEl.scrollTop + wrapEl.clientHeight >= PM.totH - 4) askFinish();
  });
}

/* ---- progreso, posición y marcadores ---- */
const pdfPos = () => PM.pg + (P.mode === 'scroll' ? (PM.fr || 0) : 0);
const pdfF = () => (PM.n > 1 ? pdfCl(pdfPos() / (PM.n - 1), 0, 1) : 1);
function pdfProgress(f) {
  if (!PM) return;
  const n = PM.n, ff = f == null ? pdfF() : f, pos = ff * Math.max(1, n - 1), cur = pdfCl(Math.round(pos) + 1, 1, n);
  pgEl.textContent = T('pageOf', f == null ? PM.pg + 1 : cur, n);
  pctEl.textContent = Math.round(ff * 100) + '%';
  if (!trkW) trkW = trkEl.clientWidth;
  dotEl.style.transform = `translate3d(${(ff * (trkW || 0)).toFixed(1)}px,0,0)`;
  pdfSegPaint(ff);
}
/* tramos de la barra: un tramo por cada entrada de primer nivel del índice (si el PDF no trae índice, uno solo) */
function pdfSegPaint(f) {
  const st = PM.segStart || [0], n = PM.n;
  if (PM.segDone !== st) {
    PM.segDone = st;
    segsEl.style.setProperty('--lx-sgap', (st.length > 40 ? 1 : 2) + 'px');
    segsEl.innerHTML = st.map((a, i) => {
      const z = i + 1 < st.length ? st[i + 1] : n;
      return `<i style="left:${(a / n * 100).toFixed(3)}%;width:calc(${((z - a) / n * 100).toFixed(3)}% - var(--lx-sgap))"></i>`;
    }).join('');
    PM.segNodes = [...segsEl.children];
  }
  const pos = pdfPos();
  PM.segNodes.forEach((nd, i) => {
    const a = st[i], z = i + 1 < st.length ? st[i + 1] : n;
    if (pos + 1 > z) { if (nd.className !== 'done') { nd.className = 'done'; nd.style.removeProperty('--p'); } }
    else if (pos >= a) { nd.className = 'part'; nd.style.setProperty('--p', ((pos + 1 - a) / Math.max(1, z - a) * 100).toFixed(1) + '%'); }
    else if (nd.className) { nd.className = ''; nd.style.removeProperty('--p'); }
  });
}
function pdfWritePos() {
  const b = curBook(); if (!b || !PM) return;
  b.pos = { i: PM.pg, p: +(P.mode === 'scroll' ? (PM.fr || 0) : 0).toFixed(4), sp: 1 };
  try { save(); } catch (e) {}
}
const pdfMarksHere = () => { const b = curBook(); return b && b.marks ? b.marks.filter(m => m.pdf && m.i === PM.pg) : []; };
function pdfBmPaint() {
  if (!PM) return;
  const on = pdfMarksHere().length > 0;
  if (on === lastBm) return;
  lastBm = on; bmEl.classList.toggle('on', on); ribEl.hidden = !on;
}
function pdfToggleBm() {
  const b = curBook(); if (!b || !PM) return;
  const here = pdfMarksHere();
  if (here.length) { b.marks = b.marks.filter(m => !here.includes(m)); if (!b.marks.length) delete b.marks; toast(T('bmDel')); }
  else { (b.marks = b.marks || []).push({ id: 'm' + Date.now().toString(36), i: PM.pg, sp: 1, p: 0, tx: T('pdfPage', PM.pg + 1), ts: Date.now(), pdf: 1 }); toast(T('bmAdd')); }
  try { save(); } catch (e) {}
  lastBm = null; pdfBmPaint();
}
/* se llama tras cualquier cambio de página: contador, marcador, tiempo de lectura y guardado */
function pdfAfter(scrolling) {
  if (!PM) return;
  si = PM.pg;
  try { rtMark(); } catch (e) {}
  pdfProgress(); pdfBmPaint();
  clearTimeout(posT); posT = setTimeout(pdfWritePos, 1200);
  if (!scrolling) { const s = getSelection(); if (s && !s.isCollapsed) s.removeAllRanges(); }
}
function pdfGoPage(i, p) {
  if (!PM) return;
  i = pdfCl(Math.round(i), 0, PM.n - 1);
  hideDock(); ttsStopSafe();
  if (P.mode === 'scroll') { pdfScTo(i, p || 0); return; }
  if (i === PM.pg) return;
  pdfSettleTo(i, i - PM.pg);
}
/* ---- ajustes que dependen del modo (se llama al cambiar tema, modo, ajuste…) ---- */
function pdfApply() {
  if (!PM) return;
  const r = PM.root;
  r.dataset.t = P.theme; r.dataset.inv = P.pinv === 'off' ? '0' : '1';
}
function pdfRelayout(keep) {
  if (!PM) return;
  const w = wrapEl, scroll = P.mode === 'scroll';
  const pos = keep ? (PM.pg + (PM.fr || 0)) : PM.pg;
  PM.fillTk = (PM.fillTk || 0) + 1;
  w.classList.toggle('lx-scrollmode', scroll);
  w.style.overflowX = scroll && PM.zc > 1.01 ? 'auto' : '';
  w.style.touchAction = scroll ? 'pan-x pan-y' : '';
  w.scrollTop = 0; w.scrollLeft = 0;
  PM.z = 1; PM.tx = 0; PM.ty = 0; PM.hlq = PM.hlq || '';
  if (scroll) { pdfBuildScroll(); const i = Math.floor(pos); pdfScTo(i, pos - i); }
  else { pdfBuildPage(); pdfFill(true); pdfAfter(); }
  pdfApply();
}
function pdfResize() {
  if (!PM) return;
  if (P.mode === 'scroll') { const f = pdfScPos(); pdfScLayout(); PM.ph.forEach(ph => { ph.firstChild._want = 0; }); pdfScTo(f.i, f.p); }
  else pdfFill(true);
}
/* ---- gestos: pasar página, desplazar, zoom con dos dedos, doble toque, brillo por el borde izquierdo ---- */
function pdfWire() {
  const w = wrapEl; let g = null, tapT = 0, lastTap = 0, lastTapXY = null, tapDone = -1e9;
  const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  const mid = t => { const r = w.getBoundingClientRect(); return [(t[0].clientX + t[1].clientX) / 2 - r.left, (t[0].clientY + t[1].clientY) / 2 - r.top]; };
  const curIn = () => PM.slots[1].firstChild;
  const sizeNow = () => { const s = pdfSz(PM.pg), sc = pdfFit(PM.pg) * PM.z; return [s[0] * sc, s[1] * sc]; };
  const applyPan = () => { const inn = curIn(), [cw, ch] = sizeNow(), W = pdfVw(), H = pdfVh();
    PM.tx = cw <= W ? (W - cw) / 2 : pdfCl(PM.tx, W - cw, 0); PM.ty = ch <= H ? (H - ch) / 2 : pdfCl(PM.ty, H - ch, 0);
    inn.style.left = PM.tx + 'px'; inn.style.top = PM.ty + 'px'; };
  const zoomTo = (z, cx, cy) => {
    z = pdfCl(z, 1, 5);
    const [cw0] = sizeNow(), s0 = PM.z, x0 = (cx - PM.tx) / (cw0 || 1), y0 = (cy - PM.ty) / (sizeNow()[1] || 1);
    PM.z = z; const [cw, ch] = sizeNow(), inn = curIn();
    inn.style.width = cw + 'px'; inn.style.height = ch + 'px';
    PM.tx = cx - x0 * cw; PM.ty = cy - y0 * ch; applyPan();
    const tl = inn.querySelector('.textLayer'); if (tl) { const sc = pdfFit(PM.pg) * z; tl.style.setProperty('--scale-factor', sc); tl.style.setProperty('--total-scale-factor', sc); }
    return s0;
  };
  const zoomCommit = () => {
    if (!PM || P.mode === 'scroll') return;
    clearTimeout(PM.zT);
    PM.zT = setTimeout(() => { if (!PM) return; if (PM.z < 1.03) { PM.z = 1; PM.tx = 0; PM.ty = 0; } const inn = curIn(); const cw = pdfPlace(PM.slots[1], PM.pg, PM.z); pdfDraw(inn, PM.pg, cw); }, 180);
  };
  const turn = (d, dx) => {   /* completa (o cancela) un arrastre: d = +1 siguiente, -1 anterior, 0 vuelve */
    const n = PM.pg + d;
    if (!d || n < 0 || n >= PM.n) { PM.trk.style.transition = 'transform .18s ease'; PM.trk.style.transform = 'translate3d(0,0,0)'; if (d > 0 && n >= PM.n) askFinish(); return; }
    PM.busy = true; hideDock(); ttsStopSafe();
    PM.trk.style.transition = 'transform .2s cubic-bezier(.4,0,.2,1)'; PM.trk.style.transform = `translate3d(${-d * 100}%,0,0)`;
    let done = false; const fin = () => { if (done) return; done = true; PM.trk.removeEventListener('transitionend', fin); PM.busy = false; if (PM) pdfSettle(n); };
    PM.trk.addEventListener('transitionend', fin); setTimeout(fin, 300);
  };
  const tapAt = (cx, cy, tg) => {
    if (hasSel()) return;
    if (performance.now() - openedAt < 500) return;
    if (menuEl.classList.contains('on')) { hideMenu(); return; }
    hideDock();
    const r = w.getBoundingClientRect(), x = (cx - r.left) / r.width, y = cy - r.top;
    if (P.mode === 'scroll') { toggleUi(); return; }
    if (x < 0.3) { pdfGo(-1); return; }
    if (x > 0.7) { pdfGo(1); return; }
    /* centro: un toque saca las barras; dos toques seguidos hacen zoom (el primero espera un instante) */
    const now = performance.now();
    if (lastTap && now - lastTap < 300 && lastTapXY && Math.hypot(cx - lastTapXY[0], cy - lastTapXY[1]) < 40) {
      clearTimeout(tapT); lastTap = 0; hideUi();
      if (PM.z > 1.05) { zoomTo(1, cx - r.left, y); PM.z = 1; PM.tx = 0; PM.ty = 0; pdfPlace(PM.slots[1], PM.pg, 1); }
      else zoomTo(2.5, cx - r.left, y);
      zoomCommit(); return;
    }
    lastTap = now; lastTapXY = [cx, cy];
    clearTimeout(tapT); tapT = setTimeout(() => { lastTap = 0; if (PM) toggleUi(); }, 260);
  };
  w.addEventListener('touchstart', e => {
    if (!PM) return;
    if (e.touches.length === 2) {
      const [cx, cy] = mid(e.touches);
      g = { pinch: true, d0: dist(e.touches), z0: P.mode === 'scroll' ? PM.zc : PM.z, cx, cy, r: 1 };
      if (P.mode === 'scroll') { PM.col.style.transformOrigin = `${cx + w.scrollLeft}px ${cy + w.scrollTop}px`; PM.pinchOrg = [w.scrollLeft + cx, w.scrollTop + cy]; }
      hideUi(); return;
    }
    if (e.touches.length !== 1) { g = null; return; }
    const t = e.touches[0], r = w.getBoundingClientRect();
    g = { x0: t.clientX, y0: t.clientY, t0: performance.now(), lx: t.clientX, lt: performance.now(), vx: 0, mode: null, sel: hasSel(), left: t.clientX - r.left < r.width * 0.22, tx0: PM.tx, ty0: PM.ty, bz: null, menu: menuEl.classList.contains('on') };
  }, { passive: true });
  w.addEventListener('touchmove', e => {
    if (!PM || !g) return;
    if (g.pinch) {
      if (e.touches.length !== 2) return;
      const r = dist(e.touches) / Math.max(1, g.d0), [cx, cy] = mid(e.touches);
      if (P.mode === 'scroll') { const nz = pdfCl(g.z0 * r, 1, 3); g.r = nz / g.z0; PM.col.style.transform = `scale(${g.r})`; }
      else { zoomTo(g.z0 * r, cx, cy); g.last = performance.now(); }
      return;
    }
    if (g.menu || e.touches.length !== 1) return;
    const t = e.touches[0], dx = t.clientX - g.x0, dy = t.clientY - g.y0, now = performance.now();
    g.vx = (t.clientX - g.lx) / Math.max(1, now - g.lt) * 0.6 + g.vx * 0.4; g.lx = t.clientX; g.lt = now;
    if (g.sel || hasSel()) { g.sel = true; return; }
    /* brillo: deslizar arriba/abajo por el borde izquierdo */
    if (P.mode !== 'scroll' && !g.mode && g.left && Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx) * 1.5) { g.bz = { v0: brightNow(), y0: t.clientY }; hideUi(); g.mode = 'bright'; }
    if (g.mode === 'bright') { setBright(Math.max(0.02, Math.min(1, g.bz.v0 - (t.clientY - g.bz.y0) / (w.clientHeight * 0.8))), true); return; }
    if (P.mode === 'scroll') { if (!g.mode && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) g.mode = 'move'; return; }
    if (PM.busy) return;
    if (!g.mode) {
      if (Math.abs(dx) < 7 && Math.abs(dy) < 7) return;
      const [cw, ch] = sizeNow(), canX = cw > pdfVw() + 1, canY = ch > pdfVh() + 1;
      if (canX) g.mode = 'pan'; else if (Math.abs(dx) > Math.abs(dy) * 1.2) g.mode = 'turn'; else if (canY) g.mode = 'pan'; else g.mode = 'none';
      if (g.mode === 'turn') { hideUi(); hideDock(); }
    }
    if (g.mode === 'pan') { const [cw] = sizeNow(); PM.tx = g.tx0 + (cw > pdfVw() + 1 ? dx : 0); PM.ty = g.ty0 + dy; applyPan(); hideUi(); }
    else if (g.mode === 'turn' && P.anim !== 'none') {
      const d = dx < 0 ? 1 : -1, n = PM.pg + d, edge = n < 0 || n >= PM.n;
      PM.trk.style.transition = 'none'; PM.trk.style.transform = `translate3d(${(edge ? dx * 0.3 : dx).toFixed(1)}px,0,0)`;
    }
  }, { passive: true });
  const finish = (e, cancel) => {
    if (!PM) return;
    const gg = g; 
    if (gg && gg.pinch) {
      if (e.touches && e.touches.length === 1) { g = { x0: e.touches[0].clientX, y0: e.touches[0].clientY, t0: performance.now(), lx: e.touches[0].clientX, lt: performance.now(), vx: 0, mode: 'move', sel: true, tx0: PM.tx, ty0: PM.ty, menu: false }; }
      else g = null;
      if (P.mode === 'scroll') {
        const r = gg.r || 1, nz = pdfCl(gg.z0 * r, 1, 3), [fx, fy] = PM.pinchOrg || [0, 0];
        const cxv = gg.cx, cyv = gg.cy;
        PM.col.style.transform = ''; PM.col.style.transformOrigin = '';
        if (Math.abs(nz - PM.zc) > 0.02) {
          const k = nz / PM.zc; PM.zc = nz < 1.04 ? 1 : nz;
          w.style.overflowX = PM.zc > 1.01 ? 'auto' : '';
          pdfScLayout(); PM.ph.forEach(ph => { ph.firstChild._want = 0; });
          w.scrollLeft = PM.zc > 1.01 ? fx * k - cxv : 0; w.scrollTop = fy * k - cyv;
          pdfScPaint(); pdfAfter(true);
        }
      } else zoomCommit();
      return;
    }
    if (!gg) return;
    g = null;
    if (gg.menu) { hideMenu(); tapDone = performance.now(); return; }
    if (gg.mode === 'bright') { savePrefs(); return; }
    const t = e.changedTouches && e.changedTouches[0]; if (!t) return;
    const dx = t.clientX - gg.x0, dy = t.clientY - gg.y0;
    if (gg.mode === 'turn' && !cancel) {
      const d = dx < 0 ? 1 : -1;
      if (P.anim === 'none') { if (Math.abs(dx) > 40) pdfGo(d); return; }
      const fast = Math.abs(gg.vx) > 0.22 && Math.abs(dx) > 8 && (gg.vx < 0) === (d > 0);
      turn(Math.abs(dx) > Math.min(pdfVw() * 0.1, 56) || fast ? d : 0, dx); return;
    }
    if (gg.mode === 'turn' && cancel) { turn(0, 0); return; }
    if (gg.mode) return;
    if (gg.sel) { tapDone = performance.now(); return; }
    if (!cancel && Math.abs(dx) < 12 && Math.abs(dy) < 12 && performance.now() - gg.t0 < 450) {
      if (e.target.closest && e.target.closest('[data-x]')) return;
      tapDone = performance.now(); tapAt(t.clientX, t.clientY, e.target);
    }
  };
  w.addEventListener('touchend', e => finish(e, false), { passive: true });
  w.addEventListener('touchcancel', e => finish(e, true), { passive: true });
  /* con ratón (pruebas en el ordenador): clic en los lados pasa página */
  w.addEventListener('click', e => {
    if (!PM || performance.now() - tapDone < 700 || e.pointerType === 'touch') return;
    if (e.target.closest && e.target.closest('[data-x]')) return;
    tapAt(e.clientX, e.clientY, e.target);
  });
  w.addEventListener('scroll', () => { if (PM) pdfScScroll(); }, { passive: true });
  /* barra de abajo: arrastrar el punto para saltar de página */
  let tp = null, dr = null;
  const at = e => { const r = trkEl.getBoundingClientRect(); return pdfCl((e.clientX - r.left) / Math.max(1, r.width), 0, 1); };
  const mv = f => { dr.f = f; pdfProgress(f); };
  const grab = e => { if (!tp) return; clearTimeout(tp.tm); tp = null; dr = { f: 0 }; mv(at(e)); };
  trkEl.addEventListener('pointerdown', e => {
    if (!PM || !el.classList.contains('ui')) return;
    trkW = trkEl.clientWidth || trkW;
    try { trkEl.setPointerCapture(e.pointerId); } catch (x) {}
    tp = { x: e.clientX, e, tm: setTimeout(() => { if (tp) grab(tp.e); }, 230) }; e.preventDefault();
  });
  trkEl.addEventListener('pointermove', e => { if (!PM) return; if (tp) { tp.e = e; if (Math.abs(e.clientX - tp.x) > 8) grab(e); return; } if (dr) mv(at(e)); });
  const end = e => {
    if (!PM) return;
    if (tp) { clearTimeout(tp.tm); tp = null; return; }
    if (!dr) return;
    const f = dr.f; dr = null;
    if (e.type === 'pointercancel') { pdfProgress(); return; }
    pdfGoPage(f * Math.max(1, PM.n - 1), 0); pdfProgress();
  };
  trkEl.addEventListener('pointerup', end); trkEl.addEventListener('pointercancel', end);
}
/* texto seleccionado en la página: barra con diccionario, traducir y copiar */
function pdfSelection() {
  if (!PM) return;
  const s = getSelection(), txt = s && !s.isCollapsed ? s.toString().replace(/\s+/g, ' ').trim() : '';
  const inside = !!(s && s.anchorNode && s.anchorNode.parentElement && s.anchorNode.parentElement.closest('.textLayer'));
  if (txt && inside) {
    selInfo = { q: txt, raw: txt, k: -1, s: 0, e: 0 };
    const one = !/\s/.test(txt);
    dock(`${one ? `<button type="button" class="lx-dbtn" data-x="dict">${esc(T('dict'))}</button>` : ''}
      <button type="button" class="lx-dbtn" data-x="tr">${esc(T('tr'))}</button>
      <button type="button" class="lx-dbtn" data-x="copy">${esc(T('copy'))}</button>`);
  } else if (selInfo && !txt) { selInfo = null; if (dockEl.classList.contains('on') && !tts) dockEl.classList.remove('on'); }
}

/* ---- ajustes del PDF: solo salen los que valen para un PDF ---- */
function pdfSetPanel() {
  const seg = (name, opts, val) => `<div class="lx-seg">${opts.map(([v, lb]) =>
    `<button type="button" data-set="${name}" data-v="${v}" aria-pressed="${String(val) === String(v)}">${esc(lb)}</button>`).join('')}</div>`;
  const pg = P.mode !== 'scroll';
  panel(`<div class="lx-phead"><button type="button" class="lx-ico" data-x="pclose">${I.back}</button><b>${esc(t('lxAa'))}</b></div>
    <div class="lx-set">
      <div class="lx-row"><span>${esc(T('schT'))}</span>${seg('sch',[['off',T('schOff')],['sys',T('schSys')],['time',T('schTime')]],P.sch)}</div>
      <div id="lxSchBox"${P.sch === 'off' ? ' hidden' : ''}>
        <div class="lx-row" id="lxSchTm"${P.sch === 'time' ? '' : ' hidden'}><span>${esc(T('schFrom'))}</span><div class="lx-tm"><input type="time" id="lxSchA" value="${esc(P.schA)}"><i>→</i><input type="time" id="lxSchB" value="${esc(P.schB)}"></div></div>
        <div class="lx-row"><span>${esc(T('schDayT'))}</span><div class="lx-th">
          ${[['light','#fdfcfa','#22202b'],['sepia','#f3e9d6','#3b3222']].map(([v,bg,fg])=>`<button type="button" data-set="schDay" data-v="${v}" aria-pressed="${(P.schDay||'light')===v}" style="background:${bg};color:${fg}">Aa</button>`).join('')}
        </div></div>
        <div class="lx-row"><span>${esc(T('schNight'))}</span><div class="lx-th">
          ${[['dark','#20202a','#ddd9e4'],['amoled','#000','#cfcbd6'],['sepia','#f3e9d6','#3b3222']].map(([v,bg,fg])=>`<button type="button" data-set="schTh" data-v="${v}" aria-pressed="${P.schTh===v}" style="background:${bg};color:${fg}">Aa</button>`).join('')}
        </div></div>
        <div class="lx-row"><span>${esc(T('schBr'))}</span>${rng('lxSchBr','lxSchBrV',0,100,5,`${P.schBr}`,`${P.schBr > 0 ? P.schBr + '%' : esc(T('schNoBr'))}`)}</div>
        <p class="lx-note" style="margin:2px 0 6px">${esc(T('schHint'))}</p>
      </div>
      <div class="lx-row"><span>${esc(t('lxTheme'))}</span><div class="lx-th">
        ${[['light','#fdfcfa','#22202b'],['sepia','#f3e9d6','#3b3222'],['dark','#20202a','#ddd9e4'],['amoled','#000','#cfcbd6']].map(([v,bg,fg])=>`<button type="button" data-set="theme" data-v="${v}" aria-pressed="${P.theme===v}" style="background:${bg};color:${fg}">Aa</button>`).join('')}
      </div></div>
      <div class="lx-row"><span>${esc(T('pdfInv'))}</span>${seg('pinv',[['on',T('pdfOn')],['off',T('pdfOff')]],P.pinv === 'off' ? 'off' : 'on')}</div>
      <p class="lx-note" style="margin:-2px 0 6px">${esc(T('pdfInvHint'))}</p>
      <div class="lx-row"><span>${esc(T('bright'))}</span>${rng('lxBrR','lxBrV',2,100,1,`${Math.round((P.bright != null ? P.bright : (curBright != null ? curBright : 0.5)) * 100)}`,`${P.bright == null ? esc(T('brAuto')) : Math.round(P.bright * 100) + '%'}`)}</div>
      <div class="lx-row"><span>${esc(T('lxSbar'))}</span>${seg('sbar',[['hide',T('sbHide')],['show',T('sbShow')]],P.sbar)}</div>
      <div class="lx-row"><span>${esc(T('lxMode'))}</span>${seg('mode',[['page',T('lxModePage')],['scroll',T('lxModeScroll')]],P.mode)}</div>
      <div class="lx-row" id="lxFitRow"${pg ? '' : ' hidden'}><span>${esc(T('pdfFit'))}</span>${seg('pfit',[['page',T('pdfFitPage')],['width',T('pdfFitWidth')]],P.pfit === 'width' ? 'width' : 'page')}</div>
      <div class="lx-row" id="lxAnimRow"${pg ? '' : ' hidden'}><span>${esc(t('lxAnim'))}</span>${seg('anim',[['slide',t('lxAnimSlide')],['none',t('lxAnimNone')]],P.anim === 'none' ? 'none' : 'slide')}</div>
      <p class="lx-note" style="margin:2px 0 6px">${esc(T('pdfZoomHint'))}</p>
    </div>`);
  const sa = $('#lxSchA', el), sb = $('#lxSchB', el), sbr = $('#lxSchBr', el);
  [[sa, 'schA'], [sb, 'schB']].forEach(([inp, k]) => inp && inp.addEventListener('change', () => { if (/^\d{1,2}:\d{2}$/.test(inp.value)) { P[k] = inp.value; savePrefs(); schTick(true); } }));
  if (sbr) {
    sbr.addEventListener('input', () => { P.schBr = +sbr.value; $('#lxSchBrV', el).textContent = P.schBr > 0 ? P.schBr + '%' : T('schNoBr'); });
    sbr.addEventListener('change', () => { savePrefs(); if (P.schS === 'night') schTick(true); });
  }
  const br = $('#lxBrR', el);
  if (br) { br.addEventListener('input', () => { setBright(br.value / 100); $('#lxBrV', el).textContent = br.value + '%'; }); br.addEventListener('change', savePrefs); }
}
function pdfSetClick(s) {
  const k = s.dataset.set, v = s.dataset.v, chg = P[k] !== v;
  P[k] = v; savePrefs();
  s.parentElement.querySelectorAll('[data-set]').forEach(b2 => b2.setAttribute('aria-pressed', String(b2.dataset.v === v)));
  if (k === 'mode') {
    const f = PM.pg + (PM.fr || 0); PM.fr = 0; PM.pg = pdfCl(Math.round(f), 0, PM.n - 1);   /* redondeo: es el mismo que usa el contador ("34 de 40"), así no cae en la página anterior */
    const ar = $('#lxAnimRow', el), fr = $('#lxFitRow', el); if (ar) ar.hidden = P.mode !== 'page'; if (fr) fr.hidden = P.mode !== 'page';
    applyPrefs(); pdfRelayout(false); return;
  }
  if (k === 'pfit' && chg) { PM.z = 1; PM.tx = 0; PM.ty = 0; pdfFill(true); return; }
  if (k === 'theme' && chg && P.fg) P.fg = '';
  applyPrefs();
  if (k === 'sbar') { sbHide = null; sbSync(); }
  if (k === 'sch') { const bx = $('#lxSchBox', el); if (bx) bx.hidden = P.sch === 'off'; const tm = $('#lxSchTm', el); if (tm) tm.hidden = P.sch !== 'time'; schTick(true); }
  if (k === 'schTh' || k === 'schDay') schTick(true);
}
/* ---- índice, marcadores e "ir a la página" ---- */
async function pdfLoadToc() {
  const m = PM;
  try {
    const out = await m.doc.getOutline();
    if (PM !== m) return;
    const flat = [];
    (function walk(list, d) { (list || []).forEach(it => { if (flat.length > 1500) return; flat.push({ title: String(it.title || '').replace(/\s+/g, ' ').trim() || '…', d: Math.min(d, 3), dest: it.dest, pg: null }); walk(it.items, d + 1); }); })(out, 0);
    m.toc = flat;
    /* se averigua la página de cada entrada poco a poco (sin bloquear la lectura) */
    for (let k = 0; k < flat.length; k++) {
      if (PM !== m) return;
      if (flat[k].pg == null) { try { flat[k].pg = await pdfDestPage(flat[k].dest); } catch (e) { flat[k].pg = -1; } }
      if (k % 25 === 24) await new Promise(r => setTimeout(r, 0));
      if (k === 60 || k === flat.length - 1) pdfTocSegs();
    }
    pdfTocSegs();
  } catch (e) { if (PM === m) m.toc = []; }
}
function pdfTocSegs() {
  const m = PM; if (!m || !m.toc) return;
  const d0 = Math.min(...m.toc.map(x => x.d)), top = m.toc.filter(x => x.d === d0 && x.pg >= 0).map(x => x.pg);
  let st = [...new Set(top)].sort((a, z) => a - z);
  if (!st.length || st[0] > 0) st.unshift(0);
  if (st.length > 60) { const k = Math.ceil(st.length / 60); st = st.filter((_, i) => i % k === 0); }
  m.segStart = st; pdfProgress();
}
async function pdfDestPage(dest) {
  const doc = PM.doc;
  let d = dest; if (typeof d === 'string') d = await doc.getDestination(d);
  if (!Array.isArray(d) || !d.length) return -1;
  const r = d[0];
  if (r && typeof r === 'object') return await doc.getPageIndex(r);
  return Number.isInteger(r) ? r : -1;
}
let pdfTab = 'ch';
function pdfTocPanel(tab) {
  pdfTab = tab || pdfTab;
  const b = curBook(), marks = ((b && b.marks) || []).filter(m => m.pdf).sort((a, z) => a.i - z.i);
  let body;
  if (pdfTab === 'ch') {
    const tc = PM.toc;
    const cur = tc ? tc.reduce((c, x, k) => (x.pg >= 0 && x.pg <= PM.pg ? k : c), -1) : -1;
    body = `<div class="lx-sbox"><input id="lxPgIn" type="number" inputmode="numeric" min="1" max="${PM.n}" placeholder="${esc(T('pdfGoPh', PM.n))}"></div>`
      + (tc == null ? `<p class="lx-note">${esc(t('lxSearching'))}</p>`
        : tc.length ? tc.map((x, k) => `<div class="lx-irow lx-lv${x.d}"><button type="button" class="lx-item lx-tl ${k === cur ? 'cur' : ''}" data-pgk="${k}"><span class="lx-tlt">${esc(x.title)}</span>${x.pg >= 0 ? `<span class="lx-tpg">${x.pg + 1}</span>` : ''}</button></div>`).join('')
        : `<p class="lx-note">${esc(T('pdfNoToc'))}</p>`);
  } else {
    body = marks.length ? marks.map(m => `<div class="lx-irow"><button type="button" class="lx-item" data-pgi="${m.i}">${esc(T('pdfPage', m.i + 1))}<small>${esc(when(m.ts))}</small></button><button type="button" class="lx-ico" data-pdel="${m.id}" aria-label="${esc(T('del'))}">${I.x}</button></div>`).join('')
      : `<p class="lx-note">${esc(T('noMarks'))}</p>`;
  }
  const tab2 = (k, lb, n) => `<button type="button" data-ptab="${k}" aria-pressed="${pdfTab === k}">${esc(lb)}${n ? ` <small>${n}</small>` : ''}</button>`;
  panel(`<div class="lx-phead"><button type="button" class="lx-ico" data-x="pclose">${I.back}</button><b>${esc(t('lxToc'))}</b></div>
    <div class="lx-tabs">${tab2('ch', T('pdfTabToc'))}${tab2('bm', T('tabMarks'), marks.length)}</div>
    <div class="lx-plist">${body}</div>`);
  if (pdfTab === 'ch') {
    const c = panelEl.querySelector('.lx-item.cur'), l = panelEl.querySelector('.lx-plist');
    if (c && l) { const cr = c.getBoundingClientRect(), lr = l.getBoundingClientRect(); l.scrollTop += cr.top - lr.top - (l.clientHeight - cr.height) / 2; }
    const inp = $('#lxPgIn', el);
    if (inp) inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); const n = parseInt(inp.value, 10); if (n >= 1) { uiWas = false; closePanel(); pdfGoPage(Math.min(n, PM.n) - 1, 0); } }   /* pasado de rango: va a la última */ });
  }
}
/* ---- buscar en el texto del PDF (no sirve en PDFs escaneados: no traen texto) ---- */
async function pdfPageText(i) {
  const m = PM;
  if (m.text.has(i)) return m.text.get(i);
  const p = await pdfPage(i), c = await p.getTextContent();
  let s = ''; c.items.forEach(it => { s += (it.str || '') + (it.hasEOL ? ' ' : ' '); });
  s = s.replace(/\s+/g, ' ').trim();
  if (PM === m) { m.text.set(i, s); if (m.text.size > 400) m.text.delete(m.text.keys().next().value); }
  return s;
}
function pdfFindPanel() {
  panel(`<div class="lx-phead"><button type="button" class="lx-ico" data-x="pclose">${I.back}</button><b>${esc(t('lxFind'))}</b></div>
    <div class="lx-sbox"><input id="lxQ" type="search" autocomplete="off" placeholder="${esc(t('lxFindPh'))}"></div>
    <div class="lx-plist" id="lxR"><p class="lx-note">${esc(t('lxFindHint'))}</p></div>`);
  panelKind = 'find';
  const q = $('#lxQ', el);
  if (PM.lastQ) q.value = PM.lastQ;
  q.focus();
  let tm = null;
  q.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => pdfSearch(q.value.trim()), 350); });
  q.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(tm); pdfSearch(q.value.trim()); } });
}
async function pdfSearch(q) {
  const box = $('#lxR', el), m = PM; if (!box || !m) return;
  const tok = m.sTok = (m.sTok || 0) + 1;
  m.lastQ = q;
  if (q.length < 2) { box.innerHTML = `<p class="lx-note">${esc(t('lxFindHint'))}</p>`; return; }
  box.innerHTML = `<p class="lx-note">${esc(t('lxSearching'))}</p>`;
  const nq = norm(q); let html = '', found = 0, any = false;
  for (let i = 0; i < m.n; i++) {
    if (PM !== m || m.sTok !== tok || !el.classList.contains('on')) return;
    let tx = ''; try { tx = await pdfPageText(i); } catch (e) { continue; }
    const nt = norm(tx); let at = nt.indexOf(nq), hits = 0;
    /* norm() puede cambiar el largo del texto: el trozo mostrado se toma por posición aproximada */
    while (at >= 0 && hits < 3 && found < 300) {
      const ratio = tx.length / Math.max(1, nt.length), a = Math.max(0, Math.round(at * ratio) - 28), z = Math.min(tx.length, Math.round((at + nq.length) * ratio) + 48);
      const sn = (a > 0 ? '…' : '') + tx.slice(a, z) + (z < tx.length ? '…' : '');
      html += `<button type="button" class="lx-item" data-pgi="${i}" data-hq="${esc(q)}">${esc(sn)}<small>${esc(T('pdfPage', i + 1))}</small></button>`;
      found++; hits++; any = true; at = nt.indexOf(nq, at + nq.length);
    }
    if (found >= 300) break;
    if (i % 5 === 4 || i === m.n - 1) { const bx = $('#lxR', el); if (bx && m.sTok === tok) bx.innerHTML = html || `<p class="lx-note">${esc(t('lxSearching'))}</p>`; await new Promise(r => setTimeout(r, 0)); }
  }
  const bx = $('#lxR', el);
  if (bx && m.sTok === tok) bx.innerHTML = any ? html : `<p class="lx-note">${esc(T('pdfNoText'))}</p>`;
}
/* ---- menú de los tres puntos y "acerca de" ---- */
function pdfMenu() {
  const m = menuEl;
  if (m.classList.contains('on')) return hideMenu();
  m.innerHTML = [['widget', T('addWidget')], ['mark', 0], ['share', T('share')], ['about', T('about')]]
    .map(([a, lb]) => a === 'mark' ? `<button type="button" class="lx-mk" data-x="m-mark"><span>${esc(T('markAs'))}</span>${I.chev}</button>` : `<button type="button" data-x="m-${a}">${esc(lb)}</button>`).join('');
  m.classList.add('on');
}
async function pdfAbout() {
  const b = curBook(), ref = b && b.file;
  let info = {}; try { info = ((await PM.doc.getMetadata()).info) || {}; } catch (e) {}
  const fd = s => { const m = /D:(\d{4})(\d{2})?(\d{2})?/.exec(s || ''); return m ? [m[1], m[2], m[3]].filter(Boolean).join('-') : ''; };
  const rows = [['aTitle', info.Title], ['aAuthor', info.Author], ['aPub', info.Producer || info.Creator], ['aDate', fd(info.CreationDate)], ['aSubj', /unspecified/i.test(info.Subject || '') ? '' : info.Subject], ['aCh', String(PM.n)], ['aFile', ref && ref.name], ['aSize', PM.size ? fsize(PM.size) : '']].filter(r => r[1]);
  panel(`<div class="lx-phead"><button type="button" class="lx-ico" data-x="pclose">${I.back}</button><b>${esc(T('about'))}</b></div>
    <div class="lx-plist lx-about">${rows.map(([k, v]) => `<div class="lx-kv"><small>${esc(k === 'aCh' ? T('pdfPages') : T(k))}</small><div>${esc(v)}</div></div>`).join('')}</div>`);
}
/* ---- clics: primero lo propio del PDF; lo que no aplica a un PDF se ignora ---- */
function pdfTapHook(e) {
  const rb = e.target.closest('[data-rs]'); if (rb) return false;         /* botones de los deslizadores: los resuelve el lector */
  const s = e.target.closest('[data-set]'); if (s) { pdfSetClick(s); return true; }
  const tb = e.target.closest('[data-ptab]'); if (tb) { pdfTocPanel(tb.dataset.ptab); return true; }
  const tk = e.target.closest('[data-pgk]');
  if (tk) { const it = PM.toc && PM.toc[+tk.dataset.pgk]; if (!it) return true; (async () => { let p = it.pg; if (p == null || p < 0) { try { p = await pdfDestPage(it.dest); } catch (x) { p = -1; } } if (p >= 0) { uiWas = false; closePanel(); pdfGoPage(p, 0); } })(); return true; }
  const gi = e.target.closest('[data-pgi]');
  if (gi) { uiWas = false; closePanel(); const i = +gi.dataset.pgi; if (gi.dataset.hq) { PM.hlq = norm(gi.dataset.hq); PM.hlPg = i; } pdfGoPage(i, 0); if (gi.dataset.hq) setTimeout(() => { PM && PM.root.querySelectorAll('.textLayer').forEach(pdfHits); }, 700); return true; }
  const pd = e.target.closest('[data-pdel]');
  if (pd) { const b = curBook(); b.marks = (b.marks || []).filter(m => m.id !== pd.dataset.pdel); if (!b.marks.length) delete b.marks; try { save(); } catch (x) {} lastBm = null; pdfBmPaint(); pdfTocPanel('bm'); return true; }
  const x = e.target.closest('[data-x]'); if (!x) return false;
  const a = x.dataset.x;
  if (a !== 'more') hideMenu();
  if (a.slice(0, 3) === 'mk-') return false;      /* marcar como leído/leyendo: igual que en un epub */
  switch (a) {
    case 'toc': pdfTocPanel('ch'); return true;
    case 'find': pdfFindPanel(); return true;
    case 'set': pdfSetPanel(); return true;
    case 'bm': pdfToggleBm(); return true;
    case 'more': pdfMenu(); return true;
    case 'prev': pdfGo(-1); return true;
    case 'next': pdfGo(1); return true;
    case 'm-about': hideMenu(); pdfAbout(); return true;
    case 'close': case 'pclose': case 'm-mark': case 'm-widget': case 'm-share': case 'orient': case 'dict': case 'tr': case 'copy': case 'relink':
    case 'dockx': case 'rdyes': case 'rdno': case 'finyes': case 'finx': case 'wayok': case 'waynext': case 'tpause': return false;
  }
  return true;
}
/* ---- abrir y cerrar ---- */
async function pdfOpen(b, p0) {
  let R;

  try { R = await pdfOpenDoc(b); } catch (e) { loadErr(e); return; }

  if (cur !== b.id || !el.classList.contains('on')) { try { R.doc.destroy(); } catch (e) {} return; }
  PM = { L: R.L, doc: R.doc, n: R.doc.numPages, size: R.size, pg: 0, fr: 0, z: 1, zc: 1, tx: 0, ty: 0, pages: new Map(), sz: [], text: new Map(), toc: null, segStart: [0], def: [595, 842], hlq: '', bid: b.id };
  szLoad(PM);
  bk = null; lastBm = null;
  try { const p = await pdfPage(0); const v = p.getViewport({ scale: 1 }); PM.def = [v.width, v.height]; } catch (e) { if (!PM) return; }
  if (!PM) return;
  moveEl.hidden = true; el.classList.add('lxp-on');
  const r = document.createElement('div'); r.className = 'lxp'; wrapEl.appendChild(r); PM.root = r;
  if (!wrapEl._pdfWired) { wrapEl._pdfWired = true; pdfWire(); }
  applyPrefs();
  P.pfit = P.pfit === 'width' ? 'width' : 'page';
  loadDone();
  const i0 = pdfCl(p0 && typeof p0.i === 'number' ? p0.i : 0, 0, PM.n - 1);
  PM.pg = i0; PM.fr = p0 && p0.p > 0 && p0.p < 1 ? p0.p : 0;
  pdfRelayout(true);
  if (P.mode === 'scroll') pdfScTo(i0, PM.fr);
  chapEl.textContent = '';
  openedAt = performance.now(); rtLast = Date.now();
  startBright();
  setTimeout(() => askReading(b.id), 1800);
  pdfLoadToc();
}
function pdfDrop() {
  const m = PM; if (!m) return;
  PM = null;
  try { clearTimeout(m.zT); } catch (e) {}
  try { szSave(m); } catch (e) {}
  try { if (m.root) m.root.remove(); } catch (e) {}
  try { m.pages.forEach(p => { try { p.cleanup(); } catch (x) {} }); m.doc.destroy(); } catch (e) {}
  if (moveEl) moveEl.hidden = false;
  if (el) el.classList.remove('lxp-on');
  if (wrapEl) { wrapEl.style.overflowX = ''; wrapEl.style.touchAction = ''; }
  lastBm = null;
}

/* ---------- entrada pública ---------- */
async function open(b) {
  /* ajustes globales: tomar la copia más reciente (local o nativa) para que valgan en todos los libros */
  try { const L = JSON.parse(localStorage.getItem(CK) || 'null'); if (L && (L._t || 0) > (P._t || 0)) Object.assign(P, DEF, L); } catch (e) {}
  /* la copia nativa se consulta mientras carga el libro (no retrasa la apertura); si era más nueva, se aplica antes de pintar */
  const prefsP = prefsSync().catch(() => false);
  const mk = n => { try { performance.mark('lx:' + n); } catch (e) {} };
  mk('open');
  if (!el) build();
  if (PM) pdfDrop();
  cur = b.id; openedAt = performance.now();
  const p0 = b.pos && typeof b.pos.i === 'number' ? b.pos : { i: 0, p: 0 };
  ver = p0.v === 1 && b.file2 ? 1 : 0;
  bks = [null, null]; selInfo = null; hlEdit = null; finAsked = false; lastSwap = null; alP = null; alFor = ''; sr = null; srAway = false; srOrig = null; lastS = null; srPaint();
  applyPrefs(); schTick(); clearInterval(schT); schT = setInterval(() => { if (el && el.classList.contains('on') && !document.hidden) schTick(); }, 30000);
  titleEl.textContent = b.title || ''; authEl.textContent = b.author || ''; chapEl.textContent = '';
  colEl.innerHTML = '';
  loadShow();
  el.classList.add('on');
  sbHide = null; sbWatch(); sbSync();
  lockPage(true);
  document.addEventListener('keydown', onKey);
  if (isPdfBook(b)) { ver = 0; prefsP.then(ch => { if (ch && cur === b.id) { try { applyPrefs(); } catch (e) {} } }); return pdfOpen(b, p0); }
  try { const src = await bookSrc(ver ? b.file2 : b.file); mk('src'); bks[ver] = await openEpub(src); mk('epub'); bk = bks[ver]; }
  catch (e) {
    if (ver === 1) { ver = 0; try { bks[0] = await openEpub(await bookSrc(b.file)); bk = bks[0]; } catch (e2) { loadErr(e2); return; } }
    else { loadErr(e); return; }
  }
  /* posiciones guardadas antes de partir los archivos grandes del libro: se pasan a su trozo */
  try { if (await migrateRecs(b, bk, ver)) { try { save(); } catch (e) {} } } catch (e) {}
  const p1 = b.pos && typeof b.pos.i === 'number' && verOf(b.pos) === ver ? b.pos : p0;
  if (p1 !== p0) Object.assign(p0, { i: p1.i, p: p1.p, o: p1.o });
  try { if (await prefsP) applyPrefs(); } catch (e) {}
  mk('pre');
  /* si algo falla al pintar, el aviso sale DENTRO del lector (con el motivo), no en una pantalla en blanco */
  try {
    paintLang();
    const sameVer = (p0.v === 1 ? 1 : 0) === ver;
    await show(Math.min(p0.i, bk.spine.length - 1), { pct: p0.p || 0, off: sameVer && typeof p0.o === 'number' ? p0.o : null, noSkip: p0.i > 0 || p0.p > 0 || !!p0.o });
  } catch (e) { busy = false; loadErr(e); return; }
  mk('shown');
  loadDone();
  openedAt = performance.now(); rtLast = Date.now();
  startBright();
  setTimeout(() => askReading(b.id), 1800);
  setTimeout(labelVers, 1200);
  setTimeout(() => { if (bk) markJunk(bk); }, 900);
  /* la tabla de equivalencias entre versiones se prepara sola al rato, para que el primer cambio sea al instante */
  const bid = b.id;
  setTimeout(() => { const cb = curBook(); if (cb && cb.file2 && cur === bid && el && el.classList.contains('on')) getAlign().catch(() => {}); }, 6000);
}

/* guardar ya (la app se va a segundo plano o la quitan de recientes) */
function saveNow() { if (el && el.classList.contains('on') && (bk || PM)) { clearTimeout(posT); rtMark(true); if (PM) { pdfWritePos(); szSave(PM); } else writePos(); } }
window.__LECTOR__ = { open, close, back, save: saveNow, isOpen: () => !!(el && el.classList.contains('on')) };
if (window.__LXTEST__) window.__LXTEST__.lx = { rtT: { mark: rtMark, set: v => { rtLast = v; }, get: () => rtLast }, where: () => alWhere, getAlign, alPos, herePos, paraMap, refineSel, isoOf, webTr, twinsDbg: () => { const ims = imgsOf(colEl); const o = []; for (let i = 0; i + 1 < ims.length; i++) { const a = ims[i], b = ims[i + 1]; const sa = aSig(a), sb = aSig(b); o.push({ aw: a.naturalWidth, bw: b.naturalWidth, txt: textBetween(a, b), ra: +(a.naturalWidth / a.naturalHeight).toFixed(2), rb: +(b.naturalWidth / b.naturalHeight).toFixed(2), sa: !!sa, sb: !!sb, c: sa && sb ? +aCorr(sa, sb).toFixed(3) : -9 }); } return o; }, pcDbg: () => { const c = pageCol(page); if (!c) return 'null'; const box = moveEl.cloneNode(false); box.removeAttribute('id'); box.style.cssText = 'position:absolute;inset:0;overflow:hidden;contain:paint;visibility:hidden'; box.appendChild(c); moveEl.after(box); c.style.transform = slX(-page * wrapEl.clientWidth); const W = wrapEl.clientWidth; const texts = root => { const out = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (n.nodeValue.trim()) out.push(n); return out; }; const A = []; for (let i = c._lx.a; i <= c._lx.z; i++) A.push(...texts(colEl.children[i])); const B = []; [...c.children].slice(1).forEach(k => B.push(...texts(k))); const ca = colEl.getBoundingClientRect(), cb = c.getBoundingClientRect(); const bx = (n, cc) => { const rg = document.createRange(); rg.selectNodeContents(n); return [...rg.getClientRects()].filter(r => r.width).map(r => [Math.round(r.left - cc.left), Math.round(r.top - cc.top), pageOfRect(r, cc, W)]); }; const out = { lx: c._lx, page, A: A.length, B: B.length, sp: c.firstChild.style.height, first: [bx(A[0], ca), bx(B[0], cb)], mid: [bx(A[A.length >> 1], ca), bx(B[B.length >> 1], cb)], ok: pageColOk(c, page) }; box.remove(); return out; }, askReading, anc: f => { const a = anchorEl(f); const sel = '[data-lxid="' + CSS.escape(f) + '"]'; return { found: !!a, sel, q: !!colEl.querySelector(sel), pg: anchorPage(a), page, pages }; }, dbg: () => ({ o: anchorOff(), p: pageOfOff(anchorOff()), page, cur: curOff }), state: () => ({ ver, si, page, pages, busy, curling }) };
})();
