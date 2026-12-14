import { describe, it, expect, afterEach } from 'vitest';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const SCRIPT = new URL('../../scripts/check-coverage.mjs', import.meta.url).pathname;
const load = async () => (await import(SCRIPT)).checkCoverage as (root: string, o?: { strict?: boolean }) => string[];
const temps: string[] = [];
afterEach(() => temps.splice(0).forEach((t) => rmSync(t, { recursive: true, force: true })));

const items = (n: number) => 'items:\n' + Array.from({ length: n }, (_, i) => `  - id: q${i}\n    type: cloze\n    prompt: p\n    explanation: e\n    accept: [a]\n`).join('');

/** content root with module m1 (one lesson, 6 items) and module m2 (no lessons). */
function fixture(mut?: (root: string) => void) {
  const root = mkdtempSync(join(tmpdir(), 'cov-'));
  temps.push(root);
  const w = (p: string, s: string) => { mkdirSync(join(p, '..'), { recursive: true }); writeFileSync(p, s); };
  w(join(root, 'modules/m1.yaml'), 'id: m1\ncourse: demo\ntitle: M1\norder: 1\nprereqs: []\nobjectives: [x]\n');
  w(join(root, 'modules/m2.yaml'), 'id: m2\ncourse: demo\ntitle: M2\norder: 2\nprereqs: [m1]\nobjectives: [x]\n');
  w(join(root, 'docs/demo/m1/intro.mdx'), '---\ntitle: Intro\nmodule: m1\norder: 1\nestMinutes: 10\nobjectives: [x]\n---\nHi\n');
  w(join(root, 'quizzes/demo/m1/intro.yaml'), items(6));
  mut?.(root);
  return root;
}

describe('checkCoverage', () => {
  it('passes a module with enough quiz items; ignores empty modules when not strict', async () => {
    expect((await load())(fixture())).toEqual([]);
  });
  it('reports a lesson with fewer than 6 quiz items', async () => {
    const root = fixture((r) => writeFileSync(join(r, 'quizzes/demo/m1/intro.yaml'), items(5)));
    expect((await load())(root).join('\n')).toMatch(/demo\/m1\/intro.*5 quiz items/);
  });
  it('reports a lesson with no quiz file', async () => {
    const root = fixture((r) => rmSync(join(r, 'quizzes/demo/m1/intro.yaml')));
    expect((await load())(root).join('\n')).toMatch(/demo\/m1\/intro.*0 quiz items/);
  });
  it('strict mode reports a module with no lessons', async () => {
    expect((await load())(fixture(), { strict: true }).join('\n')).toMatch(/m2.*no lessons/);
  });
  it('CLI exits non-zero in strict mode on the fixture and zero without it', () => {
    const root = fixture();
    expect(spawnSync(process.execPath, [SCRIPT, '--root', root]).status).toBe(0);
    expect(spawnSync(process.execPath, [SCRIPT, '--root', root, '--strict']).status).not.toBe(0);
  });
});
