import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/home-fitness/',
  build: {
    rollupOptions: {
      output: {
        manualChunks: { supabase: ['@supabase/supabase-js'] },
      },
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: '家练 · 家庭训练日志',
        short_name: '家练',
        description: '一副可调哑铃的两人家庭训练日志',
        theme_color: '#F2EDE3',
        background_color: '#F2EDE3',
        display: 'standalone',
        start_url: '/home-fitness/',
        icons: [
          { src: 'icons/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // 字体按 unicode-range 分了上百个小文件，用运行时缓存而不是全量预缓存
        globPatterns: ['**/*.{js,css,html,svg,png}', 'exercises/*_0.jpg', 'videos/fast/*.mp4'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: 'index.html',
        runtimeCaching: [
          {
            urlPattern: /assets\/.*\.woff2?$/,
            handler: 'CacheFirst',
            options: { cacheName: 'fonts', expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 365 } },
          },
          {
            urlPattern: /^https:\/\/video\.wixstatic\.com\/video\/953634_(be5ebfe0d80c4196bfceea8b79f1ecf7|c2f010531afc4a7381b79b4e5a8a0300)\/360p\/mp4\/file\.mp4$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'exercise-source-videos',
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 3, maxAgeSeconds: 30 * 24 * 60 * 60 },
            },
          },
        ],
      },
    }),
  ],
})
