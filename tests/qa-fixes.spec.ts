import { test, expect } from './site-test';

const research = '/projects/sequence-model-capacity-regular-languages/';
const archive = '/teaching/2026-06-19-kalkulus-1-sp-portal/';
const phone = { width: 390, height: 844 };

test.use({ reducedMotion: 'reduce' });

test('the profile and downloadable text agree on recent work and research', async ({ page, request }) => {
  const text = await (await request.get('/cv/resume-ai.txt')).text();
  expect(text).toContain('PT Omni Solutions Indonesia September–December 2026');
  expect(text).toContain('NVIDIA');
  expect(text).toContain('CUDA C++');
  expect(text).not.toMatch(/\\documentclass|final.year|fresh.?grad|undergraduate/i);
  for (const path of ['/', '/cv/']) {
    await page.goto(path);
    const main = page.getByRole('main');
    await expect(main).toContainText('September–December 2026');
    await expect(main).toContainText('PT Omni Solutions Indonesia');
    await expect(main).toContainText('NVIDIA');
    await expect(main).not.toContainText(/final.year|fresh.?grad|undergraduate/i);
  }
  await page.emulateMedia({ media: 'print' });
  for (const selector of ['.cv-pdf-preview', '.cv-header__ctas', '.masthead', 'footer']) {
    await expect(page.locator(selector)).toBeHidden();
  }
  await expect(page.locator('.cv-skills')).toBeVisible();
});

test('analytics queues each action once and failed copy stays on the page', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('Denied')) } });
    document.addEventListener('click', event => {
      if ((event.target as Element).closest('a')) event.preventDefault();
    });
  });
  await page.goto('/contact/');
  await page.locator('#copy-email-btn').click();
  await expect(page.locator('#email-help')).toContainText('Copy the selected address manually');
  expect(await page.evaluate(() => getSelection()?.toString())).toBe('darrel.danadyaksa19@gmail.com');
  await expect(page.locator('#contact-email')).toHaveAttribute('href', /^mailto:/);
  await page.locator('main a[data-analytics="download_pdf"]').click();
  await page.locator('main a[data-analytics="linkedin_click"]').click();
  const events = await page.evaluate(() => {
    const queue = (window as unknown as { dataLayer: string[][] }).dataLayer;
    return queue.filter(entry => entry[0] === 'event').map(entry => entry[1]);
  });
  expect(events).toEqual(['contact_click', 'download_pdf', 'linkedin_click']);
});

test('no-script visitors get working navigation, cards, email and archive links', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: phone, baseURL });
  try {
    await page.route('**/*', route => route.request().url().startsWith(baseURL!) ? route.continue() : route.abort());
    await page.goto('/projects/');
    await expect(page.locator('#nav-toggle')).toBeHidden();
    await expect(page.locator('#mobile-nav a[aria-current=page]')).toHaveText('Projects');
    await expect(page.locator('#mobile-nav a').first()).toBeVisible();
    await expect(page.locator('#filter-row')).toBeHidden();
    await expect(page.locator('.grid-cell:visible')).toHaveCount(await page.locator('.grid-cell').count());
    await page.goto('/contact/');
    await expect(page.locator('#copy-email-btn')).toBeHidden();
    await expect(page.locator('#contact-email')).toBeVisible();
    await page.goto('/kalkulus/');
    await expect(page.locator('.kalkulus-fallback a')).toHaveAttribute('href', archive + '#arsip-pr');
    await expect(page.locator('#kalkulus-menu-toggle')).toBeHidden();
  } finally {
    await page.close();
  }
});

test('landscape navigation closes as focus moves to filters and Back restores the category', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 320 });
  await page.goto('/projects/');
  const toggle = page.locator('#nav-toggle');
  await expect(toggle).toBeVisible();
  await toggle.press('Enter');
  await expect(page.locator('#mobile-nav')).toBeVisible();
  await expect(page.locator('#mobile-nav [aria-current=page]')).toHaveText('Projects');
  for (const link of await page.locator('#mobile-nav a').all()) {
    await page.keyboard.press('Tab');
    await expect(link).toBeFocused();
  }
  await page.keyboard.press('Tab');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('[data-filter=all]')).toBeFocused();
  await expect(page.locator('[data-filter=all]')).toBeInViewport();
  const filter = page.locator('[data-filter=research]');
  await filter.click();
  await page.locator('.grid-cell:visible .project-card__title').first().click();
  await expect(page).toHaveURL(new RegExp(research + '$'));
  await page.goBack();
  await expect(filter).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.grid-cell:visible:not([data-category=research])')).toHaveCount(0);
});

test('phone layouts fit, jumps clear the header, and the chart can open at full size', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto('/');
  expect(await page.locator('.code-lines').evaluate(el => el.scrollWidth <= el.clientWidth)).toBeTruthy();
  expect(await page.locator('.contact-band__ctas a').first().evaluate(el =>
    el.getBoundingClientRect().right <= el.closest('.contact-band')!.getBoundingClientRect().right)).toBeTruthy();
  await page.locator('.enter').click();
  await expect.poll(() => page.locator('main').evaluate(main =>
    main.getBoundingClientRect().top >= document.querySelector('.masthead')!.getBoundingClientRect().bottom - 1)).toBe(true);
  await page.goto(archive + '#arsip-pr');
  const links = page.locator('table a[href*="/kalkulus/pr/"]');
  await expect(links).toHaveCount(12);
  expect(await links.evaluateAll(els => els.every(el =>
    el.getBoundingClientRect().right <= innerWidth && el.clientHeight < 50))).toBe(true);
  await page.goto(research + '#on-results');
  await expect.poll(() => page.locator('#on-results').evaluate(el =>
    el.getBoundingClientRect().top >= document.querySelector('.masthead')!.getBoundingClientRect().bottom - 1)).toBe(true);
  const source = page.locator('.case-study__figure img').first();
  const width = (await source.boundingBox())!.width;
  await source.click();
  await expect(page.locator('#lightbox-original')).toBeVisible();
  await expect.poll(async () => (await page.locator('#lightbox-image').boundingBox())!.width).toBeGreaterThan(width);
});

test('a mobile set switch starts at the heading and skip preserves the selection', async ({ page }) => {
  await page.setViewportSize(phone);
  await page.goto('/kalkulus/#pr1');
  await page.locator('.problem-card').last().scrollIntoViewIfNeeded();
  await page.locator('#kalkulus-menu-toggle').click();
  await page.locator('dialog [data-pr="6"]').click();
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.querySelector('#kalkulus-menu-toggle')!.getBoundingClientRect().bottom <=
    document.querySelector('h1')!.getBoundingClientRect().top)).toBe(true);
  await page.locator('.skip-link').press('Enter');
  await expect(page.locator('main')).toBeFocused();
  await expect(page).toHaveURL(/#pr6$/);
  await page.reload();
  await expect(page.locator('h1')).toContainText('PR 6');
  await page.goto('/kalkulus/#sol-pr6-t40-p1');
  await expect(page.locator('#kalkulus-notice')).toBeVisible();
  await expect(page).toHaveURL(/#pr6-solutions$/);
});

test('deep links and keyboard jumps land at the top of the requested solution', async ({ page }) => {
  await page.setViewportSize(phone);
  await page.goto('/kalkulus/#sol-pr4-t1-p1');
  const long = page.locator('#sol-pr4-t1-p1');
  await expect(long.locator('button')).toBeFocused();
  await expect.poll(() => long.evaluate(card => {
    const gap = card.getBoundingClientRect().top - document.querySelector('#kalkulus-menu-toggle')!.getBoundingClientRect().bottom;
    return gap >= 0 && gap <= 30;
  })).toBe(true);
  await page.goto('/kalkulus/#pr1-problems');
  await page.locator('#prob-pr1-t8-p4 button').press('Enter');
  const destination = page.locator('#sol-pr1-t8-p4 button');
  await expect(destination).toBeFocused();
  await expect(destination).toBeInViewport();
  await page.keyboard.press('Tab');
  await expect(page.locator('#sol-pr1-t1-p1 button')).not.toBeFocused();
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto('/kalkulus/#pr1-solutions');
  const wide = page.locator('#sol-pr1-t1-p1 .card-body');
  await expect(wide).toHaveAttribute('tabindex', '0');
  await page.locator('#sol-pr1-t1-p1 button').press('Tab');
  await expect(wide).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => wide.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
});

test('Back restores the filtered card and changing the search removes stale deep links', async ({ page }) => {
  await page.goto('/kalkulus/#pr2-problems');
  const search = page.locator('#kalkulus-search-input');
  await search.fill('Limit');
  const questions = page.locator('.jump-to-sol-btn');
  await expect(questions).toHaveCount(8);
  await questions.last().click();
  await page.goBack();
  await expect(search).toHaveValue('Limit');
  await expect(questions).toHaveCount(8);
  await expect(questions.last()).toBeFocused();
  await page.goto('/kalkulus/#pr1-problems');
  await search.fill('Grafik Fungsi');
  await page.locator('#prob-pr1-t5-p4 button').click();
  await expect(page).toHaveURL(/#sol-pr1-t5-p4$/);
  await search.fill('Pertidaksamaan');
  await expect(page).toHaveURL(/#pr1-solutions$/);
  await expect(page.locator('#sol-pr1-t5-p4')).toHaveCount(0);
});

test('math search handles whitespace, symbols and long queries, and preserves open answers', async ({ page }) => {
  await page.setViewportSize(phone);
  await page.goto('/kalkulus/#pr6');
  const search = page.locator('#kalkulus-search-input');
  const cards = page.locator('.problem-card');
  for (const [value, count] of [['  Luas Daerah  ', 4], ['√', 12], ['∫', 17]] as const) {
    await search.fill(value);
    await expect(cards).toHaveCount(count);
  }
  await search.fill('abc'.repeat(35));
  await expect(page.locator('.empty-state')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(phone.width);
  await page.locator('#kalkulus-clear-search').press('Enter');
  await expect(search).toBeFocused();
  await page.goto('/kalkulus/#pr2');
  const trigger = page.locator('#prob-pr2-t1-p1 button');
  await trigger.click();
  await search.fill('Limit');
  await expect(cards).toHaveCount(8);
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(trigger).toHaveAccessibleName(/1\.1/);
  await search.fill('');
  await expect(page.locator('#prob-pr2-t2-p5 ol').first()).toHaveCSS('list-style-type', 'lower-alpha');
});

test('the course data includes the correct hint and directions in both modes', async ({ page, request }) => {
  const data = await (await request.get('/kalkulus/problems_data.json')).json();
  const first = data.prs[1].topics[0].problems[0];
  for (const field of ['problem_raw', 'problem_html']) expect(first[field]).toContain('batas atas untuk $|x+1|$');
  for (const hash of ['pr5', 'pr5-problems', 'pr5-solutions']) {
    await page.goto('/kalkulus/#' + hash);
    const topic = page.locator('.topic-section').first();
    await expect(topic).toContainText('pilih teknik integrasi');
    await expect(topic.locator('.card-list > div')).toHaveCount(10);
  }
});
