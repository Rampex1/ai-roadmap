import { readFileSync, readdirSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';
import { parse } from 'yaml';

const LESSON = '/foundations/f0/how-to-learn/';

type Glossary = { slug: string; term: string; short: string; related?: string[] };
type Resource = { slug: string; title: string; url: string; kind: string; free: boolean; modules?: string[] };

const dir = (p: string) => new URL(`../../${p}/`, import.meta.url);
function readAll<T>(p: string): T[] {
  return readdirSync(dir(p))
    .filter((f) => /\.ya?ml$/.test(f))
    .map((f) => ({ slug: f.replace(/\.ya?ml$/, ''), ...parse(readFileSync(new URL(f, dir(p)), 'utf8')) }) as T);
}
const glossary = readAll<Glossary>('src/content/glossary');
const resources = readAll<Resource>('src/content/resources');
const missingSemester = resources.find((r) => r.slug === 'missing-semester')!;

const sidebar = (page: Page) => page.locator('nav[aria-label="Main"], .sidebar-content').first();

test.describe('sidebar', () => {
  test('keeps Dashboard, Roadmap and Settings, with no Review, Glossary or Resources links', async ({ page }) => {
    await page.goto(LESSON);
    for (const href of ['/', '/roadmap/', '/settings/']) await expect(sidebar(page).locator(`a[href="${href}"]`)).toHaveCount(1);
    for (const href of ['/review/', '/glossary/', '/resources/']) await expect(page.locator(`a[href="${href}"]`)).toHaveCount(0);
  });
});

test.describe('lesson goDeeper', () => {
  test('python-with-uv lesson shows a "Go deeper" link to its resource', async ({ page }) => {
    expect(missingSemester, 'src/content/resources/missing-semester.yaml').toBeTruthy();
    await page.goto('/foundations/f0/python-with-uv/');
    const link = page.locator(`main a[href="${missingSemester.url}"]`);
    await expect(link.first()).toBeVisible();
    const linkText = (await link.first().textContent()) ?? '';
    const hasHeading = (await page.locator('main :is(h2,h3,h4)', { hasText: /go deeper/i }).count()) > 0;
    if (!/go deeper/i.test(linkText)) {
      expect(hasHeading, 'link text says "Go deeper" or a "Go deeper" heading exists').toBe(true);
      expect(linkText).toContain(missingSemester.title);
    }
  });
});

test.describe('Term tooltip', () => {
  test('the gradient term still exposes its tooltip', async ({ page }) => {
    await page.goto('/foundations/f4/gradient/');
    const term = page.locator('[data-term=\"gradient\"]').first();
    const describedBy = await term.getAttribute('aria-describedby');
    const tip = describedBy ? page.locator(`[id="${describedBy}"]`) : term.locator('[role="tooltip"]');
    await expect(tip).toHaveCount(1);
    await expect(tip).toContainText(glossary.find((g) => g.slug === 'gradient')!.short);
  });
});
