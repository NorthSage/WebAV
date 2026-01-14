import { AVCanvas } from '@webav/av-canvas';
import { MP4Clip, VisibleSprite } from '@webav/av-cliper';
import React, { useEffect, useRef, useState } from 'react';

export default function MultiplierApp() {
  const [file, setFile] = useState<File | null>(null);
  const [duration, setDuration] = useState(0);
  const [multiplier, setMultiplier] = useState(2.0);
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
        sourceClipRef.current = clip;
        setDuration(meta.duration / 1e6);
        setStatus('Video loaded. Ready to process.');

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

  const processVideo = async () => {
    if (!sourceClipRef.current || !avCanvasRef.current) return;
    setProcessing(true);
    setStatus('Processing...');

    try {
      // Create a sprite with slowed down playback
      const sprite = new VisibleSprite(await sourceClipRef.current.clone());
      await sprite.ready;

      // Logic:
      // If multiplier is M (e.g. 2.0), we want the video to be M times longer.
      // So playbackRate should be 1/M (e.g. 0.5).
      // Duration needs to be originalDuration * M.

      const playbackRate = 1 / multiplier;
      const originalDuration = sourceClipRef.current.meta.duration;
      const newDuration = originalDuration * multiplier;

      sprite.time.playbackRate = playbackRate;
      sprite.time.duration = newDuration;

      await avCanvasRef.current.removeSprite(sprite); // Remove old sprites if any
      // Actually we should clear first
      if (avCanvasRef.current) {
        // Simple way to clear: destroy and recreate or just remove all sprites
        // For this simple tool, let's just create a NEW canvas instance effectively or reuse
        // But addSprite appends.
        // Let's just create a new fresh combinator logic.
        // Actually, to export, we just need the sprite on the canvas.
      }

      // Clear previous sprites
      // avCanvasRef.current.removeAllSprites(); // If such method exists, or just recreate canvas
      const { width, height } = sourceClipRef.current.meta;
      initCanvas(width, height);
      await avCanvasRef.current!.addSprite(sprite);

      setStatus(
        `Generating output (Duration: ${(newDuration / 1e6).toFixed(2)}s)...`,
      );

      const combinator = await avCanvasRef.current!.createCombinator();
      const stream = combinator.output();

      const response = new Response(stream);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `slowed_x${multiplier}_${file?.name || 'video.mp4'}`;
      a.click();
      URL.revokeObjectURL(url);

      setStatus('Export complete!');
    } catch (err) {
      console.error(err);
      setStatus('Error processing video.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div
      className="container"
      style={{ maxWidth: '800px', margin: '0 auto', padding: '20px' }}
    >
      <h1>Video Frame Multiplier</h1>
      <p>Slow down video to increase frame sampling for vision models.</p>

      <div
        className="controls"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '15px',
          marginBottom: '20px',
        }}
      >
        <div className="control-group">
          <label style={{ display: 'block', marginBottom: '5px' }}>
            <strong>1. Select Video</strong>
          </label>
          <input type="file" accept="video/mp4" onChange={handleFileChange} />
        </div>

        {file && (
          <div className="control-group">
            <label style={{ display: 'block', marginBottom: '5px' }}>
              <strong>2. Set Multiplier</strong>
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <input
                type="number"
                value={multiplier}
                onChange={(e) => setMultiplier(Number(e.target.value))}
                min="1"
                max="10"
                step="0.1"
                style={{ padding: '5px', width: '100px' }}
              />
              <span>
                (Target Length: {(duration * multiplier).toFixed(2)}s)
              </span>
            </div>
          </div>
        )}

        <div className="control-group">
          <button
            onClick={processVideo}
            disabled={!file || processing}
            style={{
              padding: '10px 20px',
              fontSize: '16px',
              background: processing ? '#ccc' : '#4CAF50',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: processing ? 'not-allowed' : 'pointer',
            }}
          >
            {processing ? 'Processing...' : 'Process & Download'}
          </button>
        </div>

        {status && (
          <div style={{ marginTop: '10px', color: '#666' }}>{status}</div>
        )}
      </div>

      <div
        id="canvas-container"
        ref={canvasRef}
        style={{ border: '1px solid #333', minHeight: '300px' }}
      />
    </div>
  );
}
