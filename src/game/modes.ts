// Game modes that don't need the map: generated single-step questions, multistep fights, cram sprints, region bosses.
import type { Question, QuestionFile } from "../engine/types.ts";
import { generators } from "../engine/generators.ts";
import { pick, record, persist, type Save } from "./progress.ts";
import { ask, say } from "./ui.ts";

export const BOSS_PASS = 0.6;

/** One step of a freshly generated boss problem, as a stand-alone question (the problem statement becomes its context). */
export function genStep(file: QuestionFile, rand = Math.random): Question | undefined {
  const refs = file.generators ?? [];
  if (!refs.length) return undefined;
  const ref = refs[Math.floor(rand() * refs.length)];
  const inst = generators[ref.id](Math.floor(rand() * 1e9), { ...ref.params, lecture: file.lecture });
  const i = Math.floor(rand() * inst.steps!.length), s = inst.steps![i];
  return { ...s, id: `gen-${ref.id}#${i}`, lecture: file.lecture, topic: inst.topic, difficulty: 2, given: inst.given, context: inst.prompt };
}

/** Ask a bank question or generated step and record it (generated ones never come back by id, so they skip review). */
export async function answer(save: Save, q: Question, header: string) {
  const r = await ask(q, { header, lecture: q.lecture, given: q.given, context: q.context });
  record(save, q, r.ok, r.mistakes, !q.id.startsWith("gen-"));
  persist(save);
  return r.ok;
}

/** A multistep problem, each step graded on its own. Returns [steps right, total]. */
export async function fightSteps(save: Save, q: Question, name: string): Promise<[number, number]> {
  const steps = q.steps!;
  let right = 0;
  for (const [i, s] of steps.entries()) {
    const r = await ask(s, { header: `${name} · phase ${i + 1}/${steps.length} · hits ${right}`, context: q.prompt, given: q.given, lecture: q.lecture });
    record(save, { id: `${q.id}#${i}`, topic: q.topic }, r.ok, r.mistakes, false);
    if (r.ok) right++;
    persist(save);
  }
  return [right, steps.length];
}

const regular = (files: QuestionFile[]) => files.flatMap((f) => f.questions.filter((q) => q.type !== "multistep"));

/** 12-question sprint over the chosen lectures: missed/due/unseen bank questions first, with generated steps mixed in. */
export async function cram(save: Save, files: QuestionFile[], n = 12) {
  const pool = regular(files), withGen = files.filter((f) => f.generators?.length), missedTopics = new Set<string>();
  let right = 0;
  for (let k = 1; k <= n; k++) {
    const q = withGen.length && Math.random() < 0.3 ? genStep(withGen[Math.floor(Math.random() * withGen.length)])! : pick(save, pool);
    const ok = await answer(save, q, `⚡ Cram · ${k}/${n} · ${right} right`);
    if (ok) right++; else missedTopics.add(`${q.topic.replace(/-/g, " ")} (${q.lecture})`);
  }
  await say(`<b>Sprint done: ${right}/${n}.</b>${missedTopics.size ? `<br><br>Worth another look:<br>${[...missedTopics].join("<br>")}` : "<br><br>Clean sweep!"}`);
}

/** Region boss: three exam-style questions from the unit's lectures (boss problems count one point per phase). */
export async function regionBoss(save: Save, unit: string, files: QuestionFile[], name: string) {
  const exam = files.flatMap((f) => f.questions.filter((q) => q.exam_style)).sort(() => Math.random() - 0.5).slice(0, 3);
  await say(`<b>${name}</b>, guardian of the ${unit.replace(/-/g, " ")} region, attacks with ${exam.length} exam problems. You need ${Math.round(BOSS_PASS * 100)}% of the points.`, "Fight");
  let got = 0, total = 0;
  for (const [k, q] of exam.entries()) {
    if (q.type === "multistep") {
      const [r, t] = await fightSteps(save, q, `☠ ${name} · problem ${k + 1}/${exam.length}`);
      got += r; total += t;
    } else {
      got += (await answer(save, q, `☠ ${name} · problem ${k + 1}/${exam.length}`)) ? 1 : 0;
      total++;
    }
  }
  const won = got >= Math.ceil(BOSS_PASS * total);
  if (won && !save.regions.includes(unit)) save.regions.push(unit);
  persist(save);
  await say(`${got}/${total} points. ${won ? `<b>The ${unit.replace(/-/g, " ")} region is yours!</b>` : "The guardian holds. Review the region and try again."}`);
}
