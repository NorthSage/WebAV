import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@webav/av-cliper': path.resolve(__dirname, '../av-cliper/src/index.ts'),
      '@webav/av-canvas': path.resolve(__dirname, '../av-canvas/src/index.ts'),
      '@webav/av-recorder': path.resolve(
        __dirname,
        '../av-recorder/src/index.ts',
      ),
    },
  },
  server: {
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    },
    fs: {
      allow: ['../../'],
    },
  },
  optimizeDeps: {
    exclude: ['@webav/av-cliper', '@webav/av-canvas'],
  },
  build: {
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, 'index.html'),
        multiplier: path.resolve(__dirname, 'multiplier.html'),
        fps_stretcher: path.resolve(__dirname, 'fps_stretcher.html'),
        timeline: path.resolve(__dirname, 'timeline.html'),
        timeline_v2: path.resolve(__dirname, 'timeline_v2.html'),
        hud_overlay: path.resolve(__dirname, 'hud_overlay.html'),
        overlay_playground: path.resolve(__dirname, 'overlay_playground.html'),
        mask_overlay_playground: path.resolve(
          __dirname,
          'mask_overlay_playground.html',
        ),
        mask_overlay_playground_v4: path.resolve(
          __dirname,
          'mask_overlay_playground_v4.html',
        ),
      },
    },
  },
});
