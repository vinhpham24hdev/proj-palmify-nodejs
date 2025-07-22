import { build } from 'esbuild';

// Build production server (no Vite imports at all)
await build({
  entryPoints: ['server/index.production.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outdir: 'dist',
  packages: 'external',
  define: {
    'process.env.NODE_ENV': '"production"'
  }
});

console.log('✅ Production server build complete (zero Vite dependencies)');