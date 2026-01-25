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
  // Project Setup State
  const [showProjectSetup, setShowProjectSetup] = useState(true);
  const [projectTitle, setProjectTitle] = useState('Untitled Project');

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

      const rawWidth = canvasContainerRef.current.clientWidth;
      const rawHeight = canvasContainerRef.current.clientHeight;
      // Ensure even dimensions for H264 encoding compatibility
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

            // Transforms - MUTATE existing rect using contain-fit scaling
            if (seg.trackId.startsWith('v')) {
              const videoW = seg.asset.width || 1280;
              const videoH = seg.asset.height || 720;
              const s = seg.scale || 1;

              // Recalculate contain-fit (canvas may have resized)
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

      // Set zIndex: effects render ABOVE video layers
      if (seg.customData) {
        sprite.zIndex = 100; // Effect layer - renders on top
      } else {
        sprite.zIndex = 0; // Regular video/image layer
      }

      // Initial Rect - Scale to FIT WITHIN canvas (object-fit: contain)
      if (seg.trackId.startsWith('v')) {
        const videoW = seg.asset.width || 1280;
        const videoH = seg.asset.height || 720;

        // Get canvas dimensions
        const canvasW = canvasContainerRef.current?.clientWidth || 640;
        const canvasH = canvasContainerRef.current?.clientHeight || 360;

        // Calculate scale to fit (contain)
        const scaleX = canvasW / videoW;
        const scaleY = canvasH / videoH;
        const fitScale = Math.min(scaleX, scaleY); // Use smaller to ensure it fits

        const fittedW = videoW * fitScale;
        const fittedH = videoH * fitScale;

        // Center the video
        const offsetX = (canvasW - fittedW) / 2;
        const offsetY = (canvasH - fittedH) / 2;

        if (sprite.rect) {
          sprite.rect.x = offsetX + (seg.x || 0);
          sprite.rect.y = offsetY + (seg.y || 0);
          sprite.rect.w = fittedW * (seg.scale || 1);
          sprite.rect.h = fittedH * (seg.scale || 1);
        }

        // Store base fit dimensions for later transform calculations
        (sprite as any)._baseFitW = fittedW;
        (sprite as any)._baseFitH = fittedH;
        (sprite as any)._baseOffsetX = offsetX;
        (sprite as any)._baseOffsetY = offsetY;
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
      // 1. Find the primary segment being moved
      let primarySegment: TimelineSegment | undefined;
      for (const t of prev) {
        const found = t.segments.find((s) => s.id === segmentId);
        if (found) {
          primarySegment = found;
          break;
        }
      }

      if (!primarySegment) return prev;

      // 2. Calculate Delta
      // For the primary segment, we might want to snap, but we need to calculate the *intended* time shift
      // to apply to the group.

      // Let's implement looking for group members first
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

      // Smart Snapping (Primary ONLY for now to determine official Delta)
      let snapTime = Math.max(0, newStart);
      let minDist = 0.2;
      let closestSnap = -1;

      // Candidate: 0
      if (Math.abs(snapTime - 0) < minDist) {
        minDist = Math.abs(snapTime - 0);
        closestSnap = 0;
      }

      // Snap against other segments (excluding self and group members)
      const ignoreIds = new Set([segmentId, ...groupMembers.map((g) => g.id)]);

      // Check target track (if moving tracks)
      const targetTrack = prev.find((tr) => tr.id === newTrackId);
      if (targetTrack) {
        for (const other of targetTrack.segments) {
          if (ignoreIds.has(other.id)) continue;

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

      // Calculate official delta
      const timeDelta = snapTime - primarySegment.start;

      // Apply to ALL involved segments
      // We must map over ALL tracks because group members can be on any track
      return prev.map((t) => {
        const newSegments = t.segments
          .filter((s) => s.id !== segmentId) // Remove primary from old location (it might move track)
          .map((s) => {
            // Update Group Members
            if (groupId && s.groupId === groupId) {
              return { ...s, start: s.start + timeDelta };
            }
            return s;
          });

        // Re-insert primary segment if this is the target track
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
          groupId: `group_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
        };

        // Also update the SOURCE segment to have the same groupId
        const updatedSource = { ...targetSeg, groupId: newSeg.groupId };
        // We need to update the source track as well, which is tricky inside setTracks map
        // Actually we can just map again or handle it here

        // Let's do a second pass to update source
        // Or better, just modify our local copy

        // 1. Find source track index
        const sourceTrackIndex = tracksCopy.findIndex(
          (t) => t.id === targetSeg.trackId,
        );
        if (sourceTrackIndex !== -1) {
          const sourceTrack = tracksCopy[sourceTrackIndex];
          tracksCopy[sourceTrackIndex] = {
            ...sourceTrack,
            segments: sourceTrack.segments.map((s) =>
              s.id === targetSeg.id ? updatedSource : s,
            ),
          };
        } else {
          // If source was in the same track we started with (probably not, fx track is usually new/different)
          // but we already cloned tracksCopy
        }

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
        width: '100%',
        maxWidth: '1400px',
        margin: '0 auto',
        padding: '20px',
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
      }}
      onClick={closeContextMenu}
    >
      {/* Project Setup Modal */}
      {showProjectSetup && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.85)',
            zIndex: 2000,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          <div
            style={{
              background: 'linear-gradient(145deg, #2a2a2a, #1a1a1a)',
              padding: '40px',
              borderRadius: '16px',
              color: '#fff',
              width: '450px',
              maxWidth: '90%',
              boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
              border: '1px solid #333',
            }}
          >
            <h2 style={{ margin: '0 0 10px 0', fontSize: '24px' }}>
              🎬 New Project
            </h2>
            <p style={{ color: '#888', marginBottom: '30px' }}>
              Configure your project settings to get started
            </p>

            <div style={{ marginBottom: '20px' }}>
              <label
                style={{
                  display: 'block',
                  marginBottom: '8px',
                  fontWeight: 500,
                }}
              >
                Project Title
              </label>
              <input
                type="text"
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                placeholder="My Awesome Video"
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  borderRadius: '8px',
                  border: '1px solid #444',
                  background: '#333',
                  color: '#fff',
                  fontSize: '16px',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            <div style={{ marginBottom: '30px' }}>
              <label
                style={{
                  display: 'block',
                  marginBottom: '12px',
                  fontWeight: 500,
                }}
              >
                Aspect Ratio
              </label>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, 1fr)',
                  gap: '10px',
                }}
              >
                {[
                  {
                    value: 16 / 9,
                    label: '16:9',
                    desc: 'Landscape (YouTube, TV)',
                  },
                  {
                    value: 9 / 16,
                    label: '9:16',
                    desc: 'Portrait (TikTok, Reels)',
                  },
                  { value: 1, label: '1:1', desc: 'Square (Instagram)' },
                  { value: 4 / 3, label: '4:3', desc: 'Standard' },
                ].map((opt) => (
                  <div
                    key={opt.label}
                    onClick={() => setAspectRatio(opt.value)}
                    style={{
                      padding: '16px',
                      borderRadius: '8px',
                      border:
                        aspectRatio === opt.value
                          ? '2px solid #4CAF50'
                          : '1px solid #444',
                      background:
                        aspectRatio === opt.value
                          ? 'rgba(76, 175, 80, 0.1)'
                          : '#2a2a2a',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                    }}
                  >
                    <div style={{ fontWeight: 600, fontSize: '18px' }}>
                      {opt.label}
                    </div>
                    <div
                      style={{
                        fontSize: '12px',
                        color: '#888',
                        marginTop: '4px',
                      }}
                    >
                      {opt.desc}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={() => setShowProjectSetup(false)}
              style={{
                width: '100%',
                padding: '14px',
                background: 'linear-gradient(135deg, #4CAF50, #45a049)',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '16px',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'transform 0.2s',
              }}
            >
              Start Editing
            </button>
          </div>
        </div>
      )}

      {overlayModalAsset && (
        <TimelineOverlayModal
          asset={overlayModalAsset}
          onClose={() => setOverlayModalAsset(null)}
          onDone={handleEffectDone}
        />
      )}

      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingBottom: '10px',
          borderBottom: '1px solid #333',
          marginBottom: '15px',
          flexShrink: 0,
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: '20px' }}>{projectTitle}</h1>
          <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#888' }}>
            WebAV Timeline Editor
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <select
            value={aspectRatio}
            onChange={(e) => setAspectRatio(parseFloat(e.target.value))}
            style={{
              padding: '8px 12px',
              borderRadius: '4px',
              border: '1px solid #444',
              background: '#333',
              color: '#fff',
            }}
          >
            <option value={16 / 9}>16:9 Landscape</option>
            <option value={9 / 16}>9:16 Portrait</option>
            <option value={1}>1:1 Square</option>
            <option value={4 / 3}>4:3 Standard</option>
          </select>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <label style={{ fontSize: '12px', color: '#888' }}>Zoom</label>
            <input
              type="range"
              min="10"
              max="200"
              step="10"
              value={pixelsPerSecond}
              onChange={(e) => setPixelsPerSecond(parseInt(e.target.value))}
              style={{ width: '80px' }}
            />
          </div>
          <button
            onClick={handleExport}
            disabled={isExporting}
            style={{
              padding: '8px 16px',
              background: '#4CAF50',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontWeight: 500,
            }}
          >
            {isExporting ? 'Exporting...' : 'Export Video'}
          </button>
        </div>
      </div>

      {/* Main Content - CSS Grid for stable layout */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '200px 1fr 200px',
          gap: '15px',
          flex: 1,
          minHeight: 0,
          overflow: 'hidden',
        }}
      >
        {/* Left: Assets */}
        <div
          style={{
            border: '1px solid #444',
            borderRadius: '8px',
            padding: '12px',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            background: '#1a1a1a',
          }}
        >
          <h3 style={{ margin: '0 0 10px 0', fontSize: '14px', color: '#888' }}>
            Assets
          </h3>
          <AssetLibrary onDragStart={setDraggedAsset} />
        </div>

        {/* Center: Preview & Timeline */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '15px',
            overflow: 'hidden',
          }}
        >
          {/* Canvas Container with Overlay support */}
          <div
            style={{
              // Use explicit width with auto-calculated height based on aspect ratio
              width: '100%',
              maxWidth:
                aspectRatio >= 1 ? '100%' : `calc(40vh * ${aspectRatio})`,
              aspectRatio: `${aspectRatio}`,
              maxHeight: '40vh',
              minHeight: '200px', // Prevent collapse
              background: '#000',
              position: 'relative',
              margin: '0 auto',
              boxShadow: '0 0 20px rgba(0,0,0,0.5)',
              overflow: 'hidden',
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
              border: '1px solid #444',
              borderRadius: '8px',
              minHeight: 0,
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              background: '#1a1a1a',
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
            border: '1px solid #444',
            borderRadius: '8px',
            padding: '12px',
            overflow: 'auto',
            background: '#1a1a1a',
          }}
        >
          <h3 style={{ margin: '0 0 10px 0', fontSize: '14px', color: '#888' }}>
            Properties
          </h3>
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
          {(() => {
            const seg = tracks
              .flatMap((t) => t.segments)
              .find((s) => s.id === contextMenu.segmentId);
            if (seg && seg.groupId) {
              return (
                <div
                  style={{
                    padding: '10px 14px',
                    cursor: 'pointer',
                    color: '#4CAF50',
                    fontSize: '13px',
                    borderBottom: '1px solid #444',
                    transition: 'background 0.2s',
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    // Unlock Logic
                    setTracks((prev) =>
                      prev.map((t) => ({
                        ...t,
                        segments: t.segments.map((s) => {
                          if (s.groupId === seg.groupId) {
                            // Remove group ID
                            const { groupId, ...rest } = s;
                            return rest;
                          }
                          return s;
                        }),
                      })),
                    );
                    closeContextMenu();
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background = '#444')
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.background = 'transparent')
                  }
                >
                  🔓 Separate Layers
                </div>
              );
            }
            return null;
          })()}
          {/* Removed Duplicate Menu Item */}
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
