import { build } from 'esbuild';

// Build the server bundle with proper externals
build({
  entryPoints: ['server/index-production.ts'],
  platform: 'node',
  packages: 'external',
  bundle: true,
  format: 'esm',
  outdir: 'dist',
  external: [
    'vite',
    '@vitejs/*',
    './vite-dev',
    '../vite.config*',
    'vite.config*'
  ]
}).then(() => {
  console.log('✅ Server build complete');
}).catch((err) => {
  console.error('❌ Server build failed:', err);
  process.exit(1);
});