/* Artistry Cam — app UI */
(function () {
  "use strict";
  var APP_VERSION = "v1.0 (preview)";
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
  function saveSettings() { writeJson(SETTINGS_KEY, settings); }
  function sharedConn() { var c = readJson(SUITE_CONN_KEY, null); return c && typeof c === "object" ? { url: c.url || "", key: c.key || "" } : { url: "", key: "" }; }
  function driveConn() { var d = readJson(DRIVE_KEY, {}) || {}; return { url: d.url || "", key: d.key || sharedConn().key }; }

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
  function updateMuteUi() { $("mute-btn").classList.toggle("is-muted", muted()); $("mute-btn").setAttribute("aria-pressed", muted() ? "true" : "false"); }
  $("mute-btn").addEventListener("click", function () { settings.sound = muted() ? "on" : "off"; saveSettings(); updateMuteUi(); renderSettings(); playSound("click"); });

  /* ---------------- toast / busy / confirm ---------------- */
  var toastTimer = null;
  function toast(msg, warn) {
    var el = $("toast"); el.textContent = msg; el.classList.toggle("warn", !!warn); el.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 3200);
  }
  function busy(msg) { $("busy-text").textContent = msg || "Working…"; $("busy").classList.remove("hidden"); }
  function unbusy() { $("busy").classList.add("hidden"); }
  function confirmBox(msg, okText) {
    return new Promise(function (res) {
      $("confirm-msg").textContent = msg; $("confirm-ok").textContent = okText || "OK";
      $("confirm").classList.remove("hidden");
      function done(v) { $("confirm").classList.add("hidden"); $("confirm-ok").onclick = $("confirm-cancel").onclick = null; res(v); }
      $("confirm-ok").onclick = function () { done(true); };
      $("confirm-cancel").onclick = function () { done(false); };
    });
  }

  /* ---------------- projects (one per client folder + area) ---------------- */
  function loadProjects() { var l = readJson(PROJECTS_KEY, []); return Array.isArray(l) ? l : []; }
  var projects = loadProjects();
  function saveProjects() { if (!writeJson(PROJECTS_KEY, projects)) toast("Could not save on this phone (storage full?)", true); }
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
  function projectTitle(p) { return (p.client || p.folder) + " – " + (p.area || "No area") + (p.created ? " – " + fmtDate(p.created) : ""); }
  function projectBytes(p) { return p.photos.reduce(function (a, x) { return a + (+x.size || 0); }, 0); }

  /* ---------------- Drive + upload queue ---------------- */
  var drive = D.createDrive(driveConn);
  var paused = false;
  var queue = S.createQueue(S.idbAdapter("ac-queue"), {
    ready: function () { return drive.ready() && !paused; },
    upload: drive.upload
  }, {
    onUploaded: function (it, res) {
      var p = findProject(it.projectId);
      if (p) {
        p.folderId = res.folderId || p.folderId;
        p.photos.forEach(function (x) { if (x.id === it.id) { x.driveId = res.fileId; x.size = res.size || x.size; } });
        saveProjects();
      }
    },
    onChange: function () { refreshBadge(); }
  });
  var waiting = 0, lastError = "";
  function refreshBadge() {
    return queue.count().then(function (n) {
      waiting = n;
      var txt = n ? (n + " waiting to upload" + (drive.ready() ? "" : " · Drive not connected")) : "";
      ["up-badge", "start-badge"].forEach(function (id) { var el = $(id); el.textContent = txt; el.classList.toggle("hidden", !n); });
      if (curProject && !$("view-project").classList.contains("hidden")) renderProjectMeta();
      if (!$("view-settings").classList.contains("hidden")) renderStorage();
    });
  }
  var flushTimer = null;
  function scheduleFlush(ms) {
    if (flushTimer) clearTimeout(flushTimer);
    flushTimer = setTimeout(function () {
      flushTimer = null;
      if (!navigator.onLine || !drive.ready()) return;
      queue.flush().then(function (r) {
        lastError = r && r.error ? String(r.error.message || r.error) : "";
        if (r && r.done && curProject && !$("view-project").classList.contains("hidden")) renderProject();
        return queue.count();
      }).then(function (n) { if (n) scheduleFlush(30000); });
    }, ms == null ? 400 : ms);
  }
  window.addEventListener("online", function () { scheduleFlush(0); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) scheduleFlush(0); else stopCamera(); });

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
  $("home-btn").addEventListener("click", goStart);
  $("hub-btn").addEventListener("click", function () { location.href = "https://artistry-suite.github.io/"; });
  $("go-new").addEventListener("click", function () { renderNew(); show("view-new"); loadDriveProjects(); });
  $("go-projects").addEventListener("click", function () { renderProjects(); show("view-projects"); });
  $("go-settings").addEventListener("click", function () { renderSettings(); show("view-settings"); });
  $("up-badge").addEventListener("click", function () { renderSettings(); show("view-settings"); });
  $("start-badge").addEventListener("click", function () { renderSettings(); show("view-settings"); });

  /* ---------------- new photos: client + area ---------------- */
  var pickedClientId = "", chosenArea = "";
  function renderAreaChips() {
    $("area-chips").innerHTML = AREAS.map(function (a) {
      return '<button type="button" class="chip' + (a === chosenArea ? " on" : "") + '" data-area="' + escapeHtml(a) + '">' + escapeHtml(a) + "</button>";
    }).join("");
  }
  $("area-chips").addEventListener("click", function (e) {
    var b = e.target.closest("[data-area]"); if (!b) return;
    chosenArea = b.getAttribute("data-area"); renderAreaChips(); $("area-chips").classList.remove("need");
  });
  function renderNew() { renderAreaChips(); updateFolderHint(); }
  function updateFolderHint() {
    var c = $("client").value.trim(), area = chosenArea || "<Area>";
    $("folder-hint").textContent = c ? "New project folder: Artistry Cam / " + D.drivePath(area, S.projectFolderName(c, $("street").value, area, new Date())).join(" / ") : "";
  }
  ["client", "street"].forEach(function (id) { $(id).addEventListener("input", function () { if (id === "client") pickedClientId = ""; updateFolderHint(); }); });
  $("area-chips").addEventListener("click", updateFolderHint);
  $("open-camera").addEventListener("click", function () {
    var client = $("client").value.trim();
    if (!client) { $("client").classList.add("need"); $("client").focus(); toast("Type or pick a client first", true); return; }
    if (!chosenArea) { $("area-chips").classList.add("need"); toast("Pick the area", true); return; }
    $("client").classList.remove("need");
    var street = $("street").value, area = chosenArea, cid = pickedClientId;
    var list = existingProjects(client, street, area);
    if (!list.length) { curProject = newProject(client, street, area, cid); openCamera(); return; }
    // Ask: add to one of this client's projects for this area, or start a new one.
    $("choose-msg").textContent = S.folderName(client, street) + " already has " + (list.length === 1 ? "a " + area + " project" : list.length + " " + area + " projects") + ".";
    $("choose-list").innerHTML = list.map(function (p, i) {
      var n = p.remote ? p.count : p.photos.length;
      return '<button type="button" class="ghost choose-item" data-i="' + i + '">Add to ' + escapeHtml(p.folder) + '<span class="pr-meta">' + n + (n === 1 ? " photo" : " photos") + "</span></button>";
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
    if (!items.length) { box.innerHTML = '<p class="empty">' + (pickList.length ? "No client matches." : "The list is empty.") + "</p>"; return; }
    box.innerHTML = items.map(function (c) {
      var line2 = [c.street, [c.city, c.state, c.zip].filter(Boolean).join(", ")].filter(Boolean).join(" · ");
      return '<button type="button" class="pick-item" data-pick="' + escapeHtml(c.id) + '"><span class="pn">' + escapeHtml(c.name) + '</span><span class="pa">' + escapeHtml(line2) + "</span></button>";
    }).join("");
  }
  $("pick-btn").addEventListener("click", function () {
    var panel = $("pick-panel"), status = $("pick-status");
    panel.classList.remove("hidden"); $("pick-search").value = "";
    var c = sharedConn();
    if (!c.url || !c.key) { status.className = "hint warn"; status.textContent = "Set up the client list connection in Settings first."; $("pick-list").innerHTML = ""; return; }
    var cache = readJson(CLIENTS_KEY, null);
    pickList = cache && cache.clients || []; renderPickList();
    status.className = "hint"; status.textContent = "Loading clients…";
    fetchClients().then(function (l) { pickList = l; status.textContent = l.length + " clients"; renderPickList(); },
      function () { status.className = "hint warn"; status.textContent = cache ? "Offline: showing the saved list." : "Could not load the client list."; });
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
  function openCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { toast("This browser cannot open the camera", true); return; }
    askPersist();
    sessionShots = 0; stripUrls.forEach(URL.revokeObjectURL); stripUrls = [];
    $("cam-strip").innerHTML = ""; renderCamCount();
    $("cam-title").textContent = projectTitle(curProject);
    $("cam").classList.remove("hidden"); document.body.classList.add("cam-open");
    navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 4096 }, height: { ideal: 3072 } } })
      .then(function (s) { stream = s; var v = $("cam-video"); v.srcObject = s; return v.play(); })
      .catch(function (e) { toast(e && e.name === "NotAllowedError" ? "Camera permission is off for this app" : "Could not open the camera", true); closeCamera(false); });
  }
  function stopCamera() {
    if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; }
    var v = $("cam-video"); if (v) v.srcObject = null;
  }
  function closeCamera(goProject) {
    stopCamera();
    $("cam").classList.add("hidden"); document.body.classList.remove("cam-open");
    if (goProject && curProject) { renderProject(); show("view-project"); }
    if (pendingUpdate) showUpdateBar();
  }
  function renderCamCount() {
    var total = curProject ? curProject.photos.length : 0;
    $("cam-count").textContent = sessionShots + (sessionShots === 1 ? " photo" : " photos") + (total > sessionShots ? " (" + total + " in project)" : "");
    $("cam-done").textContent = sessionShots ? "Save (" + sessionShots + ")" : "Close";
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
    var c = document.createElement("canvas"); c.width = sz.w; c.height = sz.h;
    c.getContext("2d").drawImage(v, 0, 0, sz.w, sz.h);
    var fl = $("cam-flash"); fl.classList.remove("go"); void fl.offsetWidth; fl.classList.add("go");
    if (navigator.vibrate) try { navigator.vibrate(15); } catch (e) {}
    var p = curProject, nm = nextName(p);
    sessionShots++; renderCamCount();
    shotChain = shotChain.then(function () {
      return new Promise(function (res) { c.toBlob(res, "image/jpeg", JPEG_Q); }).then(function (blob) {
        if (!blob) throw new Error("no-blob");
        var item = { id: "ph-" + uid(), projectId: p.id, path: p.path, folder: p.folder, area: p.area, name: nm.name, mime: "image/jpeg", blob: blob, size: blob.size, w: sz.w, h: sz.h, taken: nm.date.toISOString() };
        return queue.add(item).then(function () {
          p.photos.push({ id: item.id, name: item.name, size: item.size, w: sz.w, h: sz.h, taken: item.taken, driveId: "" });
          p.updated = item.taken; saveProjects();
          var url = URL.createObjectURL(blob); stripUrls.push(url);
          var im = document.createElement("img"); im.src = url; im.alt = "";
          $("cam-strip").appendChild(im); $("cam-strip").scrollLeft = 1e6;
          renderCamCount(); scheduleFlush(1500);
        });
      }).catch(function () { sessionShots--; renderCamCount(); toast("That photo could not be saved", true); });
    });
  });
  $("cam-done").addEventListener("click", function () {
    var n = sessionShots;
    shotChain.then(function () {
      if (n) { saveProject(curProject, true); }
      closeCamera(true);
    });
  });
  $("cam-cancel").addEventListener("click", function () { shotChain.then(function () { closeCamera(true); }); });

  /* ---------------- save (coin, like the other apps) ---------------- */
  function saveProject(p, quiet) {
    p.savedAt = new Date().toISOString(); saveProjects();
    playSound("coin");
    queue.list().then(function (l) {
      var w = l.filter(function (x) { return x.projectId === p.id; }).length;
      toast("Saved · " + p.photos.length + " photos" + (w ? " · " + w + " waiting to upload" : " · all in Google Drive"));
    });
  }
  $("save-btn").addEventListener("click", function () { if (curProject && !curProject.remote) saveProject(curProject); });

  /* ---------------- project view ---------------- */
  var thumbCache = {};
  function renderProjectMeta() {
    var p = curProject; if (!p) return;
    queue.list().then(function (l) {
      var w = l.filter(function (x) { return x.projectId === p.id; }).length;
      var n = p.remote ? p.count : p.photos.length, bytes = p.remote ? p.bytes : projectBytes(p);
      $("proj-meta").textContent = n + (n === 1 ? " photo" : " photos") + " · " + S.fmtBytes(bytes) + (w ? " · " + w + " waiting to upload" : "") + (p.savedAt || p.remote ? "" : " · not saved yet");
    });
  }
  function photoBlob(ph) {
    if (!ph.driveId) return queue.get(ph.id).then(function (it) { if (!it) throw new Error("missing"); return it.blob; });
    return drive.photo(ph.driveId);
  }
  function thumbUrl(ph) {
    var k = ph.driveId || ph.id;
    if (thumbCache[k]) return Promise.resolve(thumbCache[k]);
    var pr = ph.driveId ? drive.thumb(ph.driveId) : queue.get(ph.id).then(function (it) { if (!it) throw new Error("missing"); return it.blob; });
    return pr.then(function (b) { thumbCache[k] = URL.createObjectURL(b); return thumbCache[k]; });
  }
  function renderProject() {
    var p = curProject; if (!p) return;
    $("proj-title").textContent = p.client || p.base || p.folder;
    $("proj-area").textContent = (p.area || "No area") + (p.created ? " · started " + fmtDate(p.created) : "");
    $("proj-path").textContent = "Drive: Artistry Cam / " + (p.path || []).join(" / ");
    $("save-card").classList.toggle("hidden", !!p.remote);
    $("more-btn").classList.toggle("hidden", !!p.remote);
    $("export-result").classList.add("hidden");
    renderProjectMeta();
    renderExportSeg();
    drawGrid();
    if (p.folderId && drive.ready() && navigator.onLine) {
      drive.list(p.folderId).then(function (files) {
        if (curProject !== p) return;
        var known = {}; p.photos.forEach(function (x) { if (x.driveId) known[x.driveId] = 1; });
        var added = 0;
        files.forEach(function (f) { if (!known[f.id]) { p.photos.push({ id: "d-" + f.id, name: f.name, size: f.size, taken: f.created, driveId: f.id }); added++; } });
        if (p.remote) { p.count = p.photos.length; p.bytes = projectBytes(p); }
        else if (added) saveProjects();
        if (added) { renderProjectMeta(); drawGrid(); }
      }).catch(function () {});
    }
  }
  function drawGrid() {
    var p = curProject, grid = $("proj-grid");
    var list = p.photos.slice().sort(function (a, b) { return a.taken < b.taken ? -1 : 1; });
    if (!list.length) { grid.innerHTML = '<p class="empty">No photos yet.</p>'; return; }
    grid.innerHTML = list.map(function (ph, i) {
      return '<button type="button" class="ph" data-ph="' + escapeHtml(ph.id) + '"><img alt=""><span class="ph-n">' + (i + 1) + "</span>" + (ph.driveId ? "" : '<span class="ph-q" title="Waiting to upload">⬆</span>') + "</button>";
    }).join("");
    var i = 0, els = grid.querySelectorAll("[data-ph]");
    function nextThumb() {
      if (i >= list.length) return;
      var ph = list[i], el = els[i]; i++;
      thumbUrl(ph).then(function (u) { var im = el.querySelector("img"); if (im) im.src = u; }, function () { el.classList.add("ph-missing"); }).then(nextThumb);
    }
    nextThumb(); nextThumb(); nextThumb();
  }
  $("proj-grid").addEventListener("click", function (e) {
    var b = e.target.closest("[data-ph]"); if (!b) return;
    var ph = curProject.photos.filter(function (x) { return x.id === b.getAttribute("data-ph"); })[0]; if (!ph) return;
    $("viewer").classList.remove("hidden"); $("viewer-img").removeAttribute("src"); $("viewer-name").textContent = ph.name;
    photoBlob(ph).then(function (bl) { var u = URL.createObjectURL(bl); $("viewer-img").src = u; $("viewer-img").onload = function () { setTimeout(function () { URL.revokeObjectURL(u); }, 1000); }; },
      function () { toast(drive.ready() ? "Could not load this photo" : "Connect Google Drive to view uploaded photos", true); });
  });
  $("viewer").addEventListener("click", function () { $("viewer").classList.add("hidden"); });
  $("more-btn").addEventListener("click", function () { if (curProject) openCamera(); });

  /* ---------------- delete project: Drive TRASH (30 days), never a permanent delete ---------------- */
  $("delete-btn").addEventListener("click", function () {
    var p = curProject; if (!p) return;
    var n = p.remote ? p.count : p.photos.length;
    var onDrive = p.remote || p.photos.some(function (x) { return x.driveId; }) || !!p.folderId;
    if (onDrive && !drive.ready()) { toast("Connect Google Drive in Settings to delete uploaded photos", true); return; }
    confirmBox("Delete " + projectTitle(p) + " project, " + n + (n === 1 ? " photo" : " photos") + "?" + (onDrive ? " The Drive folder goes to Google Drive's Trash (kept 30 days)." : ""), "Delete").then(function (ok) {
      if (!ok) return;
      busy("Deleting…");
      paused = true; // no uploads into this folder while it is being trashed
      queue.idle().then(function () {
        return onDrive && p.folderId ? drive.trash(p.folderId) : null;
      }).then(function () {
        return p.remote ? null : queue.removeProject(p.id);
      }).then(function () {
        projects = projects.filter(function (x) { return x.id !== p.id; }); saveProjects();
        driveProjects = driveProjects.filter(function (x) { return x.folderId !== p.folderId; });
        curProject = null; unbusy(); toast("Project deleted"); renderProjects(); show("view-projects");
      }).catch(function (e) {
        unbusy(); toast("Could not delete: " + (e && e.message || e), true);
      }).then(function () { paused = false; scheduleFlush(); refreshBadge(); });
    });
  });

  /* ---------------- export: Share / Download, PDF (4 per page) or JPEG ---------------- */
  var exportFormat = settings.exportFormat || "pdf", lastFiles = null;
  function renderExportSeg() {
    document.querySelectorAll("[data-export]").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-value") === exportFormat); });
    var base = exportBase(curProject);
    $("export-name").textContent = curProject ? (exportFormat === "pdf" ? "File: " + base + ".pdf" : "JPEG files: " + base + " - Photo 01.jpg …") : "";
  }
  document.querySelectorAll("[data-export]").forEach(function (b) {
    b.addEventListener("click", function () { exportFormat = b.getAttribute("data-value"); settings.exportFormat = exportFormat; saveSettings(); renderExportSeg(); });
  });
  function exportBase(p) { return p ? "Artistry Pavers Photos - " + p.folder : ""; }
  function fmtDate(iso) { var d = new Date(iso); return isNaN(d) ? "" : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); }
  function fmtTime(iso) { var d = new Date(iso); return isNaN(d) ? "" : d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }); }
  async function buildExport(p) {
    var list = p.photos.slice().sort(function (a, b) { return a.taken < b.taken ? -1 : 1; });
    if (!list.length) throw new Error("No photos in this project");
    var blobs = [];
    for (var i = 0; i < list.length; i++) {
      busy("Getting photo " + (i + 1) + " of " + list.length + "…");
      blobs.push(await photoBlob(list[i]));
    }
    var base = exportBase(p);
    if (exportFormat === "jpeg") {
      return blobs.map(function (b, i) { return new File([b], base + " - Photo " + (i < 9 ? "0" : "") + (i + 1) + ".jpg", { type: "image/jpeg" }); });
    }
    busy("Making the PDF…");
    var photos = [];
    for (var j = 0; j < blobs.length; j++) photos.push({ bytes: new Uint8Array(await blobs[j].arrayBuffer()), label: (j + 1) + ". " + (p.area || "") + " · " + fmtTime(list[j].taken) });
    var dates = list.map(function (x) { return fmtDate(x.taken); }).filter(Boolean);
    var date = dates[0] === dates[dates.length - 1] ? dates[0] : dates[0] + " – " + dates[dates.length - 1];
    var bytes = await window.CamPdf.buildProjectPdf(window.PDFLib, { title: base, client: (p.client || p.base || p.folder) + (p.area ? "  ·  " + p.area : ""), street: p.street, date: date, photos: photos });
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
      $("export-result-text").textContent = files.length === 1 ? files[0].name : files.length + " JPEG files ready";
      $("export-result").classList.remove("hidden");
      return shareFiles(files);
    }).catch(function (e) { unbusy(); toast(drive.ready() || !navigator.onLine ? "Export failed: " + (e && e.message || e) : "Connect Google Drive to export uploaded photos", true); });
  });
  $("share-again").addEventListener("click", function () { if (lastFiles) shareFiles(lastFiles); });
  $("download-again").addEventListener("click", function () { if (lastFiles) downloadFiles(lastFiles); });

  /* ---------------- project list (photo count + size) ---------------- */
  var driveProjects = [];
  function renderProjects() {
    var box = $("proj-list");
    var known = {};
    var rows = projects.filter(function (p) { return p.photos.length || p.savedAt; }).map(function (p) {
      if (p.folderId) known[p.folderId] = 1; known[p.folder] = 1; return p;
    });
    driveProjects.forEach(function (r) {
      if (known[r.folderId] || known[D.parsePath(r.path).folder]) return;
      rows.push(remoteRow(r));
    });
    var filt = $("area-filter").value;
    if (filt) rows = rows.filter(function (p) { return p.area === filt; });
    rows.sort(function (a, b) { return (a.updated || "") < (b.updated || "") ? 1 : -1; });
    if (!rows.length) { box.innerHTML = '<p class="empty">No projects yet. Tap New Photos to start one.</p>'; return; }
    box.innerHTML = rows.map(function (p) {
      var n = p.remote ? p.count : p.photos.length, bytes = p.remote ? p.bytes : projectBytes(p);
      var local = p.remote ? 0 : p.photos.filter(function (x) { return !x.driveId; }).length;
      return '<button type="button" class="proj-row" data-proj="' + escapeHtml(p.id) + '"><span class="pr-name">' + escapeHtml(p.client || p.folder) + '</span><span class="pr-area">' + escapeHtml((p.area || "") + (p.created ? " · started " + fmtDate(p.created) : "")) + '</span><span class="pr-meta">' +
        n + (n === 1 ? " photo" : " photos") + " · " + S.fmtBytes(bytes) + (local ? " · " + local + " waiting" : "") + (p.updated ? " · " + escapeHtml(fmtDate(p.updated)) : "") + "</span></button>";
    }).join("");
    box._rows = rows;
  }
  $("proj-list").addEventListener("click", function (e) {
    var b = e.target.closest("[data-proj]"); if (!b) return;
    var p = ($("proj-list")._rows || []).filter(function (x) { return x.id === b.getAttribute("data-proj"); })[0]; if (!p) return;
    curProject = p; renderProject(); renderExportSeg(); show("view-project");
  });
  $("refresh-projects").addEventListener("click", loadDriveProjects);
  $("area-filter").innerHTML = '<option value="">All areas</option>' + AREAS.map(function (x) { return '<option>' + escapeHtml(x) + "</option>"; }).join("");
  $("area-filter").addEventListener("change", renderProjects);
  function loadDriveProjects() {
    if (!drive.ready() || !navigator.onLine) { $("proj-status").textContent = drive.ready() ? "Offline: showing projects on this phone." : "Google Drive not connected: showing projects on this phone."; return; }
    $("proj-status").textContent = "Checking Google Drive…";
    drive.projects().then(function (l) { driveProjects = l; $("proj-status").textContent = "Up to date with Google Drive."; renderProjects(); },
      function () { $("proj-status").textContent = "Could not reach Google Drive: showing projects on this phone."; });
  }
  $("go-projects").addEventListener("click", loadDriveProjects);

  /* ---------------- settings ---------------- */
  function renderStorage() {
    var el = $("storage-info");
    var parts = [waiting + " photo" + (waiting === 1 ? "" : "s") + " waiting to upload"];
    if (lastError && waiting) parts.push("last try: " + lastError);
    el.textContent = parts.join(" · ");
    if (navigator.storage && navigator.storage.persisted) navigator.storage.persisted().then(function (p) { el.textContent += p ? " · protected storage on" : " · protected storage off"; });
  }
  function renderSettings() {
    var c = sharedConn(), d = readJson(DRIVE_KEY, {}) || {};
    $("sheet-url").value = c.url; $("sheet-key").value = c.key;
    $("drive-url").value = d.url || ""; $("drive-key").value = d.key || "";
    $("drive-state").textContent = drive.ready() ? "Connected (tap Test to check)" : "Not connected yet. Photos wait on this phone until it is set up.";
    $("sound-state").textContent = muted() ? "Off" : "On";
    $("version-label").textContent = "Artistry Cam · " + APP_VERSION;
    renderStorage();
  }
  $("sheet-save").addEventListener("click", function () {
    writeJson(SUITE_CONN_KEY, { url: $("sheet-url").value.trim(), key: $("sheet-key").value.trim() });
    toast("Client list connection saved"); renderSettings();
  });
  $("sheet-test").addEventListener("click", function () {
    writeJson(SUITE_CONN_KEY, { url: $("sheet-url").value.trim(), key: $("sheet-key").value.trim() });
    sheetRequest("ping").then(function () { toast("Client list: connected"); }, function (e) { toast("Client list: " + (e.message === "unauthorized" ? "wrong key" : "could not connect"), true); });
  });
  $("drive-test").addEventListener("click", function () {
    writeJson(DRIVE_KEY, { url: $("drive-url").value.trim(), key: $("drive-key").value.trim() });
    renderSettings(); refreshBadge();
    if (!drive.ready()) { toast("Paste the Drive URL (and set the client list key)", true); return; }
    drive.ping().then(function () { toast("Google Drive: connected"); scheduleFlush(0); }, function (e) { toast("Google Drive: " + (e.message === "unauthorized" ? "wrong key" : "could not connect"), true); });
  });
  $("sound-toggle").addEventListener("click", function () { settings.sound = muted() ? "on" : "off"; saveSettings(); updateMuteUi(); renderSettings(); });
  $("upload-now").addEventListener("click", function () { if (!drive.ready()) { toast("Google Drive is not connected yet", true); return; } toast("Uploading…"); scheduleFlush(0); });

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

  /* ---------------- start ---------------- */
  $("start-version").textContent = APP_VERSION;
  updateMuteUi(); renderExportSeg(); askPersist(); refreshBadge(); scheduleFlush(1000);
  window.__ac = { queue: queue, drive: drive, projects: function () { return projects; }, version: APP_VERSION, drivePath: D.drivePath };
})();
