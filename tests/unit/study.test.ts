import { expect, test } from 'vitest';
import { due } from '../../src/components/islands/Study';
import type { State } from '../../src/lib/progress';

test('review prioritizes oldest cards, skipping future and same-day reviews', () => {
  const now = new Date(2026, 11, 14, 12);
  const card = (hours: number, lastReviewAt: Date | null = null) => ({
    dueAt: new Date(+now + hours * 3600000),
    lastReviewAt,
    updatedAt: now.toISOString(),
  });
  const cards = {
    recent: card(-1),
    future: card(1),
    earliest: card(-10),
    seen: card(-1, new Date(2026, 11, 14, 8)),
  };
  expect(due({ cards } as unknown as State, now)).toEqual(['earliest', 'recent']);
});
