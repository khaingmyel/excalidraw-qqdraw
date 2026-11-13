import React, { useCallback, useEffect, useRef } from "react";
import { isShallowEqual, sceneCoordsToViewportCoords } from "../../utils";
import { CURSOR_TYPE } from "../../constants";
import { t } from "../../i18n";
import type { DOMAttributes } from "react";
import type {
  AppState,
  Device,
  InteractiveCanvasAppState,
  SocketId,
} from "../../types";
import type {
  InteractiveCanvasRenderConfig,
  RenderableElementsMap,
  RenderInteractiveSceneCallback,
} from "../../scene/types";
import type {
  NonDeletedExcalidrawElement,
  NonDeletedSceneElementsMap,
} from "../../element/types";
import { isRenderThrottlingEnabled } from "../../reactUtils";
import { renderInteractiveScene } from "../../renderer/interactiveScene";

type InteractiveCanvasProps = {
  containerRef: React.RefObject<HTMLDivElement | null>;
  canvas: HTMLCanvasElement | null;
  elementsMap: RenderableElementsMap;
  visibleElements: readonly NonDeletedExcalidrawElement[];
  selectedElements: readonly NonDeletedExcalidrawElement[];
  allElementsMap: NonDeletedSceneElementsMap;
  sceneNonce: number | undefined;
  selectionNonce: number | undefined;
  scale: number;
  appState: InteractiveCanvasAppState;
  device: Device;
  renderInteractiveSceneCallback: (
    data: RenderInteractiveSceneCallback,
  ) => void;
  handleCanvasRef: (canvas: HTMLCanvasElement | null) => void;
  onContextMenu: Exclude<
    DOMAttributes<HTMLCanvasElement | HTMLDivElement>["onContextMenu"],
    undefined
  >;
  onPointerMove: Exclude<
    DOMAttributes<HTMLCanvasElement>["onPointerMove"],
    undefined
  >;
  onPointerUp: Exclude<
    DOMAttributes<HTMLCanvasElement>["onPointerUp"],
    undefined
  >;
  onPointerCancel: Exclude<
    DOMAttributes<HTMLCanvasElement>["onPointerCancel"],
    undefined
  >;
  onTouchMove: Exclude<
    DOMAttributes<HTMLCanvasElement>["onTouchMove"],
    undefined
  >;
  onPointerDown: Exclude<
    DOMAttributes<HTMLCanvasElement>["onPointerDown"],
    undefined
  >;
  onDoubleClick: Exclude<
    DOMAttributes<HTMLCanvasElement>["onDoubleClick"],
    undefined
  >;
};

/**
 * qqdraw: remote cursors are animated locally.
 *
 * Peers send their pointer a few dozen times a second, which is enough to know
 * where they are but not enough to look continuous — drawn straight from the
 * packets, every cursor advances in visible steps, and network jitter turns
 * those steps into stutter.
 *
 * So a packet is only ever a *target*: each animation frame the cursor is eased
 * toward it. That buys display-rate motion on top of a sparse feed, at no extra
 * traffic. `CURSOR_EASE_MS` is the time constant — low enough to feel attached
 * to the peer's hand, high enough to absorb the gaps between packets.
 */
const CURSOR_EASE_MS = 70;
/** A pointer further than this from where it is drawn has teleported. */
const CURSOR_SNAP_PX = 220;
/** Close enough to the target to stop animating. */
const CURSOR_SETTLE_PX = 0.4;

type ScenePoint = { x: number; y: number };

const InteractiveCanvas = (props: InteractiveCanvasProps) => {
  const isComponentMounted = useRef(false);

  /** Newest committed render inputs, read from inside the animation frame. */
  const latestRef = useRef(props);

  /** Where peers are, and where their cursors are drawn: both in scene coords,
   * so a local pan or zoom cannot drag the animation off its target. */
  const targetRef = useRef(new Map<SocketId, ScenePoint>());
  const drawnRef = useRef(new Map<SocketId, ScenePoint>());

  const frameRef = useRef<number | null>(null);
  const lastStepAtRef = useRef(0);

  const paint = useCallback(
    (current: InteractiveCanvasProps, throttle: boolean) => {
      const remotePointerButton: InteractiveCanvasRenderConfig["remotePointerButton"] =
        new Map();
      const remotePointerViewportCoords: InteractiveCanvasRenderConfig["remotePointerViewportCoords"] =
        new Map();
      const remoteSelectedElementIds: InteractiveCanvasRenderConfig["remoteSelectedElementIds"] =
        new Map();
      const remotePointerUsernames: InteractiveCanvasRenderConfig["remotePointerUsernames"] =
        new Map();
      const remotePointerUserStates: InteractiveCanvasRenderConfig["remotePointerUserStates"] =
        new Map();

      current.appState.collaborators.forEach((user, socketId) => {
        if (user.selectedElementIds) {
          for (const id of Object.keys(user.selectedElementIds)) {
            if (!remoteSelectedElementIds.has(id)) {
              remoteSelectedElementIds.set(id, []);
            }
            remoteSelectedElementIds.get(id)!.push(socketId);
          }
        }
        if (!user.pointer || user.pointer.renderCursor === false) {
          return;
        }
        if (user.username) {
          remotePointerUsernames.set(socketId, user.username);
        }
        if (user.userState) {
          remotePointerUserStates.set(socketId, user.userState);
        }

        // Draw where the easing has got to, not where the last packet landed.
        const point = drawnRef.current.get(socketId) ?? {
          x: user.pointer.x,
          y: user.pointer.y,
        };

        remotePointerViewportCoords.set(
          socketId,
          sceneCoordsToViewportCoords(
            { sceneX: point.x, sceneY: point.y },
            current.appState,
          ),
        );
        remotePointerButton.set(socketId, user.button);
      });

      const selectionColor =
        (current.containerRef?.current &&
          getComputedStyle(current.containerRef.current).getPropertyValue(
            "--color-selection",
          )) ||
        "#6965db";

      renderInteractiveScene(
        {
          canvas: current.canvas,
          elementsMap: current.elementsMap,
          visibleElements: current.visibleElements,
          selectedElements: current.selectedElements,
          allElementsMap: current.allElementsMap,
          scale: window.devicePixelRatio,
          appState: current.appState,
          renderConfig: {
            remotePointerViewportCoords,
            remotePointerButton,
            remoteSelectedElementIds,
            remotePointerUsernames,
            remotePointerUserStates,
            selectionColor,
            renderScrollbars: false,
          },
          device: current.device,
          callback: current.renderInteractiveSceneCallback,
        },
        throttle,
      );
    },
    [],
  );

  const step = useCallback(() => {
    frameRef.current = null;

    const now = performance.now();
    // A backgrounded tab resumes with a huge delta; ease as if one frame passed
    // rather than jumping the cursor across the board.
    const dt = Math.min(64, now - lastStepAtRef.current);
    lastStepAtRef.current = now;

    const zoom = latestRef.current.appState.zoom.value;
    const remaining = 1 - Math.exp(-dt / CURSOR_EASE_MS);
    let moving = false;

    for (const [socketId, target] of targetRef.current) {
      const drawn = drawnRef.current.get(socketId) ?? { ...target };

      if (
        Math.hypot(target.x - drawn.x, target.y - drawn.y) * zoom <
        CURSOR_SETTLE_PX
      ) {
        drawn.x = target.x;
        drawn.y = target.y;
      } else {
        drawn.x += (target.x - drawn.x) * remaining;
        drawn.y += (target.y - drawn.y) * remaining;
        moving = true;
      }

      drawnRef.current.set(socketId, drawn);
    }

    paint(latestRef.current, false);

    if (moving) {
      frameRef.current = requestAnimationFrame(step);
    }
  }, [paint]);

  const hasUnsettled = (zoom: number) => {
    for (const [socketId, target] of targetRef.current) {
      const drawn = drawnRef.current.get(socketId);
      if (!drawn) return true;
      if (
        Math.hypot(target.x - drawn.x, target.y - drawn.y) * zoom >=
        CURSOR_SETTLE_PX
      ) {
        return true;
      }
    }
    return false;
  };

  useEffect(() => {
    if (!isComponentMounted.current) {
      isComponentMounted.current = true;
      return;
    }

    const zoom = props.appState.zoom.value;
    const live = new Set<SocketId>();

    latestRef.current = props;

    props.appState.collaborators.forEach((user, socketId) => {
      if (!user.pointer) {
        return;
      }
      live.add(socketId);

      const target = { x: user.pointer.x, y: user.pointer.y };
      targetRef.current.set(socketId, target);

      const drawn = drawnRef.current.get(socketId);
      if (!drawn) {
        // First sighting: start at the pointer rather than gliding in from
        // wherever the socket happened to be.
        drawnRef.current.set(socketId, { ...target });
        return;
      }

      if (
        Math.hypot(target.x - drawn.x, target.y - drawn.y) * zoom >
        CURSOR_SNAP_PX
      ) {
        // A jump this size is a teleport (or a cursor that went stale while the
        // tab was hidden); easing across the board would look like a glitch.
        drawn.x = target.x;
        drawn.y = target.y;
      }
    });

    for (const socketId of [...targetRef.current.keys()]) {
      if (live.has(socketId)) {
        continue;
      }
      targetRef.current.delete(socketId);
      drawnRef.current.delete(socketId);
    }

    paint(props, isRenderThrottlingEnabled());

    if (frameRef.current === null && hasUnsettled(zoom)) {
      lastStepAtRef.current = performance.now();
      frameRef.current = requestAnimationFrame(step);
    }
  });

  useEffect(() => {
    return () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
      }
    };
  }, []);

  return (
    <canvas
      className="excalidraw__canvas interactive"
      style={{
        width: props.appState.width,
        height: props.appState.height,
        cursor: props.appState.viewModeEnabled
          ? CURSOR_TYPE.GRAB
          : CURSOR_TYPE.AUTO,
      }}
      width={props.appState.width * props.scale}
      height={props.appState.height * props.scale}
      ref={props.handleCanvasRef}
      onContextMenu={props.onContextMenu}
      onPointerMove={props.onPointerMove}
      onPointerUp={props.onPointerUp}
      onPointerCancel={props.onPointerCancel}
      onTouchMove={props.onTouchMove}
      onPointerDown={props.onPointerDown}
      onDoubleClick={
        props.appState.viewModeEnabled ? undefined : props.onDoubleClick
      }
    >
      {t("labels.drawingCanvas")}
    </canvas>
  );
};

const getRelevantAppStateProps = (
  appState: AppState,
): InteractiveCanvasAppState => ({
  zoom: appState.zoom,
  scrollX: appState.scrollX,
  scrollY: appState.scrollY,
  width: appState.width,
  height: appState.height,
  viewModeEnabled: appState.viewModeEnabled,
  openDialog: appState.openDialog,
  editingGroupId: appState.editingGroupId,
  editingLinearElement: appState.editingLinearElement,
  selectedElementIds: appState.selectedElementIds,
  frameToHighlight: appState.frameToHighlight,
  offsetLeft: appState.offsetLeft,
  offsetTop: appState.offsetTop,
  theme: appState.theme,
  pendingImageElementId: appState.pendingImageElementId,
  selectionElement: appState.selectionElement,
  selectedGroupIds: appState.selectedGroupIds,
  selectedLinearElement: appState.selectedLinearElement,
  multiElement: appState.multiElement,
  isBindingEnabled: appState.isBindingEnabled,
  suggestedBindings: appState.suggestedBindings,
  isRotating: appState.isRotating,
  elementsToHighlight: appState.elementsToHighlight,
  collaborators: appState.collaborators, // Necessary for collab. sessions
  activeEmbeddable: appState.activeEmbeddable,
  snapLines: appState.snapLines,
  zenModeEnabled: appState.zenModeEnabled,
  editingTextElement: appState.editingTextElement,
  isCropping: appState.isCropping,
  croppingElementId: appState.croppingElementId,
  searchMatches: appState.searchMatches,
});

const areEqual = (
  prevProps: InteractiveCanvasProps,
  nextProps: InteractiveCanvasProps,
) => {
  // This could be further optimised if needed, as we don't have to render interactive canvas on each scene mutation
  if (
    prevProps.selectionNonce !== nextProps.selectionNonce ||
    prevProps.sceneNonce !== nextProps.sceneNonce ||
    prevProps.scale !== nextProps.scale ||
    // we need to memoize on elementsMap because they may have renewed
    // even if sceneNonce didn't change (e.g. we filter elements out based
    // on appState)
    prevProps.elementsMap !== nextProps.elementsMap ||
    prevProps.visibleElements !== nextProps.visibleElements ||
    prevProps.selectedElements !== nextProps.selectedElements
  ) {
    return false;
  }

  // Comparing the interactive appState for changes in case of some edge cases
  return isShallowEqual(
    // asserting AppState because we're being passed the whole AppState
    // but resolve to only the InteractiveCanvas-relevant props
    getRelevantAppStateProps(prevProps.appState as AppState),
    getRelevantAppStateProps(nextProps.appState as AppState),
  );
};

export default React.memo(InteractiveCanvas, areEqual);
