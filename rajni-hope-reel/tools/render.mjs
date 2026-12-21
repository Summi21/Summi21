// Usage: node tools/render.mjs <outDir> <fps> <start> <end> [workers] [scale]
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const [outDir, fps = '30', t0 = '0', t1 = '59.8', workers = '4', scale = '1'] = process.argv.slice(2);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise(r => server.listen(0, r)); const port = server.address().port;
fs.mkdirSync(outDir, { recursive: true });
const F = parseFloat(fps), a = Math.round(parseFloat(t0) * F), b = Math.round(parseFloat(t1) * F);
const frames = []; for (let i = a; i < b; i++) if (!fs.existsSync(path.join(outDir, `f${String(i).padStart(5, '0')}.jpg`))) frames.push(i);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const S = parseFloat(scale); let done = 0; const start = Date.now();
async function worker(list) {
  const page = await browser.newPage({ viewport: process.env.AR === '169' ? { width: 1920, height: 1080 } : { width: 1080, height: 1920 }, deviceScaleFactor: S });
  page.on('console', m => { if (m.type() === 'error') console.error('PAGE', m.text()); });
  page.on('pageerror', e => console.error('PAGEERR', e.message));
  await page.goto(`http://localhost:${port}/index.html?scale=${S}&t=0${process.env.AR === '169' ? '&ar=169' : ''}`);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 300000 });
  for (const i of list) {
    await page.evaluate(t => window.renderAt(t), i / F);
    await page.screenshot({ path: path.join(outDir, `f${String(i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 93 });
    done++; if (done % 20 === 0) console.log(`${done}/${frames.length} ${((Date.now() - start) / done / 1000).toFixed(2)}s/frame`);
  }
  await page.close();
}
const W = parseInt(workers); const lists = [...Array(W)].map((_, k) => frames.filter((_, j) => j % W === k));
await Promise.all(lists.map(worker));
await browser.close(); server.close(); console.log('done', frames.length, 'frames in', ((Date.now() - start) / 1000).toFixed(0), 's');
