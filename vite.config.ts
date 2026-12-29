import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const OUT = 'docs';

/** Escribe el service worker con la lista real de archivos y una versión que cambia con su contenido. */
function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    closeBundle() {
      const walk = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? walk(join(dir, f)) : [join(dir, f)]));
      const files = walk(OUT).filter((f) => !/sw\.js$|\.nojekyll$|licenses|maskable/.test(f)).sort();
      const hash = createHash('sha256');
      files.forEach((f) => hash.update(f).update(readFileSync(f)));
      const list = ['./', ...files.map((f) => relative(OUT, f).replaceAll('\\', '/'))];
      writeFileSync(join(OUT, 'sw.js'), readFileSync('src/sw.js', 'utf8').replace('__VERSION__', hash.digest('hex').slice(0, 10)).replace('__FILES__', JSON.stringify(list)));
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), offline()],
  resolve: { alias: { '@': join(import.meta.dirname, 'src') } },
  build: { outDir: OUT, emptyOutDir: true },
});
