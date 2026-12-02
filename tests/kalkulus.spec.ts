import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page, baseURL }) => {
  // Exercise the built artifact without sending test traffic to analytics providers.
  await page.route('**/*', route =>
    new URL(route.request().url()).origin === baseURL ? route.continue() : route.abort(),
  );
});

test('set 6 opens from a deep link and exposes every exercise and both PDFs', async ({ page }) => {
  await page.goto('/kalkulus/#pr6');
  await expect(page.locator('#kalkulus-active-title')).toContainText('PR 6');
  await expect(page.locator('.kalkulus-pr-item')).toHaveCount(6);
  await expect(page.locator('.topic-section')).toHaveCount(8);
  await expect(page.locator('.problem-card')).toHaveCount(20);
  await expect(page.locator('#kalkulus-download-problem')).toHaveAttribute('href', 'pr6/main.pdf');
  await expect(page.locator('#kalkulus-download-solution')).toHaveAttribute('href', 'pr6/main_sol.pdf');
  await page.locator('#prob-pr6-t8-p2 .toggle-sol-btn').click();
  await expect(page.locator('#sol-pr6-t8-p2 a')).toBeVisible();
  await expect(page.locator('#sol-pr6-t8-p2 .katex')).not.toHaveCount(0);
  await expect(page.locator('.katex-error')).toHaveCount(0);
});

test('solutions keep their diagrams and topic numbers after tab switches and searches', async ({ page }) => {
  await page.goto('/kalkulus/');
  await page.locator('#kalkulus-mode-separate').click();
  await page.locator('#kalkulus-tab-solutions').click();
  const figures = page.locator('.tikz-container img');
  await expect(figures).toHaveCount(8);
  await expect.poll(() => figures.evaluateAll(images =>
    images.every(image => image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0),
  )).toBe(true);

  const search = page.locator('#kalkulus-search-input');
  await search.fill('Grafik Fungsi');
  await expect(page.locator('#sol-pr1-t5-p1 img')).toBeVisible();
  const literal = '<mark>tidak ditemukan</mark>';
  await search.fill(literal);
  await expect(page.locator('.empty-state')).toContainText(literal);
  await expect(page.locator('.empty-state mark')).toHaveCount(0);
  await page.locator('#kalkulus-clear-search').click();
  await expect(figures).toHaveCount(8);
});
