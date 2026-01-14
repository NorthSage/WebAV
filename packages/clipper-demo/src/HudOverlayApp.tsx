import { AVCanvas } from '@webav/av-canvas';
import { ImgClip, MP4Clip, VisibleSprite } from '@webav/av-cliper';
import React, { useRef, useState } from 'react';
import './HudOverlay.css';

export default function HudOverlayApp() {
  const [file, setFile] = useState<File | null>(null);
  const [processing, setProcessing] = useState(false);
  const canvasRef = useRef<HTMLDivElement>(null);
  const avCanvasRef = useRef<AVCanvas | null>(null);

  // 1. Static Base Layer (Grid, corners, static text)
  const getBaseSvg = () => `
    <svg width="1920" height="1080" viewBox="0 0 1920 1080" xmlns="http://www.w3.org/2000/svg">
        <defs>
            <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="2.5" result="coloredBlur"/>
                <feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge>
            </filter>
        </defs>
        <g stroke="#ff0000" fill="none" stroke-width="2" style="mix-blend-mode: screen;">
            <g stroke-opacity="0.1" stroke-width="1">
                <path d="M0,540 L1920,540 M960,0 L960,1080" />
                <circle cx="960" cy="540" r="250" />
                <circle cx="960" cy="540" r="450" />
            </g>
            <g stroke-width="4" filter="url(#glow)" stroke-opacity="0.8">
                <path d="M100,300 L100,100 L300,100" />
                <path d="M1620,100 L1820,100 L1820,300" />
                <path d="M1820,780 L1820,980 L1620,980" />
                <path d="M300,980 L100,980 L100,780" />
            </g>
            <g filter="url(#glow)">
                <path d="M940,540 L900,540" stroke-width="3" />
                <path d="M980,540 L1020,540" stroke-width="3" />
                <path d="M960,520 L960,480" stroke-width="3" />
                <path d="M960,560 L960,600" stroke-width="3" />
                <circle cx="960" cy="540" r="10" stroke-width="2" fill="#ff0000" fill-opacity="0.3" />
            </g>
            <g stroke-opacity="0.4" stroke-width="1">
                <path d="M120,320 L120,760" />
                <rect x="130" y="320" width="10" height="50" fill="#ff0000" fill-opacity="0.2" />
                <rect x="130" y="380" width="10" height="30" fill="#ff0000" fill-opacity="0.2" />
                <rect x="130" y="420" width="10" height="80" fill="#ff0000" fill-opacity="0.4" />
                <path d="M1800,320 L1800,760" />
                <path d="M1780,540 L1800,540" />
                <text x="1750" y="545" fill="#ff0000" font-size="14" text-anchor="end" font-family="Arial" stroke="none">ALT 4500</text>
            </g>
             <g transform="translate(810, 80)" stroke-opacity="0.5">
                <path d="M0,0 L300,0" stroke-width="2" />
                <path d="M0,0 L0,10" />
                <path d="M75,0 L75,5" />
                <path d="M150,0 L150,15" stroke-width="2"/>
                <path d="M225,0 L225,5" />
                <path d="M300,0 L300,10" />
                <text x="150" y="35" fill="#ff0000" font-size="16" text-anchor="middle" font-family="Arial" stroke="none">NW 330</text>
            </g>
        </g>
    </svg>`;

  // 2. Slow Ring (Outer)
  // Centered at 960, 540 in a full frame for easy rotation center alignment
  const getRingSlowSvg = () => `
    <svg width="1920" height="1080" viewBox="0 0 1920 1080" xmlns="http://www.w3.org/2000/svg">
      <g stroke="#ff0000" fill="none" stroke-width="2" style="mix-blend-mode: screen;">
        <circle cx="960" cy="540" r="150" stroke-dasharray="60 40" stroke-width="2" stroke-opacity="0.6"/>
        <circle cx="960" cy="540" r="160" stroke-dasharray="10 10" stroke-width="1" opacity="0.5" stroke-opacity="0.6"/>
      </g>
    </svg>`;

  // 3. Fast Ring (Inner)
  const getRingFastSvg = () => `
    <svg width="1920" height="1080" viewBox="0 0 1920 1080" xmlns="http://www.w3.org/2000/svg">
      <g stroke="#ff0000" fill="none" stroke-width="2" style="mix-blend-mode: screen;">
         <path d="M960,490 A50,50 0 0,1 1010,540" stroke-width="4" stroke-opacity="0.8"/>
         <path d="M960,590 A50,50 0 0,1 910,540" stroke-width="4" stroke-opacity="0.8"/>
      </g>
    </svg>`;

  // 4. Target Acquired Box (Blinking)
  const getTargetBoxSvg = () => `
     <svg width="1920" height="1080" viewBox="0 0 1920 1080" xmlns="http://www.w3.org/2000/svg">
      <g stroke="#ff0000" fill="none" stroke-width="2" style="mix-blend-mode: screen;">
        <g transform="translate(760, 850)">
            <path d="M0,0 L400,0 L380,50 L20,50 Z" fill="#ff0000" fill-opacity="0.1" stroke-width="2" />
            <rect x="20" y="60" width="360" height="5" fill="#ff0000" stroke="none"/>
            <text x="200" y="35" fill="#ff0000" font-size="24" text-anchor="middle" font-family="Arial" font-weight="bold" stroke="none" style="text-shadow: 0 0 5px #ff0000;">TARGET ACQUIRED</text>
        </g>
        <rect x="910" y="490" width="100" height="100" stroke="#ff0000" stroke-width="1" stroke-dasharray="20 80" />
      </g>
    </svg>`;

  const createLayer = async (svgStr: string, meta: { duration: number }) => {
    console.log('Creating layer from SVG string length:', svgStr.length);
    const blob = new Blob([svgStr], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    console.log('Blob URL created:', url);

    const img = new Image();
    img.src = url;
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = (e) => {
        console.error('Image load failed', e);
        reject(e);
      };
    });
    console.log('Image loaded successfully');

    const bmp = await createImageBitmap(img);
    console.log('Bitmap created:', bmp.width, bmp.height);

    const clip = new ImgClip(bmp);
    await clip.ready;

    const sprite = new VisibleSprite(clip);
    sprite.time.duration = meta.duration;

    URL.revokeObjectURL(url);
    return sprite;
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const f = e.target.files[0];
      setFile(f);
      try {
        await initAVCanvas(f);
      } catch (err) {
        console.error('Init failed:', err);
      }
    }
  };

  const initAVCanvas = async (videoFile: File) => {
    if (avCanvasRef.current) avCanvasRef.current.destroy();
    if (canvasRef.current) {
      canvasRef.current.innerHTML = '';

      console.log('Initializing clip from file:', videoFile.name);
      const clip = new MP4Clip(videoFile.stream());
      const meta = await clip.ready;
      console.log('Video ready', meta);

      const avCvs = new AVCanvas(canvasRef.current, {
        width: 1920,
        height: 1080,
        bgColor: '#000',
      });
      avCanvasRef.current = avCvs;

      // 1. Video
      const vidSprite = new VisibleSprite(clip);
      await avCvs.addSprite(vidSprite);

      try {
        // 2. Base Layer
        const baseSprite = await createLayer(getBaseSvg(), meta);
        await avCvs.addSprite(baseSprite);

        // 3. Ring Slow (Rotate CW 20s)
        const ringSlow = await createLayer(getRingSlowSvg(), meta);
        // 2PI radians = 360 degrees.
        // 20s for full rotation.
        ringSlow.setAnimation(
          {
            '0%': { angle: 0 },
            '100%': { angle: Math.PI * 2 },
          },
          { duration: 20e6, iterCount: Infinity },
        );
        await avCvs.addSprite(ringSlow);

        // 4. Ring Fast (Rotate CCW 5s)
        const ringFast = await createLayer(getRingFastSvg(), meta);
        ringFast.setAnimation(
          {
            '0%': { angle: Math.PI * 2 },
            '100%': { angle: 0 },
          },
          { duration: 5e6, iterCount: Infinity },
        );
        await avCvs.addSprite(ringFast);

        // 5. Target Box (Blink 1s)
        const targetBox = await createLayer(getTargetBoxSvg(), meta);
        targetBox.setAnimation(
          {
            '0%': { opacity: 1 },
            '50%': { opacity: 0.3 },
            '100%': { opacity: 1 },
          },
          { duration: 1e6, iterCount: Infinity },
        );
        await avCvs.addSprite(targetBox);

        console.log('All layers added');
        avCvs.play({ start: 0 });
      } catch (e) {
        console.error('Error creating layers:', e);
        // Fallback if one layer fails
        avCvs.play({ start: 0 });
      }
    }
  };

  const handleExport = async () => {
    if (!avCanvasRef.current) return;
    setProcessing(true);
    try {
      const combinator = await avCanvasRef.current.createCombinator();
      const stream = combinator.output();
      const response = new Response(stream);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'hud-overlay-test.mp4';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      alert('Error exporting');
    }
    setProcessing(false);
  };

  const handleLoadSample = async () => {
    try {
      const response = await fetch('/test.mp4');
      const blob = await response.blob();
      const file = new File([blob], 'test.mp4', { type: 'video/mp4' });
      setFile(file);
      await initAVCanvas(file);
    } catch (e) {
      console.error('Sample load failed', e);
    }
  };

  return (
    <div className="container" style={{ color: 'white', padding: 20 }}>
      <h1>Target Acquired HUD Experiment</h1>
      <div style={{ marginBottom: 20 }}>
        <input type="file" accept="video/mp4" onChange={handleFileChange} />
        <button onClick={handleLoadSample} style={{ marginLeft: 10 }}>
          Load Sample Video
        </button>
        <button
          onClick={handleExport}
          disabled={processing}
          style={{ marginLeft: 10 }}
        >
          {processing ? 'Exporting...' : 'Export Video'}
        </button>
      </div>

      <div style={{ display: 'flex', gap: 20 }}>
        <div style={{ flex: 1 }}>
          <h3>WebAV Canvas (Overlay)</h3>
          <div
            ref={canvasRef}
            style={{ width: '100%', aspectRatio: '16/9', background: '#222' }}
          />
        </div>
      </div>

      <div style={{ marginTop: 20 }}>
        <h3>Components Preview</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ border: '1px solid #444', width: 300 }}>
            <p>Base</p>
            <div
              dangerouslySetInnerHTML={{
                __html: getBaseSvg().replace(
                  'width="1920" height="1080"',
                  'width="100%" height="auto"',
                ),
              }}
            />
          </div>
          <div style={{ border: '1px solid #444', width: 300 }}>
            <p>Rings</p>
            <div
              dangerouslySetInnerHTML={{
                __html: getRingSlowSvg().replace(
                  'width="1920" height="1080"',
                  'width="100%" height="auto"',
                ),
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
