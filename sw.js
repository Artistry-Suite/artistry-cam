
/* v1.12: Background Sync upload. Drains released photos from the IndexedDB queue to Drive even when
   Cam is closed or in the background (Android Chrome). Shares the "artistry-cam-upload" lock with the
   page so the same photo is never uploaded twice at once. */
importScripts("./store.js", "./drive.js");

var SYNC_TAG = "cam-upload-queue";
var LOCK = "artistry-cam-upload";

function bgNotify(msg) {
  return self.clients.matchAll({ includeUncontrolled: true, type: "window" }).then(function (cs) {
    cs.forEach(function (c) { try { c.postMessage(msg); } catch (e) {} });
  }).catch(function () {});
}

async function bgDrain() {
  var S = self.CamStore, kv = S.kvAdapter("ac-kv");
  var conn = await kv.get("drive-conn");
  if (!conn || !conn.url || !conn.key) return { skipped: "not-connected" };
  var drive = self.CamDrive.createDrive(function () { return conn; });
  var projects = (await kv.get("projects")) || [];
  var receipts = await kv.entries("receipt:");
  var knownFolders = {};
  projects.forEach(function (p) {
    if (p.folderId || (p.photos || []).some(function (x) { return x.driveId; })) knownFolders[p.id] = true;
  });
  receipts.forEach(function (e) { if (e.value && e.value.projectId) knownFolders[e.value.projectId] = true; });
  var released = {};
  projects.forEach(function (p) { (p.photos || []).forEach(function (x) { if (x.released) released[x.id] = true; }); });

  var queue = S.createQueue(S.idbAdapter("ac-queue"), drive, {
    canUpload: function (it) { return !!it.released || !!released[it.id]; },
    folderKnown: function (pid) { return !!knownFolders[pid]; },
    onUploaded: async function (it, res) {
      // The page owns localStorage projects; leave a receipt it applies when it is open or next opens.
      await kv.set("receipt:" + it.id, { id: it.id, projectId: it.projectId, name: it.name, fileId: res.fileId, folderId: res.folderId, size: res.size, at: new Date().toISOString() });
      knownFolders[it.projectId] = true;
      return true;
    },
    onProgress: function (it) { bgNotify({ type: "upload-progress", id: it.id, projectId: it.projectId }); }
  });
  var r = await queue.flush();
  var left = (await queue.list()).filter(function (it) { return !it.hold || it.released || released[it.id]; });
  await bgNotify({ type: "upload-progress", done: true, uploaded: r.done || 0, remaining: left.length });
  var transient = left.some(function (it) { return !!it.blob; }) && (r.connFail || (r.error && /failed to fetch|networkerror|load failed|abort|timeout|http-5\d\d|http-429|offline/i.test(String(r.error.message || r.error))));
  if (transient) throw new Error("upload-retry");
  return r;
}

function bgWithLock() {
  if (self.navigator && self.navigator.locks && self.navigator.locks.request) {
    return self.navigator.locks.request(LOCK, { ifAvailable: true }, function (lock) {
      if (!lock) return { skipped: "locked" };
      return bgDrain();
    });
  }
  return bgDrain();
}

self.addEventListener("sync", function (event) {
  if (event.tag !== SYNC_TAG) return;
  event.waitUntil(bgWithLock());
});
self.addEventListener("message", function (event) {
  if (event.data && event.data.type === "cam-drain") event.waitUntil(bgWithLock());
});
const CACHE = "artistry-cam-v1-14";
const ASSETS = [
  "./", "./index.html", "./style.css", "./app.js", "./store.js", "./drive.js", "./campdf.js", "./manifest.webmanifest", "./favicon.ico",
  "./icons/favicon-32.png", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-192-maskable.png", "./icons/icon-512-maskable.png", "./icons/apple-touch-icon.png",
  "./sounds/click.mp3", "./sounds/coin.mp3", "./vendor/pdf-lib.min.js"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (c) {
      // Bypass the browser HTTP cache so a new cache never stores an older index.html/app.js pair.
      return c.addAll(ASSETS.map(function (u) { return new Request(u, { cache: "reload" }); }));
    })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) {
      return k.indexOf("artistry-cam-") === 0 && k !== CACHE;
    }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function isNavigationOrHtml(request, pathname) {
  if (request.mode === "navigate") return true;
  if (request.destination === "document") return true;
  if (pathname === "/" || pathname === "/index.html" || /\/index\.html$/.test(pathname)) return true;
  var accept = request.headers.get("Accept") || request.headers.get("accept") || "";
  return accept.indexOf("text/html") !== -1;
}

self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET") return;
  var url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  // Never intercept the worker script itself, so update() always sees a fresh sw.js.
  if (url.pathname.split("/").pop() === "sw.js") return;

  if (isNavigationOrHtml(event.request, url.pathname)) {
    event.respondWith(fetch(event.request).then(function (res) {
      if (res && res.status === 200 && res.type === "basic") {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put(event.request, copy); });
      }
      return res;
    }).catch(function () {
      return caches.open(CACHE).then(function (cache) {
        return cache.match(event.request, { ignoreSearch: true }).then(function (cached) {
          return cached || cache.match("./index.html") || cache.match("./");
        });
      });
    }));
    return;
  }

  event.respondWith(caches.open(CACHE).then(function (cache) {
    return cache.match(event.request, { ignoreSearch: true }).then(function (cached) {
      var fetched = fetch(event.request).then(function (res) {
        if (res && res.status === 200 && res.type === "basic") cache.put(event.request, res.clone());
        return res;
      }).catch(function () { return cached || cache.match("./index.html"); });
      return cached || fetched;
    });
  }));
});
