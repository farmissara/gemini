# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: app.spec.ts >> BaanPakKru Frontend Smoke & E2E >> exposes PWA manifest, service worker, and hardened health API headers
- Location: e2e/app.spec.ts:19:3

# Error details

```
Error: expect(received).toBe(expected) // Object.is equality

Expected: "nosniff"
Received: undefined
```

# Test source

```ts
  1  | import { expect, test } from '@playwright/test';
  2  | 
  3  | test.describe('BaanPakKru Frontend Smoke & E2E', () => {
  4  |   test('renders login screen without runtime console errors or horizontal overflow', async ({ page }) => {
  5  |     const pageErrors: string[] = [];
  6  |     page.on('pageerror', (err) => pageErrors.push(err.message));
  7  | 
  8  |     await page.goto('/');
  9  |     await expect(page).toHaveTitle(/BaanPakKru|บ้านพักครู|EduVerse/i);
  10 |     await expect(page.locator('form')).toBeVisible();
  11 | 
  12 |     const overflowPx = await page.evaluate(
  13 |       () => document.documentElement.scrollWidth - window.innerWidth,
  14 |     );
  15 |     expect(overflowPx).toBeLessThanOrEqual(2);
  16 |     expect(pageErrors).toEqual([]);
  17 |   });
  18 | 
  19 |   test('exposes PWA manifest, service worker, and hardened health API headers', async ({ request }) => {
  20 |     const healthRes = await request.get('/api/health');
  21 |     expect(healthRes.ok()).toBeTruthy();
  22 |     const healthHeaders = healthRes.headers();
> 23 |     expect(healthHeaders['x-content-type-options']).toBe('nosniff');
     |                                                     ^ Error: expect(received).toBe(expected) // Object.is equality
  24 | 
  25 |     const manifestRes = await request.get('/manifest.webmanifest');
  26 |     expect(manifestRes.ok()).toBeTruthy();
  27 |     const manifestJson = await manifestRes.json();
  28 |     expect(manifestJson.name).toBeTruthy();
  29 |     expect(Array.isArray(manifestJson.icons)).toBeTruthy();
  30 | 
  31 |     const swRes = await request.get('/push-sw.js');
  32 |     expect(swRes.ok()).toBeTruthy();
  33 |   });
  34 | 
  35 |   test('supports accessible keyboard navigation on auth screen', async ({ page }) => {
  36 |     await page.goto('/');
  37 |     const inputs = page.locator('input');
  38 |     const count = await inputs.count();
  39 |     expect(count).toBeGreaterThan(0);
  40 | 
  41 |     await page.keyboard.press('Tab');
  42 |     const activeTag = await page.evaluate(() => document.activeElement?.tagName || '');
  43 |     expect(['INPUT', 'BUTTON', 'A', 'SELECT']).toContain(activeTag);
  44 |   });
  45 | });
  46 | 
```