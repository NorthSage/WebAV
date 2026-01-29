// vite.config.ts
import react from "file:///C:/Users/alexi/OneDrive/Documentos/GitHub/WebAV/node_modules/.pnpm/@vitejs+plugin-react@4.0.0__c1fa53079549aaf570b979c050bd30c9/node_modules/@vitejs/plugin-react/dist/index.mjs";
import path from "path";
import { defineConfig } from "file:///C:/Users/alexi/OneDrive/Documentos/GitHub/WebAV/node_modules/.pnpm/vite@4.5.2_@types+node@24.0_8ff3cf8a924a84d6727c1b5422541c0c/node_modules/vite/dist/node/index.js";
var __vite_injected_original_dirname = "C:\\Users\\alexi\\OneDrive\\Documentos\\GitHub\\WebAV\\packages\\clipper-demo";
var vite_config_default = defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@webav/av-cliper": path.resolve(__vite_injected_original_dirname, "../av-cliper/src/index.ts"),
      "@webav/av-canvas": path.resolve(__vite_injected_original_dirname, "../av-canvas/src/index.ts"),
      "@webav/av-recorder": path.resolve(
        __vite_injected_original_dirname,
        "../av-recorder/src/index.ts"
      )
    }
  },
  server: {
    headers: {
      "Cross-Origin-Opener-Policy": "same-origin",
      "Cross-Origin-Embedder-Policy": "require-corp"
    },
    fs: {
      allow: ["../../"]
    }
  },
  optimizeDeps: {
    exclude: ["@webav/av-cliper", "@webav/av-canvas"]
  },
  build: {
    rollupOptions: {
      input: {
        main: path.resolve(__vite_injected_original_dirname, "index.html"),
        multiplier: path.resolve(__vite_injected_original_dirname, "multiplier.html"),
        fps_stretcher: path.resolve(__vite_injected_original_dirname, "fps_stretcher.html"),
        timeline: path.resolve(__vite_injected_original_dirname, "timeline.html"),
        timeline_v2: path.resolve(__vite_injected_original_dirname, "timeline_v2.html"),
        hud_overlay: path.resolve(__vite_injected_original_dirname, "hud_overlay.html"),
        overlay_playground: path.resolve(__vite_injected_original_dirname, "overlay_playground.html"),
        mask_overlay_playground: path.resolve(
          __vite_injected_original_dirname,
          "mask_overlay_playground.html"
        ),
        mask_overlay_playground_v4: path.resolve(
          __vite_injected_original_dirname,
          "mask_overlay_playground_v4.html"
        )
      }
    }
  }
});
export {
  vite_config_default as default
};
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidml0ZS5jb25maWcudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImNvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lID0gXCJDOlxcXFxVc2Vyc1xcXFxhbGV4aVxcXFxPbmVEcml2ZVxcXFxEb2N1bWVudG9zXFxcXEdpdEh1YlxcXFxXZWJBVlxcXFxwYWNrYWdlc1xcXFxjbGlwcGVyLWRlbW9cIjtjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfZmlsZW5hbWUgPSBcIkM6XFxcXFVzZXJzXFxcXGFsZXhpXFxcXE9uZURyaXZlXFxcXERvY3VtZW50b3NcXFxcR2l0SHViXFxcXFdlYkFWXFxcXHBhY2thZ2VzXFxcXGNsaXBwZXItZGVtb1xcXFx2aXRlLmNvbmZpZy50c1wiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9pbXBvcnRfbWV0YV91cmwgPSBcImZpbGU6Ly8vQzovVXNlcnMvYWxleGkvT25lRHJpdmUvRG9jdW1lbnRvcy9HaXRIdWIvV2ViQVYvcGFja2FnZXMvY2xpcHBlci1kZW1vL3ZpdGUuY29uZmlnLnRzXCI7aW1wb3J0IHJlYWN0IGZyb20gJ0B2aXRlanMvcGx1Z2luLXJlYWN0JztcclxuaW1wb3J0IHBhdGggZnJvbSAncGF0aCc7XHJcbmltcG9ydCB7IGRlZmluZUNvbmZpZyB9IGZyb20gJ3ZpdGUnO1xyXG5cclxuLy8gaHR0cHM6Ly92aXRlanMuZGV2L2NvbmZpZy9cclxuZXhwb3J0IGRlZmF1bHQgZGVmaW5lQ29uZmlnKHtcclxuICBwbHVnaW5zOiBbcmVhY3QoKV0sXHJcbiAgcmVzb2x2ZToge1xyXG4gICAgYWxpYXM6IHtcclxuICAgICAgJ0B3ZWJhdi9hdi1jbGlwZXInOiBwYXRoLnJlc29sdmUoX19kaXJuYW1lLCAnLi4vYXYtY2xpcGVyL3NyYy9pbmRleC50cycpLFxyXG4gICAgICAnQHdlYmF2L2F2LWNhbnZhcyc6IHBhdGgucmVzb2x2ZShfX2Rpcm5hbWUsICcuLi9hdi1jYW52YXMvc3JjL2luZGV4LnRzJyksXHJcbiAgICAgICdAd2ViYXYvYXYtcmVjb3JkZXInOiBwYXRoLnJlc29sdmUoXHJcbiAgICAgICAgX19kaXJuYW1lLFxyXG4gICAgICAgICcuLi9hdi1yZWNvcmRlci9zcmMvaW5kZXgudHMnLFxyXG4gICAgICApLFxyXG4gICAgfSxcclxuICB9LFxyXG4gIHNlcnZlcjoge1xyXG4gICAgaGVhZGVyczoge1xyXG4gICAgICAnQ3Jvc3MtT3JpZ2luLU9wZW5lci1Qb2xpY3knOiAnc2FtZS1vcmlnaW4nLFxyXG4gICAgICAnQ3Jvc3MtT3JpZ2luLUVtYmVkZGVyLVBvbGljeSc6ICdyZXF1aXJlLWNvcnAnLFxyXG4gICAgfSxcclxuICAgIGZzOiB7XHJcbiAgICAgIGFsbG93OiBbJy4uLy4uLyddLFxyXG4gICAgfSxcclxuICB9LFxyXG4gIG9wdGltaXplRGVwczoge1xyXG4gICAgZXhjbHVkZTogWydAd2ViYXYvYXYtY2xpcGVyJywgJ0B3ZWJhdi9hdi1jYW52YXMnXSxcclxuICB9LFxyXG4gIGJ1aWxkOiB7XHJcbiAgICByb2xsdXBPcHRpb25zOiB7XHJcbiAgICAgIGlucHV0OiB7XHJcbiAgICAgICAgbWFpbjogcGF0aC5yZXNvbHZlKF9fZGlybmFtZSwgJ2luZGV4Lmh0bWwnKSxcclxuICAgICAgICBtdWx0aXBsaWVyOiBwYXRoLnJlc29sdmUoX19kaXJuYW1lLCAnbXVsdGlwbGllci5odG1sJyksXHJcbiAgICAgICAgZnBzX3N0cmV0Y2hlcjogcGF0aC5yZXNvbHZlKF9fZGlybmFtZSwgJ2Zwc19zdHJldGNoZXIuaHRtbCcpLFxyXG4gICAgICAgIHRpbWVsaW5lOiBwYXRoLnJlc29sdmUoX19kaXJuYW1lLCAndGltZWxpbmUuaHRtbCcpLFxyXG4gICAgICAgIHRpbWVsaW5lX3YyOiBwYXRoLnJlc29sdmUoX19kaXJuYW1lLCAndGltZWxpbmVfdjIuaHRtbCcpLFxyXG4gICAgICAgIGh1ZF9vdmVybGF5OiBwYXRoLnJlc29sdmUoX19kaXJuYW1lLCAnaHVkX292ZXJsYXkuaHRtbCcpLFxyXG4gICAgICAgIG92ZXJsYXlfcGxheWdyb3VuZDogcGF0aC5yZXNvbHZlKF9fZGlybmFtZSwgJ292ZXJsYXlfcGxheWdyb3VuZC5odG1sJyksXHJcbiAgICAgICAgbWFza19vdmVybGF5X3BsYXlncm91bmQ6IHBhdGgucmVzb2x2ZShcclxuICAgICAgICAgIF9fZGlybmFtZSxcclxuICAgICAgICAgICdtYXNrX292ZXJsYXlfcGxheWdyb3VuZC5odG1sJyxcclxuICAgICAgICApLFxyXG4gICAgICAgIG1hc2tfb3ZlcmxheV9wbGF5Z3JvdW5kX3Y0OiBwYXRoLnJlc29sdmUoXHJcbiAgICAgICAgICBfX2Rpcm5hbWUsXHJcbiAgICAgICAgICAnbWFza19vdmVybGF5X3BsYXlncm91bmRfdjQuaHRtbCcsXHJcbiAgICAgICAgKSxcclxuICAgICAgfSxcclxuICAgIH0sXHJcbiAgfSxcclxufSk7XHJcbiJdLAogICJtYXBwaW5ncyI6ICI7QUFBbVosT0FBTyxXQUFXO0FBQ3JhLE9BQU8sVUFBVTtBQUNqQixTQUFTLG9CQUFvQjtBQUY3QixJQUFNLG1DQUFtQztBQUt6QyxJQUFPLHNCQUFRLGFBQWE7QUFBQSxFQUMxQixTQUFTLENBQUMsTUFBTSxDQUFDO0FBQUEsRUFDakIsU0FBUztBQUFBLElBQ1AsT0FBTztBQUFBLE1BQ0wsb0JBQW9CLEtBQUssUUFBUSxrQ0FBVywyQkFBMkI7QUFBQSxNQUN2RSxvQkFBb0IsS0FBSyxRQUFRLGtDQUFXLDJCQUEyQjtBQUFBLE1BQ3ZFLHNCQUFzQixLQUFLO0FBQUEsUUFDekI7QUFBQSxRQUNBO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBQUEsRUFDQSxRQUFRO0FBQUEsSUFDTixTQUFTO0FBQUEsTUFDUCw4QkFBOEI7QUFBQSxNQUM5QixnQ0FBZ0M7QUFBQSxJQUNsQztBQUFBLElBQ0EsSUFBSTtBQUFBLE1BQ0YsT0FBTyxDQUFDLFFBQVE7QUFBQSxJQUNsQjtBQUFBLEVBQ0Y7QUFBQSxFQUNBLGNBQWM7QUFBQSxJQUNaLFNBQVMsQ0FBQyxvQkFBb0Isa0JBQWtCO0FBQUEsRUFDbEQ7QUFBQSxFQUNBLE9BQU87QUFBQSxJQUNMLGVBQWU7QUFBQSxNQUNiLE9BQU87QUFBQSxRQUNMLE1BQU0sS0FBSyxRQUFRLGtDQUFXLFlBQVk7QUFBQSxRQUMxQyxZQUFZLEtBQUssUUFBUSxrQ0FBVyxpQkFBaUI7QUFBQSxRQUNyRCxlQUFlLEtBQUssUUFBUSxrQ0FBVyxvQkFBb0I7QUFBQSxRQUMzRCxVQUFVLEtBQUssUUFBUSxrQ0FBVyxlQUFlO0FBQUEsUUFDakQsYUFBYSxLQUFLLFFBQVEsa0NBQVcsa0JBQWtCO0FBQUEsUUFDdkQsYUFBYSxLQUFLLFFBQVEsa0NBQVcsa0JBQWtCO0FBQUEsUUFDdkQsb0JBQW9CLEtBQUssUUFBUSxrQ0FBVyx5QkFBeUI7QUFBQSxRQUNyRSx5QkFBeUIsS0FBSztBQUFBLFVBQzVCO0FBQUEsVUFDQTtBQUFBLFFBQ0Y7QUFBQSxRQUNBLDRCQUE0QixLQUFLO0FBQUEsVUFDL0I7QUFBQSxVQUNBO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUNGLENBQUM7IiwKICAibmFtZXMiOiBbXQp9Cg==
