import { test, expect } from './site-test';

for (const width of [320, 390]) {
  test('homework questions and solutions fit a ' + width + 'px phone', async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    for (let set = 1; set <= 6; set++) {
      await page.goto('/kalkulus/#sol-pr' + set + '-t1-p1');
      const solution = page.locator('#sol-pr' + set + '-t1-p1 .card-body');
      await expect(solution).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      if (set === 4) {
        const horizontalScroll = await solution.evaluate(card => {
          card.scrollLeft = card.scrollWidth;
          return card.scrollLeft;
        });
        expect(horizontalScroll).toBeGreaterThan(0);
      }
      await page.locator('#kalkulus-tab-problems').click();
      await expect(page.locator('.problem-card').first()).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
  });
}

test('homework selection survives refresh, Back and Forward', async ({ page }) => {
  await page.goto('/kalkulus/');
  const title = page.locator('#kalkulus-active-title');
  await page.locator('[data-pr="6"]').click();
  await expect(page).toHaveURL(/#pr6$/);
  await page.locator('[data-pr="2"]').click();
  await expect(page).toHaveURL(/#pr2$/);
  await page.reload();
  await expect(title).toContainText('PR 2:');
  await page.goBack();
  await expect(title).toContainText('PR 6:');
  await page.goBack();
  await expect(title).toContainText('PR 1:');
  await page.goForward();
  await expect(title).toContainText('PR 6:');
});

test('the mobile portal exposes the current homework, mode and list', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/kalkulus/#pr3-solutions');
  const title = page.getByRole('heading', { level: 1 });
  await expect(title).toContainText('PR 3:');
  const mode = page.getByRole('group', { name: 'Mode latihan' });
  const list = page.getByRole('group', { name: 'Daftar yang ditampilkan' });
  await expect(mode.getByRole('button', { pressed: true })).toHaveText('Halaman Terpisah');
  await expect(list.getByRole('button', { pressed: true })).toHaveText('Daftar Solusi');
  await list.getByRole('button', { name: 'Daftar Soal' }).click();
  await expect(list.getByRole('button', { pressed: true })).toHaveText('Daftar Soal');
  await page.goBack();
  await expect(list.getByRole('button', { pressed: true })).toHaveText('Daftar Solusi');
  await page.getByRole('button', { name: 'Buka daftar pekerjaan rumah' }).click();
  const drawer = page.getByRole('dialog');
  await expect(drawer.locator('button[aria-current="true"]')).toContainText('PR 3');
  await drawer.getByRole('button', { name: /^PR 2/ }).click();
  await expect(title).toContainText('PR 2:');
  await mode.getByRole('button', { name: 'Satu Halaman (Reveal)' }).click();
  await expect(mode.getByRole('button', { pressed: true })).toHaveText('Satu Halaman (Reveal)');
  await expect(list).toBeHidden();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.locator('button[aria-current="true"]')).toContainText('PR 2');
  await expect(title).toBeVisible();
});

test('the archive describes the right sets and serves the same PDFs as the portal', async ({ page, request }) => {
  await page.goto('/teaching/2026-06-19-kalkulus-1-sp-portal/#arsip-pr');
  const compilation = page.getByRole('link', { name: 'Unduh Kuis 4–6, Paket A dan B (PDF, 6 halaman)' });
  await expect(compilation).toHaveAttribute('href', '/files/kalkulus/kuis/problem.pdf');
  const rows = page.getByRole('row').filter({ hasText: /PR [1-6]:/ });
  await expect(rows).toHaveCount(6);
  await expect(rows.nth(4)).not.toContainText('Persamaan Diferensial');
  await expect(rows.nth(5)).toContainText('Persamaan Diferensial Terpisah');
  const data = await (await request.get('/kalkulus/problems_data.json')).json();
  for (const pr of data.prs) {
    const links = rows.nth(pr.pr_number - 1).getByRole('link');
    for (const [index, source] of [pr.pdf_url, pr.sol_pdf_url].entries()) {
      const archiveURL = await links.nth(index).getAttribute('href');
      const [archived, portal] = await Promise.all([
        request.get(archiveURL!), request.get('/kalkulus/' + source),
      ]);
      expect(archived.status()).toBe(200);
      expect(portal.status()).toBe(200);
      expect(archived.headers()['content-type']).toContain('application/pdf');
      const bytes = await archived.body();
      expect(bytes.subarray(0, 5).toString()).toBe('%PDF-');
      expect(bytes.equals(await portal.body())).toBe(true);
    }
  }
});

test('closing an inline solution restores its keyboard trigger and expanded state', async ({ page }) => {
  await page.goto('/kalkulus/#pr1');
  const toggle = page.locator('#prob-pr1-t5-p1 .toggle-sol-btn');
  const solution = page.locator('#sol-pr1-t5-p1');
  await expect(toggle).toHaveAttribute('aria-controls', 'sol-pr1-t5-p1');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(solution).toBeVisible();
  await solution.getByRole('button', { name: 'Sembunyikan' }).press('Space');
  await expect(solution).toBeHidden();
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
});

test('Back and Forward restore the question list and the selected solution', async ({ page }) => {
  await page.goto('/kalkulus/#pr1');
  await page.locator('#kalkulus-mode-separate').click();
  const question = page.locator('#prob-pr1-t5-p1 .jump-to-sol-btn');
  await question.click();
  const solution = page.locator('#sol-pr1-t5-p1.solution-card');
  await expect(solution).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/#pr1-problems$/);
  await expect(question).toBeVisible();
  await expect(page.locator('.solution-card')).toHaveCount(0);
  await page.reload();
  await expect(question).toBeVisible();
  await page.goForward();
  await expect(page).toHaveURL(/#sol-pr1-t5-p1$/);
  await expect(solution).toBeVisible();
  await page.goBack();
  await page.goBack();
  await expect(page).toHaveURL(/#pr1$/);
  await expect(page.locator('#prob-pr1-t5-p1 .toggle-sol-btn')).toBeVisible();
});

test('a failed homework request offers the archive and retries the original deep link', async ({ page }) => {
  await page.route('**/kalkulus/problems_data.json', route => route.abort(), { times: 1 });
  await page.goto('/kalkulus/#sol-pr4-t1-p1');
  await expect(page.getByRole('status')).toContainText('Gagal memuat soal');
  await expect(page.locator('#kalkulus-download-problem')).toBeHidden();
  await expect(page.locator('#kalkulus-download-solution')).toBeHidden();
  await expect(page.locator('#kalkulus-mode-separate')).toBeHidden();
  const archive = page.getByRole('link', { name: 'Buka arsip soal dan solusi (PDF)' });
  await expect(archive).toBeVisible();
  await expect(archive).toHaveAttribute('href', '/teaching/2026-06-19-kalkulus-1-sp-portal/#arsip-pr');
  await page.getByRole('button', { name: 'Coba lagi' }).click();
  await expect(page.locator('#sol-pr4-t1-p1.solution-card')).toBeVisible();
  await expect(page.locator('#kalkulus-download-solution')).toHaveAttribute('href', 'pr4/main_sol.pdf');
  await expect(archive).toHaveCount(0);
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
