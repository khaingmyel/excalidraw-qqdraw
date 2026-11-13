import type { CSSProperties } from "react";

type QqdrawLogoProps = {
  style?: CSSProperties;
  size?: "xs" | "small" | "normal" | "large";
  withText?: boolean;
};

/**
 * Replaces upstream's wordmark on the welcome screen. Reusing the
 * `.ExcalidrawLogo` layout class keeps the four size steps that the welcome
 * screen relies on; the mark and wordmark themselves are ours.
 */
export const QqdrawLogo = ({
  style,
  size = "small",
  withText,
}: QqdrawLogoProps) => {
  return (
    <div className={`ExcalidrawLogo qqdraw-logo is-${size}`} style={style}>
      <svg
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
        className="ExcalidrawLogo-icon"
      >
        <rect
          x="2"
          y="2"
          width="36"
          height="36"
          rx="11"
          style={{ fill: "var(--qq-mark-bg)" }}
        />
        <circle
          cx="19.2"
          cy="19"
          r="7.6"
          style={{
            stroke: "var(--qq-mark-fg)",
            strokeWidth: 2.8,
            fill: "none",
          }}
        />
        <path
          d="M24.6 24.4l4.4 4.4"
          style={{
            stroke: "var(--qq-mark-fg)",
            strokeWidth: 2.8,
            strokeLinecap: "round",
            fill: "none",
          }}
        />
      </svg>
      {withText && <span className="qqdraw-logo__word">qqdraw</span>}
    </div>
  );
};
