import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

// TS 5.8 hits "excessive stack depth" comparing Vite 6.4 plugin types; the
// config itself is valid and Vite consumes it normally.
// @ts-expect-error — plugin type comparison recursion in this TS/Vite combo.
export default defineConfig({
  // @ts-expect-error — same plugin type recursion on the array literal.
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  server: {
    // HMR is disabled in AI Studio via DISABLE_HMR env var.
    // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
    hmr: process.env.DISABLE_HMR !== 'true',
    // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
    // Also ignore runtime data files in the root — writing them must never
    // trigger a full page reload (that caused a constant-reload bug).
    watch:
      process.env.DISABLE_HMR === 'true'
        ? null
        : { ignored: ['**/doghouse_scoreboard.json', '**/.playwright-mcp/**'] },
  },
});
