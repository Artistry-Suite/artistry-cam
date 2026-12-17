/* Artistry Cam — local upload queue (IndexedDB) and photo helpers. Works in the browser and in Node tests. */
(function (root) {
  "use strict";

  /* ---------- storage adapters: all() / put(item) / del(id) / get(id) ---------- */
  function idbAdapter(dbName) {
    var dbp = null;
    function db() {
      if (!dbp) dbp = new Promise(function (res, rej) {
        var r = indexedDB.open(dbName || "ac-queue", 1);
        r.onupgradeneeded = function () { if (!r.result.objectStoreNames.contains("photos")) r.result.createObjectStore("photos", { keyPath: "id" }); };
        r.onsuccess = function () { res(r.result); };
        r.onerror = function () { dbp = null; rej(r.error); };
      });
      return dbp;
    }
    function tx(mode, fn) {
      return db().then(function (d) {
        return new Promise(function (res, rej) {
          var t = d.transaction("photos", mode), s = t.objectStore("photos"), out;
          var req = fn(s);
          if (req) req.onsuccess = function () { out = req.result; };
          t.oncomplete = function () { res(out); };
          t.onerror = function () { rej(t.error); };
          t.onabort = function () { rej(t.error || new Error("aborted")); };
        });
      });
    }
    return {
      all: function () { return tx("readonly", function (s) { return s.getAll(); }).then(function (l) { return l || []; }); },
      get: function (id) { return tx("readonly", function (s) { return s.get(id); }); },
      put: function (item) { return tx("readwrite", function (s) { return s.put(item); }); },
      del: function (id) { return tx("readwrite", function (s) { return s.delete(id); }); }
    };
  }

  function memAdapter() {
    var m = new Map();
    return {
      all: function () { return Promise.resolve(Array.from(m.values())); },
      get: function (id) { return Promise.resolve(m.get(id)); },
      put: function (item) { m.set(item.id, item); return Promise.resolve(); },
      del: function (id) { m.delete(id); return Promise.resolve(); },
      _map: m
    };
  }

  /* ---------- the upload queue ----------
     A photo is kept on the phone until Drive answers with a file id for it.
     drive.upload must resolve { fileId, folderId, size } only after Drive has saved the file. */
  function createQueue(adapter, drive, hooks) {
    hooks = hooks || {};
    var running = null, seq = Date.now();
    function changed() { if (hooks.onChange) try { hooks.onChange(); } catch (e) {} }
    function add(item) {
      item.seq = item.seq || ++seq;
      item.tries = item.tries || 0;
      return adapter.put(item).then(function () { changed(); return item; });
    }
    function isItemError(e) {
      var m = String(e && (e.code || e.message) || e);
      return !/failed to fetch|networkerror|load failed|abort|timeout|http-5\d\d|http-429|not-connected|offline/i.test(m);
    }
    function list() { return adapter.all().then(function (l) { return l.sort(function (a, b) { return a.seq - b.seq; }); }); }
    function count() { return adapter.all().then(function (l) { return l.length; }); }
    function flush() {
      if (running) return running;
      running = (async function () {
        var done = 0, failed = 0, error = null;
        if (!drive.ready()) return { done: 0, failed: 0, skipped: true };
        var items = await list();
        for (var i = 0; i < items.length; i++) {
          var it = items[i];
          // v1.5: photos waiting for review stay on the phone until the project's "Save & upload" releases them.
          if (it.hold && !(hooks.canUpload && hooks.canUpload(it))) continue;
          // Skip items deleted while this run was going (e.g. project deleted).
          var still = await adapter.get(it.id);
          if (!still) continue;
          try {
            var res = await drive.upload({ path: it.path, folder: it.folder, name: it.name, mime: it.mime || "image/jpeg", blob: it.blob, area: it.area || "", taken: it.taken });
            if (!res || !res.fileId) throw new Error("no-confirmation");
            // Record the Drive id on the project first. The phone copy is removed only once that is saved,
            // so a photo can never be left with no local copy and no Drive id.
            var kept = hooks.onUploaded ? await hooks.onUploaded(it, res) : true;
            if (kept === false) throw new Error("not-recorded");
            await adapter.del(it.id); // only now: Drive confirmed the file and the project remembers its id
            done++;
            changed();
          } catch (e) {
            failed++; error = e;
            it.tries = (it.tries || 0) + 1; it.lastError = String(e && e.message || e); it.lastTry = new Date().toISOString();
            if (await adapter.get(it.id)) await adapter.put(it); // kept on the phone for the next try
            // Keep going with the other photos: one photo that fails must not hold up the ones behind it.
            // Only a connection-level failure stops this run (no point trying the rest while offline).
            if (!isItemError(e)) break; // the app retries later (online event / timer)
          }
        }
        changed();
        return { done: done, failed: failed, error: error };
      })().finally(function () { running = null; });
      return running;
    }
    function idle() { return running ? running.then(function () {}, function () {}) : Promise.resolve(); }
    function removeProject(projectId) {
      return idle().then(list).then(function (l) {
        return Promise.all(l.filter(function (x) { return x.projectId === projectId; }).map(function (x) { return adapter.del(x.id); }));
      }).then(changed);
    }
    /* Replace the picture of a photo still waiting to upload (Rotate). Waits for a running upload first.
       Resolves the updated item, or null when the photo is no longer in the queue (it uploaded meanwhile). */
    function replaceBlob(id, blob, extra) {
      return idle().then(function () { return adapter.get(id); }).then(function (it) {
        if (!it) return null;
        it.blob = blob; it.size = blob.size;
        if (extra) Object.keys(extra).forEach(function (k) { it[k] = extra[k]; });
        return adapter.put(it).then(function () { changed(); return it; });
      });
    }
    function drop(id) { return idle().then(function () { return adapter.del(id); }).then(changed); }
    return { add: add, list: list, count: count, flush: flush, idle: idle, removeProject: removeProject, get: adapter.get, drop: drop, replaceBlob: replaceBlob };
  }

  /* ---------- naming (same rule as Artistry Estimates fileBase) ---------- */
  function clean(s) { return String(s || "").replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim(); }
  function folderName(client, street) {
    var parts = [];
    if (clean(client)) parts.push(clean(client));
    if (clean(street)) parts.push(clean(street));
    return parts.join(" - ");
  }
  /* Project folder: "<Client> - <Street> - <Area> - YYYY-MM-DD"; a name already in use gets " (2)", " (3)" … */
  function ymd(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function projectFolderName(client, street, area, d) {
    return [folderName(client, street), clean(area), ymd(d || new Date())].filter(Boolean).join(" - ");
  }
  function uniqueName(name, taken) {
    var has = function (n) { return taken.some(function (t) { return String(t).toLowerCase() === n.toLowerCase(); }); };
    if (!has(name)) return name;
    for (var i = 2; ; i++) if (!has(name + " (" + i + ")")) return name + " (" + i + ")";
  }
  /* Reads a project folder name back: { base, area, date } (area/date empty when the name does not follow the rule). */
  function parseProjectFolder(name, areas) {
    var m = /^(.*) - ([^-]+?) - (\d{4}-\d{2}-\d{2})(?: \((\d+)\))?$/.exec(String(name || ""));
    if (!m || (areas && !areas.some(function (a) { return a.toLowerCase() === m[2].toLowerCase(); }))) return { base: String(name || ""), area: "", date: "" };
    return { base: m[1], area: m[2], date: m[3] };
  }
  function pad(n, w) { n = String(n); while (n.length < (w || 2)) n = "0" + n; return n; }
  function stamp(d) {
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + " " + pad(d.getHours()) + "." + pad(d.getMinutes()) + "." + pad(d.getSeconds());
  }
  function photoName(folder, area, d, n) {
    return folder + " - " + (clean(area) ? clean(area) + " - " : "") + stamp(d) + (n > 1 ? " (" + n + ")" : "") + ".jpg";
  }
  /* Fit (w,h) so the longest side is at most max. */
  function fitSize(w, h, max) {
    var s = Math.min(1, max / Math.max(w, h));
    return { w: Math.max(1, Math.round(w * s)), h: Math.max(1, Math.round(h * s)) };
  }
  function fmtBytes(b) {
    b = +b || 0;
    if (b < 1024) return b + " B";
    if (b < 1048576) return (b / 1024).toFixed(0) + " KB";
    if (b < 1073741824) return (b / 1048576).toFixed(1) + " MB";
    return (b / 1073741824).toFixed(2) + " GB";
  }

  var api = { idbAdapter: idbAdapter, memAdapter: memAdapter, createQueue: createQueue, clean: clean, folderName: folderName, photoName: photoName, fitSize: fitSize, fmtBytes: fmtBytes, stamp: stamp, ymd: ymd, projectFolderName: projectFolderName, uniqueName: uniqueName, parseProjectFolder: parseProjectFolder };
  root.CamStore = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof self !== "undefined" ? self : this);
