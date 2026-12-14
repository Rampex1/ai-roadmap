import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { PreparedItem } from '@/lib/quiz-data';
import { QuizItemCard } from './Quiz';

function Tutor({ section }: { section: HTMLElement[] }) {
  const [q, set] = useState('Explain this with a simple example.');
  const [reply, say] = useState('');
  const [busy, wait] = useState(false);
  async function ask() {
    const context = section
      .map((n) => n.innerText || n.textContent)
      .join('\n')
      .slice(0, 4000);
    const model = (window as any).LanguageModel;
    wait(true);
    let session;
    try {
      if (!model || (await model.availability()) !== 'available') throw Error();
      session = await model.create();
      say(
        await session.prompt(
          'Teach this lesson in at most 120 words. Give intuition without coding. Lesson: ' +
            context +
            '\nQuestion: ' +
            q,
        ),
      );
    } catch {
      const words = q
        .toLowerCase()
        .split(/\W+/)
        .filter((w) => w.length > 3);
      const rank = (s: string) => words.filter((w) => s.toLowerCase().includes(w)).length;
      const best = context
        .split('\n')
        .filter((s) => s.length > 45)
        .sort((a, b) => rank(b) - rank(a))[0];
      say(
        'On-device AI is unavailable. ' +
          (best ? 'Closest lesson excerpt: ' + best : 'Try the glossary for a definition.'),
      );
    } finally {
      session?.destroy();
      wait(false);
    }
  }
  return (
    <details>
      <summary>Ask about this step</summary>
      <p>Uses your browser’s on-device AI when available. Otherwise searches this step for a relevant passage.</p>
      <textarea aria-label="Question" value={q} maxLength={500} onChange={(e) => set(e.target.value)} />
      <button disabled={busy || !q.trim()} onClick={ask}>
        Ask locally
      </button>{' '}
      <a href="/glossary/">Glossary</a>
      <p role="status">{busy ? 'Thinking…' : reply}</p>
    </details>
  );
}

export default function Guide({ items }: { items: PreparedItem[] }) {
  const [sections, group] = useState<HTMLElement[][]>([]);
  const [pos, move] = useState(-1);
  const [code, toggle] = useState(false);
  const [retry, reset] = useState(0);
  const [wrong, miss] = useState(false);
  const [host, mount] = useState<HTMLElement>();
  useEffect(() => {
    const article = document.querySelector<HTMLElement>('main .sl-markdown-content');
    if (!article) return;
    const chunks: HTMLElement[][] = [];
    for (const el of Array.from(article.children) as HTMLElement[]) {
      if (el.matches('script,style,link')) continue;
      if (!chunks.length || el.matches('h2,.level-h2')) chunks.push([]);
      chunks[chunks.length - 1].push(el);
    }
    group(chunks);
    const slot = document.createElement('div');
    article.before(slot);
    mount(slot);
    const exit = () => move(-1);
    window.addEventListener('hashchange', exit);
    if (!location.hash && new URLSearchParams(location.search).has('guide')) move(0);
    return () => {
      slot.remove();
      window.removeEventListener('hashchange', exit);
    };
  }, []);
  const active = pos >= 0;
  useEffect(() => {
    sections.forEach((els, i) => els.forEach((el) => el.classList.toggle('step-hidden', active && i !== pos)));
    document.body.classList.toggle('guided', active);
    if (active) host?.scrollIntoView({ block: 'start' });
    return () => {
      document.body.classList.remove('guided');
      sections.flat().forEach((el) => el.classList.remove('step-hidden'));
    };
  }, [sections, pos, host]);
  if (!host || !sections.length) return null;
  const go = (p: number) => {
    toggle(false);
    miss(false);
    reset(0);
    move(p);
  };
  const item = items[Math.floor(((pos + 1) * items.length) / sections.length) - 1];
  const show =
    item &&
    Math.floor(((pos + 1) * items.length) / sections.length) > Math.floor((pos * items.length) / sections.length);
  return (
    <>
      {createPortal(
        <div className="guidebar studio">
          {active ? (
            <>
              <progress aria-label="Lesson progress" value={pos + 1} max={sections.length} />
              <span>
                {pos + 1} / {sections.length}
              </span>
              <button onClick={() => go(-1)}>Full article</button>
            </>
          ) : (
            <button onClick={() => go(0)}>Start guided lesson →</button>
          )}
        </div>,
        host,
      )}
      {active && (
        <section className="studio steps" data-code={code} data-last={pos === sections.length - 1}>
          {sections[pos]?.some((el) => el.matches('.expressive-code')) && (
            <button aria-expanded={code} onClick={() => toggle(!code)}>
              {code ? 'Hide' : 'Show'} code examples
            </button>
          )}
          {show && (
            <>
              <small>Check your intuition</small>
              <QuizItemCard key={item.id + retry} item={item} n={1} onGraded={(c) => miss(!c)} />
              {wrong && (
                <button
                  onClick={() => {
                    reset(retry + 1);
                    miss(false);
                  }}
                >
                  Try again
                </button>
              )}
            </>
          )}
          <Tutor key={pos} section={sections[pos]} />
          <div className="air-row">
            <button disabled={!pos} onClick={() => go(pos - 1)}>
              Back
            </button>
            {pos < sections.length - 1 ? (
              <button onClick={() => go(pos + 1)}>Next step →</button>
            ) : (
              <button onClick={() => go(-1)}>Read full lesson</button>
            )}
          </div>
        </section>
      )}
    </>
  );
}
