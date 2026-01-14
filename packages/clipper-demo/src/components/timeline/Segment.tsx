import React, { useState } from 'react';
import { TimelineSegment } from './types';

interface SegmentProps {
  segment: TimelineSegment;
  pixelsPerSecond: number;
  onUpdate: (updates: Partial<TimelineSegment>) => void;
  onContextMenu: (e: React.MouseEvent, segmentId: string) => void;
  onSelect: (segmentId: string) => void;
  isSelected?: boolean;
}

export const Segment: React.FC<SegmentProps> = ({
  segment,
  pixelsPerSecond,
  onUpdate,
  onContextMenu,
  onSelect,
  isSelected,
}) => {
  const [isResizing, setIsResizing] = useState<'left' | 'right' | null>(null);
  const [dragStartX, setDragStartX] = useState(0);
  const [initialStart, setInitialStart] = useState(0);
  const [initialDuration, setInitialDuration] = useState(0);

  const handleMouseDown = (e: React.MouseEvent, type: 'left' | 'right') => {
    e.stopPropagation();
    e.preventDefault();
    onSelect(segment.id);

    setIsResizing(type);
    setDragStartX(e.clientX);
    setInitialStart(segment.start);
    setInitialDuration(segment.duration);

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - e.clientX;
      const deltaTime = deltaX / pixelsPerSecond;

      if (type === 'right') {
        const newDuration = Math.max(0.1, initialDuration + deltaTime);
        onUpdate({ duration: newDuration });
      } else if (type === 'left') {
        // Trimming start means we move start time AND increase assetStart
        // (if we are maintaining end point, this changes duration.
        // If we are just moving the start handle of the clip on timeline,
        // usually we change start time and duration, keeping assetStart same?
        // Or are we trimming the content?
        // Let's assume standard trim: moving left edge changes start time and duration.
        // Moving left edge to the right: start increases, duration decreases.
        // Moving left edge to the left: start decreases, duration increases.

        const newStart = Math.min(
          initialStart + initialDuration - 0.1,
          initialStart + deltaTime,
        );
        const newDuration = initialDuration - (newStart - initialStart);

        if (newDuration > 0.1) {
          onUpdate({ start: newStart, duration: newDuration });
        }
      }
    };

    const handleMouseUp = () => {
      setIsResizing(null);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  return (
    <div
      style={{
        position: 'absolute',
        left: `${segment.start * pixelsPerSecond}px`,
        width: `${segment.duration * pixelsPerSecond}px`,
        height: '90%',
        top: '5%',
        background: isSelected
          ? '#ff9800'
          : segment.trackId.startsWith('v')
            ? '#4CAF50'
            : '#2196F3',
        borderRadius: '4px',
        overflow: 'hidden',
        color: 'white',
        fontSize: '0.7em',
        padding: '2px',
        cursor: 'pointer',
        boxShadow: isSelected ? '0 0 0 2px white' : '0 1px 3px rgba(0,0,0,0.3)',
        border: '1px solid rgba(0,0,0,0.2)',
      }}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('segmentId', segment.id);
        // Calculate click offset in seconds
        const rect = e.currentTarget.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const offsetTime = clickX / pixelsPerSecond; // Use pixelsPerSecond here
        e.dataTransfer.setData('dragOffset', offsetTime.toFixed(4));
        e.stopPropagation();
      }}
      onContextMenu={(e) => onContextMenu(e, segment.id)}
      onMouseDown={(e) => {
        // Just select, don't preventDefault so drag still works
        onSelect(segment.id);
        e.stopPropagation();
      }}
    >
      {/* Title */}
      <div
        style={{
          pointerEvents: 'none',
          padding: '0 4px',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {segment.asset.name}
      </div>

      {/* Resize Handle Left */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: '10px',
          cursor: 'ew-resize',
          background: 'rgba(0,0,0,0.1)',
        }}
        onMouseDown={(e) => handleMouseDown(e, 'left')}
      />

      {/* Resize Handle Right */}
      <div
        style={{
          position: 'absolute',
          right: 0,
          top: 0,
          bottom: 0,
          width: '10px',
          cursor: 'ew-resize',
          background: 'rgba(0,0,0,0.1)',
        }}
        onMouseDown={(e) => handleMouseDown(e, 'right')}
      />
    </div>
  );
};
