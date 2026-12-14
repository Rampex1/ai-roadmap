import { test, expect } from '@playwright/test';

test('guided lesson keeps the experiment and restores the article', async ({ page }) => {
  await page.goto('/foundations/f6/gradient-descent/?guide=1');
  await expect(page.getByRole('progressbar', { name: 'Lesson progress' })).toBeVisible();
  await expect(page.getByRole('slider', { name: /Learning rate/ })).toBeVisible();
  await page.getByRole('button', { name: 'Next step →' }).click();
  await expect(page.getByRole('heading', { name: 'The algorithm', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Full article' }).click();
  await expect(page.getByRole('heading', { name: 'Summary', exact: true })).toBeVisible();
});
test('playground challenge persists a discovery', async ({ page }) => {
  await page.goto('/playground/');
  await page.getByLabel('Choose an experiment').selectOption('decision-trees');
  const slider = page.getByRole('slider', { name: /Split/ });
  await slider.press('Home');
  for (let i = 0; i < 5; i++) await slider.press('ArrowRight');
  await page.getByRole('button', { name: 'Save discovery' }).click();
  await page.reload();
  await page.getByLabel('Choose an experiment').selectOption('decision-trees');
  await expect(page.getByText('Completed ✓', { exact: true })).toBeVisible();
});

test('guided title, toolbar and lesson share the viewport center', async ({ page }) => {
  await page.goto('/foundations/f0/how-to-learn/?guide=1');
  await expect(page.getByRole('progressbar', { name: 'Lesson progress' })).toBeVisible();
  for (const width of [2048, 1366, 960, 375]) {
    await page.setViewportSize({ width, height: 926 });
    for (const selector of ['main h1', '.guidebar', 'main .sl-markdown-content']) {
      const offset = await page.locator(selector).evaluate((el) => {
        const rect = el.getBoundingClientRect();
        return Math.abs((rect.left + rect.right - document.documentElement.clientWidth) / 2);
      });
      expect(offset, selector + ' at ' + width).toBeLessThan(2);
    }
  }
});
