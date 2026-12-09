// Player progress: per-question stats, review (in-session and by day), topic mastery, mistake counts. Pure logic + localStorage.
import type { Question } from "../engine/types.ts";

export interface Save {
  v: 1;
  tick: number; // answers given so far; "when" for stats
  stats: Record<string, { right: number; wrong: number; last: number }>;
  review: Record<string, number>; // question id -> correct answers still needed this session (a miss sets 2)
  boxes: Record<string, { box: number; due: number }>; // spaced review: box 0..5, due = day number
  mastery: Record<string, number>; // topic -> 0..1
  mistakes: Record<string, number>; // mistake id -> times made
  cleared: string[]; // lecture ids whose dungeon boss is beaten
  defeated: Record<string, string[]>; // lecture id -> monster ids beaten
  regions: string[]; // units whose region boss is beaten
  study: boolean; // study mode: the whole codex is open
}

const KEY = "linalg-rpg-save-v1";
/** Days after a right answer in box k before the question is due again. */
export const INTERVAL = [0, 1, 2, 4, 8, 16];
export const today = (now = Date.now()) => Math.floor(now / 86_400_000);
export const fresh = (): Save => ({ v: 1, tick: 0, stats: {}, review: {}, boxes: {}, mastery: {}, mistakes: {}, cleared: [], defeated: {}, regions: [], study: false });

export function load(storage: Pick<Storage, "getItem"> = localStorage): Save {
  try {
    const s = JSON.parse(storage.getItem(KEY) ?? "null");
    return s?.v === 1 ? { ...fresh(), ...s } : fresh();
  } catch {
    return fresh(); // corrupt save: start over rather than crash
  }
}
export const persist = (s: Save, storage: Pick<Storage, "setItem"> = localStorage) => storage.setItem(KEY, JSON.stringify(s));

/** Drop review entries for questions that no longer exist (renamed or removed ids), so they can't get stuck. */
export function prune(s: Save, ids: Set<string>) {
  for (const id of Object.keys(s.review)) if (!ids.has(id)) delete s.review[id];
  for (const id of Object.keys(s.boxes)) if (!ids.has(id)) delete s.boxes[id];
}

/** Record one answer. `review: false` for boss steps and generated problems, which never come back by id. */
export function record(s: Save, q: { id: string; topic: string }, ok: boolean, mistakes: string[] = [], review = true, day = today()) {
  s.tick++;
  const st = (s.stats[q.id] ??= { right: 0, wrong: 0, last: 0 });
  ok ? st.right++ : st.wrong++;
  st.last = s.tick;
  if (review) {
    if (!ok) s.review[q.id] = 2; // missed: must be answered right twice more
    else if (q.id in s.review && --s.review[q.id] <= 0) delete s.review[q.id];
    const b = s.boxes[q.id]?.box ?? 0, box = ok ? Math.min(b + 1, INTERVAL.length - 1) : 0;
    s.boxes[q.id] = { box, due: day + INTERVAL[box] };
  }
  const m = s.mastery[q.topic] ?? 0;
  s.mastery[q.topic] = ok ? m + (1 - m) * 0.25 : m * 0.6;
  for (const id of mistakes) s.mistakes[id] = (s.mistakes[id] ?? 0) + 1;
}

/** Questions of `pool` that need attention: missed this session, or due by date. */
export function due(s: Save, pool: Question[], day = today()) {
  return pool.filter((q) => q.id in s.review || (s.boxes[q.id] && s.boxes[q.id].due <= day));
}

/** Next question: missed/due ones first (not ones seen in the last 2 answers), then unseen (easiest first), then least practiced. */
export function pick(s: Save, pool: Question[], rand = Math.random, day = today()): Question {
  const recent = (q: Question) => !!s.stats[q.id] && s.tick - s.stats[q.id].last < 3;
  const any = <T>(xs: T[]) => xs[Math.floor(rand() * xs.length)];
  const missed = pool.filter((q) => q.id in s.review && !recent(q));
  if (missed.length) return missed.reduce((a, b) => (s.stats[a.id].last <= s.stats[b.id].last ? a : b));
  const dated = due(s, pool, day).filter((q) => !recent(q));
  if (dated.length) return any(dated);
  const unseen = pool.filter((q) => !s.stats[q.id]);
  if (unseen.length) {
    const d = Math.min(...unseen.map((q) => q.difficulty));
    return any(unseen.filter((q) => q.difficulty === d));
  }
  const score = (q: Question) => s.stats[q.id].right - s.stats[q.id].wrong;
  const rest = pool.filter((q) => !recent(q));
  const cands = rest.length ? rest : pool;
  const lo = Math.min(...cands.map(score));
  return any(cands.filter((q) => score(q) === lo));
}

/** Is there anything in the pool still worth asking from the bank (missed, due, or unseen)? */
export const hasFresh = (s: Save, pool: Question[], day = today()) => due(s, pool, day).length > 0 || pool.some((q) => !s.stats[q.id]);
