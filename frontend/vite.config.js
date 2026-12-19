import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// La página llama a "/api" y Vite lo reenvía al backend local.
// Así basta con un solo puerto (5173), también al compartirlo con el
// reenvío de puertos de VS Code (enlaces *.devtunnels.ms).
const API_LOCAL = 'http://localhost:3000'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { '/api': API_LOCAL },
    allowedHosts: ['.devtunnels.ms'],
  },
  preview: {
    proxy: { '/api': API_LOCAL },
  },
})
