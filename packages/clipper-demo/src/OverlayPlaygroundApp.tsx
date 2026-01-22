import { AVCanvas } from '@webav/av-canvas';
import { IClip, ImgClip, MP4Clip, VisibleSprite } from '@webav/av-cliper';
import React, { useEffect, useRef, useState } from 'react';

export default function OverlayPlaygroundApp() {
  const [mode, setMode] = useState<'svg' | 'canvas'>('svg');
  const [code, setCode] = useState<string>('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const [file, setFile] = useState<File | null>(null);
  const [videoLoaded, setVideoLoaded] = useState(false);
  const [status, setStatus] = useState('');

  const canvasRef = useRef<HTMLDivElement>(null);
  const avCanvasRef = useRef<AVCanvas | null>(null);
  const videoSpriteRef = useRef<VisibleSprite | null>(null);
  const overlaySpriteRef = useRef<VisibleSprite | null>(null);
  const videoDurationRef = useRef<number>(10e6); // Default 10s
  const videoWidthRef = useRef<number>(1920); // Store actual video width
  const videoHeightRef = useRef<number>(1080); // Store actual video height
  const sourceClipRef = useRef<MP4Clip | null>(null);

  // Default SVG template
  const defaultSvg = `<svg width="100%" height="100%" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <circle cx="50" cy="50" r="40" stroke="red" stroke-width="2" fill="none" />
  <style>
    circle { animation: spin 2s linear infinite; transform-origin: center; }
    @keyframes spin { 100% { transform: rotate(360deg); } }
  </style>
</svg>`;

  // Default Canvas JS template - Matrix Rain Effect
  const defaultJs = `// Simple Matrix Rain Effect
const fontSize = 20;
const columns = Math.ceil(width / fontSize);
const drops = state.drops || Array(columns).fill(1).map(() => Math.random() * -100);
state.drops = drops;

ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
ctx.fillRect(0, 0, width, height);

ctx.fillStyle = '#0f0';
ctx.font = fontSize + 'px monospace';

for (let i = 0; i < drops.length; i++) {
  const text = String.fromCharCode(0x30A0 + Math.random() * 96);
  ctx.fillText(text, i * fontSize, drops[i] * fontSize);

  if (drops[i] * fontSize > height && Math.random() > 0.975) {
    drops[i] = 0;
  }
  drops[i]++;
}`;

  useEffect(() => {
    // Set initial code based on mode
    setCode(mode === 'svg' ? defaultSvg : defaultJs);
  }, [mode]);

  useEffect(() => {
    return () => {
      avCanvasRef.current?.destroy();
    };
  }, []);

  const initCanvas = (width: number, height: number) => {
    if (!canvasRef.current) return;
    if (avCanvasRef.current) avCanvasRef.current.destroy();

    canvasRef.current.innerHTML = '';
    const avCvs = new AVCanvas(canvasRef.current, {
      width,
      height,
      bgColor: '#000',
    });
    avCanvasRef.current = avCvs;
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const f = e.target.files[0];
      setFile(f);
      setStatus('Loading video...');
      setVideoLoaded(false);
      setIsPlaying(false);

      // Clear old overlay
      overlaySpriteRef.current = null;
      videoSpriteRef.current = null;

      try {
        const clip = new MP4Clip(f.stream());
        const meta = await clip.ready;
        sourceClipRef.current = clip;
        videoDurationRef.current = meta.duration;
        videoWidthRef.current = meta.width;
        videoHeightRef.current = meta.height;

        // Initialize canvas with video dimensions
        initCanvas(meta.width, meta.height);

        // Create sprite but don't play yet
        const sprite = new VisibleSprite(await clip.clone());
        await sprite.ready;
        videoSpriteRef.current = sprite;

        // Force video to fill canvas
        sprite.rect.w = meta.width;
        sprite.rect.h = meta.height;

        await avCanvasRef.current!.addSprite(sprite);

        setVideoLoaded(true);
        setStatus(
          `Video loaded (${(meta.duration / 1e6).toFixed(2)}s). Ready to render overlay and play.`,
        );
      } catch (err) {
        console.error('Failed to load video', err);
        setStatus('Error loading video: ' + (err as Error).message);
      }
    }
  };

  const renderSvg = async (svgStr: string) => {
    if (!avCanvasRef.current) return;

    // Remove old overlay if exists
    if (overlaySpriteRef.current) {
      avCanvasRef.current.removeSprite(overlaySpriteRef.current);
      overlaySpriteRef.current = null;
    }

    try {
      const blob = new Blob([svgStr], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);

      const img = new Image();
      img.src = url;
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
      });

      const bmp = await createImageBitmap(img);
      const clip = new ImgClip(bmp);
      await clip.ready;

      const sprite = new VisibleSprite(clip);
      sprite.zIndex = 10;
      sprite.time.duration = videoDurationRef.current;

      await avCanvasRef.current.addSprite(sprite);
      overlaySpriteRef.current = sprite;

      URL.revokeObjectURL(url);
      setStatus('Overlay rendered! Press Play to preview.');
    } catch (e) {
      console.error('Render SVG failed', e);
      setStatus('Error rendering SVG: ' + (e as Error).message);
    }
  };

  const renderCanvas = async (jsCode: string) => {
    if (!avCanvasRef.current) return;

    // Cleanup old overlay
    if (overlaySpriteRef.current) {
      avCanvasRef.current.removeSprite(overlaySpriteRef.current);
      overlaySpriteRef.current = null;
    }

    // Get actual video dimensions from refs
    const canvasWidth = videoWidthRef.current;
    const canvasHeight = videoHeightRef.current;

    class CustomCanvasClip implements IClip {
      ready: Promise<{ width: number; height: number; duration: number }>;
      meta: { width: number; height: number; duration: number };
      #userFunc: Function;
      #state: any = {};

      constructor(
        code: string,
        duration: number,
        width: number,
        height: number,
      ) {
        this.meta = { width, height, duration };
        this.#userFunc = new Function(
          'ctx',
          'width',
          'height',
          'time',
          'state',
          code,
        );
        this.ready = Promise.resolve(this.meta);
      }

      async tick(time: number) {
        const cvs = new OffscreenCanvas(this.meta.width, this.meta.height);
        const ctx = cvs.getContext('2d');
        if (!ctx) return { audio: [], state: 'success' as const };

        try {
          const tSec = time / 1e6;
          this.#userFunc(
            ctx,
            this.meta.width,
            this.meta.height,
            tSec,
            this.#state,
          );
        } catch (e) {
          console.error('Runtime error in CustomCanvasClip:', e);
        }

        return {
          video: await createImageBitmap(cvs),
          audio: [],
          state: 'success' as const,
        };
      }

      async clone() {
        return new CustomCanvasClip(
          jsCode,
          this.meta.duration,
          this.meta.width,
          this.meta.height,
        ) as this;
      }

      destroy() {}
    }

    try {
      const clip = new CustomCanvasClip(
        jsCode,
        videoDurationRef.current,
        canvasWidth,
        canvasHeight,
      );
      await clip.ready;

      const sprite = new VisibleSprite(clip);
      sprite.zIndex = 10;
      sprite.time.duration = videoDurationRef.current;

      await avCanvasRef.current.addSprite(sprite);
      overlaySpriteRef.current = sprite;
      setStatus('Canvas overlay rendered! Press Play to preview.');
    } catch (e) {
      console.error('Render Canvas failed', e);
      setStatus('Error rendering Canvas: ' + (e as Error).message);
    }
  };

  const handleRender = async () => {
    if (!videoLoaded) {
      setStatus('Please upload a video first.');
      return;
    }
    console.log('Render triggered for mode:', mode);
    setStatus('Rendering overlay...');
    if (mode === 'svg') {
      await renderSvg(code);
    } else {
      await renderCanvas(code);
    }
  };

  const togglePlay = () => {
    if (!avCanvasRef.current || !videoLoaded) return;
    if (isPlaying) {
      avCanvasRef.current.pause();
      setStatus('Paused.');
    } else {
      // Play from beginning or current position
      avCanvasRef.current.play({ start: 0 });
      setStatus('Playing...');
    }
    setIsPlaying(!isPlaying);
  };

  const handleExport = async () => {
    if (!avCanvasRef.current || !videoLoaded) {
      setStatus('Please upload a video first.');
      return;
    }

    // Pause playback before export
    if (isPlaying) {
      avCanvasRef.current.pause();
      setIsPlaying(false);
    }

    setStatus('Exporting video... This may take a while.');

    try {
      const combinator = await avCanvasRef.current.createCombinator();
      const stream = combinator.output();
      const response = new Response(stream);
      const blob = await response.blob();

      if (blob.size === 0) {
        throw new Error('Generated file is empty');
      }

      // Create blob with explicit MP4 MIME type
      const mp4Blob = new Blob([blob], { type: 'video/mp4' });
      console.log('Exporting Blob:', mp4Blob.size, mp4Blob.type);

      const fileName = `overlay-export-${Date.now()}.mp4`;

      // Try using File System Access API for proper filename control
      if ('showSaveFilePicker' in window) {
        try {
          const handle = await (window as any).showSaveFilePicker({
            suggestedName: fileName,
            types: [
              {
                description: 'MP4 Video',
                accept: { 'video/mp4': ['.mp4'] },
              },
            ],
          });
          const writable = await handle.createWritable();
          await writable.write(mp4Blob);
          await writable.close();
          setStatus(
            `Export complete! (${(mp4Blob.size / 1024 / 1024).toFixed(2)} MB)`,
          );
          return;
        } catch (fsErr) {
          // User cancelled or API failed, fall through to fallback
          if ((fsErr as Error).name === 'AbortError') {
            setStatus('Export cancelled.');
            return;
          }
          console.warn('File System Access API failed, using fallback:', fsErr);
        }
      }

      // Fallback: Use object URL with download attribute
      const url = URL.createObjectURL(mp4Blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      // Force download by setting target
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.style.display = 'none';
      document.body.appendChild(a);

      // Use a small delay to ensure the link is ready
      await new Promise((resolve) => setTimeout(resolve, 100));
      a.click();

      // Clean up after a delay to allow download to start
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 1000);

      setStatus(
        `Export complete! (${(mp4Blob.size / 1024 / 1024).toFixed(2)} MB) - Check your downloads folder.`,
      );
    } catch (err) {
      console.error('Export failed', err);
      setStatus('Export failed: ' + (err as Error).message);
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        height: '100vh',
        background: '#1e1e1e',
        color: '#fff',
      }}
    >
      {/* Left Panel: Input */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          borderRight: '1px solid #333',
          padding: '10px',
        }}
      >
        <div
          style={{
            marginBottom: '10px',
            display: 'flex',
            gap: '10px',
            alignItems: 'center',
          }}
        >
          <h2>Overlay Playground</h2>
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as 'svg' | 'canvas')}
            style={{
              padding: '5px',
              background: '#333',
              color: 'white',
              border: 'none',
            }}
          >
            <option value="svg">Mode: SVG/HTML (Declarative)</option>
            <option value="canvas">Mode: Canvas/JS (Imperative)</option>
          </select>
        </div>

        {/* File Upload */}
        <div
          style={{
            marginBottom: '15px',
            padding: '10px',
            background: '#333',
            borderRadius: '4px',
          }}
        >
          <label
            style={{
              display: 'block',
              marginBottom: '8px',
              fontWeight: 'bold',
            }}
          >
            1. Select Video
          </label>
          <input
            type="file"
            accept="video/mp4"
            onChange={handleFileChange}
            style={{ color: '#fff' }}
          />
          {file && (
            <div style={{ marginTop: '5px', fontSize: '12px', color: '#888' }}>
              Loaded: {file.name}
            </div>
          )}
        </div>

        {/* Status */}
        {status && (
          <div
            style={{
              padding: '10px',
              marginBottom: '10px',
              background: '#2a4a2a',
              borderRadius: '4px',
              fontSize: '14px',
            }}
          >
            {status}
          </div>
        )}

        <label style={{ marginBottom: '5px', fontWeight: 'bold' }}>
          2. Edit Overlay Code
        </label>
        <textarea
          value={code}
          onChange={(e) => setCode(e.target.value)}
          style={{
            flex: 1,
            background: '#111',
            color: '#0f0',
            fontFamily: 'monospace',
            padding: '10px',
            border: 'none',
            resize: 'none',
            fontSize: '14px',
          }}
          spellCheck={false}
        />

        <div style={{ marginTop: '10px' }}>
          <button
            onClick={handleRender}
            disabled={!videoLoaded}
            style={{
              padding: '10px 20px',
              background: videoLoaded ? '#007acc' : '#555',
              color: 'white',
              border: 'none',
              cursor: videoLoaded ? 'pointer' : 'not-allowed',
              fontWeight: 'bold',
            }}
          >
            3. Render Preview
          </button>
        </div>
      </div>

      {/* Right Panel: Preview */}
      <div
        style={{
          flex: 1,
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'flex-start',
          background: '#000',
          overflow: 'hidden',
          minWidth: 0,
        }}
      >
        <div
          style={{
            marginBottom: '10px',
            display: 'flex',
            gap: '10px',
            flexShrink: 0,
            zIndex: 10,
          }}
        >
          <button
            onClick={togglePlay}
            disabled={!videoLoaded}
            style={{
              background: videoLoaded ? '#4CAF50' : '#555',
              color: 'white',
              border: 'none',
              padding: '8px 16px',
              cursor: videoLoaded ? 'pointer' : 'not-allowed',
            }}
          >
            {isPlaying ? 'Pause' : '4. Play'}
          </button>
          <button
            onClick={handleExport}
            disabled={!videoLoaded}
            style={{
              background: videoLoaded ? '#FF9800' : '#555',
              color: 'white',
              border: 'none',
              padding: '8px 16px',
              cursor: videoLoaded ? 'pointer' : 'not-allowed',
            }}
          >
            5. Export Video
          </button>
        </div>

        <div
          ref={canvasRef}
          style={{
            flexShrink: 0,
            maxWidth: '100%',
            maxHeight: 'calc(100vh - 100px)',
            background: '#222',
            border: '1px solid #444',
          }}
        />
      </div>
    </div>
  );
}
