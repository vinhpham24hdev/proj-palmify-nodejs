#!/usr/bin/env node

/**
 * Docker-compatible build script
 * Handles esbuild execution in different container environments
 */

import { build } from 'esbuild';
import { execSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

console.log('🚀 Starting Docker-compatible build...');

try {
  // Build frontend with Vite
  console.log('📦 Building frontend...');
  execSync('vite build', { 
    cwd: rootDir,
    stdio: 'inherit',
    env: { ...process.env, NODE_ENV: 'production' }
  });

  // Build backend with esbuild API (more reliable than CLI in Docker)
  console.log('🔧 Building backend...');
  await build({
    entryPoints: [path.join(rootDir, 'server/index.ts')],
    bundle: true,
    platform: 'node',
    target: 'node18',
    format: 'esm',
    outdir: path.join(rootDir, 'dist'),
    packages: 'external',
    minify: true,
    sourcemap: true,
    logLevel: 'info'
  });

  console.log('✅ Docker build completed successfully!');
} catch (error) {
  console.error('❌ Build failed:', error.message);
  process.exit(1);
}