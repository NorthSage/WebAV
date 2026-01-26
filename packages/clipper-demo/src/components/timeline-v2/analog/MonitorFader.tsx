import React, { useEffect, useRef, useState } from 'react';
import './theme.css';

interface MonitorFaderProps {
  value: number; // 0 to 100
  onChange: (val: number) => void;
}

export const MonitorFader: React.FC<MonitorFaderProps> = ({
  value,
  onChange,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    updateFromEvent(e);
  };

  const updateFromEvent = (e: MouseEvent | React.MouseEvent) => {
    if (!trackRef.current) return;
    const rect = trackRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    let pct = (x / rect.width) * 100;
    pct = Math.max(0, Math.min(100, pct));
    onChange(pct);
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      e.preventDefault(); // Prevent text selection
      updateFromEvent(e);
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging]);

  return (
    <div
      className="slider-wrapper"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        width: '120px',
      }}
    >
      <div
        className="slider-header"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
        }}
      >
        <span
          className="dial-label tooltip-trigger"
          data-tooltip="Adjust Video Preview Size"
          style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: '10px',
            textTransform: 'uppercase',
            letterSpacing: '1px',
            lineHeight: 1.2,
            fontWeight: 700,
            color: 'var(--indicator-video)',
            textShadow: '0 0 8px rgba(0, 255, 157, 0.5)',
            position: 'relative',
            cursor: 'help',
          }}
        >
          Monitor
          <br />
          Scale
        </span>
        <span
          className="slider-val"
          style={{
            fontFamily: "'JetBrains Mono'",
            fontSize: '11px',
            color: 'var(--indicator-video)',
            textShadow: '0 0 5px rgba(0, 255, 157, 0.3)',
          }}
        >
          {Math.round(value)}%
        </span>
      </div>

      <div
        className="fader-track"
        ref={trackRef}
        onMouseDown={handleMouseDown}
        style={{
          height: '6px',
          background: '#080808',
          borderRadius: '3px',
          boxShadow:
            'inset 0 1px 2px rgba(0,0,0,0.8), 0 1px 0 rgba(255,255,255,0.05)',
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          cursor: 'pointer',
        }}
      >
        <div
          className="fader-fill"
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width: `${value}%`,
            background: 'linear-gradient(90deg, #113, var(--indicator-video))',
            borderRadius: '3px',
            opacity: 0.3,
            pointerEvents: 'none',
          }}
        />
        <div
          className="fader-thumb"
          style={{
            width: '14px',
            height: '24px',
            background: 'linear-gradient(180deg, #444, #2a2a2a)',
            border: '1px solid #111',
            borderRadius: '2px',
            position: 'absolute',
            left: `${value}%`,
            top: '50%',
            transform: 'translate(-50%, -50%)',
            boxShadow:
              '0 2px 4px rgba(0,0,0,0.8), inset 0 1px 0 rgba(255,255,255,0.2)',
            cursor: isDragging ? 'grabbing' : 'grab',
          }}
        >
          {/* Thumbnail Texture */}
          <div
            style={{
              position: 'absolute',
              top: '8px',
              left: '2px',
              right: '2px',
              bottom: '8px',
              background:
                'repeating-linear-gradient(180deg, transparent, transparent 1px, rgba(0,0,0,0.8) 1px, rgba(0,0,0,0.8) 2px)',
            }}
          />
        </div>
      </div>
    </div>
  );
};
