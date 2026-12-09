// DOM overlay on top of the Phaser canvas: question panel, feedback, dialog boxes, journal.
import { grade, type Given } from "../engine/check.ts";
import { parse } from "../engine/num.ts";
import type { Question, Step } from "../engine/types.ts";
import { answerHtml, math, md, valueTex, type CodexEntry } from "./render.ts";

const root = () => document.getElementById("ui")!;
const h = (tag: string, cls = "", html = "") => Object.assign(document.createElement(tag), { className: cls, innerHTML: html });

/** Show a panel, resolve with whatever `wire` hands to `done`. Enter/Escape bindings are per panel. */
function panel<T>(build: (p: HTMLElement, done: (v: T) => void) => void): Promise<T> {
  return new Promise((resolve) => {
    const p = h("div", "panel");
    root().replaceChildren(p);
    build(p, (v) => { root().replaceChildren(); resolve(v); });
  });
}

const button = (label: string, onClick: () => void, cls = "") => {
  const b = h("button", cls, label) as HTMLButtonElement;
  b.onclick = onClick;
  return b;
};

/** A dialog line; Enter or click continues. */
export const say = (html: string, label = "Continue") =>
  panel<void>((p, done) => {
    p.append(h("div", "text", html));
    const b = button(`${label} ⏎`, () => done());
    p.append(b);
    b.focus();
  });

/** Choice dialog; returns the index picked. */
export const choose = (html: string, options: string[]) =>
  panel<number>((p, done) => {
    p.append(h("div", "text", html));
    const row = h("div", "row");
    options.forEach((o, i) => row.append(button(o, () => done(i))));
    p.append(row);
    (row.firstChild as HTMLButtonElement).focus();
  });

type Reader = () => unknown; // throws a message when the input can't be read

function textInput(placeholder = "", list = false): [HTMLInputElement, () => string] {
  const i = h("input") as HTMLInputElement;
  i.placeholder = placeholder;
  i.autocomplete = "off";
  i.spellcheck = false;
  return [i, () => {
    const v = i.value.trim();
    if (!v) { i.focus(); throw "Fill in every box."; }
    for (const part of list ? v.split(",") : [v])
      try { parse(part); } catch { i.focus(); throw `Can't read “${part.trim()}”. Use numbers, fractions like -1/2, or sqrt(5)${list ? ", separated by commas" : ""}.`; }
    return v;
  }];
}

/** Grid of boxes, rows×cols, inside big brackets. `prefill` puts a value in a box (still editable). */
function gridInput(rows: number, cols: number, prefill?: (i: number, j: number) => string | undefined): [HTMLElement, () => string[][]] {
  const g = h("div", "grid");
  g.style.gridTemplateColumns = `repeat(${cols}, 7.5em)`;
  const cells = Array.from({ length: rows }, (_, i) => Array.from({ length: cols }, (_, j) => {
    const c = textInput(), v = prefill?.(i, j);
    if (v !== undefined) { c[0].value = v; c[0].classList.add("pre"); }
    return c;
  }));
  cells.flat().forEach(([i]) => g.append(i));
  return [g, () => cells.map((r) => r.map(([, read]) => read()))];
}

function inputFor(q: Question | Step, form: HTMLElement): Reader {
  const a = q.answer as any;
  switch (q.type) {
    case "numeric": { const [i, read] = textInput("e.g. -2/5"); form.append(i); return read; }
    case "multiset": {
      const [i, read] = textInput("e.g. -2, 7, 7 (repeats count)", true);
      form.append(i);
      return () => read().split(",").map((s) => s.trim());
    }
    case "vector": { const [g, read] = gridInput(a.length, 1); form.append(g); return () => read().map((r) => r[0]); }
    case "matrix": { const [g, read] = gridInput(a.length, a[0].length); form.append(g); return read; }
    case "matrices": {
      const reads = Object.entries(a as Record<string, string[][]>).map(([k, m]) => {
        // D and Σ are diagonal by definition: pre-fill the off-diagonal zeros so only the diagonal needs typing
        const [g, read] = gridInput(m.length, m[0].length, k === "D" || k === "S" ? (i, j) => (i === j ? undefined : "0") : undefined);
        const wrap = h("div", "named", math(`${k === "S" ? "\\Sigma" : k === "Vt" ? "V^T" : k}=`));
        wrap.append(g);
        form.append(wrap);
        return [k, read] as const;
      });
      return () => Object.fromEntries(reads.map(([k, read]) => [k, read()]));
    }
    case "vectors": return vectorList(a[0].length, form, 1);
    case "param": {
      // x = p + s·v1 + t·v2 ...: the player decides how many parameters (zero for a unique solution)
      const [g, readP] = gridInput(a.p.length, 1), row = h("div", "row");
      row.append(h("span", "", math("\\vec x=")), g);
      form.append(row);
      const dirs = vectorList(a.p.length, form, 0, ["s", "t", "u", "v", "w"]); // start at 0: the count is part of the answer
      return () => ({ p: readP().map((r) => r[0]), dirs: dirs() });
    }
    default: throw new Error(`no input for type ${q.type}`);
  }
}

/** A growable list of column vectors; `names` labels them as parameters ("+ s", "+ t"). */
function vectorList(n: number, form: HTMLElement, start: number, names?: string[]): () => string[][] {
  const list = h("div", "row"), vs: (() => string[][])[] = [];
  const add = () => {
    if (names && vs.length >= names.length) return;
    const [g, read] = gridInput(n, 1), item = h("span", "named");
    if (names) item.append(h("span", "", math(`+\\,${names[vs.length]}`)));
    item.append(g);
    list.append(item);
    vs.push(read);
    (g.firstChild as HTMLElement).focus();
  };
  for (let i = 0; i < start; i++) add();
  const ctl = h("div", "row");
  ctl.append(button(names ? "+ parameter" : "+ vector", add, "small"),
    button(names ? "− parameter" : "− vector", () => { if (vs.length > (names ? 0 : 1)) { vs.pop(); list.lastChild!.remove(); } }, "small"));
  form.append(list, ctl);
  return () => vs.map((read) => read().map((r) => r[0]));
}

export interface Result { ok: boolean; mistakes: string[] }

/** Ask one question (or boss step), grade it, show feedback. */
export function ask(q: Question | Step, o: { header: string; context?: string; given?: Given; lecture: string }): Promise<Result> {
  return panel<Result>((p, done) => {
    p.append(h("div", "header", o.header));
    if (o.context) p.append(h("div", "context", md(o.context)));
    p.append(h("div", "text", md(q.prompt)));
    const form = h("div", "form"), msg = h("div", "msg");
    p.append(form, msg);

    const finish = (answer: unknown, picked?: { mistake?: string }) => {
      const ok = grade(q, answer, undefined, o.given ?? {});
      const mistakes = ok ? [] : picked?.mistake ? [picked.mistake] : ((q as Question).mistakes ?? []);
      const why = (q as Question).why;
      form.replaceChildren();
      msg.replaceChildren();
      p.querySelector(".submit")?.remove();
      const src = q.source;
      p.append(h("div", `verdict ${ok ? "good" : "bad"}`, ok ? "✔ Correct!" : "✘ Not quite."));
      p.append(h("div", "text", `<span class="label">Answer:</span> ${answerHtml(q)}`));
      if (why) p.append(h("div", "text", md(why)));
      p.append(h("div", "text dim", md(q.explanation)));
      p.append(h("div", "source", `📖 ${src.lecture ?? o.lecture}, p.${src.page}`));
      const b = button("Continue ⏎", () => done({ ok, mistakes }));
      p.append(b);
      b.focus();
    };

    if (q.type === "mc" || q.type === "tf") {
      const opts = q.type === "tf"
        ? [{ i: true, html: "True" }, { i: false, html: "False" }]
        : (q as Question).choices!.map((c, i) => ({ i, html: c.text !== undefined ? md(c.text) : math(valueTex(c.value)) }))
            .sort(() => Math.random() - 0.5);
      const row = h("div", "choices");
      opts.forEach((c, k) => row.append(button(`<span class="key">${k + 1}</span> ${c.html}`, () =>
        finish(c.i, q.type === "mc" ? (q as Question).choices![c.i as number] : undefined))));
      form.append(row);
      (row.firstChild as HTMLButtonElement).focus();
      p.onkeydown = (e) => { const n = Number(e.key); if (n >= 1 && n <= opts.length && form.contains(row)) (row.children[n - 1] as HTMLButtonElement).click(); };
      return;
    }

    const read = inputFor(q, form);
    const submit = () => {
      try { finish(read()); } catch (e) { msg.textContent = typeof e === "string" ? e : `Can't read that answer.`; }
    };
    form.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); submit(); } };
    p.append(button("Answer ⏎", submit, "submit"));
    form.querySelector("input")?.focus();
  });
}

const meter = (label: string, v: number) => {
  const m = Math.round(v * 100);
  return h("div", "meter", `<span>${label}</span><span class="bar"><span style="width:${m}%"></span></span><span>${m}%</span>`);
};

/** Journal: this lecture's mastery, the weakest topics across the course, repeated mistakes, the codex. Resolves "study" if study mode was toggled. */
export function journal(o: {
  title: string; topics: string[]; mastery: Record<string, number>; weakest: [topic: string, m: number][];
  mistakes: [name: string, description: string, source: string, count: number][];
  review: number; codex: CodexEntry[][]; locked: boolean; study: boolean;
}) {
  return panel<"close" | "study">((p, done) => {
    p.classList.add("journal");
    p.append(h("div", "header", "Journal"));
    if (o.topics.length) {
      p.append(h("h3", "", `Mastery: ${o.title}`));
      for (const t of o.topics) p.append(meter(t.replace(/-/g, " "), o.mastery[t] ?? 0));
    }
    p.append(h("h3", "", "Weakest topics across the course"));
    if (!o.weakest.length) p.append(h("div", "text dim", "Answer some questions first."));
    for (const [t, m] of o.weakest) p.append(meter(t.replace(/-/g, " "), m));
    p.append(h("h3", "", "Weak spots"));
    p.append(h("div", "text dim", `${o.review} question(s) due for review here.`));
    if (!o.mistakes.length) p.append(h("div", "text dim", "No repeated mistakes yet."));
    for (const [name, desc, src, n] of o.mistakes) p.append(h("div", "text", `<b>${name}</b> ×${n} <span class="source">${src}</span><br>${md(desc)}`));
    p.append(h("h3", "", "Codex"));
    p.append(button(o.study ? "Study mode is ON: every page open (turn off)" : "Study mode: open every codex page", () => done("study"), "small"));
    if (o.locked) p.append(h("div", "text dim", "Beat a dungeon's boss to unlock its codex pages, or turn on study mode."));
    for (const group of o.codex) {
      const e = h("details", "codex");
      e.append(h("summary", "", `<span class="kind">${group[0].kind}</span> ${md(group[0].name)}`));
      for (const c of group) e.append(h("div", "text", `<span class="source">${c.lecture}</span> ${md(c.body)}`));
      p.append(e);
    }
    const b = button("Close (J)", () => done("close"));
    p.append(b);
    // stopPropagation: otherwise Phaser's window listener sees the same J and reopens the journal
    p.onkeydown = (e) => { if (e.key === "j" || e.key === "J" || e.key === "Escape") { e.stopPropagation(); done("close"); } };
    b.focus();
  });
}

/** How to play the game (never how to solve the math). */
export const TIPS = [
  "A monster needs 2 right answers. A miss lets it heal, so guessing costs you.",
  "Missed questions come back until you get them right twice, then again after 1, 2, 4, 8 and 16 days.",
  "“Due” counts questions waiting for review. Clear them first: spacing is what makes it stick.",
  "Type fractions as -1/2 and roots as sqrt(5). Separate list entries with commas.",
  "Any correct form counts: eigenvalues in any order, any nonzero multiple of an eigenvector, any valid basis.",
  "After every answer, read the reasoning and the notes page it cites, even when you were right.",
  "Bosses fight in phases, one per step. Get 60% of the steps to win; lose and the boss returns as a fresh problem.",
  "Beat a dungeon's boss to unlock its codex pages in the journal (J), or turn on study mode to open them all.",
  "A cleared dungeon's boss room becomes an altar: walk onto it for endless boss practice.",
  "Clear every dungeon in a region to unlock its region boss: 3 exam-style problems.",
  "Before a quiz, run a Cram sprint over just the lectures it covers.",
  "The journal lists your weakest topics across the course and the mistakes you repeat most.",
  "Progress saves in this browser only. Clearing site data or switching browsers starts over.",
  "Add ?lecture=13-1 to the URL to jump straight into a dungeon.",
];

/** Instructions screen. */
export const howToPlay = () =>
  say(`<b>How to play</b><br><br>
Each dungeon is one lecture, grouped into regions by unit on the world map.<br><br>
<span class="key">Move</span> arrows / WASD (on touch screens, the on-screen pad)<br>
<span class="key">Journal</span> J · <span class="key">Map</span> M · <span class="key">Submit / continue</span> Enter<br><br>
Walk into a monster to fight: answer its questions. Defeat every monster to open the boss door, then beat the boss to clear the dungeon.
Clear a region's dungeons to face its region boss. <b>Cram sprint</b> drills the lectures you pick; the <b>Journal</b> shows mastery, weak spots and the codex.<br><br>
<b>Tips</b><ul class="tips">${TIPS.map((t) => `<li>${t}</li>`).join("")}</ul>`, "Got it");

export interface MapLecture { id: string; title: string; unit: string; cleared: boolean; due: number }
export type MapAction = { kind: "dungeon" | "region"; id: string } | { kind: "cram" | "journal" | "help" };

/** World map: one region per unit, lectures in course order. */
export function worldMap(units: { unit: string; lectures: MapLecture[]; bossBeaten: boolean }[], dueTotal: number) {
  return panel<MapAction>((p, done) => {
    p.classList.add("journal");
    p.append(h("div", "header", "World map"));
    p.append(h("div", "text dim", `${dueTotal} question(s) due for review today.`));
    p.append(h("div", "text dim", `Tip: ${TIPS[Math.floor(Math.random() * TIPS.length)]}`));
    const top = h("div", "row");
    top.append(button("⚡ Cram sprint", () => done({ kind: "cram" })), button("📖 Journal", () => done({ kind: "journal" })), button("❓ How to play", () => done({ kind: "help" })));
    p.append(top);
    for (const u of units) {
      p.append(h("h3", "", `${u.unit.replace(/-/g, " ")}${u.bossBeaten ? " ★" : ""}`));
      const row = h("div", "row");
      for (const l of u.lectures) {
        const b = button(`${l.cleared ? "★ " : ""}<b>${l.id}</b> ${l.title}${l.due ? ` <span class="key">(${l.due} due)</span>` : ""}`, () => done({ kind: "dungeon", id: l.id }), "small");
        b.title = l.title;
        row.append(b);
      }
      const left = u.lectures.filter((l) => !l.cleared).length;
      const boss = button(left ? `☠ Region boss (clear ${left} more)` : `☠ Region boss${u.bossBeaten ? " (again)" : ""}`, () => done({ kind: "region", id: u.unit }), "small");
      if (left) boss.disabled = true;
      row.append(boss);
      p.append(row);
    }
    (p.querySelector("button") as HTMLButtonElement).focus();
  });
}

/** Pick lectures for a cram sprint. Resolves the chosen ids (empty = cancel). */
export function pickLectures(units: { unit: string; lectures: MapLecture[] }[]) {
  return panel<string[]>((p, done) => {
    p.classList.add("journal");
    p.append(h("div", "header", "Cram sprint: choose lectures"));
    p.append(h("div", "text dim", "12 questions, weakest and overdue first, plus fresh generated problems."));
    const boxes: [HTMLInputElement, string][] = [];
    for (const u of units) {
      p.append(h("h3", "", u.unit.replace(/-/g, " ")));
      const row = h("div", "row");
      for (const l of u.lectures) {
        const lab = h("label", "pick") as HTMLLabelElement, c = h("input") as HTMLInputElement;
        c.type = "checkbox";
        lab.append(c, ` ${l.id}`);
        lab.title = l.title;
        boxes.push([c, l.id]);
        row.append(lab);
      }
      p.append(row);
    }
    const row = h("div", "row");
    row.append(button("Start ⏎", () => done(boxes.filter(([c]) => c.checked).map(([, id]) => id))), button("Back", () => done([])));
    p.append(row);
  });
}

export const hud = (html: string) => { document.getElementById("hud")!.innerHTML = html; };
