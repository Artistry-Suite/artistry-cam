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

  /* v1.12: small key/value store in its own database ("ac-kv"), readable by the service worker
     (which cannot read localStorage). Holds the Drive connection mirror, a mirror of the project list
     and upload receipts written by the service worker until the page records them. */
  function kvAdapter(dbName) {
    var dbp = null;
    function db() {
      if (!dbp) dbp = new Promise(function (res, rej) {
        var r = indexedDB.open(dbName || "ac-kv", 1);
        r.onupgradeneeded = function () { if (!r.result.objectStoreNames.contains("kv")) r.result.createObjectStore("kv"); };
        r.onsuccess = function () { res(r.result); };
        r.onerror = function () { dbp = null; rej(r.error); };
      });
      return dbp;
    }
    function tx(mode, fn) {
      return db().then(function (d) {
        return new Promise(function (res, rej) {
          var t = d.transaction("kv", mode), out, req = fn(t.objectStore("kv"));
          if (req) req.onsuccess = function () { out = req.result; };
          t.oncomplete = function () { res(out); };
          t.onerror = function () { rej(t.error); };
          t.onabort = function () { rej(t.error || new Error("aborted")); };
        });
      });
    }
    return {
      get: function (k) { return tx("readonly", function (s) { return s.get(k); }); },
      set: function (k, v) { return tx("readwrite", function (s) { return s.put(v, k); }); },
      del: function (k) { return tx("readwrite", function (s) { return s.delete(k); }); },
      entries: function (prefix) {
        return db().then(function (d) {
          return new Promise(function (res, rej) {
            var out = [], s = d.transaction("kv", "readonly").objectStore("kv"), req = s.openCursor();
            req.onsuccess = function () { var c = req.result; if (!c) return res(out); if (!prefix || String(c.key).indexOf(prefix) === 0) out.push({ key: c.key, value: c.value }); c.continue(); };
            req.onerror = function () { rej(req.error); };
          });
        });
      }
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
    /* v1.12: uploads up to 3 photos at a time. A project whose Drive folder is not known yet
       (no folderId recorded and nothing uploaded yet) sends its FIRST photo alone, so the folder is
       created exactly once; after that its photos join the parallel pool.
       hooks.folderKnown(projectId, item) -> Promise<bool> tells whether the folder already exists. */
    var CONC = 3;
    function flush() {
      if (running) return running;
      running = (async function () {
        var done = 0, failed = 0, error = null, connFail = false;
        if (!drive.ready()) return { done: 0, failed: 0, skipped: true };
        var items = (await list()).filter(function (it) { return !(it.hold && !(hooks.canUpload && hooks.canUpload(it))); });
        var byProj = {}, order = [];
        items.forEach(function (it) { var k = it.projectId || ("f:" + it.folder); if (!byProj[k]) { byProj[k] = []; order.push(k); } byProj[k].push(it); });
        var known = {};
        for (var oi = 0; oi < order.length; oi++) {
          var k0 = order[oi];
          known[k0] = hooks.folderKnown ? !!(await hooks.folderKnown(byProj[k0][0].projectId, byProj[k0][0])) : true;
        }
        async function one(it) {
          var still = await adapter.get(it.id);
          if (!still) return true;
          it = still;
          if (it.hold && !(hooks.canUpload && hooks.canUpload(it))) return true;
          try {
            if (!it.blob) { var me = new Error("missing-blob"); me.permanent = true; throw me; }
            var res = await drive.upload({ path: it.path, folder: it.folder, name: it.name, mime: it.mime || "image/jpeg", blob: it.blob, area: it.area || "", taken: it.taken });
            if (!res || !res.fileId) throw new Error("no-confirmation");
            // Record the Drive id on the project first. The phone copy is removed only once that is saved,
            // so a photo can never be left with no local copy and no Drive id.
            var kept = hooks.onUploaded ? await hooks.onUploaded(it, res) : true;
            if (kept === false) throw new Error("not-recorded");
            await adapter.del(it.id); // only now: Drive confirmed the file and the project remembers its id
            done++;
            changed();
            if (hooks.onProgress) try { hooks.onProgress(it, res); } catch (e) {}
            return true;
          } catch (e) {
            failed++; error = e;
            it.tries = (it.tries || 0) + 1; it.lastError = String(e && e.message || e); it.lastTry = new Date().toISOString();
            if (await adapter.get(it.id)) await adapter.put(it); // kept on the phone for the next try
            if (!isItemError(e)) connFail = true; // connection-level failure: stop this run
            return false;
          }
        }
        // 1) first photo alone for each project whose folder is not known yet
        for (var pi = 0; pi < order.length && !connFail; pi++) {
          var k1 = order[pi];
          if (known[k1] || !byProj[k1].length) continue;
          var first = byProj[k1].shift();
          if (await one(first)) known[k1] = true;
        }
        // 2) the rest, up to CONC at a time (a project whose first photo failed keeps waiting)
        var pool = [];
        order.forEach(function (k) { if (known[k]) pool = pool.concat(byProj[k]); });
        var idx = 0, active = 0;
        await new Promise(function (finish) {
          function next() {
            if ((idx >= pool.length || connFail) && active === 0) return finish();
            while (!connFail && active < CONC && idx < pool.length) {
              active++;
              one(pool[idx++]).then(function () { active--; next(); }, function () { active--; next(); });
            }
          }
          next();
        });
        changed();
        return { done: done, failed: failed, error: error, connFail: connFail };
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

  var api = { idbAdapter: idbAdapter, kvAdapter: kvAdapter, memAdapter: memAdapter, createQueue: createQueue, clean: clean, folderName: folderName, photoName: photoName, fitSize: fitSize, fmtBytes: fmtBytes, stamp: stamp, ymd: ymd, projectFolderName: projectFolderName, uniqueName: uniqueName, parseProjectFolder: parseProjectFolder };
  root.CamStore = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof self !== "undefined" ? self : this);
