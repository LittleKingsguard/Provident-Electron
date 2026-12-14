# The reset's outside-root suppression — option (a), because the foundation's own harness uses OS-temp profiles

**Status:** LANDED (tree at `0.1.6`, prepared not published) · **Date:** 2026-12-14 ·
**Source:** the consumer's policy question before its P4 slice: its batteries reset profiles under `/tmp/opencode/<run>`,
outside the app root, so the packaged `provident-reset` refuses them.

## The question and the framework answer

The consumer offered two shapes: **(a)** an explicit, printed `--allow-outside-root`; **(b)** guidance that test profiles
live under the app root (`.profiles/`, gitignored), leaving the packaged reset unchanged. It would take (b) if the
foundation's own harness did the same.

**The foundation's harness does not.** `scripts/electron-spawn.mjs` creates each fresh profile with
`mkdtempSync(join(tmpdir(), 'provident-…'))`; `electron-ui.mjs` and `electron-divergence.mjs` consume the same
`makeFreshProfile`/scratch helpers. The foundation's own gates therefore run on OS-temp profiles, outside the app root. The
framework-consistent answer is **(a)** — an explicit, printed suppression; moving the harness (or telling downstream apps to
move theirs) under the root would be the weaker change and would make the reset's production guard the odd one out.

## What landed

- `containmentProblem(root, target, {allowOutsideRoot})` and
  `resetProfile({root, target, dryRun, allowOutsideRoot})`; the CLI accepts `--allow-outside-root`.
- Without the flag: unchanged (strict descendant only; root itself, `..`, outside paths and symlink targets refused).
- With the flag: an outside-root target is admitted **and the reading says so** (`outsideRoot: true`; the CLI prints
  `[reset] allowed outside the app root by --allow-outside-root (named suppression): <target>` before removing).
- **The suppression has a floor**: `/`, the user's home, a one-segment path (e.g. `/tmp`), the app root itself, and any
  target that *contains* the app root remain refused; a symlink target is still refused.
- The `D-40` realpath entry guard is untouched.

## Measured

`RL-4` — a temp profile outside the root: refused without the flag; with the flag it is removed and `outsideRoot` is true;
`/`, `tmpdir()`, `homedir()`, the app root's parent and the app root itself are each refused by name. `RL-1`..`RL-3` stand.
`typecheck`/`typecheck:tests` clean; the reset unit file is 4/4.

## Packaging traceability (the 0.1.5 nit)

The published tarball's `README.md` predates the post-publication record commits: it is the prepublish text, while the record
commit updates the release line. The delta is **`README.md` only** — stated in
`foundation-015-publication.md` and here. The next publish starts from the prepublish tree; the post-publication record
commit is the same one-file delta, by construction. If byte-reproducibility is ever required, tag the prepublish commit and
keep the post-publication README edit as a documented post-tag delta (it cannot be inside the tarball it announces).

## Scope

```boundary-declared
{"unit":"modularity","layer":"L0","module":null,"writes":[
{"path":"scripts/reset.mjs","d":"D-549","why":"D-549: the named --allow-outside-root suppression and its floor"},
{"path":"tests/unit/reset.test.ts","d":"D-549","why":"D-549: RL-4 admits a temp profile and floors the catastrophic set"},
{"path":"strata/records/reset-outside-root-suppression.md","d":"D-549","why":"D-549: this record"}
]}
```
