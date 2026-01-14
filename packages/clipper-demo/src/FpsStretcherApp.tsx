import { AVCanvas } from '@webav/av-canvas';
import { MP4Clip, VisibleSprite } from '@webav/av-cliper';
import React, { useEffect, useRef, useState } from 'react';

export default function FpsStretcherApp() {
  const [file, setFile] = useState<File | null>(null);
  const [duration, setDuration] = useState(0);
  const [originalFps, setOriginalFps] = useState(0);
  const [targetFps, setTargetFps] = useState(1);
  const [processing, setProcessing] = useState(false);
  const [status, setStatus] = useState('');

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
      setStatus('Loading video...');

      try {
        const clip = new MP4Clip(f.stream());
        const meta = await clip.ready;

        const detectedFps = meta.fps || 30; // Fallback if 0

        sourceClipRef.current = clip;
        setDuration(meta.duration / 1e6);
        setOriginalFps(Math.round(detectedFps * 100) / 100);
        setStatus(
          `Video loaded. Original FPS: ${Math.round(detectedFps * 100) / 100}`,
        );

        // Init preview
        initCanvas(meta.width, meta.height);
      } catch (err) {
        console.error(err);
        setStatus('Error loading video.');
      }
    }
  };

  const initCanvas = (width: number, height: number) => {
    if (avCanvasRef.current) avCanvasRef.current.destroy();
    if (canvasRef.current) {
      canvasRef.current.innerHTML = '';
      avCanvasRef.current = new AVCanvas(canvasRef.current, {
        width,
        height,
        bgColor: '#000',
      });
    }
  };

  const prepareSprite = async () => {
    if (!sourceClipRef.current || targetFps <= 0) return null;

    const sourceClip = sourceClipRef.current;
    const originalMeta = await sourceClip.ready;

    const multiplier = originalFps / targetFps;
    const playbackRate = 1 / multiplier;
    const newDuration = originalMeta.duration * multiplier;

    const sprite = new VisibleSprite(await sourceClip.clone());
    await sprite.ready;

    sprite.time.playbackRate = playbackRate;
    sprite.time.duration = newDuration;

    return { sprite, newDuration, originalMeta };
  };

  const updateCanvasContent = async () => {
    if (!avCanvasRef.current) return null;
    setStatus('Preparing preview...');
    try {
      const result = await prepareSprite();
      if (!result) return null;

      const { sprite, originalMeta } = result;

      // Re-init to clear existing content
      initCanvas(originalMeta.width, originalMeta.height);

      if (avCanvasRef.current) {
        await avCanvasRef.current.addSprite(sprite);
      }

      setStatus(
        `Ready. New Duration: ${(result.newDuration / 1e6).toFixed(2)}s`,
      );
      return result;
    } catch (err) {
      console.error(err);
      setStatus('Error preparing preview.');
      return null;
    }
  };

  const processVideo = async () => {
    if (!sourceClipRef.current || !avCanvasRef.current) return;
    if (targetFps <= 0) {
      setStatus('Target FPS must be greater than 0');
      return;
    }

    setProcessing(true);
    setStatus('Processing...');

    try {
      // Prepare content similar to preview
      const result = await updateCanvasContent();
      if (!result) throw new Error('Failed to prepare video content');

      const { newDuration } = result;

      setStatus(
        `Generating output (Duration: ${(newDuration / 1e6).toFixed(2)}s)...`,
      );

      // Configure Combinator to use the target FPS to avoid massive file size
      // Disable audio to avoid "data is too small" errors at very low playback rates (e.g. 1 FPS)
      const combinator = await avCanvasRef.current!.createCombinator({
        fps: targetFps,
        audio: false,
      });
      const stream = combinator.output();

      const response = new Response(stream);
      const blob = await response.blob();

      if (blob.size === 0) {
        throw new Error('Generated file is empty');
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `stretched_${targetFps}fps_${file?.name || 'video.mp4'}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setStatus(
        `Export complete! (${(blob.size / 1024 / 1024).toFixed(2)} MB)`,
      );
    } catch (err) {
      console.error(err);
      setStatus(
        `Error processing video: ${err instanceof Error ? err.message : String(err)}`,
      );
    } finally {
      setProcessing(false);
    }
  };

  const handlePreview = async () => {
    if (avCanvasRef.current) {
      // Ensure content is updated before playing
      await updateCanvasContent();
      avCanvasRef.current.play({ start: 0 });
    }
  };

  const handlePause = () => {
    if (avCanvasRef.current) {
      avCanvasRef.current.pause();
    }
  };

  return (
    <div
      className="container"
      style={{
        maxWidth: '800px',
        margin: '0 auto',
        padding: '20px',
        fontFamily: 'system-ui',
      }}
    >
      <h1>FPS Stretcher (WebAV)</h1>
      <div style={{ marginBottom: '20px' }}>
        <a href="/" style={{ marginRight: '15px' }}>
          Back to Editor
        </a>
        <a href="/multiplier.html">Go to Multiplier Tool</a>
      </div>
      <p>
        Stretch video duration to achieve a specific playback frame rate (e.g. 1
        FPS) while retaining all frames.
      </p>

      <div
        className="controls"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '20px',
          marginBottom: '20px',
          padding: '20px',
          background: '#f5f5f5',
          borderRadius: '8px',
        }}
      >
        <div className="control-group">
          <label
            style={{
              display: 'block',
              marginBottom: '8px',
              fontWeight: 'bold',
            }}
          >
            1. Select Video
          </label>
          <input type="file" accept="video/mp4" onChange={handleFileChange} />
        </div>

        {file && (
          <div className="control-group">
            <label
              style={{
                display: 'block',
                marginBottom: '8px',
                fontWeight: 'bold',
              }}
            >
              2. Target Frame Rate (FPS)
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
              <input
                type="number"
                value={targetFps}
                onChange={(e) => setTargetFps(Number(e.target.value))}
                min="0.1"
                max="60"
                step="0.1"
                style={{ padding: '8px', width: '100px', fontSize: '16px' }}
              />
              <div style={{ fontSize: '0.9em', color: '#555' }}>
                <div>
                  Original FPS: <strong>{originalFps}</strong>
                </div>
                <div>
                  New Duration:{' '}
                  <strong>
                    {((duration * originalFps) / targetFps).toFixed(2)}s
                  </strong>{' '}
                  ({(originalFps / targetFps).toFixed(1)}x slower)
                </div>
              </div>
            </div>
            <div style={{ marginTop: '8px', fontSize: '0.8em', color: '#666' }}>
              Goal: Play all frames at {targetFps} FPS.
            </div>
          </div>
        )}

        <div className="control-group" style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={processVideo}
            disabled={!file || processing}
            style={{
              padding: '12px 24px',
              fontSize: '16px',
              fontWeight: 'bold',
              background: processing ? '#ccc' : '#2196F3',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: processing ? 'not-allowed' : 'pointer',
              transition: 'background 0.2s',
            }}
          >
            {processing ? 'Processing...' : 'Process & Download'}
          </button>

          <button
            onClick={handlePreview}
            disabled={!file || processing}
            style={{
              padding: '12px 24px',
              fontSize: '16px',
              fontWeight: 'bold',
              background: '#4CAF50',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: !file ? 'not-allowed' : 'pointer',
            }}
          >
            Preview Play
          </button>
          <button
            onClick={handlePause}
            disabled={!file || processing}
            style={{
              padding: '12px 24px',
              fontSize: '16px',
              fontWeight: 'bold',
              background: '#FF9800',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: !file ? 'not-allowed' : 'pointer',
            }}
          >
            Pause
          </button>
        </div>

        {status && (
          <div
            style={{
              padding: '10px',
              background: '#e3f2fd',
              borderRadius: '4px',
              color: '#0d47a1',
            }}
          >
            {status}
          </div>
        )}
      </div>

      <div
        id="canvas-container"
        ref={canvasRef}
        style={{
          border: '1px solid #333',
          minHeight: '300px',
          background: '#000',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      />
    </div>
  );
}
