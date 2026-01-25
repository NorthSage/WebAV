// Timeline App - WebAV Demo
import { AVCanvas } from '@webav/av-canvas';
import { ImgClip, MP4Clip, VisibleSprite } from '@webav/av-cliper';
import React, { useEffect, useRef, useState } from 'react';
import { AdvancedCompositingClip } from './components/timeline-v2/AdvancedCompositingClip';
import { Asset, AssetLibrary } from './components/timeline-v2/AssetLibrary';
import { Timeline } from './components/timeline-v2/Timeline';
import { TimelineOverlayModal } from './components/timeline-v2/TimelineOverlayModal';
import { TransformOverlay } from './components/timeline-v2/TransformOverlay';
import { TimelineSegment, TimelineTrack } from './components/timeline-v2/types';

export default function TimelineApp() {
  const [draggedAsset, setDraggedAsset] = useState<Asset | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [selectionTime, setSelectionTime] = useState(0);
  const [aspectRatio, setAspectRatio] = useState(16 / 9);
  const [pixelsPerSecond, setPixelsPerSecond] = useState(50);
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
  // Find selected segment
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
    if (canvasContainerRef.current) {
      // Cleanup old
      if (avCanvasRef.current) {
        avCanvasRef.current.destroy();
      }

      const width = 1280;
      const height = width / aspectRatio;

      avCanvasRef.current = new AVCanvas(canvasContainerRef.current, {
        width: width,
        height: height,
        bgColor: '#000',
      });
      console.log('WebAV Canvas Initialized', width, height);

      avCanvasRef.current.on('timeupdate', (time) => {
        setCurrentTime(time / 1e6);
      });

      // Need to re-sync because new canvas is empty
      spriteMap.current.clear(); // Clear local map so syncWebAV recreates sprites
      syncWebAV(); // Trigger sync
    }
    return () => {
      avCanvasRef.current?.destroy();
      avCanvasRef.current = null;
    };
  }, [aspectRatio]);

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
          fps: 30, // Placeholder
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
            // Update existing sprite properties
            const currentVolume = seg.volume !== undefined ? seg.volume : 1;
            const spriteVolume = (sprite as any)._volume ?? 1;

            if (Math.abs(currentVolume - spriteVolume) > 0.01) {
              console.log(
                'Volume changed, recreating sprite',
                seg.id,
                currentVolume,
              );
              avCanvasRef.current.removeSprite(sprite);
              spriteMap.current.delete(seg.id);
              // This will trigger recreation in next loop or we can force it?
              // Actually we need to explicitly call create because 'loop' is synchronous map
              // Better to just delete and let next sync cycle handle it?
              // But usually syncWebAV runs once per update.
              // So we should 'await' creation here?
              await createSpriteForSegment(seg);
              continue; // Sprite is new, skip update
            }

            // Time
            sprite.time.offset = seg.start * 1e6;
            sprite.time.duration = seg.duration * 1e6;

            // Transforms - MUTATE existing rect
            if (seg.trackId.startsWith('v')) {
              const baseW = seg.asset.width || 1280;
              const baseH = seg.asset.height || 720;
              const s = seg.scale || 1;
              const w = baseW * s;
              const h = baseH * s;

              if (sprite.rect) {
                sprite.rect.x = seg.x || 0;
                sprite.rect.y = seg.y || 0;
                sprite.rect.w = w;
                sprite.rect.h = h;
              }
            }
          }
        }
      }

      // Cleanup removed segments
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

      // CHECK FOR CUSTOM EFFECTS (V2)
      if (seg.customData) {
        try {
          // Load Mask
          const maskResp = await fetch(seg.customData.maskUrl);
          const maskBlob = await maskResp.blob();
          const maskClip = new MP4Clip(maskBlob.stream());
          await maskClip.ready;

          // Load Source (Video Only for now)
          let sourceClip;
          if (seg.asset.file) {
            sourceClip = new MP4Clip(seg.asset.file.stream());
          } else if (seg.asset.url) {
            const resp = await fetch(seg.asset.url);
            const blob = await resp.blob();
            sourceClip = new MP4Clip(blob.stream());
          }

          if (sourceClip) {
            await sourceClip.ready;
            // Create Composite
            // Use base dimensions from source
            const width = seg.asset.width || 1280;
            const height = seg.asset.height || 720;

            // Note: We create a COMPOSITE clip instead of raw source
            clip = new AdvancedCompositingClip(
              maskClip,
              seg.customData.overlayCode,
              seg.customData.config,
              sourceClip.meta.duration, // Use source duration
              width,
              height,
            );
          }
        } catch (e) {
          console.error('Failed to hydrate custom effect clip', e);
          // Fallback to normal loading if failed?
        }
      }

      if (!clip) {
        // 1. Source Clip Creation (Standard)
        if (seg.asset.file) {
          if (seg.asset.type === 'video') {
            // Handle MP4 constraint roughly
            // Apply volume if present
            const opts = {
              audio: { volume: seg.volume !== undefined ? seg.volume : 1 },
            };
            clip = new MP4Clip(seg.asset.file.stream(), opts);
          } else if (seg.asset.type === 'image') {
            const bmp = await createImageBitmap(seg.asset.file);
            clip = new ImgClip(bmp);
          }
        } else if (seg.asset.url) {
          // If we are injecting from URL (test mode)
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

      // 2. Trimming Logic
      let activeClip = clip;
      const startMicro = seg.assetStart * 1e6;

      // Trim Front
      // Note: MP4Clip.split returns [before, after]
      if (startMicro > 0) {
        try {
          // We keep the 'after' part
          const splitRes = await activeClip.split(startMicro);
          activeClip = splitRes[1];
          // clean up splitRes[0]?
        } catch (e) {
          console.warn('Split failed', e);
        }
      }

      // Trim End is handled by sprite.time.duration automatically for playback length
      // But if we want to "cut" the asset, we can split again.
      // For simple timeline, sprite.time.duration based on seg.duration is usually enough for visual length.
      // But the 'content' starts at 'offset'.

      // 3. Sprite Creation
      const sprite = new VisibleSprite(activeClip);
      sprite.time.offset = seg.start * 1e6;
      sprite.time.duration = seg.duration * 1e6;
      // Store volume for comparison
      (sprite as any)._volume = seg.volume !== undefined ? seg.volume : 1;

      // Initial Rect check
      if (seg.trackId.startsWith('v')) {
        const baseW = 1280;
        const baseH = 720;
        if (sprite.rect) {
          sprite.rect.w = baseW;
          sprite.rect.h = baseH;
        }
      }

      await avCanvasRef.current.addSprite(sprite);
      spriteMap.current.set(seg.id, sprite);
    } catch (e) {
      console.error('Error creating sprite', e);
    }
  };

  const handleDropAsset = (trackId: string, time: number) => {
    if (!draggedAsset) return;
    setTracks((prev) =>
      prev.map((track) => {
        if (track.id === trackId) {
          // Smart Snapping
          let snapTime = time;
          let minDist = 0.2; // Threshold
          let closestSnap = -1;

          // Candidate: 0
          if (Math.abs(time - 0) < minDist) {
            minDist = Math.abs(time - 0);
            closestSnap = 0;
          }

          // Candidate: Segment ends
          for (const s of track.segments) {
            const end = s.start + s.duration;
            if (Math.abs(time - end) < minDist) {
              minDist = Math.abs(time - end);
              closestSnap = end;
            }
            // Also snap to start of others?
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
      let segment: TimelineSegment | undefined;
      // Find and remove segment from old track
      const tempTracks = prev.map((t) => {
        const s = t.segments.find((seg) => seg.id === segmentId);
        if (s) {
          // Smart Snapping
          let snapTime = Math.max(0, newStart);
          let minDist = 0.2;
          let closestSnap = -1;

          // Candidate: 0
          if (Math.abs(snapTime - 0) < minDist) {
            minDist = Math.abs(snapTime - 0);
            closestSnap = 0;
          }

          const targetTrack = prev.find((tr) => tr.id === newTrackId);
          if (targetTrack) {
            for (const other of targetTrack.segments) {
              if (other.id === segmentId) continue; // Skip self

              // Snap to End
              const end = other.start + other.duration;
              if (Math.abs(snapTime - end) < minDist) {
                minDist = Math.abs(snapTime - end);
                closestSnap = end;
              }
              // Snap to Start
              if (Math.abs(snapTime - other.start) < minDist) {
                minDist = Math.abs(snapTime - other.start);
                closestSnap = other.start;
              }
            }
          }

          if (closestSnap !== -1) snapTime = closestSnap;

          segment = { ...s, trackId: newTrackId, start: snapTime };
          return {
            ...t,
            segments: t.segments.filter((seg) => seg.id !== segmentId),
          };
        }
        return t;
      });

      if (!segment) return prev;

      // Add to new track
      return tempTracks.map((t) => {
        if (t.id === newTrackId) {
          return { ...t, segments: [...t.segments, segment!] };
        }
        return t;
      });
    });
  };

  const handleSeek = async (time: number) => {
    setCurrentTime(time);
    setSelectionTime(time);
    if (avCanvasRef.current) {
      // Force preview update
      // Check if previewFrame exists on instance (it should in WebAV)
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
              s.id === updatedSeg.id ? updatedSeg : s,
            ),
          };
        }
        return track;
      }),
    );
  };

  // FX Logic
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

    if (targetSeg) {
      setTracks((prev) => {
        const tracksCopy = [...prev];
        let fxTrackIndex = tracksCopy.findIndex((t) => t.name === 'Effects');

        if (fxTrackIndex === -1) {
          const newFxTrack: TimelineTrack = {
            id: 'fx' + Math.random().toString(36).substr(2, 5),
            type: 'video',
            name: 'Effects',
            segments: [],
          };
          tracksCopy.push(newFxTrack);
          fxTrackIndex = tracksCopy.length - 1;
        }

        const track = tracksCopy[fxTrackIndex];
        const newSeg: TimelineSegment = {
          id: Math.random().toString(36).substr(2, 9),
          assetId: targetSeg.assetId,
          asset: targetSeg.asset,
          // Match timing
          start: targetSeg.start,
          duration: targetSeg.duration,
          assetStart: targetSeg.assetStart,
          trackId: track.id,
          customData: data,
        };

        tracksCopy[fxTrackIndex] = {
          ...track,
          segments: [...track.segments, newSeg],
        };
        return tracksCopy;
      });
    }
    setOverlayModalAsset(null);
    setOverlayTargetSegmentId(null);
  };

  // FX Logic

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
        // Fix: Find the track ID first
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

    // Check if playhead is inside segment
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
            // Replace old with firstHalf, insert secondHalf
            const idx = track.segments.findIndex((s) => s.id === segment!.id);
            const newSegs = [...track.segments];
            newSegs.splice(idx, 1, firstHalf, secondHalf);
            return { ...track, segments: newSegs };
          }
          return track;
        }),
      );

      // Implicitly handled by syncWebAV:
      // It will see old ID is gone (if we changed ID? No, firstHalf keeps ID)
      // Actually firstHalf KEEPS ID. So syncWebAV updates firstHalf sprite.
      // And creates NEW sprite for secondHalf.
      // This is efficient!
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
      a.download = 'timeline-export.mp4';
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error(e);
      alert('Export failed: ' + e);
    }
    setIsExporting(false);
  };

  return (
    <div
      className="container"
      style={{
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '20px',
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
      }}
      onClick={closeContextMenu}
    >
      {overlayModalAsset && (
        <TimelineOverlayModal
          asset={overlayModalAsset}
          onClose={() => setOverlayModalAsset(null)}
          onDone={handleEffectDone}
        />
      )}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div>
          <h1>WebAV Video Timeline Tool</h1>
          <p>Non-linear editing with multi-track support.</p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <select
            value={aspectRatio}
            onChange={(e) => setAspectRatio(parseFloat(e.target.value))}
          >
            <option value={16 / 9}>16:9 Landscape</option>
            <option value={9 / 16}>9:16 Portrait</option>
            <option value={1}>1:1 Square</option>
            <option value={4 / 3}>4:3 Standard</option>
          </select>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <label style={{ fontSize: '12px' }}>Zoom</label>
            <input
              type="range"
              min="10"
              max="200"
              step="10"
              value={pixelsPerSecond}
              onChange={(e) => setPixelsPerSecond(parseInt(e.target.value))}
              style={{ width: '100px' }}
            />
          </div>
          <button
            onClick={handleExport}
            disabled={isExporting}
            style={{
              padding: '10px 20px',
              background: '#4CAF50',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
            }}
          >
            {isExporting ? 'Exporting...' : 'Export Video'}
          </button>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '20px',
          flex: 1,
          minHeight: 0,
        }}
      >
        {/* Left: Assets */}
        <div
          style={{
            width: '250px',
            flexShrink: 0,
            border: '1px solid #ccc',
            padding: '10px',
            display: 'flex',
            flexDirection: 'column',
            height: '100%',
          }}
        >
          <h3>Assets</h3>
          <AssetLibrary onDragStart={setDraggedAsset} />
        </div>

        {/* Center: Preview & Timeline */}
        <div
          style={{
            flex: '1 1 400px',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
            height: '100%',
          }}
        >
          {/* Canvas Container with Overlay support */}
          <div
            style={{
              flex: '0 0 auto',
              background: '#000',
              position: 'relative',
              width: '100%',
              maxWidth: '640px', // constrain visual size
              aspectRatio: `${aspectRatio}`,
              margin: '0 auto',
            }}
            ref={canvasContainerRef}
          >
            <button
              onClick={togglePlay}
              style={{
                position: 'absolute',
                bottom: 10,
                left: 10,
                zIndex: 100,
                padding: '5px 15px',
              }}
            >
              {isPlaying ? 'Pause' : 'Play'}
            </button>

            {selectedSegment && selectedSegment.trackId.startsWith('v') && (
              <TransformOverlay
                segment={selectedSegment}
                containerWidth={canvasContainerRef.current?.clientWidth || 640} // approx
                containerHeight={
                  canvasContainerRef.current?.clientHeight || 360
                }
                onUpdate={(u) =>
                  handleUpdateSegment({ ...selectedSegment, ...u })
                }
              />
            )}
          </div>

          <div
            style={{
              flex: 1,
              border: '1px solid #ccc',
              minHeight: 0,
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <Timeline
              tracks={tracks}
              currentTime={currentTime}
              selectionTime={selectionTime}
              duration={60}
              pixelsPerSecond={pixelsPerSecond}
              onSeek={handleSeek}
              onDropAsset={handleDropAsset}
              onUpdateSegment={handleUpdateSegment}
              onContextMenu={handleContextMenu}
              onSelectSegment={setSelectedSegmentId}
              selectedSegmentId={selectedSegmentId}
              onMoveSegment={handleMoveSegment}
            />
          </div>
        </div>

        {/* Right: Properties */}
        <div
          style={{
            width: '250px',
            flexShrink: 0,
            border: '1px solid #ccc',
            padding: '10px',
          }}
        >
          <h3>Properties</h3>
          {selectedSegment ? (
            <div
              style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
            >
              <div>
                <label>Name</label>
                <input
                  disabled
                  value={selectedSegment.asset.name}
                  style={{ width: '100%', marginBottom: '5px' }}
                />
              </div>

              <div
                style={{
                  fontSize: '12px',
                  color: '#666',
                  background: '#eee',
                  padding: '5px',
                  borderRadius: '4px',
                }}
              >
                {selectedSegment.asset.width ? (
                  <>
                    <div>
                      Size: {selectedSegment.asset.width}x
                      {selectedSegment.asset.height}
                    </div>
                    <div>
                      Duration: {selectedSegment.asset.duration?.toFixed(2)}s
                    </div>
                  </>
                ) : segmentMeta ? (
                  <>
                    <div>
                      Size: {segmentMeta.width}x{segmentMeta.height}
                    </div>
                    <div>Duration: {segmentMeta.duration.toFixed(2)}s</div>
                  </>
                ) : (
                  <div>Loading metadata...</div>
                )}
              </div>

              <div>
                <label>Start Time (s)</label>
                <input
                  type="number"
                  step="0.01"
                  value={selectedSegment.start}
                  onChange={(e) =>
                    handleUpdateSegment({
                      ...selectedSegment,
                      start: parseFloat(e.target.value),
                    })
                  }
                  style={{ width: '100%' }}
                />
              </div>
              <div>
                <label>Duration (s)</label>
                <input
                  type="number"
                  step="0.01"
                  value={selectedSegment.duration}
                  onChange={(e) =>
                    handleUpdateSegment({
                      ...selectedSegment,
                      duration: parseFloat(e.target.value),
                    })
                  }
                  style={{ width: '100%' }}
                />
              </div>
              <div>
                <label>Scale</label>
                <input
                  type="number"
                  step="0.1"
                  value={selectedSegment.scale || 1}
                  onChange={(e) =>
                    handleUpdateSegment({
                      ...selectedSegment,
                      scale: parseFloat(e.target.value),
                    })
                  }
                  style={{ width: '100%' }}
                />
              </div>
              <div>
                <label>Position X</label>
                <input
                  type="number"
                  value={selectedSegment.x || 0}
                  onChange={(e) =>
                    handleUpdateSegment({
                      ...selectedSegment,
                      x: parseFloat(e.target.value),
                    })
                  }
                  style={{ width: '100%' }}
                />
              </div>
              <div>
                <label>Position Y</label>
                <input
                  type="number"
                  value={selectedSegment.y || 0}
                  onChange={(e) =>
                    handleUpdateSegment({
                      ...selectedSegment,
                      y: parseFloat(e.target.value),
                    })
                  }
                  style={{ width: '100%' }}
                />
              </div>
            </div>
          ) : (
            <div style={{ color: '#888' }}>
              Select a segment to edit properties
            </div>
          )}
        </div>
      </div>

      {/* Context Menu */}
      {contextMenu && (
        <div
          style={{
            position: 'fixed',
            top: contextMenu.y,
            left: contextMenu.x,
            background: '#333',
            border: '1px solid #555',
            borderRadius: '4px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
            zIndex: 2000,
            overflow: 'hidden',
            minWidth: '140px',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div
            style={{
              padding: '10px 14px',
              cursor: 'pointer',
              color: '#4CAF50',
              fontWeight: 'bold',
              fontSize: '13px',
              borderBottom: '1px solid #444',
              transition: 'background 0.2s',
            }}
            onClick={(e) => {
              e.stopPropagation();
              handleAddEffect();
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = '#444')}
            onMouseLeave={(e) =>
              (e.currentTarget.style.background = 'transparent')
            }
          >
            ✨ Add Text/Effects
          </div>
          <div
            style={{
              padding: '10px 14px',
              cursor: 'pointer',
              color: '#4CAF50',
              fontWeight: 'bold',
              fontSize: '13px',
              borderBottom: '1px solid #444',
              transition: 'background 0.2s',
            }}
            onClick={(e) => {
              e.stopPropagation();
              handleAddEffect();
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = '#444')}
            onMouseLeave={(e) =>
              (e.currentTarget.style.background = 'transparent')
            }
          >
            ✨ Add Text/Effects
          </div>
          <div
            style={{
              padding: '10px 14px',
              cursor: 'pointer',
              color: '#eee',
              fontSize: '13px',
              borderBottom: '1px solid #444',
              transition: 'background 0.2s',
            }}
            onClick={(e) => {
              e.stopPropagation();
              handleSetVolume();
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = '#444')}
            onMouseLeave={(e) =>
              (e.currentTarget.style.background = 'transparent')
            }
          >
            🔊 Set Volume...
          </div>
          <div
            style={{
              padding: '10px 14px',
              cursor: 'pointer',
              color: '#eee',
              fontSize: '13px',
              borderBottom: '1px solid #444',
              transition: 'background 0.2s',
            }}
            onClick={(e) => {
              e.stopPropagation();
              splitSegment();
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = '#444')}
            onMouseLeave={(e) =>
              (e.currentTarget.style.background = 'transparent')
            }
          >
            ✂️ Split at Playhead
          </div>
          <div
            style={{
              padding: '10px 14px',
              cursor: 'pointer',
              color: '#eee',
              fontSize: '13px',
              borderBottom: '1px solid #444',
              transition: 'background 0.2s',
            }}
            onClick={(e) => {
              e.stopPropagation();
              detachAudio();
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = '#444')}
            onMouseLeave={(e) =>
              (e.currentTarget.style.background = 'transparent')
            }
          >
            🔗 Detach Audio
          </div>
          <div
            style={{
              padding: '10px 14px',
              cursor: 'pointer',
              color: '#ff6b6b',
              fontSize: '13px',
              transition: 'background 0.2s',
            }}
            onClick={(e) => {
              e.stopPropagation();
              deleteSegment();
            }}
            onMouseEnter={(e) => (e.currentTarget.style.background = '#444')}
            onMouseLeave={(e) =>
              (e.currentTarget.style.background = 'transparent')
            }
          >
            🗑️ Delete
          </div>
        </div>
      )}
    </div>
  );
}
