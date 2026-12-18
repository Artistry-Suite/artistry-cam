/* Artistry Cam — app UI */
(function () {
  "use strict";
  var APP_VERSION = "v1.14 (preview)";
  var SETTINGS_KEY = "ac-settings";
  var DRIVE_KEY = "ac-drive";
  var SUITE_CONN_KEY = "artistry-suite-connection"; // shared with Estimates, Route, Site Plan, Launchpad
  var PROJECTS_KEY = "ac-projects";
  var CLIENTS_KEY = "ac-clients";
  var MAX_SIDE = 2000, JPEG_Q = 0.8;
  var S = window.CamStore, D = window.CamDrive;
  var AREAS = D.AREAS;

  var $ = function (id) { return document.getElementById(id); };
  function escapeHtml(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function readJson(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } }
  function writeJson(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }

  var settings = readJson(SETTINGS_KEY, {}) || {};
  if (typeof settings !== "object") settings = {};
  if (settings.lang !== "es") settings.lang = "en";
  if (settings.theme !== "light") settings.theme = "dark";
  function saveSettings() { writeJson(SETTINGS_KEY, settings); }
  function sharedConn() { var c = readJson(SUITE_CONN_KEY, null); return c && typeof c === "object" ? { url: c.url || "", key: c.key || "" } : { url: "", key: "" }; }
  function driveConn() { var d = readJson(DRIVE_KEY, {}) || {}; return { url: d.url || "", key: d.key || sharedConn().key }; }
  /* ---------------- language + theme (same settings and look as Estimates / Templates) ---------------- */
  var UI = {
    en: {
      home: "Home", hub: "Hub", muteAria: "Mute sounds", unmuteAria: "Turn sounds on",
      syncSynced: "Synced",
      syncSyncing: "Syncing",
      syncUnsaved: "Unsaved",
      syncError: "Not synced",
      unsavedN: "{n} unsaved",
      unsavedTag: "UNSAVED",
      unsavedTitle: "Unsaved: review it, then tap Save & upload",
      reviewN: "Review ({n})",
      reviewToast: "{n} new photos ready to review. They upload when you tap Save & upload.",
      saveUploadN: "Save & upload ({n})", saveUpload: "Save & upload",
      reviewHint: "{n} unsaved. Rotate, zoom or mark up, then tap Save & upload.",
      savedUploading: "Saved · uploading {n}…",
      savedOffline: "Saved · {n} will upload when you are online",
      savedNoDrive: "Saved · {n} waiting: connect Google Drive in Settings to upload",
      rotatedLocal: "Rotated",
      leaveUnsaved: "You have {n} unsaved photos in this project. They stay on this phone, but they are not in Google Drive until you tap Save & upload. Leave anyway?",
      leave: "Leave",
      markup: "Mark up",
      revertMarkup: "Revert markup",
      deletePhoto: "Delete photo",
      undo: "Undo",
      clear: "Clear",
      done: "Done",
      add: "Add",
      discard: "Discard",
      toolPen: "Pen",
      toolArrow: "Arrow",
      toolText: "Text",
      textPh: "Type a label",
      thin: "Thin",
      medium: "Medium",
      thick: "Thick",
      color_red: "Red",
      color_yellow: "Yellow",
      color_white: "White",
      color_black: "Black",
      color_gold: "Gold",
      color_green: "Green", color_blue: "Blue",
      markupHint: "One finger draws. Drag text or an arrow to move it. Two fingers on a text label turn and resize it; elsewhere they zoom the photo.",
      discardMarkup: "Discard this markup?",
      markupSavedLocal: "Markup saved on this phone",
      markupSavedDrive: "Markup saved to Google Drive",
      markupFail: "Could not save the markup: {err}",
      markupOffline: "Connect to the internet to mark up a photo that is already in Google Drive",
      confirmRevert: "Remove the markup and go back to the photo as it was?",
      revert: "Revert",
      reverted: "Markup removed",
      confirmDeletePhoto: "Delete this unsaved photo from this project? It was never uploaded to Google Drive.",
      photoDeleted: "Photo deleted",
      camHintNew: "Tap the shutter once per photo, 10 to 15 is plenty. Photos never go to your phone's gallery. They stay in the app so you can review, rotate and mark them up, and upload to Google Drive only when you tap Save & upload.",
      newPhotos: "New Photos", projects: "Projects", settings: "Settings",
      client: "Client", pickClient: "Pick client from list", pickSearchPh: "Search by name or street", close: "Close",
      clientName: "Client Name", clientPh: "e.g. John Smith", street: "Street", streetPh: "e.g. 123 Green Ave",
      streetHint: "Number and street only. Each job gets its own Drive folder: Client - Street - Area - date.",
      area: "Area", openCamera: "Open Camera",
      camHint: "Tap the shutter once per photo, 10 to 15 is plenty. Photos never go to your phone's gallery. They stay in the app so you can review, rotate and mark them up, and upload to Google Drive only when you tap Save & upload.",
      morePhotos: "Take More Photos", exportTitle: "Export", format: "Format", exportBtn: "Create & Share", share: "Share", download: "Download",
      saveTitle: "Save", saveProject: "Save Project", deleteProject: "Delete Project",
      deleteHint: "Moves the project's Drive folder to Google Drive's Trash (kept 30 days), then removes it here.",
      refreshDrive: "Refresh from Google Drive",
      driveTitle: "Google Drive connection", driveUrl: "Drive script URL", driveKey: "Private key (leave empty to use the client list key)", driveKeyPh: "Same key as the client list",
      saveTest: "Save & Test connection", uploadNow: "Upload now",
      sheetTitle: "Client list connection", sheetD: "Lets you pick clients from your Artistry Suite Data sheet. Shared with other Artistry apps on this device.",
      sheetUrl: "Connection URL", sheetKey: "Private key", sheetKeyPh: "Paste your key", save: "Save",
      language: "Language", languageD: "Changes the app's buttons and menus.",
      appearance: "Appearance", dark: "Dark", light: "Light", sound: "Sound", on: "On", off: "Off",
      back: "Back", takePhoto: "Take photo", ok: "OK", cancel: "Cancel", delete: "Delete", startNew: "Start a New Project",
      working: "Working…", updateReady: "New version ready, tap to refresh",
      a_Patio: "Patio", "a_Pool Deck": "Pool Deck", a_Walkway: "Walkway", a_Driveway: "Driveway", a_Extension: "Extension", f_Driveway: "Driveways", "f_Pool Deck": "Pool Decks", f_Walkway: "Walkways", f_Patio: "Patios", f_Extension: "Extensions", f_Other: "Other", noProjectsIn: "No saved projects in {name} yet.", projectMenu: "Project menu", menuOpen: "Open", exportPdf: "Export PDF", exportJpeg: "Export JPEG",
      noArea: "No area", photo1: "photo", photoN: "photos",
      waitingUpload: "{n} waiting to upload", driveNotConnected: "Drive not connected",
      saveFail: "Could not save on this phone (storage full?)",
      newFolder: "New project folder: Artistry Cam / {path}", needClient: "Type or pick a client first", needArea: "Pick the area",
      hasOne: "{base} already has a {area} project.", hasMany: "{base} already has {n} {area} projects.", addTo: "Add to {folder}",
      pickNone: "No client matches.", pickEmpty: "The list is empty.", pickNeedSetup: "Set up the client list connection in Settings first.",
      pickLoading: "Loading clients…", nClients: "{n} clients", pickOffline: "Offline: showing the saved list.", pickFail: "Could not load the client list.",
      noCamera: "This browser cannot open the camera", camDenied: "Camera permission is off for this app", camFail: "Could not open the camera",
      nInProject: "({n} in project)", saveN: "Save ({n})", shotFail: "That photo could not be saved",
      savedToast: "Saved · {photos}", allInDrive: "all in Google Drive", notSaved: "not saved yet",
      started: "started {date}", drivePathLabel: "Drive: Artistry Cam / {path}", noPhotos: "No photos yet.", waitingTitle: "Waiting to upload",
      photoLoadFail: "Could not load this photo", photoNeedDrive: "Connect Google Drive to view uploaded photos",
      deleteNeedDrive: "Connect Google Drive in Settings to delete uploaded photos",
      confirmDelete: "Delete {title} project, {photos}?", confirmDeleteDrive: " The Drive folder goes to Google Drive's Trash (kept 30 days).",
      deleting: "Deleting…", deleted: "Project deleted", deleteFail: "Could not delete: {err}",
      fileWillBe: "File: {name}", jpegWillBe: "File: {name}.jpg (4 photos per page)", jpegWillBePages: "JPEG pages ({n}): {name} - Page 1.jpg … (4 photos per page)", makingJpeg: "Making the JPEG pages…",
      noPhotosExport: "No photos in this project", gettingPhoto: "Getting photo {i} of {n}…", makingPdf: "Making the PDF…",
      jpegReady: "{n} JPEG pages ready", exportFail: "Export failed: {err}", exportNeedDrive: "Connect Google Drive to export uploaded photos",
      noProjects: "No projects yet. Tap New Photos to start one.", nWaiting: "{n} waiting", allAreas: "All areas",
      listOffline: "Offline: showing projects on this phone.", listNoDrive: "Google Drive not connected: showing projects on this phone.",
      checkingDrive: "Checking Google Drive…", upToDate: "Up to date with Google Drive.", listDriveFail: "Could not reach Google Drive: showing projects on this phone.",
      lastTry: "last try: {err}", storageOn: "protected storage on", storageOff: "protected storage off",
      driveConnected: "Connected (tap Test to check)", driveNotYet: "Not connected yet. Photos wait on this phone until it is set up.",
      sheetSaved: "Client list connection saved", sheetOk: "Client list: connected", sheetLabel: "Client list", driveLabel: "Google Drive", driveOk: "Google Drive: connected",
      wrongKey: "wrong key", couldNotConnect: "could not connect", driveNeedUrl: "Paste the Drive URL (and set the client list key)",
      driveNotConnectedYet: "Google Drive is not connected yet", uploading: "Uploading…",
      lostN: "{n} missing from this phone", lostTile: "Photo missing from this phone and not in Drive", remove: "Remove",
      rotate: "Rotate", rotated: "Rotated and saved", rotatedQueued: "Rotated · uploads with the new orientation", rotateFail: "Could not rotate: {err}",
      rotateNeedScript: "Rotating photos in Drive needs the updated Artistry Cam Drive script (v1.2). Until then the photo stays as it was.",
      rotateOffline: "Connect to the internet to rotate a photo that is already in Google Drive", rotateBusy: "Rotating…",
      rotateNeedPermission: "The Drive script is not allowed to update photos yet. Update the Artistry Cam script files (Code.gs and appsscript.json), redeploy a new version, and approve the new permission.",
      thumbFail: "Preview could not load", confirmRemoveLost: "This photo is missing from this phone and never reached Google Drive, so it cannot be uploaded. Remove it from this project?", lostRemoved: "Photo removed"
    },
    es: {
      home: "Inicio", hub: "Central", muteAria: "Silenciar sonidos", unmuteAria: "Activar sonidos",
      syncSynced: "Sincronizado",
      syncSyncing: "Sincronizando",
      syncUnsaved: "Sin guardar",
      syncError: "Sin sincronizar",
      unsavedN: "{n} sin guardar",
      unsavedTag: "SIN GUARDAR",
      unsavedTitle: "Sin guardar: revísela y luego toque Guardar y subir",
      reviewN: "Revisar ({n})",
      reviewToast: "{n} fotos nuevas listas para revisar. Se suben cuando toque Guardar y subir.",
      saveUploadN: "Guardar y subir ({n})", saveUpload: "Guardar y subir",
      reviewHint: "{n} sin guardar. Gire, acerque o marque, y luego toque Guardar y subir.",
      savedUploading: "Guardado · subiendo {n}…",
      savedOffline: "Guardado · {n} se subirán cuando haya conexión",
      savedNoDrive: "Guardado · {n} en espera: conecte Google Drive en Ajustes para subirlas",
      rotatedLocal: "Girada",
      leaveUnsaved: "Tiene {n} fotos sin guardar en este proyecto. Se quedan en este teléfono, pero no están en Google Drive hasta que toque Guardar y subir. ¿Salir de todos modos?",
      leave: "Salir",
      markup: "Marcar",
      revertMarkup: "Quitar marcas",
      deletePhoto: "Borrar foto",
      undo: "Deshacer",
      clear: "Borrar todo",
      done: "Listo",
      add: "Agregar",
      discard: "Descartar",
      toolPen: "Lápiz",
      toolArrow: "Flecha",
      toolText: "Texto",
      textPh: "Escriba una etiqueta",
      thin: "Fino",
      medium: "Medio",
      thick: "Grueso",
      color_red: "Rojo",
      color_yellow: "Amarillo",
      color_white: "Blanco",
      color_black: "Negro",
      color_gold: "Dorado",
      color_green: "Verde", color_blue: "Azul",
      markupHint: "Un dedo dibuja. Arrastre el texto o una flecha para moverlos. Dos dedos sobre un texto lo giran y cambian su tamaño; en otro lugar acercan la foto.",
      discardMarkup: "¿Descartar estas marcas?",
      markupSavedLocal: "Marcas guardadas en este teléfono",
      markupSavedDrive: "Marcas guardadas en Google Drive",
      markupFail: "No se pudieron guardar las marcas: {err}",
      markupOffline: "Conéctese a internet para marcar una foto que ya está en Google Drive",
      confirmRevert: "¿Quitar las marcas y volver a la foto como estaba?",
      revert: "Quitar",
      reverted: "Marcas quitadas",
      confirmDeletePhoto: "¿Borrar esta foto sin guardar de este proyecto? Nunca se subió a Google Drive.",
      photoDeleted: "Foto borrada",
      camHintNew: "Toque el obturador una vez por foto; 10 a 15 es suficiente. Las fotos nunca van a la galería del teléfono. Se quedan en la app para revisarlas, girarlas y marcarlas, y se suben a Google Drive solo cuando toca Guardar y subir.",
      newPhotos: "Nuevas Fotos", projects: "Proyectos", settings: "Ajustes",
      client: "Cliente", pickClient: "Elegir cliente de la lista", pickSearchPh: "Buscar por nombre o calle", close: "Cerrar",
      clientName: "Nombre del Cliente", clientPh: "ej. John Smith", street: "Calle", streetPh: "ej. 123 Green Ave",
      streetHint: "Solo número y calle. Cada trabajo tiene su propia carpeta en Drive: Cliente - Calle - Área - fecha.",
      area: "Área", openCamera: "Abrir Cámara",
      camHint: "Toque el obturador una vez por foto; 10 a 15 es suficiente. Las fotos nunca van a la galería del teléfono. Se quedan en la app para revisarlas, girarlas y marcarlas, y se suben a Google Drive solo cuando toca Guardar y subir.",
      morePhotos: "Tomar Más Fotos", exportTitle: "Exportar", format: "Formato", exportBtn: "Crear y Compartir", share: "Compartir", download: "Descargar",
      saveTitle: "Guardar", saveProject: "Guardar Proyecto", deleteProject: "Borrar Proyecto",
      deleteHint: "Mueve la carpeta del proyecto a la Papelera de Google Drive (se guarda 30 días) y luego lo quita de aquí.",
      refreshDrive: "Actualizar desde Google Drive",
      driveTitle: "Conexión de Google Drive", driveUrl: "URL del script de Drive", driveKey: "Clave privada (déjela vacía para usar la clave de la lista de clientes)", driveKeyPh: "La misma clave de la lista de clientes",
      saveTest: "Guardar y Probar conexión", uploadNow: "Subir ahora",
      sheetTitle: "Conexión de lista de clientes", sheetD: "Permite elegir clientes de su hoja Artistry Suite Data. Compartido con otras apps de Artistry en este dispositivo.",
      sheetUrl: "URL de conexión", sheetKey: "Clave privada", sheetKeyPh: "Pegue su clave", save: "Guardar",
      language: "Idioma", languageD: "Cambia los botones y menús de la app.",
      appearance: "Apariencia", dark: "Oscuro", light: "Claro", sound: "Sonido", on: "Sí", off: "No",
      back: "Atrás", takePhoto: "Tomar foto", ok: "OK", cancel: "Cancelar", delete: "Borrar", startNew: "Empezar un Proyecto Nuevo",
      working: "Trabajando…", updateReady: "Nueva versión lista, toque para actualizar",
      a_Patio: "Patio", "a_Pool Deck": "Piscina", a_Walkway: "Camino", a_Driveway: "Entrada", a_Extension: "Ampliación", f_Driveway: "Entradas", "f_Pool Deck": "Decks de piscina", f_Walkway: "Caminos", f_Patio: "Patios", f_Extension: "Ampliaciones", f_Other: "Otros", noProjectsIn: "Todavía no hay proyectos guardados en {name}.", projectMenu: "Menú del proyecto", menuOpen: "Abrir", exportPdf: "Exportar PDF", exportJpeg: "Exportar JPEG",
      noArea: "Sin área", photo1: "foto", photoN: "fotos",
      waitingUpload: "{n} por subir", driveNotConnected: "Drive no conectado",
      saveFail: "No se pudo guardar en este teléfono (¿almacenamiento lleno?)",
      newFolder: "Nueva carpeta del proyecto: Artistry Cam / {path}", needClient: "Primero escriba o elija un cliente", needArea: "Elija el área",
      hasOne: "{base} ya tiene un proyecto de {area}.", hasMany: "{base} ya tiene {n} proyectos de {area}.", addTo: "Agregar a {folder}",
      pickNone: "Ningún cliente coincide.", pickEmpty: "La lista está vacía.", pickNeedSetup: "Primero configure la conexión de la lista de clientes en Ajustes.",
      pickLoading: "Cargando clientes…", nClients: "{n} clientes", pickOffline: "Sin conexión: mostrando la lista guardada.", pickFail: "No se pudo cargar la lista de clientes.",
      noCamera: "Este navegador no puede abrir la cámara", camDenied: "El permiso de cámara está desactivado para esta app", camFail: "No se pudo abrir la cámara",
      nInProject: "({n} en el proyecto)", saveN: "Guardar ({n})", shotFail: "No se pudo guardar esa foto",
      savedToast: "Guardado · {photos}", allInDrive: "todo en Google Drive", notSaved: "sin guardar todavía",
      started: "comenzado {date}", drivePathLabel: "Drive: Artistry Cam / {path}", noPhotos: "Todavía no hay fotos.", waitingTitle: "Por subir",
      photoLoadFail: "No se pudo cargar esta foto", photoNeedDrive: "Conecte Google Drive para ver las fotos subidas",
      deleteNeedDrive: "Conecte Google Drive en Ajustes para borrar las fotos subidas",
      confirmDelete: "¿Borrar el proyecto {title}, {photos}?", confirmDeleteDrive: " La carpeta de Drive va a la Papelera de Google Drive (se guarda 30 días).",
      deleting: "Borrando…", deleted: "Proyecto borrado", deleteFail: "No se pudo borrar: {err}",
      fileWillBe: "Archivo: {name}", jpegWillBe: "Archivo: {name}.jpg (4 fotos por página)", jpegWillBePages: "Páginas JPEG ({n}): {name} - Page 1.jpg … (4 fotos por página)", makingJpeg: "Creando las páginas JPEG…",
      noPhotosExport: "No hay fotos en este proyecto", gettingPhoto: "Obteniendo foto {i} de {n}…", makingPdf: "Creando el PDF…",
      jpegReady: "{n} páginas JPEG listas", exportFail: "Falló la exportación: {err}", exportNeedDrive: "Conecte Google Drive para exportar las fotos subidas",
      noProjects: "Todavía no hay proyectos. Toque Nuevas Fotos para empezar uno.", nWaiting: "{n} por subir", allAreas: "Todas las áreas",
      listOffline: "Sin conexión: mostrando los proyectos de este teléfono.", listNoDrive: "Google Drive no conectado: mostrando los proyectos de este teléfono.",
      checkingDrive: "Revisando Google Drive…", upToDate: "Al día con Google Drive.", listDriveFail: "No se pudo conectar con Google Drive: mostrando los proyectos de este teléfono.",
      lastTry: "último intento: {err}", storageOn: "almacenamiento protegido activado", storageOff: "almacenamiento protegido desactivado",
      driveConnected: "Conectado (toque Probar para revisar)", driveNotYet: "Todavía no conectado. Las fotos esperan en este teléfono hasta configurarlo.",
      sheetSaved: "Conexión de lista de clientes guardada", sheetOk: "Lista de clientes: conectada", sheetLabel: "Lista de clientes", driveLabel: "Google Drive", driveOk: "Google Drive: conectado",
      wrongKey: "clave incorrecta", couldNotConnect: "no se pudo conectar", driveNeedUrl: "Pegue la URL de Drive (y configure la clave de la lista de clientes)",
      driveNotConnectedYet: "Google Drive todavía no está conectado", uploading: "Subiendo…",
      lostN: "{n} sin copia en este teléfono", lostTile: "Foto perdida en este teléfono y no está en Drive", remove: "Quitar",
      rotate: "Girar", rotated: "Girada y guardada", rotatedQueued: "Girada · se sube con la nueva orientación", rotateFail: "No se pudo girar: {err}",
      rotateNeedScript: "Para girar fotos en Drive se necesita el script de Drive de Artistry Cam actualizado (v1.2). Mientras tanto la foto queda como estaba.",
      rotateOffline: "Conéctese a internet para girar una foto que ya está en Google Drive", rotateBusy: "Girando…",
      rotateNeedPermission: "El script de Drive todavía no tiene permiso para actualizar fotos. Actualice los archivos del script de Artistry Cam (Code.gs y appsscript.json), vuelva a publicar una versión nueva y apruebe el permiso nuevo.",
      thumbFail: "No se pudo cargar la vista previa", confirmRemoveLost: "Esta foto se perdió en este teléfono y nunca llegó a Google Drive, así que no se puede subir. ¿Quitarla de este proyecto?", lostRemoved: "Foto quitada"
    }
  };
  function fmtT(s, vars) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return vars && vars[k] != null ? vars[k] : m; }); }
  function t(key, vars) {
    var table = UI[settings.lang] || UI.en, v = table[key];
    if (v == null) v = UI.en[key];
    return v == null ? key : fmtT(v, vars);
  }
  function isEs() { return settings.lang === "es"; }
  function photosText(n) { return n + " " + t(n === 1 ? "photo1" : "photoN"); }
  function areaLabel(a) { return a ? t("a_" + a) : t("noArea"); }
  function applyTheme() {
    var light = settings.theme === "light";
    document.body.classList.toggle("light", light);
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute("content", light ? "#355e3b" : "#000000");
  }
  function applyStaticText() {
    document.documentElement.lang = isEs() ? "es" : "en";
    document.querySelectorAll("[data-i18n]").forEach(function (el) { el.textContent = t(el.getAttribute("data-i18n")); });
    document.querySelectorAll("[data-i18n-ph]").forEach(function (el) { el.setAttribute("placeholder", t(el.getAttribute("data-i18n-ph"))); });
    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) { el.setAttribute("aria-label", t(el.getAttribute("data-i18n-aria"))); });
    var bar = $("as-update-bar"); bar.setAttribute("aria-label", t("updateReady"));
  }

  /* ---------------- sound: click on buttons, coin on Save (same files and rule as Estimates) ---------------- */
  var audioCtx = null, buffers = { click: null, coin: null }, soundsLoaded = false;
  function getCtx() { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; if (!audioCtx) audioCtx = new C(); return audioCtx; }
  function loadSounds() {
    if (soundsLoaded) return; soundsLoaded = true;
    var ctx = getCtx(); if (!ctx) return;
    ["click", "coin"].forEach(function (n) {
      fetch("./sounds/" + n + ".mp3").then(function (r) { return r.arrayBuffer(); })
        .then(function (d) { return ctx.decodeAudioData(d); }).then(function (b) { buffers[n] = b; }).catch(function () {});
    });
  }
  function muted() { return settings.sound === "off"; }
  function playSound(name) {
    if (muted()) return;
    var ctx = getCtx(); if (!ctx) return;
    if (ctx.state === "suspended") ctx.resume();
    var b = buffers[name]; if (!b) { loadSounds(); return; }
    var s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination);
    try { s.start(0); } catch (e) {}
  }
  document.addEventListener("pointerdown", function () { loadSounds(); var c = getCtx(); if (c && c.state === "suspended") c.resume(); }, { once: true });
  document.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    var snd = b.getAttribute("data-sound"); if (snd === "none") return;
    playSound(snd || "click");
  });
  function updateMuteUi() { $("mute-btn").classList.toggle("is-muted", muted()); $("mute-btn").setAttribute("aria-pressed", muted() ? "true" : "false"); $("mute-btn").setAttribute("aria-label", muted() ? t("unmuteAria") : t("muteAria")); }
  $("mute-btn").addEventListener("click", function () { settings.sound = muted() ? "on" : "off"; saveSettings(); updateMuteUi(); renderSettingsSegs(); playSound("click"); });

  /* ---------------- toast / busy / confirm ---------------- */
  var toastTimer = null;
  function toast(msg, warn) {
    var el = $("toast"); el.textContent = msg; el.classList.toggle("warn", !!warn); el.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 3200);
  }
  function busy(msg) { $("busy-text").textContent = msg || t("working"); $("busy").classList.remove("hidden"); }
  function unbusy() { $("busy").classList.add("hidden"); }
  function confirmBox(msg, okText) {
    return new Promise(function (res) {
      $("confirm-msg").textContent = msg; $("confirm-ok").textContent = okText || t("ok");
      $("confirm").classList.remove("hidden");
      function done(v) { $("confirm").classList.add("hidden"); $("confirm-ok").onclick = $("confirm-cancel").onclick = null; res(v); }
      $("confirm-ok").onclick = function () { done(true); };
      $("confirm-cancel").onclick = function () { done(false); };
    });
  }

  /* ---------------- projects (one per client folder + area) ---------------- */
  function loadProjects() { var l = readJson(PROJECTS_KEY, []); return Array.isArray(l) ? l : []; }
  var projects = loadProjects();
  function saveProjects() { var ok = writeJson(PROJECTS_KEY, projects); if (!ok) toast(t("saveFail"), true); mirrorProjects(); return ok; }
  function photoRec(id) {
    for (var i = 0; i < projects.length; i++) { var f = projects[i].photos.filter(function (x) { return x.id === id; })[0]; if (f) return f; }
    return null;
  }
  function findProject(id) { return projects.filter(function (p) { return p.id === id; })[0] || null; }
  /* Every job is its own project: "<Client> - <Street> - <Area> - <YYYY-MM-DD>" (+ " (2)" if that name is taken). */
  function knownFolderNames() {
    return projects.map(function (p) { return p.folder; }).concat(driveProjects.map(function (r) { return D.parsePath(r.path).folder; }));
  }
  function newProject(client, street, area, clientId) {
    var now = new Date();
    var folder = S.uniqueName(S.projectFolderName(client, street, area, now), knownFolderNames());
    var p = { id: "p-" + uid(), clientId: clientId || "", client: S.clean(client), street: S.clean(street), base: S.folderName(client, street), folder: folder, area: area,
      path: D.drivePath(area, folder), folderId: "", created: now.toISOString(), updated: now.toISOString(), savedAt: "", photos: [] };
    projects.unshift(p); saveProjects();
    return p;
  }
  /* Existing projects for this client + area: on this phone, or found in Google Drive. */
  function existingProjects(client, street, area) {
    var b = S.folderName(client, street).toLowerCase(), out = [], seen = {};
    projects.forEach(function (p) { if ((p.base || "").toLowerCase() === b && p.area === area) { out.push(p); seen[p.folder] = 1; if (p.folderId) seen[p.folderId] = 1; } });
    driveProjects.forEach(function (r) {
      var pp = D.parsePath(r.path), pf = S.parseProjectFolder(pp.folder, AREAS);
      if (seen[r.folderId] || seen[pp.folder] || pf.base.toLowerCase() !== b || (pp.area || pf.area) !== area) return;
      out.push(remoteRow(r));
    });
    return out.sort(function (x, y) { return (x.created || x.updated || "") < (y.created || y.updated || "") ? 1 : -1; });
  }
  function remoteRow(r) {
    var pp = D.parsePath(r.path), pf = S.parseProjectFolder(pp.folder, AREAS);
    return { id: "r-" + r.folderId, remote: true, folderId: r.folderId, folder: pp.folder, base: pf.base, client: pf.base, area: pp.area || pf.area,
      path: r.path, count: r.count, bytes: r.bytes, created: pf.date, updated: r.updated, photos: [] };
  }
  /* Adding to a project that is only in Drive: keep a record of it on this phone. */
  function adopt(r) {
    var p = { id: "p-" + uid(), clientId: "", client: r.client, street: "", base: r.base, folder: r.folder, area: r.area, path: r.path, folderId: r.folderId,
      created: r.created || r.updated, updated: r.updated, savedAt: r.updated, photos: [] };
    projects.unshift(p); saveProjects();
    return p;
  }
  function projectTitle(p) { return (p.client || p.folder) + " – " + areaLabel(p.area) + (p.created ? " – " + fmtDate(p.created) : ""); }
  function projectBytes(p) { return p.photos.reduce(function (a, x) { return a + (+x.size || 0); }, 0); }

  /* ---------------- Drive + upload queue ---------------- */
  var drive = D.createDrive(driveConn);
  var paused = false;
  /* v1.12: mirrors for the service worker's Background Sync uploads (it cannot read localStorage). */
  var kv = S.kvAdapter("ac-kv");
  var UPLOAD_LOCK = "artistry-cam-upload";
  function mirrorConn() {
    var c = driveConn();
    return kv.set("drive-conn", { url: c.url, key: c.key }).catch(function () {});
  }
  function mirrorProjects() {
    var slim = projects.map(function (p) {
      return { id: p.id, folder: p.folder, folderId: p.folderId || "", photos: (p.photos || []).map(function (x) { return { id: x.id, name: x.name, driveId: x.driveId || "", released: !!x.released }; }) };
    });
    return kv.set("projects", slim).catch(function () {});
  }
  /* Upload receipts left by the service worker: record Drive ids on the projects, then drop the receipts. */
  function applyReceipts() {
    return kv.entries("receipt:").then(function (l) {
      if (!l.length) return 0;
      var changed = false;
      l.forEach(function (e) {
        var rc = e.value; if (!rc) return;
        var p = findProject(rc.projectId);
        if (!p) return;
        if (rc.folderId && !p.folderId) { p.folderId = rc.folderId; changed = true; }
        var ph = p.photos.filter(function (x) { return x.id === rc.id; })[0] || p.photos.filter(function (x) { return !x.driveId && x.name === rc.name; })[0];
        if (ph && !ph.driveId) { ph.driveId = rc.fileId; ph.size = rc.size || ph.size; changed = true; }
        if (ph) p.photos = p.photos.filter(function (x) { return x === ph || !(String(x.id).indexOf("d-") === 0 && x.driveId === rc.fileId); });
      });
      if (changed && !writeJson(PROJECTS_KEY, projects)) return 0; // try again next time
      mirrorProjects();
      return Promise.all(l.map(function (e) { return kv.del(e.key); })).then(function () { return changed ? l.length : 0; });
    }).catch(function () { return 0; });
  }
  function folderKnown(pid) {
    var p = findProject(pid);
    if (p && (p.folderId || p.photos.some(function (x) { return x.driveId; }))) return Promise.resolve(true);
    return kv.entries("receipt:").then(function (l) { return l.some(function (e) { return e.value && e.value.projectId === pid; }); }, function () { return false; });
  }
  function registerBgSync() {
    try {
      if (!("serviceWorker" in navigator) || !navigator.serviceWorker.ready) return;
      navigator.serviceWorker.ready.then(function (reg) {
        if (reg && "sync" in reg) return reg.sync.register("cam-upload-queue");
      }).catch(function () {});
    } catch (e) {}
  }
  function withUploadLock(fn) {
    if (navigator.locks && navigator.locks.request) {
      return navigator.locks.request(UPLOAD_LOCK, { ifAvailable: true }, function (lock) {
        if (!lock) return { done: 0, failed: 0, locked: true }; // the service worker is uploading; it will tell us
        return fn();
      });
    }
    return fn();
  }
  var queue = S.createQueue(S.idbAdapter("ac-queue"), {
    ready: function () { return drive.ready() && !paused; },
    upload: drive.upload
  }, {
    folderKnown: folderKnown,
    // v1.5: a held (unsaved) photo uploads only after its project's "Save & upload" (released = saved on the phone).
    canUpload: function (it) { var ph = photoRec(it.id); return !!(ph && ph.released); },
    onUploaded: function (it, res) {
      var p = findProject(it.projectId);
      if (!p) return true; // project was deleted meanwhile: nothing left to remember
      p.folderId = res.folderId || p.folderId;
      var ph = p.photos.filter(function (x) { return x.id === it.id; })[0] ||
        p.photos.filter(function (x) { return !x.driveId && x.name === it.name; })[0];
      if (!ph) { ph = { id: it.id, name: it.name, size: it.size, w: it.w, h: it.h, taken: it.taken, driveId: "" }; p.photos.push(ph); }
      ph.driveId = res.fileId; ph.size = res.size || ph.size;
      origAdapter.del(it.id).catch(function () {});
      if (!saveProjects()) { ph.driveId = ""; return false; } // keep the phone copy; retried later (Drive skips the duplicate)
      // drop a duplicate entry that the Drive list may have added earlier for this same file
      var before = p.photos.length;
      p.photos = p.photos.filter(function (x) { return x === ph || !(String(x.id).indexOf("d-") === 0 && x.driveId === res.fileId); });
      if (p.photos.length !== before) saveProjects();
      return true;
    },
    onChange: function () { refreshBadge(); }
  });
  var waiting = 0, lastError = "", lostIds = {};
  /* Photos not in Drive yet whose phone copy is gone from the upload queue (cannot upload; shown as an error tile). */
  function lostPhotos() {
    return queue.list().then(function (l) {
      var inQueue = {}; l.forEach(function (x) { inQueue[x.id] = 1; });
      var out = [];
      projects.forEach(function (p) { if (p.remote) return; p.photos.forEach(function (ph) { if (!ph.driveId && !inQueue[ph.id] && String(ph.id).indexOf("d-") !== 0) out.push({ p: p, ph: ph }); }); });
      return { queued: l.length, lost: out };
    });
  }
  var unsavedN = 0, unsavedBy = {};
  /* v1.5: a queued photo is "unsaved" while it is held for review; once Save & upload released it, it is "waiting to upload". */
  function isUnsavedItem(it) { return !!it.hold && !itemReleasedRec(it); }
  function itemReleasedRec(it) { var ph = photoRec(it.id); return !!(ph && ph.released); }
  function splitQueue(l) {
    var uns = l.filter(isUnsavedItem), wait = l.filter(function (x) { return !isUnsavedItem(x); });
    return { unsaved: uns, waiting: wait };
  }
  function refreshBadge() {
    return lostPhotos().then(function (c) {
      return queue.list().then(function (l) {
        var sp = splitQueue(l);
        lostIds = {}; c.lost.forEach(function (x) { lostIds[x.ph.id] = 1; });
        unsavedBy = {}; sp.unsaved.forEach(function (x) { unsavedBy[x.id] = 1; });
        unsavedN = sp.unsaved.length;
        var n = sp.waiting.length + c.lost.length;
        waiting = n;
        var parts = [];
        if (unsavedN) parts.push(t("unsavedN", { n: unsavedN }));
        if (n) parts.push(t("waitingUpload", { n: n }) + (drive.ready() ? "" : " · " + t("driveNotConnected")));
        var txt = parts.join(" · ");
        ["up-badge", "start-badge"].forEach(function (id) { var el = $(id); el.textContent = txt; el.classList.toggle("hidden", !txt); el.classList.toggle("has-unsaved", !!unsavedN); });
        if (curProject && !$("view-project").classList.contains("hidden")) { renderProjectMeta(); renderReviewBar(); drawUnsavedMarks(); }
        if (!$("view-settings").classList.contains("hidden")) renderStorage();
      });
    });
  }
  var flushTimer = null;
  function scheduleFlush(ms) {
    if (flushTimer) clearTimeout(flushTimer);
    flushTimer = setTimeout(function () {
      flushTimer = null;
      if (!navigator.onLine || !drive.ready()) return;
      applyReceipts().then(function () { return withUploadLock(function () { return queue.flush(); }); }).then(function (r) {
        lastError = r && r.error ? String(r.error.message || r.error) : "";
        if (r && r.done && curProject && !$("view-project").classList.contains("hidden")) renderProject();
        return queue.count();
      }).then(function (n) { if (n) scheduleFlush(30000); });
    }, ms == null ? 400 : ms);
  }
  window.addEventListener("online", function () { scheduleFlush(0); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) { stopCameraIfHidden(); refreshFromBackground(); } else { stopCamera(); registerBgSync(); } });
  function stopCameraIfHidden() {}
  /* v1.12: back in the app (or told by the service worker): record what was uploaded in the background and refresh. */
  function refreshFromBackground() {
    return applyReceipts().then(function () {
      projects = loadProjectsMerged();
      refreshBadge();
      if (curProject) { var np = findProject(curProject.id); if (np) curProject = np; }
      if (curProject && !$("view-project").classList.contains("hidden")) renderProject();
      if (!$("view-projects").classList.contains("hidden") && typeof renderProjects === "function") renderProjects();
      scheduleFlush(0);
      registerBgSync();
    });
  }
  /* Reload the project list from localStorage without losing the current object identity where possible. */
  function loadProjectsMerged() {
    var fresh = loadProjects();
    fresh.forEach(function (fp, i) {
      var old = projects.filter(function (x) { return x.id === fp.id; })[0];
      if (old) { Object.keys(old).forEach(function (k) { delete old[k]; }); Object.keys(fp).forEach(function (k) { old[k] = fp[k]; }); fresh[i] = old; }
    });
    return fresh;
  }
  if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message", function (e) {
    if (e.data && e.data.type === "upload-progress") refreshFromBackground();
  });
  window.addEventListener("pageshow", function () { refreshFromBackground(); });

  function askPersist() {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(function (p) { if (!p) return navigator.storage.persist(); }).catch(function () {});
  }

  /* ---------------- navigation ---------------- */
  var views = ["view-new", "view-project", "view-projects", "view-settings"];
  function show(view) {
    views.forEach(function (v) { $(v).classList.toggle("hidden", v !== view); });
    $("start").classList.add("fade-out");
    document.body.classList.remove("on-start"); document.body.classList.add("is-ready");
    $("app").removeAttribute("aria-hidden");
    window.scrollTo(0, 0);
  }
  function goStart() { stopCamera(); $("start").classList.remove("fade-out"); document.body.classList.add("on-start"); }
  /* v1.5: leaving a project that has unsaved photos asks first. They stay on the phone either way. */
  function guardUnsaved(leave) {
    var p = curProject;
    var onProject = p && !$("view-project").classList.contains("hidden");
    if (!onProject || p.remote) { leave(); return; }
    unsavedOf(p).then(function (l) {
      if (!l.length) { leave(); return; }
      confirmBox(t("leaveUnsaved", { n: l.length }), t("leave")).then(function (ok) { if (ok) leave(); });
    }, function () { leave(); });
  }
  $("home-btn").addEventListener("click", function () { guardUnsaved(goStart); });
  $("hub-btn").addEventListener("click", function () { guardUnsaved(function () { location.href = "https://artistry-suite.github.io/"; }); });
  window.addEventListener("beforeunload", function (e) {
    if (!unsavedN) return;
    e.preventDefault(); e.returnValue = "";
  });
  $("go-new").addEventListener("click", function () { renderNew(); show("view-new"); loadDriveProjects(); });
  $("go-projects").addEventListener("click", function () { renderProjects(); show("view-projects"); });
  $("go-settings").addEventListener("click", function () { renderSettings(); show("view-settings"); });
  $("up-badge").addEventListener("click", function () { renderSettings(); show("view-settings"); });
  $("start-badge").addEventListener("click", function () { renderSettings(); show("view-settings"); });

  /* ---------------- new photos: client + area ---------------- */
  var pickedClientId = "", chosenArea = "", chooseInfo = null;
  function renderAreaChips() {
    $("area-chips").innerHTML = AREAS.map(function (a) {
      return '<button type="button" class="chip' + (a === chosenArea ? " on" : "") + '" data-area="' + escapeHtml(a) + '">' + escapeHtml(areaLabel(a)) + "</button>";
    }).join("");
  }
  $("area-chips").addEventListener("click", function (e) {
    var b = e.target.closest("[data-area]"); if (!b) return;
    chosenArea = b.getAttribute("data-area"); renderAreaChips(); $("area-chips").classList.remove("need");
  });
  function renderNew() { renderAreaChips(); updateFolderHint(); }
  function updateFolderHint() {
    var c = $("client").value.trim(), area = chosenArea || "<Area>";
    $("folder-hint").textContent = c ? t("newFolder", { path: D.drivePath(area, S.projectFolderName(c, $("street").value, area, new Date())).join(" / ") }) : "";
  }
  ["client", "street"].forEach(function (id) { $(id).addEventListener("input", function () { if (id === "client") pickedClientId = ""; updateFolderHint(); }); });
  $("area-chips").addEventListener("click", updateFolderHint);
  $("open-camera").addEventListener("click", function () {
    var client = $("client").value.trim();
    if (!client) { $("client").classList.add("need"); $("client").focus(); toast(t("needClient"), true); return; }
    if (!chosenArea) { $("area-chips").classList.add("need"); toast(t("needArea"), true); return; }
    $("client").classList.remove("need");
    var street = $("street").value, area = chosenArea, cid = pickedClientId;
    var list = existingProjects(client, street, area);
    if (!list.length) { curProject = newProject(client, street, area, cid); openCamera(); return; }
    // Ask: add to one of this client's projects for this area, or start a new one.
    chooseInfo = { base: S.folderName(client, street), area: area, n: list.length };
    $("choose-msg").textContent = list.length === 1 ? t("hasOne", { base: chooseInfo.base, area: areaLabel(area) }) : t("hasMany", { base: chooseInfo.base, n: list.length, area: areaLabel(area) });
    $("choose-list").innerHTML = list.map(function (p, i) {
      var n = p.remote ? p.count : p.photos.length;
      return '<button type="button" class="ghost choose-item" data-i="' + i + '">' + escapeHtml(t("addTo", { folder: p.folder })) + '<span class="pr-meta">' + photosText(n) + "</span></button>";
    }).join("");
    $("choose").classList.remove("hidden");
    $("choose-list").onclick = function (e) {
      var b = e.target.closest("[data-i]"); if (!b) return;
      var p = list[+b.getAttribute("data-i")];
      $("choose").classList.add("hidden");
      curProject = p.remote ? adopt(p) : p; openCamera();
    };
    $("choose-new").onclick = function () { $("choose").classList.add("hidden"); curProject = newProject(client, street, area, cid); openCamera(); };
    $("choose-cancel").onclick = function () { $("choose").classList.add("hidden"); };
  });

  /* ---------------- client picker (Artistry Suite Data sheet, same as Estimates) ---------------- */
  var pickList = [];
  function sheetRequest(action) {
    var c = sharedConn(), u;
    try { u = new URL(c.url.trim()); } catch (e) { return Promise.reject(new Error("bad-url")); }
    u.searchParams.set("action", action); u.searchParams.set("key", c.key.trim());
    return fetch(u.toString(), { method: "GET", redirect: "follow", cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error("http-" + r.status); return r.json();
    }).then(function (j) { if (!j || j.ok !== true) throw new Error(j && j.error || "bad-response"); return j; });
  }
  function fetchClients() { return sheetRequest("list").then(function (j) { var l = Array.isArray(j.clients) ? j.clients : []; writeJson(CLIENTS_KEY, { saved: new Date().toISOString(), clients: l }); return l; }); }
  function norm(s) { return String(s || "").toLowerCase(); }
  function renderPickList() {
    var q = norm($("pick-search").value).trim();
    var items = pickList.slice().reverse().filter(function (c) { return !q || norm(c.name).indexOf(q) >= 0 || norm(c.street).indexOf(q) >= 0 || norm(c.city).indexOf(q) >= 0; });
    var box = $("pick-list");
    if (!items.length) { box.innerHTML = '<p class="empty">' + (pickList.length ? t("pickNone") : t("pickEmpty")) + "</p>"; return; }
    box.innerHTML = items.map(function (c) {
      var line2 = [c.street, [c.city, c.state, c.zip].filter(Boolean).join(", ")].filter(Boolean).join(" · ");
      return '<button type="button" class="pick-item" data-pick="' + escapeHtml(c.id) + '"><span class="pn">' + escapeHtml(c.name) + '</span><span class="pa">' + escapeHtml(line2) + "</span></button>";
    }).join("");
  }
  $("pick-btn").addEventListener("click", function () {
    var panel = $("pick-panel"), status = $("pick-status");
    panel.classList.remove("hidden"); $("pick-search").value = "";
    var c = sharedConn();
    if (!c.url || !c.key) { status.className = "hint warn"; status.textContent = t("pickNeedSetup"); $("pick-list").innerHTML = ""; return; }
    var cache = readJson(CLIENTS_KEY, null);
    pickList = cache && cache.clients || []; renderPickList();
    status.className = "hint"; status.textContent = t("pickLoading");
    fetchClients().then(function (l) { pickList = l; status.textContent = t("nClients", { n: l.length }); renderPickList(); },
      function () { status.className = "hint warn"; status.textContent = cache ? t("pickOffline") : t("pickFail"); });
  });
  $("pick-search").addEventListener("input", renderPickList);
  $("pick-close").addEventListener("click", function () { $("pick-panel").classList.add("hidden"); });
  $("pick-list").addEventListener("click", function (e) {
    var b = e.target.closest("[data-pick]"); if (!b) return;
    var c = pickList.filter(function (x) { return String(x.id) === b.getAttribute("data-pick"); })[0]; if (!c) return;
    $("client").value = c.name || ""; $("street").value = c.street || ""; pickedClientId = c.id || "";
    $("pick-panel").classList.add("hidden"); updateFolderHint();
  });

  /* ---------------- camera: quick capture, never touches the phone gallery ---------------- */
  var stream = null, curProject = null, shotChain = Promise.resolve(), sessionShots = 0, lastStamp = "", stampN = 0;
  var stripUrls = [];
  /* v1.11: automatic landscape rotation for the in-app camera.
     The PWA is portrait-locked (manifest orientation "portrait"), so when the phone is turned sideways the
     screen stays portrait and the camera frames stay portrait: a landscape shot is saved sideways.
     While the camera is open we watch devicemotion (accelerationIncludingGravity, device axes, not affected by
     the screen lock) and remember how the phone is physically held. Flat / downward shots (photos of the ground)
     keep the last known hold, so they do not jitter.
     Sign convention (W3C / Android Chrome): upright portrait y ~ +9.8.
       top of phone to the LEFT:  x ~ +9.8  -> sky is on the right edge of the portrait frame -> turn -90 (CCW)
       top of phone to the RIGHT: x ~ -9.8  -> sky is on the left edge of the portrait frame  -> turn +90 (CW)
       upside down:               y ~ -9.8  -> turn 180
     If the browser already delivered landscape frames (video wider than tall) or the screen itself rotated,
     nothing extra is applied (no double rotation). */
  var hold = { cur: "portrait", cand: null, n: 0, listening: false };
  function holdFromMotion(a) {
    if (!a || a.x == null || a.y == null) return null;
    var x = a.x, y = a.y, z = a.z || 0;
    if (Math.abs(z) > 8.0 || Math.hypot(x, y) < 4.5) return null; // flat / pointing down at the ground: keep last
    if (x > 6.5 && Math.abs(x) > Math.abs(y)) return "left";
    if (x < -6.5 && Math.abs(x) > Math.abs(y)) return "right";
    if (y < -6.5 && Math.abs(y) > Math.abs(x)) return "upside";
    if (y > 6.5 && Math.abs(y) > Math.abs(x)) return "portrait";
    return null;
  }
  function onMotion(e) {
    var h = holdFromMotion(e.accelerationIncludingGravity);
    if (!h) return;
    if (h === hold.cur) { hold.cand = null; hold.n = 0; return; }
    if (h === hold.cand) hold.n++; else { hold.cand = h; hold.n = 1; }
    if (hold.n >= 3) { hold.cur = h; hold.cand = null; hold.n = 0; } // a few steady readings before switching
  }
  function startHoldWatch() {
    hold.cur = "portrait"; hold.cand = null; hold.n = 0;
    if (hold.listening || typeof window.DeviceMotionEvent === "undefined") return;
    // Listen right away (Android Chrome needs no permission). iOS 13+ only delivers events after
    // requestPermission is granted, and ignores readings until then, so asking does not hurt Android.
    if (!$("cam").classList.contains("hidden")) { window.addEventListener("devicemotion", onMotion); hold.listening = true; }
    try {
      if (typeof window.DeviceMotionEvent.requestPermission === "function") window.DeviceMotionEvent.requestPermission().catch(function () {});
    } catch (e) {}
  }
  function stopHoldWatch() {
    if (hold.listening) { window.removeEventListener("devicemotion", onMotion); hold.listening = false; }
  }
  /* degrees clockwise to apply to a portrait frame */
  function captureTurn(v) {
    var ang = 0;
    try { ang = (screen.orientation && screen.orientation.angle) || window.orientation || 0; } catch (e) {}
    ang = ((ang % 360) + 360) % 360;
    if (v.videoWidth > v.videoHeight) return 0;   // stream already landscape
    if (ang !== 0) return 0;                      // screen rotated: browser already oriented the frames
    return hold.cur === "left" ? 270 : hold.cur === "right" ? 90 : hold.cur === "upside" ? 180 : 0;
  }
  window.__camHold = function () { return { hold: hold.cur, listening: hold.listening }; }; // harmless debug read
  function openCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { toast(t("noCamera"), true); return; }
    askPersist();
    sessionShots = 0; stripUrls.forEach(URL.revokeObjectURL); stripUrls = [];
    $("cam-strip").innerHTML = ""; renderCamCount();
    $("cam-title").textContent = projectTitle(curProject);
    $("cam").classList.remove("hidden"); document.body.classList.add("cam-open");
    startHoldWatch();
    navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 4096 }, height: { ideal: 3072 } } })
      .then(function (s) { stream = s; var v = $("cam-video"); v.srcObject = s; return v.play(); })
      .catch(function (e) { toast(t(e && e.name === "NotAllowedError" ? "camDenied" : "camFail"), true); closeCamera(false); });
  }
  function stopCamera() {
    if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; }
    var v = $("cam-video"); if (v) v.srcObject = null;
  }
  function closeCamera(goProject) {
    stopCamera();
    stopHoldWatch();
    $("cam").classList.add("hidden"); document.body.classList.remove("cam-open");
    if (goProject && curProject) { renderProject(); show("view-project"); }
    if (pendingUpdate) showUpdateBar();
  }
  function renderCamCount() {
    var total = curProject ? curProject.photos.length : 0;
    $("cam-count").textContent = photosText(sessionShots) + (total > sessionShots ? " " + t("nInProject", { n: total }) : "");
    $("cam-done").textContent = sessionShots ? t("reviewN", { n: sessionShots }) : t("close");
  }
  function nextName(p) {
    var d = new Date(), st = S.stamp(d);
    stampN = st === lastStamp ? stampN + 1 : 1; lastStamp = st;
    return { date: d, name: S.photoName(p.base || S.parseProjectFolder(p.folder, AREAS).base, p.area, d, stampN) };
  }
  $("cam-shutter").addEventListener("click", function () {
    var v = $("cam-video");
    if (!stream || !v.videoWidth) return;
    var sz = S.fitSize(v.videoWidth, v.videoHeight, MAX_SIDE);
    var turn = captureTurn(v), swap = turn === 90 || turn === 270;
    var c = document.createElement("canvas"); c.width = swap ? sz.h : sz.w; c.height = swap ? sz.w : sz.h;
    var cg = c.getContext("2d");
    if (turn === 90) { cg.translate(c.width, 0); cg.rotate(Math.PI / 2); }
    else if (turn === 270) { cg.translate(0, c.height); cg.rotate(-Math.PI / 2); }
    else if (turn === 180) { cg.translate(c.width, c.height); cg.rotate(Math.PI); }
    cg.drawImage(v, 0, 0, sz.w, sz.h);
    sz = { w: c.width, h: c.height };
    var fl = $("cam-flash"); fl.classList.remove("go"); void fl.offsetWidth; fl.classList.add("go");
    if (navigator.vibrate) try { navigator.vibrate(15); } catch (e) {}
    var p = curProject, nm = nextName(p);
    sessionShots++; renderCamCount();
    shotChain = shotChain.then(function () {
      return new Promise(function (res) { c.toBlob(res, "image/jpeg", JPEG_Q); }).then(function (blob) {
        if (!blob) throw new Error("no-blob");
        var item = { id: "ph-" + uid(), projectId: p.id, path: p.path, folder: p.folder, area: p.area, name: nm.name, mime: "image/jpeg", blob: blob, size: blob.size, w: sz.w, h: sz.h, taken: nm.date.toISOString(), hold: true };
        return queue.add(item).then(function () {
          p.photos.push({ id: item.id, name: item.name, size: item.size, w: sz.w, h: sz.h, taken: item.taken, driveId: "" });
          refreshBadge();
          p.updated = item.taken; saveProjects();
          var url = URL.createObjectURL(blob); stripUrls.push(url);
          var im = document.createElement("img"); im.src = url; im.alt = "";
          $("cam-strip").appendChild(im); $("cam-strip").scrollLeft = 1e6;
          renderCamCount(); scheduleFlush(1500);
        });
      }).catch(function () { sessionShots--; renderCamCount(); toast(t("shotFail"), true); });
    });
  });
  $("cam-done").addEventListener("click", function () {
    var n = sessionShots;
    shotChain.then(function () {
      closeCamera(true);
      if (n) { refreshBadge(); toast(t("reviewToast", { n: n })); }
    });
  });
  $("cam-cancel").addEventListener("click", function () { shotChain.then(function () { closeCamera(true); }); });

  /* ---------------- save (coin, like the other apps) ---------------- */
  function saveProject(p, quiet) {
    p.savedAt = new Date().toISOString(); saveProjects();
    playSound("coin");
    queue.list().then(function (l) {
      var w = l.filter(function (x) { return x.projectId === p.id; }).length;
      toast(t("savedToast", { photos: photosText(p.photos.length) }) + (w ? " · " + t("waitingUpload", { n: w }) : " · " + t("allInDrive")));
    });
  }
  $("save-btn").addEventListener("click", function () { if (curProject && !curProject.remote) saveProject(curProject); });

  /* v1.5 review: unsaved photos of a project, and "Save & upload (N)". */
  function unsavedOf(p) {
    return queue.list().then(function (l) { return splitQueue(l).unsaved.filter(function (x) { return x.projectId === p.id; }); });
  }
  function renderReviewBar() {
    var p = curProject, bar = $("review-bar"); if (!bar) return;
    if (!p) { bar.classList.add("hidden"); return; }
    // v1.13: the card stays visible. Nothing to save (or a Drive-only project): calm card, muted disabled button.
    function idle() {
      bar.classList.remove("hidden"); bar.classList.add("is-idle");
      var b = $("review-save"); b.disabled = true; b.classList.add("is-muted");
      b.textContent = t("saveUpload");
    }
    if (p.remote) { idle(); return; }
    unsavedOf(p).then(function (l) {
      if (curProject !== p) return;
      if (!l.length) { idle(); return; }
      bar.classList.remove("hidden", "is-idle");
      var b = $("review-save"); b.disabled = false; b.classList.remove("is-muted");
      b.textContent = t("saveUploadN", { n: l.length });
      $("review-text").textContent = t("reviewHint", { n: l.length });
    });
  }
  function saveAndUpload(p) {
    return unsavedOf(p).then(function (l) {
      if (!l.length) return;
      // Mark released on the project first (persisted), so a restart keeps uploading them.
      l.forEach(function (it) { var ph = p.photos.filter(function (x) { return x.id === it.id; })[0]; if (ph) ph.released = true; });
      p.savedAt = new Date().toISOString();
      if (!saveProjects()) { l.forEach(function (it) { var ph = p.photos.filter(function (x) { return x.id === it.id; })[0]; if (ph) delete ph.released; }); return; }
      // v1.12: also mark the queue copies released (IndexedDB), so a Background Sync upload knows they are saved.
      var marked = Promise.all(l.map(function (it) { return queue.get(it.id).then(function (q) { if (q && !q.released) { q.released = true; return S.idbAdapter("ac-queue").put(q); } }); })).catch(function () {});
      marked.then(function () { registerBgSync(); });
      playSound("coin");
      // The unmarked originals are no longer needed once the photos are saved.
      l.forEach(function (it) { origAdapter.del(it.id).catch(function () {}); });
      if (!drive.ready()) toast(t("savedNoDrive", { n: l.length }), true);
      else if (!navigator.onLine) toast(t("savedOffline", { n: l.length }));
      else toast(t("savedUploading", { n: l.length }));
      refreshBadge(); renderReviewBar(); drawGrid();
      scheduleFlush(0);
    });
  }
  $("review-save").addEventListener("click", function () { if (curProject && !curProject.remote) saveAndUpload(curProject); });

  /* ---------------- project view ---------------- */
  var thumbCache = {};
  /* v1.9: sync light next to the area/date line.
     Synced: every photo is in Drive. Syncing: saved photos waiting/uploading. Unsaved: photos waiting for Save & upload.
     Not synced: an upload failed, a photo's phone copy is missing, or saved photos cannot upload (offline / Drive not connected). */
  function renderSync(p, l, sp, inQueue) {
    var el = $("proj-sync"); if (!el) return;
    var n = p.remote ? p.photos.length || p.count : p.photos.length;
    if (!n) { el.classList.add("hidden"); var e2 = $("review-sync"); if (e2) e2.classList.add("hidden"); return; }
    var state;
    if (p.remote) state = "synced";
    else {
      var mine = l.filter(function (x) { return x.projectId === p.id; });
      var uns = mine.filter(isUnsavedItem), wait = mine.filter(function (x) { return !isUnsavedItem(x); });
      var lost = p.photos.filter(function (x) { return !x.driveId && !inQueue[x.id] && String(x.id).indexOf("d-") !== 0; }).length;
      var failed = wait.some(function (x) { return (x.tries || 0) > 0 && x.lastError; });
      var notInDrive = p.photos.some(function (x) { return !x.driveId; });
      if (lost || failed) state = "error";
      else if (wait.length) state = (!navigator.onLine || !drive.ready()) ? "error" : "syncing";
      else if (uns.length) state = "unsaved";
      else if (!notInDrive) state = "synced";
      else state = "error";
    }
    el.classList.remove("hidden", "is-synced", "is-syncing", "is-unsaved", "is-error");
    el.classList.add("is-" + state);
    el.setAttribute("data-state", state);
    var label = t({ synced: "syncSynced", syncing: "syncSyncing", unsaved: "syncUnsaved", error: "syncError" }[state]);
    $("proj-sync-text").textContent = label;
    // v1.13: same light centered under the bottom Save & upload button
    var el2 = $("review-sync");
    if (el2) {
      el2.className = "proj-sync review-sync is-" + state;
      el2.setAttribute("data-state", state);
      $("review-sync-text").textContent = label;
    }
  }
  function renderProjectMeta() {
    var p = curProject; if (!p) return;
    queue.list().then(function (l) {
      var inQueue = {}; l.forEach(function (x) { inQueue[x.id] = 1; });
      var sp = splitQueue(l);
      var w = sp.waiting.filter(function (x) { return x.projectId === p.id; }).length;
      var uns = sp.unsaved.filter(function (x) { return x.projectId === p.id; }).length;
      var lost = p.remote ? 0 : p.photos.filter(function (x) { return !x.driveId && !inQueue[x.id] && String(x.id).indexOf("d-") !== 0; }).length;
      var n = p.remote ? p.count : p.photos.length, bytes = p.remote ? p.bytes : projectBytes(p);
      renderSync(p, l, sp, inQueue);
      $("proj-meta").textContent = photosText(n) + " · " + S.fmtBytes(bytes) + (uns ? " · " + t("unsavedN", { n: uns }) : "") + (w ? " · " + t("waitingUpload", { n: w }) : "") + (lost ? " · " + t("lostN", { n: lost }) : "") + (p.savedAt || p.remote || uns ? "" : " · " + t("notSaved"));
    });
  }
  /* Phone copy of a photo that is not marked as uploaded. If the phone copy is gone, look the photo up in its
     Drive folder by file name; when it is there, link it (the Drive copy is the real one) and use that. */
  function localOrDrive(ph, fromDrive) {
    return queue.get(ph.id).then(function (it) { return it && it.blob ? it.blob : null; }, function () { return null; }).then(function (b) {
      if (b) return b;
      var p = projectOfPhoto(ph);
      if (!p || !p.folderId || !drive.ready() || !navigator.onLine) throw new Error("missing");
      return drive.list(p.folderId).then(function (files) {
        reconcileDriveFiles(p, files);
        if (!ph.driveId) throw new Error("missing");
        if (curProject === p && !$("view-project").classList.contains("hidden")) { renderProjectMeta(); drawGrid(); }
        return fromDrive(ph.driveId);
      });
    });
  }
  function projectOfPhoto(ph) {
    return projects.filter(function (p) { return p.photos.indexOf(ph) >= 0; })[0] || (curProject && curProject.photos.indexOf(ph) >= 0 ? curProject : null);
  }
  /* Rotated copies of photos that are in Drive, kept on this phone (IndexedDB "ac-rot") and in memory.
     Shown instead of the Drive copy until Drive returns a picture with the same orientation, so a rotation
     is visible right away even if Drive serves the old content for a while. */
  var rotAdapter = S.idbAdapter("ac-rot"), rotMem = {};
  var origAdapter = S.idbAdapter("ac-orig"); // v1.5: unmarked copies of photos with markup, until Save
  function rotKey(ph) { return ph.driveId || ""; }
  function rotGet(ph) {
    var k = rotKey(ph); if (!k) return Promise.resolve(null);
    if (rotMem[k]) return Promise.resolve(rotMem[k]);
    return rotAdapter.get(k).then(function (r) { if (r && r.blob) { rotMem[k] = r; return r; } return null; }, function () { return null; });
  }
  function rotPut(ph, blob, w, h, edited) {
    var k = rotKey(ph); if (!k) return Promise.resolve();
    var r = { id: k, blob: blob, w: w, h: h, at: Date.now(), edited: !!edited }; rotMem[k] = r;
    return rotAdapter.put(r).catch(function () {});
  }
  function rotDrop(ph) { var k = rotKey(ph); delete rotMem[k]; return rotAdapter.del(k).catch(function () {}); }
  function blobDims(blob) {
    return createImageBitmap(blob, { imageOrientation: "none" }).then(function (b) { var d = { w: b.width, h: b.height }; if (b.close) b.close(); return d; });
  }
  /* Drive copy, unless a rotated copy is kept and Drive still serves the old orientation. */
  function driveOrRotated(ph, get) {
    return rotGet(ph).then(function (r) {
      if (!r) return get(ph.driveId);
      return get(ph.driveId).then(function (b) {
        if (r.edited) return sameBytes(b, r.blob).then(function (same) { if (same) { rotDrop(ph); return b; } return r.blob; });
        return blobDims(b).then(function (d) {
          var rotatedPortrait = r.h > r.w, drivePortrait = d.h > d.w;
          if (r.w === r.h || d.w === d.h || rotatedPortrait === drivePortrait) { rotDrop(ph); return b; } // Drive caught up
          return r.blob;
        }, function () { return r.blob; });
      }, function () { return r.blob; });
    });
  }
  function photoBlob(ph) {
    if (!ph.driveId) return localOrDrive(ph, function (id) { return driveOrRotated({ driveId: id }, function (x) { return drive.photo(x); }); });
    return driveOrRotated(ph, function (id) { return drive.photo(id); });
  }
  function thumbUrl(ph) {
    var k = ph.driveId || ph.id;
    if (thumbCache[k]) return Promise.resolve(thumbCache[k]);
    var pr = ph.driveId ? driveOrRotated(ph, function (id) { return drive.thumb(id); }) : localOrDrive(ph, function (id) { return driveOrRotated({ driveId: id }, function (x) { return drive.thumb(x); }); });
    return pr.then(function (b) { var u = URL.createObjectURL(b); thumbCache[ph.driveId || ph.id] = u; return u; });
  }
  function renderProject() {
    var p = curProject; if (!p) return;
    $("proj-title").textContent = p.client || p.base || p.folder;
    $("proj-area").textContent = areaLabel(p.area) + (p.created ? " · " + t("started", { date: fmtDate(p.created) }) : "");
    $("proj-path").textContent = t("drivePathLabel", { path: (p.path || []).join(" / ") });
    /* v1.5: the old Save Project card is replaced by Save & upload in the review bar */
    $("more-btn").classList.toggle("hidden", !!p.remote);
    $("export-result").classList.add("hidden");
    renderProjectMeta();
    renderReviewBar();
    renderExportSeg();
    drawGrid();
    if (p.folderId && drive.ready() && navigator.onLine) {
      drive.list(p.folderId).then(function (files) {
        if (curProject !== p) return;
        var added = reconcileDriveFiles(p, files);
        if (p.remote) { p.count = p.photos.length; p.bytes = projectBytes(p); }
        else if (added) saveProjects();
        if (added) { renderProjectMeta(); drawGrid(); }
        refreshBadge();
      }).catch(function () {});
    }
  }
  /* Match the Drive folder's files to this project's photos.
     A photo taken here that has no Drive id yet but whose file name is already in Drive (Drive saved it but the
     answer never reached the phone, or its id was not recorded) is linked to that Drive file instead of being
     added a second time, and its phone copy can then go. Other Drive files not listed yet are added. */
  function reconcileDriveFiles(p, files) {
    var changed = 0, byId = {}, byName = {};
    p.photos.forEach(function (x) { if (x.driveId) byId[x.driveId] = 1; });
    p.photos.forEach(function (x) { if (!x.driveId && x.name) byName[x.name] = x; });
    var linked = [];
    files.forEach(function (f) {
      if (byId[f.id]) return;
      var local = byName[f.name];
      if (local) {
        local.driveId = f.id; local.size = f.size || local.size; byId[f.id] = 1; delete byName[f.name]; linked.push(local.id); changed++;
        return;
      }
      p.photos.push({ id: "d-" + f.id, name: f.name, size: f.size, taken: f.created, driveId: f.id }); byId[f.id] = 1; changed++;
    });
    if (changed && !p.remote && !saveProjects()) return changed;
    linked.forEach(function (id) { queue.get(id).then(function (it) { if (it && !(it.hold && !itemReleasedRec(it))) queue.drop(id); }).catch(function () {}); });
    return changed;
  }
  function drawGrid() {
    var p = curProject, grid = $("proj-grid");
    var list = p.photos.slice().sort(function (a, b) { return a.taken < b.taken ? -1 : 1; });
    if (!list.length) { grid.innerHTML = '<p class="empty">' + escapeHtml(t("noPhotos")) + '</p>'; return; }
    grid.innerHTML = list.map(function (ph, i) {
      return '<button type="button" class="ph" data-ph="' + escapeHtml(ph.id) + '"><img alt=""><span class="ph-n">' + (i + 1) + "</span>" + (ph.driveId ? "" : '<span class="ph-q' + (unsavedBy[ph.id] ? " unsaved" : "") + '" title="' + escapeHtml(t("waitingTitle")) + '">⬆</span>') + "</button>";
    }).join("");
    var i = 0, els = grid.querySelectorAll("[data-ph]");
    function nextThumb() {
      if (i >= list.length) return;
      var ph = list[i], el = els[i]; i++;
      thumbUrl(ph).then(function (u) { var im = el.querySelector("img"); if (im) im.src = u; }, function () {
        el.classList.add("ph-missing");
        if (!ph.driveId && lostIds[ph.id] && !el.querySelector(".ph-lost")) {
          var d = document.createElement("span"); d.className = "ph-lost";
          d.innerHTML = '<span class="ph-lost-t">' + escapeHtml(t("lostTile")) + '</span><span class="ph-lost-b" role="button">' + escapeHtml(t("remove")) + "</span>";
          el.appendChild(d);
        } else if (!el.querySelector(".ph-lost")) {
          var d2 = document.createElement("span"); d2.className = "ph-lost"; d2.innerHTML = '<span class="ph-lost-t">' + escapeHtml(t("thumbFail")) + "</span>";
          el.appendChild(d2);
        }
      }).then(nextThumb);
    }
    nextThumb(); nextThumb(); nextThumb();
    // lostIds may not be known yet on first draw: refresh it, and redraw if a lost photo was not labelled
    lostPhotos().then(function (c) {
      var ids = {}; c.lost.forEach(function (x) { lostIds[x.ph.id] = 1; ids[x.ph.id] = 1; });
      var need = grid.querySelectorAll(".ph-missing");
      for (var k = 0; k < need.length; k++) { var id = need[k].getAttribute("data-ph"); if (ids[id] && !need[k].querySelector(".ph-lost-b")) { if (curProject === p) drawGrid(); break; } }
    });
  }
  function drawUnsavedMarks() {
    var grid = $("proj-grid");
    grid.querySelectorAll("[data-ph]").forEach(function (el) {
      var q = el.querySelector(".ph-q"); if (!q) return;
      var un = !!unsavedBy[el.getAttribute("data-ph")];
      q.classList.toggle("unsaved", un); q.textContent = un ? t("unsavedTag") : "⬆"; q.title = t(un ? "unsavedTitle" : "waitingTitle");
    });
  }
  function removeLostPhoto(ph) {
    var p = curProject; if (!p) return;
    confirmBox(t("confirmRemoveLost"), t("remove")).then(function (ok) {
      if (!ok) return;
      p.photos = p.photos.filter(function (x) { return x.id !== ph.id; }); saveProjects();
      queue.get(ph.id).then(function (it) { if (it) return queue.drop(ph.id); }).catch(function () {}).then(function () {
        toast(t("lostRemoved")); renderProject(); refreshBadge();
      });
    });
  }
  $("proj-grid").addEventListener("click", function (e) {
    var rb = e.target.closest(".ph-lost-b");
    if (rb) {
      var tile = rb.closest("[data-ph]");
      var lph = curProject && curProject.photos.filter(function (x) { return x.id === tile.getAttribute("data-ph"); })[0];
      if (lph) removeLostPhoto(lph);
      return;
    }
    var b = e.target.closest("[data-ph]"); if (!b) return;
    if (b.classList.contains("ph-missing") && !b.querySelector("img[src]")) return;
    var ph = curProject.photos.filter(function (x) { return x.id === b.getAttribute("data-ph"); })[0]; if (!ph) return;
    openViewer(ph);
  });

  /* ---------------- photo viewer: pinch zoom, pan, double-tap, swipe, rotate (v1.2) ---------------- */
  var vw = { list: [], idx: 0, scale: 1, tx: 0, ty: 0, url: null, token: 0, rotating: false };
  var VW_MAX = 6;
  function viewerPhotos() { return curProject ? curProject.photos.slice().sort(function (a, b) { return a.taken < b.taken ? -1 : 1; }) : []; }
  function vwApply(anim) {
    var img = $("viewer-img");
    img.classList.toggle("anim", !!anim);
    img.style.transform = "translate(" + vw.tx + "px," + vw.ty + "px) scale(" + vw.scale + ")";
  }
  function vwClamp() {
    var img = $("viewer-img"), st = $("viewer-stage");
    var w = img.offsetWidth * vw.scale, h = img.offsetHeight * vw.scale;
    var mx = Math.max(0, (w - st.clientWidth) / 2), my = Math.max(0, (h - st.clientHeight) / 2);
    vw.tx = Math.min(mx, Math.max(-mx, vw.tx)); vw.ty = Math.min(my, Math.max(-my, vw.ty));
    if (vw.scale <= 1.001) { vw.tx = 0; vw.ty = 0; }
  }
  function vwReset(anim) { vw.scale = 1; vw.tx = 0; vw.ty = 0; vwApply(anim); }
  function vwZoomAt(newScale, cx, cy, anim) {
    var st = $("viewer-stage"), r = st.getBoundingClientRect();
    var px = cx - r.left - r.width / 2, py = cy - r.top - r.height / 2;
    newScale = Math.min(VW_MAX, Math.max(1, newScale));
    var k = newScale / vw.scale;
    vw.tx = px - (px - vw.tx) * k; vw.ty = py - (py - vw.ty) * k;
    vw.scale = newScale;
    if (vw.scale <= 1.001) { vw.scale = 1; }
    vwClamp(); vwApply(anim);
  }
  function vwShow(keepScale) {
    var ph = vw.list[vw.idx]; if (!ph) return;
    var my = ++vw.token;
    $("viewer-name").textContent = ph.name || "";
    $("viewer-count").textContent = (vw.idx + 1) + " / " + vw.list.length;
    updateViewerTools();
    if (!keepScale) vwReset(false);
    photoBlob(ph).then(function (bl) {
      if (my !== vw.token) return;
      var u = URL.createObjectURL(bl), old = vw.url;
      vw.url = u; $("viewer-img").src = u;
      if (old) setTimeout(function () { URL.revokeObjectURL(old); }, 1000);
    }, function () { if (my === vw.token) toast(t(drive.ready() ? "photoLoadFail" : "photoNeedDrive"), true); });
  }
  function openViewer(ph) {
    vw.list = viewerPhotos();
    vw.idx = Math.max(0, vw.list.indexOf(ph));
    $("viewer").classList.remove("hidden"); document.body.classList.add("viewer-open");
    $("viewer-img").removeAttribute("src");
    vwReset(false); vwShow(true);
  }
  function closeViewer() {
    $("viewer").classList.add("hidden"); document.body.classList.remove("viewer-open");
    vw.token++;
    if (vw.url) { URL.revokeObjectURL(vw.url); vw.url = null; }
    $("viewer-img").removeAttribute("src");
  }
  function vwStep(d) {
    var n = vw.idx + d; if (n < 0 || n >= vw.list.length) { vwApply(true); return; }
    vw.idx = n; vwReset(false); vwShow(true);
  }
  $("viewer-close").addEventListener("click", closeViewer);
  (function () {
    var stage = $("viewer-stage"), pts = {}, nPts = 0;
    var start = null, pinch = null, moved = false, lastTap = 0, lastTapPos = null, swipeDx = 0;
    function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
    function two() { var k = Object.keys(pts); return [pts[k[0]], pts[k[1]]]; }
    stage.addEventListener("pointerdown", function (e) {
      stage.setPointerCapture && stage.setPointerCapture(e.pointerId);
      pts[e.pointerId] = { x: e.clientX, y: e.clientY }; nPts = Object.keys(pts).length;
      $("viewer-img").classList.remove("anim");
      if (nPts === 1) { start = { x: e.clientX, y: e.clientY, tx: vw.tx, ty: vw.ty, time: Date.now() }; moved = false; swipeDx = 0; pinch = null; }
      else if (nPts === 2) { var p = two(); pinch = { d: dist(p[0], p[1]), scale: vw.scale }; moved = true; }
    });
    stage.addEventListener("pointermove", function (e) {
      if (!pts[e.pointerId]) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      nPts = Object.keys(pts).length;
      if (nPts >= 2 && pinch) {
        var p = two(), d = dist(p[0], p[1]);
        if (pinch.d > 0) vwZoomAt(pinch.scale * d / pinch.d, (p[0].x + p[1].x) / 2, (p[0].y + p[1].y) / 2, false);
        return;
      }
      if (nPts === 1 && start) {
        var dx = e.clientX - start.x, dy = e.clientY - start.y;
        if (Math.abs(dx) > 8 || Math.abs(dy) > 8) moved = true;
        if (vw.scale > 1.001) { vw.tx = start.tx + dx; vw.ty = start.ty + dy; vwClamp(); vwApply(false); }
        else { swipeDx = dx; vw.tx = dx; vwApply(false); } // follow the finger while swiping
      }
    });
    function up(e) {
      if (!pts[e.pointerId]) return;
      delete pts[e.pointerId]; nPts = Object.keys(pts).length;
      if (nPts === 1) { var k = Object.keys(pts)[0]; start = { x: pts[k].x, y: pts[k].y, tx: vw.tx, ty: vw.ty, time: Date.now() }; pinch = null; return; }
      if (nPts > 0) return;
      pinch = null;
      if (!start) return;
      var dx = e.clientX - start.x, dy = e.clientY - start.y, dt = Date.now() - start.time;
      if (vw.scale <= 1.001) {
        vw.tx = 0;
        if (moved && Math.abs(swipeDx) > 50 && Math.abs(swipeDx) > Math.abs(dy)) { vwStep(swipeDx < 0 ? 1 : -1); start = null; return; }
        vwApply(true);
      }
      if (!moved && dt < 350) {
        var now = Date.now();
        if (lastTapPos && now - lastTap < 320 && Math.hypot(e.clientX - lastTapPos.x, e.clientY - lastTapPos.y) < 40) {
          lastTap = 0; lastTapPos = null;
          if (vw.scale > 1.001) vwReset(true); else vwZoomAt(2.5, e.clientX, e.clientY, true);
        } else { lastTap = now; lastTapPos = { x: e.clientX, y: e.clientY }; }
      }
      start = null;
    }
    stage.addEventListener("pointerup", up);
    stage.addEventListener("pointercancel", function (e) { delete pts[e.pointerId]; if (!Object.keys(pts).length) { if (vw.scale <= 1.001) vw.tx = 0; vwClamp(); vwApply(true); } });
    // desktop: wheel / trackpad zoom
    stage.addEventListener("wheel", function (e) { e.preventDefault(); vwZoomAt(vw.scale * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.clientX, e.clientY, false); }, { passive: false });
  })();

  /* v1.11: Rotate 90° counterclockwise (Victor: one CCW turn fixes a landscape shot) and save it for good: re-encode as JPEG (quality 0.8, longest side stays <= 2000 px).
     Still waiting to upload: replace the phone copy in the queue. Already in Drive: overwrite that same Drive file
     (same id and name) through the script's "replace" action; nothing is trashed. */
  function rotateBlob90(blob) {
    return createImageBitmap(blob, { imageOrientation: "none" }).then(function (bmp) {
      var c = document.createElement("canvas"); c.width = bmp.height; c.height = bmp.width;
      var g = c.getContext("2d");
      g.translate(0, c.height); g.rotate(-Math.PI / 2); g.drawImage(bmp, 0, 0);
      if (bmp.close) bmp.close();
      return new Promise(function (res, rej) { c.toBlob(function (b) { b ? res(b) : rej(new Error("rotate-failed")); }, "image/jpeg", JPEG_Q); });
    });
  }
  function forgetThumbs(ph) {
    [ph.id, ph.driveId].forEach(function (k) { if (k && thumbCache[k]) { URL.revokeObjectURL(thumbCache[k]); delete thumbCache[k]; } });
  }
  function sameBytes(a, b) {
    if (!a || !b || a.size !== b.size) return Promise.resolve(false);
    return Promise.all([a.arrayBuffer(), b.arrayBuffer()]).then(function (x) {
      var u = new Uint8Array(x[0]), v = new Uint8Array(x[1]);
      for (var i = 0; i < u.length; i++) if (u[i] !== v[i]) return false;
      return true;
    });
  }
  function replaceOnDrive(ph, p, nb, edited) {
    if (!drive.ready() || !navigator.onLine) return Promise.reject(new Error("offline-drive"));
    return drive.replace(ph.driveId, nb).then(function (res) {
      // v1.7: the script may have saved the edit as a new file (same name) and trashed the old one: follow the new id.
      if (res.fileId && res.fileId !== ph.driveId) {
        var oldId = ph.driveId;
        if (thumbCache[oldId]) { URL.revokeObjectURL(thumbCache[oldId]); delete thumbCache[oldId]; }
        rotAdapter.del(oldId).catch(function () {}); delete rotMem[oldId];
        ph.driveId = res.fileId;
        if (String(ph.id).indexOf('d-') === 0) ph.id = 'd-' + res.fileId;
      }
      ph.size = res.size || nb.size; if (!p.remote) saveProjects();
      return blobDims(nb).then(function (d) { ph.w = d.w; ph.h = d.h; return rotPut(ph, nb, d.w, d.h, edited); });
    }).then(function () {
      // confirm by reading the photo back from Drive (best effort; the kept copy covers a stale read)
      if (edited) return drive.photo(ph.driveId).then(function (b) { return sameBytes(b, nb); }).then(function (same) { if (same) return rotDrop(ph); }, function () {});
      return drive.photo(ph.driveId).then(blobDims).then(function (d) { if (d.w === ph.w && d.h === ph.h) return rotDrop(ph); }, function () {});
    }).then(function () { return "drive"; });
  }
  function rotateCurrent() {
    var ph = vw.list[vw.idx], p = curProject;
    if (!ph || !p || vw.rotating) return Promise.resolve();
    vw.rotating = true; $("viewer-rotate").disabled = true; $("viewer-busy").classList.remove("hidden");
    paused = true; // no upload of the old orientation while the new one is being saved
    var where = "";
    return queue.idle().then(function () { return photoBlob(ph); }).then(function (bl) { return rotateBlob90(bl); }).then(function (nb) {
      return queue.get(ph.id).then(function (it) {
        if (!ph.driveId && it) {
          return queue.replaceBlob(ph.id, nb, { w: ph.h, h: ph.w }).then(function (done) {
            if (!done && ph.driveId) return replaceOnDrive(ph, p, nb).then(function (w) { where = w; });
            if (!done) throw new Error("missing");
            ph.size = nb.size; saveProjects(); where = it.hold && !ph.released ? "local" : "queue";
            return rotateOrig(ph.id).then(function () { return blobDims(nb); }).then(function (d) { ph.w = d.w; ph.h = d.h; saveProjects(); });
          });
        }
        if (!ph.driveId) throw new Error("missing");
        if (!drive.ready() || !navigator.onLine) throw new Error("offline-drive");
        return replaceOnDrive(ph, p, nb).then(function (w) { where = w; });
      });
    }).then(function () {
      forgetThumbs(ph);
      $("viewer-busy").classList.add("hidden"); playSound("click");
      vwNote(t(where === "local" ? "rotatedLocal" : where === "queue" ? "rotatedQueued" : "rotated"));
      updateViewerTools();
      vwReset(false); vwShow(true);
      drawGrid(); renderProjectMeta();
    }).catch(function (e) {
      $("viewer-busy").classList.add("hidden");
      var m = String(e && e.message || e);
      if (m === "unknown_action") vwNote(t("rotateNeedScript"), true);
      else if (m === "offline-drive") vwNote(t("rotateOffline"), true);
      else if (/external_request|UrlFetchApp|permission/i.test(m)) vwNote(t("rotateNeedPermission"), true);
      else vwNote(t("rotateFail", { err: m }), true);
    }).then(function () {
      paused = false; vw.rotating = false; $("viewer-rotate").disabled = false; scheduleFlush(500); refreshBadge();
    });
  }
  $("viewer-rotate").addEventListener("click", rotateCurrent);
  /* Unmarked original kept for "Revert markup": rotate it along with the photo so a revert keeps the orientation. */
  function origGet(id) { return origAdapter.get(id).then(function (r) { return r && r.blob ? r : null; }, function () { return null; }); }
  function rotateOrig(id) {
    return origGet(id).then(function (r) {
      if (!r) return;
      return rotateBlob90(r.blob).then(function (b) { return blobDims(b).then(function (d) { return origAdapter.put({ id: id, blob: b, w: d.w, h: d.h }); }); });
    }).catch(function () {});
  }
  var vwNoteTimer = null;
  function vwNote(msg, warn) {
    var el = $("viewer-note"); if (!el) return;
    el.textContent = msg; el.classList.toggle("warn", !!warn); el.classList.add("show");
    if (vwNoteTimer) clearTimeout(vwNoteTimer);
    vwNoteTimer = setTimeout(function () { el.classList.remove("show"); }, warn ? 12000 : 3000);
  }
  window.__acMarkup = { shapes: function () { return JSON.parse(JSON.stringify(mk.shapes)); }, hist: function () { return (mk.hist || []).map(function (h) { return h.kind; }); } };
  window.__acViewer = { state: function () { return { idx: vw.idx, scale: vw.scale, tx: vw.tx, ty: vw.ty, n: vw.list.length, open: !$("viewer").classList.contains("hidden") }; }, rotate: rotateCurrent };

  $("more-btn").addEventListener("click", function () { if (curProject) openCamera(); });

  /* ---------------- delete project: Drive TRASH (30 days), never a permanent delete ---------------- */
  $("delete-btn").addEventListener("click", function () {
    var p = curProject; if (!p) return;
    var n = p.remote ? p.count : p.photos.length;
    var onDrive = p.remote || p.photos.some(function (x) { return x.driveId; }) || !!p.folderId;
    if (onDrive && !drive.ready()) { toast(t("deleteNeedDrive"), true); return; }
    confirmBox(t("confirmDelete", { title: projectTitle(p), photos: photosText(n) }) + (onDrive ? t("confirmDeleteDrive") : ""), t("delete")).then(function (ok) {
      if (!ok) return;
      busy(t("deleting"));
      paused = true; // no uploads into this folder while it is being trashed
      queue.idle().then(function () {
        return onDrive && p.folderId ? drive.trash(p.folderId) : null;
      }).then(function () {
        return p.remote ? null : queue.removeProject(p.id);
      }).then(function () {
        projects = projects.filter(function (x) { return x.id !== p.id; }); saveProjects();
        driveProjects = driveProjects.filter(function (x) { return x.folderId !== p.folderId; });
        curProject = null; unbusy(); toast(t("deleted")); renderProjects(); show("view-projects");
      }).catch(function (e) {
        unbusy(); toast(t("deleteFail", { err: e && e.message || e }), true);
      }).then(function () { paused = false; scheduleFlush(); refreshBadge(); });
    });
  });

  /* ---------------- export: Share / Download, PDF (4 per page) or JPEG ---------------- */
  var exportFormat = settings.exportFormat || "pdf", lastFiles = null;
  function renderExportSeg() {
    document.querySelectorAll("[data-export]").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-value") === exportFormat); });
    var base = exportBase(curProject);
    var nPh = curProject ? (curProject.remote ? (curProject.photos.length || curProject.count || 0) : curProject.photos.length) : 0;
    var pages = Math.max(1, Math.ceil(nPh / 4));
    $("export-name").textContent = !curProject ? "" : exportFormat === "pdf" ? t("fileWillBe", { name: base + ".pdf" })
      : pages > 1 ? t("jpegWillBePages", { name: base, n: pages }) : t("jpegWillBe", { name: base });
  }
  document.querySelectorAll("[data-export]").forEach(function (b) {
    b.addEventListener("click", function () { exportFormat = b.getAttribute("data-value"); settings.exportFormat = exportFormat; saveSettings(); renderExportSeg(); });
  });
  function exportBase(p) { return p ? "Artistry Pavers Photos - " + p.folder : ""; }
  function fmtDate(iso, en) { var d = new Date(iso); return isNaN(d) ? "" : d.toLocaleDateString(!en && isEs() ? "es-US" : "en-US", { month: "short", day: "numeric", year: "numeric" }); }
  function fmtTime(iso, en) { var d = new Date(iso); return isNaN(d) ? "" : d.toLocaleString(!en && isEs() ? "es-US" : "en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }); }
  async function buildExport(p) {
    var list = p.photos.slice().sort(function (a, b) { return a.taken < b.taken ? -1 : 1; });
    if (!list.length) throw new Error(t("noPhotosExport"));
    var blobs = [];
    for (var i = 0; i < list.length; i++) {
      busy(t("gettingPhoto", { i: i + 1, n: list.length }));
      blobs.push(await photoBlob(list[i]));
    }
    var base = exportBase(p);
    var dates = list.map(function (x) { return fmtDate(x.taken, true); }).filter(Boolean);
    var date = dates[0] === dates[dates.length - 1] ? dates[0] : dates[0] + " – " + dates[dates.length - 1];
    var client = (p.client || p.base || p.folder) + (p.area ? "  ·  " + p.area : "");
    if (exportFormat === "jpeg") {
      // v1.10: JPEG export = 4 photos per page sheets, same layout as the PDF.
      busy(t("makingJpeg"));
      var jp = [];
      for (var q = 0; q < blobs.length; q++) jp.push({ blob: blobs[q], label: (q + 1) + ". " + (p.area || "") + " · " + fmtTime(list[q].taken, true) });
      var sheets = await window.CamPdf.buildProjectJpegSheets({ client: client, street: p.street, date: date, photos: jp });
      if (sheets.some(function (b) { return !b; })) throw new Error("jpeg-sheet-failed");
      return sheets.map(function (b, i) { return new File([b], base + (sheets.length > 1 ? " - Page " + (i + 1) : "") + ".jpg", { type: "image/jpeg" }); });
    }
    busy(t("makingPdf"));
    var photos = [];
    for (var j = 0; j < blobs.length; j++) photos.push({ bytes: new Uint8Array(await blobs[j].arrayBuffer()), label: (j + 1) + ". " + (p.area || "") + " · " + fmtTime(list[j].taken, true) });
    var bytes = await window.CamPdf.buildProjectPdf(window.PDFLib, { title: base, client: client, street: p.street, date: date, photos: photos });
    return [new File([bytes], base + ".pdf", { type: "application/pdf" })];
  }
  function canShareFiles(files) { try { return !!(navigator.share && navigator.canShare && navigator.canShare({ files: files })); } catch (e) { return false; } }
  function shareFiles(files) {
    if (!canShareFiles(files)) { downloadFiles(files); return Promise.resolve(); }
    return navigator.share({ files: files, title: files.length === 1 ? files[0].name : exportBase(curProject) }).catch(function (e) { if (!e || e.name !== "AbortError") downloadFiles(files); });
  }
  function downloadFiles(files) {
    files.forEach(function (f, i) {
      setTimeout(function () {
        var u = URL.createObjectURL(f), a = document.createElement("a");
        a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
      }, i * 400);
    });
  }
  $("export-btn").addEventListener("click", function () {
    var p = curProject; if (!p) return;
    buildExport(p).then(function (files) {
      unbusy(); lastFiles = files;
      $("export-result-text").textContent = files.length === 1 ? files[0].name : t("jpegReady", { n: files.length });
      $("export-result").classList.remove("hidden");
      return shareFiles(files);
    }).catch(function (e) { unbusy(); toast(drive.ready() || !navigator.onLine ? t("exportFail", { err: e && e.message || e }) : t("exportNeedDrive"), true); });
  });
  $("share-again").addEventListener("click", function () { if (lastFiles) shareFiles(lastFiles); });
  $("download-again").addEventListener("click", function () { if (lastFiles) downloadFiles(lastFiles); });

  /* ---------------- project list (photo count + size) ---------------- */
  var driveProjects = [], projStatus = "";
  /* v1.14: Projects screen = Artistry AR style collapsible folders (Driveways, Pool Decks, Walkways, Patios, Extensions). */
  var FOLDER_AREAS = ["Driveway", "Pool Deck", "Walkway", "Patio", "Extension"];
  var openFolder = null; // one folder open at a time, like AR
  function folderLabel(a) { return a === "Other" ? t("f_Other") : t("f_" + a); }
  function areaKey(a) { return (D.canonArea && D.canonArea(a)) || ""; }
  function allProjectRows() {
    var known = {};
    var rows = projects.filter(function (p) { return p.photos.length || p.savedAt; }).map(function (p) {
      if (p.folderId) known[p.folderId] = 1; known[p.folder] = 1; return p;
    });
    driveProjects.forEach(function (r) {
      if (known[r.folderId] || known[D.parsePath(r.path).folder]) return;
      rows.push(remoteRow(r));
    });
    rows.sort(function (a, b) { return (a.updated || "") < (b.updated || "") ? 1 : -1; });
    return rows;
  }
  function rowSyncState(p, l, inQueue) {
    if (p.remote) return "synced";
    if (!p.photos.length) return "";
    var mine = l.filter(function (x) { return x.projectId === p.id; });
    var uns = mine.filter(isUnsavedItem), wait = mine.filter(function (x) { return !isUnsavedItem(x); });
    var lost = p.photos.filter(function (x) { return !x.driveId && !inQueue[x.id] && String(x.id).indexOf("d-") !== 0; }).length;
    var failed = wait.some(function (x) { return (x.tries || 0) > 0 && x.lastError; });
    if (lost || failed) return "error";
    if (wait.length) return (!navigator.onLine || !drive.ready()) ? "error" : "syncing";
    if (uns.length) return "unsaved";
    if (!p.photos.some(function (x) { return !x.driveId; })) return "synced";
    return "error";
  }
  function renderProjects() {
    var box = $("proj-list");
    queue.list().then(function (l) {
      if ($("proj-list") !== box) return;
      var inQueue = {}; l.forEach(function (x) { inQueue[x.id] = 1; });
      var rows = allProjectRows();
      var groups = { Other: [] };
      FOLDER_AREAS.forEach(function (a) { groups[a] = []; });
      rows.forEach(function (p) { var k = areaKey(p.area); groups[k || "Other"].push(p); });
      var cats = FOLDER_AREAS.concat(groups.Other.length ? ["Other"] : []);
      box.innerHTML = cats.map(function (a) {
        var list = groups[a], open = openFolder === a, label = folderLabel(a);
        var body = "";
        if (open) {
          body = '<div class="folder-body">' + (list.length ? list.map(function (p) {
            var n = p.remote ? p.count : p.photos.length, bytes = p.remote ? p.bytes : projectBytes(p);
            var local = p.remote ? 0 : p.photos.filter(function (x) { return !x.driveId && !unsavedBy[x.id]; }).length;
            var uns = p.remote ? 0 : p.photos.filter(function (x) { return !x.driveId && unsavedBy[x.id]; }).length;
            var st = rowSyncState(p, l, inQueue);
            var sub = [p.street, p.created ? fmtDate(p.created) : ""].filter(Boolean).join(" · ");
            return '<div class="proj-row folder-row" data-proj="' + escapeHtml(p.id) + '" role="button" tabindex="0">' +
              '<span class="fr-main"><span class="pr-name">' + escapeHtml(p.client || p.base || p.folder) + '</span>' +
              (sub ? '<span class="fr-sub">' + escapeHtml(sub) + '</span>' : "") +
              '<span class="pr-meta">' + (st ? '<span class="status-dot row-dot is-' + st + '" aria-hidden="true"></span>' : "") +
              photosText(n) + " · " + S.fmtBytes(bytes) + (uns ? " · " + t("unsavedN", { n: uns }) : "") + (local ? " · " + t("nWaiting", { n: local }) : "") + "</span></span>" +
              '<span class="fr-menu-wrap"><button type="button" class="fr-menu" data-menu="' + escapeHtml(p.id) + '" aria-label="' + escapeHtml(t("projectMenu")) + '" aria-haspopup="true">⋮</button>' +
              '<span class="fr-pop hidden" role="menu"><button type="button" role="menuitem" data-act="open">' + escapeHtml(t("menuOpen")) + '</button>' +
              '<button type="button" role="menuitem" data-act="jpeg">' + escapeHtml(t("exportJpeg")) + '</button>' +
              '<button type="button" role="menuitem" data-act="pdf">' + escapeHtml(t("exportPdf")) + '</button>' +
              '<span class="fr-div"></span><button type="button" role="menuitem" class="danger" data-act="delete">' + escapeHtml(t("deleteProject")) + "</button></span></span></div>";
          }).join("") : '<p class="folder-empty">' + escapeHtml(t("noProjectsIn", { name: label })) + "</p>") + "</div>";
        }
        return '<div class="folder' + (open ? " open" : "") + '" data-folder="' + escapeHtml(a) + '">' +
          '<button type="button" class="folder-head" data-toggle="' + escapeHtml(a) + '" aria-expanded="' + open + '">' +
          '<span class="folder-chev" aria-hidden="true"></span><span class="folder-title">' + escapeHtml(label) + '</span>' +
          '<span class="folder-count">' + list.length + "</span></button>" + body + "</div>";
      }).join("");
      box._rows = rows;
    });
  }
  function closeMenus() { document.querySelectorAll("#proj-list .fr-pop").forEach(function (m) { m.classList.add("hidden"); }); }
  function findRow(id) { return ($("proj-list")._rows || []).filter(function (x) { return x.id === id; })[0] || null; }
  function openProjectRow(p) { curProject = p; renderProject(); renderExportSeg(); show("view-project"); }
  function exportFromList(p, fmt) {
    openProjectRow(p);
    var tries = 0;
    (function wait() {
      // Drive-only projects load their photo list first.
      if (p.remote && !p.photos.length && tries++ < 40) { setTimeout(wait, 250); return; }
      exportFormat = fmt; settings.exportFormat = fmt; saveSettings(); renderExportSeg();
      $("export-btn").click();
    })();
  }
  $("proj-list").addEventListener("click", function (e) {
    var tg = e.target.closest("[data-toggle]");
    if (tg) { var a = tg.getAttribute("data-toggle"); openFolder = openFolder === a ? null : a; closeMenus(); renderProjects(); return; }
    var act = e.target.closest("[data-act]");
    if (act) {
      var row = act.closest("[data-proj]"), p = row && findRow(row.getAttribute("data-proj"));
      closeMenus(); if (!p) return;
      var a2 = act.getAttribute("data-act");
      if (a2 === "open") openProjectRow(p);
      else if (a2 === "pdf" || a2 === "jpeg") exportFromList(p, a2);
      else if (a2 === "delete") { curProject = p; $("delete-btn").click(); }
      return;
    }
    var mb = e.target.closest("[data-menu]");
    if (mb) {
      var pop = mb.parentNode.querySelector(".fr-pop"), wasOpen = !pop.classList.contains("hidden");
      closeMenus(); pop.classList.toggle("hidden", wasOpen); e.stopPropagation(); return;
    }
    if (e.target.closest(".fr-pop")) return;
    var b = e.target.closest("[data-proj]"); if (!b) return;
    var pr = findRow(b.getAttribute("data-proj")); if (!pr) return;
    openProjectRow(pr);
  });
  document.addEventListener("click", function (e) { if (!e.target.closest(".fr-menu-wrap")) closeMenus(); });
  $("refresh-projects").addEventListener("click", loadDriveProjects);
  function loadDriveProjects() {
    if (!drive.ready() || !navigator.onLine) { projStatus = drive.ready() ? "listOffline" : "listNoDrive"; $("proj-status").textContent = t(projStatus); return; }
    projStatus = "checkingDrive"; $("proj-status").textContent = t(projStatus);
    drive.projects().then(function (l) { driveProjects = l; projStatus = "upToDate"; $("proj-status").textContent = t(projStatus); renderProjects(); },
      function () { projStatus = "listDriveFail"; $("proj-status").textContent = t(projStatus); });
  }
  $("go-projects").addEventListener("click", loadDriveProjects);

  /* ---------------- settings ---------------- */
  function renderStorage() {
    var el = $("storage-info");
    var parts = [];
    if (unsavedN) parts.push(t("unsavedN", { n: unsavedN }));
    parts.push(t("waitingUpload", { n: waiting }));
    if (lastError && waiting) parts.push(t("lastTry", { err: lastError }));
    el.textContent = parts.join(" · ");
    var base = el.textContent;
    if (navigator.storage && navigator.storage.persisted) navigator.storage.persisted().then(function (p) { el.textContent = base + (p ? " · " + t("storageOn") : " · " + t("storageOff")); });
  }
  function renderSettings() {
    var c = sharedConn(), d = readJson(DRIVE_KEY, {}) || {};
    $("sheet-url").value = c.url; $("sheet-key").value = c.key;
    $("drive-url").value = d.url || ""; $("drive-key").value = d.key || "";
    $("drive-state").textContent = t(drive.ready() ? "driveConnected" : "driveNotYet");
    $("version-label").textContent = "Artistry Cam · " + APP_VERSION;
    renderStorage(); renderSettingsSegs();
  }
  $("sheet-save").addEventListener("click", function () {
    writeJson(SUITE_CONN_KEY, { url: $("sheet-url").value.trim(), key: $("sheet-key").value.trim() }); mirrorConn();
    toast(t("sheetSaved")); renderSettings();
  });
  $("sheet-test").addEventListener("click", function () {
    writeJson(SUITE_CONN_KEY, { url: $("sheet-url").value.trim(), key: $("sheet-key").value.trim() }); mirrorConn();
    sheetRequest("ping").then(function () { toast(t("sheetOk")); }, function (e) { toast(t("sheetLabel") + ": " + t(e.message === "unauthorized" ? "wrongKey" : "couldNotConnect"), true); });
  });
  $("drive-test").addEventListener("click", function () {
    writeJson(DRIVE_KEY, { url: $("drive-url").value.trim(), key: $("drive-key").value.trim() }); mirrorConn();
    renderSettings(); refreshBadge();
    if (!drive.ready()) { toast(t("driveNeedUrl"), true); return; }
    drive.ping().then(function () { toast(t("driveOk")); scheduleFlush(0); }, function (e) { toast(t("driveLabel") + ": " + t(e.message === "unauthorized" ? "wrongKey" : "couldNotConnect"), true); });
  });
  $("upload-now").addEventListener("click", function () { if (!drive.ready()) { toast(t("driveNotConnectedYet"), true); return; } toast(t("uploading")); scheduleFlush(0); });

  /* ---------------- updates (same rule as Estimates v1.7) ---------------- */
  var pendingUpdate = false;
  function showUpdateBar() { $("as-update-bar").classList.remove("hidden"); document.body.classList.add("has-update-bar"); }
  $("as-update-bar").addEventListener("click", function () { location.reload(); });
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    var hadController = !!navigator.serviceWorker.controller, reloading = false;
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      if (!hadController || reloading) { hadController = true; return; }
      if (stream || !$("busy").classList.contains("hidden")) { pendingUpdate = true; if (!stream) showUpdateBar(); return; }
      reloading = true; location.reload();
    });
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).then(function (reg) {
        document.addEventListener("visibilitychange", function () { if (!document.hidden) reg.update().catch(function () {}); });
      }).catch(function () {});
    });
  }

  function renderSettingsSegs() {
    document.querySelectorAll("[data-setting]").forEach(function (b) {
      var k = b.getAttribute("data-setting"), v = k === "sound" ? (muted() ? "off" : "on") : settings[k];
      var on = b.getAttribute("data-value") === v;
      b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  function applyLanguage() {
    applyStaticText();
    if (!$("view-projects").classList.contains("hidden")) renderProjects();
    if (!$("view-new").classList.contains("hidden")) { renderAreaChips(); updateFolderHint(); if (!$("pick-panel").classList.contains("hidden")) renderPickList(); }
    if (curProject && !$("view-project").classList.contains("hidden")) renderProject();
    if (!$("view-projects").classList.contains("hidden")) { renderProjects(); if (projStatus) $("proj-status").textContent = t(projStatus); }
    if (curProject && !$("cam").classList.contains("hidden")) { $("cam-title").textContent = projectTitle(curProject); renderCamCount(); }
    if (chooseInfo && !$("choose").classList.contains("hidden")) $("choose-msg").textContent = chooseInfo.n === 1 ? t("hasOne", { base: chooseInfo.base, area: areaLabel(chooseInfo.area) }) : t("hasMany", { base: chooseInfo.base, n: chooseInfo.n, area: areaLabel(chooseInfo.area) });
    refreshBadge();
    renderSettings();
  }
  $("view-settings").addEventListener("click", function (e) {
    var b = e.target.closest("[data-setting]"); if (!b) return;
    var k = b.getAttribute("data-setting");
    settings[k] = b.getAttribute("data-value"); saveSettings();
    if (k === "theme") applyTheme();
    if (k === "lang") applyLanguage();
    if (k === "sound") updateMuteUi();
    renderSettingsSegs();
  });

  /* ---------------- start ---------------- */
  $("start-version").textContent = APP_VERSION;
  applyTheme(); applyLanguage(); updateMuteUi(); renderExportSeg(); askPersist(); refreshBadge();
  mirrorConn(); mirrorProjects();
  applyReceipts().then(function (n) { if (n) refreshFromBackground(); scheduleFlush(1000); registerBgSync(); });

  /* ---------------- markup editor (v1.5) ---------------- */
  var MK_COLORS = [["red", "#e53935"], ["yellow", "#ffeb3b"], ["white", "#ffffff"], ["black", "#111111"], ["gold", "#d4a843"], ["green", "#4f9a5b"], ["blue", "#1e6bff"]];
  var MK_WIDTHS = [0.004, 0.008, 0.015]; // share of the photo's longest side
  var mk = { ph: null, bmp: null, shapes: [], tool: "pen", color: "#e53935", width: 1, scale: 1, tx: 0, ty: 0, fit: 1, cur: null, textAt: null, saving: false, driveBase: null };
  function mkCanvas() { return $("mk-canvas"); }
  function mkRender() {
    var c = mkCanvas(), g = c.getContext("2d");
    if (!mk.bmp) return;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(mk.bmp, 0, 0, c.width, c.height);
    mk.shapes.concat(mk.cur ? [mk.cur] : []).forEach(function (s) { mkDrawShape(g, s, c.width, c.height); });
    c.style.transform = "translate(" + mk.tx + "px," + mk.ty + "px) scale(" + mk.scale + ")";
  }
  function mkDrawShape(g, s, W, H) {
    var lw = Math.max(2, s.width * Math.max(W, H));
    g.save();
    g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = s.color; g.fillStyle = s.color; g.lineWidth = lw;
    if (s.type === "pen") {
      var p = s.pts;
      if (p.length === 1) { g.beginPath(); g.arc(p[0].x, p[0].y, lw / 2, 0, Math.PI * 2); g.fill(); }
      else { g.beginPath(); g.moveTo(p[0].x, p[0].y); for (var i = 1; i < p.length; i++) g.lineTo(p[i].x, p[i].y); g.stroke(); }
    } else if (s.type === "arrow") {
      var dx = s.x2 - s.x1, dy = s.y2 - s.y1, len = Math.hypot(dx, dy);
      if (len > 1) {
        var head = Math.max(lw * 3.2, Math.min(len * 0.4, lw * 6)), a = Math.atan2(dy, dx);
        var bx = s.x2 - Math.cos(a) * head * 0.8, by = s.y2 - Math.sin(a) * head * 0.8;
        g.beginPath(); g.moveTo(s.x1, s.y1); g.lineTo(bx, by); g.stroke();
        g.beginPath(); g.moveTo(s.x2, s.y2);
        g.lineTo(s.x2 - head * Math.cos(a - Math.PI / 7), s.y2 - head * Math.sin(a - Math.PI / 7));
        g.lineTo(s.x2 - head * Math.cos(a + Math.PI / 7), s.y2 - head * Math.sin(a + Math.PI / 7));
        g.closePath(); g.fill();
      }
    } else if (s.type === "text") {
      var fs = mkTextFs(s, W, H), b = mkTextBox(s);
      g.font = "700 " + fs + "px -apple-system, Roboto, sans-serif"; g.textBaseline = "top";
      g.lineWidth = Math.max(2, fs / 7); g.strokeStyle = s.color === "#111111" ? "#ffffff" : "rgba(0,0,0,.75)";
      if (s.rot || (s.ts && s.ts !== 1)) {
        // v1.7: rotated / resized label: (x, y) stays the unrotated top-left; draw around the center
        g.translate(s.x + b.w0 / 2, s.y + b.h0 / 2); g.rotate(s.rot || 0);
        g.strokeText(s.text, -b.w / 2, -b.h / 2); g.fillText(s.text, -b.w / 2, -b.h / 2);
      } else { g.strokeText(s.text, s.x, s.y); g.fillText(s.text, s.x, s.y); }
      if (mk.xform && mk.xform.s === s) { // show a frame while two fingers turn / resize it
        g.lineWidth = Math.max(2, Math.max(W, H) / 400); g.strokeStyle = "rgba(232,195,122,.95)"; g.setLineDash([fs / 3, fs / 4]);
        if (!(s.rot || (s.ts && s.ts !== 1))) { g.translate(s.x + b.w0 / 2, s.y + b.h0 / 2); }
        g.strokeRect(-b.w / 2 - fs * 0.2, -b.h / 2 - fs * 0.15, b.w + fs * 0.4, b.h + fs * 0.3);
      }
    }
    g.restore();
  }
  /* v1.6: text labels (and arrows) can be dragged. Undo steps back adds and moves. */
  function mkHist() { if (!mk.hist) mk.hist = []; return mk.hist; }
  function mkPush(shape) { mk.shapes.push(shape); mkHist().push({ kind: "add" }); }
  function mkTextFs(s, W, H) { return Math.max(14, s.width * Math.max(W, H) * 5.2) * (s.ts || 1); }
  /* Box of a text label: x,y = unrotated top-left, w0/h0 = unscaled size, w/h = scaled size. */
  function mkTextBox(s) {
    var c = mkCanvas(), g = c.getContext("2d"), fs0 = Math.max(14, s.width * Math.max(c.width, c.height) * 5.2), k = s.ts || 1;
    g.save(); g.font = "700 " + fs0 + "px -apple-system, Roboto, sans-serif"; var w0 = g.measureText(s.text).width; g.restore();
    var h0 = fs0 * 1.2;
    return { x: s.x, y: s.y, w0: w0, h0: h0, w: w0 * k, h: h0 * k };
  }
  function mkTextHit(s, p, tol) {
    var b = mkTextBox(s), cx = s.x + b.w0 / 2, cy = s.y + b.h0 / 2, r = -(s.rot || 0);
    var dx = p.x - cx, dy = p.y - cy;
    var lx = dx * Math.cos(r) - dy * Math.sin(r), ly = dx * Math.sin(r) + dy * Math.cos(r);
    return Math.abs(lx) <= b.w / 2 + tol && Math.abs(ly) <= b.h / 2 + tol;
  }
  function mkSegDist(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy;
    var t = l2 ? Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l2)) : 0;
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }
  /* Topmost movable object under the finger. tol = finger slack in photo pixels. */
  function mkHitMovable(p, tol) {
    var c = mkCanvas();
    for (var i = mk.shapes.length - 1; i >= 0; i--) {
      var s = mk.shapes[i];
      if (s.type === "text") {
        if (mkTextHit(s, p, tol)) return s;
      } else if (s.type === "arrow") {
        var lw = Math.max(2, s.width * Math.max(c.width, c.height));
        if (mkSegDist(p.x, p.y, s.x1, s.y1, s.x2, s.y2) <= tol + lw) return s;
      }
    }
    return null;
  }
  function mkFingerTol() {
    var c = mkCanvas(), r = c.getBoundingClientRect();
    return 22 * (r.width ? c.width / r.width : 1); // ~22 screen px
  }
  function mkLayout() {
    var c = mkCanvas(), st = $("mk-stage");
    var k = Math.min(st.clientWidth / c.width, st.clientHeight / c.height) || 1;
    mk.fit = k;
    c.style.width = Math.round(c.width * k) + "px"; c.style.height = Math.round(c.height * k) + "px";
  }
  function mkPoint(e) {
    var c = mkCanvas(), r = c.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * c.width, y: (e.clientY - r.top) / r.height * c.height };
  }
  function mkToolsUi() {
    $("mk-colors").innerHTML = MK_COLORS.map(function (c) {
      return '<button type="button" class="mk-color' + (c[1] === mk.color ? " on" : "") + '" data-color="' + c[1] + '" aria-label="' + escapeHtml(t("color_" + c[0])) + '" style="background:' + c[1] + '"></button>';
    }).join("");
    document.querySelectorAll("#mk-tool-row [data-tool]").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-tool") === mk.tool); });
    document.querySelectorAll("#mk-widths [data-w]").forEach(function (b) { b.classList.toggle("on", +b.getAttribute("data-w") === mk.width); });
    $("mk-undo").disabled = !(mk.hist && mk.hist.length) && !mk.shapes.length;
  }
  function mkNote(msg) { var el = $("mk-note"); el.textContent = msg; el.classList.add("show"); setTimeout(function () { el.classList.remove("show"); }, 8000); }
  function openMarkup() {
    var ph = vw.list[vw.idx]; if (!ph || vw.rotating) return;
    mk.ph = ph; mk.shapes = []; mk.hist = []; mk.drag = null; mk.xform = null; mk.cur = null; mk.scale = 1; mk.tx = 0; mk.ty = 0; mk.textAt = null; mk.saving = false;
    $("mk-text-entry").classList.add("hidden");
    $("mk-busy").classList.remove("hidden");
    $("markup").classList.remove("hidden");
    photoBlob(ph).then(function (bl) { mk.baseBlob = bl; return createImageBitmap(bl, { imageOrientation: "none" }); }).then(function (bmp) {
      if (mk.bmp && mk.bmp.close) mk.bmp.close();
      mk.bmp = bmp;
      var c = mkCanvas(); c.width = bmp.width; c.height = bmp.height;
      mkLayout(); mkToolsUi(); mkRender();
      $("mk-busy").classList.add("hidden");
    }, function () { $("mk-busy").classList.add("hidden"); closeMarkup(); vwNote(t("photoLoadFail"), true); });
  }
  function closeMarkup() {
    $("markup").classList.add("hidden");
    mk.shapes = []; mk.cur = null;
    if (mk.bmp && mk.bmp.close) mk.bmp.close();
    mk.bmp = null;
  }
  window.addEventListener("resize", function () { if (!$("markup").classList.contains("hidden") && mk.bmp) { mkLayout(); mkRender(); } });
  $("viewer-markup").addEventListener("click", openMarkup);
  $("mk-cancel").addEventListener("click", function () {
    if (mk.saving) return;
    if (!mk.shapes.length) { closeMarkup(); return; }
    confirmBox(t("discardMarkup"), t("discard")).then(function (ok) { if (ok) closeMarkup(); });
  });
  $("mk-undo").addEventListener("click", function () {
    var h = mkHist().pop();
    if (h && h.kind === "move") mkRestore(h);
    else if (h && h.kind === "add") mk.shapes.pop();
    else if (h && h.kind === "clear") { mk.shapes = h.shapes; mk.hist = h.hist; }
    mkToolsUi(); mkRender();
  });
  $("mk-clear").addEventListener("click", function () {
    if (!mk.shapes.length) return;
    mkHist().push({ kind: "clear", shapes: mk.shapes.slice(), hist: mkHist().slice() });
    mk.shapes = []; mkToolsUi(); mkRender();
  });
  $("mk-tool-row").addEventListener("click", function (e) { var b = e.target.closest("[data-tool]"); if (!b) return; mk.tool = b.getAttribute("data-tool"); mkToolsUi(); });
  $("mk-colors").addEventListener("click", function (e) { var b = e.target.closest("[data-color]"); if (!b) return; mk.color = b.getAttribute("data-color"); mkToolsUi(); });
  $("mk-widths").addEventListener("click", function (e) { var b = e.target.closest("[data-w]"); if (!b) return; mk.width = +b.getAttribute("data-w"); mkToolsUi(); });

  function mkRestore(d) {
    Object.keys(d.snap).forEach(function (k) { d.s[k] = d.snap[k]; });
  }
  function mkAddText() {
    var v = $("mk-text-input").value.trim();
    if (v && mk.textAt) { mkPush({ type: "text", text: v, x: mk.textAt.x, y: mk.textAt.y, color: mk.color, width: MK_WIDTHS[mk.width] }); }
    mk.textAt = null; $("mk-text-entry").classList.add("hidden"); $("mk-text-input").blur();
    mkToolsUi(); mkRender();
  }
  $("mk-text-ok").addEventListener("click", mkAddText);
  $("mk-text-input").addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); mkAddText(); } });

  (function () {
    var stage = $("mk-stage"), pts = {}, pinch = null, drawing = false, multi = false;
    function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
    function two() { var k = Object.keys(pts); return [pts[k[0]], pts[k[1]]]; }
    function clampMk() {
      var c = mkCanvas(), w = c.offsetWidth * mk.scale, h = c.offsetHeight * mk.scale;
      var mx = Math.max(0, (w - stage.clientWidth) / 2 + 40), my = Math.max(0, (h - stage.clientHeight) / 2 + 40);
      mk.tx = Math.min(mx, Math.max(-mx, mk.tx)); mk.ty = Math.min(my, Math.max(-my, mk.ty));
      if (mk.scale <= 1.001) { mk.scale = 1; mk.tx = 0; mk.ty = 0; }
    }
    stage.addEventListener("pointerdown", function (e) {
      if (!mk.bmp || mk.saving) return;
      if (e.target.closest && e.target.closest(".mk-text-entry")) return;
      stage.setPointerCapture && stage.setPointerCapture(e.pointerId);
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var n = Object.keys(pts).length;
      if (n === 1) {
        multi = false;
        var p = mkPoint(e);
        if (mk.textAt) mkAddText(); // a label being typed is placed first
        var hit = mkHitMovable(p, mkFingerTol());
        if (hit) {
          var snap = hit.type === "text" ? { x: hit.x, y: hit.y } : { x1: hit.x1, y1: hit.y1, x2: hit.x2, y2: hit.y2 };
          mk.drag = { s: hit, p0: p, snap: snap, moved: false }; mk.cur = null; drawing = true;
        }
        else if (mk.tool === "pen") { mk.cur = { type: "pen", pts: [p], color: mk.color, width: MK_WIDTHS[mk.width] }; drawing = true; }
        else if (mk.tool === "arrow") { mk.cur = { type: "arrow", x1: p.x, y1: p.y, x2: p.x, y2: p.y, color: mk.color, width: MK_WIDTHS[mk.width] }; drawing = true; }
        else if (mk.tool === "text") { mk.textStart = p; drawing = true; }
      } else if (n === 2) {
        // second finger: cancel the stroke in progress, pinch zoom / move instead
        var q0 = two(), lab = null;
        if (mk.drag && mk.drag.s.type === "text") lab = mk.drag.s; // one finger was already on a label
        if (!lab) {
          var tol2 = mkFingerTol() * 1.5;
          for (var qi = 0; qi < 2 && !lab; qi++) { var hp = mkPoint(q0[qi]); var hs = mkHitMovable(hp, tol2); if (hs && hs.type === "text") lab = hs; }
          if (!lab) { var mid = mkPoint({ clientX: (q0[0].x + q0[1].x) / 2, clientY: (q0[0].y + q0[1].y) / 2 }); var ms = mkHitMovable(mid, tol2); if (ms && ms.type === "text") lab = ms; }
        }
        if (mk.drag) { if (mk.drag.s !== lab) mkRestore(mk.drag); mk.drag = null; }
        if (lab) {
          mk.xform = { s: lab, snap: { x: lab.x, y: lab.y, rot: lab.rot || 0, ts: lab.ts || 1 },
            d: dist(q0[0], q0[1]), a: Math.atan2(q0[1].y - q0[0].y, q0[1].x - q0[0].x),
            cx: (q0[0].x + q0[1].x) / 2, cy: (q0[0].y + q0[1].y) / 2, moved: false };
          mk.cur = null; drawing = false; multi = true; pinch = null; mkRender();
          return;
        }
        mk.cur = null; drawing = false; multi = true;
        var q = two(); pinch = { d: dist(q[0], q[1]), scale: mk.scale, cx: (q[0].x + q[1].x) / 2, cy: (q[0].y + q[1].y) / 2, tx: mk.tx, ty: mk.ty };
        mkRender();
      }
    });
    stage.addEventListener("pointermove", function (e) {
      if (!pts[e.pointerId]) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var n = Object.keys(pts).length;
      if (n >= 2 && mk.xform) {
        var qt = two(), xf = mk.xform, s = xf.s, b = mkTextBox(s);
        var dd = dist(qt[0], qt[1]), aa = Math.atan2(qt[1].y - qt[0].y, qt[1].x - qt[0].x);
        var da = aa - xf.a; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
        var k0 = xf.snap.ts, k1 = Math.max(0.3, Math.min(6, k0 * (xf.d > 0 ? dd / xf.d : 1)));
        // keep the label center where it is; also follow the midpoint of the two fingers
        var c0x = xf.snap.x + b.w0 / 2, c0y = xf.snap.y + b.h0 / 2;
        var m1 = mkPoint({ clientX: (qt[0].x + qt[1].x) / 2, clientY: (qt[0].y + qt[1].y) / 2 });
        var m0 = mkPoint({ clientX: xf.cx, clientY: xf.cy });
        var ncx = c0x + (m1.x - m0.x), ncy = c0y + (m1.y - m0.y);
        s.ts = k1; s.rot = xf.snap.rot + da;
        s.x = ncx - b.w0 / 2; s.y = ncy - b.h0 / 2;
        if (Math.abs(da) > 0.02 || Math.abs(k1 / k0 - 1) > 0.02 || Math.hypot(m1.x - m0.x, m1.y - m0.y) > 3) xf.moved = true;
        mkRender();
        return;
      }
      if (n >= 2 && pinch) {
        var q = two(), d = dist(q[0], q[1]), cx = (q[0].x + q[1].x) / 2, cy = (q[0].y + q[1].y) / 2;
        var ns = Math.min(6, Math.max(1, pinch.scale * (pinch.d > 0 ? d / pinch.d : 1)));
        var r = stage.getBoundingClientRect(), px = pinch.cx - r.left - r.width / 2, py = pinch.cy - r.top - r.height / 2;
        var k = ns / pinch.scale;
        mk.tx = px - (px - pinch.tx) * k + (cx - pinch.cx); mk.ty = py - (py - pinch.ty) * k + (cy - pinch.cy);
        mk.scale = ns; clampMk(); mkRender();
        return;
      }
      if (n === 1 && drawing && mk.drag) {
        var q1 = mkPoint(e), d = mk.drag, dx = q1.x - d.p0.x, dy = q1.y - d.p0.y;
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) d.moved = true;
        if (d.s.type === "text") { d.s.x = d.snap.x + dx; d.s.y = d.snap.y + dy; }
        else { d.s.x1 = d.snap.x1 + dx; d.s.y1 = d.snap.y1 + dy; d.s.x2 = d.snap.x2 + dx; d.s.y2 = d.snap.y2 + dy; }
        mkRender();
        return;
      }
      if (n === 1 && drawing && mk.cur) {
        var p = mkPoint(e);
        if (mk.cur.type === "pen") mk.cur.pts.push(p); else { mk.cur.x2 = p.x; mk.cur.y2 = p.y; }
        mkRender();
      }
    });
    function up(e) {
      if (!pts[e.pointerId]) return;
      delete pts[e.pointerId];
      var n = Object.keys(pts).length;
      if (n > 0) { pinch = null; return; }
      pinch = null;
      if (multi) {
        multi = false; drawing = false; mk.cur = null;
        if (mk.xform) { var xf2 = mk.xform; mk.xform = null; if (xf2.moved) mkHist().push({ kind: "move", s: xf2.s, snap: xf2.snap }); mkToolsUi(); mkRender(); }
        return;
      }
      if (!drawing) return;
      drawing = false;
      if (mk.drag) {
        var d = mk.drag; mk.drag = null;
        if (d.moved) mkHist().push({ kind: "move", s: d.s, snap: d.snap });
        mkToolsUi(); mkRender();
      } else if (mk.cur) {
        var ok = mk.cur.type === "pen" || Math.hypot(mk.cur.x2 - mk.cur.x1, mk.cur.y2 - mk.cur.y1) > 6;
        if (ok) mkPush(mk.cur);
        mk.cur = null; mkToolsUi(); mkRender();
      } else if (mk.tool === "text" && mk.textStart) {
        if (mk.textAt) mkAddText();
        mk.textAt = mk.textStart; mk.textStart = null;
        $("mk-text-input").value = ""; $("mk-text-entry").classList.remove("hidden"); $("mk-text-input").focus();
      }
    }
    stage.addEventListener("pointerup", up);
    stage.addEventListener("pointercancel", function (e) { delete pts[e.pointerId]; if (mk.drag) { mkRestore(mk.drag); mk.drag = null; } if (mk.xform) { mkRestore(mk.xform); mk.xform = null; } mk.cur = null; drawing = false; mkRender(); });
    stage.addEventListener("wheel", function (e) { e.preventDefault(); mk.scale = Math.min(6, Math.max(1, mk.scale * (e.deltaY < 0 ? 1.15 : 1 / 1.15))); clampMk(); mkRender(); }, { passive: false });
  })();

  /* Done: flatten the markup into the JPEG (quality 0.8). Unsaved photo: stays on the phone, unmarked original kept
     for "Revert markup". Photo already in Drive: saved to the same Drive file through the replace action. */
  $("mk-done").addEventListener("click", function () {
    if (mk.saving || !mk.bmp) return;
    if (mk.textAt) mkAddText();
    if (!mk.shapes.length) { closeMarkup(); return; }
    var ph = mk.ph, p = curProject;
    mk.saving = true; $("mk-busy").classList.remove("hidden");
    mk.cur = null;
    var c = mkCanvas(), flat = document.createElement("canvas"); flat.width = c.width; flat.height = c.height;
    var g = flat.getContext("2d"); g.drawImage(mk.bmp, 0, 0);
    mk.shapes.forEach(function (s) { mkDrawShape(g, s, flat.width, flat.height); });
    var base = mk.baseBlob;
    new Promise(function (res) { flat.toBlob(res, "image/jpeg", JPEG_Q); }).then(function (nb) {
      if (!nb) throw new Error("markup-failed");
      paused = true;
      return queue.idle().then(function () { return queue.get(ph.id); }).then(function (it) {
        if (!ph.driveId && it) {
          return origGet(ph.id).then(function (o) {
            return o ? null : origAdapter.put({ id: ph.id, blob: base, at: Date.now() });
          }).then(function () {
            return queue.replaceBlob(ph.id, nb, { size: nb.size });
          }).then(function (done) {
            if (!done && ph.driveId) return replaceOnDrive(ph, p, nb).then(function () { return "drive"; });
            if (!done) throw new Error("missing");
            ph.size = nb.size; ph.marked = true; saveProjects();
            return it.hold && !ph.released ? "local" : "queue";
          });
        }
        if (!ph.driveId) throw new Error("missing");
        return replaceOnDrive(ph, p, nb, true).then(function () { return "drive"; });
      });
    }).then(function (where) {
      forgetThumbs(ph); closeMarkup(); playSound("click");
      vwNote(t(where === "drive" ? "markupSavedDrive" : "markupSavedLocal"));
      vwReset(false); vwShow(true); drawGrid(); renderProjectMeta(); updateViewerTools();
    }).catch(function (e) {
      var m = String(e && e.message || e);
      if (m === "unknown_action") mkNote(t("rotateNeedScript"));
      else if (m === "offline-drive") mkNote(t("markupOffline"));
      else if (/external_request|UrlFetchApp|permission/i.test(m)) mkNote(t("rotateNeedPermission"));
      else mkNote(t("markupFail", { err: m }));
    }).then(function () { mk.saving = false; $("mk-busy").classList.add("hidden"); paused = false; scheduleFlush(500); refreshBadge(); });
  });

  /* Revert markup (before upload): put the unmarked original back. */
  $("viewer-revert").addEventListener("click", function () {
    var ph = vw.list[vw.idx]; if (!ph || ph.driveId) return;
    confirmBox(t("confirmRevert"), t("revert")).then(function (ok) {
      if (!ok) return;
      origGet(ph.id).then(function (o) {
        if (!o) throw new Error("missing");
        return queue.replaceBlob(ph.id, o.blob, {}).then(function () { return origAdapter.del(ph.id); }).then(function () { return blobDims(o.blob); });
      }).then(function (d) {
        ph.w = d.w; ph.h = d.h; delete ph.marked; saveProjects();
        forgetThumbs(ph); vwReset(false); vwShow(true); drawGrid(); updateViewerTools(); vwNote(t("reverted"));
      }).catch(function (e) { vwNote(t("markupFail", { err: e && e.message || e }), true); });
    });
  });

  /* Delete an unsaved photo (before Save), with confirm. Only the phone copy goes; nothing in Drive is touched. */
  $("viewer-delete").addEventListener("click", function () {
    var ph = vw.list[vw.idx], p = curProject; if (!ph || !p || ph.driveId) return;
    queue.get(ph.id).then(function (it) {
      if (!it || !it.hold || ph.released) return;
      confirmBox(t("confirmDeletePhoto"), t("delete")).then(function (ok) {
        if (!ok) return;
        return queue.drop(ph.id).then(function () { return origAdapter.del(ph.id).catch(function () {}); }).then(function () {
          p.photos = p.photos.filter(function (x) { return x.id !== ph.id; }); saveProjects();
          forgetThumbs(ph); closeViewer(); renderProject(); refreshBadge(); toast(t("photoDeleted"));
        });
      });
    });
  });

  function updateViewerTools() {
    var ph = vw.list[vw.idx];
    if (!ph || $("viewer").classList.contains("hidden")) return;
    $("viewer-revert").classList.add("hidden");
    $("viewer-delete").classList.toggle("hidden", true);
    if (ph.driveId) return;
    queue.get(ph.id).then(function (it) {
      if (vw.list[vw.idx] !== ph) return;
      var unsaved = !!(it && it.hold && !ph.released);
      $("viewer-delete").classList.toggle("hidden", !unsaved);
      if (!it) return;
      origGet(ph.id).then(function (o) { if (vw.list[vw.idx] === ph) $("viewer-revert").classList.toggle("hidden", !o); });
    }, function () {});
  }

  window.__ac = { queue: queue, drive: drive, projects: function () { return projects; }, version: APP_VERSION, drivePath: D.drivePath };
})();
