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

  test('exposes PWA manifest, service worker, readiness endpoint, and hardened health API headers', async ({ request }) => {
    const healthRes = await request.get('/api/health');
    expect(healthRes.ok()).toBeTruthy();
    const healthHeaders = healthRes.headers();
    expect(healthHeaders['x-content-type-options']).toBe('nosniff');
    expect(healthHeaders['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(healthHeaders['permissions-policy']).toContain('camera=(self)');
    expect(healthHeaders['content-security-policy']).toContain("default-src 'self'");
    expect(healthHeaders['x-powered-by']).toBeUndefined();

    const readyRes = await request.get('/api/ready');
    expect([200, 503]).toContain(readyRes.status());
    const readyJson = await readyRes.json();
    expect(typeof readyJson.ok).toBe('boolean');

    const manifestRes = await request.get('/manifest.webmanifest');
    expect(manifestRes.ok()).toBeTruthy();
    const manifestJson = await manifestRes.json();
    expect(manifestJson.name).toBeTruthy();
    expect(Array.isArray(manifestJson.icons)).toBeTruthy();

    const swRes = await request.get('/push-sw.js');
    expect(swRes.ok()).toBeTruthy();
  });

  test('supports accessible keyboard navigation and interactive mode switching on auth screen', async ({ page }) => {
    await page.goto('/');
    const inputs = page.locator('input');
    const count = await inputs.count();
    expect(count).toBeGreaterThan(0);

    await page.keyboard.press('Tab');
    const activeTag = await page.evaluate(() => document.activeElement?.tagName || '');
    expect(['INPUT', 'BUTTON', 'A', 'SELECT']).toContain(activeTag);

    await page.getByRole('button', { name: /ลงทะเบียนโรงเรียน|Register School/i }).first().click();
    await expect(page.locator('select')).toHaveCount(2);

    await page.getByRole('button', { name: /เข้าสู่ระบบ|Sign In/i }).first().click();
    await page.getByRole('button', { name: /รหัสโรงเรียน|School Code/i }).click();
    await expect(page.locator('#school-code-lookup-input')).toBeVisible();

    await page.getByRole('button', { name: /อีเมลบัญชี|Account Email/i }).click();
    await page.getByRole('button', { name: /ลืมรหัสผ่าน\?|Forgot Password\?/i }).click();
    await expect(page.locator('[role="dialog"]')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('[role="dialog"]')).toHaveCount(0);
  });

  test('renders clean app-only pre-login in PWA standalone launch and inline cartoon video inside topic tabs', async ({ page, isMobile }) => {
    await page.goto('/?source=pwa');
    await expect(page.locator('form')).toBeVisible();
    await expect(page.locator('footer')).toHaveCount(0);

    const overflowPx = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflowPx).toBeLessThanOrEqual(2);

    if (!isMobile) {
      await page.goto('/');
      const viewportHeight = await page.evaluate(() => window.innerHeight);
      const scrollHeight = await page.evaluate(() => document.documentElement.scrollHeight);
      expect(scrollHeight).toBeLessThanOrEqual(viewportHeight + 4);

      const submitBtn = page.locator('form button[type="submit"]').first();
      await expect(submitBtn).toBeVisible();
      const submitBox = await submitBtn.boundingBox();
      expect(submitBox).toBeTruthy();
      expect((submitBox?.y ?? 0) + (submitBox?.height ?? 0)).toBeLessThanOrEqual(viewportHeight);

      const topicMenuTrigger = page.getByRole('button', { name: /หัวข้อและคลิปตัวอย่างโมดูล|Topics and module demo videos/i }).first();
      await expect(topicMenuTrigger).toBeVisible();
      await topicMenuTrigger.click();

      const moduleMenuItem = page.getByRole('menuitemradio', { name: /เช็คชื่อ & Kiosk|Attendance/i }).first();
      await expect(moduleMenuItem).toBeVisible();
      await moduleMenuItem.click();
      await expect(page.getByRole('button', { name: /การ์ตูนนำเสนอ|Cartoon Host/i }).first()).toBeVisible();
      await expect(page.getByRole('button', { name: /เสียงพากย์|Voice/i }).first()).toBeVisible();

      const roleTrigger = page.getByRole('button', { name: /รายละเอียดบทบาท|role details/i }).first();
      await expect(roleTrigger).toBeVisible();
      await roleTrigger.click();
      await expect(page.getByRole('dialog').first()).toBeVisible();
      await page.keyboard.press('Escape');
    }
  });
});
