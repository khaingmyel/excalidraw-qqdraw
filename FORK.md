# qqdraw fork of Excalidraw

This repository is the canvas engine for **qqdraw**, a multiplayer mood board. It is a fork of [excalidraw/excalidraw](https://github.com/excalidraw/excalidraw), based on tag `v0.18.1`, developed on the `qqdraw` branch.

## Ground rules

- **Only this repo's toolchain builds it.** Do not run `bun install` here, and do not add this package to a Bun/pnpm workspace elsewhere: another resolver will install different versions of our pinned dependencies and `yarn gen:types` will fail with unrelated type errors.
- **Keep `packages/excalidraw/node_modules`.** Yarn stores non-hoisted copies there (`@excalidraw/math`, `nanoid`, …); the SCSS build fails without them. Restore with `bun run canvas:install` from the parent checkout.
- **Node engines:** `package.json` declares Node 18–22. Builds run with `YARN_IGNORE_ENGINES=1` on newer Node; keep that when adding scripts.

## Build

```bash
yarn install --ignore-engines
yarn build:package              # dist/{dev,prod} + .d.ts
yarn --cwd packages/excalidraw build:esm:watch   # dev bundle, watch mode
```

The parent repository consumes `dist/` through `packages/canvas`; see `docs/fork.md` in that repository for the full workflow, decisions and upstream merge runbook.

## Invariants expected by the host app

1. Remote scene updates must be applicable without entering the local undo stack (`CaptureUpdateAction.NEVER`).
2. `getSceneElementsIncludingDeleted()` must keep returning tombstones, and `onChange` must keep reporting them — the collaboration layer depends on both.

## Divergence from upstream

Keep this list current; it is the fastest way to see what a merge must preserve.

| Date | Area | Change | Why |
| --- | --- | --- | --- |
| 2026-11-13 | `scripts/buildPackage.js` | `--watch` support via esbuild `context()` (dev bundle only) | Fast edit→reload loop for the host app |
| 2026-11-13 | `packages/excalidraw/package.json` | Added `build:esm:watch` and `gen:types:watch` | Same as above |
| 2026-11-13 | `packages/excalidraw/index.tsx` | Export `EXCALIDRAW_FORK = "qqdraw-fork-excalidraw-0.18.1"` | Lets the host app log the live build and pin itself to the fork at type-check time |
| 2026-11-13 | `qqdraw/icons.tsx` | Own toolbar icon set (24px grid, stroke-only, 1.6 weight) | qqdraw's chrome must not read as Excalidraw |
| 2026-11-13 | `qqdraw/theme.scss` | Achromatic design tokens (per `docs/design-system.md`), glass 8px toolbar, 4px controls, Carbon Dark variants | qqdraw's chrome must not read as Excalidraw, and must match the app shell |
| 2026-11-13 | `qqdraw/logo.tsx` | Welcome-screen mark + wordmark | Drops upstream branding from the editor surface |
| 2026-11-13 | `packages/excalidraw/clients.ts` | `getClientColor` returns `collaborator.color.background` when supplied, before its hash fallback | Lets the host give each user one identity colour shared by the presence chip and the remote cursor (and the remote selection outline, which uses the same helper) |
| 2026-11-13 | `shapes.tsx`, `components/Actions.tsx`, `components/LaserPointerButton.tsx`, `components/welcome-screen/WelcomeScreen.Center.tsx`, `index.tsx` | Re-point icon imports; mount `qqdraw/theme.scss` last | Wiring for the three entries above |
| 2026-11-13 | `components/canvases/InteractiveCanvas.tsx` | Remote pointers are eased toward the last received position on an animation frame (`CURSOR_EASE_MS = 70`, snap beyond 220px, settle below 0.4px), instead of being drawn straight from the packet | Peers send ~25 packets/s, and drawing each one as a step makes cursors stutter. Easing turns a sparse feed into display-rate motion with no extra traffic. Smoothing runs in **scene** coordinates, so a local pan/zoom cannot drag the animation off target |
| 2026-11-13 | `qqdraw/cursors.ts` (new), `clients.ts` | `renderRemoteCursors` draws a glyph for the peer's active tool (arrow, hand, shape, I-beam, marker, eraser, frame…) instead of always drawing the arrow. The inline arrow drawing moved into `qqdraw/cursors.ts` | On a shared board the tool is most of the other person's intent, and the glyph costs nothing on the wire. Upstream's arrow stays the fallback for `selection`/`pointer` and for any tool we have no glyph for |
| 2026-11-13 | `types.ts` | `CollaboratorPointer.tool` widened from `"pointer" \| "laser"` to `CollaboratorPointerTool` (a superset); `ExcalidrawProps.onPointerUpdate` widened to match | Lets the host report the armed tool so the cursor can wear it. Type-only: upstream hosts still send `"pointer"`/`"laser"` and render exactly as before |
| 2026-11-13 | `types.ts`, `appState.ts` | New `GridStyle = "lines" \| "dots"`, `AppState.gridStyle` (default `"lines"`), and a storage-conf entry `{ browser: true, export: false, server: false }` | Lets the canvas draw a dot lattice as well as upstream's rules. Kept separate from `gridModeEnabled` so the `gridMode` action / Ctrl+' still toggles on and off; `server: false` keeps the room's app state unchanged over the wire |
| 2026-11-13 | `renderer/staticScene.ts` | `strokeGrid` takes `gridStyle` and delegates to a new `strokeDotGrid` for dots; both styles take their colours from `qqdraw/canvas-grid.ts` (`#EAEAE6` rules, `#D6D6D1` dots) instead of the local `#e5e5e5`/`#dddddd` constants | Own look for qqdraw's canvas background. The dot branch reproduces the gallery's 24px dot tile (1.25px radius, centres rounded to whole scene units) in a single batched path and fill, divides radii by zoom so the texture is constant on screen, and drops the lattice below an 8px on-screen pitch |
| 2026-11-13 | `qqdraw/canvas-grid.ts`, `qqdraw/CanvasGridSwatch.tsx`, `components/LayerUI.tsx`, `qqdraw/theme.scss` | New **Canvas grid** segmented control (Plain / Dots / Grid) directly below **Canvas background** in the hamburger menu, plus its track/pill styles. `clearCanvas` now preserves `gridStyle` with the other grid fields | The background pattern is a product setting, and upstream exposes only a boolean. Upstream's `.buttonList` layout is scoped under `.panelColumn`, so `ButtonIconSelect` needed its own segmented-control styles to render outside a panel |
| 2026-11-13 | `components/canvases/StaticCanvas.tsx` | `getRelevantAppStateProps` forwards `gridStyle` (its shallow-equality memo picks it up automatically) | Wiring for the renderer change above |
| 2026-11-14 | `components/LibraryMenuItems.tsx`, `components/LibraryMenuHeaderContent.tsx` | The empty palette renders a labelled "Open a library file" button; the import action moved into a `useLibraryImport` hook so the menu and the button share it | qqdraw's library is import-only, and an empty palette has exactly one action. Behind a kebab it became a one-item menu and the panel looked like it had not loaded |
| 2026-11-14 | `components/LibraryMenu.tsx` | Dropped the trailing `LibraryMenuControlButtons` row (it rendered no children) | That row was the wrapper for the removed "browse libraries" button, so it emitted 16px of padding and a hairline over nothing |
| 2026-11-14 | `locales/en.json` | New `library.openFile`; `library.hint_emptyLibrary` no longer tells the reader to use the public repository | That repository button does not exist in this fork, so the hint pointed at a control nobody can see. The hint is English-only copy now; other locales fall back to the English key only if they lack it |
| 2026-12-08 | `components/App.tsx`, `constants.ts` | The editor's `unload` listener is now `pagehide` (new `EVENT.PAGE_HIDE`), because `unload` is deprecated and blocked by Permissions Policy, which logs a violation for the registration alone | The handler only resets space-hold state, so `pagehide` covers the same departures (plus bfcache) without the violation. `EVENT.UNLOAD` stays for `excalidraw-app`, which we do not ship |

## Brand layer

Everything visual that is ours lives in `packages/excalidraw/qqdraw/`, and follows the system documented in `docs/design-system.md` in the parent repository: achromatic chrome, 1px hairlines, 2/4/8px radii, Inter. Two rules keep it working:

- `qqdraw/theme.scss` **must stay the last CSS import in `index.tsx`**. Upstream component styles are emitted earlier in the same bundle, and our overrides win on equal specificity only because they come later. Import it earlier and the build still succeeds — the app just quietly looks like Excalidraw again.
- Dark-mode values must be repeated under `&.theme--dark` in that file, because `.excalidraw.theme--dark` outranks the plain `.excalidraw` token block.
- `qqdraw/cursors.ts` draws on the canvas rather than in the DOM, so it takes its colour from the caller instead of CSS variables. Keep it that way: the identity colour is per collaborator, and reading it from `--color-*` would give every cursor the same one.
- `qqdraw/canvas-grid.ts` keeps the grid colours for the same reason: the background is painted into a 2D context, which cannot read CSS variables. Change the palette there and in `theme.scss` together, or the canvas and the chrome drift apart.

Element, scene and history code is untouched. Collaboration behaviour is touched in two places, both listed above: remote pointers are eased locally, and a remote cursor wears the tool its owner reported. Neither changes what goes over the wire — the host app still owns the protocol.
