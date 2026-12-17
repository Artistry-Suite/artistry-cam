// Fake DriveApp + Apps Script runtime that runs apps-script/Code.gs (used by test.cjs and the browser test).
const fs = require("fs"), path = require("path"), vm = require("vm");
const R = (p) => path.join(__dirname, "..", p);
/* ---------- fake Drive + Apps Script runtime ---------- */
function makeGas() {
  let n = 0; const items = new Map();
  function iter(arr) { let i = 0; return { hasNext: () => i < arr.length, next: () => arr[i++] }; }
  function folder(name, parent) {
    const f = { id: "F" + (++n), name, parents: parent ? [parent] : [], trashed: false, kind: "folder",
      getId: () => f.id, getName: () => f.name, isTrashed: () => f.trashed, setTrashed: (v) => { f.trashed = v; },
      getParents: () => iter(f.parents), getLastUpdated: () => new Date(),
      kids: () => [...items.values()].filter(x => x.parents.includes(f) && !x.trashed),
      getFoldersByName: (nm) => iter(f.kids().filter(x => x.kind === "folder" && x.name === nm)),
      getFilesByName: (nm) => iter(f.kids().filter(x => x.kind === "file" && x.name === nm)),
      getFolders: () => iter(f.kids().filter(x => x.kind === "folder")),
      getFiles: () => iter(f.kids().filter(x => x.kind === "file")),
      createFolder: (nm) => folder(nm, f),
      createFile: (blob) => { const x = { id: "X" + (++n), name: blob.name, parents: [f], trashed: false, kind: "file", bytes: blob.bytes, mime: blob.mime, desc: "",
        getId: () => x.id, getName: () => x.name, getSize: () => x.bytes.length, isTrashed: () => x.trashed, setTrashed: (v) => { x.trashed = v; }, getParents: () => iter(x.parents),
        getDateCreated: () => new Date(), setDescription: (d) => { x.desc = d; }, getDescription: () => x.desc,
        getBlob: () => mkBlob(x.bytes, x.mime), getThumbnail: () => mkBlob(x.bytes.slice(0, 10), "image/png") };
        items.set(x.id, x); return x; } };
    items.set(f.id, f); return f;
  }
  function mkBlob(bytes, mime, name) { return { bytes, mime, name, getBytes: () => bytes, getContentType: () => mime }; }
  const root = folder("My Drive", null);
  const ctx = {
    DriveApp: { getRootFolder: () => root, getFolderById: (id) => { const x = items.get(id); if (!x || x.kind !== "folder") throw new Error("no folder"); return x; },
      getFileById: (id) => { const x = items.get(id); if (!x || x.kind !== "file") throw new Error("no file"); return x; } },
    PropertiesService: { getScriptProperties: () => ({ getProperty: () => "secret" }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    Utilities: { base64Decode: (s) => [...Buffer.from(s, "base64")], base64Encode: (b) => Buffer.from(b).toString("base64"), newBlob: mkBlob },
    ContentService: { MimeType: { JSON: "json" }, createTextOutput: (s) => ({ s, setMimeType() { return this; } }) },
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(R("apps-script/Code.gs"), "utf8"), ctx);
  return { ctx, root, items, folder };
}
module.exports = { makeGas };
