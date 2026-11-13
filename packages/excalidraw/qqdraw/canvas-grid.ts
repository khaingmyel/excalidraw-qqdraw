import type { AppState, GridStyle } from "../types";

/**
 * qqdraw's canvas grid.
 *
 * Upstream draws one thing behind the scene: dashed rules in `#e5e5e5`, with
 * every fifth rule in `#dddddd`. qqdraw offers three backgrounds — plain, a dot
 * lattice, and those same rules — chosen next to "Canvas background" in the
 * menu. This module owns the colours and the mapping between the three-way
 * choice and the two appState fields that actually drive rendering:
 * `gridModeEnabled` (on/off, also toggled by the `gridMode` action) and
 * `gridStyle` (`"lines"` or `"dots"`).
 *
 * The dot lattice is copied from the gallery's `.grid-surface` in
 * `apps/web/src/app/globals.css`: a 24px tile with a 1px-radius dot. That is the
 * product's texture — the board should feel like the same paper as the home
 * page — so the dots do not follow `gridSize`, which is the *snapping* lattice
 * (20px by default) that upstream's rules are drawn on.
 *
 * Only light-mode values appear here. Excalidraw renders Carbon Dark by putting
 * a CSS filter on the canvas (`invert(93%) hue-rotate(180deg)`), never by
 * drawing dark scene colours, so a light lattice inverts along with the paper.
 */

/** Design-system tokens: `gridLine` and `gridDot` from docs/design-system.md. */
export const CANVAS_GRID = {
  /** Regular rule, and the emphasis rule every `gridStep`-th line. */
  line: "#EAEAE6",
  lineBold: "#D6D6D1",
  dot: "#D6D6D1",
  /** Scene units between dots: the gallery's `background-size: 24px 24px`. */
  dotPitch: 24,
  /**
   * On-screen radius of a dot, in CSS px. The gallery's tile asks for 1px, but a
   * canvas disc of that size antialiases into four half-covered pixels and reads
   * lighter than the CSS gradient's hard edge; 1.25 is the smallest radius that
   * fills the same 2×2 block. The renderer divides by the zoom because the static
   * canvas context is pre-scaled.
   */
  dotRadius: 1.25,
  /**
   * Below this on-screen pitch the dots stop reading as texture and turn into a
   * grey wash, so they are dropped — the same call upstream makes for its
   * regular rules when zoomed out.
   */
  minDotCell: 8,
} as const;

/** What the canvas background control offers. */
export type CanvasGridChoice = "plain" | "dots" | "grid";

export const canvasGridChoiceFor = (
  appState: Pick<AppState, "gridModeEnabled" | "gridStyle">,
): CanvasGridChoice => {
  if (!appState.gridModeEnabled) {
    return "plain";
  }
  return appState.gridStyle === "dots" ? "dots" : "grid";
};

/**
 * Turning the grid off deliberately keeps `gridStyle`, so switching to plain and
 * back returns to the lattice you had rather than reverting to rules.
 */
export const canvasGridAppState = (
  choice: CanvasGridChoice,
  currentStyle: GridStyle,
): { gridModeEnabled: boolean; gridStyle: GridStyle } =>
  choice === "plain"
    ? { gridModeEnabled: false, gridStyle: currentStyle }
    : {
        gridModeEnabled: true,
        gridStyle: choice === "dots" ? "dots" : "lines",
      };
