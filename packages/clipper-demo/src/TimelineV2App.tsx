// Timeline App - WebAV Demo (Analog Console Edition)
import { AVCanvas } from '@webav/av-canvas';
import { ImgClip, MP4Clip, VisibleSprite } from '@webav/av-cliper';
import React, { useEffect, useRef, useState } from 'react';
import { AdvancedCompositingClip } from './components/timeline-v2/AdvancedCompositingClip';
import './components/timeline-v2/analog/theme.css';
import { Asset, AssetLibrary } from './components/timeline-v2/AssetLibrary';
import { Timeline } from './components/timeline-v2/Timeline';
import { TimelineOverlayModal } from './components/timeline-v2/TimelineOverlayModal';
import { TransformOverlay } from './components/timeline-v2/TransformOverlay';
import { TimelineSegment, TimelineTrack } from './components/timeline-v2/types';

// ============== ANALOG-STYLED SUB-COMPONENTS ==============

// Project Setup Modal
const ProjectSetupModal: React.FC<{
  projectTitle: string;
  setProjectTitle: (t: string) => void;
  aspectRatio: number;
  setAspectRatio: (r: number) => void;
  onStart: () => void;
}> = ({
  projectTitle,
  setProjectTitle,
  aspectRatio,
  setAspectRatio,
  onStart,
}) => {
  const aspectOptions = [
    { label: '16:9 (Widescreen)', value: 16 / 9 },
    { label: '9:16 (Vertical)', value: 9 / 16 },
    { label: '1:1 (Square)', value: 1 },
    { label: '4:3 (Standard)', value: 4 / 3 },
    { label: '21:9 (Ultrawide)', value: 21 / 9 },
  ];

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
          width: '400px',
        }}
      >
        <h2
          style={{
            fontFamily: "'JetBrains Mono', monospace",
            color: 'var(--indicator-active)',
            textShadow: '0 0 10px rgba(255, 157, 0, 0.5)',
            margin: '0 0 30px 0',
            textAlign: 'center',
            fontSize: '18px',
            letterSpacing: '2px',
            textTransform: 'uppercase',
          }}
        >
          New Project
        </h2>

        {/* Project Title */}
        <div style={{ marginBottom: '20px' }}>
          <label
            style={{
              display: 'block',
              marginBottom: '8px',
              fontSize: '10px',
              fontWeight: 700,
              textTransform: 'uppercase',
              color: '#888',
              letterSpacing: '1px',
              fontFamily: "'JetBrains Mono', monospace",
            }}
          >
            Project Title
          </label>
          <input
            type="text"
            value={projectTitle}
            onChange={(e) => setProjectTitle(e.target.value)}
            style={{
              width: '100%',
              padding: '12px 14px',
              background: '#080808',
              border: '1px solid #333',
              borderRadius: '4px',
              color: 'var(--indicator-active)',
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: '14px',
              boxShadow: 'inset 0 2px 10px rgba(0,0,0,0.5)',
              outline: 'none',
            }}
            onFocus={(e) => {
              e.target.style.borderColor = '#555';
            }}
            onBlur={(e) => {
              e.target.style.borderColor = '#333';
            }}
          />
        </div>

        {/* Aspect Ratio */}
        <div style={{ marginBottom: '30px' }}>
          <label
            style={{
              display: 'block',
              marginBottom: '8px',
              fontSize: '10px',
              fontWeight: 700,
              textTransform: 'uppercase',
              color: '#888',
              letterSpacing: '1px',
              fontFamily: "'JetBrains Mono', monospace",
            }}
          >
            Monitor Aspect Ratio
          </label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {aspectOptions.map((opt) => (
              <button
                key={opt.label}
                onClick={() => setAspectRatio(opt.value)}
                style={{
                  padding: '10px 14px',
                  background:
                    aspectRatio === opt.value
                      ? 'linear-gradient(to bottom, #2e2e30, #222)'
                      : '#151517',
                  border: `1px solid ${aspectRatio === opt.value ? 'var(--indicator-layout)' : '#333'}`,
                  borderRadius: '4px',
                  color:
                    aspectRatio === opt.value
                      ? 'var(--indicator-layout)'
                      : '#888',
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: '11px',
                  cursor: 'pointer',
                  boxShadow:
                    aspectRatio === opt.value
                      ? '0 0 8px rgba(0, 229, 255, 0.3), inset 0 1px 0 rgba(255,255,255,0.1)'
                      : 'none',
                  transition: 'all 0.1s',
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Start Button */}
        <button
          onClick={onStart}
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
            cursor: 'pointer',
            boxShadow:
              '0 6px 0 #111, 0 10px 20px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.1)',
            transition: 'transform 0.05s, box-shadow 0.05s',
            textShadow: '0 0 10px rgba(0, 255, 157, 0.5)',
          }}
          onMouseDown={(e) => {
            e.currentTarget.style.transform = 'translateY(4px)';
            e.currentTarget.style.boxShadow =
              '0 2px 0 #111, inset 0 2px 5px rgba(0,0,0,0.5)';
          }}
          onMouseUp={(e) => {
            e.currentTarget.style.transform = 'none';
            e.currentTarget.style.boxShadow =
              '0 6px 0 #111, 0 10px 20px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.1)';
          }}
        >
          Start Editing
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

export default function TimelineApp() {
  // Project Setup State
  const [showProjectSetup, setShowProjectSetup] = useState(true);
  const [projectTitle, setProjectTitle] = useState('Untitled Project');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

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
    { id: 'v1', type: 'video', name: 'Video 1', segments: [] },
    { id: 'v2', type: 'video', name: 'Video 2', segments: [] },
    { id: 'a1', type: 'audio', name: 'Audio 1', segments: [] },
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

  // WebAV Ref
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const avCanvasRef = useRef<AVCanvas | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Modal State
  const [overlayModalAsset, setOverlayModalAsset] = useState<Asset | null>(
    null,
  );
  const [overlayTargetSegmentId, setOverlayTargetSegmentId] = useState<
    string | null
  >(null);

  // Robust Sync Map: SegmentID -> Sprite
  const spriteMap = useRef<Map<string, VisibleSprite>>(new Map());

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

        const width = Math.floor(rawWidth / 2) * 2;
        const height = Math.floor(rawHeight / 2) * 2;

        avCanvasRef.current = new AVCanvas(canvasContainerRef.current, {
          width: width,
          height: height,
          bgColor: '#000',
        });
        console.log('WebAV Canvas Initialized', width, height);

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

            if (seg.trackId.startsWith('v')) {
              const videoW = seg.asset.width || 1280;
              const videoH = seg.asset.height || 720;
              const s = seg.scale || 1;

              const canvasW = canvasContainerRef.current?.clientWidth || 640;
              const canvasH = canvasContainerRef.current?.clientHeight || 360;

              const scaleX = canvasW / videoW;
              const scaleY = canvasH / videoH;
              const fitScale = Math.min(scaleX, scaleY);

              const fittedW = videoW * fitScale;
              const fittedH = videoH * fitScale;

              const offsetX = (canvasW - fittedW) / 2;
              const offsetY = (canvasH - fittedH) / 2;

              if (sprite.rect) {
                sprite.rect.x = offsetX + (seg.x || 0);
                sprite.rect.y = offsetY + (seg.y || 0);
                sprite.rect.w = fittedW * s;
                sprite.rect.h = fittedH * s;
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
    } catch (e) {
      console.error('syncWebAV failed', e);
    }
  };

  const createSpriteForSegment = async (seg: TimelineSegment) => {
    if (!avCanvasRef.current) return;
    try {
      let clip;

      if (seg.customData) {
        console.log('[Effect] Creating effect sprite for segment:', seg.id);
        console.log('[Effect] Mask URL:', seg.customData.maskUrl);
        console.log('[Effect] Config mode:', seg.customData.config?.mode);

        try {
          console.log('[Effect] Fetching mask...');
          const maskResp = await fetch(seg.customData.maskUrl);
          if (!maskResp.ok) {
            throw new Error(
              `Mask fetch failed: ${maskResp.status} ${maskResp.statusText}`,
            );
          }
          const maskBlob = await maskResp.blob();
          console.log('[Effect] Mask fetched, size:', maskBlob.size);

          const maskClip = new MP4Clip(maskBlob.stream());
          await maskClip.ready;
          console.log('[Effect] Mask clip ready:', maskClip.meta);

          let sourceClip;
          if (seg.asset.file) {
            console.log(
              '[Effect] Loading source from file:',
              seg.asset.file.name,
            );
            sourceClip = new MP4Clip(seg.asset.file.stream());
          } else if (seg.asset.url) {
            console.log('[Effect] Loading source from URL:', seg.asset.url);
            const resp = await fetch(seg.asset.url);
            const blob = await resp.blob();
            sourceClip = new MP4Clip(blob.stream());
          }

          if (sourceClip) {
            await sourceClip.ready;
            console.log('[Effect] Source clip ready:', sourceClip.meta);

            const width = seg.asset.width || 1280;
            const height = seg.asset.height || 720;

            clip = new AdvancedCompositingClip(
              maskClip,
              seg.customData.overlayCode,
              seg.customData.config,
              sourceClip.meta.duration,
              width,
              height,
            );

            console.log(
              '[Effect] AdvancedCompositingClip created successfully',
            );
          } else {
            console.error('[Effect] No source clip could be created');
          }
        } catch (e) {
          console.error('[Effect] Failed to create effect clip:', e);
        }
      }

      if (!clip) {
        if (seg.asset.file) {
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
          }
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

      if (seg.customData) {
        sprite.zIndex = 100;
        console.log('[Effect] Sprite created with zIndex:', sprite.zIndex);
      } else {
        sprite.zIndex = 0;
      }

      // Apply rect sizing for video tracks AND effect tracks
      // Effect tracks start with 'fx_', video tracks start with 'v'
      const isVisualTrack =
        seg.trackId.startsWith('v') || seg.trackId.startsWith('fx_');

      if (isVisualTrack) {
        const videoW = seg.asset.width || 1280;
        const videoH = seg.asset.height || 720;

        const canvasW = canvasContainerRef.current?.clientWidth || 640;
        const canvasH = canvasContainerRef.current?.clientHeight || 360;

        const scaleX = canvasW / videoW;
        const scaleY = canvasH / videoH;
        const fitScale = Math.min(scaleX, scaleY);

        const fittedW = videoW * fitScale;
        const fittedH = videoH * fitScale;

        const offsetX = (canvasW - fittedW) / 2;
        const offsetY = (canvasH - fittedH) / 2;

        if (sprite.rect) {
          sprite.rect.x = offsetX + (seg.x || 0);
          sprite.rect.y = offsetY + (seg.y || 0);
          sprite.rect.w = fittedW * (seg.scale || 1);
          sprite.rect.h = fittedH * (seg.scale || 1);
        }

        (sprite as any)._baseFitW = fittedW;
        (sprite as any)._baseFitH = fittedH;
        (sprite as any)._baseOffsetX = offsetX;
        (sprite as any)._baseOffsetY = offsetY;
      }

      await avCanvasRef.current.addSprite(sprite);
      spriteMap.current.set(seg.id, sprite);

      if (seg.customData) {
        console.log('[Effect] Sprite added to canvas:', {
          id: seg.id,
          zIndex: sprite.zIndex,
          offset: sprite.time.offset,
          duration: sprite.time.duration,
        });
      }
    } catch (e) {
      console.error('Error creating sprite', e);
    }
  };

  const handleDropAsset = (trackId: string, time: number) => {
    if (!draggedAsset) return;
    setTracks((prev) =>
      prev.map((track) => {
        if (track.id === trackId) {
          let snapTime = time;
          let minDist = 0.2;
          let closestSnap = -1;

          if (Math.abs(time - 0) < minDist) {
            minDist = Math.abs(time - 0);
            closestSnap = 0;
          }

          for (const s of track.segments) {
            const end = s.start + s.duration;
            if (Math.abs(time - end) < minDist) {
              minDist = Math.abs(time - end);
              closestSnap = end;
            }
            if (Math.abs(time - s.start) < minDist) {
              minDist = Math.abs(time - s.start);
              closestSnap = s.start;
            }
          }

          if (closestSnap !== -1) snapTime = closestSnap;

          const duration =
            draggedAsset.duration && draggedAsset.duration > 0
              ? draggedAsset.duration
              : 5;
          const newSegment: TimelineSegment = {
            id: Math.random().toString(36).substr(2, 9),
            assetId: draggedAsset.id,
            asset: draggedAsset,
            start: snapTime,
            duration: duration,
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
      let primarySegment: TimelineSegment | undefined;
      for (const t of prev) {
        const found = t.segments.find((s) => s.id === segmentId);
        if (found) {
          primarySegment = found;
          break;
        }
      }

      if (!primarySegment) return prev;

      const groupId = primarySegment.groupId;
      const groupMembers: TimelineSegment[] = [];
      if (groupId) {
        for (const t of prev) {
          for (const s of t.segments) {
            if (s.groupId === groupId && s.id !== segmentId) {
              groupMembers.push(s);
            }
          }
        }
      }

      let snapTime = Math.max(0, newStart);
      let minDist = 0.2;
      let closestSnap = -1;

      if (Math.abs(snapTime - 0) < minDist) {
        minDist = Math.abs(snapTime - 0);
        closestSnap = 0;
      }

      const ignoreIds = new Set([segmentId, ...groupMembers.map((g) => g.id)]);

      const targetTrack = prev.find((tr) => tr.id === newTrackId);
      if (targetTrack) {
        for (const other of targetTrack.segments) {
          if (ignoreIds.has(other.id)) continue;

          const end = other.start + other.duration;
          if (Math.abs(snapTime - end) < minDist) {
            minDist = Math.abs(snapTime - end);
            closestSnap = end;
          }
          if (Math.abs(snapTime - other.start) < minDist) {
            minDist = Math.abs(snapTime - other.start);
            closestSnap = other.start;
          }
        }
      }

      if (closestSnap !== -1) snapTime = closestSnap;

      const timeDelta = snapTime - primarySegment.start;

      return prev.map((t) => {
        const newSegments = t.segments
          .filter((s) => s.id !== segmentId)
          .map((s) => {
            if (groupId && s.groupId === groupId) {
              return { ...s, start: s.start + timeDelta };
            }
            return s;
          });

        if (t.id === newTrackId) {
          const updatedPrimary = {
            ...primarySegment!,
            trackId: newTrackId,
            start: snapTime,
          };
          newSegments.push(updatedPrimary);
        }

        return { ...t, segments: newSegments };
      });
    });
  };

  const handleSeek = async (time: number) => {
    setCurrentTime(time);
    setSelectionTime(time);
    if (avCanvasRef.current) {
      if (typeof (avCanvasRef.current as any).previewFrame === 'function') {
        (avCanvasRef.current as any).previewFrame(time * 1e6);
      }
    }
  };

  const handleUpdateSegment = (updatedSeg: TimelineSegment) => {
    setTracks((prev) =>
      prev.map((track) => {
        if (track.id === updatedSeg.trackId) {
          return {
            ...track,
            segments: track.segments.map((s) =>
              s.id === updatedSeg.id
                ? { ...updatedSeg, start: Math.max(0, updatedSeg.start) }
                : s,
            ),
          };
        }
        return track;
      }),
    );
  };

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

    // Create a unique group ID to link the effect with its source
    const groupId = `group_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;

    setTracks((prev) => {
      const tracksCopy = [...prev];

      // Find or create the Effects track
      // Position it above all video tracks for proper compositing
      let effectsTrackIndex = tracksCopy.findIndex((t) => t.name === 'Effects');

      if (effectsTrackIndex === -1) {
        // Create new Effects track and insert it at the TOP (index 0)
        // This ensures effects render on top of video tracks visually
        const newEffectsTrack: TimelineTrack = {
          id: 'fx_' + Math.random().toString(36).substr(2, 5),
          type: 'video',
          name: 'Effects',
          segments: [],
        };
        // Insert at position 0 (top of track list)
        tracksCopy.unshift(newEffectsTrack);
        effectsTrackIndex = 0;
      }

      const effectsTrack = tracksCopy[effectsTrackIndex];

      // Create the effect segment
      const effectSegment: TimelineSegment = {
        id: 'fx_' + Math.random().toString(36).substr(2, 9),
        assetId: targetSeg.assetId,
        asset: { ...targetSeg.asset }, // Clone asset to avoid reference issues
        start: targetSeg.start,
        duration: targetSeg.duration,
        assetStart: targetSeg.assetStart,
        trackId: effectsTrack.id,
        groupId: groupId,
        customData: {
          maskUrl: data.maskUrl,
          overlayCode: data.overlayCode,
          config: data.config,
        },
        // Higher zIndex for effect layer (handled in createSpriteForSegment)
        scale: targetSeg.scale || 1,
        x: targetSeg.x || 0,
        y: targetSeg.y || 0,
      };

      // Update the source segment with the group ID
      const sourceTrackIndex = tracksCopy.findIndex(
        (t) => t.id === targetSeg.trackId,
      );
      if (sourceTrackIndex !== -1) {
        const sourceTrack = tracksCopy[sourceTrackIndex];
        tracksCopy[sourceTrackIndex] = {
          ...sourceTrack,
          segments: sourceTrack.segments.map((s) =>
            s.id === targetSeg.id ? { ...s, groupId: groupId } : s,
          ),
        };
      }

      // Add the effect segment to the Effects track
      tracksCopy[effectsTrackIndex] = {
        ...effectsTrack,
        segments: [...effectsTrack.segments, effectSegment],
      };

      console.log('Effect created:', {
        groupId,
        effectId: effectSegment.id,
        sourceId: targetSeg.id,
        maskUrl: data.maskUrl,
        mode: data.config?.mode,
      });

      return tracksCopy;
    });

    setOverlayModalAsset(null);
    setOverlayTargetSegmentId(null);
  };

  const handleContextMenu = (e: React.MouseEvent, segmentId: string) => {
    e.preventDefault();
    setContextMenu({ x: e.pageX, y: e.pageY, segmentId });
  };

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

    if (
      currentTime > segment.start &&
      currentTime < segment.start + segment.duration
    ) {
      const splitPoint = currentTime - segment.start;

      const firstHalf: TimelineSegment = {
        ...segment,
        duration: splitPoint,
      };

      const secondHalf: TimelineSegment = {
        ...segment,
        id: Math.random().toString(36).substr(2, 9),
        start: currentTime,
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

  const togglePlay = () => {
    if (!avCanvasRef.current) return;
    if (isPlaying) {
      avCanvasRef.current.pause();
    } else {
      const maxDur =
        tracks.length > 0
          ? Math.max(
              ...tracks
                .flatMap((t) => t.segments)
                .map((s) => s.start + s.duration),
              0,
            )
          : 60;
      avCanvasRef.current.play({
        start: currentTime * 1e6,
        end: (maxDur + 1) * 1e6,
      });
    }
    setIsPlaying(!isPlaying);
  };

  const handleExport = async () => {
    if (tracks.length === 0) return alert('No tracks');
    setIsExporting(true);
    try {
      const maxDur = Math.max(
        ...tracks.flatMap((t) => t.segments).map((s) => s.start + s.duration),
        0,
      );

      if (!avCanvasRef.current) return;
      const stream = avCanvasRef.current.createStream();
      const recorder = new MediaRecorder(stream, { mimeType: 'video/mp4' });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/mp4' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${projectTitle.replace(/\s+/g, '_')}_${Date.now()}.mp4`;
        a.click();
        setIsExporting(false);
      };
      recorder.start();

      await avCanvasRef.current.play({
        start: 0,
        end: maxDur * 1e6,
      });
      recorder.stop();
    } catch (e) {
      console.error(e);
      alert('Export failed');
      setIsExporting(false);
    }
  };

  // Canvas container needs explicit dimensions - fill parent and let WebAV handle aspect ratio internally
  const getCanvasContainerStyle = (): React.CSSProperties => {
    return {
      width: '100%',
      height: '100%',
      transform: `scale(${monitorScale / 100})`,
      transformOrigin: 'center center',
      transition: 'transform 0.1s ease-out',
    };
  };

  return (
    <div
      className="dark-theme"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        background: 'var(--bg-body)',
        color: '#eee',
        overflow: 'hidden',
        fontFamily: "'Inter', sans-serif",
      }}
    >
      {/* Project Setup Modal */}
      {showProjectSetup && (
        <ProjectSetupModal
          projectTitle={projectTitle}
          setProjectTitle={setProjectTitle}
          aspectRatio={aspectRatio}
          setAspectRatio={setAspectRatio}
          onStart={() => setShowProjectSetup(false)}
        />
      )}

      {/* Main Layout: Sidebar + Content */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* Collapsible Sidebar */}
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
          onDragStart={setDraggedAsset}
          onExport={handleExport}
          isExporting={isExporting}
        />

        {/* Main Content Area */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          {/* Top: Preview Canvas */}
          <div
            style={{
              height: '40%',
              minHeight: '200px',
              background: '#000',
              position: 'relative',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              overflow: 'hidden',
              borderBottom: '1px solid #222',
            }}
          >
            {/* Canvas Container with Aspect Ratio */}
            <div ref={canvasContainerRef} style={getCanvasContainerStyle()} />

            {/* Transform Overlay */}
            {selectedSegment && selectedSegment.trackId.startsWith('v') && (
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  pointerEvents: 'none',
                  transform: `scale(${monitorScale / 100})`,
                  transformOrigin: 'center center',
                }}
              >
                <TransformOverlay
                  segment={selectedSegment}
                  onUpdate={(updates) =>
                    handleUpdateSegment({ ...selectedSegment, ...updates })
                  }
                  canvasContainer={canvasContainerRef.current}
                />
              </div>
            )}

            {/* Project Title Overlay */}
            <div
              style={{
                position: 'absolute',
                top: '10px',
                left: '10px',
                background: 'rgba(0,0,0,0.6)',
                padding: '6px 12px',
                borderRadius: '4px',
                fontSize: '11px',
                fontFamily: "'JetBrains Mono', monospace",
                color: 'var(--indicator-active)',
                textShadow: '0 0 5px rgba(255, 157, 0, 0.3)',
              }}
            >
              {projectTitle}
            </div>
          </div>

          {/* Bottom: Timeline - The Analog Console */}
          <div
            style={{
              flex: 1,
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <Timeline
              tracks={tracks}
              currentTime={currentTime}
              selectionTime={selectionTime}
              duration={Math.max(
                ...tracks
                  .flatMap((t) => t.segments)
                  .map((s) => s.start + s.duration),
                60,
              )}
              pixelsPerSecond={pixelsPerSecond}
              isPlaying={isPlaying}
              onTogglePlay={togglePlay}
              onZoomChange={setPixelsPerSecond}
              trackHeight={trackHeight}
              onTrackHeightChange={setTrackHeight}
              monitorScale={monitorScale}
              onMonitorScaleChange={setMonitorScale}
              onSeek={handleSeek}
              onDropAsset={handleDropAsset}
              onMoveSegment={handleMoveSegment}
              onUpdateSegment={handleUpdateSegment}
              onContextMenu={handleContextMenu}
              onSelectSegment={(id) => {
                setSelectedSegmentId(id);
                setSelectionTime(
                  tracks.flatMap((t) => t.segments).find((s) => s.id === id)
                    ?.start || 0,
                );
              }}
              selectedSegmentId={selectedSegmentId}
            />
          </div>
        </div>
      </div>

      {/* Context Menu - Analog Styled */}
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
            { label: 'Delete', action: deleteSegment, color: '#ff6b6b' },
            { label: 'Volume...', action: handleSetVolume },
            { label: 'Split at Playhead', action: splitSegment },
            { label: 'Detach Audio', action: detachAudio },
            {
              label: 'Add Effect (V2)...',
              action: handleAddEffect,
              border: true,
              color: 'var(--indicator-video)',
            },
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
                borderTop: item.border ? '1px solid #333' : 'none',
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
          onClose={() => setOverlayModalAsset(null)}
          onDone={handleEffectDone}
          asset={overlayModalAsset}
        />
      )}
    </div>
  );
}
