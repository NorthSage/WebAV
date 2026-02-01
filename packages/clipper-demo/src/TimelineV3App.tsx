// Timeline App V3 - Lyric Video Focus
import { AVCanvas } from '@webav/av-canvas';
import { ImgClip, MP4Clip, VisibleSprite } from '@webav/av-cliper';
import React, { useEffect, useRef, useState } from 'react';
import {
  AdvancedCompositingClip,
  MaskConfig,
} from './components/timeline-v3/AdvancedCompositingClip';
import './components/timeline-v3/analog/theme.css';
import { Asset, AssetLibrary } from './components/timeline-v3/AssetLibrary';
import { TimelineOverlayModal } from './components/timeline-v3/TimelineOverlayModal';
import { TimelineV3 } from './components/timeline-v3/TimelineV3';
import { TimelineSegment, TimelineTrack } from './components/timeline-v3/types'; // Imported from V3 types
import { generateLyricVideoProject } from './services/lyricPipeline';

// ============== ANALOG-STYLED SUB-COMPONENTS ==============

// Smart Loader Component
const SmartLoader: React.FC<{
  step: 'uploading' | 'transcribing' | 'reconciling' | 'building' | null;
}> = ({ step }) => {
  if (!step) return null;

  const steps = [
    { id: 'uploading', label: 'Uploading Audio Source...' },
    {
      id: 'transcribing',
      label: 'Analyzing Speech Patterns (FAL Scribe V2)...',
    },
    { id: 'reconciling', label: 'Syncing Text & Timing (Gemini 3 Pro)...' },
    { id: 'building', label: 'Finalizing Timeline...' },
  ];

  const currentIndex = steps.findIndex((s) => s.id === step);

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0,0,0,0.95)',
        zIndex: 3000,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        backdropFilter: 'blur(10px)',
      }}
    >
      <div
        style={{
          width: '600px',
          background: '#1a1a1a',
          border: '1px solid #333',
          borderRadius: '12px',
          padding: '40px',
          boxShadow: '0 0 50px rgba(0,0,0,0.8), inset 0 0 20px rgba(0,0,0,0.5)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <div
          style={{
            width: '80px',
            height: '80px',
            borderRadius: '50%',
            background:
              'conic-gradient(from 0deg, transparent 0%, #00ff9d 100%)',
            animation: 'spin 1s linear infinite',
            marginBottom: '30px',
            position: 'relative',
            boxShadow: '0 0 20px rgba(0, 255, 157, 0.3)',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: '4px',
              left: '4px',
              right: '4px',
              bottom: '4px',
              background: '#1a1a1a',
              borderRadius: '50%',
            }}
          />
        </div>

        <h3
          style={{
            fontFamily: "'JetBrains Mono', monospace",
            color: '#fff',
            fontSize: '18px',
            marginBottom: '10px',
            textTransform: 'uppercase',
            letterSpacing: '2px',
          }}
        >
          {steps[currentIndex]?.label}
        </h3>

        <div
          style={{
            width: '100%',
            height: '4px',
            background: '#333',
            borderRadius: '2px',
            marginTop: '20px',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${((currentIndex + 1) / steps.length) * 100}%`,
              background: 'var(--indicator-active)',
              boxShadow: '0 0 10px var(--indicator-active)',
              transition: 'width 0.5s ease-out',
            }}
          />
        </div>

        <style>{`
          @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        `}</style>
      </div>
    </div>
  );
};

// Project Setup Modal
const ProjectSetupModal: React.FC<{
  projectTitle: string;
  setProjectTitle: (t: string) => void;
  aspectRatio: number;
  setAspectRatio: (r: number) => void;
  onStart: (data?: {
    audioFile: File;
    lyrics: string;
    language: string;
  }) => void;
}> = ({
  projectTitle,
  setProjectTitle,
  aspectRatio,
  setAspectRatio,
  onStart,
}) => {
  const [mode, setMode] = useState<'standard' | 'lyric'>('standard');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [lyrics, setLyrics] = useState('');
  const [language, setLanguage] = useState('eng');

  const aspectOptions = [
    { label: '16:9 (Widescreen)', value: 16 / 9 },
    { label: '9:16 (Vertical)', value: 9 / 16 },
    { label: '1:1 (Square)', value: 1 },
    { label: '4:3 (Standard)', value: 4 / 3 },
    { label: '21:9 (Ultrawide)', value: 21 / 9 },
  ];

  const handleStart = () => {
    if (mode === 'lyric') {
      if (!audioFile || !lyrics) return;
      onStart({ audioFile, lyrics, language });
    } else {
      onStart();
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0,0,0,0.9)',
        zIndex: 2000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          background: 'var(--bg-panel)',
          padding: '40px',
          borderRadius: '8px',
          border: '1px solid #333',
          boxShadow:
            '0 50px 100px rgba(0,0,0,0.8), inset 0 1px 1px rgba(255,255,255,0.1)',
          width: '500px', // Wider implementation
          maxHeight: '90vh',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
        }}
      >
        <h2
          style={{
            fontFamily: "'JetBrains Mono', monospace",
            color: 'var(--indicator-active)',
            textShadow: '0 0 10px rgba(255, 157, 0, 0.5)',
            margin: '0',
            textAlign: 'center',
            fontSize: '18px',
            letterSpacing: '2px',
            textTransform: 'uppercase',
          }}
        >
          New Project (V3)
        </h2>

        {/* Mode Selector */}
        <div
          style={{
            display: 'flex',
            gap: '10px',
            background: '#111',
            padding: '4px',
            borderRadius: '6px',
          }}
        >
          <button
            onClick={() => setMode('standard')}
            style={{
              flex: 1,
              padding: '10px',
              background: mode === 'standard' ? '#333' : 'transparent',
              border: 'none',
              borderRadius: '4px',
              color: mode === 'standard' ? '#fff' : '#666',
              cursor: 'pointer',
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '12px',
            }}
          >
            STANDARD VIDEO
          </button>
          <button
            onClick={() => setMode('lyric')}
            style={{
              flex: 1,
              padding: '10px',
              background:
                mode === 'lyric' ? 'var(--indicator-active)' : 'transparent',
              border: 'none',
              borderRadius: '4px',
              color: mode === 'lyric' ? '#000' : '#666',
              fontWeight: 'bold',
              cursor: 'pointer',
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '12px',
            }}
          >
            LYRIC MUSIC VIDEO
          </button>
        </div>

        {/* Common: Project Title */}
        <div>
          <label
            style={{
              display: 'block',
              fontSize: '10px',
              color: '#888',
              marginBottom: '8px',
              fontFamily: "'JetBrains Mono'",
            }}
          >
            PROJECT TITLE
          </label>
          <input
            type="text"
            value={projectTitle}
            onChange={(e) => setProjectTitle(e.target.value)}
            style={{
              width: '100%',
              padding: '12px',
              background: '#080808',
              border: '1px solid #333',
              borderRadius: '4px',
              color: '#fff',
              fontFamily: "'JetBrains Mono'",
              outline: 'none',
            }}
          />
        </div>

        {/* Lyric Mode Inputs */}
        {mode === 'lyric' && (
          <>
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '10px',
                  color: '#888',
                  marginBottom: '8px',
                  fontFamily: "'JetBrains Mono'",
                }}
              >
                AUDIO SOURCE (MP3/WAV)
              </label>
              <div
                style={{
                  border: '2px dashed #444',
                  borderRadius: '6px',
                  padding: '20px',
                  textAlign: 'center',
                  background: audioFile
                    ? 'rgba(0, 255, 157, 0.1)'
                    : 'transparent',
                  borderColor: audioFile ? 'var(--indicator-active)' : '#444',
                  cursor: 'pointer',
                }}
                onClick={() => document.getElementById('audio-upload')?.click()}
              >
                <input
                  id="audio-upload"
                  type="file"
                  accept="audio/*"
                  style={{ display: 'none' }}
                  onChange={(e) =>
                    e.target.files && setAudioFile(e.target.files[0])
                  }
                />
                <div
                  style={{
                    color: audioFile ? '#fff' : '#666',
                    fontSize: '12px',
                  }}
                >
                  {audioFile ? audioFile.name : 'Click to Upload Audio'}
                </div>
              </div>
            </div>

            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '10px',
                  color: '#888',
                  marginBottom: '8px',
                  fontFamily: "'JetBrains Mono'",
                }}
              >
                RAW LYRICS
              </label>
              <textarea
                value={lyrics}
                onChange={(e) => setLyrics(e.target.value)}
                placeholder="Paste your lyrics here..."
                style={{
                  width: '100%',
                  height: '150px',
                  background: '#080808',
                  border: '1px solid #333',
                  borderRadius: '4px',
                  color: '#ccc',
                  padding: '12px',
                  fontFamily: 'Inter, sans-serif',
                  fontSize: '13px',
                  resize: 'none',
                  outline: 'none',
                }}
              />
            </div>

            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '10px',
                  color: '#888',
                  marginBottom: '8px',
                  fontFamily: "'JetBrains Mono'",
                }}
              >
                LANGUAGE
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px',
                  background: '#080808',
                  border: '1px solid #333',
                  color: '#fff',
                  borderRadius: '4px',
                }}
              >
                <option value="eng">English</option>
                <option value="spa">Spanish</option>
                <option value="fra">French</option>
                <option value="deu">German</option>
                <option value="jpn">Japanese</option>
              </select>
            </div>
          </>
        )}

        {/* Aspect Ratio (Only show in Standard or kept generic) */}
        <div>
          <label
            style={{
              display: 'block',
              fontSize: '10px',
              color: '#888',
              marginBottom: '8px',
              fontFamily: "'JetBrains Mono'",
            }}
          >
            MONITOR ASPECT RATIO
          </label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {aspectOptions.map((opt) => (
              <button
                key={opt.label}
                onClick={() => setAspectRatio(opt.value)}
                style={{
                  padding: '8px 12px',
                  background: aspectRatio === opt.value ? '#333' : '#151517',
                  border: `1px solid ${aspectRatio === opt.value ? 'var(--indicator-layout)' : '#333'}`,
                  borderRadius: '4px',
                  color:
                    aspectRatio === opt.value
                      ? 'var(--indicator-layout)'
                      : '#888',
                  fontSize: '10px',
                  cursor: 'pointer',
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Start Button */}
        <button
          onClick={handleStart}
          disabled={mode === 'lyric' && (!audioFile || !lyrics)}
          style={{
            width: '100%',
            padding: '14px',
            background: 'linear-gradient(to bottom, #2e2e30, #222)',
            border: '1px solid #000',
            borderRadius: '6px',
            color: 'var(--indicator-video)',
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: '12px',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '2px',
            cursor:
              mode === 'lyric' && (!audioFile || !lyrics)
                ? 'not-allowed'
                : 'pointer',
            opacity: mode === 'lyric' && (!audioFile || !lyrics) ? 0.5 : 1,
            boxShadow: '0 6px 0 #111',
            marginTop: '10px',
          }}
        >
          {mode === 'lyric' ? 'Generate Lyric Video' : 'Create Project'}
        </button>
      </div>
    </div>
  );
};

// Collapsible Sidebar
const Sidebar: React.FC<{
  collapsed: boolean;
  onToggle: () => void;
  onDragStart: (asset: Asset | null) => void;
  onExport: () => void;
  isExporting: boolean;
}> = ({ collapsed, onToggle, onDragStart, onExport, isExporting }) => {
  return (
    <div
      style={{
        width: collapsed ? '50px' : '240px',
        background: '#111',
        borderRight: '1px solid #222',
        display: 'flex',
        flexDirection: 'column',
        transition: 'width 0.2s ease-out',
        overflow: 'hidden',
        flexShrink: 0,
        zIndex: 50,
        boxShadow: '5px 0 15px rgba(0,0,0,0.5)',
      }}
    >
      {/* Toggle Button */}
      <div
        onClick={onToggle}
        style={{
          height: '40px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'flex-end',
          padding: collapsed ? 0 : '0 15px',
          borderBottom: '1px solid #222',
          cursor: 'pointer',
          color: '#666',
          transition: 'all 0.2s',
        }}
      >
        {collapsed ? '▸' : '◂ Collapse'}
      </div>

      {/* Content */}
      {!collapsed && (
        <>
          {/* Menu Items */}
          <div style={{ padding: '15px' }}>
            <div
              style={{
                fontSize: '10px',
                fontWeight: 700,
                textTransform: 'uppercase',
                color: '#555',
                letterSpacing: '1px',
                marginBottom: '10px',
                fontFamily: "'JetBrains Mono', monospace",
              }}
            >
              Actions
            </div>
            <button
              onClick={onExport}
              disabled={isExporting}
              style={{
                width: '100%',
                padding: '10px',
                background: isExporting
                  ? '#222'
                  : 'linear-gradient(to bottom, #2e2e30, #222)',
                border: '1px solid #333',
                borderRadius: '4px',
                color: isExporting ? '#555' : 'var(--indicator-video)',
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: '11px',
                cursor: isExporting ? 'not-allowed' : 'pointer',
                textShadow: isExporting
                  ? 'none'
                  : '0 0 5px rgba(0, 255, 157, 0.3)',
              }}
            >
              {isExporting ? 'Exporting...' : '⬇ Export MP4'}
            </button>
          </div>

          {/* Assets Section */}
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                padding: '15px',
                borderTop: '1px solid #222',
                fontSize: '10px',
                fontWeight: 700,
                textTransform: 'uppercase',
                color: '#555',
                letterSpacing: '1px',
                fontFamily: "'JetBrains Mono', monospace",
              }}
            >
              Assets
            </div>
            <div style={{ flex: 1, overflow: 'auto', padding: '0 15px 15px' }}>
              <AssetLibrary onDragStart={onDragStart} />
            </div>
          </div>
        </>
      )}
    </div>
  );
};

// ============== MAIN APP ==============

export default function TimelineV3App() {
  // Project Setup State
  const [showProjectSetup, setShowProjectSetup] = useState(true);
  const [projectTitle, setProjectTitle] = useState('Untitled Project');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Loader State
  const [loaderStep, setLoaderStep] = useState<
    'uploading' | 'transcribing' | 'reconciling' | 'building' | null
  >(null);

  const [draggedAsset, setDraggedAsset] = useState<Asset | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [selectionTime, setSelectionTime] = useState(0);
  const [aspectRatio, setAspectRatio] = useState(16 / 9);

  // Analog State
  const [pixelsPerSecond, setPixelsPerSecond] = useState(100);
  const [trackHeight, setTrackHeight] = useState(80);
  const [monitorScale, setMonitorScale] = useState(100);

  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    segmentId: string;
  } | null>(null);
  const [tracks, setTracks] = useState<TimelineTrack[]>([
    { id: 'v1', type: 'video', name: 'Background Video', segments: [] },
    { id: 'a1', type: 'audio', name: 'Main Audio', segments: [] },
  ]);

  const [selectedSegmentId, setSelectedSegmentId] = useState<string | null>(
    null,
  );
  const selectedSegment = tracks
    .flatMap((t) => t.segments)
    .find((s) => s.id === selectedSegmentId);

  const [segmentMeta, setSegmentMeta] = useState<{
    width: number;
    height: number;
    duration: number;
    fps?: number;
  } | null>(null);

  // Overlay Modal State (for Add Effects)
  const [overlayModalAsset, setOverlayModalAsset] = useState<Asset | null>(
    null,
  );
  const [overlayTargetSegmentId, setOverlayTargetSegmentId] = useState<
    string | null
  >(null);

  // WebAV Ref
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const avCanvasRef = useRef<AVCanvas | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Robust Sync Map: SegmentID -> Sprite
  const spriteMap = useRef<Map<string, VisibleSprite>>(new Map());

  // Helper: Get fixed canvas dimensions based on project aspect ratio
  const getCanvasDimensions = () => {
    let baseWidth = 1920;
    let baseHeight = Math.round(baseWidth / aspectRatio);
    if (aspectRatio < 1) {
      baseHeight = 1920;
      baseWidth = Math.round(baseHeight * aspectRatio);
    }
    return {
      width: Math.floor(baseWidth / 2) * 2,
      height: Math.floor(baseHeight / 2) * 2,
    };
  };

  // Canvas container style: Constrain to aspect ratio within available space
  // Canvas container style: Constrain to aspect ratio within available space
  // We prioritize height constraint (height: 100%) because the editor viewport
  // is typically landscape/widescreen (bounded vertically by timeline/header).
  const getCanvasContainerStyle = (): React.CSSProperties => {
    return {
      aspectRatio: `${aspectRatio}`,
      maxWidth: '100%',
      maxHeight: '100%',
      width: 'auto',
      height: '100%',
      transform: `scale(${monitorScale / 100})`,
      transformOrigin: 'center center',
      transition: 'transform 0.1s ease-out',
    };
  };

  // Context menu helpers
  const closeContextMenu = () => setContextMenu(null);

  const deleteSegment = () => {
    if (!contextMenu) return;
    setTracks((prev) =>
      prev.map((t) => ({
        ...t,
        segments: t.segments.filter((s) => s.id !== contextMenu.segmentId),
      })),
    );
    closeContextMenu();
  };

  const handleSetVolume = () => {
    if (!contextMenu) return;
    const volStr = prompt('Enter volume (0.0 to 1.0, e.g. 0.5 for 50%)', '1.0');
    if (volStr !== null) {
      const vol = parseFloat(volStr);
      if (!isNaN(vol)) {
        const seg = tracks
          .flatMap((t) => t.segments)
          .find((s) => s.id === contextMenu.segmentId);
        if (seg) {
          handleUpdateSegment({
            ...seg,
            volume: Math.max(0, Math.min(2, vol)),
          });
        }
      }
    }
    closeContextMenu();
  };

  const splitSegment = () => {
    if (!contextMenu) return;
    const { segmentId } = contextMenu;

    let segment: TimelineSegment | undefined;
    let trackId: string | undefined;

    for (const t of tracks) {
      const s = t.segments.find((sg) => sg.id === segmentId);
      if (s) {
        segment = s;
        trackId = t.id;
        break;
      }
    }

    if (!segment || !trackId) return;

    // Use selectionTime if available, otherwise use currentTime
    const splitTime = selectionTime ?? currentTime;

    if (
      splitTime > segment.start &&
      splitTime < segment.start + segment.duration
    ) {
      const splitPoint = splitTime - segment.start;

      const firstHalf: TimelineSegment = {
        ...segment,
        duration: splitPoint,
      };

      const secondHalf: TimelineSegment = {
        ...segment,
        id: Math.random().toString(36).substr(2, 9),
        start: splitTime,
        duration: segment.duration - splitPoint,
        assetStart: segment.assetStart + splitPoint,
      };

      setTracks((prev) =>
        prev.map((track) => {
          if (track.id === trackId) {
            const idx = track.segments.findIndex((s) => s.id === segment!.id);
            const newSegs = [...track.segments];
            newSegs.splice(idx, 1, firstHalf, secondHalf);
            return { ...track, segments: newSegs };
          }
          return track;
        }),
      );
    }
    closeContextMenu();
  };

  const detachAudio = () => {
    if (!contextMenu) return;
    const { segmentId } = contextMenu;
    let segment: TimelineSegment | undefined;
    for (const t of tracks) {
      const s = t.segments.find((sg) => sg.id === segmentId);
      if (s) {
        segment = s;
        break;
      }
    }

    if (segment) {
      const audioTrack = tracks.find((t) => t.type === 'audio');
      if (audioTrack) {
        const audioSeg: TimelineSegment = {
          ...segment,
          id: Math.random().toString(36).substr(2, 9),
          trackId: audioTrack.id,
          asset: { ...segment.asset, type: 'audio' },
        };
        setTracks((prev) =>
          prev.map((track) => {
            if (track.id === audioTrack.id) {
              return { ...track, segments: [...track.segments, audioSeg] };
            }
            return track;
          }),
        );
      }
    }
    closeContextMenu();
  };

  // Overlay Effect Handlers
  const handleAddEffect = () => {
    if (!contextMenu) return;
    const { segmentId } = contextMenu;
    const seg = tracks
      .flatMap((t) => t.segments)
      .find((s) => s.id === segmentId);
    if (seg && seg.asset.type === 'video') {
      setOverlayTargetSegmentId(segmentId);
      setOverlayModalAsset(seg.asset);
    } else {
      alert('Effects can only be added to video segments.');
    }
    closeContextMenu();
  };

  const handleEffectDone = (data: {
    maskUrl: string;
    overlayCode: string;
    config: any;
  }) => {
    const targetSeg = tracks
      .flatMap((t) => t.segments)
      .find((s) => s.id === overlayTargetSegmentId);

    if (!targetSeg) {
      console.error('Target segment not found for effect');
      setOverlayModalAsset(null);
      setOverlayTargetSegmentId(null);
      return;
    }

    // Create a unique group ID to link all layers together
    const groupId = `group_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    const mode = data.config?.mode || 'BEHIND_SUBJECT';

    setTracks((prev) => {
      const tracksCopy = [...prev];

      // Get the source track index for updating the original segment
      const sourceTrackIndex = tracksCopy.findIndex(
        (t) => t.id === targetSeg.trackId,
      );

      // Mode-specific layer creation
      // BEHIND_SUBJECT: Video(bottom) → Text Overlay(middle) → Mask Foreground(top)
      // INSIDE modes: Video(bottom) → Composited Effect(top) [single layer with text+mask]

      if (mode === 'BEHIND_SUBJECT') {
        // --- BEHIND SUBJECT MODE ---
        // Layer Order (bottom to top):
        // 1. Original Video (stays in place)
        // 2. Text Overlay (rendered behind subject)
        // 3. Mask Foreground (subject extracted from original to appear in front)

        // Find or create Mask Foreground Track (TOP layer - subject in front)
        let maskFgTrackIndex = tracksCopy.findIndex(
          (t) => t.name === 'Subject Foreground',
        );
        if (maskFgTrackIndex === -1) {
          const newTrack: TimelineTrack = {
            id: 'subject_fg_' + Math.random().toString(36).substr(2, 5),
            type: 'video',
            name: 'Subject Foreground',
            segments: [],
          };
          tracksCopy.unshift(newTrack);
          maskFgTrackIndex = 0;
        }

        // Find or create Text Overlay Track (MIDDLE layer)
        let textTrackIndex = tracksCopy.findIndex(
          (t) => t.name === 'Text Overlay',
        );
        if (textTrackIndex === -1) {
          const newTrack: TimelineTrack = {
            id: 'text_overlay_' + Math.random().toString(36).substr(2, 5),
            type: 'video',
            name: 'Text Overlay',
            segments: [],
          };
          // Insert after Subject Foreground (so it's BELOW it)
          const insertPos = maskFgTrackIndex + 1;
          tracksCopy.splice(insertPos, 0, newTrack);
          textTrackIndex = insertPos;
          // Re-find indices since we inserted
          maskFgTrackIndex = tracksCopy.findIndex(
            (t) => t.name === 'Subject Foreground',
          );
        }

        // Create Subject Foreground segment (TOP - masked subject)
        const maskFgSegment: TimelineSegment = {
          id: 'subject_fg_' + Math.random().toString(36).substr(2, 9),
          assetId: targetSeg.assetId,
          asset: { ...targetSeg.asset },
          start: targetSeg.start,
          duration: targetSeg.duration,
          assetStart: targetSeg.assetStart,
          trackId: tracksCopy[maskFgTrackIndex].id,
          groupId: groupId,
          customData: {
            layerType: 'maskForeground',
            maskUrl: data.maskUrl,
            config: data.config,
          },
          scale: targetSeg.scale || 1,
          x: targetSeg.x || 0,
          y: targetSeg.y || 0,
        };

        // Create Text Overlay segment (MIDDLE - text behind subject)
        const textSegment: TimelineSegment = {
          id: 'text_overlay_' + Math.random().toString(36).substr(2, 9),
          assetId: targetSeg.assetId,
          asset: { ...targetSeg.asset },
          start: targetSeg.start,
          duration: targetSeg.duration,
          assetStart: targetSeg.assetStart,
          trackId: tracksCopy[textTrackIndex].id,
          groupId: groupId,
          customData: {
            layerType: 'textOverlay',
            maskUrl: data.maskUrl, // CRITICAL: AdvancedCompositingClip needs maskUrl
            overlayCode: data.overlayCode,
            config: data.config,
          },
          scale: targetSeg.scale || 1,
          x: targetSeg.x || 0,
          y: targetSeg.y || 0,
        };

        // Add segments to their tracks
        tracksCopy[maskFgTrackIndex] = {
          ...tracksCopy[maskFgTrackIndex],
          segments: [...tracksCopy[maskFgTrackIndex].segments, maskFgSegment],
        };

        tracksCopy[textTrackIndex] = {
          ...tracksCopy[textTrackIndex],
          segments: [...tracksCopy[textTrackIndex].segments, textSegment],
        };

        console.log('BEHIND_SUBJECT layers created:', {
          groupId,
          mode,
          layers: [
            {
              position: 'TOP',
              type: 'maskForeground',
              id: maskFgSegment.id,
              track: 'Subject Foreground',
            },
            {
              position: 'MIDDLE',
              type: 'textOverlay',
              id: textSegment.id,
              track: 'Text Overlay',
            },
            { position: 'BOTTOM', type: 'originalVideo', id: targetSeg.id },
          ],
        });
      } else {
        // --- INSIDE SUBJECT / INSIDE AUTOFIT MODE ---
        // Layer Order (bottom to top):
        // 1. Original Video (stays in place)
        // 2. Composited Effect (text masked to appear inside subject)

        // Find or create Composited Effect Track
        let compositedTrackIndex = tracksCopy.findIndex(
          (t) => t.name === 'Composited Effect',
        );
        if (compositedTrackIndex === -1) {
          const newTrack: TimelineTrack = {
            id: 'composited_' + Math.random().toString(36).substr(2, 5),
            type: 'video',
            name: 'Composited Effect',
            segments: [],
          };
          tracksCopy.unshift(newTrack);
          compositedTrackIndex = 0;
        }

        // Create Composited Effect segment (contains both text and mask data)
        const compositedSegment: TimelineSegment = {
          id: 'composited_' + Math.random().toString(36).substr(2, 9),
          assetId: targetSeg.assetId,
          asset: { ...targetSeg.asset },
          start: targetSeg.start,
          duration: targetSeg.duration,
          assetStart: targetSeg.assetStart,
          trackId: tracksCopy[compositedTrackIndex].id,
          groupId: groupId,
          customData: {
            layerType: 'combined',
            maskUrl: data.maskUrl,
            overlayCode: data.overlayCode,
            config: data.config,
          },
          scale: targetSeg.scale || 1,
          x: targetSeg.x || 0,
          y: targetSeg.y || 0,
        };

        tracksCopy[compositedTrackIndex] = {
          ...tracksCopy[compositedTrackIndex],
          segments: [
            ...tracksCopy[compositedTrackIndex].segments,
            compositedSegment,
          ],
        };

        console.log('INSIDE mode layers created:', {
          groupId,
          mode,
          layers: [
            {
              position: 'TOP',
              type: 'combined',
              id: compositedSegment.id,
              track: 'Composited Effect',
            },
            { position: 'BOTTOM', type: 'originalVideo', id: targetSeg.id },
          ],
        });
      }

      // Update the source segment with the group ID (for all modes)
      if (sourceTrackIndex !== -1) {
        const sourceTrack = tracksCopy[sourceTrackIndex];
        tracksCopy[sourceTrackIndex] = {
          ...sourceTrack,
          segments: sourceTrack.segments.map((s) =>
            s.id === targetSeg.id
              ? {
                  ...s,
                  groupId: groupId,
                  customData: { ...s.customData, layerType: 'originalVideo' },
                }
              : s,
          ),
        };
      }

      return tracksCopy;
    });

    setOverlayModalAsset(null);
    setOverlayTargetSegmentId(null);
  };

  // Init WebAV - Re-runs if aspect changes
  useEffect(() => {
    if (showProjectSetup) return; // Don't init until project starts

    // Use setTimeout to ensure DOM has painted and has actual dimensions
    const timeoutId = setTimeout(() => {
      if (canvasContainerRef.current) {
        if (avCanvasRef.current) {
          avCanvasRef.current.destroy();
        }

        const rawWidth = canvasContainerRef.current.clientWidth;
        const rawHeight = canvasContainerRef.current.clientHeight;

        // Ensure we have valid dimensions
        if (rawWidth === 0 || rawHeight === 0) {
          console.warn('Canvas container has 0 dimensions, retrying...');
          return;
        }

        // CRITICAL: Use fixed resolution based on project aspect ratio
        // This ensures video clips are fitted to the project's canvas, not the other way around
        let baseWidth = 1920;
        let baseHeight = Math.round(baseWidth / aspectRatio);

        // For vertical formats (9:16, etc), swap to use height as base
        if (aspectRatio < 1) {
          baseHeight = 1920;
          baseWidth = Math.round(baseHeight * aspectRatio);
        }

        // Ensure even dimensions (required by some video codecs)
        const width = Math.floor(baseWidth / 2) * 2;
        const height = Math.floor(baseHeight / 2) * 2;

        avCanvasRef.current = new AVCanvas(canvasContainerRef.current, {
          width: width,
          height: height,
          bgColor: '#000',
        });
        console.log(
          'WebAV Canvas Initialized with project aspect ratio:',
          aspectRatio,
          '->',
          width,
          'x',
          height,
        );

        avCanvasRef.current.on('timeupdate', (time) => {
          setCurrentTime(time / 1e6);
        });

        spriteMap.current.clear();
        syncWebAV();
      }
    }, 50); // Small delay to ensure layout is complete

    return () => {
      clearTimeout(timeoutId);
      avCanvasRef.current?.destroy();
      avCanvasRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aspectRatio, showProjectSetup]);

  // Sync Engine
  useEffect(() => {
    syncWebAV();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tracks]);

  // Meta update
  useEffect(() => {
    if (selectedSegment) {
      const sprite = spriteMap.current.get(selectedSegment.id);
      if (sprite && (sprite as any).clip?.meta) {
        const m = (sprite as any).clip.meta;
        setSegmentMeta({
          width: m.width,
          height: m.height,
          duration: m.duration / 1e6,
          fps: 30,
        });
      } else if (selectedSegment.asset.type === 'video') {
        setSegmentMeta(null);
      }
    } else {
      setSegmentMeta(null);
    }
  }, [selectedSegment, tracks]);

  const syncWebAV = async () => {
    if (!avCanvasRef.current) return;
    if (tracks.length === 0) return;

    try {
      const activeIds = new Set(
        tracks.flatMap((t) => t.segments).map((s) => s.id),
      );

      for (const track of tracks) {
        for (const seg of track.segments) {
          let sprite = spriteMap.current.get(seg.id);

          if (!sprite) {
            await createSpriteForSegment(seg);
          } else {
            const currentVolume = seg.volume !== undefined ? seg.volume : 1;
            const spriteVolume = (sprite as any)._volume ?? 1;

            if (Math.abs(currentVolume - spriteVolume) > 0.01) {
              avCanvasRef.current.removeSprite(sprite);
              spriteMap.current.delete(seg.id);
              await createSpriteForSegment(seg);
              continue;
            }

            sprite.time.offset = seg.start * 1e6;
            sprite.time.duration = seg.duration * 1e6;

            if (seg.trackId.startsWith('v') || seg.trackId.startsWith('l')) {
              let videoW = seg.asset.width || 1280;
              let videoH = seg.asset.height || 720;

              if (seg.lyricData) {
                videoW = 1920;
                videoH = 200;
              }

              // Use fixed canvas dimensions based on project aspect ratio
              const canvasDims = getCanvasDimensions();
              const canvasW = canvasDims.width;
              const canvasH = canvasDims.height;

              const scaleX = canvasW / videoW;
              const scaleY = canvasH / videoH;
              let fitScale = Math.min(scaleX, scaleY);

              let forceBottom = false;
              if (seg.lyricData) {
                fitScale = canvasW / videoW;
                forceBottom = true;
              }

              const fittedW = videoW * fitScale;
              const fittedH = videoH * fitScale;

              const offsetX = (canvasW - fittedW) / 2;
              let offsetY = (canvasH - fittedH) / 2;

              if (forceBottom) {
                offsetY = canvasH - fittedH - 40;
              }

              if (sprite.rect) {
                sprite.rect.x = offsetX + (seg.x || 0);
                sprite.rect.y = offsetY + (seg.y || 0);
                sprite.rect.w = fittedW * (seg.scale || 1);
                sprite.rect.h = fittedH * (seg.scale || 1);
              }
            }
          }
        }
      }

      for (const [id, sprite] of spriteMap.current.entries()) {
        if (!activeIds.has(id)) {
          avCanvasRef.current.removeSprite(sprite);
          spriteMap.current.delete(id);
        }
      }

      // CRITICAL: After syncing sprites, preview the current frame to show video content
      // Without this, the canvas remains black until play() is called
      if (typeof avCanvasRef.current.previewFrame === 'function') {
        avCanvasRef.current.previewFrame(currentTime * 1e6);
      }
    } catch (e) {
      console.error('syncWebAV failed', e);
    }
  };

  const createSpriteForSegment = async (seg: TimelineSegment) => {
    if (!avCanvasRef.current) return;

    try {
      const canvasDims = getCanvasDimensions();
      const canvasW = canvasDims.width;
      const canvasH = canvasDims.height;

      // Get layer type from customData
      const layerType = seg.customData?.layerType;

      // Skip maskForeground layers for BEHIND_SUBJECT mode - they are handled by the AdvancedCompositingClip
      // The sandwich architecture uses: Background Video -> Text (with mask cutout) -> Subject Foreground
      // Since AdvancedCompositingClip already handles the mask application, we skip duplicate sprites
      if (layerType === 'maskForeground') {
        console.log(
          `[TimelineV3] Skipping maskForeground layer: ${seg.id} - handled by compositing`,
        );
        return;
      }

      // ============================================================
      // EFFECT LAYERS: textOverlay, combined (uses AdvancedCompositingClip)
      // ============================================================
      if (layerType === 'textOverlay' || layerType === 'combined') {
        const customData = seg.customData;
        if (!customData?.maskUrl) {
          console.warn(`[TimelineV3] Effect layer ${seg.id} missing maskUrl`);
          return;
        }

        // Get the overlay code - for textOverlay it's in overlayCode, for combined all data is present
        const overlayCode = customData.overlayCode || '';
        const config = (customData.config as MaskConfig) || {
          mode: 'BEHIND_SUBJECT',
          expansion: 10,
          density: 0.5,
          perspectiveX: 0,
          perspectiveY: 0,
          curvature: 0,
          debugMode: false,
        };

        try {
          // Load the mask video
          const maskResp = await fetch(customData.maskUrl);
          if (!maskResp.ok)
            throw new Error(`Mask fetch failed: ${customData.maskUrl}`);
          const maskBlob = await maskResp.blob();
          const maskClip = new MP4Clip(maskBlob.stream());
          await maskClip.ready;

          // Create the AdvancedCompositingClip
          const compClip = new AdvancedCompositingClip(
            maskClip,
            overlayCode,
            config,
            seg.duration, // Duration in seconds
            seg.asset.width || canvasW,
            seg.asset.height || canvasH,
          );
          await compClip.ready;

          // Create sprite from composited clip
          const sprite = new VisibleSprite(compClip as any);
          sprite.time.offset = seg.start * 1e6;
          sprite.time.duration = seg.duration * 1e6;
          sprite.zIndex = 10; // Effects go above background video

          // Size to fill canvas properly
          const videoW = seg.asset.width || canvasW;
          const videoH = seg.asset.height || canvasH;
          const scaleX = canvasW / videoW;
          const scaleY = canvasH / videoH;
          const fitScale = Math.min(scaleX, scaleY);

          const fittedW = videoW * fitScale;
          const fittedH = videoH * fitScale;
          const offsetX = (canvasW - fittedW) / 2;
          const offsetY = (canvasH - fittedH) / 2;

          if (sprite.rect) {
            sprite.rect.x = offsetX;
            sprite.rect.y = offsetY;
            sprite.rect.w = fittedW;
            sprite.rect.h = fittedH;
          }

          await avCanvasRef.current.addSprite(sprite);
          spriteMap.current.set(seg.id, sprite);
          console.log(
            `[TimelineV3] Effect Sprite Added: ${seg.id} (Layer: ${layerType}, Mode: ${config.mode})`,
          );
          return;
        } catch (e) {
          console.error(
            `[TimelineV3] Error creating effect sprite for ${seg.id}:`,
            e,
          );
          return;
        }
      }

      // ============================================================
      // STANDARD CLIPS: originalVideo, regular segments, lyrics
      // ============================================================
      let clip: MP4Clip | ImgClip | undefined;

      if (seg.lyricData) {
        console.log('Generating Lyric Sprite for:', seg.lyricData.text);
        // Dynamic Lyric Image
        const canvas = document.createElement('canvas');
        canvas.width = 1920;
        canvas.height = 200;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, 1920, 200);
          // Semi-transparent background for visibility check
          ctx.fillStyle = 'rgba(0,0,0,0.5)';
          ctx.fillRect(0, 0, 1920, 200);

          ctx.fillStyle = 'rgba(255, 255, 255, 1)';
          ctx.font = 'bold 80px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.shadowColor = 'rgba(0,0,0,0.8)';
          ctx.shadowBlur = 8;
          ctx.fillText(seg.lyricData.text, 1920 / 2, 200 / 2);
          ctx.strokeStyle = 'black';
          ctx.lineWidth = 2;
          ctx.strokeText(seg.lyricData.text, 1920 / 2, 200 / 2);
        }
        const bmp = await createImageBitmap(canvas);
        clip = new ImgClip(bmp);
      } else if (seg.asset.file) {
        if (seg.asset.type === 'video') {
          const opts = {
            audio: { volume: seg.volume !== undefined ? seg.volume : 1 },
          };
          clip = new MP4Clip(seg.asset.file.stream(), opts);
        } else if (seg.asset.type === 'image') {
          const bmp = await createImageBitmap(seg.asset.file);
          clip = new ImgClip(bmp);
        }
      } else if (seg.asset.url) {
        if (seg.asset.type === 'video') {
          const resp = await fetch(seg.asset.url);
          if (!resp.ok) throw new Error('Fetch failed');
          const blob = await resp.blob();
          const opts = {
            audio: { volume: seg.volume !== undefined ? seg.volume : 1 },
          };
          clip = new MP4Clip(blob.stream(), opts);
        } else if (seg.asset.type === 'image') {
          const resp = await fetch(seg.asset.url);
          const blob = await resp.blob();
          const bmp = await createImageBitmap(blob);
          clip = new ImgClip(bmp);
        } else if (seg.asset.type === 'audio') {
          const resp = await fetch(seg.asset.url);
          const blob = await resp.blob();
          clip = new MP4Clip(blob.stream(), {
            audio: { volume: seg.volume || 1 },
          });
        }
      }

      if (!clip) return;
      await clip.ready;

      let activeClip = clip;
      const startMicro = seg.assetStart * 1e6;

      if (startMicro > 0) {
        try {
          const splitRes = await activeClip.split(startMicro);
          activeClip = splitRes[1];
        } catch (e) {
          console.warn('Split failed', e);
        }
      }

      const sprite = new VisibleSprite(activeClip);
      sprite.time.offset = seg.start * 1e6;
      sprite.time.duration = seg.duration * 1e6;
      (sprite as any)._volume = seg.volume !== undefined ? seg.volume : 1;

      // Z-Index handling based on layer type and track
      if (seg.trackId.startsWith('l')) {
        sprite.zIndex = 100; // Lyrics on top
      } else if (layerType === 'originalVideo') {
        sprite.zIndex = 0; // Background video at bottom
      } else {
        sprite.zIndex = 5; // Default for other video tracks
      }

      const isVisualTrack =
        seg.trackId.startsWith('v') ||
        seg.trackId.startsWith('fx_') ||
        seg.trackId.startsWith('l') ||
        seg.trackId.startsWith('subject_fg') ||
        seg.trackId.startsWith('text_overlay') ||
        seg.trackId.startsWith('composited');

      if (isVisualTrack) {
        let videoW = seg.asset.width || 1280;
        let videoH = seg.asset.height || 720;

        if (seg.lyricData) {
          videoW = 1920;
          videoH = 200;
        }

        const scaleX = canvasW / videoW;
        const scaleY = canvasH / videoH;
        let fitScale = Math.min(scaleX, scaleY);

        let forceBottom = false;
        if (seg.lyricData) {
          fitScale = canvasW / videoW;
          forceBottom = true;
        }

        const fittedW = videoW * fitScale;
        const fittedH = videoH * fitScale;

        const offsetX = (canvasW - fittedW) / 2;
        let offsetY = (canvasH - fittedH) / 2;

        if (forceBottom) {
          offsetY = canvasH - fittedH - 40;
        }

        if (sprite.rect) {
          sprite.rect.x = offsetX + (seg.x || 0);
          sprite.rect.y = offsetY + (seg.y || 0);
          sprite.rect.w = fittedW * (seg.scale || 1);
          sprite.rect.h = fittedH * (seg.scale || 1);
        }
      }

      // Always add sprite to canvas
      await avCanvasRef.current.addSprite(sprite);
      spriteMap.current.set(seg.id, sprite);
      console.log(
        `[TimelineV3] Sprite Added: ${seg.id} (Track: ${seg.trackId}, LayerType: ${layerType || 'none'})`,
      );
    } catch (e) {
      console.error('Error creating sprite', e);
    }
  };

  const handleDropAsset = (trackId: string, time: number) => {
    if (!draggedAsset) return;
    setTracks((prev) =>
      prev.map((track) => {
        if (track.id === trackId) {
          // Simple snap logic for now
          const newSegment: TimelineSegment = {
            id: Math.random().toString(36).substr(2, 9),
            assetId: draggedAsset.id,
            asset: draggedAsset,
            start: time,
            duration: draggedAsset.duration || 5,
            assetStart: 0,
            trackId: track.id,
            scale: 1,
            x: 0,
            y: 0,
          };
          return { ...track, segments: [...track.segments, newSegment] };
        }
        return track;
      }),
    );
  };

  const handleMoveSegment = (
    segmentId: string,
    newTrackId: string,
    newStart: number,
  ) => {
    setTracks((prev) => {
      // Find segment
      let segment: TimelineSegment | undefined;
      for (const t of prev) {
        segment = t.segments.find((s) => s.id === segmentId);
        if (segment) break;
      }
      if (!segment) return prev;

      // Remove from old
      const without = prev.map((t) => ({
        ...t,
        segments: t.segments.filter((s) => s.id !== segmentId),
      }));

      // Add to new (simplified for V3 initial)
      return without.map((t) => {
        if (t.id === newTrackId && segment) {
          return {
            ...t,
            segments: [
              ...t.segments,
              { ...segment, start: Math.max(0, newStart), trackId: newTrackId },
            ],
          };
        }
        return t;
      });
    });
  };

  const handleUpdateSegment = (updated: TimelineSegment) => {
    setTracks((prev) =>
      prev.map((t) => ({
        ...t,
        segments: t.segments.map((s) => (s.id === updated.id ? updated : s)),
      })),
    );
  };

  const handleContextMenu = (e: React.MouseEvent, segmentId: string) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, segmentId });
  };

  const handleExport = async () => {
    if (!avCanvasRef.current) return;
    setIsExporting(true);
    try {
      const combinator = await avCanvasRef.current.createCombinator();
      const stream = combinator.output();
      const response = new Response(stream);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${projectTitle.replace(/\s+/g, '_')}_V3.mp4`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      alert('Error exporting');
    }
    setIsExporting(false);
  };

  const handleTogglePlay = () => {
    if (!avCanvasRef.current) return;
    if (isPlaying) {
      avCanvasRef.current.pause();
    } else {
      // Start from selection time if set, otherwise from current time
      const startTime = selectionTime ?? currentTime;
      avCanvasRef.current.play({ start: startTime * 1e6 });
    }
    setIsPlaying(!isPlaying);
  };

  const handleSelectTime = (t: number) => {
    setSelectionTime(t);
  };

  const handleAddTrack = (type: 'video' | 'audio' | 'text') => {
    const count = tracks.filter((t) => t.type === type).length + 1;
    const typeLabel = type.charAt(0).toUpperCase() + type.slice(1);
    const newTrack: TimelineTrack = {
      id: `${type[0]}${Date.now()}`,
      type,
      name: `${typeLabel} ${count}`,
      segments: [],
    };
    setTracks((prev) => [...prev, newTrack]);
  };

  return (
    <div
      style={{
        width: '100vw',
        height: '100vh',
        background: '#0a0a0a',
        color: '#fff',
        display: 'flex',
        flexDirection: 'row',
        fontFamily: 'Inter, sans-serif',
        overflow: 'hidden',
      }}
    >
      {showProjectSetup && (
        <ProjectSetupModal
          projectTitle={projectTitle}
          setProjectTitle={setProjectTitle}
          aspectRatio={aspectRatio}
          setAspectRatio={setAspectRatio}
          onStart={async (data) => {
            if (data) {
              // Lyric Mode
              try {
                setLoaderStep('uploading');
                const projectData = await generateLyricVideoProject(
                  {
                    audioFile: data.audioFile,
                    rawLyrics: data.lyrics,
                    language: data.language,
                  },
                  (status) => {
                    // Map status to step - simplified
                    if (status.includes('Upload')) setLoaderStep('uploading');
                    else if (status.includes('Transcrib'))
                      setLoaderStep('transcribing');
                    else if (status.includes('Reconcil'))
                      setLoaderStep('reconciling');
                    else if (status.includes('Build'))
                      setLoaderStep('building');
                  },
                );

                // Populate Tracks based on pipeline result
                const audioId = Math.random().toString(36).substr(2, 9);
                const audioAsset: Asset = {
                  id: audioId,
                  type: 'audio',
                  name: data.audioFile.name || 'Audio',
                  url: projectData.audioUrl, // Use remote URL if uploaded? Or just local file?
                  // Pipeline returns remote FAL URL, but we have local file.
                  // Ideally use local file to avoid redownloading, but pipeline logic uploaded it.
                  // Let's use local file for playback if possible, but Timeline needs Asset.
                };
                // Actually, if we have the FILE object, we should use it for immediate playback.
                // Override fetch logic in createSpriteForSegment to prefer file.
                audioAsset.file = data.audioFile;

                const audioSegment: TimelineSegment = {
                  id: Math.random().toString(36).substr(2, 9),
                  assetId: audioId,
                  asset: audioAsset,
                  start: 0,
                  duration: 300, // Estimate
                  assetStart: 0,
                  trackId: 'a1',
                  volume: 1,
                };

                const lyricSegments: TimelineSegment[] =
                  projectData.lyricJson.s.map((seg: any) => ({
                    id: Math.random().toString(36).substr(2, 9),
                    assetId: 'lyric_placeholder',
                    asset: {
                      id: 'lyric_placeholder',
                      type: 'image',
                      name: 'Lyric',
                      url: '',
                    }, // Dummy
                    start: seg.st,
                    duration: seg.et - seg.st,
                    assetStart: 0,
                    trackId: 'l1',
                    lyricData: {
                      text: seg.t,
                      words: seg.w
                        ? seg.w.map((w: any) => ({
                            word: w.t,
                            start: w.st,
                            end: w.et,
                          }))
                        : [],
                    },
                  }));

                setTracks([
                  {
                    id: 'v1',
                    type: 'video',
                    name: 'Background Video',
                    segments: [],
                  },
                  {
                    id: 'l1',
                    type: 'text',
                    name: 'Lyrics',
                    segments: lyricSegments,
                  },
                  {
                    id: 'a1',
                    type: 'audio',
                    name: 'Main Audio',
                    segments: [audioSegment],
                  },
                ]);

                console.log('Project Data:', projectData);

                setShowProjectSetup(false);
                setLoaderStep(null);
              } catch (e) {
                console.error(e);
                alert('Failed to generate project: ' + e);
                setLoaderStep(null);
              }
            } else {
              // Standard mode - match V2 track structure
              setTracks([
                { id: 'v1', type: 'video', name: 'Video 1', segments: [] },
                { id: 'v2', type: 'video', name: 'Video 2', segments: [] },
                { id: 'a1', type: 'audio', name: 'Audio 1', segments: [] },
              ]);
              setShowProjectSetup(false);
            }
          }}
        />
      )}

      <SmartLoader step={loaderStep} />

      {/* Sidebar */}
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
        onDragStart={setDraggedAsset}
        onExport={handleExport}
        isExporting={isExporting}
      />

      {/* Main Content */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          minWidth: 0,
          overflow: 'hidden',
        }}
      >
        {/* Top: Viewport */}
        <div
          style={{
            flex: 1,
            position: 'relative',
            overflow: 'hidden',
            minWidth: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#000',
          }}
        >
          <div ref={canvasContainerRef} style={getCanvasContainerStyle()} />
        </div>

        {/* Bottom: Timeline V3 */}
        <div style={{ height: '400px', borderTop: '1px solid #333' }}>
          <TimelineV3
            tracks={tracks}
            currentTime={currentTime}
            selectionTime={selectionTime}
            duration={300} // TODO: Dynamic duration
            pixelsPerSecond={pixelsPerSecond}
            isPlaying={isPlaying}
            onTogglePlay={handleTogglePlay}
            onZoomChange={setPixelsPerSecond}
            trackHeight={trackHeight}
            onTrackHeightChange={setTrackHeight}
            monitorScale={monitorScale}
            onMonitorScaleChange={setMonitorScale}
            onSeek={(t) => {
              setCurrentTime(t);
              avCanvasRef.current?.previewFrame(t * 1e6);
            }}
            onDropAsset={handleDropAsset}
            onMoveSegment={handleMoveSegment}
            onUpdateSegment={handleUpdateSegment}
            onContextMenu={handleContextMenu}
            onSelectSegment={setSelectedSegmentId}
            selectedSegmentId={selectedSegmentId}
            onSelectTime={handleSelectTime}
            onAddTrack={handleAddTrack}
          />
        </div>
      </div>

      {/* Context Menu */}
      {contextMenu && (
        <div
          style={{
            position: 'fixed',
            top: contextMenu.y,
            left: contextMenu.x,
            background: '#1c1c1f',
            border: '1px solid #333',
            borderRadius: '4px',
            padding: '5px 0',
            zIndex: 1000,
            boxShadow: '0 10px 30px rgba(0,0,0,0.8)',
            minWidth: '160px',
          }}
          onClick={closeContextMenu}
        >
          {[
            { label: 'Add Effects', action: handleAddEffect, color: '#f5a623' },
            { label: 'Delete', action: deleteSegment, color: '#ff6b6b' },
            { label: 'Volume...', action: handleSetVolume },
            { label: 'Split at Selection', action: splitSegment },
            { label: 'Detach Audio', action: detachAudio },
          ].map((item, i) => (
            <div
              key={i}
              onClick={(e) => {
                e.stopPropagation();
                item.action();
              }}
              style={{
                padding: '8px 15px',
                cursor: 'pointer',
                fontSize: '12px',
                fontFamily: "'JetBrains Mono', monospace",
                color: item.color || '#ccc',
                transition: 'background 0.1s',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#2a2a2e';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
              }}
            >
              {item.label}
            </div>
          ))}
        </div>
      )}

      {/* Overlay Modal */}
      {overlayModalAsset && (
        <TimelineOverlayModal
          asset={overlayModalAsset}
          onDone={handleEffectDone}
          onClose={() => {
            setOverlayModalAsset(null);
            setOverlayTargetSegmentId(null);
          }}
        />
      )}
    </div>
  );
}
