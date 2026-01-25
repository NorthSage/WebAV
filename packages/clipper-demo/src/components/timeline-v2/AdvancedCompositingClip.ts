import { IClip, MP4Clip } from '@webav/av-cliper';

export type CompositingMode =
  | 'BEHIND_SUBJECT'
  | 'INSIDE_SUBJECT'
  | 'INSIDE_AUTOFIT';

export type MaskConfig = {
  mode: CompositingMode;
  expansion: number; // Blur radius 0-20px
  density: number; // Alpha Threshold 0.0-1.0
  perspectiveX: number; // -1.0 to 1.0
  perspectiveY: number; // -1.0 to 1.0
  curvature: number; // -0.1 to 0.1
  debugMode: boolean;
};

// --- HELPER: Get Mask Bounding Box (Downsampled Scan) ---
function getMaskBounds(
  maskData: ImageData,
  sampleRate = 10,
): { top: number; bottom: number; left: number; right: number } | null {
  let top = Infinity,
    bottom = 0,
    left = Infinity,
    right = 0;
  let foundPixel = false;

  for (let y = 0; y < maskData.height; y += sampleRate) {
    for (let x = 0; x < maskData.width; x += sampleRate) {
      const idx = (y * maskData.width + x) * 4;
      if (maskData.data[idx + 3] > 128) {
        // Alpha threshold
        foundPixel = true;
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
        left = Math.min(left, x);
        right = Math.max(right, x);
      }
    }
  }

  return foundPixel ? { top, bottom, left, right } : null;
}

// --- CLASS: AdvancedCompositingClip ---
// Implements the "Sandwich Method" with:
// - Multiple compositing modes (BEHIND, INSIDE, AUTOFIT)
// - Perspective transforms
// - Text curvature (arc rendering)
// - Auto-fit bounding box
export class AdvancedCompositingClip implements IClip {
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

    this.ready = maskClip.ready.then(() => {
      return {
        width: width,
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
    const config = this.#config;
    const textCvs = this.textCvs;
    const textCtx = textCvs.getContext('2d', { willReadFrequently: true });
    if (!textCtx) return { audio: [], state: 'success' as const };

    // Clear previous frame
    textCtx.clearRect(0, 0, this.meta.width, this.meta.height);

    // --- STEP 2: Render Text Layer (Offscreen) ---
    textCtx.save();

    // Apply Perspective Transform
    if (config.perspectiveX !== 0 || config.perspectiveY !== 0) {
      textCtx.setTransform(
        1, // scaleX
        config.perspectiveY * 0.3, // skewY
        config.perspectiveX * 0.3, // skewX
        1, // scaleY
        0,
        0, // translate
      );
    }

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

    textCtx.restore();

    // --- STEP 3: Render Mask Layer (Offscreen) ---
    const maskFrame = await this.#maskClip.tick(time);
    const maskCvs = this.maskCvs;
    const maskCtx = maskCvs.getContext('2d', { willReadFrequently: true });

    if (!maskCtx) {
      if (maskFrame.video) maskFrame.video.close();
      return { audio: [], state: 'success' as const };
    }

    // --- ZERO-ORDER HOLD LOGIC ---
    let processedMaskData: ImageData | null = null;

    if (maskFrame.state === 'success' && maskFrame.video) {
      this.#hasValidMask = true;

      // A. Draw Raw Mask
      maskCtx.globalCompositeOperation = 'source-over';
      maskCtx.clearRect(0, 0, this.meta.width, this.meta.height);

      if (config.expansion > 0) {
        maskCtx.filter = `blur(${config.expansion}px)`;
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
      maskCtx.filter = 'none';

      // B. Apply Density (Threshold)
      const maskImageData = maskCtx.getImageData(
        0,
        0,
        this.meta.width,
        this.meta.height,
      );
      const data = maskImageData.data;
      const threshold = config.density * 255;

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const val = r > threshold ? 255 : 0;
        data[i + 3] = val;
      }
      maskCtx.putImageData(maskImageData, 0, 0);
      processedMaskData = maskImageData;

      maskFrame.video.close();
    } else {
      if (this.#hasValidMask) {
        // SAFE FALLBACK: Zero-Order Hold
        processedMaskData = maskCtx.getImageData(
          0,
          0,
          this.meta.width,
          this.meta.height,
        );
      } else {
        // No valid mask yet - hide text
        textCtx.clearRect(0, 0, this.meta.width, this.meta.height);
        return {
          video: await createImageBitmap(textCvs),
          audio: [],
          state: 'success' as const,
        };
      }
    }

    // --- STEP 3.5: Auto-Fit Logic (for INSIDE_AUTOFIT) ---
    if (config.mode === 'INSIDE_AUTOFIT' && processedMaskData) {
      const bounds = getMaskBounds(processedMaskData, 10);
      if (bounds) {
        const maskWidth = bounds.right - bounds.left;
        const maskHeight = bounds.bottom - bounds.top;

        // Re-render text with auto-fit scaling
        textCtx.clearRect(0, 0, this.meta.width, this.meta.height);
        textCtx.save();

        // Calculate scale factor (fit text into mask bounds with 90% padding)
        // For simplicity, we scale uniformly based on smaller dimension ratio
        const targetScale = Math.min(
          (maskWidth * 0.9) / this.meta.width,
          (maskHeight * 0.9) / this.meta.height,
          1.0,
        );

        // Translate to mask center and scale
        const maskCenterX = bounds.left + maskWidth / 2;
        const maskCenterY = bounds.top + maskHeight / 2;

        textCtx.translate(maskCenterX, maskCenterY);
        textCtx.scale(targetScale, targetScale);
        textCtx.translate(-this.meta.width / 2, -this.meta.height / 2);

        // Apply perspective if set
        if (config.perspectiveX !== 0 || config.perspectiveY !== 0) {
          textCtx.transform(
            1,
            config.perspectiveY * 0.3,
            config.perspectiveX * 0.3,
            1,
            0,
            0,
            0,
          );
        }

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
          console.error('Runtime error in Text Overlay (AutoFit):', e);
        }

        textCtx.restore();
      }
    }

    // --- Debug Mode ---
    if (config.debugMode) {
      return {
        video: await createImageBitmap(maskCvs),
        audio: [],
        state: 'success' as const,
      };
    }

    // --- STEP 4: Composite ---
    switch (config.mode) {
      case 'BEHIND_SUBJECT':
        // Text everywhere EXCEPT where mask is white (destination-out)
        textCtx.globalCompositeOperation = 'destination-out';
        break;
      case 'INSIDE_SUBJECT':
      case 'INSIDE_AUTOFIT':
        // Text ONLY where mask is white (destination-in)
        textCtx.globalCompositeOperation = 'destination-in';
        break;
    }

    textCtx.drawImage(maskCvs, 0, 0);
    textCtx.globalCompositeOperation = 'source-over';

    // --- STEP 5: Result ---
    return {
      video: await createImageBitmap(textCvs),
      audio: [],
      state: 'success' as const,
    };
  }

  async clone() {
    return new AdvancedCompositingClip(
      await this.#maskClip.clone(),
      this.#code,
      this.#config,
      this.meta.duration,
      this.meta.width,
      this.meta.height,
    ) as this;
  }

  async split(
    time: number,
  ): Promise<[AdvancedCompositingClip, AdvancedCompositingClip]> {
    const [m1, m2] = await this.#maskClip.split(time);
    // time is in microseconds, duration in seconds?
    // MP4Clip.split takes microseconds.
    // this.meta.duration is in seconds.
    const splitTimeSec = time / 1e6;

    const c1 = new AdvancedCompositingClip(
      m1,
      this.#code,
      this.#config,
      splitTimeSec,
      this.meta.width,
      this.meta.height,
    );

    const c2 = new AdvancedCompositingClip(
      m2,
      this.#code,
      this.#config,
      this.meta.duration - splitTimeSec,
      this.meta.width,
      this.meta.height,
    );

    return [c1, c2] as unknown as [this, this];
  }

  destroy() {
    this.#maskClip.destroy();
    this.#textCvs = null;
    this.#maskCvs = null;
  }
}
