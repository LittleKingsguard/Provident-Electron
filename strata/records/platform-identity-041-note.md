# `0.4.1` — the platform identity a fork sets: the Linux and macOS half is documented, not wired

**Status:** PREPARED (tree at `0.4.1`; publish awaits the operator's OTP) · **Date:** 2026-12-21 · **Source:** the operator's
*"Document it in the forking guide"* after the question *"Is the Linux/Apple equivalent implemented?"*.

## Why there is no second call

Only the Windows identity is runtime-settable: `app.setAppUserModelId` (`D-602`). The other two are packaging metadata and
cannot lawfully become a live module-branding member:

- **Linux** — `app.setDesktopName('<name>.desktop')` (or `desktopName` in `package.json`) must run **before `ready`**, and
  the value must match the `.desktop` file the package actually installs; it is also what associates a LauncherEntry
  badge/progress with the launcher entry. A module's branding is named at activation, after `ready`, and a module cannot
  know the installed file's name. A live value would be ignored or point the desktop portal at a file that does not exist.
- **macOS** — the bundle identifier (`CFBundleIdentifier`, or the packager's `appId`) is read from the packaged
  `Info.plist`; there is no runtime setter. The live macOS branding that does work is the window and dock icon, already
  carried by `capabilities.app.icon`.

A module's `name` also does not move the OS identity: `app.setName` overrides Electron's internal name, not the name the OS
uses. So a fork must not expect taskbar grouping or notification identity to follow the in-bar name.

## What landed

`docs/guides/forking.md` gains **§1.4**, "The platform identity a fork sets when it packages": the Windows id (with the
foundation constant to change), the Linux `.desktop` name and its pre-`ready` constraint, and the macOS bundle id, with the
one sentence that says the module name is not the OS identity. No code moves; no test is added, because the claim is a
platform fact Electron's own typings state and nothing in the process can observe a launcher entry on this host.

## Gates and artifact

The guide is a required tarball artifact, so `strata/records/foundation-041-prepublish.md` carries the re-measured pack
after this page lands. The four legs are unchanged by a guide edit (no test reads the file).

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"docs/guides/forking.md","d":"D-602","why":"D-602: the Linux/macOS identity limit and the packaging knobs a fork owns"},
{"path":"strata/records/platform-identity-041-note.md","d":"D-602","why":"D-602: this note"}
]}
```
