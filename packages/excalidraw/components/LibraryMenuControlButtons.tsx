import type { ExcalidrawProps, UIAppState } from "../types";
import clsx from "clsx";

/**
 * qqdraw: the library is import-only. Upstream rendered a "browse libraries"
 * button here that linked out to libraries.excalidraw.com; we render just the
 * caller's controls (load from file, export, remove).
 */
export const LibraryMenuControlButtons = ({
  style,
  children,
  className,
}: {
  libraryReturnUrl: ExcalidrawProps["libraryReturnUrl"];
  theme: UIAppState["theme"];
  id: string;
  style: React.CSSProperties;
  children?: React.ReactNode;
  className?: string;
}) => {
  return (
    <div
      className={clsx("library-menu-control-buttons", className)}
      style={style}
    >
      {children}
    </div>
  );
};
