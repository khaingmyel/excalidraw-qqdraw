import type { AppState, GridStyle } from "../types";

/**
 * qqdraw's canvas grid.
 *
 * Upstream draws one thing behind the scene: dashed rules in `#e5e5e5`, with
 * every fifth rule in `#dddddd`. qqdraw offers three backgrounds — plain, a dot
 * lattice, and those same rules — chosen next to "Canvas background" in the
 * menu. This module owns both the colours and the mapping between the three-way
 * choice and the two appState fields that actually drive rendering:
 * `gridModeEnabled` (on/off, also toggled by the `gridMode` action) and
 * `gridStyle` (`"lines"` or `"dots"`).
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
  /**
   * On-screen radius of a dot, in CSS px. The renderer divides by the zoom
   * because the static canvas context is pre-scaled by it.
   */
  dotRadius: 1.4,
  /** Emphasis dots every `gridStep`-th intersection, matching the bold rules. */
  dotRadiusBold: 2.4,
  /**
   * Below this on-screen cell size the fine lattice is more noise than texture,
   * so only the emphasis dots are drawn — the same call upstream makes for
   * rules at `actualGridSize < 10`.
   */
  minFineCell: 12,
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
