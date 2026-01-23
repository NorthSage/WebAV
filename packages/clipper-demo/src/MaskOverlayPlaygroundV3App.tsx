import { AVCanvas } from '@webav/av-canvas';
import { IClip, MP4Clip, VisibleSprite } from '@webav/av-cliper';
import React, { useEffect, useRef, useState } from 'react';

// --- Default JS Code ---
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
  expansion: number; // Blur radius
  density: number; // Alpha Threshold
  debugMode: boolean; // Show mask only
};

// --- CLASS: HoldoutTextClip ---
// Implements the "Holdout Matte" (Sandwich Method)
// Layer 1: Background (Outside this clip, handled by main app)
// Layer 2: Text Generation
// Layer 3: Mask Video -> Modified -> "Punch Hole" in Text
// Layer 4: Composite (Result of this clip)
class HoldoutTextClip implements IClip {
  ready: Promise<{ width: number; height: number; duration: number }>;
  meta: { width: number; height: number; duration: number };

  #maskClip: MP4Clip;
  #config: MaskConfig;
  #userFunc: Function;
  #userState: any = {};
  #hasValidMask = false;

  // Cache reusable canvases
  #textCvs: OffscreenCanvas | null = null;
  #maskCvs: OffscreenCanvas | null = null;

  // Scoped copy of code for cloning
  #code: string;

  constructor(
    maskClip: MP4Clip,
    code: string,
    config: MaskConfig,
    duration: number,
    width: number,
    height: number,
  ) {
    this.#maskClip = maskClip;
    this.#config = config;
    this.#code = code;

    // Compile User Code
    this.#userFunc = new Function(
      'ctx',
      'width',
      'height',
      'time',
      'state',
      code,
    );

    this.ready = maskClip.ready.then((m) => {
      return {
        width: width, // Use provided width/height (usually from background video)
        height: height,
        duration: duration,
      };
    });

    this.meta = { width, height, duration };
  }

  // Lazy getters for optimized canvases
  get textCvs() {
    if (!this.#textCvs) {
      this.#textCvs = new OffscreenCanvas(this.meta.width, this.meta.height);
    }
    return this.#textCvs;
  }

  get maskCvs() {
    if (!this.#maskCvs) {
      this.#maskCvs = new OffscreenCanvas(this.meta.width, this.meta.height);
    }
    return this.#maskCvs;
  }

  async tick(time: number) {
    const textCvs = this.textCvs;
    const textCtx = textCvs.getContext('2d', { willReadFrequently: true });
    if (!textCtx) return { audio: [], state: 'success' as const };

    // Clear previous frame
    textCtx.clearRect(0, 0, this.meta.width, this.meta.height);

    // 1. Render Text Layer (Offscreen)
    try {
      const tSec = time / 1e6;
      this.#userFunc(
        textCtx,
        this.meta.width,
        this.meta.height,
        tSec,
        this.#userState,
      );
    } catch (e) {
      console.error('Runtime error in Text Overlay:', e);
    }

    // 2. Render Mask Layer (Offscreen)
    const maskFrame = await this.#maskClip.tick(time);
    const maskCvs = this.maskCvs;
    const maskCtx = maskCvs.getContext('2d', { willReadFrequently: true });

    if (!maskCtx) {
      // Critical error
      if (maskFrame.video) maskFrame.video.close();
      return { audio: [], state: 'success' as const };
    }

    // --- ZERO-ORDER HOLD LOGIC ---
    if (maskFrame.state === 'success' && maskFrame.video) {
      // We have a new valid frame. Update the cached mask canvas.
      this.#hasValidMask = true;

      // A. Draw Raw Mask
      maskCtx.globalCompositeOperation = 'source-over';
      maskCtx.clearRect(0, 0, this.meta.width, this.meta.height);

      if (this.#config.expansion > 0) {
        maskCtx.filter = `blur(${this.#config.expansion}px)`;
      } else {
        maskCtx.filter = 'none';
      }
      maskCtx.drawImage(
        maskFrame.video,
        0,
        0,
        this.meta.width,
        this.meta.height,
      );
      maskCtx.filter = 'none'; // Reset

      // B. Apply Density (Threshold)
      const maskImageData = maskCtx.getImageData(
        0,
        0,
        this.meta.width,
        this.meta.height,
      );
      const data = maskImageData.data;
      const threshold = this.#config.density * 255;

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const val = r > threshold ? 255 : 0;
        data[i + 3] = val;
      }
      maskCtx.putImageData(maskImageData, 0, 0);
      maskFrame.video.close();
    } else {
      // Mask frame missing or dropped.
      if (this.#hasValidMask) {
        // SAFE FALLBACK: Use the PREVIOUS mask frame (Zero-Order Hold).
        // We just skip drawing to maskCvs, so it retains the last valid image.
        // This prevents the text from "jumping" on top of the subject during frame drops.
      } else {
        // NO valid mask yet.
        // If we don't holdout, text will be on top.
        // Better to hide text until we have a mask.
        textCtx.clearRect(0, 0, this.meta.width, this.meta.height);
        return {
          video: await createImageBitmap(textCvs),
          audio: [],
          state: 'success' as const,
        };
      }
    }

    // 3. Debug Mode?
    if (this.#config.debugMode) {
      // Return just the mask (from current or held buffer)
      return {
        video: await createImageBitmap(maskCvs),
        audio: [],
        state: 'success' as const,
      };
    }

    // 4. Punch the Hole! (Compositing)
    textCtx.globalCompositeOperation = 'destination-out';
    textCtx.drawImage(maskCvs, 0, 0);
    textCtx.globalCompositeOperation = 'source-over'; // Reset

    // 5. Result
    return {
      video: await createImageBitmap(textCvs),
      audio: [], // Text has no audio
      state: 'success' as const,
    };
  }

  async clone() {
    // Note: Cloning resets the held mask state. This is acceptable as new clips start fresh.
    return new HoldoutTextClip(
      await this.#maskClip.clone(),
      this.#code,
      this.#config,
      this.meta.duration,
      this.meta.width,
      this.meta.height,
    ) as this;
  }

  destroy() {
    this.#maskClip.destroy();
    this.#textCvs = null;
    this.#maskCvs = null;
  }
}

// ... Main Component ...
export default function MaskOverlayPlaygroundV3App() {
  const [code, setCode] = useState<string>(defaultJs);
  const [isPlaying, setIsPlaying] = useState(false);

  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [maskFile, setMaskFile] = useState<File | null>(null);

  const [resourcesLoaded, setResourcesLoaded] = useState(false);
  const [status, setStatus] = useState('');

  // --- COMPOSITING CONFIG ---
  const maskConfigRef = useRef<MaskConfig>({
    expansion: 0,
    density: 0.5,
    debugMode: false,
  });

  // Force re-render for UI updates
  const [, setTick] = useState(0);

  const updateConfig = (updater: Partial<MaskConfig>) => {
    Object.assign(maskConfigRef.current, updater);
    setTick((t) => t + 1);
  };

  const canvasRef = useRef<HTMLDivElement>(null);
  const avCanvasRef = useRef<AVCanvas | null>(null);

  const [bottomSprite, setBottomSprite] = useState<VisibleSprite | null>(null);
  const [textSprite, setTextSprite] = useState<VisibleSprite | null>(null);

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
    setStatus('Fetching default assets (V3)...');
    try {
      // V3 DEFAULT ASSETS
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

      // 3. Layer 1: Background (Original Video)
      const bgSprite = new VisibleSprite(await vClip.clone());
      bgSprite.zIndex = 0;
      await avCanvasRef.current!.addSprite(bgSprite);
      setBottomSprite(bgSprite);

      setResourcesLoaded(true);
      setStatus(
        'Background Ready. Click "Render Preview" to build the Holdout Text Layer.',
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

  // --- RENDER TEXT + HOLDOUT LAYER ---
  const renderOverlay = async () => {
    if (
      !avCanvasRef.current ||
      !originalClipRef.current ||
      !maskClipRef.current
    )
      return;

    // Cleanup old text layer
    if (textSprite) {
      avCanvasRef.current.removeSprite(textSprite);
      setTextSprite(null);
    }

    setStatus('Rendering Holdout Text Layer...');

    try {
      // Need a clone of Mask for this clip
      const mClip = await maskClipRef.current.clone();

      const clip = new HoldoutTextClip(
        mClip,
        code,
        maskConfigRef.current,
        videoDurationRef.current,
        videoWidthRef.current,
        videoHeightRef.current,
      );

      await clip.ready;

      const sprite = new VisibleSprite(clip);
      sprite.zIndex = 10; // Top Layer
      await avCanvasRef.current.addSprite(sprite);
      setTextSprite(sprite);

      setStatus('Composite Ready!');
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

  // Export Logic (Ported from V1 for robustness)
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

      // CRITICAL FIX: Wrap in new Blob with correct MIME type
      const mp4Blob = new Blob([blob], { type: 'video/mp4' });
      const fileName = `holdout-export-${Date.now()}.mp4`;

      // 1. File System Access API (Recommended)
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

      // 2. Fallback Anchor (Classic Download)
      const url = URL.createObjectURL(mp4Blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();

      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 1000);

      setStatus(
        `Export Complete! (${(mp4Blob.size / 1024 / 1024).toFixed(2)} MB)`,
      );
    } catch (e) {
      console.error(e);
      setStatus('Export Error: ' + (e as Error).message);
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
        <h2>Mask Overlay Playground V3</h2>
        <h4 style={{ marginTop: 0, color: '#aaa' }}>
          Holdout Matte Pipeline (Shadow Halo Fix)
        </h4>

        {/* CONTROLS */}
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
            LOAD V3 ASSETS (Auto)
          </button>

          <div style={{ fontSize: '12px', marginBottom: '5px', color: '#aaa' }}>
            Or upload manually:
          </div>
          <label
            style={{ display: 'block', marginBottom: '5px', fontSize: '13px' }}
          >
            Original Video:
            <input
              type="file"
              accept="video/mp4"
              onChange={handleOrigChange}
              style={{ marginLeft: '5px' }}
            />
          </label>
          <label style={{ display: 'block', fontSize: '13px' }}>
            Mask Video (B&W):
            <input
              type="file"
              accept="video/mp4"
              onChange={handleMaskChange}
              style={{ marginLeft: '5px' }}
            />
          </label>

          <h4 style={{ marginBottom: '5px', marginTop: '15px' }}>
            Compositing Controls
          </h4>

          {/* EXPANSION */}
          <div style={{ marginBottom: '10px' }}>
            <label style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Holdout Expansion (Blur)</span>
              <span style={{ color: '#aaa' }}>
                {maskConfigRef.current.expansion}px
              </span>
            </label>
            <input
              type="range"
              min="0"
              max="20"
              step="1"
              value={maskConfigRef.current.expansion}
              onChange={(e) =>
                updateConfig({ expansion: parseInt(e.target.value) })
              }
              style={{ width: '100%' }}
            />
          </div>

          {/* DENSITY */}
          <div style={{ marginBottom: '10px' }}>
            <label style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Holdout Density (Thresh)</span>
              <span style={{ color: '#aaa' }}>
                {maskConfigRef.current.density.toFixed(2)}
              </span>
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={maskConfigRef.current.density}
              onChange={(e) =>
                updateConfig({ density: parseFloat(e.target.value) })
              }
              style={{ width: '100%' }}
            />
          </div>

          {/* DEBUG */}
          <div>
            <label>
              <input
                type="checkbox"
                checked={maskConfigRef.current.debugMode}
                onChange={(e) => updateConfig({ debugMode: e.target.checked })}
              />{' '}
              Show Holdout Mask Only (Debug)
            </label>
          </div>
        </div>

        {status && (
          <div
            style={{
              padding: '10px',
              marginBottom: '10px',
              background: '#2a4a2a',
              borderRadius: '4px',
            }}
          >
            {status}
          </div>
        )}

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
            {isPlaying ? 'Pause' : 'Play'}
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
            Export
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

// Fixed HoldoutTextClip Clone to include code
// (Monkey-patching logic in Class definition above for brevity,
//  implementing properly in file write)
