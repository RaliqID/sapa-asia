import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const [base, output] = process.argv.slice(2);
if (!base || !output) throw new Error('Usage: node landing-browser.mjs LANDING_URL EVIDENCE_DIR [desktop tablet mobile reduced fallback nojs]');

const landing = new URL(base);
const { chromium } = await import(process.env.SAPA_PLAYWRIGHT ? pathToFileURL(process.env.SAPA_PLAYWRIGHT).href : 'playwright-core');
const sizes = [
  { id: 'desktop', width: 1440, height: 900 },
  { id: 'tablet', width: 768, height: 1024, touch: true },
  { id: 'mobile', width: 375, height: 812, touch: true },
  { id: 'reduced', width: 375, height: 812, touch: true, reduce: true },
  { id: 'fallback', width: 375, height: 812, touch: true, reduce: true, noWebGL: true },
  { id: 'nojs', width: 375, height: 812, touch: true, disableJS: true },
];
const selection = process.argv.slice(4);
const regions = ['Asia Tenggara', 'Asia Timur', 'Asia Selatan', 'Asia Tengah', 'Asia Barat'];
const normalized = value => value.trim().replace(/\s+/g, ' ');

function watch(page, report) {
  page.on('console', message => {
    if (message.type() === 'error') report.faults.push({ console: message.text() });
    if (message.type() === 'warning') report.warnings.push(message.text());
  });
  page.on('pageerror', error => report.faults.push({ exception: error.message }));
  page.on('response', res => {
    if (res.status() >= 400) report.faults.push({ status: res.status(), url: res.url() });
  });
  page.on('requestfailed', req => {
    report.faults.push({ network: req.failure()?.errorText, url: req.url() });
  });
}

async function waitText(page, selector, expected) {
  await page.waitForFunction(({ selector, expected }) => {
    return document.querySelector(selector)?.textContent.trim() === expected;
  }, { selector, expected });
}

async function decodeImages(scope) {
  return scope.locator('img').evaluateAll(async imgs => {
    const sources = [];
    for (const img of imgs) {
      if (!img.getClientRects().length) continue;
      if (img.loading === 'lazy') img.loading = 'eager';
      await img.decode();
      if (img.naturalWidth === 0) throw Error('Undecoded image: ' + img.currentSrc);
      const url = new URL(img.currentSrc);
      if (url.origin !== location.origin) throw Error('Unexpected remote image: ' + url.href);
      sources.push(url.pathname);
    }
    return sources;
  });
}

async function headerNav(page, hash) {
  const link = page.locator('header.site-header a[href="' + hash + '"]:visible').first();
  assert.ok(await link.count(), 'Missing visible header link for ' + hash);
  await link.click();
  await page.waitForURL(url => url.hash === hash);
}

async function openRegion(page, index) {
  const pill = page.locator('[data-fly-stop="' + index + '"]');
  await pill.click();
  await pill.and(page.locator('[aria-pressed="true"]')).waitFor();
  await waitText(page, '#fly-region', regions[index]);
}

async function openDesk(page, act) {
  const button = page.locator('[data-desk-act="' + act + '"]');
  await button.click();
  await button.and(page.locator('[aria-pressed="true"]')).waitFor();
  if (act !== 'overview') await page.locator('[data-artifact="' + act + '"]').waitFor();
}

async function run(browser, spec) {
  const report = { ...spec, browser: browser.version(), target: landing.href, checks: {}, faults: [], warnings: [] };
  const tag = spec.width + '-' + spec.id;
  const page = await browser.newPage({
    viewport: { width: spec.width, height: spec.height },
    isMobile: Boolean(spec.touch), hasTouch: Boolean(spec.touch),
    reducedMotion: spec.reduce ? 'reduce' : 'no-preference',
    javaScriptEnabled: !spec.disableJS,
  });
  page.setDefaultTimeout(20000);
  watch(page, report);
  function record(label, result) {
    report.checks[label] = result;
    console.log(tag, label, JSON.stringify(result));
  }
  async function screenshot(label, element) {
    const actual = await page.evaluate(() => ({
      viewport: innerWidth, root: document.documentElement.scrollWidth, body: document.body.scrollWidth,
    }));
    assert.equal(actual.viewport, spec.width);
    assert.equal(actual.root, actual.viewport, label + ' root overflow');
    assert.equal(actual.body, actual.viewport, label + ' body overflow');
    const filename = tag + '-' + label + '.jpg';
    if (element && !spec.disableJS) {
      await page.evaluate(() => document.getElementById('cara-kerja').scrollIntoView({block:'start',behavior:'instant'}));
      await page.waitForTimeout(350);
    }
    if (label === 'meja' && !spec.noWebGL) {
      await page.waitForFunction(() => [...document.querySelectorAll('[data-hotspot]')].filter(button => button.getClientRects().length && !button.hidden).length === 3);
      await page.waitForTimeout(850);
    }
    await (spec.disableJS && element ? element : page).screenshot({
      path: join(output, filename), type: 'jpeg', quality: 88, timeout: 50000, animations: 'disabled',
    });
    return { filename, actual };
  }
  const activate = locator => spec.touch ? locator.tap() : locator.click();
  let failure;
  try {
    const target = spec.disableJS ? new URL('#cara-kerja', landing) : landing;
    const response = await page.goto(target.href, { waitUntil: 'domcontentloaded' });
    assert.equal(response.status(), 200);
    const guide = page.locator('[data-field-guide]');
    const panels = guide.locator('[data-guide-entry]');
    const controls = guide.locator('[data-guide-index]');
    if (spec.disableJS) {
      assert.equal(await panels.count(), 4);
      for (const panel of await panels.all()) assert.ok(await panel.isVisible(), 'Each step remains readable without JS');
      assert.equal(await guide.locator('[data-guide-index]:visible').count(), 0, 'Show only controls that can be used');
      record('nojs-how', await screenshot('how-nojs', guide));
    } else {
      const stage = spec.noWebGL ? 'poster' : 'ready';
      await page.locator('#cloud-opening').waitFor({ state: 'hidden' });
      await page.locator('#world-stage[data-world-state="' + stage + '"]').waitFor();
      await page.evaluate(() => document.fonts.ready);
      assert.match(normalized(await page.locator('#world-title').innerText()), /asia.*awan/i);
      assert.equal(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches), Boolean(spec.reduce));
      record('hero', { stage, ...(await screenshot('hero')) });

      if (spec.noWebGL) {
        const search = page.locator('.chapter-caption--panorama [data-country-open]:visible');
        assert.ok(await search.count(), 'Fallback hero search CTA missing');
        await search.first().click();
        await page.locator('#world-country-search[open]').waitFor();
        await waitText(page, '#world-country-status', '48 negara ditemukan');
        await page.locator('#world-country-close').click();
        record('fallback-search', '48 actual entries available from hero fallback action');
      }
      if (spec.id === 'desktop') {
        const opener = page.locator('.site-header [data-country-open]');
        await opener.click();
        const search = page.locator('#world-country-search[open]');
        const input = search.locator('#world-country-input');
        await input.waitFor();
        await waitText(page, '#world-country-status', '48 negara ditemukan');
        await input.fill('TidakAda123456789');
        await waitText(page, '#world-country-status', 'Negara tidak ditemukan.');
        await input.fill('');
        await page.keyboard.press('Escape');
        await search.waitFor({ state: 'hidden' });
        assert.ok(await opener.evaluate(node => document.activeElement === node));
        await opener.click();
        await input.fill('Jepang');
        await search.locator('[data-country-id="JPN"]').click();
        await page.locator('#country-preview[open]').waitFor();
        await waitText(page, '#country-preview-name', 'Jepang');
        await page.locator('#country-preview-profile').waitFor();
        assert.equal(await page.locator('#country-preview-profile').getAttribute('href'), '/profil/jepang');
        await page.locator('#country-preview-close').click();
        record('country-search', '48 actual entries, empty query result, Escape focus, Japan panel and profile route');
      }

      await headerNav(page, '#cara-kerja');
      await guide.waitFor();
      await page.waitForFunction(() => Math.abs(document.querySelector('#cara-kerja').getBoundingClientRect().top - document.querySelector('.site-header').getBoundingClientRect().bottom) < 3);
      assert.equal(await controls.count(), 4);
      assert.equal(await panels.count(), 4);
      const prev = guide.locator('[data-guide-prev]');
      const next = guide.locator('[data-guide-next]');
      const active = page.locator('[data-guide-entry]:visible');
      async function step(index) {

        const button = controls.nth(index);
        const selectedId = await button.getAttribute('aria-controls');
        assert.ok(selectedId, 'ARIA controls association missing at step ' + (index + 1));
        const expected = page.locator('[id="' + selectedId + '"]');
        await expected.waitFor();
        assert.equal(await active.count(), 1, 'Expected exactly one active guide panel');
        assert.ok(

          await button.evaluate(button => ['aria-selected','aria-pressed','aria-current'].some(attr => ['true','step'].includes(button.getAttribute(attr)))),
          'Expected accessible active step status',
        );
        const announcement = guide.locator('[data-guide-status]');
        assert.match(await announcement.textContent(), new RegExp('Langkah ' + (index + 1) + ' dari 4'));
        const title = normalized(await expected.locator('h2,h3,h4').first().innerText());
        const photos = await decodeImages(expected);
        if (spec.reduce) {
          assert.equal(await expected.locator('.field-copy').evaluate(node => getComputedStyle(node).animationName), 'none');
        }
        return { id: selectedId, title, photos };
      }
      const first = await step(0);
      assert.ok(await prev.isDisabled(), 'Previous action must be disabled at the first step');
      record('guide-1', { ...first, ...(await screenshot('how-step1', guide)) });
      await activate(next);
      const second = await step(1);
      const profileLink = active.locator('a[href^="/profil/"]').first();
      assert.equal(await profileLink.getAttribute('href'), '/profil/jepang');
      record('guide-2', { ...second, ...(spec.id === 'desktop' || spec.id === 'mobile' ? await screenshot('how-step2', guide) : {}) });
      if (spec.id === 'desktop') {
        await controls.nth(1).focus();
        await page.keyboard.press('ArrowRight');
        await step(2);
        assert.ok(await controls.nth(2).evaluate(node => document.activeElement === node));
        await page.keyboard.press('End');
        await step(3);
        await page.keyboard.press('Home');
        await step(0);
        assert.equal(new URL(page.url()).hash, '#cara-kerja');
        record('guide-keyboard', 'ArrowRight, End, Home select and keep focus');
      }
      await activate(controls.nth(2));
      const third = await step(2);
      assert.ok(await active.locator('a[href="#perjalanan"], a[href*="/dashboard"]').count(), 'No task action from practice step');
      assert.match(await active.innerText(), /sumimasen/i);
      assert.match(await active.innerText(), /すみません/);
      const audio = active.getByRole('button', { name: 'Dengar frasa' });
      await audio.waitFor();
      assert.ok(await audio.isEnabled());
      if (spec.id === 'desktop') {
        await page.evaluate(() => {
          const status = document.querySelector('[data-guide-entry="2"] [data-speak-status]');
          window.qaSpeechStatuses = [];
          new MutationObserver(() => {
            if (status.textContent) window.qaSpeechStatuses.push(status.textContent.trim());
          }).observe(status, { childList: true, characterData: true, subtree: true });
        });
        await audio.click();
        await page.waitForFunction(() => window.qaSpeechStatuses.length > 0);
        await active.locator('[data-speak-text][aria-pressed="false"]').waitFor();
        record('guide-audio', await page.evaluate(() => window.qaSpeechStatuses));
      }
      record('guide-3', { ...third, ...(['desktop','mobile'].includes(spec.id) ? await screenshot('how-step3', guide) : {}) });
      await activate(controls.nth(3));
      const fourth = await step(3);
      assert.ok(await next.isDisabled(), 'Next action must be disabled at the last step');
      const stamp = active.locator('[data-guide-stamp-imprint]');
      assert.equal(await stamp.isVisible(), false, 'Sample stamp appears only after user action');
      await activate(active.getByRole('button', { name: 'Coba cap' }));
      await stamp.waitFor();
      await waitText(page, '[data-guide-stamp-status]', 'Contoh stempel Jepang tercap.');
      assert.match(await stamp.innerText(), /JEPANG/);
      record('guide-4', {
        ...fourth, sampleStamp: true,
        ...(['desktop', 'mobile'].includes(spec.id) ? await screenshot('how-step4', guide) : {}),
      });
      await activate(prev);
      await step(2);
      assert.equal(new URL(page.url()).hash, '#cara-kerja', 'Selecting a step should leave the section URL intact');

      if (spec.id === 'desktop') {
        await activate(controls.nth(1));
        await step(1);
        const [profileResponse] = await Promise.all([page.waitForNavigation(), profileLink.click()]);
        assert.equal(profileResponse.status(), 200);
        assert.equal(new URL(page.url()).pathname, '/profil/jepang');
        assert.equal(normalized(await page.locator('h1').innerText()), 'Jepang');
        assert.equal((await decodeImages(page.locator('main'))).filter(src => /\/profile\/(asakusa|photos\/JPN)/.test(src)).length >= 1, true);
        await page.goBack({ waitUntil: 'domcontentloaded' });
        await page.waitForURL(url => url.pathname === '/landing/' && url.hash === '#cara-kerja');
        await step(1);
        record('guide-to-profile', 'Japan profile HTTP 200 with local Japan photos, Back restores Asakusa step');
      }

      if (spec.id === 'tablet') {
        await activate(controls.nth(0));
        await step(0);
        await active.locator('a[href="#tujuan"]').click();
        await page.waitForURL(url => url.hash === '#tujuan');
        await page.locator('#world-story[data-world-atlas-ready]').waitFor();
        record('guide-to-atlas', 'First step links to the live atlas');
      }

      if (spec.id === 'desktop' || spec.id === 'fallback') {
        const goRegion = await page.goto(new URL('#anatomi-asia', landing).href, { waitUntil: 'domcontentloaded' });
        if (goRegion) assert.equal(goRegion.status(), 200);
        const flyState = spec.noWebGL ? 'fallback' : 'ready';
        await page.locator('#anatomi-asia[data-fly-state="' + flyState + '"]').waitFor();
        await page.locator('[data-fly-stop="0"][aria-pressed="true"]').waitFor();
        for (const index of [1, 2, 3, 4, 0]) await openRegion(page, index);
        await page.waitForFunction(() => Math.abs(document.querySelector('#anatomi-asia').getBoundingClientRect().top - document.querySelector('.site-header').getBoundingClientRect().bottom) < 2);
        const thumb = page.locator('.fly-thumb[data-photo-idx="1"]');
        await thumb.click();
        await thumb.and(page.locator('[aria-pressed="true"]')).waitFor();
        const decoded = await decodeImages(page.locator('#fly-visual'));
        assert.ok(decoded.some(src => src.endsWith('.webp')));
        record('regions', { flyState, regions, ...(await screenshot('kawasan')) });
      }
      if (['desktop', 'mobile', 'fallback'].includes(spec.id)) {
        if (spec.id === 'desktop') {
          await headerNav(page, '#perjalanan');
        } else {
          if (new URL(page.url()).hash !== '#cara-kerja') await headerNav(page, '#cara-kerja');
          await activate(controls.nth(2));
          await step(2);
          await active.locator('a[href="#perjalanan"]').click();
          await page.waitForURL(url => url.hash === '#perjalanan');
          record('guide-to-desk', 'Practice CTA reaches the expedition desk');
        }
        const deskState = spec.noWebGL ? 'poster' : 'ready';
        await page.locator('#expedition-scene[data-desk-render="' + deskState + '"]').waitFor();
        await page.locator('[data-desk-act="overview"][aria-pressed="true"]').waitFor();
        record('desk-overview', { deskState, ...(await screenshot('meja')) });
        for (const act of ['journal', 'mission', 'passport', 'overview']) await openDesk(page, act);
        record('desk-tabs', ['journal', 'mission', 'passport', 'overview']);
      }
    }
    report.unexpectedFaults = spec.noWebGL
      ? report.faults.filter(entry => !/THREE\.WebGLRenderer: (A WebGL context could not be created|Error creating WebGL context)/.test(entry.console ?? ''))
      : report.faults;
    assert.deepEqual(report.unexpectedFaults, [], 'Unexpected runtime faults');
  } catch (error) {
    failure = error;
    const context = await page.evaluate(() => ({
      href: location.href, scrollY, worldState: document.querySelector('#world-stage')?.dataset.worldState,
      activeElement: document.activeElement?.outerHTML.slice(0, 300),
    })).catch(() => ({}));
    report.error = { message: error.message, stack: error.stack, context };
    await page.screenshot({ path: join(output, tag + '-failure.jpg'), timeout: 18000 }).catch(cause => report.error.screenshot = cause.message);
  } finally {
    report.status = failure ? 'FAILED' : 'PASS';
    await writeFile(join(output, tag + '.json'), JSON.stringify(report, null, 2));
    await page.close();
  }
  if (failure) console.error(tag, failure.message);
  return report;
}

(async () => {
  await mkdir(output, { recursive: true });
  const reports = [];
  for (const group of [false, true]) {
    const cases = sizes.filter(spec => Boolean(spec.noWebGL) === group && (!selection.length || selection.includes(spec.id)));
    if (!cases.length) continue;
    const browser = await chromium.launch({
      args: group ? ['--disable-webgl'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    });
    try {
      for (const spec of cases) reports.push(await run(browser, spec));
    } finally {
      await browser.close();
    }
  }
  await writeFile(join(output, 'matrix.json'), JSON.stringify(reports, null, 2));
  assert.ok(reports.length, 'No tests selected');
  if (reports.some(report => report.status === 'FAILED')) process.exitCode = 1;
})().catch(error => { console.error(error); process.exitCode = 1; });
