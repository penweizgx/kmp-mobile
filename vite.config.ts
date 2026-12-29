import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { defineConfig, type Plugin } from 'vite';
import uni from '@dcloudio/vite-plugin-uni';

/**
 * 零依赖静态预压缩插件（生成 .gz 与 .br）：
 * 配合 Caddy `file_server { precompressed br gzip }` 或 Nginx `gzip_static on`
 * 降低运行时 CPU 压缩开销并加速移动弱网首屏下载。
 */
function kmpPrecompressPlugin(): Plugin {
  let outDir = '';
  return {
    name: 'kmp-precompress',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      if (!outDir || !fs.existsSync(outDir)) return;
      const walk = (dir: string) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            walk(full);
          } else if (/\.(js|css|html|svg|json)$/.test(entry.name)) {
            const buf = fs.readFileSync(full);
            if (buf.length < 1024) continue;
            fs.writeFileSync(`${full}.gz`, zlib.gzipSync(buf, { level: 9 }));
            fs.writeFileSync(`${full}.br`, zlib.brotliCompressSync(buf));
          }
        }
      };
      walk(outDir);
    },
  };
}

export default defineConfig(({ command }) => {
  const isBuild = command === 'build';
  const isH5 = !process.env.UNI_PLATFORM || process.env.UNI_PLATFORM === 'h5';

  return {
    plugins: [uni(), ...(isBuild && isH5 ? [kmpPrecompressPlugin()] : [])],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src'),
      },
    },
    esbuild: isBuild
      ? {
          drop: ['console', 'debugger'],
        }
      : undefined,
    build: isH5
      ? {
          target: 'es2018',
          sourcemap: false,
          cssCodeSplit: false,
          assetsInlineLimit: 8192,
          chunkSizeWarningLimit: 600,
          rollupOptions: {
            output: {
              entryFileNames: 'js/[name]-[hash].js',
              chunkFileNames: 'js/[name]-[hash].js',
              assetFileNames: 'assets/[name]-[hash].[ext]',
              experimentalMinChunkSize: 8000,
              manualChunks(id) {
                const normalized = id.replace(/\\/g, '/');
                if (
                  normalized.includes('/node_modules/vue/') ||
                  normalized.includes('/node_modules/@vue/') ||
                  normalized.includes('/node_modules/pinia/') ||
                  normalized.includes('/node_modules/@dcloudio/')
                ) {
                  return 'vendor-vue';
                }
                if (
                  normalized.includes('/src/components/') ||
                  normalized.includes('/src/utils/') ||
                  normalized.includes('/src/stores/') ||
                  normalized.includes('/src/api/') ||
                  normalized.includes('/src/locales/') ||
                  normalized.includes('/src/pages/auth/') ||
                  normalized.includes('/src/pages/mine/')
                ) {
                  return 'kmp-core';
                }
                if (normalized.includes('/src/pages/parent/')) {
                  return 'pages-parent';
                }
                if (normalized.includes('/src/pages/staff/')) {
                  return 'pages-staff';
                }
                return undefined;
              },
            },
          },
        }
      : undefined,
    server: {
      host: '0.0.0.0',
      port: 5175,
      allowedHosts: ['.doixiao.com'],
      warmup: {
        clientFiles: [
          './index.html',
          './src/main.ts',
          './src/stores/session.ts',
          './src/utils/http.ts',
        ],
      },
      proxy: {
        '/api': {
          target: process.env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:8080',
          changeOrigin: true,
        },
      },
    },
  };
});
