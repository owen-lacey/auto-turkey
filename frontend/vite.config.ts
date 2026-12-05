import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // cpsat-js locates its WASM with import.meta.url, which the dep pre-bundler breaks.
  optimizeDeps: { exclude: ['cpsat-js'] },
  // The solver worker imports cpsat-js, which needs code-splitting (ES worker format).
  worker: { format: 'es' },
  test: { testTimeout: 30_000 },
})
