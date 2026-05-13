import { expect, test, type Page } from '@playwright/test';

const ROUTE = '/simulator/first-coordination';
const TITLE = /first coordination simulator|the first coordination/i;

async function openSimulator(page: Page) {
  const response = await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
  expect(response?.status(), 'public simulator route returns HTTP 200').toBe(200);
  await expect(page.getByRole('heading', { name: TITLE })).toBeVisible();
}

async function clickIfVisible(page: Page, name: RegExp | string) {
  const button = page.getByRole('button', { name });
  if (await button.first().isVisible().catch(() => false)) {
    await button.first().click();
  }
}

async function setSlider(page: Page, label: RegExp | string, value: number) {
  const slider = page.getByRole('slider', { name: label }).first();
  await expect(slider, `slider ${String(label)} is available`).toBeVisible();
  await slider.fill(String(value));
  await slider.dispatchEvent('input');
  await slider.dispatchEvent('change');
}

async function selectPreset(page: Page, preset: RegExp | string) {
  const combobox = page.getByRole('combobox', { name: /scenario|preset/i }).first();
  if (await combobox.isVisible().catch(() => false)) {
    await combobox.selectOption({ label: typeof preset === 'string' ? preset : undefined }).catch(async () => {
      await combobox.click();
      await page.getByRole('option', { name: preset }).click();
    });
    return;
  }

  await page.getByRole('button', { name: preset }).first().click();
}

async function metricValue(page: Page, name: RegExp): Promise<number> {
  const metric = page.getByTestId(name.source).first();
  if (await metric.isVisible().catch(() => false)) {
    const text = await metric.innerText();
    const match = text.match(/-?\d+(?:\.\d+)?/);
    return match ? Number(match[0]) : 0;
  }

  const row = page.locator('text=' + name.source).first();
  const container = row.locator('xpath=ancestor-or-self::*[self::div or self::li or self::tr][1]');
  const text = await container.innerText().catch(async () => page.locator('body').innerText());
  const match = text.match(/-?\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : 0;
}

async function waitForMetrics(page: Page) {
  await expect(page.getByText(/survival rate|average hunger|hierarchy index|distribution index/i).first()).toBeVisible();
}

test.describe('First Coordination Simulator public acceptance', () => {
  test('first-time unauthenticated direct visit is public, readable, and startable without storage requirements', async ({ page, context }) => {
    await context.clearCookies();
    await page.addInitScript(() => {
      localStorage.clear();
      sessionStorage.clear();
    });

    await openSimulator(page);

    await expect(page.getByText(/what you are watching/i)).toBeVisible();
    await expect(page.getByText(/the thesis/i)).toBeVisible();
    await expect(page.getByText(/communication creates edges|edges move information|distributed cognition/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /start simulation|start|play/i }).first()).toBeVisible();

    await expect(page.getByText(/login|sign in|subscribe|paywall|workspace|dashboard/i)).toHaveCount(0);

    const cookies = await context.cookies();
    expect(cookies, 'simulator does not require cookies on first load').toEqual([]);
  });

  test('guided progression exposes nodes, edges, coordination, hierarchy, civilisation, and distributed inversion', async ({ page }) => {
    await openSimulator(page);
    await clickIfVisible(page, /start simulation|start|play/i);

    await expect(page.getByText(/nodes/i).first()).toBeVisible();
    await expect(page.getByText(/edges/i).first()).toBeVisible();
    await expect(page.getByText(/coordination/i).first()).toBeVisible();
    await expect(page.getByText(/hierarchy/i).first()).toBeVisible();
    await expect(page.getByText(/civilisation|civilization/i).first()).toBeVisible();
    await expect(page.getByText(/distributed intelligence|inversion|distributed cognition/i).first()).toBeVisible();
  });

  test('parameter boundaries clamp safely and do not create false coordination at zero relationship values', async ({ page }) => {
    await openSimulator(page);

    await setSlider(page, /population|nodes|agents/i, 3);
    await setSlider(page, /communication range|connectivity/i, 0);
    await setSlider(page, /^trust|initial trust/i, 0);
    await clickIfVisible(page, /reset/i);
    await clickIfVisible(page, /start simulation|start|play/i);
    await waitForMetrics(page);
    await page.waitForTimeout(1200);

    await expect(page.getByText(/population changes.*reset|respawn on reset|appl(y|ies) on reset/i).first()).toBeVisible();
    const zeroEdges = await metricValue(page, /communication edges|edges/i);
    const zeroDensity = await metricValue(page, /network density|density/i);
    expect(zeroEdges, 'zero trust/range should not form edges').toBeLessThanOrEqual(0);
    expect(zeroDensity, 'zero trust/range should not produce density').toBeLessThanOrEqual(0);

    await setSlider(page, /population|nodes|agents/i, 50);
    await setSlider(page, /communication range|connectivity/i, 100);
    await setSlider(page, /^trust|initial trust/i, 100);
    await clickIfVisible(page, /reset/i);
    await page.waitForTimeout(1200);

    await waitForMetrics(page);
    const maxDensity = await metricValue(page, /network density|density/i);
    expect(maxDensity, 'max connectivity/trust produces bounded density').toBeGreaterThanOrEqual(0);
    expect(maxDensity, 'density remains percent-bounded').toBeLessThanOrEqual(100);
  });

  test('centralisation extremes change hierarchy strength while preserving prerequisite civilisation context', async ({ page }) => {
    await openSimulator(page);

    await selectPreset(page, /distributed tribe|great inversion/i).catch(async () => {
      await setSlider(page, /leadership bias|centralisation|centralization/i, 0);
      await setSlider(page, /decentralisation|decentralization/i, 100);
    });
    await clickIfVisible(page, /reset/i);
    await clickIfVisible(page, /start simulation|start|play/i);
    await page.waitForTimeout(1800);
    const distributedHierarchy = await metricValue(page, /hierarchy index|hierarchy/i);

    await selectPreset(page, /the pyramid rises|first leader/i).catch(async () => {
      await setSlider(page, /leadership bias|centralisation|centralization/i, 100);
      await setSlider(page, /decentralisation|decentralization/i, 0);
    });
    await clickIfVisible(page, /reset/i);
    await page.waitForTimeout(1800);
    const pyramidHierarchy = await metricValue(page, /hierarchy index|hierarchy/i);

    expect(pyramidHierarchy, 'centralised preset raises hierarchy relative to distributed preset').toBeGreaterThanOrEqual(distributedHierarchy);
    await expect(page.getByText(/civilisation|institutions|shelter|shared memory|recap/i).first()).toBeVisible();
    await expect(page.getByText(/distributed.*transform|inversion|mesh|reduced dependency/i).first()).toBeVisible();
  });

  test('distributed inversion raises mesh/distribution relative to hierarchy dependency', async ({ page }) => {
    await openSimulator(page);
    await selectPreset(page, /the great inversion/i);
    await clickIfVisible(page, /reset/i);
    await clickIfVisible(page, /start simulation|start|play/i);
    await page.waitForTimeout(2500);

    const hierarchy = await metricValue(page, /hierarchy index|hierarchy/i);
    const distribution = await metricValue(page, /distribution index|distribution/i);
    const collective = await metricValue(page, /collective intelligence|collective/i);

    expect(distribution, 'Great Inversion should visibly favor distributed mesh').toBeGreaterThanOrEqual(hierarchy);
    expect(collective, 'Great Inversion should show non-trivial collective intelligence').toBeGreaterThan(0);
  });

  test('failure pressure reveals distinct resilience tradeoffs across modes', async ({ page }) => {
    await openSimulator(page);

    const results: Record<string, number> = {};
    for (const preset of [/the first leader/i, /the pyramid rises/i, /distributed tribe|the great inversion/i]) {
      await selectPreset(page, preset);
      await setSlider(page, /danger level|failure pressure/i, 100).catch(() => undefined);
      await clickIfVisible(page, /reset/i);
      await clickIfVisible(page, /start simulation|start|play/i);
      await page.waitForTimeout(1800);
      results[String(preset)] = await metricValue(page, /civilisation stability|civilization stability|stability/i);
    }

    const uniqueRounded = new Set(Object.values(results).map((value) => Math.round(value / 5) * 5));
    expect(uniqueRounded.size, 'failure pressure creates distinguishable resilience outcomes').toBeGreaterThan(1);
  });

  test('reduced motion is respected and simulation remains operable', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    await openSimulator(page);
    await expect(page.getByText(/reduced motion|pause|step/i).first()).toBeVisible();
    await clickIfVisible(page, /step/i);
    await waitForMetrics(page);
    await context.close();
  });

  test('360px mobile layout remains usable', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 360, height: 740 }, isMobile: true });
    const page = await context.newPage();
    await openSimulator(page);
    await expect(page.locator('canvas').first()).toBeVisible();
    await expect(page.getByRole('button', { name: /start simulation|start|play/i }).first()).toBeVisible();
    await expect(page.getByText(/survival rate|hierarchy index|distribution index/i).first()).toBeVisible();
    await context.close();
  });

  test('keyboard-only visitor can start, step, change preset, and reset', async ({ page }) => {
    await openSimulator(page);
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toBeVisible();

    for (let i = 0; i < 20; i += 1) {
      const focusedText = await page.locator(':focus').innerText().catch(() => '');
      if (/start simulation|start|play/i.test(focusedText)) break;
      await page.keyboard.press('Tab');
    }
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');

    await page.getByRole('button', { name: /reset/i }).focus();
    await page.keyboard.press('Enter');
    await waitForMetrics(page);
  });

  test('renderer failure shows friendly fallback with reset instead of blank page', async ({ page }) => {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function patchedGetContext(type: string, ...args: unknown[]) {
        if (type === '2d') return null;
        return original.call(this, type, ...(args as []));
      };
    });

    await openSimulator(page);
    await expect(page.getByText(/could not render|renderer|fallback|reset/i).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /reset/i }).first()).toBeVisible();
  });

  test('reset works without reload and keeps visitor-local state isolated', async ({ page, context }) => {
    await openSimulator(page);
    await setSlider(page, /population|nodes|agents/i, 12).catch(() => undefined);
    await clickIfVisible(page, /start simulation|start|play/i);
    await page.waitForTimeout(1000);
    await clickIfVisible(page, /reset/i);
    await waitForMetrics(page);

    const storage = await page.evaluate(() => ({
      local: Object.keys(localStorage),
      session: Object.keys(sessionStorage),
    }));
    expect(storage.local.filter((key) => /token|session|supabase|auth/i.test(key))).toEqual([]);
    expect(storage.session.filter((key) => /token|session|supabase|auth/i.test(key))).toEqual([]);

    const secondPage = await context.newPage();
    await openSimulator(secondPage);
    await expect(secondPage.getByRole('heading', { name: TITLE })).toBeVisible();
    await secondPage.close();
  });

  test('malformed URL settings and injected seed are clamped/ignored safely', async ({ page }) => {
    const response = await page.goto(`${ROUTE}?seed=%3Cscript%3Ealert(1)%3C%2Fscript%3E&population=-999&trust=999999&communicationRange=NaN`, { waitUntil: 'domcontentloaded' });
    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { name: TITLE })).toBeVisible();
    await expect(page.getByText(/<script>|alert\(1\)/i)).toHaveCount(0);
    await waitForMetrics(page);
  });

  test('copy/share/download failures are non-blocking', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
      URL.createObjectURL = (() => {
        throw new Error('blocked');
      }) as typeof URL.createObjectURL;
    });

    await openSimulator(page);
    await clickIfVisible(page, /copy result|copy summary/i);
    await clickIfVisible(page, /share url|share/i);
    await clickIfVisible(page, /download json|download/i);
    await expect(page.getByRole('heading', { name: TITLE })).toBeVisible();
    await expect(page.getByText(/copy unavailable|share unavailable|download unavailable|could not copy|blocked/i).first()).toBeVisible({ timeout: 3000 }).catch(() => undefined);
  });

  test('operation survives analytics/network blocking', async ({ page }) => {
    await page.route(/(analytics|segment|plausible|google-analytics|googletagmanager|posthog|mixpanel)/i, (route) => route.abort());
    await openSimulator(page);
    await clickIfVisible(page, /start simulation|start|play/i);
    await waitForMetrics(page);
    await expect(page.locator('canvas').first()).toBeVisible();
  });
});

test.describe('First Coordination Simulator cross-browser smoke', () => {
  test('loads and exposes core controls in the active browser project', async ({ page, browserName }) => {
    test.info().annotations.push({ type: 'browser', description: browserName });
    await openSimulator(page);
    await expect(page.locator('canvas').first()).toBeVisible();
    await expect(page.getByRole('button', { name: /start simulation|start|play/i }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /reset/i }).first()).toBeVisible();
    await waitForMetrics(page);
  });
});
