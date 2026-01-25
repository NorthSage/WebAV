import React, { useEffect, useRef, useState } from 'react';
import { TimelineSegment } from './types';

interface TransformOverlayProps {
  segment: TimelineSegment;
  containerWidth: number;
  containerHeight: number;
  onUpdate: (updates: Partial<TimelineSegment>) => void;
}

export const TransformOverlay: React.FC<TransformOverlayProps> = ({
  segment,
  containerWidth,
  containerHeight,
  onUpdate,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const dragStart = useRef<{
    x: number;
    y: number;
    segX: number;
    segY: number;
    scale: number;
  } | null>(null);

  // visual properties (relative to container resolution usually, assuming container rendering matches output aspect currently?)
  // For simplicity, we assume the preview container maps 1:1 visually or we handle scaling.
  // The segment.x / y are in "Canvas Space" (e.g. 1280x720).
  // The overlay needs to map this to "CSS Pixels".

  // We need to know the ratio between CSS width and Canvas width.
  // But usually we can style the container to be standard.
  // Let's assume the container passed in is the CSS container size.
  // We might need 'canvasResolution' prop if different.

  const baseW = 1280;
  // const baseH = 720;

  // Current Visual Rect
  const scale = segment.scale || 1;
  const w = baseW * scale;
  // const h = baseH * scale; // Aspect maintained?
  const assetW = segment.asset.width || 1280;
  const assetH = segment.asset.height || 720;
  const h = (assetH / assetW) * w;

  const x = segment.x || 0;
  const y = segment.y || 0;

  // Convert to CSS % or px handling?
  // Let's rely on the parent container having `position: relative` and matching the aspect ratio.
  // Ideally parent has `viewBox` behavior.

  // If we assume the parent div IS the 1280x720 canvas area scaled down via CSS transform?
  // It's safer to work in % if the parent scales, OR work in canvas coords and scale via CSS.
  // Let's assume parent has `transform: scale(fit)` but internal pixels are 1280x720
  // NO, usually responsive CSS makes width variable.
  // Updates:
  // We need a `scaleFactor` = `container.clientWidth / 1280`.

  const scaleFactor = containerWidth / baseW;

  const cssX = x * scaleFactor;
  const cssY = y * scaleFactor;
  const cssW = w * scaleFactor;
  const cssH = h * scaleFactor;

  const handleMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsDragging(true);
    dragStart.current = {
      x: e.clientX,
      y: e.clientY,
      segX: x,
      segY: y,
      scale: scale,
    };
  };

  const handleResizeDown = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsResizing(true);
    dragStart.current = {
      x: e.clientX,
      y: e.clientY,
      segX: x, // unused for resize?
      segY: y,
      scale: scale,
    };
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!dragStart.current) return;

      if (isDragging) {
        const dx = (e.clientX - dragStart.current.x) / scaleFactor;
        const dy = (e.clientY - dragStart.current.y) / scaleFactor;

        onUpdate({
          x: dragStart.current.segX + dx,
          y: dragStart.current.segY + dy,
        });
      }

      if (isResizing) {
        // Dragging corner changes scale
        const dx = (e.clientX - dragStart.current.x) / scaleFactor;
        // logic: if I move right by 100px (canvas coords),
        // and original width was 1280, scale changes by 100/1280?
        // newW = oldW + dx
        // newScale = newW / baseW

        const oldW = baseW * dragStart.current.scale;
        const newW = oldW + dx;
        const newScale = Math.max(0.1, newW / baseW);

        onUpdate({
          scale: newScale,
        });
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setIsResizing(false);
      dragStart.current = null;
    };

    if (isDragging || isResizing) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, isResizing, scaleFactor, onUpdate]);

  return (
    <div
      style={{
        position: 'absolute',
        left: cssX,
        top: cssY,
        width: cssW,
        height: cssH,
        border: '2px solid #4CAF50',
        pointerEvents: 'none', // Allow clicking through to video? allow dragging
        boxSizing: 'border-box',
      }}
    >
      {/* Body Handler */}
      <div
        onMouseDown={handleMouseDown}
        style={{
          width: '100%',
          height: '100%',
          cursor: 'move',
          pointerEvents: 'auto',
          background: 'rgba(76, 175, 80, 0.1)',
        }}
      />

      {/* Resize Handle (Bottom Right) */}
      <div
        onMouseDown={handleResizeDown}
        style={{
          position: 'absolute',
          right: -5,
          bottom: -5,
          width: 15,
          height: 15,
          background: '#4CAF50',
          cursor: 'nwse-resize',
          pointerEvents: 'auto',
        }}
      />
    </div>
  );
};
