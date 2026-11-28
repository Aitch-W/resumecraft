import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// In-app browsers (WeChat X5/XWeb, Quark U4, etc.) run old Chromium/WebKit kernels.
// The blank screen there has two causes: modern JS syntax the kernel cannot parse
// (optional chaining / nullish coalescing need Chrome 80+), and missing runtime APIs
// (crypto.randomUUID / Array.at need Chrome 92+, String.replaceAll needs 85+).
//
// Fix: lower the JS syntax floor to ES2015 so old kernels can parse the bundle, and
// load src/polyfills.ts first to fill the runtime API gaps. CSS is lowered by
// lightningcss via cssTarget: Chrome 80 expands the `inset` shorthand (needs <87)
// while still supporting unprefixed `backdrop-filter` (needs >=76) — going older
// makes lightningcss DROP the unprefixed form, which Firefox requires. The
// -webkit-backdrop-filter prefix is already written by hand in App.css for old
// WebKit WebViews. aspect-ratio / color-mix get JS + inline fallbacks instead.
// Every dynamic import is inlined into one module so flaky in-app WebViews never have
// to race separate chunk requests. ESM + dynamic import are supported on Chrome 63+,
// which covers all current WeChat/Quark kernels.
// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2015',
    cssTarget: ['chrome80', 'safari14', 'firefox78', 'edge80'],
    modulePreload: false,
    rollupOptions: {
      output: {
        codeSplitting: false,
        entryFileNames: 'assets/[name]-[hash].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
  server: { proxy: { '/api': { target: 'http://localhost:8787', changeOrigin: true } } },
  preview: { proxy: { '/api': { target: 'http://localhost:8787', changeOrigin: true } } },
})