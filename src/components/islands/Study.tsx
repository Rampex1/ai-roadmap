import { useState } from 'react';
import type { State } from '@/lib/progress';
import type { PreparedItem } from '@/lib/quiz-data';
import { QuizItemCard } from './Quiz';
import { useProgress } from './useProgress';

export function due(state: State, now = new Date()) {
  return Object.keys(state.cards)
    .filter((id) => {
      const c = state.cards[id];
      return c.dueAt <= now && c.lastReviewAt?.toDateString() !== now.toDateString();
    })
    .sort((a, b) => +state.cards[a].dueAt - +state.cards[b].dueAt);
}

export function Review({ index }: { index: Record<string, string> }) {
  const [state] = useProgress();
  const ready = due(state).filter((id) => index[id]);
  const [batch, set] = useState<PreparedItem[]>([]);
  const [pos, move] = useState(0);
  const [answered, answer] = useState(false);
  const [message, say] = useState('');
  async function start() {
    say('Loading…');
    try {
      const ids = ready.slice(0, 5);
      const groups = await Promise.all(
        [...new Set(ids.map((id) => index[id]))].map(async (path) => {
          const res = await fetch('/cards/' + path + '.json');
          if (!res.ok) throw Error();
          return (await res.json()) as PreparedItem[];
        }),
      );
      const items = groups.flat();
      set(ids.map((id) => items.find((i) => i.id === id)!));
      move(0);
      say('');
    } catch {
      say('Could not load cards. Check your connection and try again.');
    }
  }
  const item = batch[pos];
  return (
    <div className="studio">
      {item ? (
        <>
          <small>
            Recall · {pos + 1} / {batch.length}
          </small>
          <QuizItemCard key={item.id} item={item} n={pos + 1} onGraded={() => answer(true)} />
          <div className="air-row">
            <button
              disabled={!answered}
              onClick={() => {
                move(pos + 1);
                answer(false);
              }}
            >
              {pos + 1 === batch.length ? 'Finish' : 'Next card →'}
            </button>
            <a href={'/' + index[item.id] + '/'}>Revisit lesson</a>
          </div>
        </>
      ) : (
        <>
          <h2>{pos ? 'Session complete' : ready.length ? 'A little practice' : 'All caught up'}</h2>
          <p>
            {ready.length
              ? ready.length + ' cards ready. Take up to five at a time.'
              : 'Answer a lesson question and it will return here when it’s time to review.'}
          </p>
          {ready.length > 0 && (
            <button disabled={message === 'Loading…'} onClick={start}>
              Review {Math.min(5, ready.length)} →
            </button>
          )}{' '}
          <a href="/">Dashboard</a>
          <p role="status">{message}</p>
        </>
      )}
    </div>
  );
}

export function Activity({ compact = false }: { compact?: boolean }) {
  const [s] = useProgress();
  const events = [
    ...s.reviews.map((r) => r.at),
    ...Object.values(s.lessons).map((l) => l.completedAt),
    ...Object.values(s.exercises).map((e) => e.updatedAt),
  ];
  const counts = new Map<string, number>();
  for (const at of events) {
    const day = new Date(at).toDateString();
    counts.set(day, (counts.get(day) || 0) + 1);
  }
  const days = Array.from({ length: 182 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i - 181);
    return d.toDateString();
  });
  const misses = new Map<string, number>();
  for (const r of s.reviews) if (r.grade === 'Again') misses.set(r.itemId, (misses.get(r.itemId) || 0) + 1);
  return (
    <section className="studio">
      <h2>Learning activity</h2>
      <p>
        {days.filter((d) => counts.has(d)).length} active days in 26 weeks · {Object.keys(s.lessons).length}{' '}
        lessons completed
      </p>
      <div className="heat">
        {days.map((d) => (
          <span
            key={d}
            title={d + ' · ' + (counts.get(d) || 0) + ' activities'}
            style={{ opacity: counts.has(d) ? Math.min(1, 0.35 + 0.16 * counts.get(d)!) : 0.09 }}
          />
        ))}
      </div>
      <small>26 weeks ago　→　Today · Stronger colors indicate more activity</small>
      {!compact && (
        <>
          <h3>Recall</h3>
          <p>
            {s.reviews.filter((r) => r.grade === 'Good').length} correct out of {s.reviews.length} recorded answers
            · {misses.size} distinct questions missed
          </p>
          <a href="/review/">{due(s).length} ready for review →</a>
          <h3>Milestones</h3>
          {!Object.keys(s.mastery).length && <p>Module check results will appear here.</p>}
          {Object.entries(s.mastery).map(([id, m]) => (
            <p key={id}>
              {id.toUpperCase()} · {m.attempts ? Math.round(m.best * 100) + '% best' : 'All lessons complete'}{' '}
              {m.mastered ? '· Mastered ✓' : ''}
            </p>
          ))}
        </>
      )}
    </section>
  );
}

export function Dictionary({ terms }: { terms: { term: string; short: string; body: string }[] }) {
  const [query, set] = useState('');
  const results = terms.filter((t) => (t.term + ' ' + t.short).toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <section className="studio">
      <input
        type="search"
        aria-label="Find a concept"
        placeholder="Find a concept…"
        value={query}
        onChange={(e) => set(e.target.value)}
      />
      <p>{results.length} concepts</p>
      {results.map((t) => (
        <details key={t.term}>
          <summary>{t.term}</summary>
          <strong>{t.short}</strong>
          <p>{t.body}</p>
        </details>
      ))}
    </section>
  );
}
