import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readdirSync } from 'node:fs';
const splits = readdirSync(new URL('./Images', import.meta.url), { withFileTypes: true })
  .filter(entry => entry.isDirectory()).map(entry => entry.name).sort((a, b) => a.localeCompare(b));
export default defineConfig({ base: process.env.GITHUB_ACTIONS === 'true' ? '/gymnote/' : '/', plugins: [react()], define: { __GYM_SPLITS__: JSON.stringify(splits) }, build: { assetsInlineLimit: 0 } });
