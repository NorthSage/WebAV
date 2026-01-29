import React from 'react';
import { MonitorFader } from './MonitorFader';
import { NixieDisplay } from './NixieDisplay';
import { RotaryKnob } from './RotaryKnob';
import { TactileButton } from './TactileButton';
import './theme.css';

interface ControlDeckProps {
  isPlaying: boolean;
  onTogglePlay: () => void;

  currentTime: number;
  onSeek: (time: number) => void;
  fps?: number;

  pixelsPerSecond: number;
  onZoomChange: (pps: number) => void;

  trackHeight: number;
  onTrackHeightChange: (h: number) => void;

  monitorScale: number;
  onMonitorScaleChange: (s: number) => void;
}

export const ControlDeck: React.FC<ControlDeckProps> = ({
  isPlaying,
  onTogglePlay,
  currentTime,
  onSeek,
  fps = 30,
  pixelsPerSecond,
  onZoomChange,
  trackHeight,
  onTrackHeightChange,
  monitorScale,
  onMonitorScaleChange,
}) => {
  // Time formatters
  const formatSMPTE = (t: number) => {
    const h = Math.floor(t / 3600);
    const m = Math.floor((t % 3600) / 60);
    const s = Math.floor(t % 60);
    const f = Math.floor((t % 1) * fps);
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}:${f.toString().padStart(2, '0')}`;
  };

  const formatFrames = (t: number) => {
    return Math.floor(t * fps).toString();
  };

  const parseSMPTE = (str: string) => {
    const parts = str
      .split(':')
      .map((p) => parseInt(p, 10) || 0)
      .reverse();
    let totalSeconds = 0;
    if (parts[0] !== undefined) totalSeconds += parts[0] / fps; // Frames
    if (parts[1] !== undefined) totalSeconds += parts[1]; // Seconds
    if (parts[2] !== undefined) totalSeconds += parts[2] * 60; // Minutes
    if (parts[3] !== undefined) totalSeconds += parts[3] * 3600; // Hours
    return totalSeconds;
  };

  const parseFrames = (str: string) => {
    const frames = parseInt(str, 10) || 0;
    return frames / fps;
  };

  return (
    <div
      className="control-deck"
      style={{
        height: '120px',
        background: '#151517',
        borderBottom: '1px solid #000',
        display: 'flex',
        alignItems: 'center',
        padding: '0 40px',
        justifyContent: 'space-between',
        boxShadow: 'inset 0 -1px 0 rgba(255,255,255,0.05)',
        position: 'relative',
        zIndex: 100,
        flexShrink: 0,
      }}
    >
      {/* Left Deck: Transport & Time */}
      <div
        className="deck-left"
        style={{ display: 'flex', alignItems: 'center', gap: '30px' }}
      >
        <TactileButton active={isPlaying} onClick={onTogglePlay} />

        <div
          className="time-group"
          style={{ display: 'flex', gap: '15px', alignItems: 'center' }}
        >
          <NixieDisplay
            label="SMPTE Timecode"
            tooltip="Current Time (HH:MM:SS:FF)"
            value={formatSMPTE(currentTime)}
            color="amber"
            editable
            onChange={(val) => onSeek(parseSMPTE(val))}
          />
          <NixieDisplay
            label="Abs. Frame"
            tooltip="Absolute Frame Count"
            value={formatFrames(currentTime)}
            color="cyan"
            editable
            onChange={(val) => onSeek(parseFrames(val))}
          />
        </div>
      </div>

      {/* Right Deck: Layout Controls */}
      <div
        className="deck-right"
        style={{ display: 'flex', alignItems: 'center', gap: '40px' }}
      >
        <MonitorFader value={monitorScale} onChange={onMonitorScaleChange} />

        <RotaryKnob
          label="Time<br>Base"
          tooltip="Zoom Horizontal Time Scale"
          value={pixelsPerSecond}
          min={10}
          max={300}
          color="amber"
          onChange={onZoomChange}
        />

        <RotaryKnob
          label="Track<br>Height"
          tooltip="Adjust Vertical Track Height"
          value={trackHeight}
          min={40}
          max={150}
          color="cyan"
          onChange={onTrackHeightChange}
        />
      </div>
    </div>
  );
};
