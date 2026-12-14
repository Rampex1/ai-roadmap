import { useEffect, useMemo, useRef, useState } from 'react';
import { getScheduler, retrievability, type Scheduler } from '@/lib/srs';
import { pickCheckItems, recordCheck, scoreCheck } from '@/lib/mastery';
import type { PoolItem } from '@/lib/pool';
import { QuizItemCard } from './Quiz';
import { useProgress } from './useProgress';
import { saveErrorText } from './saveError';

export default function MasteryCheck({ moduleId, moduleTitle, items, lessonIds }: { moduleId: string; moduleTitle: string; items: PoolItem[]; lessonIds: string[] }) {
  const [state, store] = useProgress();
  const [sched, setSched] = useState<Scheduler | null>(null);
  const [results, setResults] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  useEffect(() => void getScheduler().then(setSched), []);

  // Pick once per visit (after the scheduler loads), from the state at that moment.
  const picked = useMemo(() => {
    if (!sched) return null;
    const now = new Date();
    const ids = pickCheckItems(items, state.mastery[moduleId]?.lastItems ?? [], (id) => retrievability(sched, state.cards[id], now));
    const byId = new Map(items.map((i) => [i.id, i]));
    return ids.map((id) => byId.get(id)!);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sched, items, moduleId]);

  const answered = Object.keys(results).length;
  const done = !!picked && picked.length > 0 && answered === picked.length;
  const correct = Object.values(results).filter(Boolean).length;
  const { score, passed } = scoreCheck(correct, picked?.length ?? 0);

  // Record once when the check finishes; an "I was right" afterwards rescores that same attempt.
  const recorded = useRef(false);
  useEffect(() => {
    if (!done || !picked) return;
    const r = store.update((s) => recordCheck(s, moduleId, picked.map((p) => p.id), correct, new Date(), lessonIds, !recorded.current));
    setError(saveErrorText(r));
    if (!recorded.current) resultRef.current?.focus();
    recorded.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, correct]);

  if (!picked) return <p className="not-content" role="status">Preparing your check…</p>;
  if (!picked.length) return <p className="not-content">This module has no quiz items yet.</p>;

  const weak = [...new Map(picked.filter((p) => results[p.id] === false).map((p) => [p.lesson, p])).values()];
  const best = state.mastery[moduleId];
  return (
    <div className="not-content" data-mastery-check={moduleId}>
      <p className="air-quiz-sub">
        Optional. {picked.length} questions mixed from across {moduleTitle}, just to see what stuck. Nothing is locked behind this.
        {best?.attempts ? ` Best so far: ${Math.round(best.best * 100)}%.` : ''}
      </p>
      <p className="air-check-progress" aria-live="polite">{answered} of {picked.length} answered</p>
      {picked.map((it, n) => (
        <QuizItemCard key={it.id} item={it} n={n + 1} onGraded={(ok) => setResults((r) => (it.id in r && !ok ? r : { ...r, [it.id]: ok }))} />
      ))}
      {done && (
        <div ref={resultRef} tabIndex={-1} className={`air-card air-check-result ${passed ? 'is-pass' : 'is-fail'}`} data-check-result data-passed={String(passed)}>
          <h2>{passed ? "You've got this module" : 'Not yet, and that\'s fine'}</h2>
          <p>
            {correct} of {picked.length} right ({Math.round(score * 100)}%).{' '}
            {passed ? 'The module and its lessons are marked done.' : 'The lessons below are worth a second look.'}
          </p>
          {!passed && weak.length > 0 && (
            <>
              <p>Worth a second look:</p>
              <ul>{weak.map((w) => <li key={w.lesson}><a href={`/${w.lesson}/`}>{w.lessonTitle}</a></li>)}</ul>
            </>
          )}
          <button type="button" className="air-btn" onClick={() => location.reload()}>Try a new set</button>
          {error && <p role="alert" className="air-callout air-callout-error">{error}</p>}
        </div>
      )}
    </div>
  );
}
