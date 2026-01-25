import { AVCanvas } from '@webav/av-canvas';
import { MP4Clip, VisibleSprite } from '@webav/av-cliper';
import React, { useEffect, useRef, useState } from 'react';
import { generateMask, uploadVideo } from '../../utils/fal';
import { AdvancedCompositingClip, MaskConfig } from './AdvancedCompositingClip';
import { Asset } from './AssetLibrary';

interface TimelineOverlayModalProps {
  asset: Asset;
  initialCode?: string;
  initialConfig?: MaskConfig;
  initialMaskUrl?: string;
  onClose: () => void;
  onDone: (data: {
    maskUrl: string;
    overlayCode: string;
    config: MaskConfig;
  }) => void;
}

const DEFAULT_CODE = `// --- CONFIGURATION ---
const fontName = "Oswald";

// --- RENDER LOGIC ---
const text = "TEXT BEHIND";
ctx.font = \`900 \${width * 0.2}px "\${fontName}", sans-serif\`;
ctx.fillStyle = "white";
ctx.textAlign = "center";
ctx.textBaseline = "middle";

// Simple pulsing animation
const scale = 1 + Math.sin(time * 2) * 0.1;

ctx.save();
ctx.translate(width / 2, height / 2);
ctx.scale(scale, scale);
ctx.fillText(text, 0, 0);
ctx.restore();
`;

export const TimelineOverlayModal: React.FC<TimelineOverlayModalProps> = ({
  asset,
  initialCode,
  initialConfig,
  initialMaskUrl,
  onClose,
  onDone,
}) => {
  const [step, setStep] = useState<
    'config' | 'uploading' | 'processing' | 'editor'
  >(initialMaskUrl ? 'editor' : 'config');

  // Config State
  const [prompt, setPrompt] = useState('person');
  const [compositingStyle, setCompositingStyle] = useState<
    'BEHIND_SUBJECT' | 'INSIDE_AUTOFIT'
  >('BEHIND_SUBJECT');

  // Editor State
  const [code, setCode] = useState(initialCode || DEFAULT_CODE);
  const [showLumaMask, setShowLumaMask] = useState(false);
  const [previewTime, setPreviewTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [maskUrl, setMaskUrl] = useState<string | null>(initialMaskUrl || null);
  const [config, setConfig] = useState<MaskConfig>(
    initialConfig || {
      mode: 'BEHIND_SUBJECT',
      expansion: 0,
      density: 0.5,
      perspectiveX: 0,
      perspectiveY: 0,
      curvature: 0,
      debugMode: false,
    },
  );

  // Validation/Status
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Preview Refs
  const canvasRef = useRef<HTMLDivElement>(null);
  const avCanvasRef = useRef<AVCanvas | null>(null);
  const previewSpriteRef = useRef<VisibleSprite | null>(null);
  const bgSpriteRef = useRef<VisibleSprite | null>(null);

  // --- ACTIONS ---

  const handleGenerate = async () => {
    setErrorMsg('');
    try {
      if (!asset.file && !asset.url) {
        throw new Error('No valid source file found for this asset.');
      }

      // 1. Upload
      setStep('uploading');
      setStatusMsg('Generating mask...');
      let videoUrl = asset.url; // Use URL if available (e.g. public URL)

      if (asset.file) {
        videoUrl = await uploadVideo(asset.file);
      }

      if (!videoUrl) throw new Error('Failed to get video URL');

      // 2. Inference
      setStep('processing');
      setStatusMsg('Processing video...');
      const generatedMaskUrl = await generateMask(videoUrl, prompt);

      setMaskUrl(generatedMaskUrl);

      // Update config mode based on selection
      setConfig((prev) => ({
        ...prev,
        mode:
          compositingStyle === 'BEHIND_SUBJECT'
            ? 'BEHIND_SUBJECT'
            : 'INSIDE_AUTOFIT',
      }));

      setStep('editor');
    } catch (e: any) {
      console.error(e);
      setErrorMsg(e.message || 'An unknown error occurred.');
      setStep('config');
    }
  };

  // --- PREVIEW RENDERER ---
  useEffect(() => {
    if (step === 'editor' && maskUrl && canvasRef.current) {
      initPreview();
    }
    return () => {
      avCanvasRef.current?.destroy();
      avCanvasRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, maskUrl]);

  // NOTE: Removed auto-update on code/config changes to prevent layer duplication
  // Preview only updates on initial load and when user clicks "Apply Changes"

  const initPreview = async () => {
    if (!canvasRef.current || !maskUrl) return;

    // Reset time
    setPreviewTime(0);

    // Cleanup old canvas and sprites
    previewSpriteRef.current = null;
    bgSpriteRef.current = null;

    if (avCanvasRef.current) {
      try {
        avCanvasRef.current.destroy();
      } catch (e) {
        console.warn('Destroy error', e);
      }
      avCanvasRef.current = null;
    }

    const width = asset.width || 1280;
    const height = asset.height || 720;

    // Create Canvas
    avCanvasRef.current = new AVCanvas(canvasRef.current, {
      width,
      height,
      bgColor: '#000',
    });

    try {
      // Load Source
      let sourceClip;
      if (asset.file) {
        sourceClip = new MP4Clip(asset.file.stream());
      } else if (asset.url) {
        const resp = await fetch(asset.url);
        const blob = await resp.blob();
        sourceClip = new MP4Clip(blob.stream());
      }
      if (!sourceClip) return;

      await sourceClip.ready;

      // Add Background - Track it for cleanup
      const bgSprite = new VisibleSprite(await sourceClip.clone());
      bgSprite.zIndex = 0;
      await avCanvasRef.current.addSprite(bgSprite);
      bgSpriteRef.current = bgSprite;

      // Initial Overlay Render
      await updatePreviewLayer();

      // Listen to time updates for slider
      avCanvasRef.current.on('timeupdate', (t) => {
        setPreviewTime(t / 1e6);
      });
    } catch (e) {
      console.error('Preview Init Failed', e);
    }
  };

  const updatePreviewLayer = async () => {
    if (!avCanvasRef.current || !maskUrl) return;

    // Remove old sprite - robust cleanup
    if (previewSpriteRef.current) {
      try {
        avCanvasRef.current.removeSprite(previewSpriteRef.current);
      } catch (e) {
        console.warn('Could not remove old overlay sprite', e);
      }
      previewSpriteRef.current = null;
    }

    try {
      // Load mask clip (cache in real app)
      const resp = await fetch(maskUrl);
      const blob = await resp.blob();
      const maskClip = new MP4Clip(blob.stream());
      await maskClip.ready;

      let sprite: VisibleSprite;

      if (showLumaMask) {
        // Show Mask Only
        sprite = new VisibleSprite(maskClip);
      } else {
        // Composite
        const compClip = new AdvancedCompositingClip(
          maskClip,
          code,
          config,
          10e6, // Preview duration
          asset.width || 1280,
          asset.height || 720,
        );
        await compClip.ready;
        sprite = new VisibleSprite(compClip);
      }

      sprite.zIndex = 10;
      await avCanvasRef.current.addSprite(sprite);
      previewSpriteRef.current = sprite;
    } catch (e) {
      console.error('Overlay Update Failed', e);
    }
  };

  const togglePlay = () => {
    if (!avCanvasRef.current) return;
    if (isPlaying) {
      avCanvasRef.current.pause();
      setIsPlaying(false);
    } else {
      avCanvasRef.current.play({ start: previewTime * 1e6, end: 10e6 });
      setIsPlaying(true);
    }
  };

  const handleSeek = (t: number) => {
    setPreviewTime(t);
    if (avCanvasRef.current) {
      // Force preview
      if (typeof (avCanvasRef.current as any).previewFrame === 'function') {
        (avCanvasRef.current as any).previewFrame(t * 1e6);
      }
    }
  };

  // --- UI RENDER ---

  if (step === 'config') {
    return (
      <div style={styles.overlay}>
        <div style={styles.modal}>
          <h2>Add Text/Effects</h2>
          <p>Generate high-quality AI masks using Fal SAM 3.</p>

          <div style={styles.formGroup}>
            <label>Compositing Style</label>
            <div style={styles.radioGroup}>
              <label>
                <input
                  type="radio"
                  checked={compositingStyle === 'BEHIND_SUBJECT'}
                  onChange={() => setCompositingStyle('BEHIND_SUBJECT')}
                />
                Text Behind Subject
                <div style={styles.helper}>
                  Places text layer behind the detected object.
                </div>
              </label>
              <label>
                <input
                  type="radio"
                  checked={compositingStyle === 'INSIDE_AUTOFIT'}
                  onChange={() => setCompositingStyle('INSIDE_AUTOFIT')}
                />
                Autofit Inside Subject
                <div style={styles.helper}>
                  Confines text strictly inside the object.
                </div>
              </label>
            </div>
          </div>

          <div style={styles.formGroup}>
            <label>Object Prompt</label>
            <input
              style={styles.input}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. dancer, red car"
            />
            <div style={styles.helper}>
              Describe what to track. Use commas for multiple objects.
            </div>
          </div>

          {errorMsg && <div style={styles.error}>{errorMsg}</div>}

          <div style={styles.actions}>
            <button onClick={onClose} style={styles.secondaryBtn}>
              Cancel
            </button>
            <button onClick={handleGenerate} style={styles.primaryBtn}>
              Generate Mask
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'uploading' || step === 'processing') {
    return (
      <div style={styles.overlay}>
        <div style={styles.modal}>
          <div style={styles.spinner}></div>
          <h3>{statusMsg}</h3>
          <p>Please wait, this may take a moment...</p>
        </div>
      </div>
    );
  }

  // Editor View
  return (
    <div style={styles.overlay}>
      <div
        style={{
          ...styles.modal,
          width: '90vw',
          height: '90vh',
          maxWidth: 'none',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div style={styles.header}>
          <h2>Overlay Editor</h2>
          <div style={styles.actions}>
            <button onClick={onClose} style={styles.secondaryBtn}>
              Cancel
            </button>
            <button
              onClick={() =>
                onDone({ maskUrl: maskUrl!, overlayCode: code, config })
              }
              style={styles.primaryBtn}
            >
              Done
            </button>
          </div>
        </div>

        <div style={styles.editorContainer}>
          {/* Code Editor */}
          <div style={styles.pane}>
            <h3>Composition Code (JS)</h3>
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              style={styles.textarea}
              spellCheck={false}
            />
          </div>

          {/* Preview */}
          <div style={styles.pane}>
            <h3>Preview</h3>
            <div
              ref={canvasRef}
              style={{
                // Fit within the pane, preserving aspect ratio of the ASSET
                aspectRatio: `${asset.width || 1280}/${asset.height || 720}`,
                maxHeight: '60vh',
                maxWidth: '100%',
                height: 'auto',
                width: 'auto',
                background: '#000',
                margin: '0 auto',
                boxShadow: '0 0 10px rgba(0,0,0,0.3)',
              }}
            />

            {/* Timeline Controls */}
            <div
              style={{
                marginTop: '10px',
                display: 'flex',
                gap: '10px',
                alignItems: 'center',
              }}
            >
              <button onClick={togglePlay} style={styles.secondaryBtn}>
                {isPlaying ? 'Pause' : 'Play'}
              </button>
              <button
                onClick={updatePreviewLayer}
                style={{
                  ...styles.secondaryBtn,
                  background: '#4CAF50',
                  color: 'white',
                  fontWeight: 'bold',
                }}
              >
                Apply Changes
              </button>
              <input
                type="range"
                min="0"
                max="10"
                step="0.1"
                value={previewTime}
                onChange={(e) => handleSeek(parseFloat(e.target.value))}
                style={{ flex: 1 }}
              />
              <span>{previewTime.toFixed(1)}s</span>
            </div>

            {/* Quick Controls */}
            <div style={styles.controls}>
              <label>
                Effect Mode:
                <select
                  value={config.mode}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, mode: e.target.value as any }))
                  }
                >
                  <option value="BEHIND_SUBJECT">Behind Subject</option>
                  <option value="INSIDE_AUTOFIT">Inside Autofit</option>
                  <option value="INSIDE_SUBJECT">Inside (No Fit)</option>
                </select>
              </label>
              <label>
                Blur:{' '}
                <input
                  type="range"
                  min="0"
                  max="20"
                  value={config.expansion}
                  onChange={(e) =>
                    setConfig((p) => ({
                      ...p,
                      expansion: parseFloat(e.target.value),
                    }))
                  }
                />
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={showLumaMask}
                  onChange={(e) => setShowLumaMask(e.target.checked)}
                />
                Show Luma Mask
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- STYLES ---
const styles: Record<string, React.CSSProperties> = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0,0,0,0.8)',
    zIndex: 1000,
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    background: '#222',
    padding: '20px',
    borderRadius: '8px',
    color: '#fff',
    width: '500px',
    maxWidth: '90%',
    boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px',
  },
  formGroup: { marginBottom: '20px' },
  radioGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    marginTop: '10px',
  },
  input: {
    width: '100%',
    padding: '8px',
    marginTop: '5px',
    borderRadius: '4px',
    border: '1px solid #444',
    background: '#333',
    color: '#fff',
  },
  helper: { fontSize: '12px', color: '#aaa', marginTop: '4px' },
  actions: { display: 'flex', gap: '10px', justifyContent: 'flex-end' },
  primaryBtn: {
    padding: '10px 20px',
    background: '#4CAF50',
    color: '#fff',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
  },
  secondaryBtn: {
    padding: '10px 20px',
    background: '#444',
    color: '#fff',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
  },

  error: { color: '#ff6b6b', marginBottom: '15px' },

  editorContainer: {
    display: 'flex',
    flex: 1,
    gap: '20px',
    overflow: 'hidden',
  },
  pane: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
  },
  textarea: {
    flex: 1,
    background: '#1e1e1e',
    color: '#d4d4d4',
    fontFamily: 'monospace',
    padding: '10px',
    border: '1px solid #444',
    resize: 'none',
  },
  controls: {
    marginTop: '10px',
    display: 'flex',
    gap: '15px',
    alignItems: 'center',
  },

  spinner: {
    width: '40px',
    height: '40px',
    border: '4px solid #444',
    borderTop: '4px solid #4CAF50',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
    margin: '0 auto 20px',
  },
};
