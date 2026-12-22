import { test, expect } from '@playwright/test';
import path from 'path';

test.describe('Auth, Google OAuth Callback, Guards & SEO', () => {
  test('Google OAuth button on login redirects via /auth/callback (PKCE)', async ({ page }) => {
    let oauthTargetUrl = '';
    await page.route('**/auth/v1/authorize**', async (route) => {
      oauthTargetUrl = route.request().url();
      await route.abort();
    });

    await page.goto('/auth/login?next=/dashboard/programs', { waitUntil: 'networkidle' });
    const googleBtn = page.getByRole('button', { name: /Lanjutkan dengan Google/i });
    await expect(googleBtn).toBeVisible();
    await googleBtn.click();

    await expect
      .poll(() => oauthTargetUrl, { message: 'Expected OAuth authorize request to be triggered' })
      .toContain('provider=google');

    const parsed = new URL(oauthTargetUrl);
    const redirectTo = parsed.searchParams.get('redirect_to') || '';
    expect(redirectTo).toContain('/auth/callback');
    expect(redirectTo).toContain('next=%2Fdashboard%2Fprograms');
  });

  test('/auth/callback handles missing code cleanly and redirects to /auth/error', async ({ page }) => {
    await page.goto('/auth/callback');
    await expect(page).toHaveURL(/\/auth\/error\?error=/);
    await expect(page.getByText(/Kode autentikasi tidak ditemukan/i)).toBeVisible();
  });

  test('/auth/confirm rejects open redirect URLs', async ({ request }) => {
    const res = await request.get('/auth/confirm?next=//evil.example.com', {
      maxRedirects: 0,
    });
    expect([302, 307, 308]).toContain(res.status());
    const location = res.headers()['location'] || '';
    expect(location).not.toContain('evil.example.com');
  });

  test('non-admin member accessing /admin is redirected cleanly to /dashboard without loop', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      storageState: path.resolve('.auth/user.json'),
    });
    const page = await context.newPage();

    await page.goto('/admin');
    await expect(page).toHaveURL(/\/dashboard$/);
    await context.close();
  });

  test('public SEO files (/robots.txt, /sitemap.xml, /llms.txt) are accessible without login', async ({
    request,
  }) => {
    for (const filePath of ['/robots.txt', '/sitemap.xml', '/llms.txt']) {
      const res = await request.get(filePath, { maxRedirects: 0 });
      expect(res.status(), `Expected ${filePath} to return 200 without auth redirect`).toBe(200);
    }
  });
});
