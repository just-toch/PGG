import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    fs: { allow: ['.', '../data/pgg3', '../data/pgg2', '../data/pgg1', '../data/sgg'] },
    port: 3000,
    proxy: {
      '/api': 'http://127.0.0.1:8000'
    }
  }
})
