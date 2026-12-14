import { test, expect } from '@playwright/test';

test('sample lesson renders KaTeX', async ({ page }) => {
  await page.goto('/foundations/f4/gradient/');
  await expect(page.locator('.katex').first()).toBeVisible();
  await expect(page.locator('.katex-display').first()).toBeVisible();
});
