# Artistry Cam

Installable web app (PWA) for Artistry Pavers LLC that takes project photos by client and job area and keeps them out of the
phone's gallery. Since v1.5, new photos stay in the app for review (rotate, zoom, markup) and go to Google Drive only when you tap Save & upload; the phone holds each photo until Drive confirms it arrived.

Live: https://artistry-suite.github.io/artistry-cam/

- **v1.0 (preview):** first build.
  - Same look as Artistry Estimates (theme copied from Estimates `style.css`, same `sounds/click.mp3` and `sounds/coin.mp3`), Hub button to the Artistry Suite home.
  - **Client picker** is the same as Estimates: "Pick client from list" reads the Artistry Suite Data sheet through the shared `artistry-suite-connection` (URL + private key in this device's localStorage, never in this repo). Typing a client by hand always works.
  - **Area** is one of Patio, Pool Deck, Walkway, Driveway, Extension (required).
  - **Each job is its own project.** Its Drive folder is `<Client> - <Street> - <Area> - <YYYY-MM-DD>` (the client part is the Estimates file-name rule, `P.fileBase` without the "Artistry Pavers Proposal" prefix). If that name is already used, " (2)", " (3)" … is added. Starting photos for a client who already has a project in that area asks: add to an existing project, or start a new one.
  - **Drive layout** (Victor's choice, area first): `My Drive / Artistry Suite / Artistry Cam / <Area> / <project folder> / photos`. The path is built in ONE function, `drivePath` in `drive.js`; the project list and delete work from each folder's own id, so flipping the order later only touches that function.
  - **Quick capture:** in-app camera (getUserMedia, rear camera), one tap per photo, no confirm step, thumbnail strip and count. No file-input capture and no downloads, so photos never reach the phone gallery. "Save (n)" closes the camera and saves the project with the coin sound.
  - **Smaller photos:** JPEG, longest side 2000 px, quality 0.8 (about 150–600 KB each from a phone camera).
  - **Upload queue:** each photo is stored in IndexedDB (`ac-queue`) the moment it is taken, uploaded in order, and deleted from the phone only after Drive answers with a file id. Offline or failed uploads stay and retry when the phone is back online, when the app comes to the front, and every 30 s. A gold "N waiting to upload" badge shows on the start screen and under the header. The app asks the browser for persistent storage. Re-sending a photo after a lost answer does not duplicate it (the script returns the file already saved under that name).
  - **Photo names:** `<Client> - <Street> - <Area> - YYYY-MM-DD HH.MM.SS.jpg` (" (2)" when two are taken in the same second).
  - **Projects:** list with photo count, total size and start date, filter by area, merged with what is in Drive (projects made on another phone show too). Opening a project shows its photos (thumbnails from Drive; photos still waiting show from the phone with a gold ⬆).
  - **Delete project:** "Delete <client> – <area> – <date> project, N photos?" then the project's Drive folder goes to **Google Drive's Trash** (kept 30 days), never a permanent delete. An area folder left empty is trashed too; the script refuses to trash a folder that still holds other folders.
  - **Export:** PDF (4 photos per page, 2 × 2, client, area and date in a green header) or JPEG (one file per photo), Create & Share then Share / Download, like Estimates. Needs signal for photos already in Drive.
  - English only, dark theme only in this preview.
- **v1.5 (preview): review before upload, plus markup.**
  - New photos are **not uploaded automatically**. They stay on the phone (IndexedDB ac-queue, marked held) in an unsaved state: UNSAVED tag on the tile, N unsaved in the badge, the project header and the project list. Photos that were already waiting from earlier versions still upload as before.
  - The project shows **Save & upload (N)**. It releases that project's unsaved photos into the same upload queue as before (retry, phone copy removed only after Drive confirms and the project stores the Drive id). The camera's Save (n) button is now **Review (n)**. The old Save Project card is hidden.
  - Before Save, Rotate and Mark up change only the phone copy. After upload, both use the Drive replace action (same file id and name).
  - Leaving a project with unsaved photos (Home or Hub) asks first; closing the app triggers the browser's leave warning where supported. Unsaved photos survive app restarts.
  - **Delete photo** in the viewer removes an unsaved photo after a confirm.
  - **Mark up** (viewer): pen, arrow and text label; red, yellow, white, black, gold, green; three widths; undo, clear, cancel, done. One finger draws, two fingers pinch-zoom and move. Done flattens the markup into the JPEG (quality 0.8). The unmarked copy is kept in IndexedDB ac-orig until Save, so **Revert markup** can restore it. Only the marked version is uploaded.
  - The Drive script is unchanged from v1.4 (markup on uploaded photos uses the same replace action as Rotate).
- **Google Drive connection:** a small Apps Script web app that runs as Victor (`apps-script/Code.gs`). One-time setup in `apps-script/SETUP.md`; its `/exec` URL goes in Settings → Google Drive connection. It uses the same private key as Artistry Suite Data (Script Property `ARTISTRY_KEY`), so the phone needs no second key.
- Files: `app.js` (screens), `store.js` (upload queue, naming), `drive.js` (everything that talks to Drive, including `drivePath`), `campdf.js` (PDF). pdf-lib is vendored in `vendor/`.
- Tests: `node tests/test.cjs` runs the queue, naming, Drive client and the Apps Script itself against a fake Drive (`tests/gas-mock.cjs`), plus the PDF.
- To ship an update: change files, bump `APP_VERSION` in `app.js` and `CACHE` in `sw.js`, push to `main`. Installed copies pick up the new version when opened (if the camera is open, a "New version ready, tap to refresh" bar shows instead).
