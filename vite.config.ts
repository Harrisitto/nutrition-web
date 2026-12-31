import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react-swc'
import visualizer from 'rollup-plugin-visualizer'
import path from 'path'

// Permite en `npm run dev` las imágenes del storage de Supabase local; la CSP publicada no cambia.
function localStorageCsp(): Plugin {
  let origin: string | undefined

  return {
    name: 'local-storage-csp',
    apply: (_, env) => env.command === 'serve' && env.mode === 'development',
    configResolved(config) {
      try {
        const url = new URL(config.env.VITE_SUPABASE_URL)
        if (['127.0.0.1', 'localhost'].includes(url.hostname)) origin = url.origin
      } catch {
        origin = undefined
      }
    },
    transformIndexHtml(html) {
      return origin ? html.replace("img-src 'self'", `img-src 'self' ${origin}`) : html
    },
  }
}

// https://vitejs.dev/config/
export default defineConfig({
  base: '/',
  plugins: [react(), visualizer({ open: true }), localStorageCsp()],
  resolve: {
    alias: {
      '@src': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-dom/client'],
          // Aparte para que el navegador lo conserve entre publicaciones
          supabase: ['@supabase/supabase-js'],
        },
      },
    },
  },
})
