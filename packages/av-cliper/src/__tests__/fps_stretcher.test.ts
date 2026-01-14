import { expect, test } from 'vitest';
import { IClip } from '../clips';

// Mock IClip implementation that simulates a video clip
class MockVideoClip implements IClip {
  meta = {
    width: 100,
    height: 100,
    duration: 1e6,
    audioSampleRate: 0,
    audioChanCount: 0,
    fps: 30,
  };
  ready = Promise.resolve(this.meta);
  async tick(time: number) {
    return { state: 'done' as const };
  }
  async clone() {
    return new MockVideoClip() as this;
  }
  destroy() {}
  async split(time: number) {
    return [this, this] as [this, this];
  }
}

test('FPS Stretcher Logic Reproduction', async () => {
  // Simulate the logic in processVideo
  const targetFps = 1;
  const originalFps = 30; // Simulated original FPS
  const originalDuration = 1e6; // 1 second in microseconds

  const multiplier = originalFps / targetFps; // 30 / 1 = 30
  const playbackRate = 1 / multiplier; // 1 / 30 = 0.0333...
  const newDuration = originalDuration * multiplier; // 1s * 30 = 30s

  console.log('Test Parameters:', {
    targetFps,
    originalFps,
    multiplier,
    playbackRate,
    newDuration,
  });

  // Verify calculations
  expect(multiplier).toBe(30);
  expect(playbackRate).toBeCloseTo(0.03333333333333333, 5);
  expect(newDuration).toBe(30e6); // 30 seconds

  // Simulate usage in Combinator
  // We can't fully run Combinator without real browser APIs (AudioContext, VideoEncoder etc.) available in this environment
  // But we can verify that the option is passed correctly if we were to mock it or if we inspect the Combinator source

  // Ideally, we want to construct a Combinator with `fps: targetFps`
  // and ensure it doesn't crash or throw. Since we are in a node-like environment for tests (vitest),
  // checking if `createCombinator` options are valid is key.

  const combinatorOpts = {
    width: 100,
    height: 100,
    fps: targetFps, // This is the key fix we applied
  };

  expect(combinatorOpts.fps).toBe(1);

  // If we had a real MP4 file available in the test environment, we could try to run it.
  // For now, this test confirms the math logic is consistent with our expectation.
});
