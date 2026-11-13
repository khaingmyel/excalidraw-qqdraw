/**
 * qqdraw: remote cursors wear the tool their owner is holding.
 *
 * Upstream draws one arrow for everybody, which is fine when the only thing you
 * can tell about a peer is where their hand is. On a shared mood board the tool
 * is most of the intent — someone holding the text tool is about to write, not
 * point at your work — so the cursor carries it.
 *
 * Glyphs are stroke-only on the same 24×24 grid and with the same weight family
 * as `icons.tsx`, but simplified: they are drawn into a 13px box, where a
 * faithful copy of a 24px toolbar icon turns into a smudge. Anything without a
 * glyph (including `selection`, `pointer`, and tools a future release adds)
 * falls back to upstream's arrow, so an unknown tool is never a broken cursor.
 *
 * Kept out of `clients.ts` so the divergence stays in one file, next to the rest
 * of the brand layer.
 */

import { COLOR_WHITE } from "../constants";

/** Side of the square the glyph is drawn into, in CSS px. */
const GLYPH_BOX = 13;
/** Grid the paths below are authored on. */
const GRID = 24;
/** Stroke weight in grid units (~1.6px once scaled). */
const WEIGHT = 2.9;
/** Halo weight in grid units, so glyphs stay legible over any canvas. */
const HALO = 6.4;

/**
 * Paths on the 24×24 grid, keyed by the tool name the peer reported. A missing
 * entry means "draw the arrow".
 */
const GLYPHS: Record<string, string> = {
  // Palm plus three fingers and a thumb: readable as a hand even at 13px,
  // unlike upstream's open-hand outline which closes up at this size.
  hand: "M8.2 13.5V7.2a1.6 1.6 0 0 1 3.2 0v5.4M11.4 12.2V5.8a1.6 1.6 0 0 1 3.2 0v6.2M14.6 12.2V7.6a1.6 1.6 0 0 1 3.2 0v7.2a5.6 5.6 0 0 1-5.6 5.6h-1.1a5.6 5.6 0 0 1-5.6-5.6v-3.9a1.6 1.6 0 0 1 3.2 0v2.2",
  rectangle:
    "M6.4 6.6h11.2a2.2 2.2 0 0 1 2.2 2.2v6.4a2.2 2.2 0 0 1-2.2 2.2H6.4a2.2 2.2 0 0 1-2.2-2.2V8.8a2.2 2.2 0 0 1 2.2-2.2Z",
  diamond: "M12 3.8 20.2 12 12 20.2 3.8 12Z",
  ellipse:
    "M12 5.2c4.6 0 8.3 3 8.3 6.8s-3.7 6.8-8.3 6.8-8.3-3-8.3-6.8S7.4 5.2 12 5.2Z",
  arrow: "M5.6 18.4 18.4 5.6M11.4 5.6h7v7",
  line: "M6 18 18 6",
  freedraw: "M14.6 4.6l4.8 4.8-9.6 9.6-6 1.2 1.2-6ZM12.2 7l4.8 4.8",
  // An I-beam rather than the toolbar's "A": at cursor size the beam is what
  // reads as "typing here", and the label already says who it is.
  text: "M12 5.4v13.2M9.2 5.4h5.6M9.2 18.6h5.6",
  image:
    "M6.4 6.4h11.2a1.8 1.8 0 0 1 1.8 1.8v7.6a1.8 1.8 0 0 1-1.8 1.8H6.4a1.8 1.8 0 0 1-1.8-1.8V8.2a1.8 1.8 0 0 1 1.8-1.8ZM4.9 16.2l3.9-3.7a1.7 1.7 0 0 1 2.3 0l3.4 3.2",
  eraser:
    "M9.6 19.4H7l-2-2a1.7 1.7 0 0 1 0-2.4l7.7-7.7a1.8 1.8 0 0 1 2.5 0l2.5 2.5a1.8 1.8 0 0 1 0 2.5l-6.2 6.2M10.5 9.5l4.9 4.9",
  frame:
    "M3.9 8.6V5.9a2 2 0 0 1 2-2h2.7M15.4 3.9h2.7a2 2 0 0 1 2 2v2.7M20.1 15.4v2.7a2 2 0 0 1-2 2h-2.7M8.6 20.1H5.9a2 2 0 0 1-2-2v-2.7",
  embeddable: "M9.6 8.4 5.4 12l4.2 3.6M14.4 8.4 18.6 12l-4.2 3.6",
  laser:
    "M9.4 12a2.6 2.6 0 1 0 5.2 0 2.6 2.6 0 1 0-5.2 0ZM12 3.6v2.6M12 17.8v2.6M3.6 12h2.6M17.8 12h2.6",
};

const glyphPaths = new Map<string, Path2D>();

function glyphPath(d: string): Path2D {
  const cached = glyphPaths.get(d);
  if (cached) {
    return cached;
  }
  const path = new Path2D(d);
  glyphPaths.set(d, path);
  return path;
}

/**
 * The pointer, in scene pixels with its tip at the origin.
 *
 * Upstream's silhouette is a hard triangle. This one has the small tail a
 * hand-cursor has, and is drawn with round joins below, so it reads as a soft
 * pointer at any zoom rather than as a shape someone drew on the board.
 */
const ARROW = new Path2D(
  "M0.6 0.6 L0.6 14.6 L4.4 10.7 L6.4 15 L8.7 13.9 L6.7 9.7 L11.2 9.7 Z",
);

const SCALE = GLYPH_BOX / GRID;
/** Pulls the glyph's ink — inset ~3.8 grid units — onto the pointer tip. */
const INSET = 3.8 * SCALE;

/**
 * Draws a peer's cursor. `tool` is whatever the peer reported; unknown values
 * draw the arrow.
 */
export const drawRemoteCursor = ({
  context,
  x,
  y,
  color,
  tool,
  inactive,
}: {
  context: CanvasRenderingContext2D;
  x: number;
  y: number;
  color: string;
  tool?: string;
  inactive: boolean;
}) => {
  const glyph = tool ? GLYPHS[tool] : undefined;

  context.save();
  context.lineJoin = "round";
  context.lineCap = "round";

  if (!glyph) {
    context.translate(x, y);
    context.lineJoin = "round";
    context.lineCap = "round";

    // Halo, then the pointer. A soft shadow is what lifts it off a dark canvas
    // and a busy diagram alike; without it a light cursor on a pale box has no
    // edge. Only the halo casts it, so the fill does not double up.
    if (!inactive) {
      context.shadowColor = "rgba(0, 0, 0, 0.24)";
      context.shadowBlur = 4;
      context.shadowOffsetY = 1;
    }

    context.fillStyle = COLOR_WHITE;
    context.strokeStyle = COLOR_WHITE;
    context.lineWidth = 3.4;
    context.fill(ARROW);
    context.stroke(ARROW);

    context.shadowColor = "transparent";
    context.shadowBlur = 0;
    context.shadowOffsetY = 0;

    context.fillStyle = color;
    context.strokeStyle = color;
    context.lineWidth = 1.4;
    context.fill(ARROW);
    context.stroke(ARROW);

    context.restore();
    return;
  }

  const path = glyphPath(glyph);

  context.translate(x - INSET, y - INSET);
  context.scale(SCALE, SCALE);

  context.strokeStyle = COLOR_WHITE;
  context.lineWidth = HALO;
  context.stroke(path);

  context.strokeStyle = color;
  context.lineWidth = WEIGHT;
  context.stroke(path);

  context.restore();
};
