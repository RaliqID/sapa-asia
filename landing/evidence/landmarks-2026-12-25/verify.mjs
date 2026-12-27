import { mkdirSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';

const pwPath = process.env.SAPA_PLAYWRIGHT;
const { chromium } = await import(pathToFileURL(pwPath).href);
const outDir = new URL('./', import.meta.url);
mkdirSync(outDir, { recursive: true });
const base = process.env.SAPA_BASE || 'http://127.0.0.1:4410';
const exe = process.env.SAPA_CHROME;

const browser = await chromium.launch({
  executablePath: exe,
  headless: true,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await context.newPage();
const consoleErrors = [];
const failedRequests = [];
const pageErrors = [];
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
page.on('pageerror', (e) => pageErrors.push(String(e)));
page.on('requestfailed', (r) => failedRequests.push(`${r.url()} :: ${r.failure()?.errorText}`));
page.on('response', (r) => { if (r.status() >= 400) failedRequests.push(`${r.status()} ${r.url()}`); });

const report = {};
async function waitReady() {
  await page.waitForFunction(() => {
    const stage = document.getElementById('world-stage');
    return stage && stage.dataset.worldState === 'ready' && Boolean(window.__sapaLandmarks);
  }, null, { timeout: 90000 });
}

await page.goto(`${base}/landing/`, { waitUntil: 'load' });
await waitReady();
await page.waitForTimeout(1500);

report.landmarks = await page.evaluate(() => ({
  count: window.__sapaLandmarks.count,
  uniqueIds: new Set(window.__sapaLandmarks.ids).size,
  ids: window.__sapaLandmarks.ids.join(','),
  triangles: window.__sapaLandmarks.triangles,
  parts: window.__sapaLandmarks.parts,
  drawGroups: window.__sapaLandmarks.drawGroups,
  groupName: window.__sapaLandmarks.groupName,
  samplePos: Object.fromEntries(Object.entries(window.__sapaLandmarks.positions).slice(0, 4)),
}));

report.fps = await page.evaluate(() => new Promise((resolve) => {
  let frames = 0;
  const t0 = performance.now();
  function tick() {
    frames++;
    if (performance.now() - t0 < 2000) requestAnimationFrame(tick);
    else resolve(Math.round((frames * 1000) / (performance.now() - t0)));
  }
  requestAnimationFrame(tick);
}));

await page.screenshot({ path: fileURLToPath(new URL('overview-1440.png', outDir)) });

// Focused-country views via the app's own ?negara= restore path (same code path as search dialog).
const shots = [];
for (const id of ['JPN', 'IDN', 'IND', 'ARE', 'KOR', 'THA', 'CHN', 'KAZ']) {
  const before = { c: consoleErrors.length, f: failedRequests.length, p: pageErrors.length };
  await page.goto(`${base}/landing/?negara=${id}`, { waitUntil: 'load' });
  await waitReady();
  await page.waitForTimeout(3500);
  const file = `focus-${id}.png`;
  await page.screenshot({ path: fileURLToPath(new URL(file, outDir)) });
  shots.push({ id, file, newConsoleErrors: consoleErrors.length - before.c, newFailed: failedRequests.length - before.f, newPageErrors: pageErrors.length - before.p });
}

report.shots = shots;
report.consoleErrors = consoleErrors;
report.pageErrors = pageErrors;
report.failedRequests = failedRequests;
console.log(JSON.stringify(report, null, 2));
await browser.close();

