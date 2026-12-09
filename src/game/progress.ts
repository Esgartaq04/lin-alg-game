// Player progress: per-question stats, the spaced-review queue, topic mastery, mistake counts. Pure logic + localStorage.
import type { Question } from "../engine/types.ts";

export interface Save {
  v: 1;
  tick: number; // answers given so far; "when" for stats
  stats: Record<string, { right: number; wrong: number; last: number }>;
  review: Record<string, number>; // question id -> correct answers still needed before it leaves the queue
  mastery: Record<string, number>; // topic -> 0..1
  mistakes: Record<string, number>; // mistake id -> times made
  cleared: string[]; // lecture ids whose dungeon boss is beaten
  defeated: Record<string, string[]>; // lecture id -> monster ids beaten
}

const KEY = "linalg-rpg-save-v1";
export const fresh = (): Save => ({ v: 1, tick: 0, stats: {}, review: {}, mastery: {}, mistakes: {}, cleared: [], defeated: {} });

export function load(storage: Pick<Storage, "getItem"> = localStorage): Save {
  try {
    const s = JSON.parse(storage.getItem(KEY) ?? "null");
    return s?.v === 1 ? { ...fresh(), ...s } : fresh();
  } catch {
    return fresh(); // corrupt save: start over rather than crash
  }
}
export const persist = (s: Save, storage: Pick<Storage, "setItem"> = localStorage) => storage.setItem(KEY, JSON.stringify(s));

/** Record one answer. `review: false` for boss steps and generated problems, which never come back by id. */
export function record(s: Save, q: { id: string; topic: string }, ok: boolean, mistakes: string[] = [], review = true) {
  s.tick++;
  const st = (s.stats[q.id] ??= { right: 0, wrong: 0, last: 0 });
  ok ? st.right++ : st.wrong++;
  st.last = s.tick;
  if (review && !ok) s.review[q.id] = 2; // missed: must be answered right twice more
  else if (review && q.id in s.review && --s.review[q.id] <= 0) delete s.review[q.id];
  const m = s.mastery[q.topic] ?? 0;
  s.mastery[q.topic] = ok ? m + (1 - m) * 0.25 : m * 0.6;
  for (const id of mistakes) s.mistakes[id] = (s.mistakes[id] ?? 0) + 1;
}

/** Next encounter question: review items first (not ones seen in the last 2 answers), then unseen (easiest first), then least practiced. */
export function pick(s: Save, pool: Question[], rand = Math.random): Question {
  const recent = (q: Question) => !!s.stats[q.id] && s.tick - s.stats[q.id].last < 3;
  const any = <T>(xs: T[]) => xs[Math.floor(rand() * xs.length)];
  const due = pool.filter((q) => q.id in s.review && !recent(q));
  if (due.length) return due.reduce((a, b) => (s.stats[a.id].last <= s.stats[b.id].last ? a : b));
  const unseen = pool.filter((q) => !s.stats[q.id]);
  if (unseen.length) {
    const d = Math.min(...unseen.map((q) => q.difficulty));
    return any(unseen.filter((q) => q.difficulty === d));
  }
  const score = (q: Question) => s.stats[q.id].right - s.stats[q.id].wrong;
  const fresh = pool.filter((q) => !recent(q));
  const cands = fresh.length ? fresh : pool;
  const lo = Math.min(...cands.map(score));
  return any(cands.filter((q) => score(q) === lo));
}
