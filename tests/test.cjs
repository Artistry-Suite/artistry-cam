// Node tests: node tests/test.cjs   (queue, Drive client, Apps Script with a fake DriveApp, PDF)
const assert = require("assert");
const fs = require("fs"), path = require("path"), vm = require("vm");
const S = require("../store.js"), D = require("../drive.js"), P = require("../campdf.js");
const PDFLib = require("../vendor/pdf-lib.min.js");
const R = (p) => path.join(__dirname, "..", p);

const { makeGas } = require("./gas-mock.cjs");
function gasFetch(gas) {
  return async (url, opt) => {
    let out;
    if (opt.method === "POST") out = gas.ctx.doPost({ postData: { contents: opt.body } });
    else { const u = new URL(url); out = gas.ctx.doGet({ parameter: Object.fromEntries(u.searchParams) }); }
    return { ok: true, status: 200, json: async () => JSON.parse(out.s) };
  };
}

(async () => {
  // naming = Estimates fileBase rule without the "Artistry Pavers Proposal" prefix
  assert.strictEqual(S.folderName(" John  Smith ", "123 Green Ave/Unit 2"), "John Smith - 123 Green Ave Unit 2");
  assert.strictEqual(S.folderName("Ana", ""), "Ana");
  assert.deepStrictEqual(S.fitSize(4000, 3000, 2000), { w: 2000, h: 1500 });
  assert.deepStrictEqual(S.fitSize(1200, 1600, 2000), { w: 1200, h: 1600 });
  assert.ok(/^Ana - Driveway - 2026-12-17 07\.05\.09 \(2\)\.jpg$/.test(S.photoName("Ana", "Driveway", new Date(2026, 11, 17, 7, 5, 9), 2)));

  // Apps Script: key, upload, idempotent retry, list, projects, thumb/photo, trash safety
  const gas = makeGas();
  let conn = { url: "https://script.google.com/macros/s/X/exec", key: "secret" };
  const drive = D.createDrive(() => conn, gasFetch(gas));
  assert.ok(drive.ready());
  await drive.ping();
  const jpg = new Blob([Uint8Array.from([0xff, 0xd8, 1, 2, 3, 0xff, 0xd9])], { type: "image/jpeg" });
  const pf = S.projectFolderName("John Smith", "123 Green Ave", "Driveway", new Date(2026, 11, 17));
  assert.strictEqual(pf, "John Smith - 123 Green Ave - Driveway - 2026-12-17");
  assert.strictEqual(S.uniqueName(pf, [pf]), pf + " (2)");
  assert.strictEqual(S.uniqueName(pf, [pf, pf + " (2)"]), pf + " (3)");
  assert.deepStrictEqual(S.parseProjectFolder(pf + " (2)", D.AREAS), { base: "John Smith - 123 Green Ave", area: "Driveway", date: "2026-12-17" });
  assert.deepStrictEqual(S.parseProjectFolder("Odd name", D.AREAS), { base: "Odd name", area: "", date: "" });
  const P1 = D.drivePath("Driveway", pf);
  assert.deepStrictEqual(P1, ["Driveway", pf]);
  const up1 = await drive.upload({ path: P1, name: "a.jpg", blob: jpg, area: "Driveway" });
  const up2 = await drive.upload({ path: P1, name: "a.jpg", blob: jpg });
  // a second client in the same area, and a client-first folder made by the other layout
  const upB = await drive.upload({ path: ["Driveway", "Ana Lopez"], name: "b.jpg", blob: jpg });
  const upC = await drive.upload({ path: ["Ana Lopez", "Patio"], name: "c.jpg", blob: jpg });
  assert.strictEqual(up1.fileId, up2.fileId); assert.ok(up2.existed);
  const projs = await drive.projects();
  assert.strictEqual(projs.length, 3);
  const pj = projs.find(x => x.folderId === up1.folderId);
  assert.strictEqual(pj.count, 1); assert.strictEqual(pj.bytes, 7);
  assert.deepStrictEqual(D.parsePath(pj.path), { area: "Driveway", folder: pf });
  assert.deepStrictEqual(D.parsePath(projs.find(x => x.folderId === upC.folderId).path), { area: "Patio", folder: "Ana Lopez" });
  const files = await drive.list(up1.folderId);
  assert.strictEqual(files[0].area, "Driveway");
  const full = new Uint8Array(await (await drive.photo(up1.fileId)).arrayBuffer());
  assert.deepStrictEqual([...full], [0xff, 0xd8, 1, 2, 3, 0xff, 0xd9]);
  await drive.thumb(up1.fileId);
  // path is My Drive / Artistry Suites / Artistry Cam / client
  const f = gas.items.get(up1.folderId);
  assert.strictEqual(f.name, pf); assert.strictEqual(f.parents[0].name, "Driveway");
  assert.strictEqual(f.parents[0].parents[0].name, "Artistry Cam"); assert.strictEqual(f.parents[0].parents[0].parents[0].name, "Artistry Suite");
  // never trash a whole area folder
  await assert.rejects(drive.trash(f.parents[0].id), /has_subfolders/);
  // trash refuses folders outside Artistry Cam
  const outside = gas.root.createFolder("Taxes");
  await assert.rejects(drive.trash(outside.id), /not_a_cam_project/);
  assert.strictEqual(outside.trashed, false);
  await drive.trash(up1.folderId);
  assert.strictEqual(f.trashed, true);
  assert.strictEqual(f.parents[0].trashed, false, "Driveway still holds Ana Lopez");
  assert.strictEqual((await drive.projects()).length, 2);
  await drive.trash(upB.folderId);
  assert.strictEqual(f.parents[0].trashed, true, "empty Driveway folder tidied up");
  await drive.trash(upC.folderId);
  assert.strictEqual(gas.items.get(upC.folderId).parents[0].trashed, true, "empty client folder tidied up (client-first)");
  assert.strictEqual((await drive.projects()).length, 0);
  assert.ok([...gas.items.values()].find(x => x.name === "Artistry Cam" && !x.trashed), "Artistry Cam itself is kept");
  // wrong key
  conn = { url: conn.url, key: "nope" };
  await assert.rejects(drive.ping(), /unauthorized/);
  conn = { url: conn.url, key: "secret" };

  // Queue: offline keeps items; local copy deleted only after Drive confirms
  const mem = S.memAdapter();
  let online = false, uploaded = [];
  const fake = { ready: () => true, upload: async (o) => { if (!online) throw new Error("offline"); uploaded.push(o.name); return { fileId: "id-" + o.name, folderId: "F" }; } };
  const confirmed = [];
  const q = S.createQueue(mem, fake, { onUploaded: async (it, res) => { assert.ok(mem._map.has(it.id), "still local while confirming"); confirmed.push(res.fileId); } });
  for (let i = 1; i <= 3; i++) await q.add({ id: "p" + i, projectId: "P1", folder: "Ana", name: "n" + i + ".jpg", blob: jpg });
  let r = await q.flush();
  assert.strictEqual(r.failed, 1); assert.strictEqual(await q.count(), 3);
  assert.strictEqual((await mem.get("p1")).tries, 1);
  online = true;
  r = await q.flush();
  assert.strictEqual(r.done, 3); assert.strictEqual(await q.count(), 0);
  assert.deepStrictEqual(uploaded, ["n1.jpg", "n2.jpg", "n3.jpg"]);
  // Drive answered without a file id: keep the photo
  const bad = S.createQueue(S.memAdapter(), { ready: () => true, upload: async () => ({}) });
  await bad.add({ id: "z", folder: "A", name: "z.jpg", blob: jpg });
  await bad.flush(); assert.strictEqual(await bad.count(), 1);
  // not connected: nothing sent, nothing lost
  const nc = S.createQueue(S.memAdapter(), { ready: () => false, upload: async () => { throw new Error("x"); } });
  await nc.add({ id: "y", folder: "A", name: "y.jpg", blob: jpg });
  assert.ok((await nc.flush()).skipped); assert.strictEqual(await nc.count(), 1);
  // removeProject
  await q.add({ id: "k1", projectId: "P2", folder: "B", name: "k.jpg", blob: jpg });
  online = false; await q.removeProject("P2"); assert.strictEqual(await q.count(), 0);

  // PDF: 9 photos -> 3 pages
  const tinyJpg = new Uint8Array(fs.readFileSync(R("tests/fixture.jpg")));
  const photos = Array.from({ length: 9 }, (_, i) => ({ bytes: tinyJpg, label: "Photo " + (i + 1) }));
  const bytes = await P.buildProjectPdf(PDFLib, { title: "t", client: "John Smith", street: "123 Green Ave", date: "Dec 17, 2026", photos });
  const back = await PDFLib.PDFDocument.load(bytes);
  assert.strictEqual(back.getPageCount(), 3);
  fs.writeFileSync("/tmp/ac-test.pdf", bytes);
  console.log("all tests passed");
})().catch((e) => { console.error("FAIL", e); process.exit(1); });
