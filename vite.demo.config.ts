import { defineConfig, mergeConfig } from 'vite'
import base from './vite.config'
import path from 'node:path'

/** Aperçu de design avec données de démo : `npx vite --config vite.demo.config.ts`. */
export default mergeConfig(base, defineConfig({
  plugins: [{
    name: 'demo-supabase', enforce: 'pre',
    async resolveId(source, importer) {
      if (!importer || !source.endsWith('lib/supabase')) return null
      return path.resolve(__dirname, 'demo/fakeSupabase.ts')
    },
  }],
  server: { port: 5199 },
}))
