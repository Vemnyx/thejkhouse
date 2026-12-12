import type { PointerEvent as ReactPointerEvent } from "react";
import {
  MAX_PARTY_MEDIA_HEIGHT,
  MAX_PARTY_MEDIA_WIDTH,
  MIN_PARTY_MEDIA_HEIGHT,
  MIN_PARTY_MEDIA_WIDTH,
  partyMediaFrameStyle,
  partyMediaObjectPosition,
  partyMediaPosition,
} from "../lib/api";

type PartyMediaFrameProps = {
  src: string;
  width: number;
  height: number;
  posX: number;
  posY: number;
  onResize: (width: number, height: number) => void;
  onPositionChange: (posX: number, posY: number) => void;
  onReplace?: () => void;
  standalone?: boolean;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Math.round(value)));
}

export default function PartyMediaFrame({
  src,
  width,
  height,
  posX,
  posY,
  onResize,
  onPositionChange,
  onReplace,
  standalone = false,
}: PartyMediaFrameProps) {
  const onResizePointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    const handle = event.currentTarget;
    handle.setPointerCapture(event.pointerId);
    const originX = event.clientX;
    const originY = event.clientY;
    const originWidth = width;
    const originHeight = height;

    const onMove = (moveEvent: PointerEvent) => {
      onResize(
        clamp(originWidth + moveEvent.clientX - originX, MIN_PARTY_MEDIA_WIDTH, MAX_PARTY_MEDIA_WIDTH),
        clamp(originHeight + moveEvent.clientY - originY, MIN_PARTY_MEDIA_HEIGHT, MAX_PARTY_MEDIA_HEIGHT),
      );
    };
    const onUp = (upEvent: PointerEvent) => {
      if (handle.hasPointerCapture(upEvent.pointerId)) {
        handle.releasePointerCapture(upEvent.pointerId);
      }
      handle.removeEventListener("pointermove", onMove);
      handle.removeEventListener("pointerup", onUp);
      handle.removeEventListener("pointercancel", onUp);
    };
    handle.addEventListener("pointermove", onMove);
    handle.addEventListener("pointerup", onUp);
    handle.addEventListener("pointercancel", onUp);
  };

  const onPanPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) {
      return;
    }
    event.preventDefault();
    const surface = event.currentTarget;
    surface.setPointerCapture(event.pointerId);
    const bounds = surface.getBoundingClientRect();
    const originClientX = event.clientX;
    const originClientY = event.clientY;
    const originPosX = partyMediaPosition(posX);
    const originPosY = partyMediaPosition(posY);
    let dragged = false;

    const onMove = (moveEvent: PointerEvent) => {
      if (Math.hypot(moveEvent.clientX - originClientX, moveEvent.clientY - originClientY) > 4) {
        dragged = true;
      }
      const widthScale = bounds.width || 1;
      const heightScale = bounds.height || 1;
      onPositionChange(
        clamp(originPosX - ((moveEvent.clientX - originClientX) / widthScale) * 100, 0, 100),
        clamp(originPosY - ((moveEvent.clientY - originClientY) / heightScale) * 100, 0, 100),
      );
    };
    const onUp = (upEvent: PointerEvent) => {
      if (surface.hasPointerCapture(upEvent.pointerId)) {
        surface.releasePointerCapture(upEvent.pointerId);
      }
      surface.removeEventListener("pointermove", onMove);
      surface.removeEventListener("pointerup", onUp);
      surface.removeEventListener("pointercancel", onUp);
      if (!dragged && onReplace) {
        onReplace();
      }
    };
    surface.addEventListener("pointermove", onMove);
    surface.addEventListener("pointerup", onUp);
    surface.addEventListener("pointercancel", onUp);
  };

  return (
    <div
      className={standalone ? "party-media-frame party-media-frame-standalone" : "party-media-frame"}
      style={partyMediaFrameStyle(width, height)}
    >
      <img src={src} alt="" draggable={false} style={{ objectPosition: partyMediaObjectPosition(posX, posY) }} />
      <div
        className="party-media-frame-pan"
        onPointerDown={onPanPointerDown}
        role="button"
        tabIndex={0}
        aria-label={onReplace ? "Drag to crop the image. Click to replace it." : "Drag to crop the image."}
        onKeyDown={(event) => {
          if (onReplace && (event.key === "Enter" || event.key === " ")) {
            event.preventDefault();
            onReplace();
          }
        }}
      />
      <button
        className="party-media-frame-handle"
        type="button"
        aria-label="Resize image frame"
        onPointerDown={onResizePointerDown}
      />
    </div>
  );
}
