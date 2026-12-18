/* Artistry Cam — Google Drive layer.
   Everything that talks to Drive goes through this one interface, so the app does not care how Drive is reached.
   Current backend: the "Artistry Cam" Apps Script web app (apps-script/Code.gs), same protocol as the shared
   Artistry Suite Data script (URL + private key, kept only in this device's localStorage). */
(function (root) {
  "use strict";

  /* ======== Drive folder layout: the ONE place to change it ========
     Photos go to  My Drive / Artistry Suite / Artistry Cam / <drivePath(...)> / <photo>.jpg
     Victor's choice (2026-12-17): area first, then one folder per job:
       <Area> / <Client> - <Street> - <Area> - <YYYY-MM-DD>
     To flip the order later, change drivePath only; the Apps Script takes any path up to 3 folders deep,
     and the project list / delete work from each folder's own id, so they keep working either way. */
  var AREAS = ["Driveway", "Pool Deck", "Walkway", "Patio", "Extension"]; // v1.14: same order as Artistry AR folders
  function drivePath(area, projectFolder) { return [area, projectFolder]; }
  /* v1.14: plural category names (as Artistry AR shows them) map to the singular Drive folder names. */
  var PLURAL = { "driveways": "Driveway", "pool decks": "Pool Deck", "walkways": "Walkway", "patios": "Patio", "extensions": "Extension" };
  function canonArea(s) {
    var l = String(s || "").trim().toLowerCase();
    if (PLURAL[l]) return PLURAL[l];
    for (var i = 0; i < AREAS.length; i++) if (AREAS[i].toLowerCase() === l) return AREAS[i];
    return "";
  }
  function isArea(s) { return !!canonArea(s); }
  /* Turns a Drive path back into { area, folder } whatever order it was made in. */
  function parsePath(path) {
    path = (path || []).slice();
    var area = "", folder = "";
    if (path.length >= 2 && isArea(path[path.length - 1]) && !isArea(path[0])) { folder = path[0]; area = canonArea(path[path.length - 1]); }
    else { folder = path[path.length - 1] || ""; var fa = path.filter(isArea)[0] || ""; area = canonArea(fa) || fa; }
    return { area: area, folder: folder };
  }
  /* ================================================================== */

  function b64FromBuffer(buf) {
    var bytes = new Uint8Array(buf), s = "", CH = 0x8000;
    for (var i = 0; i < bytes.length; i += CH) s += String.fromCharCode.apply(null, bytes.subarray(i, i + CH));
    return btoa(s);
  }
  function bufferFromB64(b64) {
    var s = atob(b64), out = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }
  function createDrive(getConn, fetchImpl) {
    var f = fetchImpl || function (u, o) { return fetch(u, o); };
    function conn() { var c = getConn() || {}; return { url: String(c.url || "").trim(), key: String(c.key || "").trim() }; }
    function ready() { var c = conn(); return !!(c.url && c.key); }
    function check(j) {
      if (!j || j.ok !== true) { var e = new Error(j && j.error || "bad-response"); e.code = j && j.error; throw e; }
      return j;
    }
    function withTimeout(ms) {
      var ctl = typeof AbortController !== "undefined" ? new AbortController() : null;
      var t = ctl ? setTimeout(function () { ctl.abort(); }, ms) : null;
      return { signal: ctl ? ctl.signal : undefined, done: function () { if (t) clearTimeout(t); } };
    }
    function get(action, params, ms) {
      var c = conn();
      if (!c.url || !c.key) return Promise.reject(Object.assign(new Error("not-connected"), { code: "not-connected" }));
      var u = new URL(c.url);
      u.searchParams.set("action", action); u.searchParams.set("key", c.key);
      Object.keys(params || {}).forEach(function (k) { u.searchParams.set(k, params[k]); });
      var to = withTimeout(ms || 45000);
      return f(u.toString(), { method: "GET", redirect: "follow", cache: "no-store", credentials: "omit", signal: to.signal })
        .then(function (r) { if (!r.ok) throw new Error("http-" + r.status); return r.json(); })
        .then(check).finally(to.done);
    }
    function post(payload, ms) {
      var c = conn();
      if (!c.url || !c.key) return Promise.reject(Object.assign(new Error("not-connected"), { code: "not-connected" }));
      payload.key = c.key;
      var to = withTimeout(ms || 90000);
      // text/plain JSON: no CORS preflight (same as Launchpad's photo POST).
      return f(c.url, { method: "POST", body: JSON.stringify(payload), headers: { "Content-Type": "text/plain;charset=utf-8" }, redirect: "follow", cache: "no-store", credentials: "omit", signal: to.signal })
        .then(function (r) { if (!r.ok) throw new Error("http-" + r.status); return r.json(); })
        .then(check).finally(to.done);
    }
    function blobOf(j) { return new Blob([bufferFromB64(j.data)], { type: j.mime || "image/jpeg" }); }
    return {
      ready: ready,
      ping: function () { return get("ping", {}, 20000); },
      upload: function (o) {
        return o.blob.arrayBuffer().then(function (buf) {
          return post({ action: "upload", path: o.path || [o.folder], name: o.name, mime: o.mime || "image/jpeg", data: b64FromBuffer(buf), area: o.area || "", taken: o.taken || "" });
        }).then(function (j) { return { fileId: j.fileId, folderId: j.folderId, size: j.size, existed: !!j.existed }; });
      },
      projects: function () { return get("projects").then(function (j) { return j.projects || []; }); },
      list: function (folderId) { return get("list", { folderId: folderId }).then(function (j) { return j.files || []; }); },
      thumb: function (id) { return get("thumb", { id: id }).then(blobOf); },
      photo: function (id) { return get("photo", { id: id }, 60000).then(blobOf); },
      trash: function (folderId) { return post({ action: "trash", folderId: folderId }, 45000); },
      // v1.2: replace a photo's contents in place (Rotate). Needs the Artistry Cam script v1.2 or newer.
      replace: function (id, blob) {
        return blob.arrayBuffer().then(function (buf) {
          return post({ action: "replace", id: id, mime: blob.type || "image/jpeg", data: b64FromBuffer(buf) });
        }).then(function (j) { return { fileId: j.fileId || id, size: j.size, replacedByNew: !!j.replacedByNew }; });
      }
    };
  }
  var api = { AREAS: AREAS, canonArea: canonArea, drivePath: drivePath, parsePath: parsePath, createDrive: createDrive, b64FromBuffer: b64FromBuffer, bufferFromB64: bufferFromB64 };
  root.CamDrive = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof self !== "undefined" ? self : this);
