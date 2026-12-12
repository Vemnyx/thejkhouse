import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import {
  MAX_PARTY_MEDIA_HEIGHT,
  MAX_PARTY_MEDIA_WIDTH,
  MIN_PARTY_MEDIA_HEIGHT,
  MIN_PARTY_MEDIA_WIDTH,
  partyMediaObjectPosition,
} from "../lib/api";

export type PartyMediaCrop = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type ImageRect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export function partyMediaCropFromSaved(posX?: number, posY?: number, cropWidth?: number, cropHeight?: number): PartyMediaCrop {
  if (!cropWidth || !cropHeight) {
    return { x: 0, y: 0, width: 100, height: 100 };
  }
  const width = clamp(cropWidth, 5, 100);
  const height = clamp(cropHeight, 5, 100);
  return {
    x: clamp(posX ?? 0, 0, 100 - width),
    y: clamp(posY ?? 0, 0, 100 - height),
    width,
    height,
  };
}

function frameFromCropBox(boxWidth: number, boxHeight: number) {
  const aspect = boxWidth / Math.max(boxHeight, 1);
  let width = boxWidth;
  let height = boxHeight;
  if (width > MAX_PARTY_MEDIA_WIDTH) {
    width = MAX_PARTY_MEDIA_WIDTH;
    height = width / aspect;
  }
  if (height > MAX_PARTY_MEDIA_HEIGHT) {
    height = MAX_PARTY_MEDIA_HEIGHT;
    width = height * aspect;
  }
  if (width < MIN_PARTY_MEDIA_WIDTH) {
    width = MIN_PARTY_MEDIA_WIDTH;
    height = width / aspect;
  }
  if (height < MIN_PARTY_MEDIA_HEIGHT) {
    height = MIN_PARTY_MEDIA_HEIGHT;
    width = height * aspect;
  }
  return { width: Math.round(width), height: Math.round(height) };
}

export function PartyMediaCropper({
  src,
  crop,
  fitFrame = false,
  onChange,
}: {
  src: string;
  crop: PartyMediaCrop;
  fitFrame?: boolean;
  onChange: (crop: PartyMediaCrop, frame: { width: number; height: number }) => void;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const [imageRect, setImageRect] = useState<ImageRect | null>(null);
  const cropRef = useRef(crop);
  const onChangeRef = useRef(onChange);
  cropRef.current = crop;
  onChangeRef.current = onChange;

  const measure = () => {
    const stage = stageRef.current;
    const image = imageRef.current;
    if (!stage || !image) {
      return;
    }
    const stageBox = stage.getBoundingClientRect();
    const imageBox = image.getBoundingClientRect();
    if (imageBox.width < 2 || imageBox.height < 2) {
      return;
    }
    setImageRect({
      left: imageBox.left - stageBox.left,
      top: imageBox.top - stageBox.top,
      width: imageBox.width,
      height: imageBox.height,
    });
  };

  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [src]);

  useEffect(() => {
    if (!imageRect || !fitFrame) {
      return;
    }
    const next = cropRef.current;
    onChangeRef.current(next, frameFromCropBox((next.width / 100) * imageRect.width, (next.height / 100) * imageRect.height));
  }, [imageRect, fitFrame]);

  const emit = (next: PartyMediaCrop, rect: ImageRect) => {
    const boxWidth = (next.width / 100) * rect.width;
    const boxHeight = (next.height / 100) * rect.height;
    onChange(next, frameFromCropBox(boxWidth, boxHeight));
  };

  const onMovePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!imageRect || event.button !== 0) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    const handle = event.currentTarget;
    handle.setPointerCapture(event.pointerId);
    const originX = event.clientX;
    const originY = event.clientY;
    const origin = cropRef.current;

    const onMove = (moveEvent: PointerEvent) => {
      const dx = ((moveEvent.clientX - originX) / imageRect.width) * 100;
      const dy = ((moveEvent.clientY - originY) / imageRect.height) * 100;
      emit(
        {
          ...origin,
          x: clamp(origin.x + dx, 0, 100 - origin.width),
          y: clamp(origin.y + dy, 0, 100 - origin.height),
        },
        imageRect,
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

  const onResizePointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!imageRect) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    const handle = event.currentTarget;
    handle.setPointerCapture(event.pointerId);
    const originX = event.clientX;
    const originY = event.clientY;
    const origin = cropRef.current;
    const minWidth = Math.min(18, (48 / imageRect.width) * 100);
    const minHeight = Math.min(18, (48 / imageRect.height) * 100);

    const onMove = (moveEvent: PointerEvent) => {
      const dw = ((moveEvent.clientX - originX) / imageRect.width) * 100;
      const dh = ((moveEvent.clientY - originY) / imageRect.height) * 100;
      emit(
        {
          ...origin,
          width: clamp(origin.width + dw, minWidth, 100 - origin.x),
          height: clamp(origin.height + dh, minHeight, 100 - origin.y),
        },
        imageRect,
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

  const box = imageRect
    ? {
        left: imageRect.left + (crop.x / 100) * imageRect.width,
        top: imageRect.top + (crop.y / 100) * imageRect.height,
        width: (crop.width / 100) * imageRect.width,
        height: (crop.height / 100) * imageRect.height,
      }
    : null;

  return (
    <div className="party-media-cropper" ref={stageRef}>
      <img ref={imageRef} src={src} alt="" draggable={false} onLoad={measure} />
      {box ? (
        <div
          className="party-media-crop-box"
          style={{ left: box.left, top: box.top, width: box.width, height: box.height }}
          onPointerDown={onMovePointerDown}
        >
          <button
            className="party-media-frame-handle"
            type="button"
            aria-label="Resize crop"
            onPointerDown={onResizePointerDown}
          />
        </div>
      ) : null}
    </div>
  );
}

export function PartyMediaView({
  src,
  posX,
  posY,
  cropWidth,
  cropHeight,
  framed,
}: {
  src: string;
  posX?: number;
  posY?: number;
  cropWidth?: number;
  cropHeight?: number;
  framed: boolean;
}) {
  if (framed && cropWidth && cropHeight) {
    const crop = partyMediaCropFromSaved(posX, posY, cropWidth, cropHeight);
    const scaleX = 100 / crop.width;
    const scaleY = 100 / crop.height;
    return (
      <img
        className="party-media-crop-image"
        src={src}
        alt=""
        draggable={false}
        style={{
          width: `${scaleX * 100}%`,
          height: `${scaleY * 100}%`,
          left: `${-crop.x * scaleX}%`,
          top: `${-crop.y * scaleY}%`,
        }}
      />
    );
  }

  return (
    <img
      src={src}
      alt=""
      draggable={false}
      style={framed ? { objectPosition: partyMediaObjectPosition(posX, posY) } : undefined}
    />
  );
}
