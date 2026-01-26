import React from 'react';
import './analog/theme.css';
import { Segment } from './Segment';
import { TimelineSegment, TimelineTrack } from './types';

interface TrackLaneProps {
  track: TimelineTrack;
  height: number;
  pixelsPerSecond: number;
  onDropAsset: (trackId: string, time: number) => void;
  onMoveSegment?: (segmentId: string, trackId: string, time: number) => void;
  onUpdateSegment: (segment: TimelineSegment) => void;
  onContextMenu: (e: React.MouseEvent, segmentId: string) => void;
  onSelectSegment: (id: string) => void;
  selectedSegmentId: string | null;
}

export const TrackLane: React.FC<TrackLaneProps> = ({
  track,
  height,
  pixelsPerSecond,
  onDropAsset,
  onMoveSegment,
  onUpdateSegment,
  onContextMenu,
  onSelectSegment,
  selectedSegmentId,
}) => {
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const scrollLeft = e.currentTarget.scrollLeft || 0;
    // Note: scrollLeft might be on the parent container, not this div if it's full width.
    // In our new layout, the PARENT 'track-content' scrolls. This lane is inside it.
    // The lane width is likely huge.

    // We need to calculate X relative to the start of the lane.
    // If e.target is the lane (which is huge), e.clientX - rect.left gives X relative to viewport,
    // plus we basically just need (e.clientX - laneRect.left).

    const x = e.clientX - rect.left;
    const time = Math.max(0, x / pixelsPerSecond);

    const segmentId = e.dataTransfer.getData('segmentId');
    const offsetStr = e.dataTransfer.getData('dragOffset');

    if (segmentId && onMoveSegment) {
      const offset = parseFloat(offsetStr) || 0;
      const adjustedTime = Math.max(0, time - offset);
      onMoveSegment(segmentId, track.id, adjustedTime);
    } else {
      onDropAsset(track.id, time);
    }
  };

  return (
    <div
      className="track-lane track-h"
      style={{
        height: `${height}px`,
        minHeight: `${height}px`, // Match TrackHeader
        maxHeight: `${height}px`, // Match TrackHeader
        boxSizing: 'border-box', // Match TrackHeader
        borderBottom: '1px solid #222',
        position: 'relative',
        // Grid pattern from reference
        backgroundImage:
          'linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px)',
        backgroundSize: `${pixelsPerSecond}px 100%`,
        transition: 'height 0.1s, min-height 0.1s, max-height 0.1s',
        minWidth: '100%', // Ensure it fills at least the visible area
        overflow: 'hidden', // Match TrackHeader
        // Actual width will be determined by content or explicit style in parent
      }}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      {track.segments.map((seg) => (
        <Segment
          key={seg.id}
          segment={seg}
          pixelsPerSecond={pixelsPerSecond}
          onUpdate={(updates) => onUpdateSegment({ ...seg, ...updates })}
          onContextMenu={onContextMenu}
          onSelect={onSelectSegment}
          isSelected={selectedSegmentId === seg.id}
        />
      ))}
    </div>
  );
};
