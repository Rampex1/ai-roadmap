#!/usr/bin/env node
// Course completeness: every module with lessons has ≥6 quiz items per lesson;
// with --strict every module must have lessons.
// Usage: node scripts/check-coverage.mjs [--root src/content] [--strict]
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const MIN_ITEMS = 6;
const yamls = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => /\.ya?ml$/.test(f)).map((f) => parse(readFileSync(join(dir, f), 'utf8')) ?? {}) : []);

export function checkCoverage(root, { strict = false } = {}) {
  const errors = [];
  const modules = yamls(join(root, 'modules'));
  const docsDir = join(root, 'docs');
  const lessons = existsSync(docsDir)
    ? readdirSync(docsDir, { recursive: true }).map(String).filter((f) => /\.mdx?$/.test(f)).flatMap((f) => {
        const fm = readFileSync(join(docsDir, f), 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/);
        const data = fm ? parse(fm[1]) ?? {} : {};
        return data.module && !data.overview && data.template !== 'splash' ? [{ id: f.split(sep).join('/').replace(/\.mdx?$/, ''), module: data.module }] : [];
      })
    : [];
  for (const m of modules) {
    const mine = lessons.filter((l) => l.module === m.id);
    if (!mine.length && strict) errors.push(`module ${m.id}: no lessons`);
    for (const l of mine) {
      const q = join(root, 'quizzes', `${l.id}.yaml`);
      const n = existsSync(q) ? (parse(readFileSync(q, 'utf8'))?.items ?? []).length : 0;
      if (n < MIN_ITEMS) errors.push(`lesson ${l.id}: ${n} quiz items (need at least ${MIN_ITEMS})`);
    }
  }
  return errors;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf('--root');
  const root = resolve(i > -1 ? process.argv[i + 1] : 'src/content');
  const errors = checkCoverage(root, { strict: process.argv.includes('--strict') });
  if (errors.length) {
    console.error(`check-coverage: ${errors.length} problem(s)\n` + errors.map((e) => `  ✗ ${e}`).join('\n'));
    process.exit(1);
  }
  console.log(`check-coverage: OK${process.argv.includes('--strict') ? ' (strict)' : ''}`);
}
