import React, { useEffect, useRef, useState } from 'react';
import './theme.css';

interface RotaryKnobProps {
  label: string;
  tooltip: string;
  value: number;
  min: number;
  max: number;
  color: 'amber' | 'cyan';
  onChange: (val: number) => void;
}

export const RotaryKnob: React.FC<RotaryKnobProps> = ({
  label,
  tooltip,
  value,
  min,
  max,
  color,
  onChange,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const startYRef = useRef<number>(0);
  const startValRef = useRef<number>(0);

  const colorVar =
    color === 'amber' ? 'var(--indicator-active)' : 'var(--indicator-layout)';
  const shadowColor =
    color === 'amber' ? 'rgba(255, 157, 0, 0.5)' : 'rgba(0, 229, 255, 0.5)';

  // Rotation mapping: -140deg to +140deg
  const valToRot = (v: number) => {
    const pct = (v - min) / (max - min);
    return -140 + pct * 280;
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    startYRef.current = e.clientY;
    startValRef.current = value;
    document.body.style.cursor = 'ns-resize';
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      const delta = startYRef.current - e.clientY;
      const range = max - min;
      // Sensitivity factor from reference (0.005) might be too slow for small ranges
      // Adjusting sensitivity based on range
      const step = range * 0.005;

      let newVal = startValRef.current + delta * step;
      newVal = Math.max(min, Math.min(max, newVal));

      onChange(newVal);
    };

    const handleMouseUp = () => {
      if (isDragging) {
        setIsDragging(false);
        document.body.style.cursor = 'default';
      }
    };

    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, min, max, onChange]);

  return (
    <div
      className="knob-wrapper"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '10px',
      }}
    >
      <div
        className="knob-housing"
        style={{
          width: '50px',
          height: '50px',
          position: 'relative',
          borderRadius: '50%',
          background: 'conic-gradient(from 180deg, #111, #222, #111)',
          boxShadow: 'inset 0 0 10px #000, 0 5px 10px rgba(0,0,0,0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <div
          className="knob"
          onMouseDown={handleMouseDown}
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            background: 'radial-gradient(circle at 30% 30%, #333, #1a1a1a)',
            border: '1px solid #000',
            position: 'relative',
            cursor: 'ns-resize',
            transform: `rotate(${valToRot(value)}deg)`,
            boxShadow:
              '0 2px 4px rgba(0,0,0,0.8), inset 0 1px 0 rgba(255,255,255,0.1)',
          }}
        >
          {/* Texture Overlay */}
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              borderRadius: '50%',
              background:
                'repeating-conic-gradient(#222 0% 2%, transparent 2% 4%)',
              opacity: 0.4,
              pointerEvents: 'none',
            }}
          />
          {/* Indicator Line */}
          <div
            className="knob-indicator"
            style={{
              position: 'absolute',
              top: '4px',
              left: '50%',
              width: '2px',
              height: '8px',
              background: colorVar,
              transform: 'translateX(-50%)',
              boxShadow: `0 0 5px ${colorVar}`,
              zIndex: 2,
              transition: 'background 0.2s',
            }}
          />
        </div>
      </div>
      <div
        className="dial-label tooltip-trigger"
        data-tooltip={tooltip}
        style={{
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: '10px',
          textTransform: 'uppercase',
          letterSpacing: '1px',
          textAlign: 'center',
          lineHeight: 1.2,
          fontWeight: 700,
          color: colorVar,
          textShadow: `0 0 8px ${shadowColor}`,
          position: 'relative',
          cursor: 'help',
        }}
      >
        {label.split('<br>').map((line, i) => (
          <React.Fragment key={i}>
            {line}
            {i < label.split('<br>').length - 1 && <br />}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};
