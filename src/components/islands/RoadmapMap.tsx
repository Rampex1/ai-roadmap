import { useState } from 'react';
import { COURSE_NAMES } from '@/lib/sidebar';
import { layers, moduleStatus } from '@/lib/roadmap';
import type { SiteLesson, SiteModule } from '@/lib/site-data';
import { useProgress } from './useProgress';

const LABEL = {
  mastered: 'Done',
  'in-progress': 'In progress',
  available: 'Up next',
  'prereqs-missing': 'Later',
} as const;

export default function RoadmapMap({ modules, lessons }: { modules: SiteModule[]; lessons: SiteLesson[] }) {
  const [state] = useProgress();
  const [track, select] = useState('');
  const layer = layers(modules);
  const byId = new Map(modules.map((m) => [m.id, m]));
  const statusOf = (m: SiteModule) => {
    const ls = lessons.filter((l) => l.module === m.id);
    return moduleStatus(m, state, ls.length, ls.filter((l) => state.lessons[l.id]).length);
  };
  const doneCount = modules.filter((m) => statusOf(m) === 'mastered').length;
  const ordered = Object.keys(COURSE_NAMES).flatMap((c) =>
    modules.filter((m) => m.course === c).sort((a, b) => a.order - b.order),
  );
  const next =
    ordered.find((m) => statusOf(m) === 'in-progress') ?? ordered.find((m) => statusOf(m) === 'available');
  return (
    <div className="air-roadmap not-content">
      <div className="air-journey" data-journey>
        <p className="air-journey-count">
          {doneCount} of {modules.length} modules done
        </p>
        {next && (
          <p className="air-journey-next">
            Next stop:{' '}
            <a href={`/${next.course}/${next.id}/`}>
              {next.id.toUpperCase()} {next.title}
            </a>
            {next.goal && (
              <span>, where you'll learn to {next.goal.charAt(0).toLowerCase() + next.goal.slice(1)}.</span>
            )}
          </p>
        )}
      </div>
      <div className="studio guidebar">
        <select aria-label="Filter roadmap" value={track} onChange={(e) => select(e.target.value)}>
          <option value="">All courses</option>
          {Object.entries(COURSE_NAMES).map(([k, t]) => (
            <option key={k} value={k}>
              {t}
            </option>
          ))}
        </select>
      </div>
      <ul className="air-legend" aria-label="Legend">
        {Object.entries(LABEL).map(([k, v]) => (
          <li key={k}>
            <span className={`air-dot is-${k}`} aria-hidden="true" />
            {v}
          </li>
        ))}
      </ul>
      {Object.entries(COURSE_NAMES).map(([course, name]) => {
        const mods = modules.filter((m) => m.course === course);
        const min = Math.min(...mods.map((m) => layer[m.id]));
        const cols = new Map<number, SiteModule[]>();
        for (const m of mods.sort((a, b) => a.order - b.order)) {
          const c = layer[m.id] - min;
          cols.set(c, [...(cols.get(c) ?? []), m]);
        }
        const entry = [...new Set(mods.flatMap((m) => m.prereqs).filter((p) => byId.get(p)?.course !== course))];
        return (
          <section
            hidden={!!track && track !== course}
            key={course}
            className="air-band"
            aria-labelledby={`band-${course}`}
          >
            <h2 id={`band-${course}`}>{name}</h2>
            {entry.length > 0 && (
              <p className="air-band-entry">Starts after {entry.map((p) => p.toUpperCase()).join(', ')}</p>
            )}
            <ol className="air-band-steps">
              {[...cols.entries()]
                .sort(([a], [b]) => a - b)
                .map(([c, ms]) => (
                  <li key={c} className="air-band-step">
                    <ul>
                      {ms.map((m) => {
                        const ls = lessons.filter((l) => l.module === m.id);
                        const status = statusOf(m);
                        return (
                          <li key={m.id}>
                            <a
                              className={`air-node is-${status}${m === next ? ' is-next' : ''}`}
                              href={`/${course}/${m.id}/`}
                              data-module-node={m.id}
                              data-status={status}
                              aria-label={`${m.id.toUpperCase()} ${m.title}: ${LABEL[status]}`}
                            >
                              <span className="air-node-id">{m.id.toUpperCase()}</span>
                              <span className="air-node-title">{m.title}</span>
                              <span className="air-node-status">
                                {m === next ? 'You are here' : LABEL[status]}
                                {ls.length ? '' : ' · soon'}
                              </span>
                              {ls.length > 0 && (
                                <progress
                                  aria-label="Lessons completed"
                                  value={ls.filter((l) => state.lessons[l.id]).length}
                                  max={ls.length}
                                />
                              )}
                            </a>
                          </li>
                        );
                      })}
                    </ul>
                  </li>
                ))}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
