import { execFileSync } from 'node:child_process';
import { existsSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const FRONTEND = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(FRONTEND, 'public', 'og-image.png');
const TMP_HTML = join(FRONTEND, '.og-image-render.html');

const BROWSER_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);

const rows = [['1% / 2%', 'Contractors', '393(1) Sl. 6(i)'], ['10%', 'Business perquisites', '393(1) Sl. 8(iv)'], ['2%', 'Overseas tour packages', '394(1) Sl. 8']];
const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      body { margin: 0; width: 1200px; height: 630px; box-sizing: border-box; padding: 60px 70px; background: #f4f8f3; color: #17211b; font-family: 'Franklin Gothic Medium', Arial, sans-serif; border-left: 26px solid #14563a; }
      h1 { margin: 0 0 14px; font-size: 64px; line-height: 1.05; }
      p { margin: 0 0 34px; font-size: 28px; color: #43524a; }
      table { width: 100%; border-collapse: collapse; background: #fff; border-top: 5px double #14563a; }
      td { padding: 19px 20px; border-bottom: 2px solid #c6d4c9; font-size: 31px; }
      td:first-child { width: 210px; font-weight: 700; color: #14563a; }
      td:last-child { text-align: right; color: #43524a; font-size: 25px; }
      footer { margin-top: 30px; font: 24px Consolas, monospace; color: #14563a; }
    </style>
  </head>
  <body>
    <h1>India TDS and TCS Rates API</h1>
    <p>Income-tax Act 2025, with the Finance Act 2026 applied. Free JSON, no key.</p>
    <table>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>
    <footer>GET /v1/search?q=contractor</footer>
  </body>
</html>`;

const browser = BROWSER_CANDIDATES.find((p) => existsSync(p));
if (!browser) throw new Error('No headless browser found. Set CHROME_PATH.');

writeFileSync(TMP_HTML, html, 'utf8');
try {
  execFileSync(
    browser,
    ['--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars', '--window-size=1200,630', `--screenshot=${OUT}`, `file://${TMP_HTML.replace(/\\/g, '/')}`],
    { stdio: 'pipe' },
  );
  console.log(`Saved ${OUT} (${statSync(OUT).size} bytes)`);
} finally {
  if (existsSync(TMP_HTML)) unlinkSync(TMP_HTML);
}
