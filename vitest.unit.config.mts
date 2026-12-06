import { defineConfig } from 'vitest/config'

// Pruebas de unidad: funciones puras, sin base de datos ni servidor. Por eso no usan tests/setup.ts (que trunca la base
// de pruebas antes de cada test) y corren con `npm run test:unit` sin PostgreSQL. `npm test` también las corre.
// Mismo huso horario que producción (Render corre en UTC).
process.env.TZ = 'UTC'

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    include: ['tests/unit/**/*.test.ts'],
    env: { NODE_ENV: 'test' },
  },
})
