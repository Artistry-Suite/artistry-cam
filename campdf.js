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

  /* v1.10: JPEG sheets, same layout as the PDF (US Letter proportions, 4 photos per page, 2 x 2).
     o: { client, street, date, photos: [{ blob, label }] } -> Promise of JPEG Blobs, one per page. */
  async function buildProjectJpegSheets(o) {
    var SC = 3; // 3x Letter: 1836 x 2376 px
    var W = 612, H = 792, M = 36, HEAD = 64, FOOT = 26, GAP = 12;
    var per = 4, pages = Math.max(1, Math.ceil(o.photos.length / per));
    var cellW = (W - 2 * M - GAP) / 2, cellH = (H - 2 * M - HEAD - FOOT - GAP) / 2 - 14;
    var FONT = "Helvetica, Arial, sans-serif";
    var out = [];
    function fitText(g, t, max) { t = String(t || ""); if (g.measureText(t).width <= max) return t; while (t && g.measureText(t + "…").width > max) t = t.slice(0, -1); return t + "…"; }
    for (var p = 0; p < pages; p++) {
      var c = document.createElement("canvas"); c.width = W * SC; c.height = H * SC;
      var g = c.getContext("2d");
      g.scale(SC, SC);
      g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, H);
      g.fillStyle = "rgb(53,94,59)"; g.fillRect(0, 0, W, 50);
      g.fillStyle = "rgb(232,195,122)"; g.fillRect(0, 50, W, 3);
      g.fillStyle = "#ffffff"; g.textBaseline = "alphabetic";
      g.font = "bold 17px " + FONT;
      g.fillText(fitText(g, o.client || "Project", W - 2 * M - 150), M, 32);
      var dt = String(o.date || "");
      g.font = "11px " + FONT;
      g.fillText(dt, W - M - g.measureText(dt).width, 30);
      if (o.street) { g.fillStyle = "rgb(102,110,105)"; g.font = "10px " + FONT; g.fillText(fitText(g, o.street, W - 2 * M), M, 68); }
      var foot = "Artistry Pavers  ·  Project Photos  ·  Page " + (p + 1) + " of " + pages;
      g.fillStyle = "rgb(102,110,105)"; g.font = "9px " + FONT;
      g.fillText(foot, (W - g.measureText(foot).width) / 2, H - (M - 12));
      for (var k = 0; k < per; k++) {
        var ph = o.photos[p * per + k];
        if (!ph) break;
        var col = k % 2, row = Math.floor(k / 2);
        var cx = M + col * (cellW + GAP), cyTop = M + HEAD + row * (cellH + 14 + GAP);
        var img = await createImageBitmap(ph.blob, { imageOrientation: "none" });
        var s = Math.min(cellW / img.width, cellH / img.height);
        var w = img.width * s, h = img.height * s;
        g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
        g.drawImage(img, cx + (cellW - w) / 2, cyTop + (cellH - h) / 2, w, h);
        if (img.close) img.close();
        if (ph.label) { g.fillStyle = "rgb(102,110,105)"; g.font = "8.5px " + FONT; g.fillText(fitText(g, ph.label, cellW), cx, cyTop + cellH + 11); }
      }
      out.push(await new Promise(function (res) { c.toBlob(res, "image/jpeg", 0.9); }));
      c.width = 1; c.height = 1;
    }
    return out;
  }
  var api = { buildProjectPdf: buildProjectPdf, buildProjectJpegSheets: buildProjectJpegSheets };
  root.CamPdf = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof self !== "undefined" ? self : this);
