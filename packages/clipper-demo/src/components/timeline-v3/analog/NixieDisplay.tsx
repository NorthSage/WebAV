import React from 'react';
import './theme.css';

interface NixieDisplayProps {
  label: string;
  value: string;
  tooltip: string;
  color: 'amber' | 'cyan';
  editable?: boolean;
  onChange?: (val: string) => void;
}

export const NixieDisplay: React.FC<NixieDisplayProps> = ({
  label,
  value,
  tooltip,
  color,
  editable = false,
  onChange,
}) => {
  const colorVar =
    color === 'amber' ? 'var(--indicator-active)' : 'var(--indicator-layout)';
  const shadowColor =
    color === 'amber' ? 'rgba(255, 157, 0, 0.4)' : 'rgba(0, 229, 255, 0.4)';

  const handleBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    if (onChange) {
      onChange(e.currentTarget.innerText);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.currentTarget.blur();
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      <div
        className="nixie-label tooltip-trigger"
        data-tooltip={tooltip}
        style={{
          fontSize: '10px',
          fontFamily: "'JetBrains Mono', monospace",
          letterSpacing: '1px',
          fontWeight: 700,
          textTransform: 'uppercase',
          color: colorVar,
          textShadow: `0 0 8px ${shadowColor.replace('0.4', '0.5')}`,
          position: 'relative',
          cursor: 'help',
        }}
      >
        {label}
      </div>
      <div
        contentEditable={editable}
        suppressContentEditableWarning
        spellCheck={false}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        style={{
          background: '#080808',
          padding: '10px 14px',
          borderRadius: '4px',
          border: '1px solid #333',
          color: colorVar,
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: '20px',
          letterSpacing: '2px',
          textShadow: `0 0 8px ${shadowColor}`,
          boxShadow: 'inset 0 2px 10px rgba(0,0,0,0.5)',
          cursor: editable ? 'text' : 'default',
          minWidth: color === 'cyan' ? '80px' : '140px',
          textAlign: 'center',
          transition: 'border-color 0.2s, box-shadow 0.2s',
          outline: 'none',
        }}
        onFocus={(e) => {
          e.currentTarget.style.borderColor = '#777';
          e.currentTarget.style.background = '#111';
          e.currentTarget.style.boxShadow =
            '0 0 10px rgba(255, 255, 255, 0.1), inset 0 2px 10px rgba(0,0,0,0.8)';
        }}
      >
        {value}
      </div>
      <style>{`
        .tooltip-trigger:hover::after, .tooltip-trigger:hover::before {
            opacity: 1; transform: translateX(-50%) translateY(0);
        }
        .tooltip-trigger::after {
            content: attr(data-tooltip);
            position: absolute;
            bottom: 110%; left: 50%;
            transform: translateX(-50%) translateY(5px);
            background: rgba(14, 14, 16, 0.95);
            border: 1px solid #444;
            color: #eee;
            padding: 6px 10px;
            font-size: 10px;
            font-family: 'Inter', sans-serif;
            white-space: nowrap;
            border-radius: 4px;
            pointer-events: none;
            opacity: 0;
            transition: opacity 0.2s, transform 0.2s;
            box-shadow: 0 4px 15px rgba(0,0,0,0.8);
            z-index: 1000;
            font-weight: 500;
        }
        .tooltip-trigger::before {
            content: '';
            position: absolute;
            bottom: 110%; left: 50%;
            transform: translateX(-50%) translateY(5px);
            border: 5px solid transparent;
            border-top-color: #444;
            opacity: 0;
            transition: opacity 0.2s, transform 0.2s;
            pointer-events: none;
            z-index: 1000;
            margin-bottom: -10px;
        }
      `}</style>
    </div>
  );
};
