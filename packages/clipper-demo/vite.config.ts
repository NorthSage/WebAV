import react from '@vitejs/plugin-react';
import https from 'https';
import path from 'path';
import { URL } from 'url';
import { defineConfig, loadEnv } from 'vite';

// Custom Plugin to ensure middleware is registered
const falProxyPlugin = (env) => ({
  name: 'configure-server',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      // Manual Proxy Logic for Fal.ai
      if (req.url?.startsWith('/api/fal/proxy')) {
        // console.log('>> [FalProxyPlugin] Intercepted:', req.url);

        const targetUrlHeader = req.headers['x-fal-target-url'];
        let targetHost = 'queue.fal.run';
        // Remove prefix from the request URL to get the path intended for upstream
        // But wait, req.url in Vite middleware (global) is the full path.
        // The x-fal-target-url usually contains the full desired URL.

        let targetPath = req.url.replace('/api/fal/proxy', '');

        if (targetUrlHeader) {
          try {
            const u = new URL(targetUrlHeader);
            // Logic to separate Storage (alpha/rest) from Inference (queue)
            if (u.host.includes('alpha') || u.host.includes('rest')) {
              targetHost = 'rest.fal.ai';
            } else {
              targetHost = 'queue.fal.run';
            }
            // Use the path from the target URL (guaranteed correct from client)
            targetPath = u.pathname + u.search;
          } catch (e) {
            console.error('Target Parse Error:', e);
          }
        }

        console.log(
          `>> [FalProxy] ${req.method} -> https://${targetHost}${targetPath}`,
        );

        const options = {
          hostname: targetHost,
          port: 443,
          path: targetPath,
          method: req.method,
          headers: {
            ...req.headers,
            host: targetHost,
            Authorization: `Key ${env.FAL_KEY}`,
          },
        };

        // Cleanup headers
        // delete options.headers['connection']; // Keep connection? Node might handle it.
        // delete options.headers['content-length']; // IMPORTANT: Keep Content-Length for POSTs!

        // Create the upstream request
        const proxyReq = https.request(options, (proxyRes) => {
          // console.log('<< [FalProxy] Status:', proxyRes.statusCode);
          res.writeHead(proxyRes.statusCode, proxyRes.headers);
          proxyRes.pipe(res);
        });

        // Set timeout to 5 minutes (300,000 ms) for long-running AI tasks
        proxyReq.setTimeout(300000, () => {
          console.error('>> [FalProxy] Timeout after 300s');
          proxyReq.destroy();
          if (!res.headersSent) {
            res.writeHead(504, { 'Content-Type': 'application/json' });
            res.end(
              JSON.stringify({
                error: 'Gateway Timeout: Fal AI took too long to respond.',
              }),
            );
          }
        });

        proxyReq.on('error', (err) => {
          console.error('>> [FalProxy] Error:', err);
          if (!res.headersSent) {
            res.writeHead(502);
            res.end(JSON.stringify({ error: err.message }));
          }
        });

        // CRITICAL FIX: Only pipe body for methods that might have one.
        // Piping a GET request causes Transfer-Encoding: chunked, which triggers 400 Bad Request.
        if (req.method === 'GET' || req.method === 'HEAD') {
          proxyReq.end();
        } else {
          req.pipe(proxyReq);
        }

        return; // Handled
      }
      next();
    });
  },
});

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [
      react(),
      falProxyPlugin(env), // Register our custom plugin
    ],
    resolve: {
      alias: {
        '@webav/av-cliper': path.resolve(
          __dirname,
          '../av-cliper/src/index.ts',
        ),
        '@webav/av-canvas': path.resolve(
          __dirname,
          '../av-canvas/src/index.ts',
        ),
        '@webav/av-recorder': path.resolve(
          __dirname,
          '../av-recorder/src/index.ts',
        ),
      },
    },
    server: {
      proxy: {
        '/api/gemini': {
          target: 'https://generativelanguage.googleapis.com',
          changeOrigin: true,
          rewrite: (path) =>
            path.replace(
              /^\/api\/gemini/,
              '/v1beta/models/gemini-3-pro-preview:generateContent',
            ) + `?key=${env.GOOGLE_API_KEY}`,
        },
      },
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
          overlay_playground: path.resolve(
            __dirname,
            'overlay_playground.html',
          ),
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
  };
});
