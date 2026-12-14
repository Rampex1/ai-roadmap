import { useLayoutEffect, useRef, useState } from 'react';
import { COURSE_NAMES } from '@/lib/sidebar';
import { layers, moduleStatus } from '@/lib/roadmap';
import type { SiteLesson, SiteModule } from '@/lib/site-data';
import { useProgress } from './useProgress';

const LABEL = {
  mastered: 'Done',
  'in-progress': 'In progress',
  available: 'Available',
  'prereqs-missing': 'Later',
};
const short: Record<string, string> = {
  f0: 'Start here',
  f1: 'Python',
  f2: 'Data tools',
  f5: 'Probability & statistics',
  f8: 'Trees & clusters',
  f9: 'Neural networks',
  f10: 'Transformers & LLMs',
  f11: 'Responsible AI',
  a1: 'Framing',
  a2: 'Transfer learning',
  a3: 'Data management',
  a4: 'Experiments',
  a6: 'ML software',
  a8: 'Serving',
  a10: 'Monitoring',
  a12: 'Deployment',
  b0: 'Research math',
  b3: 'Backprop',
  b5: 'CNNs',
  b7: 'Transformers',
  b8: 'Pretraining',
  b10: 'Multimodal learning',
  b11: 'RL',
  b12: 'Interpretability',
  b13: 'Reproduce a paper',
  b14: 'Research project',
  c2: 'Model APIs',
  c3: 'Prompt design',
  c4: 'Vector search',
  c10: 'Fine-tuning',
  c11: 'LLMOps',
};
const lanes: Record<string, number> = { mle: 1, research: 3, llm: 5 };
const fork: Record<string, number> = { f5: 1, f6: 5, f7: 2, f9: 5, f8: 1, f11: 3, f10: 5 };

type Edge = { from: string; to: string; course: string; path: string };
export default function RoadmapMap({ modules, lessons }: { modules: SiteModule[]; lessons: SiteLesson[] }) {
  const [state] = useProgress();
  const [track, select] = useState('');
  const [focus, highlight] = useState('');
  const canvas = useRef<HTMLDivElement>(null);
  const [edges, draw] = useState<Edge[]>([]);
  const layer = layers(modules);
  const ordered = Object.keys(COURSE_NAMES).flatMap((course) =>
    modules.filter((m) => m.course === course).sort((a, b) => a.order - b.order),
  );
  const visible = ordered.filter((m) => !track || m.course === track);
  const stats = new Map(
    ordered.map((m) => {
      const ls = lessons.filter((l) => l.module === m.id);
      const done = ls.filter((l) => state.lessons[l.id]).length;
      return [m.id, { done, total: ls.length, status: moduleStatus(m, state, ls.length, done) }];
    }),
  );
  const next =
    visible.find((m) => stats.get(m.id)?.status === 'in-progress') ??
    visible.find((m) => stats.get(m.id)?.status === 'available');
  const current = visible.find((m) => m.id === focus) ?? next;
  const start = Math.min(...visible.map((m) => layer[m.id]));
  const chain = new Set<string>();
  function trace(id: string) {
    if (chain.has(id)) return;
    chain.add(id);
    modules.find((m) => m.id === id)?.prereqs.forEach(trace);
  }
  if (focus) trace(focus);
  // Measure actual label heights so the tracks stay connected at any font size.
  useLayoutEffect(() => {
    const box = canvas.current!;
    const nodes = Array.from(box.querySelectorAll<HTMLElement>('[data-module-node]'));
    const update = () => {
      const origin = box.getBoundingClientRect();
      const rects = new Map(nodes.map((n) => [n.dataset.moduleNode!, n.getBoundingClientRect()]));
      const result: Edge[] = [];
      for (const m of modules) {
        const b = rects.get(m.id);
        if (!b) continue;
        for (const from of m.prereqs) {
          const a = rects.get(from);
          if (!a) continue;
          const x = a.left + a.width / 2 - origin.left,
            y = a.bottom - origin.top;
          const u = b.left + b.width / 2 - origin.left,
            v = b.top - origin.top;
          // Route long prerequisite links along the margins, outside intermediate stops.
          const rail = from === 'f5' ? 8 : origin.width - 8;
          const path =
            layer[m.id] - layer[from] > 1
              ? `M${x} ${y} V${y + 10} H${rail} V${v - 10} H${u} V${v}`
              : `M${x} ${y} C${x} ${(y + v) / 2 + 8} ${u} ${(y + v) / 2 - 8} ${u} ${v}`;
          result.push({ from, to: m.id, course: m.course, path });
        }
      }
      draw(result);
    };
    const observer = new ResizeObserver(update);
    [box, ...nodes].forEach((n) => observer.observe(n));
    update();
    return () => observer.disconnect();
  }, [track, modules]);
  return (
    <div className="air-roadmap not-content">
      <div className="atlas-tools">
        <select
          aria-label="Filter roadmap"
          value={track}
          onChange={(e) => {
            highlight('');
            select(e.target.value);
          }}
        >
          <option value="">All tracks</option>
          {Object.entries(COURSE_NAMES).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <span data-journey>
          {visible.filter((m) => stats.get(m.id)?.status === 'mastered').length} of {visible.length} modules done
        </span>
        {next && (
          <button onClick={() => canvas.current?.querySelector<HTMLElement>('[data-next]')?.focus()}>
            Find my next step ↓
          </button>
        )}
      </div>
      <ul className="air-legend" aria-label="Legend">
        {Object.entries(LABEL).map(([k, v]) => (
          <li key={k}>
            <span className={'air-dot is-' + k} />
            {v}
          </li>
        ))}
      </ul>
      <div className="atlas-info">
        {current ? (
          <>
            <a href={`/${current.course}/${current.id}/`}>
              {current.id.toUpperCase()} · {current.title} ↗
            </a>
            <small>
              {current.prereqs.length
                ? 'Requires ' + current.prereqs.join(' + ').toUpperCase()
                : 'No prerequisites'}{' '}
              · {stats.get(current.id)?.done}/{stats.get(current.id)?.total} lessons
            </small>
          </>
        ) : (
          'Explore any module below'
        )}
      </div>
      <div ref={canvas} className="atlas" onMouseLeave={() => highlight('')} onBlur={() => highlight('')}>
        <svg aria-hidden="true">
          {edges.map((e) => (
            <path
              key={e.from + e.to}
              data-line={e.course}
              d={e.path}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={
                focus
                  ? chain.has(e.from) && chain.has(e.to)
                    ? 'lit'
                    : 'dim'
                  : stats.get(e.from)?.status === 'mastered'
                    ? 'finished'
                    : ''
              }
            />
          ))}
        </svg>
        {visible.map((m) => {
          const { status, done, total } = stats.get(m.id)!;
          const foundation = m.course === 'foundations';
          const first = visible.find((n) => n.course === m.course) === m;
          const col = foundation ? (fork[m.id] ?? 3) : track ? 3 : lanes[m.course];
          const wide = (foundation && layer[m.id] < 5) || (!foundation && !!track);
          return (
            <a
              key={m.id}
              href={`/${m.course}/${m.id}/`}
              data-module-node={m.id}
              data-status={status}
              data-line={m.course}
              data-next={m === next || undefined}
              data-highlight={chain.has(m.id) || undefined}
              onMouseEnter={() => highlight(m.id)}
              onFocus={() => highlight(m.id)}
              aria-label={`${m.id.toUpperCase()} ${m.title}: ${LABEL[status]}, ${done} of ${total} lessons`}
              style={{ gridRow: layer[m.id] - start + 1, gridColumn: wide ? '2 / 6' : col + ' / span 2' }}
            >
              {first && <strong>{COURSE_NAMES[m.course]}</strong>}
              <span className="stop">
                <b>
                  {status === 'mastered' ? '✓ ' : ''}
                  {m.id.toUpperCase()}
                </b>
                {short[m.id] ?? m.title}
              </span>
              {status === 'in-progress' && (
                <small>
                  {done}/{total} lessons
                </small>
              )}
            </a>
          );
        })}
      </div>
    </div>
  );
}
