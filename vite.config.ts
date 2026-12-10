import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      injectManifest: { globPatterns: ['**/*.{js,css,html,png,svg,webmanifest}'] },
      manifest: {
        name: 'Simencourt Féminin FC',
        short_name: 'Simencourt FC',
        lang: 'fr',
        id: '/',
        start_url: '/',
        display: 'standalone',
        theme_color: '#0E1729',
        background_color: '#0E1729',
        icons: [
          { src: '/icons/v2-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/v2-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons/v2-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: '/icons/v2-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
