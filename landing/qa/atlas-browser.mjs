import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const [base, output, widthArg = '1440'] = process.argv.slice(2);
if (!base || !output) throw new Error('Usage: node atlas-browser.mjs LANDING_URL EVIDENCE_DIR [WIDTH]');
const { chromium } = await import(process.env.SAPA_PLAYWRIGHT ? pathToFileURL(process.env.SAPA_PLAYWRIGHT).href : 'playwright-core');
const viewport = { width: Number(widthArg), height: ({ 375: 812, 768: 1024, 1440: 900 })[widthArg] ?? 900 };
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const mobile = viewport.width <= 768;
const page = await browser.newPage({ viewport, hasTouch: mobile, isMobile: mobile, reducedMotion: 'no-preference' });
const input = mobile ? await page.context().newCDPSession(page) : null;
page.setDefaultTimeout(30000);
const report = {
  base, viewport, browser: browser.version(), tested: new Date().toISOString(),
  checks: [], console: [], pageErrors: [], failedRequests: [], badResponses: [],
};
page.on('console', message => {
  if (['error', 'warning'].includes(message.type())) report.console.push({ type: message.type(), text: message.text() });
});
page.on('pageerror', error => report.pageErrors.push(String(error)));
page.on('requestfailed', request => report.failedRequests.push({ url: request.url(), error: request.failure() }));
page.on('response', response => {
  if (response.status() >= 400) report.badResponses.push({ url: response.url(), status: response.status() });
});

function record(step, evidence) {
  report.checks.push({ step, evidence });
  process.stdout.write(`${step} ${evidence ?? ''}\n`);
}

async function shot(label) {
  const file = widthArg + '-' + label + '.png';
  await page.screenshot({ path: join(output, file), timeout: 60000 });
  return file;
}

const stage = page.locator('#world-stage[data-world-state="ready"]');
const canvas = page.locator('#world-canvas');
const hover = page.locator('#country-hover');
const panel = page.locator('#country-preview');
const plan = {
  japan: [138.3, 36.4],
  india: [78.9, 22.5],
  china: [104, 32.5],
  mongolia: [105, 44.8],
  indonesia: [110.3, -7.35],
};

async function waitForAtlas() {
  await stage.waitFor({ state: 'visible' });
  await page.locator('#world-story[data-world-atlas-ready]').waitFor({ state: 'attached' });
  await page.waitForFunction(() => Number(document.querySelector('#world-canvas').dataset.worldProgress) >= 0.998);
}

async function projectPoints(plan, progress) {
  return page.evaluate(async ({ plan, progress }) => {
    const atlas = document.getElementById('world-canvas');
    const rect = atlas.getBoundingClientRect();
    const probe = document.createElement('canvas');
    Object.assign(probe.style, {
      width: atlas.clientWidth + 'px', height: atlas.clientHeight + 'px',
      position: 'fixed', top: rect.top + 'px', left: rect.left + 'px',
      opacity: 0, pointerEvents: 'none',
    });
    document.body.append(probe);
    const { mountWorld } = await import('/landing/world-scene.mjs');
    const scene = await mountWorld(probe);
    try {
      scene.setProgress(progress);
      if (!await scene.countriesReady) throw new Error('Atlas probe could not load country geometry');
      const hits = Object.fromEntries(Object.entries(plan).map(([name, coordinates]) => {
        const point = scene.projectCountryPoint(...coordinates);
        return [name, point && {
          ...point, id: scene.pickCountry(point.x, point.y),
          target: document.elementFromPoint(point.x, point.y)?.id,
        }];
      }));
      if (progress !== 1) return hits;
      let china;
      let mongolia;
      for (let latitude = 41.5; latitude < 43.1; latitude += 0.025) {
        const p = scene.projectCountryPoint(106, latitude);
        if (!p) continue;
        const id = scene.pickCountry(p.x, p.y);
        if (id === 'CHN') china = p;
        if (id === 'MNG') {
          mongolia = p;
          if (china) break;
        }
      }
      const negative = {};
      const { japan, india, indonesia } = hits;
      for (let offset = 1; offset < 72 && (!negative.cliff || !negative.water); offset++) {
        for (const anchor of [japan, india, indonesia]) {
          if (!anchor) continue;
          for (const slope of [-1, -0.5, 0, 0.5, 1]) {
            const x = anchor.x + slope * offset;
            const y = anchor.y + offset;
            if (document.elementFromPoint(x, y)?.id !== 'world-canvas' || scene.pickCountry(x, y)) continue;
            const ray = scene.pick(x, y);
            if (ray?.point.y < -0.15) negative.cliff ??= { x, y, hitY: ray.point.y };
            if (!ray) negative.water ??= { x, y };
          }
        }
      }
      return { ...hits, negative, border: { china, mongolia } };
    } finally {
      scene.destroy();
      probe.remove();
    }
  }, { plan, progress });
}

try {
  const landingResponse = await page.goto(base);
  assert.equal(landingResponse.status(), 200);
  await stage.waitFor({ state: 'visible' });
  await page.waitForFunction(() => document.querySelector('#world-canvas').dataset.worldProgress === '0.0000');
  record('panorama actual WebGL', {
    screenshot: await shot('panorama'), backend: await canvas.evaluate(node => Boolean(node.getContext('webgl2'))),
  });
  await page.getByRole('link', { name: 'Susuri daratan' }).click();
  await page.waitForFunction(() => Math.abs(Number(document.querySelector('#world-canvas').dataset.worldProgress) - 0.65) < 0.002);
  record('close view', await shot('cliff'));
  await page.getByRole('link', { name: 'Atlas', exact: true }).click();
  await waitForAtlas();
  const points = await projectPoints(plan, 1);
  record('coordinates from actual mesh', points);
  const { japan } = points;
  assert.equal(japan?.id, 'JPN');
  assert.equal(japan?.target, 'world-canvas');
  await page.mouse.move(3, 3);
  await hover.waitFor({ state: 'hidden' });
  const before = await shot('atlas-neutral');
  await page.mouse.move(japan.x, japan.y);
  await hover.waitFor({ state: 'visible' });
  assert.equal(await hover.innerText(), 'Jepang');
  const after = await shot('atlas-japan-border');
  const pngPair = await Promise.all([before, after].map(async file => (await readFile(join(output, file))).toString('base64')));
  const outline = await page.evaluate(async ({ pngPair, japan }) => {
    const label = document.getElementById('country-hover').getBoundingClientRect();
    const pixels = await Promise.all(pngPair.map(async png => {
      const image = await createImageBitmap(await fetch('data:image/png;base64,' + png).then(response => response.blob()));
      const buffer = new OffscreenCanvas(image.width, image.height);
      const ctx = buffer.getContext('2d');
      ctx.drawImage(image, 0, 0);
      return ctx.getImageData(0, 0, image.width, image.height);
    }));
    let count = 0;
    const minX = Math.max(0, Math.floor(japan.x - 100));
    const minY = Math.max(0, Math.floor(japan.y - 100));
    for (let y = minY; y < Math.min(pixels[0].height, japan.y + 85); y++) {
      for (let x = minX; x < Math.min(pixels[0].width, japan.x + 75); x++) {
        if (x >= label.left - 1 && x <= label.right + 1 && y >= label.top - 1 && y <= label.bottom + 1) continue;
        const i = (y * pixels[0].width + x) * 4;
        const [red, green, blue] = pixels[1].data.slice(i, i + 3);
        const change = Math.abs(red - pixels[0].data[i]) + Math.abs(green - pixels[0].data[i + 1]) + Math.abs(blue - pixels[0].data[i + 2]);
        if (change > 28 && red >= 150 && red - green >= 12 && green - blue >= 27) count++;
      }
    }
    return count;
  }, { pngPair, japan });
  assert.ok(outline >= 15, 'Expected a measurable gold outline outside the tooltip, got ' + outline + ' pixels');
  record('gold outline pixels added outside the tooltip', outline);
  record('mesh hover tooltip and screenshot pair', { before, after, country: 'Jepang', x: japan.x, y: japan.y });
  if (mobile) await page.touchscreen.tap(japan.x, japan.y);
  else await page.mouse.click(japan.x, japan.y);
  await panel.waitFor({ state: 'visible' });
  assert.equal(await page.locator('#country-preview-name').innerText(), 'Jepang');
  assert.equal(await page.locator('#country-preview-region').innerText(), 'Asia Timur');
  assert.ok((await page.locator('#country-preview-silhouette').getAttribute('d'))?.length > 50);
  const profile = page.getByRole('link', { name: 'Buka profil Jepang' });
  assert.equal(await profile.getAttribute('href'), '/profil/jepang');
  record('mesh selection panel', { url: page.url(), screenshot: await shot('japan-panel') });
  const [profileResponse] = await Promise.all([
    page.waitForNavigation(), profile.click(),
  ]);
  assert.equal(profileResponse.status(), 200);
  assert.equal(new URL(page.url()).pathname, '/profil/jepang');
  assert.equal(await page.getByRole('heading', { level: 1 }).innerText(), 'Jepang');
  record('public Japan profile', { status: profileResponse.status(), url: page.url(), screenshot: await shot('japan-profile') });
  const back = page.getByRole('link', { name: 'Kembali ke atlas' });
  assert.equal(await back.getAttribute('href'), '/landing/?negara=JPN#tujuan');
  await back.click();
  await waitForAtlas();
  await panel.waitFor({ state: 'visible' });
  assert.equal(await page.locator('#country-preview-name').innerText(), 'Jepang');
  assert.ok((await page.locator('#country-preview-silhouette').getAttribute('d'))?.length > 50);
  record('restored same country after navigation', { url: page.url(), screenshot: await shot('returned-japan') });
  await page.keyboard.press('Escape');
  await panel.waitFor({ state: 'hidden' });
  await page.waitForFunction(() => document.activeElement?.id === 'world-canvas');
  record('Escape returns focus to atlas canvas', await page.evaluate(() => document.activeElement.id));

  for (const [point, name] of [['india', 'India'], ['china', 'China'], ['mongolia', 'Mongolia'], ['indonesia', 'Indonesia']]) {
    assert.equal(points[point]?.target, 'world-canvas');
    await page.mouse.move(points[point].x, points[point].y);
    await page.waitForFunction(name => {
      const label = document.getElementById('country-hover');
      return !label.hidden && label.textContent === name;
    }, name);
    record('geography hover', { point, label: await hover.innerText(), id: points[point].id });
  }
  await page.mouse.move(3, 3);
  await hover.waitFor({ state: 'hidden' });
  record('leaving canvas clears hover', true);
  for (const [key, label] of [['china', 'China'], ['mongolia', 'Mongolia']]) {
    const point = points.border[key];
    assert.ok(point, 'Could not project adjacent border position for ' + label);
    await page.mouse.move(point.x, point.y);
    await page.waitForFunction(label => {
      const tooltip = document.getElementById('country-hover');
      return !tooltip.hidden && tooltip.textContent === label;
    }, label);
    record('hover switches at China and Mongolia border', { label, ...point });
  }
  for (const [kind, point] of Object.entries(points.negative)) {
    await page.mouse.move(japan.x, japan.y);
    await hover.waitFor({ state: 'visible' });
    await page.mouse.move(point.x, point.y);
    await hover.waitFor({ state: 'hidden' });
    await page.mouse.click(point.x, point.y);
    assert.equal(await panel.isVisible(), false);
    record('interacting with ' + kind + ' does not pick a country', point);
  }
  assert.ok(points.negative.water, 'Missing water or cloud target');
  assert.ok(points.negative.cliff, 'Missing cliff target');

  await page.mouse.move(japan.x, japan.y);
  await page.mouse.down();
  await page.mouse.move(japan.x + 35, japan.y + 30, { steps: 7 });
  await page.mouse.move(japan.x, japan.y, { steps: 7 });
  await page.mouse.up();
  assert.equal(await panel.isVisible(), false);
  record('mouse drag back onto starting country does not select', true);
  const initialScroll = await page.evaluate(() => scrollY);
  if (input) {
    await input.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{ x: japan.x, y: japan.y }]});
    for (let offset = 10; offset <= 100; offset += 10) {
      await input.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{ x: japan.x, y: japan.y - offset }]});
    }
    await input.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
  } else {
    await page.mouse.move(japan.x, japan.y);
    await page.mouse.wheel(0, 120);
  }
  await page.waitForFunction(initial => Math.abs(scrollY - initial) >= 30, initialScroll);
  assert.equal(await panel.isVisible(), false);
  record('scroll over country does not select', { from: initialScroll, to: await page.evaluate(() => scrollY), input: mobile ? 'touch' : 'wheel' });
  await page.evaluate(() => {
    const destination = document.getElementById('tujuan');
    const margin = Number.parseFloat(getComputedStyle(destination).scrollMarginBlockStart);
    document.addEventListener('scrollend', function onScrollEnd() {
      if (Math.abs(destination.getBoundingClientRect().top - margin) > 2) return;
      destination.dataset.qaScrollSettled = 'true';
      document.removeEventListener('scrollend', onScrollEnd);
    });
  });
  await page.getByRole('link', { name: 'Atlas', exact: true }).click();
  await waitForAtlas();
  await page.locator('#tujuan[data-qa-scroll-settled="true"]').waitFor({ state: 'attached' });

  const sing = page.getByRole('button', { name: 'Buka pilihan Singapura' });
  const pinBounds = await sing.boundingBox();
  assert.ok(pinBounds?.width >= 44 && pinBounds?.height >= 44);
  if (mobile) await sing.tap();
  else await sing.click();
  await panel.waitFor({ state: 'visible' });
  assert.equal(await page.locator('#country-preview-name').innerText(), 'Singapura');
  assert.equal(await panel.getByRole('link', { name: 'Buka profil Singapura' }).getAttribute('href'), '/profil/singapura');
  assert.equal(new URL(page.url()).searchParams.get('negara'), 'SGP');
  await page.getByRole('button', { name: 'Tutup panel negara' }).click();
  await page.waitForFunction(() => document.activeElement?.dataset.countryPin === 'SGP');
  record('Singapore pin selects SGP and close returns to pin', { width: pinBounds.width, height: pinBounds.height });
  report.overflows = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
  }));
  assert.equal(report.overflows.viewport, report.overflows.document);
} catch (error) {
  report.failure = String(error.stack);
  console.error(error);
  process.exitCode = 1;
  if (!page.isClosed()) await shot('failure');
} finally {
  await writeFile(join(output, widthArg + '-browser.json'), JSON.stringify(report, null, 2) + '\n');
  await browser.close();
}



