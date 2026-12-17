// Turns Vite output into ONE self-contained, classic-script dist/index.html that works from file://.
import { readFileSync, writeFileSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const entry = join(dist, 'dev.html');
let html = readFileSync(entry, 'utf8');
const read = (ref) => readFileSync(join(dist, ref.replace(/^\.?\//, '')), 'utf8');

const scripts = [];
html = html.replace(/<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/g, (_, src) => {
  scripts.push(read(src));
  return '';
});
html = html.replace(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g, (_, href) => `<style>${read(href)}</style>`);
html = html.replace(/<link\b[^>]*rel="modulepreload"[^>]*>/g, '');
if (!scripts.length) throw new Error('postbuild: no script found');

const js = scripts.join('\n').replace(/<\/script/gi, '<\\/script');
html = html.replace('</body>', () => `<script>${js}</script>\n</body>`);
writeFileSync(join(dist, 'index.html'), html);
rmSync(entry);
// Also place the portable build at the repo root so double-clicking ./index.html just works.
writeFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), html);

const assets = join(dist, 'assets');
if (existsSync(assets)) rmSync(assets, { recursive: true });
console.log(`postbuild: dist/index.html ${(html.length / 1024).toFixed(0)} KB, files: ${readdirSync(dist).join(', ')}`);
