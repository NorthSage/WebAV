import { AVCanvas } from '@webav/av-canvas';
import { IClip, MP4Clip, VisibleSprite } from '@webav/av-cliper';
import React, { useEffect, useRef, useState } from 'react';

// --- Default JS Code (Provided by User) ---
const defaultJs = `// --- CONFIGURATION ---
// I recommend installing "Oswald" or "Bebas Neue" from Google Fonts for this look.
// If not installed, it falls back to Impact/Arial.
const fontName = "Oswald";

// --- 1. DATA SOURCE ---
const data = {
  "segments": [
    {
      "text": "Later on you comin’ out your pants then",
      "start": 0.319,
      "end": 2.519,
      "words": [
        { "text": "Later", "start": 0.319, "end": 0.62 },
        { "text": "on", "start": 0.659, "end": 0.779 },
        { "text": "you", "start": 0.8, "end": 0.939 },
        { "text": "comin’", "start": 0.959, "end": 1.24 },
        { "text": "out", "start": 1.279, "end": 1.459 },
        { "text": "your", "start": 1.5, "end": 1.659 },
        { "text": "pants", "start": 1.779, "end": 2.179 },
        { "text": "then", "start": 2.24, "end": 2.519 }
      ]
    },
    {
      "text": "We gonna have a good time just you and I",
      "start": 2.519,
      "end": 4.939,
      "words": [
        { "text": "We", "start": 2.519, "end": 2.639 },
        { "text": "gonna", "start": 2.659, "end": 2.899 },
        { "text": "have", "start": 2.98, "end": 3.099 },
        { "text": "a", "start": 3.179, "end": 3.199 },
        { "text": "good", "start": 3.259, "end": 3.48 },
        { "text": "time", "start": 3.539, "end": 3.96 },
        { "text": "just", "start": 4, "end": 4.199 },
        { "text": "you", "start": 4.239, "end": 4.359 },
        { "text": "and", "start": 4.399, "end": 4.519 },
        { "text": "I", "start": 4.619, "end": 4.939 }
      ]
    },
    {
      "text": "Doing everything there is she’s a Gemini",
      "start": 5,
      "end": 7.059,
      "words": [
        { "text": "Doing", "start": 5, "end": 5.279 },
        { "text": "everything", "start": 5.319, "end": 5.699 },
        { "text": "there", "start": 5.719, "end": 5.859 },
        { "text": "is", "start": 5.9, "end": 6.079 },
        { "text": "she’s", "start": 6.119, "end": 6.299 },
        { "text": "a", "start": 6.359, "end": 6.479 },
        { "text": "Gemini", "start": 6.539, "end": 7.059 }
      ]
    },
    {
      "text": "She got two sides and I’m one of a kind",
      "start": 7.139,
      "end": 9.5,
      "words": [
        { "text": "She", "start": 7.139, "end": 7.279 },
        { "text": "got", "start": 7.319, "end": 7.539 },
        { "text": "two", "start": 7.579, "end": 7.719 },
        { "text": "sides", "start": 7.839, "end": 8.399 },
        { "text": "and", "start": 8.44, "end": 8.539 },
        { "text": "I’m", "start": 8.599, "end": 8.739 },
        { "text": "one", "start": 8.78, "end": 8.899 },
        { "text": "of", "start": 8.92, "end": 9.019 },
        { "text": "a", "start": 9.039, "end": 9.119 },
        { "text": "kind", "start": 9.199, "end": 9.5 }
      ]
    },
    {
      "text": "Now lemme tell you what’s on my mind",
      "start": 9.739,
      "end": 11.22,
      "words": [
        { "text": "Now", "start": 9.739, "end": 9.84 },
        { "text": "lemme", "start": 9.899, "end": 10.139 },
        { "text": "tell", "start": 10.179, "end": 10.34 },
        { "text": "you", "start": 10.359, "end": 10.5 },
        { "text": "what’s", "start": 10.539, "end": 10.76 },
        { "text": "on", "start": 10.8, "end": 10.86 },
        { "text": "my", "start": 10.9, "end": 11 },
        { "text": "mind", "start": 11.059, "end": 11.22 }
      ]
    }
  ]
};

// --- 2. HELPERS ---
// Cinematic "Ease Out Expo" for sharp, professional movement
function easeOutExpo(x) {
    return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

// Editorial Sizing Logic
function getWordScale(word) {
    // Make nouns/verbs HUGE, fillers tiny
    if (word.length <= 3 && !["TWO", "ONE"].includes(word)) return 0.7; // Filler
    if (["PANTS", "GEMINI", "KIND", "MIND", "TIME", "SIDES"].includes(word)) return 1.8; // Hero Words
    return 1.1; // Standard
}

// --- 3. RENDER LOGIC ---
ctx.clearRect(0, 0, width, height);
ctx.textBaseline = "middle";
ctx.textAlign = "center"; // Centered relative to the calculated anchor

// Identify Active Segment (Buffer 0.8s)
const activeSegmentIndex = data.segments.findIndex(seg =>
    time >= seg.start && time <= (seg.end + 0.8)
);

if (activeSegmentIndex !== -1) {
    const segment = data.segments[activeSegmentIndex];
    const rawWords = segment.words;

    // --- STEP A: POSITIONING ---
    // Centered in the video frame
    const startY = height * 0.5; // Center Y
    const anchorX = width * 0.5; // Center X

    // --- STEP B: LAYOUT MEASUREMENT ---
    const baseFontSize = width * 0.2; // Much Larger Font Size (20% of width)
    const lineHeight = baseFontSize * 1.1; // Line height for multi-line
    const maxLineWidth = width * 0.8; // Max width for text block

    let currentLineWidth = 0;
    let currentLineIndex = 0;
    const lines = [[]]; // Array of lines, each line is an array of words

    // Logic to break words into lines
    rawWords.forEach((w, i) => {
        const text = w.text.toUpperCase();
        // Scale Logic
        const sizeMod = getWordScale(text);
        // Fallback font stack if Oswald isn't installed
        const currentFont = \`900 \${baseFontSize * sizeMod}px "\${fontName}", "Impact", "Arial Black", sans-serif\`;

        ctx.font = currentFont;
        const metrics = ctx.measureText(text);
        const wordWidth = metrics.width;

        // Check if word fits on current line
        if (currentLineWidth + wordWidth > maxLineWidth && lines[currentLineIndex].length > 0) {
            // Move to next line
            currentLineIndex++;
            lines[currentLineIndex] = [];
            currentLineWidth = 0;
        }

        // Editorial Stagger (Vertical offset) - simplified for centered block
        const yOffset = 0;

        const wObj = {
            ...w,
            width: wordWidth,
            display: text,
            font: currentFont,
            yOffset: yOffset,
            sizeMod: sizeMod
        };

        lines[currentLineIndex].push(wObj);
        // Add spacing (approximate space width)
        currentLineWidth += wordWidth + (baseFontSize * 0.3);
    });

    // Calculate total block height to center vertically
    const totalBlockHeight = lines.length * lineHeight;
    const blockStartY = startY - (totalBlockHeight / 2) + (lineHeight / 2); // Adjust to start drawing from first line baseline approx

    // --- STEP C: DRAW LOOP ---
    lines.forEach((line, lineIndex) => {
        // Calculate total width of the line to center it horizontally
        let lineWidth = 0;
        line.forEach(w => lineWidth += w.width + (baseFontSize * 0.15)); // consistent spacing
        lineWidth -= (baseFontSize * 0.15); // remove last space

        let currentX = anchorX - (lineWidth / 2);
        const lineY = blockStartY + (lineIndex * lineHeight);

        line.forEach((wordObj, i) => {
             const animDur = 0.4; // Slower, smoother entry
            let p = (time - wordObj.start) / animDur;
            if (p > 1) p = 1;
            if (p < 0) p = 0;

            if (p > 0) {
                ctx.save();

                // --- TRANSFORM: PERSPECTIVE SKEW ---
                const wordCenterX = currentX + (wordObj.width / 2);
                const wordCenterY = lineY + wordObj.yOffset;

                // 1. Position
                ctx.translate(wordCenterX, wordCenterY);

                // 2. Skew & Rotate (The "Depth" Effect)
                // Shear X by -0.2 to lean it back slightly, Rotate -3deg to match perspective
                ctx.transform(1, 0, -0.2, 1, 0, 0);
                ctx.rotate(-3 * Math.PI / 180);

                // 3. Animation: Slide Up + Opacity
                const ease = easeOutExpo(p);
                const slideUp = (1 - ease) * (baseFontSize * 1.5);
                ctx.translate(0, slideUp);

                // Scale Settle
                const scaleAnim = 1 * (0.8 + (0.2 * ease));
                ctx.scale(scaleAnim, scaleAnim);

                // --- STYLE: HIGH END EDITORIAL ---
                ctx.font = wordObj.font;
                ctx.textAlign = "center";

                // A. Heavy Drop Shadow (Atmospheric Depth)
                ctx.shadowColor = "rgba(0, 0, 0, 0.6)";
                ctx.shadowBlur = 15;
                ctx.shadowOffsetX = 5;
                ctx.shadowOffsetY = 5;

                // B. Text Fill (Pure White)
                ctx.fillStyle = "#FFFFFF";
                ctx.globalAlpha = ease; // Fade in
                ctx.fillText(wordObj.display, 0, 0);

                // C. Optional: Subtle Highlight for "3D Edge" feel (if word is big)
                if (wordObj.sizeMod > 1.2) {
                    ctx.shadowBlur = 0;
                    ctx.shadowOffsetX = 0;
                    ctx.shadowOffsetY = 0;
                    ctx.lineWidth = 1.5;
                    ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
                    ctx.strokeText(wordObj.display, 0, 0);
                }

                ctx.restore();
            }
            // Advance Cursor for next word in line
            currentX += wordObj.width + (baseFontSize * 0.15);
        });
    });
}
`;

// --- CONFIG TYPE ---
type MaskConfig = {
  blurEnabled: boolean;
  blurAmount: number;
  thresholdEnabled: boolean;
  thresholdAmount: number;
};

// --- CLASS: MaskedVideoClip ---
// Composites an Original Video and a Mask Video.
// Uses the Red channel of the Mask Video to determine opacity (Luma Mask).
// IMPLEMENTS "BLUR & CRUSH" to fix matte holes.
// Accepts a mutable config object to allow real-time tuning.
class MaskedVideoClip implements IClip {
  ready: Promise<{ width: number; height: number; duration: number }>;
  meta: { width: number; height: number; duration: number };
  #originalClip: MP4Clip;
  #maskClip: MP4Clip;
  #config: MaskConfig;

  constructor(originalClip: MP4Clip, maskClip: MP4Clip, config: MaskConfig) {
    this.#originalClip = originalClip;
    this.#maskClip = maskClip;
    this.#config = config;

    // We assume both clips are ready or we wait for them?
    // The MP4Clip properties are async. We'll wrap them.
    this.ready = Promise.all([originalClip.ready, maskClip.ready]).then(
      ([meta1, meta2]) => {
        // Use original dimensions
        return {
          width: meta1.width,
          height: meta1.height,
          duration: Math.min(meta1.duration, meta2.duration),
        };
      },
    );

    this.meta = { width: 0, height: 0, duration: 0 }; // Initial dummy, updated after ready
    this.ready.then((m) => (this.meta = m));
  }

  async tick(time: number) {
    const [originalFrame, maskFrame] = await Promise.all([
      this.#originalClip.tick(time),
      this.#maskClip.tick(time),
    ]);

    if (originalFrame.state !== 'success' || !originalFrame.video)
      return { audio: [], state: 'done' as const };
    if (maskFrame.state !== 'success' || !maskFrame.video)
      return { audio: [], state: 'done' as const };

    const width = this.meta.width;
    const height = this.meta.height;

    // Create an offscreen canvas to process the mask processing
    const cvs = new OffscreenCanvas(width, height);
    const ctx = cvs.getContext('2d', { willReadFrequently: true });

    if (!ctx) return { audio: [], state: 'success' as const };

    // 1. Draw Original Video
    ctx.drawImage(originalFrame.video, 0, 0, width, height);

    // 2. Get ImageData to manipulate pixels (Luma Masking)
    const frameData = ctx.getImageData(0, 0, width, height);
    const data = frameData.data;

    // 3. Draw Mask Video on a separate canvas to get its pixel data
    const maskCvs = new OffscreenCanvas(width, height);
    const maskCtx = maskCvs.getContext('2d', { willReadFrequently: true });
    if (!maskCtx) return { audio: [], state: 'success' as const };

    // --- TECHNIQUE: BLUR (Dilation) ---
    // Blur the mask slightly to expand white areas and fill holes.
    if (this.#config.blurEnabled) {
      maskCtx.filter = `blur(${this.#config.blurAmount}px)`;
    }
    maskCtx.drawImage(maskFrame.video, 0, 0, width, height);
    maskCtx.filter = 'none';

    const maskData = maskCtx.getImageData(0, 0, width, height).data;

    // 4. Apply Mask with CRUSH (Threshold)
    for (let i = 0; i < data.length; i += 4) {
      // Use Red channel of mask as alpha
      const maskVal = maskData[i];

      let alpha = maskVal;

      // --- TECHNIQUE: CRUSH (Threshold) ---
      // If the pixel is even slightly white (gray from blue), make it FULL VISIBLE (255).
      if (this.#config.thresholdEnabled) {
        // If pixel value > threshold -> Set Alpha to 255.
        // Else -> Set Alpha to 0.
        alpha = maskVal > this.#config.thresholdAmount ? 255 : 0;
      }

      // If maskVal is 255 (White), alpha = 255 (Opaque).
      // If maskVal is 0 (Black), alpha = 0 (Transparent).
      data[i + 3] = alpha;
    }

    // 5. Put data back
    ctx.putImageData(frameData, 0, 0);

    // cleanup
    originalFrame.video.close();
    maskFrame.video.close();

    return {
      video: await createImageBitmap(cvs),
      audio: [], // Use audio from original? For now silence for the overlay layer.
      state: 'success' as const,
    };
  }

  async clone() {
    return new MaskedVideoClip(
      await this.#originalClip.clone(),
      await this.#maskClip.clone(),
      this.#config,
    ) as this;
  }

  destroy() {
    this.#originalClip.destroy();
    this.#maskClip.destroy();
  }
}

export default function MaskOverlayPlaygroundV2App() {
  const [code, setCode] = useState<string>(defaultJs);
  const [isPlaying, setIsPlaying] = useState(false);

  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [maskFile, setMaskFile] = useState<File | null>(null);

  const [resourcesLoaded, setResourcesLoaded] = useState(false);
  const [status, setStatus] = useState('');

  // --- MASK CONFIG ---
  // Using a Ref to allow the Clip to read updates without re-instantiation
  // Using State to drive the UI
  const maskConfigRef = useRef<MaskConfig>({
    blurEnabled: true,
    blurAmount: 4,
    thresholdEnabled: true,
    thresholdAmount: 20,
  });

  // Force re-render for UI updates
  const [, setTick] = useState(0);

  const updateConfig = (updater: Partial<MaskConfig>) => {
    Object.assign(maskConfigRef.current, updater);
    setTick((t) => t + 1);
  };

  const canvasRef = useRef<HTMLDivElement>(null);
  const avCanvasRef = useRef<AVCanvas | null>(null);

  // Three Layers
  const bottomSpriteRef = useRef<VisibleSprite | null>(null); // Original
  const middleSpriteRef = useRef<VisibleSprite | null>(null); // Overlay
  const topSpriteRef = useRef<VisibleSprite | null>(null); // Masked (Foreground)

  const videoDurationRef = useRef<number>(10e6); // Default 10s
  const videoWidthRef = useRef<number>(1920);
  const videoHeightRef = useRef<number>(1080);

  const originalClipRef = useRef<MP4Clip | null>(null);
  const maskClipRef = useRef<MP4Clip | null>(null);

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

  const loadLocalAssets = async () => {
    setStatus('Fetching test assets...');
    try {
      // UPDATED ASSETS
      const vidRes = await fetch('/MASKtest/Video_Generation_Request.mp4');
      const maskRes = await fetch('/MASKtest/Masktestvideo1.mp4');

      if (!vidRes.ok || !maskRes.ok) throw new Error('Failed to fetch assets');

      const vidBlob = await vidRes.blob();
      const maskBlob = await maskRes.blob();

      const vidFile = new File([vidBlob], 'Video_Generation_Request.mp4', {
        type: 'video/mp4',
      });
      const maskFile = new File([maskBlob], 'Masktestvideo1.mp4', {
        type: 'video/mp4',
      });

      setOriginalFile(vidFile);
      setMaskFile(maskFile);

      await setupSystem(vidFile, maskFile);
    } catch (e) {
      console.error(e);
      setStatus('Error loading assets: ' + (e as Error).message);
    }
  };

  const setupSystem = async (vFile: File, mFile: File) => {
    setStatus('Initializing clips...');
    try {
      // 1. Prepare Clips
      const vClip = new MP4Clip(vFile.stream());
      const mClip = new MP4Clip(mFile.stream());

      const [vMeta, mMeta] = await Promise.all([vClip.ready, mClip.ready]);

      originalClipRef.current = vClip;
      maskClipRef.current = mClip;

      videoDurationRef.current = vMeta.duration;
      videoWidthRef.current = vMeta.width;
      videoHeightRef.current = vMeta.height;

      // 2. Init Canvas
      initCanvas(vMeta.width, vMeta.height);
      console.log('Canvas initialized', vMeta);

      // 3. Bottom Layer: Original Video
      const bottomSprite = new VisibleSprite(await vClip.clone());
      bottomSprite.zIndex = 0;
      await avCanvasRef.current!.addSprite(bottomSprite);
      bottomSpriteRef.current = bottomSprite;

      // 4. Middle Layer: Initial render handled by user trigger, but we can init empty?
      // We will render it on "Render Preview" call.

      // 5. Top Layer: Masked Video
      setStatus('Processing mask layer (this might take a moment)...');
      const maskedClip = new MaskedVideoClip(
        await vClip.clone(),
        await mClip.clone(),
        maskConfigRef.current, // Pass the mutable config
      );
      await maskedClip.ready;

      const topSprite = new VisibleSprite(maskedClip);
      topSprite.zIndex = 20; // High Z-Index to stay on top
      await avCanvasRef.current!.addSprite(topSprite);
      topSpriteRef.current = topSprite;

      setResourcesLoaded(true);
      setStatus(
        'System Ready! Click "Render Preview" to build the overlay layer.',
      );
    } catch (e) {
      console.error(e);
      setStatus('Setup failed: ' + (e as Error).message);
    }
  };

  const handleOrigChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      setOriginalFile(e.target.files[0]);
      if (maskFile) setupSystem(e.target.files[0], maskFile);
    }
  };

  const handleMaskChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      setMaskFile(e.target.files[0]);
      if (originalFile) setupSystem(originalFile, e.target.files[0]);
    }
  };

  // --- RENDER MIDDLE LAYER ---
  const renderOverlay = async () => {
    if (!avCanvasRef.current) return;

    // Cleanup old overlay
    if (middleSpriteRef.current) {
      avCanvasRef.current.removeSprite(middleSpriteRef.current);
      middleSpriteRef.current = null;
    }

    setStatus('Rendering overlay layer...');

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
          console.error('Runtime error in Overlay:', e);
        }

        return {
          video: await createImageBitmap(cvs),
          audio: [],
          state: 'success' as const,
        };
      }
      async clone() {
        return new CustomCanvasClip(
          code,
          this.meta.duration,
          this.meta.width,
          this.meta.height,
        ) as this;
      }
      destroy() {}
    }

    try {
      const clip = new CustomCanvasClip(
        code,
        videoDurationRef.current,
        videoWidthRef.current,
        videoHeightRef.current,
      );
      await clip.ready;

      const sprite = new VisibleSprite(clip);
      sprite.zIndex = 10; // Middle Layer
      sprite.time.duration = videoDurationRef.current;

      await avCanvasRef.current.addSprite(sprite);
      middleSpriteRef.current = sprite;

      setStatus('Overlay rendered! Ready to Play.');
    } catch (e) {
      setStatus('Error rendering overlay: ' + (e as Error).message);
    }
  };

  const togglePlay = () => {
    if (!avCanvasRef.current || !resourcesLoaded) return;
    if (isPlaying) {
      avCanvasRef.current.pause();
      setStatus('Paused.');
    } else {
      avCanvasRef.current.play({ start: 0 });
      setStatus('Playing...');
    }
    setIsPlaying(!isPlaying);
  };

  // --- EXPORT LOGIC (Copied & Adapted) ---
  const handleExport = async () => {
    if (!avCanvasRef.current || !resourcesLoaded) {
      setStatus('Please load resources first.');
      return;
    }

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

      if (blob.size === 0) throw new Error('Generated file is empty');

      const mp4Blob = new Blob([blob], { type: 'video/mp4' });
      const fileName = `sandwich-export-${Date.now()}.mp4`;

      // 1. File System Access API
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
          if ((fsErr as Error).name === 'AbortError') {
            setStatus('Export cancelled.');
            return;
          }
          console.warn('File System API failed, using fallback.', fsErr);
        }
      }

      // 2. Fallback Anchor
      const url = URL.createObjectURL(mp4Blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.style.display = 'none';
      document.body.appendChild(a);

      await new Promise((resolve) => setTimeout(resolve, 100));
      a.click();

      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 1000);

      setStatus(
        `Export complete! (${(mp4Blob.size / 1024 / 1024).toFixed(2)} MB)`,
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
      {/* Left Panel */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          borderRight: '1px solid #333',
          padding: '10px',
        }}
      >
        <h2>Mask Overlay Playground V2</h2>
        <h4 style={{ marginTop: 0, color: '#aaa' }}>
          Fixing Matte Artifacts (Blur & Crush)
        </h4>

        {/* Controls */}
        <div
          style={{
            marginBottom: '15px',
            padding: '10px',
            background: '#333',
            borderRadius: '4px',
          }}
        >
          <button
            onClick={loadLocalAssets}
            style={{
              width: '100%',
              marginBottom: '10px',
              padding: '8px',
              cursor: 'pointer',
              background: '#e91e63',
              color: 'white',
              border: 'none',
              fontWeight: 'bold',
            }}
          >
            LOAD TEST ASSETS (Auto)
          </button>

          <div style={{ fontSize: '12px', marginBottom: '5px' }}>
            Or upload manually:
          </div>
          <label style={{ display: 'block', marginBottom: '5px' }}>
            Original Video:
            <input
              type="file"
              accept="video/mp4"
              onChange={handleOrigChange}
              style={{ marginLeft: '5px' }}
            />
          </label>
          <label style={{ display: 'block' }}>
            Mask Video (B&W):
            <input
              type="file"
              accept="video/mp4"
              onChange={handleMaskChange}
              style={{ marginLeft: '5px' }}
            />
          </label>
        </div>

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

        {/* --- MASK TUNING CONTROLS --- */}
        <div
          style={{
            marginBottom: '15px',
            padding: '10px',
            background: '#333',
            borderRadius: '4px',
          }}
        >
          <h4 style={{ marginTop: 0, marginBottom: '10px' }}>Mask Tuning</h4>

          {/* BLUR CONTROL */}
          <div style={{ marginBottom: '10px' }}>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <span>
                <input
                  type="checkbox"
                  checked={maskConfigRef.current.blurEnabled}
                  onChange={(e) =>
                    updateConfig({ blurEnabled: e.target.checked })
                  }
                />{' '}
                Blur (Dilation)
              </span>
              <span style={{ fontSize: '0.8em', color: '#aaa' }}>
                {maskConfigRef.current.blurAmount}px
              </span>
            </label>
            <input
              type="range"
              min="0"
              max="20"
              step="1"
              value={maskConfigRef.current.blurAmount}
              disabled={!maskConfigRef.current.blurEnabled}
              onChange={(e) =>
                updateConfig({ blurAmount: parseInt(e.target.value) })
              }
              style={{ width: '100%' }}
            />
          </div>

          {/* THRESHOLD CONTROL */}
          <div>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <span>
                <input
                  type="checkbox"
                  checked={maskConfigRef.current.thresholdEnabled}
                  onChange={(e) =>
                    updateConfig({ thresholdEnabled: e.target.checked })
                  }
                />{' '}
                Crush (Threshold)
              </span>
              <span style={{ fontSize: '0.8em', color: '#aaa' }}>
                Level {maskConfigRef.current.thresholdAmount}
              </span>
            </label>
            <input
              type="range"
              min="0"
              max="255"
              step="1"
              value={maskConfigRef.current.thresholdAmount}
              disabled={!maskConfigRef.current.thresholdEnabled}
              onChange={(e) =>
                updateConfig({ thresholdAmount: parseInt(e.target.value) })
              }
              style={{ width: '100%' }}
            />
            <div style={{ fontSize: '0.7em', color: '#888', marginTop: '2px' }}>
              Higher = Less "Holes", Cleaner Edges
            </div>
          </div>
        </div>

        <label style={{ marginBottom: '5px', fontWeight: 'bold' }}>
          Overlay Code (Middle Layer)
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
            onClick={renderOverlay}
            disabled={!resourcesLoaded}
            style={{
              padding: '10px 20px',
              background: resourcesLoaded ? '#007acc' : '#555',
              color: 'white',
              border: 'none',
              cursor: resourcesLoaded ? 'pointer' : 'not-allowed',
              fontWeight: 'bold',
              width: '100%',
            }}
          >
            Render Preview
          </button>
        </div>
      </div>

      {/* Right Panel */}
      <div
        style={{
          flex: 1,
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          background: '#000',
          overflow: 'hidden',
        }}
      >
        <div style={{ marginBottom: '10px', display: 'flex', gap: '10px' }}>
          <button
            onClick={togglePlay}
            disabled={!resourcesLoaded}
            style={{
              background: resourcesLoaded ? '#4CAF50' : '#555',
              color: 'white',
              border: 'none',
              padding: '8px 16px',
              cursor: resourcesLoaded ? 'pointer' : 'not-allowed',
            }}
          >
            {isPlaying ? 'Pause' : 'Play Result'}
          </button>
          <button
            onClick={handleExport}
            disabled={!resourcesLoaded}
            style={{
              background: resourcesLoaded ? '#FF9800' : '#555',
              color: 'white',
              border: 'none',
              padding: '8px 16px',
              cursor: resourcesLoaded ? 'pointer' : 'not-allowed',
            }}
          >
            Export Video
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
