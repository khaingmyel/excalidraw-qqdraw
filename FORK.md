# qqdraw fork of Excalidraw

This repository is the canvas engine for **qqdraw**, a multiplayer mood board. It
is a fork of [excalidraw/excalidraw](https://github.com/excalidraw/excalidraw),
based on tag `v0.18.1`, developed on the `qqdraw` branch.

## Ground rules

- **Only this repo's toolchain builds it.** Do not run `bun install` here, and do
  not add this package to a Bun/pnpm workspace elsewhere: another resolver will
  install different versions of our pinned dependencies and `yarn gen:types`
  will fail with unrelated type errors.
- **Keep `packages/excalidraw/node_modules`.** Yarn stores non-hoisted copies
  there (`@excalidraw/math`, `nanoid`, …); the SCSS build fails without them.
  Restore with `bun run canvas:install` from the parent checkout.
- **Node engines:** `package.json` declares Node 18–22. Builds run with
  `YARN_IGNORE_ENGINES=1` on newer Node; keep that when adding scripts.

## Build

```bash
yarn install --ignore-engines
yarn build:package              # dist/{dev,prod} + .d.ts
yarn --cwd packages/excalidraw build:esm:watch   # dev bundle, watch mode
```

The parent repository consumes `dist/` through `packages/canvas`; see
`docs/fork.md` in that repository for the full workflow, decisions and upstream
merge runbook.

## Invariants expected by the host app

1. Remote scene updates must be applicable without entering the local undo stack
   (`CaptureUpdateAction.NEVER`).
2. `getSceneElementsIncludingDeleted()` must keep returning tombstones, and
   `onChange` must keep reporting them — the collaboration layer depends on both.

## Divergence from upstream

Keep this list current; it is the fastest way to see what a merge must preserve.

| Date | Area | Change | Why |
| --- | --- | --- | --- |
| 2026-11-13 | `scripts/buildPackage.js` | `--watch` support via esbuild `context()` (dev bundle only) | Fast edit→reload loop for the host app |
| 2026-11-13 | `packages/excalidraw/package.json` | Added `build:esm:watch` and `gen:types:watch` | Same as above |
| 2026-11-13 | `packages/excalidraw/index.tsx` | Export `EXCALIDRAW_FORK = "qqdraw-fork-excalidraw-0.18.1"` | Lets the host app log the live build and pin itself to the fork at type-check time |

Nothing in the editor's behaviour has been changed yet beyond the build tooling
and that exported constant; the collaboration layer lives in the host app.
