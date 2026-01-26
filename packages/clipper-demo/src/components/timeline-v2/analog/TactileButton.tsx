import React from 'react';
import './theme.css';

interface TactileButtonProps {
  active: boolean;
  onClick: () => void;
  className?: string;
  children?: React.ReactNode;
}

export const TactileButton: React.FC<TactileButtonProps> = ({
  active,
  onClick,
  className = '',
  children,
}) => {
  return (
    <div
      className={`btn-tactile ${active ? 'active' : ''} ${className}`}
      onClick={onClick}
      style={{
        width: '80px',
        height: '60px',
        background: 'linear-gradient(to bottom, #2e2e30, #222)',
        border: '1px solid #000',
        borderRadius: '6px',
        boxShadow: active
          ? '0 2px 0 #111, inset 0 2px 5px rgba(0,0,0,0.5)'
          : '0 6px 0 #111, 0 10px 20px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.1)',
        cursor: 'pointer',
        position: 'relative',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        transition: 'transform 0.05s, box-shadow 0.05s',
        transform: active ? 'translateY(4px)' : 'none',
      }}
    >
      {/* Icon Wrapper to handle glow effects cleanly via children or specific icon prop later if needed */}
      {children || (
        <div
          className="play-icon"
          style={{
            width: 0,
            height: 0,
            borderTop: '10px solid transparent',
            borderBottom: '10px solid transparent',
            borderLeft: `16px solid ${active ? 'var(--indicator-active)' : '#444'}`,
            transition: 'all 0.1s',
            filter: active
              ? 'drop-shadow(0 0 8px var(--indicator-active))'
              : 'drop-shadow(0 1px 1px rgba(0,0,0,0.8))',
          }}
        />
      )}
    </div>
  );
};
