import { test, expect } from './site-test';

const ensemble = '/teaching/2026-08-18-ensemble-learning-and-explainable-ai/';
const weekOne = '/teaching/2024-02-10-Week-1/';

test('the site description stays consistent across page-specific metadata', async ({ page }) => {
  const siteDescription = async () => page.locator('script[type="application/ld+json"]').evaluate(script =>
    JSON.parse(script.textContent!)['@graph'].find((item: Record<string, string>) => item['@type'] === 'WebSite').description
  );
  await page.goto('/');
  const home = await siteDescription();
  expect(home).toContain('Darrel Danadyaksa Poli');
  for (const path of ['/contact/', '/404.html']) {
    await page.goto(path);
    expect(await siteDescription()).toBe(home);
    const description = await page.locator('meta[name="description"]').getAttribute('content');
    expect(description).toBeTruthy();
    expect(description).not.toBe(home);
    await expect(page.locator('meta[property="og:description"]')).toHaveAttribute('content', description!);
  }
});

test('printing the CV and projects includes entries below the viewport', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 480 });
  await page.emulateMedia({ media: 'print', reducedMotion: 'no-preference' });
  for (const path of ['/cv/', '/projects/']) {
    await page.goto(path);
    const sections = page.locator('main [data-reveal]');
    await expect(sections.last()).not.toBeInViewport();
    expect(await sections.evaluateAll(elements =>
      elements.filter(element => getComputedStyle(element).opacity !== '1').map(element => element.textContent)
    )).toEqual([]);
  }
});

test('the PDF link in the contact page content serves the résumé directly', async ({ page, request }) => {
  await page.goto('/contact/');
  const link = page.getByRole('link', { name: /CV \(PDF, 2 pages\)/ });
  await expect(link).toHaveAttribute('href', '/cv/resume-ai.pdf');
  const pdf = await request.get(await link.getAttribute('href') as string);
  expect(pdf.ok()).toBe(true);
  expect(pdf.headers()['content-type']).toContain('application/pdf');
});

test('the old CV and XML sitemap addresses reach their current content', async ({ page, request }) => {
  await page.goto('/cv-json/');
  await expect(page).toHaveURL(/\/cv\/$/);
  const [legacy, current] = await Promise.all([request.get('/sitemap.xml'), request.get('/sitemap-index.xml')]);
  expect(legacy.status()).toBe(200);
  expect(current.status()).toBe(200);
  expect(legacy.headers()['content-type']).toContain('xml');
  const xml = await legacy.text();
  expect(xml).toContain('<sitemapindex');
  expect(xml).toBe(await current.text());
});

test('terminal playback follows the pause control, motion preference and viewport', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const intro = page.locator('.terminal-intro');
  const toggle = page.locator('#motion-toggle');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(intro).toHaveAttribute('data-paused', '');
  await toggle.click();
  await expect(intro).not.toHaveAttribute('data-paused', '');
  await page.locator('footer').scrollIntoViewIfNeeded();
  await expect(intro).toHaveAttribute('data-paused', '');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(intro).not.toHaveAttribute('data-paused', '');
  const typed = page.locator('#typed-code');
  await expect(typed).not.toHaveText(await typed.textContent() ?? '');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(intro).toHaveAttribute('data-paused', '');
});

test('the keyboard skip link is visible above the page and focuses main', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport({ ratio: 1 });
  expect(await skip.evaluate(link => {
    const rect = link.getBoundingClientRect();
    return document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2) === link;
  })).toBe(true);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
});

test('linked teaching headings land below the sticky header', async ({ page }) => {
  const archive = '/teaching/2026-06-19-kalkulus-1-sp-portal/';
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [390, 1200]) {
    await page.setViewportSize({ width, height: 844 });
    for (const [path, id] of [[archive, 'arsip-pr'], [ensemble, '36-shap-dan-landasan-teori-permainan-shapley']]) {
      await page.goto(path + '#' + id);
      await page.evaluate(() => document.fonts.ready);
      await expect.poll(() => page.evaluate(id => {
        const heading = document.getElementById(id)!.getBoundingClientRect();
        const header = document.querySelector('.masthead')!.getBoundingClientRect();
        return heading.top >= header.bottom && heading.bottom <= innerHeight;
      }, id)).toBe(true);
    }
  }
});

test('the XAI lecture defers distant slides and links directly to the inspection module', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(ensemble);
  const slides = page.locator('.article__prose img');
  await expect(slides).toHaveCount(6);
  const last = slides.last();
  expect(await last.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBe(0);
  await last.scrollIntoViewIfNeeded();
  await expect.poll(() => last.evaluate(img => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByRole('link', { name: 'scikit-learn.inspection' }))
    .toHaveAttribute('href', 'https://scikit-learn.org/stable/api/sklearn.inspection.html');
  await page.getByRole('link', { name: 'halaman kontak' }).click();
  await expect(page).toHaveURL(/\/contact\/$/);
});

test('project filters expose the selected category and matching cards', async ({ page }) => {
  await page.goto('/projects/');
  const filters = page.getByRole('group', { name: 'Filter projects by category' });
  await expect(filters.getByRole('button', { pressed: true })).toHaveAttribute('data-filter', 'all');
  for (const button of await filters.getByRole('button').all()) {
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(filters.getByRole('button', { pressed: true })).toHaveCount(1);
    const count = Number((await button.innerText()).split(' ').pop());
    await expect(page.locator('.grid-cell:visible')).toHaveCount(count);
  }
});

test('the mobile header names its download and closes the menu on resize or Escape', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/contact/');
  const header = page.getByRole('banner');
  await expect(header.getByRole('link', { name: 'Download CV' })).toBeVisible();
  const toggle = header.getByRole('button', { name: 'Open menu' });
  const menu = header.getByRole('navigation', { name: 'Primary, mobile' });
  await toggle.click();
  await expect(menu).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(toggle).toBeFocused();
  await toggle.click();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(menu).toBeHidden();
  await expect(header.getByRole('navigation', { name: 'Primary', exact: true })).toBeVisible();
  await expect(header.locator('#nav-toggle')).toHaveAttribute('aria-expanded', 'false');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toBeHidden();
});

test('teaching pages and the shared header identify their spoken languages', async ({ page }) => {
  for (const [path, lang] of [
    ['/kalkulus/', 'id'], [ensemble, 'id'], [weekOne, 'id'],
    ['/teaching/2023-11-08-OS-cheatsheet/', 'en'], ['/teaching/2023-12-19-before-uas/', 'en'],
    ['/teaching/', 'en'],
  ]) {
    await page.goto(path);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page.getByRole('banner')).toHaveAttribute('lang', 'en');
  }
});

test('copying the email twice clears the feedback after the last click', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} } });
  });
  await page.goto('/contact/');
  const label = page.locator('#copy-email-label');
  await page.locator('#copy-email-btn').dblclick();
  await expect(label).toHaveText('copied!');
  await expect(label).toHaveText('copy');
});

test('long articles are readable on arrival and after scrolling', async ({ page }) => {
  for (const width of [390, 1366]) {
    await page.setViewportSize({ width, height: 768 });
    for (const path of [ensemble + '#daftar-isi', weekOne]) {
      await page.goto(path);
      const prose = page.locator('.article__prose');
      await expect(prose).toHaveCSS('opacity', '1');
      await prose.locator('p').last().scrollIntoViewIfNeeded();
      await expect(prose).toHaveCSS('opacity', '1');
    }
  }
});

test('contact details and teaching content fit a phone', async ({ page }) => {
  const paths = ['/contact/', '/teaching/2023-10-25-rvu-bagian-3/',
    '/teaching/2024-01-01-luas-dan-keliling-lingkaran/',
    '/teaching/2026-06-19-kalkulus-1-sp-portal/', ensemble];
  for (const width of [320, 360, 390]) {
    await page.setViewportSize({ width, height: 844 });
    for (const path of paths) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(pageWidth, path + ' at ' + width + 'px').toBeLessThanOrEqual(width);
    }
  }
});

test('research navigation opens the named write-ups', async ({ page }) => {
  const research = '/projects/sequence-model-capacity-regular-languages/';
  for (const [label, slug] of [
    ['previous', 'multimodal-emotion-detection'],
    ['next', 'speaker-verification-distilled'],
  ]) {
    await page.goto(research);
    const link = page.locator('.case-study__pager-link').filter({ hasText: label });
    const title = await link.locator('.case-study__pager-title').innerText();
    await link.click();
    await expect(page).toHaveURL(new RegExp('/projects/' + slug + '/$'));
    await expect(page.locator('h1')).toHaveText(title);
  }
});

test('the image viewer contains and restores keyboard focus', async ({ page }) => {
  await page.goto('/talks/');
  const image = page.locator('.talk-card__figure img').first();
  const link = page.locator('a.talk-card').first();
  const dialog = page.getByRole('dialog', { name: 'Enlarged image' });
  const close = dialog.getByRole('button', { name: 'Close image' });
  await image.click();
  await expect(close).toBeFocused();
  const full = dialog.getByRole('link', { name: /Open full-size image/ });
  await expect(full).toHaveAttribute('href', await image.evaluate((img: HTMLImageElement) => img.currentSrc));
  for (const key of ['Tab', 'Shift+Tab']) {
    await page.keyboard.press(key);
    await expect(full).toBeFocused();
    await page.keyboard.press(key);
    await expect(close).toBeFocused();
  }
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(link).toBeFocused();
  await page.keyboard.press('Space');
  await expect(close).toBeFocused();
  await close.click();
  await expect(link).toBeFocused();
});

test('the homework drawer skips hidden controls and returns focus when dismissed', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/kalkulus/');
  const toggle = page.locator('#kalkulus-menu-toggle');
  const dialog = page.getByRole('dialog', { name: 'Daftar pekerjaan rumah' });
  await expect(page.locator('.problem-card').first()).toBeVisible();
  await toggle.focus();
  await page.keyboard.press('Tab');
  await expect(page.locator('#kalkulus-download-problem')).toBeFocused();
  await toggle.click();
  await expect(dialog.getByRole('button', { name: 'Tutup menu' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('link')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(toggle).toBeFocused();
  await toggle.click();
  await dialog.locator('[data-pr="6"]').click();
  await expect(toggle).toBeFocused();
  await expect(page.locator('#kalkulus-active-title')).toContainText('PR 6');
  await toggle.click();
  await page.setViewportSize({ width: 1200, height: 800 });
  await expect(dialog).toHaveCount(0);
  await page.locator('#kalkulus-sidebar [data-pr="1"]').click();
  await expect(page.locator('#kalkulus-active-title')).toContainText('PR 1');
});

test('all six homework sets render equations and prose without TeX commands', async ({ page }) => {
  await page.goto('/kalkulus/');
  let exercises = 0;
  for (let number = 1; number <= 6; number++) {
    await page.locator('#kalkulus-sidebar [data-pr="' + number + '"]').click();
    await expect(page.locator('#kalkulus-active-title')).toContainText('PR ' + number);
    const portal = page.locator('#kalkulus-content');
    await expect(portal.locator('.katex-error, .katex [mathcolor="#cc0000"]')).toHaveCount(0);
    const leaks = await portal.locator('.card-body').evaluateAll(cards => cards.flatMap(card => {
      const copy = card.cloneNode(true) as HTMLElement;
      copy.querySelectorAll('.katex').forEach(math => math.remove());
      return copy.textContent?.match(/\\(?:[a-zA-Z]+|\\)/g) ?? [];
    }));
    expect(leaks, 'Homework set ' + number).toEqual([]);
    exercises += await portal.locator('.problem-card').count();
    if (number === 5) {
      await expect(portal.locator('.topic-title').first()).toContainText('Pendahuluan & Strategi');
      await expect(portal.locator('.topic-title').last()).toContainText('Latihan Komprehensif & Problem Solving');
      await expect(portal.locator('#sol-pr5-t1-p1 ul li')).toHaveCount(2);
      await expect(portal.locator('#sol-pr5-t5-p1 table tbody tr')).toHaveCount(5);
    }
  }
  expect(exercises).toBe(124);
});

test('the CV, homepage, and structured data give the same Gemastik years', async ({ page }) => {
  await page.goto('/cv/');
  const award = page.locator('.cv-awards__row').filter({ hasText: 'Gemastik' });
  const years = await award.locator('.cv-awards__year').innerText();
  expect(years).toBe('2023 & 2024');
  await page.goto('/');
  await expect(page.getByText('Gemastik national finalist, ' + years, { exact: true })).toBeVisible();
  const profile = await page.locator('script[type="application/ld+json"]').textContent();
  const person = JSON.parse(profile!)['@graph'].find((entry: { '@type': string }) => entry['@type'] === 'Person');
  expect(person.award).toContain('Gemastik national Top 10 finalist, ' + years);
  await expect(page.locator('.hero__main .eyebrow')).toContainText('featured research · NVIDIA · AI Research Intern · Jan-Jun 2025');
  const employers = (person.worksFor ?? []).map((org: { name: string }) => org.name);
  expect(employers).not.toContain('NVIDIA');
  expect(employers).not.toContain('Meeting.ai');
});

test('recorded lessons load as thumbnails and play in place', async ({ page }) => {
  await page.goto('/teaching/');
  await page.locator('a.videos-teaser').click();
  await expect(page).toHaveURL(/\/teaching\/videos\/$/);
  const triggers = page.locator('a.video-embed__trigger');
  await expect(triggers).toHaveCount(22);
  await expect(page.locator('.video-embed iframe')).toHaveCount(0);
  const ld = JSON.parse(await page.locator('script[type="application/ld+json"]').nth(1).textContent() ?? '{}');
  expect(ld.itemListElement).toHaveLength(22);
  await triggers.first().click();
  await expect(page.locator('.video-embed iframe')).toHaveAttribute('src', /youtube-nocookie\.com\/embed\/JFPG3ISFv9M\?autoplay=1/);
  await expect(triggers).toHaveCount(21);
});
