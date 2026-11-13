import { ButtonIconSelect } from "../components/ButtonIconSelect";
import { useExcalidrawSetAppState } from "../components/App";
import { useUIAppState } from "../context/ui-appState";
import {
  canvasGridAppState,
  canvasGridChoiceFor,
  type CanvasGridChoice,
} from "./canvas-grid";
import { CanvasDotsIcon, CanvasGridIcon, CanvasPlainIcon } from "./icons";

/**
 * The canvas background picker, rendered directly under "Canvas background" in
 * the menu so the two surface controls sit together.
 *
 * Three options rather than a switch, because the grid has to be *off* as well
 * as drawn two ways. Each label is also the tooltip that upstream's
 * `ButtonIconSelect` shows on the buttons.
 *
 * A preference, not board content: the host app remembers it per browser, and
 * it never travels to other people. `gridStyle` is excluded from the room's
 * appState for that reason.
 */
export const CanvasGridSwatch = () => {
  const appState = useUIAppState();
  const setAppState = useExcalidrawSetAppState();

  // A viewer cannot change the canvas, and this is the canvas itself.
  if (appState.viewModeEnabled) {
    return null;
  }

  return (
    <div className="qqdraw-grid-swatch" style={{ marginTop: "0.5rem" }}>
      <div
        data-testid="canvas-grid-label"
        style={{ fontSize: ".75rem", marginBottom: ".5rem" }}
      >
        Canvas grid
      </div>
      <div style={{ padding: "0 0.625rem" }}>
        <ButtonIconSelect<CanvasGridChoice>
          group="canvas-grid"
          value={canvasGridChoiceFor(appState)}
          options={[
            {
              value: "plain",
              text: "Plain",
              icon: CanvasPlainIcon,
              testId: "grid-style-plain",
            },
            {
              value: "dots",
              text: "Dots",
              icon: CanvasDotsIcon,
              testId: "grid-style-dots",
            },
            {
              value: "grid",
              text: "Grid",
              icon: CanvasGridIcon,
              testId: "grid-style-grid",
            },
          ]}
          onChange={(choice) =>
            setAppState(canvasGridAppState(choice, appState.gridStyle))
          }
        />
      </div>
    </div>
  );
};
