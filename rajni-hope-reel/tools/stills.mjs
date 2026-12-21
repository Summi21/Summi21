// node tools/stills.mjs outDir t1 t2 ...  -> renders single stills (debug)
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright'); import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const [outDir, ...ts] = process.argv.slice(2);
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise(r => server.listen(0, r));
fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: process.env.AR === '169' ? { width: 1920, height: 1080 } : { width: 1080, height: 1920 } });
page.on('console', m => console.log('PAGE', m.type(), m.text())); page.on('pageerror', e => console.log('PAGEERR', e.message));
let t0 = Date.now();
await page.goto(`http://localhost:${server.address().port}/index.html?t=0${process.env.AR === '169' ? '&ar=169' : ''}`);
await page.waitForFunction(() => window.__ready === true, null, { timeout: 300000 });
console.log('load', (Date.now() - t0) / 1000);
for (const t of ts) { t0 = Date.now(); await page.evaluate(t => window.renderAt(t), parseFloat(t)); await page.screenshot({ path: `${outDir}/s_${t}.jpg`, type: 'jpeg', quality: 85 }); console.log(t, (Date.now() - t0) / 1000); }
await browser.close(); server.close();
