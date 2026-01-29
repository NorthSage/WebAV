import React, { useRef } from 'react';
import { ControlDeck } from './analog/ControlDeck';
import './analog/theme.css';
import { TrackHeader } from './TrackHeader';
import { TrackLane } from './TrackLane';
import { TimelineSegment, TimelineTrack } from './types';

interface TimelineProps {
  tracks: TimelineTrack[];
  currentTime: number;
  selectionTime?: number;
  duration: number;
  pixelsPerSecond: number;

  // New State Props
  isPlaying: boolean;
  onTogglePlay: () => void;
  onZoomChange: (pps: number) => void;
  trackHeight: number;
  onTrackHeightChange: (h: number) => void;
  monitorScale: number;
  onMonitorScaleChange: (s: number) => void;

  onSeek: (time: number) => void;
  onDropAsset: (trackId: string, time: number) => void;
  onMoveSegment: (segmentId: string, trackId: string, time: number) => void;
  onUpdateSegment: (segment: TimelineSegment) => void;
  onContextMenu: (e: React.MouseEvent, segmentId: string) => void;
  onSelectSegment: (id: string) => void;
  selectedSegmentId: string | null;
  onSelectTime: (time: number) => void;
  onAddTrack?: (type: 'video' | 'audio' | 'text') => void;
}

export const TimelineV3: React.FC<TimelineProps> = ({
  tracks,
  currentTime,
  selectionTime,
  duration,
  pixelsPerSecond,
  isPlaying,
  onTogglePlay,
  onZoomChange,
  trackHeight,
  onTrackHeightChange,
  monitorScale,
  onMonitorScaleChange,
  onSeek,
  onDropAsset,
  onMoveSegment,
  onUpdateSegment,
  onContextMenu,
  onSelectSegment,
  selectedSegmentId,
  onSelectTime,
  onAddTrack,
}) => {
  const contentRef = useRef<HTMLDivElement>(null);

  const handleRulerClick = (e: React.MouseEvent) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const time = Math.max(0, x / pixelsPerSecond);
    onSeek(time);
  };

  const handleContentClick = (e: React.MouseEvent) => {
    // Prevent selection if clicking a segment (handled by stopPropagation in Segment)
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const time = Math.max(0, x / pixelsPerSecond);
    onSelectTime(time);
  };

  // Ensure content width is sufficient
  const contentWidth = Math.max(duration * pixelsPerSecond + 500, 1000); // Pad end

  return (
    <div
      className="editor-chassis"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        background: 'var(--bg-panel)',
        overflow: 'hidden',
      }}
    >
      {/* 1. Control Deck */}
      <ControlDeck
        isPlaying={isPlaying}
        onTogglePlay={onTogglePlay}
        currentTime={currentTime}
        onSeek={onSeek}
        pixelsPerSecond={pixelsPerSecond}
        onZoomChange={onZoomChange}
        trackHeight={trackHeight}
        onTrackHeightChange={onTrackHeightChange}
        monitorScale={monitorScale}
        onMonitorScaleChange={onMonitorScaleChange}
      />

      {/* 2. Main Viewport (Grid) */}
      <div
        className="timeline-viewport"
        style={{
          flex: 1,
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          background: '#0d0d0d',
        }}
      >
        {/* We use a flex row to simulate the Columns.
            Outer container handles Vertical Scroll.
            Right column handles Horizontal Scroll.
        */}

        <div
          className="timeline-scroller"
          style={{ flex: 1, overflowY: 'auto', display: 'flex' }}
        >
          {/* Column 1: Headers */}
          <div
            className="track-headers"
            style={{
              width: 'var(--header-width)',
              flexShrink: 0,
              background: '#111',
              borderRight: '1px solid #222',
              zIndex: 20,
              boxShadow: '5px 0 10px rgba(0,0,0,0.5)',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {/* Fixed Spacer for Ruler Height */}
            <div
              style={{
                height: 'var(--ruler-height, 40px)',
                minHeight: 'var(--ruler-height, 40px)',
                maxHeight: 'var(--ruler-height, 40px)',
                boxSizing: 'border-box',
                background: '#151517',
                borderBottom: '1px solid #222',
                position: 'sticky', // Keep ruler header visible when scrolling down
                top: 0,
                zIndex: 21,
              }}
            />

            {tracks.map((track) => (
              <TrackHeader key={track.id} track={track} height={trackHeight} />
            ))}

            {/* Add Track Button */}
            {onAddTrack && (
              <div
                style={{
                  padding: '12px 20px',
                  borderBottom: '1px solid #222',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <button
                  onClick={() => {
                    const type = prompt(
                      'Track type: video, audio, or text',
                      'video',
                    );
                    if (
                      type === 'video' ||
                      type === 'audio' ||
                      type === 'text'
                    ) {
                      onAddTrack(type);
                    }
                  }}
                  style={{
                    background:
                      'linear-gradient(180deg, #2a2a2e 0%, #1f1f22 100%)',
                    border: '1px solid #444',
                    borderRadius: '6px',
                    padding: '8px 16px',
                    color: 'var(--indicator-active)',
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: '10px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    boxShadow:
                      '0 0 8px rgba(255, 157, 0, 0.3), inset 0 1px 0 rgba(255,255,255,0.1)',
                    transition: 'all 0.2s',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.boxShadow =
                      '0 0 15px rgba(255, 157, 0, 0.6), inset 0 1px 0 rgba(255,255,255,0.1)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.boxShadow =
                      '0 0 8px rgba(255, 157, 0, 0.3), inset 0 1px 0 rgba(255,255,255,0.1)';
                  }}
                >
                  <span style={{ fontSize: '14px' }}>+</span>
                  ADD TRACK
                </button>
              </div>
            )}
          </div>

          {/* Column 2: Content (Ruler + Lanes) */}
          <div
            className="track-content"
            ref={contentRef}
            onClick={handleContentClick}
            style={{
              flex: 1,
              overflowX: 'auto',
              overflowY: 'hidden', // Y is handled by parent wrapper
              background: '#0d0d0d',
              display: 'flex',
              flexDirection: 'column',
              position: 'relative',
              cursor: 'default',
              minHeight: 0, // Allow flex child to shrink below content size
            }}
          >
            {/* Wide content container for horizontal scrolling */}
            <div
              style={{
                minWidth: `${contentWidth}px`,
                display: 'flex',
                flexDirection: 'column',
                flex: 1, // Fill available vertical space
              }}
            >
              {/* Sticky Ruler */}
              <div
                className="ruler-container"
                onClick={handleRulerClick}
                style={{
                  height: 'var(--ruler-height, 40px)',
                  minHeight: 'var(--ruler-height, 40px)',
                  maxHeight: 'var(--ruler-height, 40px)',
                  boxSizing: 'border-box',
                  background: '#111',
                  position: 'sticky',
                  top: 0,
                  zIndex: 30,
                  borderBottom: '1px solid #222',
                  width: '100%',
                  cursor: 'pointer',
                }}
              >
                {/* Ruler Ticks Generator */}
                {Array.from({
                  length: Math.ceil(contentWidth / pixelsPerSecond),
                }).map((_, i) => {
                  // Only render if visible roughly? React Virtualization is better but simple map is OK for demo
                  // Optimization: Only render every N seconds depending on zoom
                  if (i > duration + 10) return null; // limit

                  const left = i * pixelsPerSecond;
                  return (
                    <React.Fragment key={i}>
                      {/* Major Tick */}
                      <div
                        style={{
                          position: 'absolute',
                          left,
                          bottom: 0,
                          width: '1px',
                          height: '18px',
                          background: '#888',
                          pointerEvents: 'none',
                        }}
                      >
                        <span
                          style={{
                            position: 'absolute',
                            top: '4px',
                            transform: 'translateX(-50%)',
                            fontFamily: "'JetBrains Mono'",
                            fontSize: '10px',
                            color: '#666',
                          }}
                        >
                          {i < 60
                            ? `00:${i.toString().padStart(2, '0')}`
                            : `${Math.floor(i / 60)}:${(i % 60).toString().padStart(2, '0')}`}
                        </span>
                      </div>
                      {/* Minor Ticks (Quarter seconds) */}
                      {pixelsPerSecond > 50 &&
                        [1, 2, 3].map((sub) => (
                          <div
                            key={`${i}-${sub}`}
                            style={{
                              position: 'absolute',
                              left: left + (sub * pixelsPerSecond) / 4,
                              bottom: 0,
                              width: '1px',
                              height: '6px',
                              background: '#333',
                              pointerEvents: 'none',
                            }}
                          />
                        ))}
                    </React.Fragment>
                  );
                })}

                {/* Playhead (In Ruler) */}
                <div
                  style={{
                    position: 'absolute',
                    left: `${currentTime * pixelsPerSecond}px`,
                    height: '100%',
                    width: '0',
                    zIndex: 40,
                    pointerEvents: 'none',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      top: '25px',
                      left: 0,
                      transform: 'translateX(-50%)',
                      width: 0,
                      height: 0,
                      borderLeft: '6px solid transparent',
                      borderRight: '6px solid transparent',
                      borderTop: '8px solid var(--indicator-laser)',
                      filter: 'drop-shadow(0 0 4px var(--indicator-laser))',
                    }}
                  />
                </div>
              </div>

              {/* Lanes Container */}
              <div
                className="track-lanes-container"
                style={{ position: 'relative', width: '100%' }}
              >
                {/* Global Playhead Line (Overlaying all tracks) */}
                <div
                  style={{
                    position: 'absolute',
                    left: `${currentTime * pixelsPerSecond}px`,
                    top: 0,
                    bottom: 0,
                    width: '1px',
                    background: 'var(--indicator-laser)',
                    boxShadow: '0 0 10px var(--indicator-laser)',
                    zIndex: 40,
                    pointerEvents: 'none',
                  }}
                />

                {/* Selection Cursor */}
                {selectionTime !== undefined && (
                  <div
                    style={{
                      position: 'absolute',
                      left: `${selectionTime * pixelsPerSecond}px`,
                      top: 0,
                      bottom: 0,
                      width: '2px', // Thick selector line
                      background: 'rgba(255, 255, 255, 0.2)',
                      borderLeft: '1px solid rgba(255,255,255,0.4)',
                      borderRight: '1px solid rgba(255,255,255,0.4)',
                      zIndex: 39,
                      pointerEvents: 'none',
                    }}
                  >
                    {/* Handle Head - positioned at top of tracks */}
                    <div
                      style={{
                        position: 'absolute',
                        top: '0px',
                        left: '50%',
                        transform: 'translateX(-50%)',
                        height: '40px',
                        width: '22px',
                        background: 'linear-gradient(135deg, #555, #333)',
                        border: '1px solid #111',
                        borderRadius: '0 0 4px 4px',
                        boxShadow: '0 4px 5px rgba(0,0,0,0.5)',
                        zIndex: 50,
                      }}
                    >
                      <div
                        style={{
                          position: 'absolute',
                          top: '8px',
                          left: '5px',
                          right: '5px',
                          bottom: '8px',
                          background:
                            'repeating-linear-gradient(90deg, transparent, transparent 2px, rgba(0,0,0,0.5) 2px, rgba(0,0,0,0.5) 3px)',
                        }}
                      />
                    </div>
                  </div>
                )}

                {tracks.map((track) => (
                  <TrackLane
                    key={track.id}
                    track={track}
                    height={trackHeight}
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
        </div>
      </div>
    </div>
  );
};
