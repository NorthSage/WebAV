import React, { useRef } from 'react';
import { Track } from './Track';
import { TimelineSegment, TimelineTrack } from './types';

interface TimelineProps {
  tracks: TimelineTrack[];
  currentTime: number;
  selectionTime?: number;
  duration: number;
  pixelsPerSecond: number;
  onSeek: (time: number) => void;
  onDropAsset: (trackId: string, time: number) => void;
  onMoveSegment: (segmentId: string, trackId: string, time: number) => void;
  onUpdateSegment: (segment: TimelineSegment) => void;
  onContextMenu: (e: React.MouseEvent, segmentId: string) => void;
  onSelectSegment: (id: string) => void;
  selectedSegmentId: string | null;
}

export const Timeline: React.FC<TimelineProps> = ({
  tracks,
  currentTime,
  selectionTime,
  duration,
  pixelsPerSecond,
  onSeek,
  onDropAsset,
  onMoveSegment,
  onUpdateSegment,
  onContextMenu,
  onSelectSegment,
  selectedSegmentId,
}) => {
  const timelineRef = useRef<HTMLDivElement>(null);

  const handleTimelineClick = (e: React.MouseEvent) => {
    // Only seek if clicking the header/ruler
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left - 100; // Account for track header width
    if (x >= 0) {
      const time = x / pixelsPerSecond;
      onSeek(Math.max(0, time));
    }
  };

  // Calculate total timeline width based on duration
  const timelineWidth = 100 + duration * pixelsPerSecond; // 100px for track headers

  return (
    <div
      className="timeline-container"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        overflow: 'hidden',
      }}
    >
      {/* Scroll Container - Contains BOTH Ruler and Tracks */}
      <div
        ref={timelineRef}
        style={{
          flex: 1,
          overflowY: 'auto',
          overflowX: 'auto',
          background: '#1a1a1a',
          position: 'relative',
        }}
      >
        {/* Inner Container with explicit width for horizontal scroll */}
        <div style={{ minWidth: `${timelineWidth}px`, position: 'relative' }}>
          {/* Time Ruler - Sticky at top */}
          <div
            style={{
              height: '30px',
              background: '#222',
              position: 'sticky',
              top: 0,
              zIndex: 30,
              cursor: 'pointer',
              borderBottom: '1px solid #555',
              display: 'flex',
            }}
            onClick={handleTimelineClick}
          >
            {/* Track Header Spacer (Sticky) */}
            <div
              style={{
                width: '100px',
                flexShrink: 0,
                background: '#333',
                position: 'sticky',
                left: 0,
                zIndex: 31,
                borderRight: '1px solid #555',
              }}
            />

            {/* Ruler Ticks Area */}
            <div style={{ position: 'relative', flex: 1 }}>
              {Array.from({ length: Math.ceil(duration) + 1 }).map((_, i) => (
                <div
                  key={i}
                  style={{
                    position: 'absolute',
                    left: i * pixelsPerSecond,
                    top: 0,
                    bottom: 0,
                  }}
                >
                  <div
                    style={{ height: '50%', borderLeft: '1px solid #555' }}
                  ></div>
                  <span
                    style={{
                      fontSize: '10px',
                      color: '#888',
                      marginLeft: '2px',
                    }}
                  >
                    {i}s
                  </span>
                </div>
              ))}

              {/* Playhead in Ruler */}
              <div
                style={{
                  position: 'absolute',
                  left: `${currentTime * pixelsPerSecond}px`,
                  top: 0,
                  bottom: 0,
                  width: '2px',
                  background: 'red',
                  zIndex: 100,
                  pointerEvents: 'none',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    bottom: '100%',
                    left: '-50%',
                    transform: 'translateX(-2px)',
                    background: 'red',
                    color: 'white',
                    fontSize: '10px',
                    padding: '2px 4px',
                    borderRadius: '2px',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {currentTime.toFixed(2)}s
                </div>
              </div>

              {/* Selection/Edit Cursor (Blue) */}
              {selectionTime !== undefined && (
                <div
                  style={{
                    position: 'absolute',
                    left: `${selectionTime * pixelsPerSecond}px`,
                    top: 0,
                    bottom: 0,
                    width: '2px',
                    background: '#007bff',
                    zIndex: 99,
                    pointerEvents: 'none',
                    opacity: 0.8,
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      bottom: '100%',
                      left: '-50%',
                      transform: 'translateX(-2px)',
                      background: '#007bff',
                      color: 'white',
                      fontSize: '10px',
                      padding: '2px 4px',
                      borderRadius: '2px',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {selectionTime.toFixed(2)}s
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Playhead Line extending down through tracks */}
          <div
            style={{
              position: 'absolute',
              left: `${100 + currentTime * pixelsPerSecond}px`,
              top: 30, // Below ruler
              bottom: 0,
              width: '1px',
              background: 'rgba(255, 0, 0, 0.5)',
              zIndex: 90,
              pointerEvents: 'none',
            }}
          />

          {/* Selection Line extending down (Blue) */}
          {selectionTime !== undefined && (
            <div
              style={{
                position: 'absolute',
                left: `${100 + selectionTime * pixelsPerSecond}px`,
                top: 30,
                bottom: 0,
                width: '1px',
                background: 'rgba(0, 123, 255, 0.3)',
                zIndex: 89,
                pointerEvents: 'none',
              }}
            />
          )}

          {/* Tracks */}
          {tracks.map((track) => (
            <Track
              key={track.id}
              track={track}
              pixelsPerSecond={pixelsPerSecond}
              onDropAsset={onDropAsset}
              onMoveSegment={onMoveSegment}
              onUpdateSegment={onUpdateSegment}
              onContextMenu={onContextMenu}
              onSelectSegment={onSelectSegment}
              selectedSegmentId={selectedSegmentId}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
