/* Artistry Cam — project PDF: 4 photos per page (2 x 2), client name and date in the header. Uses vendored pdf-lib. */
(function (root) {
  "use strict";
  async function buildProjectPdf(PDFLib, o) {
    // o: { title, client, street, date, photos: [{ bytes: Uint8Array (JPEG), label }] }
    var doc = await PDFLib.PDFDocument.create();
    var bold = await doc.embedFont(PDFLib.StandardFonts.HelveticaBold);
    var reg = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
    var rgb = PDFLib.rgb, green = rgb(0.208, 0.369, 0.231), gold = rgb(0.91, 0.765, 0.478), grey = rgb(0.4, 0.43, 0.41);
    var W = 612, H = 792, M = 36, HEAD = 64, FOOT = 26, GAP = 12;
    var per = 4, pages = Math.max(1, Math.ceil(o.photos.length / per));
    var cellW = (W - 2 * M - GAP) / 2, cellH = (H - 2 * M - HEAD - FOOT - GAP) / 2 - 14;
    function fitText(t, font, size, max) { t = String(t || ""); while (t && font.widthOfTextAtSize(t, size) > max) t = t.slice(0, -2) + "…"; return t; }
    for (var p = 0; p < pages; p++) {
      var page = doc.addPage([W, H]);
      page.drawRectangle({ x: 0, y: H - 50, width: W, height: 50, color: green });
      page.drawText(fitText(o.client || "Project", bold, 17, W - 2 * M - 150), { x: M, y: H - 32, size: 17, font: bold, color: rgb(1, 1, 1) });
      var dt = String(o.date || "");
      page.drawText(dt, { x: W - M - reg.widthOfTextAtSize(dt, 11), y: H - 30, size: 11, font: reg, color: rgb(1, 1, 1) });
      page.drawRectangle({ x: 0, y: H - 53, width: W, height: 3, color: gold });
      if (o.street) page.drawText(fitText(o.street, reg, 10, W - 2 * M), { x: M, y: H - 68, size: 10, font: reg, color: grey });
      var foot = "Artistry Pavers  ·  Project Photos  ·  Page " + (p + 1) + " of " + pages;
      page.drawText(foot, { x: (W - reg.widthOfTextAtSize(foot, 9)) / 2, y: M - 12, size: 9, font: reg, color: grey });
      for (var k = 0; k < per; k++) {
        var ph = o.photos[p * per + k];
        if (!ph) break;
        var col = k % 2, row = Math.floor(k / 2);
        var cx = M + col * (cellW + GAP), cyTop = H - M - HEAD - row * (cellH + 14 + GAP);
        var img = await doc.embedJpg(ph.bytes);
        var s = Math.min(cellW / img.width, cellH / img.height);
        var w = img.width * s, h = img.height * s;
        page.drawImage(img, { x: cx + (cellW - w) / 2, y: cyTop - cellH + (cellH - h) / 2, width: w, height: h });
        if (ph.label) page.drawText(fitText(ph.label, reg, 8.5, cellW), { x: cx, y: cyTop - cellH - 11, size: 8.5, font: reg, color: grey });
      }
    }
    doc.setTitle(o.title || "Project Photos"); doc.setAuthor("Artistry Pavers LLC");
    doc.setCreator("Artistry Cam"); doc.setProducer("Artistry Cam");
    return doc.save({ useObjectStreams: true });
  }
  var api = { buildProjectPdf: buildProjectPdf };
  root.CamPdf = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof self !== "undefined" ? self : this);
