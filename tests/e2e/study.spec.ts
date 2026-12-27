import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

/** Keys pressed before the page's script has started are lost, so keep pressing until the dialog opens. */
async function openSearch(page: Page) {
  await expect(async () => {
    await page.keyboard.press('ControlOrMeta+k');
    await expect(page.getByRole('combobox', { name: /^Search/ })).toBeFocused({ timeout: 500 });
  }).toPass();
}

async function searchFor(page: Page, query: string, result: string) {
  await openSearch(page);
  await page.keyboard.type(query);
  await page.getByRole('option', { name: result }).first().click();
  await expect(page.getByRole('dialog')).toBeHidden();
}

test('search opens a block by keyboard alone', async ({ page }) => {
  await page.goto('./');
  await openSearch(page);
  await page.keyboard.type('virtual threads');
  await expect(page.getByRole('option').first()).toContainText('Virtual threads');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/sheets\/java#virtual-threads$/);
  await expect(page.locator('#virtual-threads')).toBeInViewport();
});

test('a question result opens its answer', async ({ page }) => {
  await page.goto('./sheets/java#q-deadlock');
  await expect(page.locator('#q-deadlock')).toHaveAttribute('open', '');
  await expect(page.locator('#q-deadlock')).toBeInViewport();
});

for (const start of ['./', './sheets/java', './sheets/java#q-deadlock']) {
  test(`search opens an answer, starting from ${start}`, async ({ page }) => {
    await page.goto(start);
    await searchFor(page, 'deadlock', 'What causes a deadlock');
    await expect(page.locator('#q-deadlock')).toHaveAttribute('open', '');
    await expect(page.locator('#q-deadlock')).toBeInViewport();
  });
}

test('search reaches a block that the filter hides', async ({ page }) => {
  await page.goto('./sheets/java');
  await page.getByRole('button', { name: /^Known 0$/ }).click();
  await expect(page.locator('#records')).toBeHidden();
  await searchFor(page, 'records', 'Records');
  await expect(page.locator('#records')).toBeInViewport();
});

test('contents links keep the filter', async ({ page }) => {
  await page.goto('./sheets/java');
  await page.getByRole('button', { name: /^Unlearned 31$/ }).click();
  await page.getByRole('navigation', { name: 'On this page' }).getByRole('link', { name: 'Records' }).click();
  await expect(page.locator('#records')).toBeInViewport();
  await expect(page.getByRole('button', { name: /^Unlearned 31$/ })).toHaveAttribute('aria-pressed', 'true');
});

test('focus returns to the opener on Escape, and not to the search button after a choice', async ({ page }) => {
  await page.goto('./sheets/java');
  const copyLink = page.getByRole('button', { name: 'Copy link' });
  await copyLink.focus();
  await openSearch(page);
  await page.keyboard.press('Escape');
  await expect(copyLink).toBeFocused();
  await searchFor(page, 'enums', 'Enums');
  await expect(page.getByRole('button', { name: 'Search', exact: true })).not.toBeFocused();
});

test('copy takes exactly the visible code', async ({ page }) => {
  await page.goto('./sheets/java');
  const block = page.locator('#maps');
  await block.getByRole('tab', { name: 'Detailed example' }).click();
  await block.getByRole('button', { name: 'Copy' }).click();
  await expect(block.getByText('Copied')).toBeVisible();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toMatch(/^import java\.util\.\*;/);
  expect(text).toContain('removeEldestEntry');
});

test('known blocks survive a reload and filter the sheet', async ({ page }) => {
  await page.goto('./sheets/java');
  await page.getByRole('button', { name: /known Records$/i }).click();
  await expect(page.getByText('You know 1 of 31')).toBeVisible();
  await page.reload();
  await expect(page.getByText('You know 1 of 31')).toBeVisible();
  await page.getByRole('button', { name: /^Known 1$/ }).click();
  await expect(page.locator('article:visible')).toHaveCount(1);
  await page.getByRole('button', { name: /^Unlearned 30$/ }).click();
  await expect(page.locator('#records')).toBeHidden();
});

test('a practice session repeats a missed question once and schedules it', async ({ page }) => {
  await page.goto('./practice?sheet=java');
  await expect(page.getByText('10 questions ready.')).toBeVisible();
  await page.getByRole('button', { name: 'Start' }).click();
  await page.keyboard.press('Space');
  await page.keyboard.press('1');
  await expect(page.getByText('2 of 11')).toBeVisible();
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press('Space');
    await page.keyboard.press('2');
  }
  await expect(page.getByText('9 remembered, 1 to revise.')).toBeVisible();
  await page.goto('./');
  await expect(page.getByText(/All done for today/)).toBeVisible();
});

test('progress can be backed up, reset and restored', async ({ page }) => {
  await page.goto('./sheets/java');
  await page.getByRole('button', { name: /known Records$/i }).click();
  await page.goto('./progress');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download backup' }).click()]);
  const file = await download.path();
  expect(JSON.parse(readFileSync(file, 'utf8')).known.java).toHaveProperty('records');

  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await page.getByRole('button', { name: 'Reset progress' }).click();
  await expect(page.getByText('0 of 31 blocks known')).toBeVisible();

  await page.getByLabel('Backup file').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{') });
  await expect(page.getByText('This is not a progress file. Nothing was changed.')).toBeVisible();

  await page.getByLabel('Backup file').setInputFiles(file);
  await page.getByRole('button', { name: 'Replace progress' }).click();
  await expect(page.getByText('1 of 31 blocks known')).toBeVisible();
});

test('questions come back on the right day', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-30T09:00:00'));
  await page.goto('./practice?sheet=java&level=advanced');
  await expect(page.getByText('3 questions ready.')).toBeVisible();
  await page.getByRole('button', { name: 'Start' }).click();
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('Space');
    await page.keyboard.press('2');
  }
  await page.getByRole('button', { name: 'Back to practice' }).click();
  await expect(page.getByText('Nothing due. The next question is on 31 Dec 2026.')).toBeVisible();

  // Next day, in the same open tab.
  await page.clock.setFixedTime(new Date('2026-12-31T09:00:00'));
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(page.getByText('3 questions ready.')).toBeVisible();
  await page.getByRole('button', { name: 'Start' }).click();
  await page.keyboard.press('Space');
  await page.keyboard.press('2');
  const due = await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('cheatsheets.progress')!).practice).map((e) => (e as { due: string }).due).sort());
  expect(due).toEqual(['2026-12-31', '2026-12-31', '2027-01-03']);
});

test('unreadable saved data is reported and left alone', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('cheatsheets.progress', '{broken'));
  await page.goto('./sheets/java');
  await expect(page.getByText(/could not be read/)).toBeVisible();
  await page.getByRole('button', { name: /known Records$/i }).click();
  expect(await page.evaluate(() => localStorage.getItem('cheatsheets.progress'))).toBe('{broken');
});

test('filters live in the address', async ({ page }) => {
  await page.goto('./sheets');
  await page.getByLabel('Category').selectOption('databases');
  await expect(page).toHaveURL(/category=databases/);
  await expect(page.getByText('4 topics, 0 written')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Category')).toHaveValue('databases');
  await page.goBack();
  await expect(page.getByText('18 topics, 3 written')).toBeVisible();
});

for (const width of [375, 768, 1280]) {
  test(`no page scrolls sideways at ${width} px, and nothing loads from other sites`, async ({ page }) => {
    const outside: string[] = [];
    const problems: string[] = [];
    page.on('request', (r) => { if (!/^(http:\/\/localhost:4173|data:|blob:)/.test(r.url())) outside.push(r.url()); });
    page.on('pageerror', (e) => problems.push(e.message));
    await page.setViewportSize({ width, height: 800 });
    for (const path of ['./', './sheets', './sheets/java', './sheets/docker', './sheets/kubernetes', './categories/databases', './practice', './notes', './notes/hashmap-lookup-walkthrough', './progress']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0);
    }
    expect(outside).toEqual([]);
    expect(problems).toEqual([]);
  });
}
