import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// Relative base './' ensures zero-config deployment to both GitHub Pages subpaths and Cloudflare Pages root.
export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'BenchCalc — Engineering Toolkit',
        short_name: 'BenchCalc',
        description: 'Offline-first engineering unit converters, inline math, and custom R&D & manufacturing calculators.',
        theme_color: '#0d1015',
        background_color: '#0d1015',
        display: 'standalone',
        orientation: 'portrait',
        start_url: './',
        scope: './',
        icons: [
          {
            src: 'icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
      },
    }),
  ],
})
