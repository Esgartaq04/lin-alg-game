import Phaser from "phaser";
import "katex/dist/katex.min.css";
import "./style.css";
import type { QuestionFile } from "./engine/types.ts";
import mistakes from "../questions/mistakes.json";
import { Dungeon, type Lecture, type World } from "./game/dungeon.ts";
import { parseCodex, type CodexEntry } from "./game/render.ts";
import { due, load, persist, prune } from "./game/progress.ts";
import { cram, regionBoss } from "./game/modes.ts";
import { howToPlay, hud, journal, pickLectures, worldMap, type MapLecture } from "./game/ui.ts";

// Content is data: every questions/<id>.json with a content/<id>.md is a dungeon.
const banks = import.meta.glob<QuestionFile>("/questions/[0-9]*.json", { eager: true, import: "default" });
const notes = import.meta.glob<string>("/content/[0-9]*.md", { eager: true, query: "?raw", import: "default" });
const order = (id: string) => id.split("-").map(Number); // lecture ids sort by (X, Y) numerically, never alphabetically
const lectures: Lecture[] = Object.values(banks).map((file) => {
  const md = notes[`/content/${file.lecture}.md`];
  return {
    id: file.lecture, file, codex: parseCodex(file.lecture, md),
    title: /^title:\s*"?(.*?)"?\s*$/m.exec(md)?.[1] ?? file.lecture,
    unit: /^unit:\s*(\S+)/m.exec(md)?.[1] ?? "other",
    topics: (/^topics:\s*\[(.*)\]/m.exec(md)?.[1] ?? "").split(",").map((t) => t.trim()),
  };
}).sort((a, b) => { const [x, y] = [order(a.id), order(b.id)]; return x[0] - y[0] || x[1] - y[1]; });
const units = [...new Set(lectures.map((l) => l.unit))]; // in course order of their first lecture
const allCodex = lectures.flatMap((l) => l.codex);
const regular = (l: Lecture) => l.file.questions.filter((q) => q.type !== "multistep");
const info = new Map(mistakes.map((m) => [m.id, m]));

const save = load();
prune(save, new Set(lectures.flatMap((l) => l.file.questions.map((q) => q.id))));
persist(save);

function codexFor(ids: string[]): CodexEntry[][] {
  const groups = new Map<string, CodexEntry[]>();
  for (const e of allCodex) if (ids.includes(e.lecture)) groups.set(`${e.kind}:${e.slug}`, [...(groups.get(`${e.kind}:${e.slug}`) ?? []), e]);
  return [...groups.values()];
}

async function openJournal(lecture?: Lecture) {
  for (;;) {
    const top = Object.entries(save.mistakes).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, n]) => {
      const m = info.get(id);
      return [m?.name ?? id, m?.description ?? "", m ? `${m.source.lecture}, p.${m.source.page}` : "", n] as [string, string, string, number];
    });
    const weakest = Object.entries(save.mastery).sort((a, b) => a[1] - b[1]).slice(0, 6);
    const r = await journal({
      title: lecture ? `${lecture.id} ${lecture.title}` : "", topics: lecture?.topics ?? [], mastery: save.mastery, weakest, mistakes: top,
      review: lecture ? due(save, regular(lecture)).length : lectures.reduce((s, l) => s + due(save, regular(l)).length, 0),
      codex: codexFor(save.study ? lectures.map((l) => l.id) : save.cleared), locked: !save.study && !save.cleared.length, study: save.study,
    });
    if (r === "close") return;
    save.study = !save.study; // toggled: redraw
    persist(save);
  }
}

const mapUnits = () => units.map((unit) => ({
  unit, bossBeaten: save.regions.includes(unit),
  lectures: lectures.filter((l) => l.unit === unit).map((l): MapLecture => ({ id: l.id, title: l.title, unit, cleared: save.cleared.includes(l.id), due: due(save, regular(l)).length })),
}));

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  width: 26 * 16,
  height: 11 * 16,
  pixelArt: true,
  backgroundColor: "#120e1f",
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_HORIZONTALLY },
  scene: [],
});
game.scene.add("dungeon", Dungeon, false);
if (import.meta.env.DEV) (window as any).game = game; // for poking at state from devtools

/** Walk a dungeon until the player presses M. */
const play = (lecture: Lecture) => new Promise<void>((exit) => {
  document.body.classList.add("in-dungeon");
  const w: World = { lecture, save, exit: () => { document.body.classList.remove("in-dungeon"); exit(); }, openJournal };
  game.scene.start("dungeon", w);
});

async function hub() {
  if (save.tick === 0) await howToPlay(); // first visit
  const start = lectures.find((l) => l.id === new URLSearchParams(location.search).get("lecture"));
  if (start) await play(start);
  for (;;) {
    const ms = mapUnits();
    hud(`<b>Linear Algebra Quest</b> · ${save.cleared.length}/${lectures.length} dungeons cleared · ${save.regions.length}/${units.length} regions`);
    const a = await worldMap(ms, ms.reduce((s, u) => s + u.lectures.reduce((t, l) => t + l.due, 0), 0));
    if (a.kind === "dungeon") await play(lectures.find((l) => l.id === a.id)!);
    else if (a.kind === "journal") await openJournal();
    else if (a.kind === "help") await howToPlay();
    else if (a.kind === "cram") {
      const ids = await pickLectures(ms);
      if (ids.length) await cram(save, lectures.filter((l) => ids.includes(l.id)).map((l) => l.file));
    } else if (a.kind === "region") {
      const ls = lectures.filter((l) => l.unit === a.id);
      await regionBoss(save, a.id, ls.map((l) => l.file), `${ls.at(-1)!.file.boss_name ?? "Guardian"} Prime`);
    }
    persist(save);
  }
}
void hub();
