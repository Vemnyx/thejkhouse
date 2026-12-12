import type { PointerEvent as ReactPointerEvent } from "react";
import {
  MAX_PARTY_MEDIA_HEIGHT,
  MAX_PARTY_MEDIA_WIDTH,
  MIN_PARTY_MEDIA_HEIGHT,
  MIN_PARTY_MEDIA_WIDTH,
  partyMediaFrameStyle,
} from "../lib/api";

type PartyMediaFrameProps = {
  src: string;
  width: number;
  height: number;
  onResize: (width: number, height: number) => void;
  onReplace?: () => void;
  standalone?: boolean;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Math.round(value)));
}

export default function PartyMediaFrame({ src, width, height, onResize, onReplace, standalone = false }: PartyMediaFrameProps) {
  const onPointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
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

  return (
    <div
      className={standalone ? "party-media-frame party-media-frame-standalone" : "party-media-frame"}
      style={partyMediaFrameStyle(width, height)}
    >
      {onReplace ? (
        <button className="party-media-frame-open" type="button" onClick={onReplace} aria-label="Replace party media">
          <img src={src} alt="" draggable={false} />
        </button>
      ) : (
        <img src={src} alt="" draggable={false} />
      )}
      <button
        className="party-media-frame-handle"
        type="button"
        aria-label="Resize image frame"
        onPointerDown={onPointerDown}
      />
    </div>
  );
}
