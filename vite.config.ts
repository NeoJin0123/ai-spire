import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      {
        name: 'serve-standalone-downloads',
        configureServer(server) {
          server.middlewares.use('/__author_dl', (req, res, next) => {
            const urlPath = (req.url || '').split('?')[0];
            const query = (req.url || '').split('?')[1] || '';
            const isDownload = query.includes('download=1');
            const fileMap: Record<string, {file: string; downloadName: string; contentType: string}> = {
              '/player.html': {
                file: path.resolve(__dirname, 'standalone/AI尖塔-玩家正式版.html'),
                downloadName: 'AI尖塔-玩家正式版.html',
                contentType: 'text/html; charset=utf-8',
              },
              '/author.html': {
                file: path.resolve(__dirname, 'standalone/AI尖塔-作者测试版.html'),
                downloadName: 'AI尖塔-作者测试版.html',
                contentType: 'text/html; charset=utf-8',
              },
              '/promo.mp4': {
                file: path.resolve(__dirname, '.aistudio/artifacts/computer_use/AI尖塔-宣传片.mp4'),
                downloadName: 'AI尖塔-宣传片.mp4',
                contentType: 'video/mp4',
              },
            };
            const target = fileMap[urlPath];
            if (!target || !fs.existsSync(target.file)) {
              next();
              return;
            }
            res.setHeader('Content-Type', target.contentType);
            res.setHeader('X-Standalone-Bundle', '1');
            if (isDownload) {
              const encoded = encodeURIComponent(target.downloadName);
              res.setHeader(
                'Content-Disposition',
                `attachment; filename="${path.basename(urlPath)}"; filename*=UTF-8''${encoded}`
              );
            }
            fs.createReadStream(target.file).pipe(res);
          });
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      rollupOptions: {
        input: {
          main: path.resolve(__dirname, 'index.html'),
          author: path.resolve(__dirname, 'author.html'),
          promo: path.resolve(__dirname, 'promo.html'),
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
