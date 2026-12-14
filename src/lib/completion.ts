import type { State } from './progress';

/** A course is complete when every module is mastered. */
export function courseComplete(course: string, modules: { id: string; course: string }[], state: State): boolean {
  const mine = modules.filter((m) => m.course === course);
  return mine.length > 0 && mine.every((m) => state.mastery[m.id]?.mastered);
}
