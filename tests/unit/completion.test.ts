import { describe, it, expect } from 'vitest';
import { emptyState, type State } from '@/lib/progress';
import { courseComplete } from '@/lib/completion';

const AT = '2026-01-01T00:00:00.000Z';
const state = (mastered: string[]): State => ({
  ...emptyState(),
  mastery: Object.fromEntries(mastered.map((id) => [id, { best: 1, mastered: true, attempts: 1, lastItems: [], updatedAt: AT }])),
});

const MODULES = [
  { id: 'f1', course: 'foundations' },
  { id: 'f2', course: 'foundations' },
  { id: 'x1', course: 'other' },
];

describe('courseComplete', () => {
  it('is true when every module is mastered', () => {
    expect(courseComplete('foundations', MODULES, state(['f1', 'f2']))).toBe(true);
  });

  it('is false when a module is not mastered', () => {
    expect(courseComplete('foundations', MODULES, state(['f2']))).toBe(false);
  });

  it('is false when a module has a non-mastered mastery record', () => {
    const st = state(['f2']);
    st.mastery.f1 = { best: 0.7, mastered: false, attempts: 3, lastItems: [], updatedAt: AT };
    expect(courseComplete('foundations', MODULES, st)).toBe(false);
  });

  it('is false for a course with no modules', () => {
    expect(courseComplete('empty', MODULES, state(['f1', 'f2', 'x1']))).toBe(false);
    expect(courseComplete('foundations', [], state([]))).toBe(false);
  });

  it('ignores modules of other courses', () => {
    expect(courseComplete('foundations', MODULES, state(['f1', 'f2']))).toBe(true);
    expect(courseComplete('other', [...MODULES, { id: 'x2', course: 'other' }], state(['x1']))).toBe(false);
  });
});
