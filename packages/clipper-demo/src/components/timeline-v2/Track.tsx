import React from 'react';
import { Segment } from './Segment';
import { TimelineSegment, TimelineTrack } from './types';

interface TrackProps {
  track: TimelineTrack;
  pixelsPerSecond: number;
  onDropAsset: (trackId: string, time: number) => void;
  onMoveSegment?: (segmentId: string, trackId: string, time: number) => void;
  onUpdateSegment: (segment: TimelineSegment) => void;
  onContextMenu: (e: React.MouseEvent, segmentId: string) => void;
  onSelectSegment: (id: string) => void;
  selectedSegmentId: string | null;
}

export const Track: React.FC<TrackProps> = ({
  track,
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
    const x = e.clientX - rect.left + e.currentTarget.scrollLeft - 100; // Subtract header width
    const time = Math.max(0, x / pixelsPerSecond);

    const segmentId = e.dataTransfer.getData('segmentId');
    const offsetStr = e.dataTransfer.getData('dragOffset');

    if (segmentId && onMoveSegment) {
      const offset = parseFloat(offsetStr) || 0;
      // Ensure time - offset is also >= 0
      const adjustedTime = Math.max(0, time - offset);
      onMoveSegment(segmentId, track.id, adjustedTime);
    } else {
      onDropAsset(track.id, time);
    }
  };

  return (
    <div
      className="timeline-track"
      style={{
        height: '60px',
        borderBottom: '1px solid #444',
        position: 'relative',
        background: '#2a2a2a',
        display: 'flex', // Use flex for proper alignment
      }}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      {/* Track Header - Sticky within parent's scroll context */}
      <div
        style={{
          position: 'sticky',
          left: 0,
          width: '100px',
          minWidth: '100px',
          flexShrink: 0,
          background: '#333',
          zIndex: 20,
          display: 'flex',
          alignItems: 'center',
          paddingLeft: '10px',
          color: '#ccc',
          fontSize: '0.8em',
          borderRight: '1px solid #555',
          overflow: 'hidden', // Prevent text overflow
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {track.name}
      </div>

      {/* Track Content - Segments go here */}
      <div
        className="track-content"
        style={{ position: 'relative', height: '100%', flex: 1 }}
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
    </div>
  );
};
