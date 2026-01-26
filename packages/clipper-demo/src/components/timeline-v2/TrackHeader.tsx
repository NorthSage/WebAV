import React from 'react';
import { TimelineTrack } from '../types';
import './analog/theme.css';

interface TrackHeaderProps {
  track: TimelineTrack;
  height: number;
}

export const TrackHeader: React.FC<TrackHeaderProps> = ({ track, height }) => {
  return (
    <div
      className="header-cell track-h"
      style={{
        height: `${height}px`,
        minHeight: `${height}px`, // Ensure height is respected
        maxHeight: `${height}px`, // Prevent overflow
        boxSizing: 'border-box', // Include padding in height
        borderBottom: '1px solid #222',
        padding: '0 20px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        transition: 'height 0.1s, min-height 0.1s, max-height 0.1s',
        // Styles from reference
        background: '#111',
        color: '#ccc',
        position: 'relative', // Part of the sticky column
        overflow: 'hidden', // Prevent content from affecting height
      }}
    >
      <span
        className="header-title"
        style={{
          fontSize: '11px',
          fontWeight: 600,
          color: '#ccc',
          textTransform: 'uppercase',
        }}
      >
        {track.name}
      </span>
      <span
        className="header-sub"
        style={{
          fontSize: '9px',
          color: '#555',
          marginTop: '4px',
          fontFamily: "'JetBrains Mono', monospace",
        }}
      >
        {track.type.toUpperCase()} TRACK
      </span>
    </div>
  );
};
