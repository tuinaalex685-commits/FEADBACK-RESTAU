import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    environment: 'jsdom',
    // Le PostgreSQL embarqué de base.test.ts tient ainsi sur un PC à la mémoire presque pleine.
    execArgv: ['--liftoff-only', '--wasm-lazy-compilation', '--wasm-num-compilation-tasks=1'],
    maxWorkers: 2,
    include: ['src/**/*.test.{ts,tsx}', 'tests/unit/**/*.test.{ts,tsx}'],
  },
})
