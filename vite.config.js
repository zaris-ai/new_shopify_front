import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Load env file based on mode
  const env = loadEnv(mode, process.cwd(), '')
  
  return {
    plugins: [
      react(),
      // Plugin to replace %VITE_SHOPIFY_API_KEY% in HTML
      {
        name: 'html-transform',
        transformIndexHtml(html) {
          return html.replace(
            /%VITE_SHOPIFY_API_KEY%/g,
            env.VITE_SHOPIFY_API_KEY || ''
          )
        },
      },
    ],
    server: {
      port: 3000,
      proxy: {
        '/api': {
          target: 'http://localhost:8000',
          changeOrigin: true,
        },
        '/auth': {
          target: 'http://localhost:8000',
          changeOrigin: true,
        },
      },
    },
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: './src/__tests__/setup.js',
      include: ['src/**/*.{test,spec}.{js,jsx}'],
      coverage: {
        reporter: ['text', 'json', 'html'],
        exclude: ['node_modules/', 'src/__tests__/setup.js'],
      },
    },
  }
})
