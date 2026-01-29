import React, { useState } from 'react';
import './analog/theme.css';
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

  // Styles based on "Tactile Industrial" reference
  // .clip { background: #2a2a35; border: 1px solid #444; color: #aaa; box-shadow... }
  // .clip.selected { border-color: white; background: #444450; color: #fff; box-shadow: ... }

  const baseStyle: React.CSSProperties = {
    position: 'absolute',
    left: `${segment.start * pixelsPerSecond}px`,
    width: `${segment.duration * pixelsPerSecond}px`,
    height: '90%',
    top: '5%',
    borderRadius: '4px',
    overflow: 'hidden',
    fontSize: '10px',
    fontFamily: "'Inter', sans-serif",
    padding: '0 10px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    whiteSpace: 'nowrap',
    transition: 'all 0.1s',
    zIndex: isSelected ? 10 : 1,
  };

  const normalStyle: React.CSSProperties = {
    background: segment.lyricData ? '#2e4c3b' : '#2a2a35', // Greenish tint for lyrics
    border: '1px solid #444',
    color: '#aaa',
    boxShadow: '2px 2px 5px rgba(0,0,0,0.3)',
  };

  const selectedStyle: React.CSSProperties = {
    background: '#444450',
    borderColor: 'var(--indicator-select)',
    color: '#fff',
    boxShadow:
      '0 0 12px rgba(255, 255, 255, 0.4), inset 0 0 5px rgba(255, 255, 255, 0.1)',
  };

  return (
    <div
      style={{
        ...baseStyle,
        ...(isSelected ? selectedStyle : normalStyle),
      }}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('segmentId', segment.id);
        const rect = e.currentTarget.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const offsetTime = clickX / pixelsPerSecond;
        e.dataTransfer.setData('dragOffset', offsetTime.toFixed(4));
        e.stopPropagation();
      }}
      onContextMenu={(e) => onContextMenu(e, segment.id)}
      onMouseDown={(e) => {
        onSelect(segment.id);
        e.stopPropagation();
      }}
    >
      {/* Title / Lyric Text */}
      <div
        style={{
          pointerEvents: 'none',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          flex: 1,
          fontWeight: segment.lyricData ? 'bold' : 'normal',
          color: segment.lyricData ? '#eeda' : '#aaa',
        }}
      >
        {segment.lyricData ? segment.lyricData.text : segment.asset.name}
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
          background: 'transparent',
          zIndex: 2,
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
          background: 'transparent',
          zIndex: 2,
        }}
        onMouseDown={(e) => handleMouseDown(e, 'right')}
      />
    </div>
  );
};
