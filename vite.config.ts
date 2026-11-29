import legacy from '@vitejs/plugin-legacy';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

const currentDir = dirname(fileURLToPath(import.meta.url));

function copyRobotsTxtPlugin(): Plugin {
  return {
    name: 'copy-robots-txt',
    generateBundle() {
      const robotsContent = readFileSync(resolve(currentDir, 'src/robots.txt'), 'utf8');
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: robotsContent,
      });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const isTestMode = mode === 'test';
  const env = isTestMode ? {} : loadEnv(mode, process.cwd(), '');

  const supabaseUrl = isTestMode ? '' : (env.VITE_SUPABASE_URL ?? env.SUPABASE_URL ?? '').trim();
  const supabaseAnonKey = isTestMode ? '' : (env.VITE_SUPABASE_ANON_KEY ?? env.SUPABASE_ANON_KEY ?? '').trim();

  return {
    plugins: [react(), legacy(), copyRobotsTxtPlugin()],
    resolve: isTestMode ? { conditions: ['browser'] } : undefined,
    define: {
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(supabaseUrl),
      'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify(supabaseAnonKey),
    },
    test: {
      environment: 'jsdom',
      setupFiles: './src/setupTests.ts',
      server: {
        deps: {
          inline: ['@ionic/react', '@stencil/react-output-target', '@lit/react'],
        },
      },
      // Playwright e2e specs live in e2e/.
      include: ['src/**/*.test.{ts,tsx}'],
    },
  };
});
