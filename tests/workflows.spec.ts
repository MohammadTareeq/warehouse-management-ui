import { randomBytes, randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import type { Locator, Page } from '@playwright/test';
import type { Credentials, Role, Shuttle, WarehouseMap } from '../src/api/types';

function demoCredentials(role: Role): Credentials {
  const prefix = 'EVAL_' + role.toUpperCase();
  const username = process.env[prefix + '_USERNAME'];
  const password = process.env[prefix + '_PASSWORD'];
  if (!username || !password) throw new Error('Set the ' + role + ' evaluation username and password.');
  return { username, password };
}

async function enterCredentials(page: Page, credentials: Credentials) {
  await page.getByRole('textbox', { name: /Username/ }).fill(credentials.username);
  await fillPassword(page.getByLabel(/^Password/), credentials.password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}

async function fillPassword(field: Locator, password: string) {
  await expect(field).toBeEditable();
  try {
    await field.fill(password);
  } catch {
    // A failed Playwright fill can include the supplied text in its call log.
    throw new Error('The password field could not be filled.');
  }
}

async function signIn(page: Page, credentials: Credentials) {
  await page.goto('/login');
  await enterCredentials(page, credentials);
  await expect(page.getByRole('heading', { name: 'Warehouse map', exact: true })).toBeVisible();
}

function floor(page: Page) {
  return page.getByRole('group', { name: 'Warehouse floor' });
}

async function occupancy(page: Page) {
  const region = page.getByRole('region', { name: 'Current occupancy' });
  await expect(region.getByText('Storage capacity', { exact: true })).toBeVisible();
  const values = await region.locator('.metric-value').allTextContents();
  return values.slice(0, 3).map(Number);
}

async function freeCode(page: Page) {
  const label = await floor(page).getByRole('button', { name: /^[A-E][1-5] Free$/ }).first().getAttribute('aria-label');
  if (!label) throw new Error('Evaluation warehouse needs a free storage location.');
  return label.slice(0, 2);
}

async function openLoad(page: Page, code: string, number: string, quantity = '7') {
  await page.getByRole('button', { name: 'Load pallet', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Load pallet' });
  await dialog.getByRole('textbox', { name: /Pallet number/ }).fill(number);
  await dialog.getByRole('textbox', { name: /Barcode/ }).fill('0007042');
  await dialog.getByRole('textbox', { name: /Product name/ }).fill('Synthetic shelf liners');
  await dialog.getByRole('textbox', { name: /Quantity/ }).fill(quantity);
  const destination = dialog.getByRole('combobox', { name: /Destination storage location/ });
  await expect(destination.locator('option[value="A1"]')).toHaveCount(0);
  await destination.selectOption(code);
  return dialog;
}

async function openUnload(page: Page, code: string) {
  await floor(page).getByRole('button', { name: code + ' Occupied', exact: true }).click();
  await page.getByRole('button', { name: 'Unload pallet', exact: true }).click();
  return page.getByRole('dialog', { name: 'Unload pallet' });
}

function stockReply(page: Page, action: 'load' | 'unload', status: number) {
  return page.waitForResponse((response) =>
    new URL(response.url()).pathname === '/api/warehouse/' + action + '/'
    && response.request().method() === 'POST' && response.status() === status);
}

async function verifyShuttle(page: Page) {
  const response = await page.request.get('/api/warehouse/shuttle/');
  expect(response.ok()).toBe(true);
  const shuttle: Shuttle = await response.json();
  await page.getByRole('link', { name: 'Shuttle status', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Shuttle status', exact: true })).toBeVisible();
  await expect(page.getByText(shuttle.identifier, { exact: true })).toBeVisible();
  await expect(page.getByRole('progressbar', { name: 'Battery level' }))
    .toHaveAttribute('aria-valuenow', String(shuttle.battery_percentage));
  await expect(page.getByText(new RegExp('^' + shuttle.status + '$', 'i'))).toBeVisible();
}

async function verifyDashboard(page: Page) {
  await page.getByRole('link', { name: 'Auditor dashboard', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Auditor dashboard', exact: true })).toBeVisible();
  const history = page.getByRole('region', { name: 'Seven-day occupancy' });
  await expect(history.getByText(/completed days · UTC/)).toBeVisible();
  await expect(history.getByRole('listitem', { name: /occupied,.*free/ })).toHaveCount(7);
  await expect(page.getByRole('region', { name: 'Current occupancy' }).getByText('Storage capacity')).toBeVisible();
}

test('admin signs in, validates and moves stock, and opens the shuttle and dashboard', async ({ page }) => {
  const credentials = demoCredentials('admin');
  await page.goto('/login');
  await page.getByLabel(/^Password/).fill(randomUUID());
  await page.getByRole('button', { name: 'Show password' }).click();
  await expect(page.getByLabel(/^Password/)).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Hide password' }).click();
  await expect(page.getByLabel(/^Password/)).toHaveAttribute('type', 'password');
  await enterCredentials(page, { username: credentials.username, password: randomUUID() });
  await expect(page.getByRole('alert')).toContainText('Invalid username or password');
  await enterCredentials(page, credentials);
  await expect(floor(page).getByRole('button')).toHaveCount(25);
  await expect(floor(page).getByRole('button', { name: 'A1 Transfer' })).toBeVisible();

  const code = await freeCode(page);
  const [occupied, free, capacity] = await occupancy(page);
  expect(capacity).toBe(24);
  const number = 'ADMIN-' + randomUUID();
  const dialog = await openLoad(page, code, number, '1.5');
  await dialog.getByRole('button', { name: 'Load pallet' }).click();
  await expect(dialog.getByText(/Enter a whole number/)).toBeVisible();
  await dialog.getByRole('textbox', { name: /Quantity/ }).fill('7');
  await dialog.getByRole('button', { name: 'Load pallet' }).click();
  await expect(dialog).toBeHidden();
  await expect(floor(page).getByRole('button', { name: code + ' Occupied' })).toBeVisible();
  expect(await occupancy(page)).toEqual([occupied + 1, free - 1, 24]);
  await expect(page.getByRole('region', { name: 'Location details' })).toContainText(number);

  const other = await freeCode(page);
  const duplicate = await openLoad(page, other, number);
  await expect(duplicate.getByRole('combobox').locator('option[value="' + code + '"]')).toHaveCount(0);
  await duplicate.getByRole('button', { name: 'Load pallet' }).click();
  await expect(duplicate.getByRole('alert')).toContainText('already in active stock');
  await duplicate.getByRole('button', { name: 'Cancel' }).click();

  const unload = await openUnload(page, code);
  await unload.getByRole('button', { name: 'Unload pallet' }).click();
  await expect(floor(page).getByRole('button', { name: code + ' Free' })).toBeVisible();
  expect(await occupancy(page)).toEqual([occupied, free, 24]);
  await expect(page.getByRole('status')).toContainText('unloaded');
  await verifyShuttle(page);
  await verifyDashboard(page);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/users');
  await expect(page).toHaveURL(/\/login$/);
});

test('technician changes reach a separate auditor session within five seconds', async ({ page, browser, baseURL }) => {
  const observer = await browser.newContext({ baseURL });
  try {
    const auditor = await observer.newPage();
    await signIn(page, demoCredentials('technician'));
    await signIn(auditor, demoCredentials('auditor'));
    await expect(page.getByRole('link', { name: /Auditor dashboard|User management/ })).toHaveCount(0);
    await expect(auditor.getByRole('link', { name: 'User management' })).toHaveCount(0);
    await expect(auditor.getByRole('button', { name: 'Load pallet', exact: true })).toHaveCount(0);
    const code = await freeCode(page);
    const number = 'SYNC-' + randomUUID();
    await expect(floor(auditor).getByRole('button', { name: code + ' Free' })).toBeVisible();
    await floor(auditor).getByRole('button', { name: code + ' Free' }).click();
    const details = auditor.getByRole('region', { name: 'Location details' });
    await expect(details).toContainText('This storage location is available.');

    const dialog = await openLoad(page, code, number);
    const loadResponse = stockReply(page, 'load', 201);
    await dialog.getByRole('button', { name: 'Load pallet' }).click();
    await loadResponse;
    const loadTime = performance.now();
    await expect(floor(auditor).getByRole('button', { name: code + ' Occupied' })).toBeVisible({ timeout: 5000 });
    const loadMs = Math.round(performance.now() - loadTime);
    expect(loadMs).toBeLessThan(5000);
    console.log('Two-session load synchronization: ' + loadMs + ' ms');

    for (const text of [number, '0007042', 'Synthetic shelf liners', '7', code]) {
      await expect(details).toContainText(text);
    }
    await expect(details.getByRole('button', { name: 'Unload pallet' })).toHaveCount(0);
    await page.reload();
    await expect(floor(page).getByRole('button', { name: code + ' Occupied' })).toBeVisible();
    const unload = await openUnload(page, code);
    await expect(unload.getByText(/to A1 and remove it/)).toBeVisible();
    const unloadResponse = stockReply(page, 'unload', 204);
    await unload.getByRole('button', { name: 'Unload pallet' }).click();
    await unloadResponse;
    const unloadTime = performance.now();
    await expect(floor(auditor).getByRole('button', { name: code + ' Free' })).toBeVisible({ timeout: 5000 });
    const unloadMs = Math.round(performance.now() - unloadTime);
    expect(unloadMs).toBeLessThan(5000);
    console.log('Two-session unload synchronization: ' + unloadMs + ' ms');
    await expect(details).toContainText('This storage location is available.');
    await expect(details).not.toContainText(number);

    await verifyShuttle(page);
    await verifyShuttle(auditor);
    await verifyDashboard(auditor);
    for (const route of ['/dashboard', '/users']) {
      await page.goto(route);
      await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible();
    }
    await auditor.goto('/users');
    await expect(auditor.getByRole('heading', { name: 'Access denied' })).toBeVisible();
  } finally {
    await observer.close();
  }
});

test('admin creates an account, changes role, resets its session, and deactivates its access', async ({
  page, browser, baseURL,
}) => {
  const memberSession = await browser.newContext({ baseURL });
  try {
    const member = await memberSession.newPage();
    await signIn(page, demoCredentials('admin'));
    await page.getByRole('link', { name: 'User management', exact: true }).click();
    const admin = page.getByRole('row', { name: new RegExp(demoCredentials('admin').username) });
    await expect(admin.getByText('Protected', { exact: true })).toBeVisible();
    const username = 'operator-' + randomUUID();
    // Use a different format from the generated username so Django's similarity check stays meaningful.
    const password = 'Qa!' + randomBytes(48).toString('hex');
    const nextPassword = 'Qa!' + randomBytes(48).toString('hex');

    await page.getByRole('button', { name: 'Create user', exact: true }).click();
    const create = page.getByRole('dialog', { name: 'Create user' });
    await create.getByRole('textbox', { name: /Username/ }).fill(demoCredentials('admin').username);
    await fillPassword(create.getByLabel(/^Initial password/), password);
    await create.getByRole('button', { name: 'Create user' }).click();
    await expect(create.getByRole('alert')).toContainText('username is already in use');
    await create.getByRole('textbox', { name: /Username/ }).fill(username);
    await fillPassword(create.getByLabel(/^Initial password/), '1'.repeat(12));
    await create.getByRole('button', { name: 'Create user' }).click();
    await expect(create.getByText('This password is entirely numeric.')).toBeVisible();
    await fillPassword(create.getByLabel(/^Initial password/), password);
    await create.getByRole('combobox', { name: /Role/ }).selectOption('auditor');
    await create.getByRole('button', { name: 'Create user' }).click();
    await expect(create).toBeHidden();

    const account = page.getByRole('row', { name: new RegExp(username) });
    await expect(account).toContainText('Auditor');
    await account.getByRole('button', { name: 'Actions for ' + username }).click();
    await page.getByRole('menuitem', { name: 'Change role' }).click();
    const roleDialog = page.getByRole('dialog', { name: 'Change role' });
    await roleDialog.getByRole('combobox', { name: /Role/ }).selectOption('technician');
    await roleDialog.getByRole('button', { name: 'Save role' }).click();
    await expect(account).toContainText('Technician');
    await signIn(member, { username, password });
    await verifyShuttle(member);

    await account.getByRole('button', { name: 'Actions for ' + username }).click();
    await page.getByRole('menuitem', { name: 'Reset password' }).click();
    const reset = page.getByRole('dialog', { name: 'Reset password' });
    await fillPassword(reset.getByLabel(/^New password/), nextPassword);
    await reset.getByRole('button', { name: 'Reset password' }).click();
    await expect(reset).toBeHidden();
    await expect(member).toHaveURL(/\/login$/, { timeout: 8000 });
    await expect(member.getByText('Your session ended. Sign in again.')).toBeVisible();
    await signIn(member, { username, password: nextPassword });

    await account.getByRole('button', { name: 'Actions for ' + username }).click();
    await page.getByRole('menuitem', { name: 'Deactivate account' }).click();
    await page.getByRole('dialog', { name: 'Deactivate account' }).getByRole('button', { name: 'Deactivate account' }).click();
    await expect(account.getByText('Deactivated', { exact: true })).toBeVisible();
    await expect(member).toHaveURL(/\/login$/, { timeout: 8000 });
    await expect(floor(member)).toHaveCount(0);
  } finally {
    await memberSession.close();
  }
});

test('narrow layouts keep the map, chart, and forms usable', async ({ page }) => {
  test.setTimeout(45_000);
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto('/login');
  await expect(page.getByLabel(/^Username/)).toBeVisible();
  await expect(page.getByLabel(/^Password/)).toBeVisible();
  await expectPageWidth(page, 320);
  await enterCredentials(page, demoCredentials('admin'));
  await expect(floor(page).getByRole('button')).toHaveCount(25);
  await expect(page.getByText('No location selected', { exact: true })).toBeVisible();
  const map: WarehouseMap = await (await page.request.get('/api/warehouse/map/')).json();
  const pallet = map.locations.find((location) => location.pallet !== null)?.pallet;
  if (!pallet) throw new Error('The seeded warehouse needs an active pallet for inspection.');
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 844 });
    const mapFloor = floor(page);
    await expect(mapFloor.getByRole('button')).toHaveCount(25);
    await expect(mapFloor.getByRole('button', { name: 'A1 Transfer' })).toHaveClass(/transfer/);
    await expect(mapFloor.getByRole('button', { name: / Free$/ }).first()).toHaveClass(/free/);
    const selected = mapFloor.getByRole('button', { name: pallet.location + ' Occupied' });
    await expect(selected).toHaveClass(/occupied/);
    await selected.focus();
    await expect(selected).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('region', { name: 'Location details' })).toContainText(pallet.pallet_number);
    await expect(page.getByRole('list', { name: 'Location legend' })).toBeVisible();
    await expectPageWidth(page, width);

    await page.getByRole('button', { name: 'Load pallet', exact: true }).click();
    const load = page.getByRole('dialog', { name: 'Load pallet' });
    await expect(load.getByRole('textbox', { name: /^Quantity/ })).toBeEditable();
    await expect(load.getByRole('combobox', { name: /^Destination/ })).toBeVisible();
    await expectPageWidth(page, width);
    await page.keyboard.press('Escape');
    await expect(load).toBeHidden();
    const unload = await openUnload(page, pallet.location);
    await expect(unload.getByRole('button', { name: 'Unload pallet' })).toBeEnabled();
    await expectPageWidth(page, width);
    await unload.getByRole('button', { name: 'Cancel' }).click();

    await narrowNavigation(page, 'Auditor dashboard');
    await expect(page.getByRole('region', { name: 'Seven-day occupancy' })
      .getByRole('listitem', { name: /occupied,.*free/ })).toHaveCount(7);
    await expectPageWidth(page, width);
    await narrowNavigation(page, 'User management');
    await page.getByRole('button', { name: 'Create user', exact: true }).click();
    const create = page.getByRole('dialog', { name: 'Create user' });
    await expect(create.getByLabel(/^Initial password/)).toBeEditable();
    await expect(create.getByRole('combobox', { name: /Role/ })).toBeVisible();
    await expectPageWidth(page, width);
    await create.getByRole('button', { name: 'Cancel' }).click();
    await narrowNavigation(page, 'Warehouse map');
  }
});

async function expectPageWidth(page: Page, width: number) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
}

async function narrowNavigation(page: Page, name: string) {
  await page.getByRole('button', { name: 'Open navigation' }).click();
  const navigation = page.getByRole('navigation', { name: 'Main navigation' });
  await navigation.getByRole('link', { name, exact: true }).click();
  await expect(navigation).toBeHidden();
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
}

test('the map labels stale data and recovers after a failed poll', async ({ page }) => {
  await signIn(page, demoCredentials('auditor'));
  await expect(floor(page).getByRole('button')).toHaveCount(25);
  const mapRoute = '**/api/warehouse/map/';
  await page.route(mapRoute, (route) => route.abort('failed'));
  const warning = page.getByRole('alert');
  await expect(warning).toContainText('Showing the last successful update.');
  await expect(page.getByText('Updates delayed', { exact: true })).toBeVisible();
  await expect(floor(page).getByRole('button')).toHaveCount(25);
  await page.unroute(mapRoute);
  await warning.getByRole('button', { name: 'Retry' }).click();
  await expect(warning).toBeHidden();
  await expect(page.getByText('Live updates', { exact: true })).toBeVisible();
});

test('a slow map poll is superseded by a stock write and polling stops on navigation', async ({ page }) => {
  await signIn(page, demoCredentials('technician'));
  const code = await freeCode(page);
  const number = 'POLL-' + randomUUID();
  const mapRoute = '**/api/warehouse/map/';
  let requests = 0;
  let holding = false;
  let aborted = false;
  let finished = false;
  let release = () => {};
  const oldReplyGate = new Promise<void>((resolve) => { release = resolve; });
  page.on('requestfailed', (request) => {
    if (new URL(request.url()).pathname === '/api/warehouse/map/') aborted = true;
  });
  await page.route(mapRoute, async (route) => {
    requests += 1;
    if (requests !== 1) {
      await route.continue();
      return;
    }
    const oldReply = await route.fetch();
    holding = true;
    await oldReplyGate;
    try {
      await route.fulfill({ response: oldReply });
    } catch (error) {
      if (!aborted) throw error;
    } finally {
      finished = true;
    }
  });
  try {
    await expect.poll(() => holding).toBe(true);
    // Cross a full two-second polling interval while the real response is held.
    await new Promise((resolve) => setTimeout(resolve, 2200));
    expect(requests).toBe(1);
    const load = await openLoad(page, code, number);
    await load.getByRole('button', { name: 'Load pallet' }).click();
    await expect(floor(page).getByRole('button', { name: code + ' Occupied' })).toBeVisible();
    await expect.poll(() => aborted).toBe(true);
    release();
    await expect.poll(() => finished).toBe(true);
    await expect(page.getByRole('region', { name: 'Location details' })).toContainText(number);

    const unload = await openUnload(page, code);
    await unload.getByRole('button', { name: 'Unload pallet' }).click();
    await expect(floor(page).getByRole('button', { name: code + ' Free' })).toBeVisible();
    await verifyShuttle(page);
    const requestsAfterNavigation = requests;
    await new Promise((resolve) => setTimeout(resolve, 2300));
    expect(requests).toBe(requestsAfterNavigation);
  } finally {
    release();
    await page.unroute(mapRoute);
  }
});
