import { AVCanvas } from '@webav/av-canvas';
import { IClip, ImgClip, MP4Clip, VisibleSprite } from '@webav/av-cliper';
import { useEffect, useRef, useState } from 'react';

export default function OverlayPlaygroundApp() {
  const [mode, setMode] = useState<'svg' | 'canvas'>('svg');
  const [code, setCode] = useState<string>('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');

  const canvasRef = useRef<HTMLDivElement>(null);
  const avCanvasRef = useRef<AVCanvas | null>(null);
  const videoSpriteRef = useRef<VisibleSprite | null>(null);
  const overlaySpriteRef = useRef<VisibleSprite | null>(null);
  const videoDurationRef = useRef<number>(10e6); // Default 10s
  const rafIdRef = useRef<number | null>(null);
  const hiddenCanvasRef = useRef<HTMLCanvasElement | null>(null);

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
    initAVCanvas();
    return () => {
      avCanvasRef.current?.destroy();
      if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
    };
  }, []);

  const initAVCanvas = async () => {
    if (!canvasRef.current) return;
    if (avCanvasRef.current) avCanvasRef.current.destroy();

    const avCvs = new AVCanvas(canvasRef.current, {
      width: 1920,
      height: 1080,
      bgColor: '#000',
    });
    avCanvasRef.current = avCvs;

    try {
      const response = await fetch('/test.mp4');
      const blob = await response.blob();
      const clip = new MP4Clip(blob.stream());
      const meta = await clip.ready;
      videoDurationRef.current = meta.duration;

      const sprite = new VisibleSprite(clip);
      videoSpriteRef.current = sprite;
      // Force video to fill the canvas
      sprite.rect.w = 1920;
      sprite.rect.h = 1080;
      await avCvs.addSprite(sprite);
      avCvs.play({ start: 0 });
      setIsPlaying(true);
    } catch (e) {
      console.error('Failed to load base video', e);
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
    } catch (e) {
      console.error('Render SVG failed', e);
      alert('Error rendering SVG: ' + (e as Error).message);
    }
  };

  const renderCanvas = async (jsCode: string) => {
    if (!avCanvasRef.current) return;

    // Cleanup old overlay
    if (overlaySpriteRef.current) {
      avCanvasRef.current.removeSprite(overlaySpriteRef.current);
      overlaySpriteRef.current = null;
    }

    // We don't need a hidden canvas or RAF loop anymore for IClip approach
    // But we might want a temp canvas to validate the code first?
    // For now, let's wrap it directly in CustomCanvasClip

    class CustomCanvasClip implements IClip {
      ready: Promise<{ width: number; height: number; duration: number }>;
      meta = { width: 1920, height: 1080, duration: 10e6 };
      #userFunc: Function;
      #state: any = {}; // Persistent state for user code

      constructor(code: string, duration: number) {
        this.meta.duration = duration;
        // Function signature: (ctx, width, height, time, state)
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
        // Create a new OffscreenCanvas for this frame
        // Optimization: Could reuse canvas if IClip is stateful and valid
        const cvs = new OffscreenCanvas(this.meta.width, this.meta.height);
        const ctx = cvs.getContext('2d');
        if (!ctx) return { audio: [], state: 'success' as const };

        try {
          // Convert microsecond time to seconds for user convenience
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
          // Draw error on canvas?
        }

        return {
          video: await createImageBitmap(cvs),
          audio: [],
          state: 'success' as const,
        };
      }

      async clone() {
        return new CustomCanvasClip(jsCode, this.meta.duration) as this;
      }

      destroy() {}
    }

    try {
      const clip = new CustomCanvasClip(jsCode, videoDurationRef.current);
      await clip.ready;

      const sprite = new VisibleSprite(clip);
      sprite.zIndex = 10;
      sprite.time.duration = videoDurationRef.current;

      await avCanvasRef.current.addSprite(sprite);
      overlaySpriteRef.current = sprite;
    } catch (e) {
      console.error('Render Canvas failed', e);
      alert('Error rendering Canvas: ' + (e as Error).message);
    }
  };

  const handleRender = async () => {
    console.log('Render triggered for mode:', mode);
    if (mode === 'svg') {
      await renderSvg(code);
    } else {
      await renderCanvas(code);
    }
  };

  const togglePlay = () => {
    if (!avCanvasRef.current) return;
    if (isPlaying) {
      avCanvasRef.current.pause();
    } else {
      // @ts-ignore - time exists at runtime but might be missing in type definition
      avCanvasRef.current.play({ start: avCanvasRef.current.time });
    }
    setIsPlaying(!isPlaying);
  };

  const handleExport = async () => {
    if (!avCanvasRef.current) return;
    try {
      const combinator = await avCanvasRef.current.createCombinator();
      const stream = combinator.output();
      const response = new Response(stream);
      const blob = await response.blob();
      const mp4Blob = new Blob([blob], { type: 'video/mp4' });
      console.log('Exporting Blob:', mp4Blob.size, mp4Blob.type);
      const url = URL.createObjectURL(mp4Blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `overlay-export-${Date.now()}.mp4`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Export failed', err);
      alert('Export failed: ' + (err as Error).message);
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
            style={{
              padding: '10px 20px',
              background: '#007acc',
              color: 'white',
              border: 'none',
              cursor: 'pointer',
              fontWeight: 'bold',
            }}
          >
            Render Preview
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
          justifyContent: 'center',
          background: '#000',
        }}
      >
        <div style={{ marginBottom: '10px', display: 'flex', gap: '10px' }}>
          <button
            onClick={() =>
              setAspectRatio(aspectRatio === '16:9' ? '9:16' : '16:9')
            }
          >
            Aspect: {aspectRatio}
          </button>
          <button onClick={togglePlay}>{isPlaying ? 'Pause' : 'Play'}</button>
          <button onClick={handleExport}>Export Video</button>
        </div>

        <div
          ref={canvasRef}
          style={{
            width: aspectRatio === '16:9' ? '100%' : 'auto',
            height: aspectRatio === '9:16' ? '80%' : 'auto',
            aspectRatio: aspectRatio.replace(':', '/'),
            background: '#222',
            border: '1px solid #444',
          }}
        />
      </div>
    </div>
  );
}
