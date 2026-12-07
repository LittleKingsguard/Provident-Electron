// src/shared/app-branding.ts — **THE SHELL'S BRANDING NAMES, SPELLED ONCE** (`D-497`). The envelope authors the app-name
// node and its loading child; the renderer paints them; main applies the process/window/dock half. The ids are private to
// the foundation (the sheet still uses `#app-name`/`#app-loading` literals), but the envelope, the renderer's branding turn
// and the main default all read these constants rather than three copies of one string.
export const APP_DEFAULT_NAME = 'Provident-Electron'
export const APP_NAME_ID = 'app-name'
