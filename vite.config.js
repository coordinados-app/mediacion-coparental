import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/dev-proxy/openai': {
        target: 'https://southamerica-east1-mediacion-coparental.cloudfunctions.net',
        changeOrigin: true,
        rewrite: (path) => path.replace('/dev-proxy/openai', '/openaiProxy'),
      },
    },
  },
})
