// Static guard: the portable build must stay file://-safe.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const html = readFileSync(join(dist, 'index.html'), 'utf8');
const problems = [];
if (/type\s*=\s*["']module["']/.test(html)) problems.push('type="module" present');
if (/crossorigin/.test(html.replace(/<script>[\s\S]*<\/script>/, ''))) problems.push('crossorigin attribute present');
if (/modulepreload/.test(html.replace(/<script>[\s\S]*<\/script>/, ''))) problems.push('modulepreload present');
const outside = html.replace(/<script>[\s\S]*<\/script>/, '').replace(/<style>[\s\S]*<\/style>/, '');
if (/(src|href)\s*=\s*["']https?:/i.test(outside)) problems.push('external URL in markup');
if (/\bimport\s*\(/.test(html.match(/<script>([\s\S]*)<\/script>/)?.[1] ?? '')) problems.push('dynamic import() in bundle');
if (/\bfetch\s*\(/.test(html.match(/<script>([\s\S]*)<\/script>/)?.[1] ?? '')) problems.push('fetch() in bundle');
const files = readdirSync(dist);
if (files.length !== 1 || files[0] !== 'index.html') problems.push(`unexpected files in dist: ${files.join(', ')}`);
if (problems.length) {
  console.error('check-dist FAILED:\n - ' + problems.join('\n - '));
  process.exit(1);
}
console.log('check-dist: OK (single classic-script index.html, no external refs)');
