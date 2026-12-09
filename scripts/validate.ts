// npm run validate: structure-check every question, recompute every task and grade the stored answer
// with the question's own check (mc: the right choice passes, every distractor fails), and run each
// generator over 200 seeds. Exits 1 on any problem.
import { readFileSync, readdirSync } from "node:fs";
import katex from "katex";
import { grade, runTask, PLAYER_TOL, STRICT, type Given } from "../src/engine/check.ts";
import { generators } from "../src/engine/generators.ts";
import type { Question, QuestionFile, Step } from "../src/engine/types.ts";

const errors: string[] = [];
const err = (id: string, msg: string) => errors.push(`${id}: ${msg}`);
let computed = 0, structural = 0;

const lectures = new Map<string, { pages: number; topics: string[] }>();
for (const f of readdirSync("content").filter((f) => /^\d+-\d+\.md$/.test(f))) {
  const s = readFileSync(`content/${f}`, "utf8");
  lectures.set(f.slice(0, -3), {
    pages: Number(/^pages:\s*(\d+)/m.exec(s)?.[1]),
    topics: (/^topics:\s*\[(.*)\]/m.exec(s)?.[1] ?? "").split(",").map((t) => t.trim()),
  });
}
const mistakes = new Set((JSON.parse(readFileSync("questions/mistakes.json", "utf8")) as { id: string }[]).map((m) => m.id));

function math(id: string, s: string | undefined) {
  for (const m of (s ?? "").matchAll(/\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g)) {
    try { katex.renderToString(m[1] ?? m[2], { throwOnError: true, displayMode: !!m[1] }); }
    catch (e) { err(id, `KaTeX: ${(e as Error).message.split("\n")[0]}`); }
  }
}

function source(id: string, own: string, src: Step["source"]) {
  const lec = lectures.get(src?.lecture ?? own);
  if (!lec || !(src.page >= 1 && src.page <= lec.pages)) err(id, `bad source ${JSON.stringify(src)}`);
}

/** Grade the stored answer. Returns true if anything was recomputed. */
function verify(id: string, q: Question | Step, given: Given): boolean {
  const expected = q.task ? runTask(q.task, given) : undefined;
  const c = q.check?.kind;
  if (q.type === "mc") {
    const choices = (q as Question).choices ?? [];
    if (!expected) return false;
    choices.forEach((ch, i) => {
      if (ch.value === undefined) return err(id, `choice ${i} needs a value when the question has a task`);
      const ok = grade({ type: "value", check: q.check, answer: ch.value }, ch.value, expected, given, i === q.answer ? STRICT : PLAYER_TOL);
      if (i === q.answer && !ok) err(id, `correct choice ${i} fails its check`);
      if (i !== q.answer && ok) err(id, `distractor ${i} passes the check`);
    });
    return true;
  }
  if (!q.task && c !== "basis-of" && c !== "orthogonal-basis-of" && c !== "orthonormal-basis-of" && c !== "orthogonal-diagonalization" && c !== "solution-set" && c !== "extends-independent" && c !== "diagonalization" && c !== "qr" && c !== "svd") return false;
  if (!grade(q, q.answer, expected, given, STRICT)) err(id, `stored answer ${JSON.stringify(q.answer)} fails${q.task ? ` (task gives ${JSON.stringify(expected)})` : ""}`);
  return true;
}

/** Returns true if the stored answer was recomputed (false: conceptual, structure only). */
function checkQuestion(q: Question, file: string): boolean {
  const id = q.id ?? "(no id)";
  const lec = lectures.get(q.lecture);
  if (q.lecture !== file) err(id, `lecture "${q.lecture}" in ${file}.json`);
  if (!q.id?.startsWith(`${q.lecture}-`) && !q.id?.startsWith("gen-")) err(id, "id must start with the lecture id");
  if (!lec?.topics.includes(q.topic)) err(id, `topic "${q.topic}" not in content/${q.lecture}.md topics`);
  if (![1, 2, 3].includes(q.difficulty)) err(id, "difficulty must be 1-3");
  if (!q.explanation) err(id, "missing explanation");
  for (const m of [...(q.mistakes ?? []), ...(q.choices ?? []).map((c) => c.mistake).filter(Boolean)]) if (!mistakes.has(m!)) err(id, `unknown mistake "${m}"`);
  source(id, q.lecture, q.source);
  [q.prompt, q.explanation, q.why, ...(q.choices ?? []).map((c) => c.text)].forEach((s) => math(id, s));
  if (q.type === "tf" && (typeof q.answer !== "boolean" || !q.why)) err(id, "tf needs a boolean answer and a why");
  if (q.type === "mc") {
    const cs = q.choices ?? [];
    if (!(Number.isInteger(q.answer) && (q.answer as number) >= 0 && (q.answer as number) < cs.length)) err(id, "mc answer must index choices");
    const keys = cs.map((c) => c.text ?? JSON.stringify(c.value));
    if (cs.length < 2 || new Set(keys).size !== keys.length || cs.some((c) => c.text === undefined && c.value === undefined)) err(id, "mc needs 2+ distinct choices");
  }
  try {
    if (q.type === "multistep") {
      if (!q.steps?.length) err(id, "multistep needs steps");
      let any = false;
      q.steps?.forEach((s, i) => {
        const sid = `${id} step ${i + 1}`;
        [s.prompt, s.explanation].forEach((t) => math(sid, t));
        source(sid, q.lecture, s.source);
        if (!s.explanation) err(sid, "missing explanation");
        if (verify(sid, s, q.given ?? {})) any = true; else err(sid, "step has nothing to check its answer against");
      });
      return any;
    }
    return verify(id, q, q.given ?? {});
  } catch (e) {
    err(id, `task failed: ${(e as Error).message}`);
    return true;
  }
}

const ids = new Set<string>();
let generated = 0;
for (const f of readdirSync("questions").filter((f) => /^\d+-\d+\.json$/.test(f))) {
  const lec = f.slice(0, -5), file = JSON.parse(readFileSync(`questions/${f}`, "utf8")) as QuestionFile;
  if (file.lecture !== lec) err(f, `lecture field "${file.lecture}"`);
  for (const q of file.questions) {
    if (ids.has(q.id)) err(q.id, "duplicate id");
    ids.add(q.id);
    checkQuestion(q, lec) ? computed++ : structural++;
  }
  const boss = file.questions.find((q) => q.id === file.boss);
  if (boss?.type !== "multistep") err(f, `boss "${file.boss}" must be a multistep question in this file`);
  for (const g of file.generators ?? []) {
    if (!generators[g.id]) { err(f, `unknown generator "${g.id}"`); continue; }
    if (!lectures.get(lec)?.topics.includes(g.topic)) err(f, `generator topic "${g.topic}" not in lecture topics`);
    for (let seed = 1; seed <= 200; seed++) {
      try { checkQuestion(generators[g.id](seed, { ...g.params, lecture: lec }), lec); generated++; }
      catch (e) { err(`${f} ${g.id} seed ${seed}`, (e as Error).message); }
    }
  }
}

console.log(`${ids.size} questions: ${computed} recomputed, ${structural} structure-only (conceptual). ${generated} generated instances checked.`);
if (errors.length) {
  console.error(`\n${errors.length} problem(s):\n` + errors.slice(0, 50).join("\n"));
  process.exit(1);
}
console.log("validate: all good");
