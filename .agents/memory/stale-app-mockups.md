# Stale app mockups

Recorded 2026-10-31.

- In brightdigit/Stewed, the exported PNGs `docs/design/01`, `03`, `09` and `10` are stale: old info-bar text, and a “Don’t ask again” checkbox with Delete as the default button. The app SPEC §4.2 removed that checkbox (every delete confirms, Cancel is the default).
- So the designer re-rendered the main-window and delete-sheet screenshots at 2x from the fixed `.dc.html` sources (`DarkMain.dc.html`, `DarkSheet.dc.html`). They’re in `.agents/designs/assets/screenshots/`. Never use the exported PNGs on the site.
- Still wrong in the re-render: the delete sheet says “Also delete the 5 simulators”. Under the app’s 2026-10-29 decision, a delete keeps simulators that a remaining runtime with the same `runtimeIdentifier` can run, so deleting a beta whose final is installed usually deletes 0 (and the checkbox hides). The site copy follows the decision; the screenshot is interim. An issue in brightdigit/Stewed asks to fix the mockup source and SPEC §4.2’s success message.
- All app screenshots still show the old cube placeholder icon in alerts and full-window states, and `assets/app-icon.svg` is a flat placeholder composite. A maintainer issue replaces them with Icon Composer exports and real screenshots.
