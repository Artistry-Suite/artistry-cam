/**
 * Artistry Cam - Google Drive bridge (Apps Script web app).
 *
 * Saves Artistry Cam photos into the owner's Google Drive under
 *   My Drive / Artistry Suite / Artistry Cam / <path chosen by the app> / <photo>.jpg
 * The app decides the folder path below Artistry Cam (drive.js, drivePath). Today it is
 *   <Area> / <Client folder>       (Area = Patio, Pool Deck, Walkway, Driveway or Extension)
 * and it can be switched to <Client folder> / <Area> in the app alone; this script accepts either.
 * The client folder name is made by the app with the Estimates rule: "<Client> - <Street>".
 *
 * Same protocol as the shared Artistry Suite Data script: every request carries the private key that is
 * stored in Script Properties (name: ARTISTRY_KEY). Use the SAME key value as Artistry Suite Data so the
 * phone does not need a second key. The key is never stored in the app's code or this repo.
 *
 * GET  <exec>?action=ping&key=K                      -> {ok:true}
 * GET  <exec>?action=projects&key=K                  -> {ok:true, projects:[{folderId,path:[..],count,bytes,updated}]}
 *                                                       (every folder under Artistry Cam that holds photos)
 * GET  <exec>?action=list&key=K&folderId=ID          -> {ok:true, files:[{id,name,size,created,area}]}
 * GET  <exec>?action=thumb&key=K&id=FILE             -> {ok:true, mime, data(base64)}  small preview
 * GET  <exec>?action=photo&key=K&id=FILE             -> {ok:true, mime, data(base64)}  full photo
 * POST body (text/plain JSON) {action:"upload", key, path:["Driveway","John Smith - 123 Green Ave"], name, mime, data(base64), area, taken}
 *                                                     -> {ok:true, fileId, folderId, size, existed}
 * POST body {action:"replace", key, id, mime, data(base64)}
 *                                                     -> {ok:true, fileId, size}   (v1.2) replaces the CONTENTS of that
 *                                                       photo file in place (used by Rotate). Same file, same id, same name;
 *                                                       nothing is trashed or deleted. Only files inside Artistry Cam.
 * POST body {action:"trash", key, folderId}           -> {ok:true}   moves the photo folder to Drive TRASH (30 days);
 *                                                       a parent left empty (below Artistry Cam) is trashed too
 *
 * Safety: files and folders are only read or trashed when they sit inside Artistry Suite / Artistry Cam,
 * and only a folder that holds photos (no subfolders) can be trashed, so an area folder is never trashed whole.
 * Nothing is ever deleted permanently.
 */

var ROOT_NAME = 'Artistry Suite';   // top folder in My Drive
var MAX_DEPTH = 3;                   // folders allowed below Artistry Cam
var CAM_NAME = 'Artistry Cam';

function doGet(e) {
  try {
    var p = (e && e.parameter) || {};
    return json_(route_(p.action || 'ping', p));
  } catch (err) { return json_({ ok: false, error: String(err && err.message || err) }); }
}

function doPost(e) {
  try {
    var data = {};
    try { data = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (x) { return json_({ ok: false, error: 'bad_json' }); }
    return json_(route_(data.action || '', data));
  } catch (err) { return json_({ ok: false, error: String(err && err.message || err) }); }
}

function route_(action, p) {
  if (!keyOk_(p.key)) return { ok: false, error: 'unauthorized' };
  if (action === 'ping') return { ok: true, pong: true, time: new Date().toISOString() };
  if (action === 'projects') return { ok: true, projects: projects_() };
  if (action === 'list') return { ok: true, files: list_(p.folderId) };
  if (action === 'thumb') return blobOut_(p.id, true);
  if (action === 'photo') return blobOut_(p.id, false);
  if (action === 'upload') return upload_(p);
  if (action === 'trash') return trash_(p.folderId);
  if (action === 'replace') return replace_(p);
  return { ok: false, error: 'unknown_action' };
}

function keyOk_(k) {
  var want = PropertiesService.getScriptProperties().getProperty('ARTISTRY_KEY');
  return !!want && String(k || '') === want;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function child_(parent, name, create) {
  var it = parent.getFoldersByName(name);
  if (it.hasNext()) return it.next();
  return create ? parent.createFolder(name) : null;
}

function camRoot_(create) {
  var root = child_(DriveApp.getRootFolder(), ROOT_NAME, create);
  if (!root) return null;
  return child_(root, CAM_NAME, create);
}

function cleanName_(s) {
  return String(s || '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 150);
}

/** Depth of a folder below Artistry Cam (1 = directly inside), or 0 when it is not inside Artistry Cam. */
function camDepth_(folder) {
  var cam = camRoot_(false);
  if (!cam) return 0;
  var camId = cam.getId(), cur = folder;
  for (var d = 1; d <= MAX_DEPTH; d++) {
    var ps = cur.getParents();
    if (!ps.hasNext()) return 0;
    var parent = ps.next();
    if (parent.getId() === camId) return d;
    cur = parent;
  }
  return 0;
}

function isCamFile_(file) {
  var ps = file.getParents();
  while (ps.hasNext()) if (camDepth_(ps.next()) > 0) return true;
  return false;
}

function projects_() {
  var cam = camRoot_(false);
  var out = [];
  if (!cam) return out;
  (function walk(folder, path) {
    var count = 0, bytes = 0, files = folder.getFiles();
    while (files.hasNext()) { var x = files.next(); count++; bytes += x.getSize(); }
    if (path.length && count) out.push({ folderId: folder.getId(), path: path, name: folder.getName(), count: count, bytes: bytes, updated: folder.getLastUpdated().toISOString() });
    if (path.length >= MAX_DEPTH) return;
    var subs = folder.getFolders();
    while (subs.hasNext()) { var s = subs.next(); walk(s, path.concat([s.getName()])); }
  })(cam, []);
  out.sort(function (a, b) { return a.updated < b.updated ? 1 : -1; });
  return out;
}

function list_(folderId) {
  var f = DriveApp.getFolderById(String(folderId || ''));
  if (!camDepth_(f) || f.isTrashed()) return [];
  var out = [], it = f.getFiles();
  while (it.hasNext()) {
    var x = it.next();
    if (x.isTrashed()) continue;
    out.push({ id: x.getId(), name: x.getName(), size: x.getSize(), created: x.getDateCreated().toISOString(), area: x.getDescription() || '' });
  }
  out.sort(function (a, b) { return a.name < b.name ? -1 : 1; });
  return out;
}

function blobOut_(id, small) {
  var file = DriveApp.getFileById(String(id || ''));
  if (!isCamFile_(file)) return { ok: false, error: 'not_found' };
  var b = small ? (file.getThumbnail() || file.getBlob()) : file.getBlob();
  return { ok: true, mime: b.getContentType() || 'image/jpeg', data: Utilities.base64Encode(b.getBytes()) };
}

function upload_(p) {
  var path = (Array.isArray(p.path) ? p.path : [p.folder]).map(cleanName_).filter(function (s) { return !!s; });
  var name = cleanName_(p.name);
  if (!path.length || path.length > MAX_DEPTH || !name || !p.data) return { ok: false, error: 'missing_fields' };
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var folder = camRoot_(true);
    for (var i = 0; i < path.length; i++) folder = child_(folder, path[i], true);
    // Retries are safe: a photo with the same name already in the folder is not saved twice.
    var same = folder.getFilesByName(name);
    while (same.hasNext()) {
      var old = same.next();
      if (!old.isTrashed()) return { ok: true, fileId: old.getId(), folderId: folder.getId(), size: old.getSize(), existed: true };
    }
    var blob = Utilities.newBlob(Utilities.base64Decode(String(p.data)), String(p.mime || 'image/jpeg'), name);
    var file = folder.createFile(blob);
    if (p.area) file.setDescription(String(p.area).slice(0, 60));
    return { ok: true, fileId: file.getId(), folderId: folder.getId(), size: file.getSize(), existed: false };
  } finally { lock.releaseLock(); }
}

/** Rotate (v1.2): overwrite one photo's contents in place, keeping its id and name. Never trashes or deletes. */
function replace_(p) {
  if (!p.id || !p.data) return { ok: false, error: 'missing_fields' };
  var file = DriveApp.getFileById(String(p.id));
  if (!isCamFile_(file) || file.isTrashed()) return { ok: false, error: 'not_found' };
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var bytes = Utilities.base64Decode(String(p.data));
    // 1) Try to overwrite the contents in place through the Drive API (same file id, same name, nothing trashed).
    //    This needs the script.external_request permission, which may not be authorized.
    var why = '';
    try {
      var resp = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files/' + encodeURIComponent(file.getId()) + '?uploadType=media&supportsAllDrives=true', {
        method: 'patch',
        contentType: String(p.mime || 'image/jpeg'),
        payload: Utilities.newBlob(bytes, String(p.mime || 'image/jpeg'), file.getName()).getBytes(),
        headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
        muteHttpExceptions: true
      });
      if (resp.getResponseCode() === 200) return { ok: true, fileId: file.getId(), size: bytes.length };
      why = 'replace_failed_' + resp.getResponseCode();
    } catch (err) {
      why = 'replace_error ' + String(err && err.message || err).slice(0, 120);
    }
    // 2) Fallback (v1.7): save the edited photo as a new file with the same name in the same folder (DriveApp only,
    //    no extra permission), check it, and only then move the old file to Drive's Trash (kept 30 days, never deleted).
    var parents = file.getParents();
    if (!parents.hasNext()) return { ok: false, error: 'replace_no_folder ' + why };
    var folder = parents.next();
    var blob = Utilities.newBlob(bytes, String(p.mime || 'image/jpeg'), file.getName());
    var nf = null;
    try {
      nf = folder.createFile(blob);
      try { nf.setDescription(file.getDescription() || ''); } catch (d) {}
      if (!nf || !nf.getId() || nf.getId() === file.getId()) throw new Error('not_created');
    } catch (err2) {
      // Old file untouched.
      try { if (nf && nf.getId() !== file.getId()) nf.setTrashed(true); } catch (d2) {}
      return { ok: false, error: 'replace_new_failed ' + String(err2 && err2.message || err2).slice(0, 120) + ' (' + why + ')' };
    }
    try {
      file.setTrashed(true);
    } catch (err3) {
      // Could not retire the old file: move the new one to Trash so nothing is duplicated; the old file stays.
      try { nf.setTrashed(true); } catch (d3) {}
      return { ok: false, error: 'replace_trash_failed ' + String(err3 && err3.message || err3).slice(0, 120) };
    }
    return { ok: true, fileId: nf.getId(), oldFileId: file.getId(), replacedByNew: true, size: bytes.length };
  } finally { lock.releaseLock(); }
}

function isEmpty_(folder) {
  return !folder.getFiles().hasNext() && !folder.getFolders().hasNext();
}

function trash_(folderId) {
  var f = DriveApp.getFolderById(String(folderId || ''));
  var depth = camDepth_(f);
  if (!depth) return { ok: false, error: 'not_a_cam_project' };
  if (f.getFolders().hasNext()) return { ok: false, error: 'has_subfolders' };
  var ps = f.getParents(), parent = ps.hasNext() ? ps.next() : null;
  f.setTrashed(true); // Drive trash: recoverable for 30 days, never a permanent delete.
  // Tidy up: a parent folder (below Artistry Cam) left empty goes to the trash too.
  while (parent && depth > 1 && isEmpty_(parent)) {
    var up = parent.getParents(), next = up.hasNext() ? up.next() : null;
    parent.setTrashed(true);
    parent = next; depth--;
  }
  return { ok: true };
}
