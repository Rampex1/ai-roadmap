import { test, expect } from '@playwright/test';

const LESSON = '/foundations/f0/how-to-learn/';
const LOCAL = ['localhost', '127.0.0.1'];

test('lesson, math and search work with zero off-host requests', async ({ page }) => {
  const aborted: string[] = [];
  await page.route('**/*', (r) => {
    const url = r.request().url();
    if (LOCAL.includes(new URL(url).hostname)) return r.continue();
    aborted.push(url);
    return r.abort();
  });

  await page.goto(LESSON);
  await expect(page.locator('.katex').first()).toBeVisible();

  await page.getByRole('button', { name: /search/i }).first().click();
  await page.getByRole('dialog').getByRole('searchbox').fill('gradient');
  await expect(page.locator('.pagefind-ui__result').first()).toBeVisible({ timeout: 15_000 });

  expect(aborted).toEqual([]);
});
