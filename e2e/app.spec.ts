import { expect, test } from '@playwright/test';

test.describe('BaanPakKru Frontend Smoke & E2E', () => {
  test('renders login screen without runtime console errors or horizontal overflow', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/');
    await expect(page).toHaveTitle(/BaanPakKru|บ้านพักครู|EduVerse/i);
    await expect(page.locator('form')).toBeVisible();

    const overflowPx = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflowPx).toBeLessThanOrEqual(2);
    expect(pageErrors).toEqual([]);
  });

  test('exposes PWA manifest, service worker, and hardened health API headers', async ({ request }) => {
    const healthRes = await request.get('/api/health');
    expect(healthRes.ok()).toBeTruthy();
    const healthHeaders = healthRes.headers();
    expect(healthHeaders['x-content-type-options']).toBe('nosniff');

    const manifestRes = await request.get('/manifest.webmanifest');
    expect(manifestRes.ok()).toBeTruthy();
    const manifestJson = await manifestRes.json();
    expect(manifestJson.name).toBeTruthy();
    expect(Array.isArray(manifestJson.icons)).toBeTruthy();

    const swRes = await request.get('/push-sw.js');
    expect(swRes.ok()).toBeTruthy();
  });

  test('supports accessible keyboard navigation on auth screen', async ({ page }) => {
    await page.goto('/');
    const inputs = page.locator('input');
    const count = await inputs.count();
    expect(count).toBeGreaterThan(0);

    await page.keyboard.press('Tab');
    const activeTag = await page.evaluate(() => document.activeElement?.tagName || '');
    expect(['INPUT', 'BUTTON', 'A', 'SELECT']).toContain(activeTag);
  });
});
