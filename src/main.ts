import Phaser from "phaser";
import "katex/dist/katex.min.css";
import "./style.css";
import type { QuestionFile } from "./engine/types.ts";
import mistakes from "../questions/mistakes.json";
import { Dungeon, type Lecture, type World } from "./game/dungeon.ts";
import { parseCodex, type CodexEntry } from "./game/render.ts";
import { load } from "./game/progress.ts";

// Content is data: every questions/<id>.json with a content/<id>.md is a dungeon.
const banks = import.meta.glob<QuestionFile>("/questions/[0-9]*.json", { eager: true, import: "default" });
const notes = import.meta.glob<string>("/content/[0-9]*.md", { eager: true, query: "?raw", import: "default" });
const lectures: Lecture[] = Object.values(banks).map((file) => {
  const md = notes[`/content/${file.lecture}.md`];
  return {
    id: file.lecture, file, codex: parseCodex(file.lecture, md),
    title: /^title:\s*"?(.*?)"?\s*$/m.exec(md)?.[1] ?? file.lecture,
    topics: (/^topics:\s*\[(.*)\]/m.exec(md)?.[1] ?? "").split(",").map((t) => t.trim()),
  };
});
const allCodex = lectures.flatMap((l) => l.codex);

// shortcut: one dungeon (?lecture=<id> or the first bank); a region map comes when there are more banks.
const want = new URLSearchParams(location.search).get("lecture");
const lecture = lectures.find((l) => l.id === want) ?? lectures[0];
const world: World = {
  lecture,
  save: load(),
  mistakeInfo: new Map(mistakes.map((m) => [m.id, m])),
  codexFor: (cleared) => {
    const groups = new Map<string, CodexEntry[]>();
    for (const e of allCodex) if (cleared.includes(e.lecture)) groups.set(`${e.kind}:${e.slug}`, [...(groups.get(`${e.kind}:${e.slug}`) ?? []), e]);
    return [...groups.values()];
  },
};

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
game.scene.add("dungeon", Dungeon, true, world);
if (import.meta.env.DEV) (window as any).game = game; // for poking at state from devtools
