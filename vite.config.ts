import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Bind IPv4 loopback so the dev server is http://127.0.0.1:5173.
  // Pollinations bot-checks only the literal "localhost" origin; 127.0.0.1
  // works with direct browser API calls, so local development needs no proxy.
  server: { host: '127.0.0.1',
    allowedHosts: ['c2ab-2403-a080-1d-623c-3465-363a-e7e7-dc2.ngrok-free.app'],
   },
})
