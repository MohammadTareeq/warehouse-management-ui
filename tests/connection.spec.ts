import { expect, test } from '@playwright/test';

test('the UI connects to the running warehouse API', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Warehouse Management System' })).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('API connected');
});

test('the proxy preserves the browser origin for CSRF-protected login', async ({ page }) => {
  await page.goto('/');
  const statuses = await page.evaluate(async () => {
    const csrfResponse = await fetch('/api/auth/csrf/');
    if (!csrfResponse.ok) {
      throw new Error('The API did not return a CSRF token.');
    }
    const { csrf_token } = await csrfResponse.json();
    const request = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    };
    const withoutToken = await fetch('/api/auth/login/', request);
    const withToken = await fetch('/api/auth/login/', {
      ...request,
      headers: { ...request.headers, 'X-CSRFToken': csrf_token },
    });
    return [withoutToken.status, withToken.status];
  });
  // Without the token Django rejects the request. With it, login validation checks the body.
  expect(statuses).toEqual([403, 400]);
});
