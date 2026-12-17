# Artistry Cam Drive bridge: one-time setup (about 5 minutes)

Artistry Cam saves photos to **My Drive / Artistry Suite / Artistry Cam / <area> / <client>**. Google only lets an app write
to your Drive after you approve it once, so this small script runs as you. The app works before this is done:
photos wait on the phone ("N waiting to upload") and go up as soon as the connection is set.

1. Signed in as the Google account that owns **Artistry Suite Data** (the same one you used for the other scripts),
   go to **https://script.google.com** and click **New project**. Name it **Artistry Cam**.
2. Delete everything in the editor, paste all of `Code.gs` from this folder, and click **Save**.
3. Click the gear (**Project Settings**). Tick **Show "appsscript.json" manifest file in editor**. Back in the editor,
   open `appsscript.json`, replace it with the `appsscript.json` from this folder, and **Save**.
4. Still in **Project Settings**, scroll to **Script Properties** → **Add script property**:
   Property `ARTISTRY_KEY`, Value = **the same private key you use for Artistry Suite Data** (the one in the apps'
   Settings → Client list connection). **Save script properties.**
5. Click **Deploy → New deployment** → gear → **Web app**. Execute as: **Me**. Who has access: **Anyone**.
   Click **Deploy**, then **Authorize access**, pick your account, **Advanced → Go to Artistry Cam (unsafe)** → **Allow**
   (Google shows that warning for every personal script; it is your own script).
6. Copy the **Web app URL** (ends in `/exec`). On the phone, open Artistry Cam → **Settings → Google Drive connection**,
   paste it, and tap **Test connection**. Done: waiting photos start uploading.

The script asks for full Drive access because Apps Script has no narrower "only my own folder" option for DriveApp. It
only ever reads, adds, or trashes items inside Artistry Suite / Artistry Cam (it checks before every read or trash),
and it never deletes anything permanently. "Delete project" moves the client folder to Drive's Trash (kept 30 days).

To update the script later: paste the new `Code.gs`, then **Deploy → Manage deployments → Edit (pencil) → Version: New
version → Deploy**. The URL stays the same.
If `appsscript.json` in this folder changed too, paste it as well (gear → Show "appsscript.json" manifest file in editor) before deploying. If Google asks you to authorize again (for example after a new permission was added), approve it, otherwise Rotate cannot update photos in Drive.

Rotate (v1.4): replacing a photo's contents uses UrlFetchApp. Because appsscript.json lists its permissions explicitly, it must include https://www.googleapis.com/auth/script.external_request as well as the Drive permission. Without it the script answers replace_no_permission and the app says the Drive script is not allowed to update photos yet.
