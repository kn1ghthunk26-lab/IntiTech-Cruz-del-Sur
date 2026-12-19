// Pruebas E2E con Playwright.
// Usan su PROPIA base de datos (sistema_transporte_pruebas, en el mismo Docker),
// y su propio backend (puerto 3001) y página (puerto 5175), que se encienden solos.
// Así no aparecen pagos de prueba en tu panel de administrador.
import { defineConfig, devices } from '@playwright/test'

const FRONTEND = 'http://localhost:5175'
const API = 'http://localhost:3001/api'

export default defineConfig({
  testDir: './tests',
  globalSetup: './preparar-bd.js',
  timeout: 45_000,
  fullyParallel: false, // los casos comparten la misma base de datos de pruebas
  workers: 1,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: FRONTEND,
    locale: 'es-PE',
    timezoneId: 'America/Lima',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'laptop', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 768 } } },
    { name: 'celular', use: { ...devices['Pixel 7'] }, testMatch: /reserva-completa|mapa-bus/ },
  ],
  webServer: [
    {
      // Mismo backend, pero con la base de pruebas y otro puerto (las variables
      // de aquí tienen prioridad sobre backend/.env)
      command: 'node --env-file=.env src/server.js',
      cwd: '../backend',
      env: { DB_NAME: 'sistema_transporte_pruebas', PORT: '3001', FRONTEND_URL: FRONTEND },
      url: `${API}/health`,
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      // Versión compilada de la página (Vite no permite dos copias en modo desarrollo)
      command: 'npx vite build --outDir ../e2e/.sitio-pruebas --emptyOutDir --logLevel warn && npx vite preview --outDir ../e2e/.sitio-pruebas --port 5175 --strictPort',
      cwd: '../frontend',
      env: { VITE_API_URL: API },
      url: FRONTEND,
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
})
