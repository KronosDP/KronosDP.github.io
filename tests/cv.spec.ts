import { readFile } from 'node:fs/promises';
import { test, expect } from './site-test';

test.use({ reducedMotion: 'reduce' });

const downloads = [
  ['resume-ai', 'Darrel-Poli-CV', 'Teaching and Technical Training'],
  ['resume-ml', 'Darrel-Poli-Machine-Learning-Engineer', 'OpenRouter'],
  ['resume-research', 'Darrel-Poli-Research-Engineer', '0.2740 macro-F1'],
] as const;

test('CV downloads match the source exports and lead with the UI–NVIDIA collaboration', async ({ page, request }) => {
  await page.goto('/cv/');
  const choices = page.getByRole('navigation', { name: 'Download CV or résumé' });
  await expect(choices.getByRole('link')).toHaveCount(6);
  await expect(page.locator('.cv-experience__role').first()).toHaveText('NVIDIA AI Research Intern');
  await expect(page.locator('.cv-collaboration')).toContainText('Universitas Indonesia');
  for (const [stem, filename, evidence] of downloads) {
    for (const ext of ['pdf', 'txt']) {
      const href = '/cv/' + stem + '.' + ext;
      const link = choices.locator('a[href="' + href + '"]');
      await expect(link).toHaveAttribute('download', filename + '.' + ext);
      const response = await request.get(href);
      expect(response.ok()).toBe(true);
      const content = await response.body();
      expect(content.equals(await readFile('.' + href))).toBe(true);
      if (ext === 'pdf') {
        expect(response.headers()['content-type']).toContain('application/pdf');
        expect(content.subarray(0, 5).toString()).toBe('%PDF-');
      } else {
        const text = content.toString().replace(/\s+/g, ' ');
        expect(text).toMatch(/Research Experience NVIDIA AI Research Intern .*Universitas Indonesia .*NVAITC–MATH4AI research collaboration .*Engineering Experience PT Omni Solutions Indonesia .*Meeting\.ai/);
        for (const phrase of ['472,506 test examples', '28% versus TimesFM 3', '10+ concurrent', evidence]) {
          expect(text).toContain(phrase);
        }
        expect(text).not.toMatch(/RWKV-v4|preserving accuracy|\+62[\s-]*\d/);
      }
    }
  }
});

test('the home page leads with NVIDIA and the benchmark labels the scope of its results', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.timeline__role').first()).toHaveText('NVIDIA AI Research Intern');
  await page.goto('/projects/sequence-model-capacity-regular-languages/');
  await expect(page.locator('figcaption').first()).toContainText('Peak test accuracy');
  await expect(page.locator('#on-results')).toContainText('100% peak test accuracy on substring recognition');
  await expect(page.locator('.language-list__item').nth(2)).toContainText('abbccc');
  await expect(page.locator('main')).not.toContainText(/RWKV-v4|undisclosed|88\.85%/);
});

test('all six download options work on narrow screens without JavaScript', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false, viewport: { width: 320, height: 700 } });
  try {
    await page.route('**/*', route => route.request().url().startsWith(baseURL!) ? route.continue() : route.abort());
    await page.goto('/cv/');
    const links = page.locator('.cv-header__ctas a[download]');
    await expect(links).toHaveCount(6);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    for (const link of await links.all()) {
      await expect(link).toBeVisible();
      const [download] = await Promise.all([page.waitForEvent('download'), link.click()]);
      expect(download.suggestedFilename()).toBe(await link.getAttribute('download'));
      expect(await download.failure()).toBeNull();
    }
  } finally {
    await page.close();
  }
});
