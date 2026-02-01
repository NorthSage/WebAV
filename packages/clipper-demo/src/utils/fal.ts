import { fal } from '@fal-ai/client';

// Lazy initialization to prevent top-level crashes
const initFal = () => {
  try {
    // const key = import.meta.env.VITE_FAL_KEY;
    // if (key) {
    fal.config({ proxyUrl: '/api/fal/proxy' });
    // } else {
    //   console.warn('VITE_FAL_KEY is missing. Fal AI features will fail.');
    // }
  } catch (e) {
    console.error('Failed to initialize Fal client:', e);
  }
};

export class FalMaskGenerationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FalMaskGenerationError';
  }
}

/**
 * Uploads a video file to Fal AI's temporary storage.
 * @param file The video file to upload.
 * @returns The public URL of the uploaded file.
 */
export async function uploadVideo(file: File): Promise<string> {
  // 100MB warning threshold (soft limit for browser logic)
  if (file.size > 100 * 1024 * 1024) {
    console.warn('File size exceeds 100MB, upload might be slow.');
  }

  try {
    initFal();
    const url = await fal.storage.upload(file);
    return url;
  } catch (error) {
    console.error('Fal Upload Error:', error);
    throw new Error('Failed to upload video to Fal AI.');
  }
}

/**
 * Generates a segmentation mask video using Fal AI's SAM 3 model.
 * @param videoUrl Public URL of the input video.
 * @param prompt Text prompt for objects to track (e.g. "person, dog").
 * @returns The URL of the generated mask video.
 */
export async function generateMask(
  videoUrl: string,
  prompt: string,
): Promise<string> {
  try {
    initFal();
    const result: any = await fal.subscribe('fal-ai/sam-3/video', {
      input: {
        video_url: videoUrl,
        prompt: prompt,
        point_prompts: [],
        box_prompts: [],
        apply_mask: false, // We want the mask video explicitly
        detection_threshold: 0.5,
      },
      logs: true,
      onQueueUpdate: (update) => {
        if (update.status === 'IN_PROGRESS') {
          update.logs.map((log) => log.message).forEach(console.log);
        }
      },
    });

    if (result && result.data && result.data.video && result.data.video.url) {
      return result.data.video.url;
    } else {
      throw new FalMaskGenerationError(
        'Fal AI returned success but no video URL found.',
      );
    }
  } catch (error) {
    console.error('Fal Inference Error:', error);
    if (error instanceof FalMaskGenerationError) {
      throw error;
    }
    // Handle specific API errors if needed, otherwise generic
    throw new FalMaskGenerationError(
      'Failed to generate mask. Please check your prompt or try again.',
    );
  }
}
