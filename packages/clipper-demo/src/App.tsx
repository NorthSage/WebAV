import { AVCanvas } from '@webav/av-canvas';
import { MP4Clip, VisibleSprite } from '@webav/av-cliper';
import React, { useEffect, useRef, useState } from 'react';

interface Segment {
  id: string;
  start: number;
  end: number;
  speed: number;
}

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [duration, setDuration] = useState(0); // in seconds
  const [segments, setSegments] = useState<Segment[]>([]);
  const [processing, setProcessing] = useState(false);
  const [previewing, setPreviewing] = useState(false);

  const canvasRef = useRef<HTMLDivElement>(null);
  const avCanvasRef = useRef<AVCanvas | null>(null);
  const sourceClipRef = useRef<MP4Clip | null>(null);

  useEffect(() => {
    return () => {
      avCanvasRef.current?.destroy();
    };
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const f = e.target.files[0];
      setFile(f);

      // Load clip to get info
      const clip = new MP4Clip(f.stream());
      const meta = await clip.ready;
      sourceClipRef.current = clip;

      const durSec = meta.duration / 1e6;
      setDuration(durSec);
      const initialSegment: Segment = {
        id: Math.random().toString(36).substr(2, 9),
        start: 0,
        end: durSec,
        speed: 1.0,
      };
      setSegments([initialSegment]);

      // Init canvas if not exists
      initCanvas(meta.width, meta.height);

      // Show full preview by default
      updatePreview(clip, [initialSegment]);
    }
  };

  const initCanvas = (width: number, height: number) => {
    if (avCanvasRef.current) {
      avCanvasRef.current.destroy();
    }
    if (canvasRef.current) {
      // Clear container
      canvasRef.current.innerHTML = '';

      avCanvasRef.current = new AVCanvas(canvasRef.current, {
        width,
        height,
        bgColor: '#000',
      });
    }
  };

  const updatePreview = async (baseClip: MP4Clip, segs: Segment[]) => {
    if (!avCanvasRef.current) return;

    const { width, height } = await baseClip.ready;
    initCanvas(width, height);

    let currentOffsetMicro = 0;

    for (const seg of segs) {
      const startTimeMicro = Math.round(seg.start * 1e6);
      const durationMicro = Math.round((seg.end - seg.start) * 1e6);
      const epsilon = 100; // 0.1ms

      if (durationMicro <= 0) continue;

      let targetClip: MP4Clip;

      // Apply start trim
      if (
        startTimeMicro > epsilon &&
        startTimeMicro < baseClip.meta.duration - epsilon
      ) {
        const splitRes = await baseClip.split(startTimeMicro);
        targetClip = splitRes[1];
        splitRes[0].destroy();
      } else {
        targetClip = await baseClip.clone();
      }

      // Apply end trim
      if (durationMicro < targetClip.meta.duration - epsilon) {
        const current = targetClip;
        const splitRes2 = await current.split(durationMicro);
        targetClip = splitRes2[0];
        splitRes2[1].destroy();
        current.destroy();
      }

      const sprite = new VisibleSprite(targetClip);
      await sprite.ready;

      // Apply speed and offset
      sprite.time.playbackRate = seg.speed;
      const actualDurationMicro = durationMicro / seg.speed;
      sprite.time.duration = actualDurationMicro;
      sprite.time.offset = currentOffsetMicro;

      await avCanvasRef.current!.addSprite(sprite);

      currentOffsetMicro += actualDurationMicro;
    }
  };

  const handleApply = async () => {
    if (!sourceClipRef.current) return;
    setPreviewing(true);
    try {
      await updatePreview(sourceClipRef.current, segments);
      // Auto play
      avCanvasRef.current!.play({ start: 0 });
    } catch (err) {
      console.error(err);
      alert('Error updating preview');
    }
    setPreviewing(false);
  };

  const addSegment = () => {
    setSegments((prev) => [
      ...prev,
      {
        id: Math.random().toString(36).substr(2, 9),
        start: 0,
        end: duration,
        speed: 1.0,
      },
    ]);
  };

  const removeSegment = (id: string) => {
    setSegments((prev) => prev.filter((s) => s.id !== id));
  };

  const updateSegment = (id: string, updates: Partial<Segment>) => {
    setSegments((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...updates } : s)),
    );
  };

  const handleExport = async () => {
    if (!avCanvasRef.current) return;
    setProcessing(true);
    try {
      const combinator = await avCanvasRef.current.createCombinator();
      const stream = combinator.output();

      // Download stream
      const response = new Response(stream);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'edited.mp4';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      alert('Error exporting');
    }
    setProcessing(false);
  };

  return (
    <div className="container">
      <h1>Simple WebAV Video Editor</h1>
      <div style={{ marginBottom: '20px' }}>
        <a
          href="/timeline_v3.html"
          style={{ marginRight: '15px', color: '#00e5ff' }}
        >
          New: Timeline V3 (Lyric Video)
        </a>
        <a href="/fps_stretcher.html" style={{ marginRight: '15px' }}>
          Go to FPS Stretcher Tool
        </a>
        <a href="/multiplier.html">Go to Multiplier Tool</a>
      </div>

      <div className="controls">
        <input type="file" accept="video/mp4" onChange={handleFileChange} />

        {file && (
          <>
            <div>Total Duration: {duration.toFixed(2)}s</div>

            <div className="segments-list">
              {segments.map((seg, index) => (
                <div key={seg.id} className="control-group segment-item">
                  <div style={{ fontWeight: 'bold' }}>Segment {index + 1}</div>
                  <label>
                    Start (s):
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max={seg.end}
                      value={seg.start}
                      onChange={(e) =>
                        updateSegment(seg.id, { start: Number(e.target.value) })
                      }
                    />
                  </label>

                  <label>
                    End (s):
                    <input
                      type="number"
                      step="0.1"
                      min={seg.start}
                      max={duration}
                      value={seg.end}
                      onChange={(e) =>
                        updateSegment(seg.id, { end: Number(e.target.value) })
                      }
                    />
                  </label>

                  <label>
                    Speed:
                    <input
                      type="number"
                      step="0.1"
                      min="0.1"
                      max="4.0"
                      value={seg.speed}
                      onChange={(e) =>
                        updateSegment(seg.id, { speed: Number(e.target.value) })
                      }
                    />
                  </label>

                  <button
                    onClick={() => removeSegment(seg.id)}
                    style={{ background: '#f44', color: 'white' }}
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>

            <div className="control-group">
              <button
                onClick={addSegment}
                style={{ background: '#4CAF50', color: 'white' }}
              >
                + Add Speed Change Section
              </button>
            </div>

            <div className="control-group">
              <button onClick={handleApply} disabled={previewing}>
                {previewing ? 'Updating...' : 'Apply & Preview'}
              </button>

              <button onClick={handleExport} disabled={processing}>
                {processing ? 'Exporting...' : 'Export Video'}
              </button>
            </div>
          </>
        )}
      </div>

      <div id="canvas-container" ref={canvasRef} />
    </div>
  );
}
