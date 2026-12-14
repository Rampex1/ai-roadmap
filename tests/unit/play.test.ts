import { describe, it, expect } from 'vitest';
import { polyfit, tokenize } from '@/components/islands/Play';

describe('play demos', () => {
  it('tokenize applies merges in order and keeps every character', () => {
    expect(tokenize('the', [])).toEqual(['t', 'h', 'e']);
    expect(tokenize('the then', [['t', 'h'], ['th', 'e']])).toEqual(['the', ' ', 'the', 'n']);
  });
  it('polyfit recovers an exact polynomial', () => {
    const pts = [-1, -0.5, 0, 0.5, 1].map((x) => [x, 1 - 2 * x + 3 * x * x] as [number, number]);
    polyfit(pts, 2).forEach((c, i) => expect(c).toBeCloseTo([1, -2, 3][i], 6));
  });
});
