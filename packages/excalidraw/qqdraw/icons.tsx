import { createIcon } from "../components/icons";

/**
 * qqdraw's tool icons.
 *
 * Everything here is stroke-only on a 24×24 grid with round caps, so the whole
 * toolbar reads as one family even though the shapes differ from upstream's
 * (tabler-derived) set. Keep new icons on the same grid, with the same 1.6
 * stroke weight and the same `qqIconProps`, or the toolbar starts to look like
 * it was assembled from two libraries.
 *
 * Wiring: `shapes.tsx` and `components/Actions.tsx` import from this module
 * instead of `components/icons`. Export names deliberately match upstream's so
 * that merge conflicts are obvious and mechanical.
 */

const qqIconProps = {
  width: 24,
  height: 24,
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

/** Pointer over a dashed marquee: selection acts on a region, not a tool. */
export const SelectionIcon = createIcon(
  <g>
    <rect
      x="3.75"
      y="3.75"
      width="16.5"
      height="16.5"
      rx="4"
      strokeDasharray="2.6 2.8"
      opacity="0.45"
    />
    <path d="M9 8.5l7 3.1-3.1 1.1-1.1 3.1z" fill="currentColor" stroke="none" />
  </g>,
  qqIconProps,
);

export const RectangleIcon = createIcon(
  <rect x="3.75" y="5.25" width="16.5" height="13.5" rx="3.5" />,
  qqIconProps,
);

/** Chamfered diamond, so it stays legible at 16px where a 45° square blurs. */
export const DiamondIcon = createIcon(
  <path d="M12 4.2l3.9 3.9L20 12l-4.1 4.1L12 19.8l-3.9-3.7L4 12l4.1-4.1z" />,
  qqIconProps,
);

export const EllipseIcon = createIcon(
  <ellipse cx="12" cy="12" rx="8.6" ry="7.1" />,
  qqIconProps,
);

/** Diagonal shaft, so the arrow tool never reads as "draw a line". */
export const ArrowIcon = createIcon(
  <g>
    <path d="M5 18.5L18.5 5.5" />
    <path d="M12.8 5.5h5.7v5.7" />
  </g>,
  qqIconProps,
);

/** Endpoints are drawn as dots; a bare stroke reads as decoration, not a tool. */
export const LineIcon = createIcon(
  <g>
    <path d="M6.9 17.1L17.1 6.9" />
    <circle cx="6.4" cy="17.6" r="1.5" fill="currentColor" stroke="none" />
    <circle cx="17.6" cy="6.4" r="1.5" fill="currentColor" stroke="none" />
  </g>,
  qqIconProps,
);

/** A broad marker rather than a pencil: closer to how a mood board gets drawn. */
export const FreedrawIcon = createIcon(
  <g>
    <path d="M14.6 4.9l4.5 4.5-9.4 9.4-5.6 1.1 1.1-5.6z" />
    <path d="M12.2 7.3l4.5 4.5" />
  </g>,
  qqIconProps,
);

/** A letterform rather than upstream's slider-glyph hybrid. */
export const TextIcon = createIcon(
  <g>
    <path d="M6.5 18.5l4.3-11.2a1.3 1.3 0 012.4 0l4.3 11.2" />
    <path d="M8.6 14.3h6.8" />
  </g>,
  qqIconProps,
);

export const ImageIcon = createIcon(
  <g>
    <rect x="3.75" y="4.75" width="16.5" height="14.5" rx="3.25" />
    <circle cx="8.6" cy="9.6" r="1.35" />
    <path d="M4.4 16.6l3.9-3.7a1.7 1.7 0 012.3 0l3.6 3.5" />
    <path d="M12.4 15.1l1.5-1.4a1.7 1.7 0 012.3 0l3.4 3.2" />
  </g>,
  qqIconProps,
);

export const EraserIcon = createIcon(
  <g>
    <path d="M9.6 19.4H7l-2-2a1.7 1.7 0 010-2.4l7.7-7.7a1.8 1.8 0 012.5 0l2.5 2.5a1.8 1.8 0 010 2.5l-6.2 6.2" />
    <path d="M10.5 9.5l4.9 4.9" />
  </g>,
  qqIconProps,
);

/** Four corner brackets, the way a mood board frames a reference. */
export const frameToolIcon = createIcon(
  <g>
    <path d="M3.9 8.6V5.9a2 2 0 012-2h2.7" />
    <path d="M15.4 3.9h2.7a2 2 0 012 2v2.7" />
    <path d="M20.1 15.4v2.7a2 2 0 01-2 2h-2.7" />
    <path d="M8.6 20.1H5.9a2 2 0 01-2-2v-2.7" />
  </g>,
  qqIconProps,
);

/** A shape palette rather than upstream's triangle/circle/square montage. */
export const extraToolsIcon = createIcon(
  <g>
    <rect x="3.9" y="3.9" width="7" height="7" rx="2" />
    <circle cx="16.9" cy="7.4" r="3.4" />
    <rect x="3.9" y="13.1" width="7" height="7" rx="2" />
    <path d="M16.9 13.3l3.3 6.1h-6.6z" />
  </g>,
  qqIconProps,
);

/** A beacon rather than a lightning bolt: "point at this", not "go faster". */
export const laserPointerToolIcon = createIcon(
  <g>
    <circle cx="12" cy="12" r="2.5" />
    <path d="M12 3.8v2.3M12 17.9v2.3M3.8 12h2.3M17.9 12h2.3" />
    <path d="M6.2 6.2l1.6 1.6M16.2 16.2l1.6 1.6M17.8 6.2l-1.6 1.6M7.8 16.2l-1.6 1.6" />
  </g>,
  qqIconProps,
);

/**
 * The three canvas backgrounds, drawn as one frame plus a texture, so the set
 * reads as "same surface, different lattice" rather than as three tools.
 * Shared with the tool icons above: 24×24, stroke-only, 1.6 weight.
 */
export const CanvasPlainIcon = createIcon(
  <rect x="3.75" y="4.75" width="16.5" height="14.5" rx="3.25" />,
  qqIconProps,
);

export const CanvasDotsIcon = createIcon(
  <g>
    <rect x="3.75" y="4.75" width="16.5" height="14.5" rx="3.25" />
    <circle cx="9.3" cy="9.3" r="1.3" fill="currentColor" stroke="none" />
    <circle cx="14.7" cy="9.3" r="1.3" fill="currentColor" stroke="none" />
    <circle cx="9.3" cy="14.7" r="1.3" fill="currentColor" stroke="none" />
    <circle cx="14.7" cy="14.7" r="1.3" fill="currentColor" stroke="none" />
  </g>,
  qqIconProps,
);

export const CanvasGridIcon = createIcon(
  <g>
    <rect x="3.75" y="4.75" width="16.5" height="14.5" rx="3.25" />
    <path d="M9.4 6.4v11.2M14.6 6.4v11.2M6.1 9.4h11.8M6.1 14.6h11.8" />
  </g>,
  qqIconProps,
);
