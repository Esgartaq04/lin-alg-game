// One lecture = one dungeon. Walk with arrows/WASD; bumping a monster starts an encounter (2 right answers beat it);
// beating every monster opens the boss door; the boss is the lecture's multistep problem.
import Phaser from "phaser";
import type { Question, QuestionFile } from "../engine/types.ts";
import { generators } from "../engine/generators.ts";
import { makeTextures } from "./art.ts";
import { persist, pick, record, type Save } from "./progress.ts";
import { ask, choose, hud, journal, say } from "./ui.ts";
import type { CodexEntry } from "./render.ts";

// shortcut: every lecture uses this layout; give lectures their own maps when there's more than one dungeon to walk.
const MAP = [
  "##########################",
  "#@....#.........#........#",
  "#.....#...m.....#....m...#",
  "#..........##.......##...#",
  "#.....#....##...#...##...#",
  "###.###.........#........#",
  "#.....#####.##############",
  "#..m..#...........#......#",
  "#.....#..m.....m..D...B..#",
  "#.................#......#",
  "##########################",
];
const T = 16, HITS = 2, BOSS_PASS = 0.6;
const TINTS = [0x7ee07e, 0x62b8f0, 0xf0a05a, 0xd77ef0, 0xf0e05a, 0x5af0c8];
const NAMES = ["Transpose Slime", "Eigen Blob", "Orthogonal Ooze", "Gram–Schmidt Gloop", "Unit Jelly", "Diagonal Drip"];

export interface Lecture { id: string; title: string; topics: string[]; file: QuestionFile; codex: CodexEntry[] }
export interface World {
  lecture: Lecture;
  save: Save;
  mistakeInfo: Map<string, { name: string; description: string; source: { lecture: string; page: number } }>;
  codexFor: (cleared: string[]) => CodexEntry[][];
}

export class Dungeon extends Phaser.Scene {
  w!: World;
  hero!: Phaser.GameObjects.Image;
  pos = { x: 0, y: 0 };
  busy = false;
  monsters = new Map<string, Phaser.GameObjects.Image>();
  door?: Phaser.GameObjects.Image;
  boss?: Phaser.GameObjects.Image;
  keys!: Record<string, Phaser.Input.Keyboard.Key>;

  constructor() { super("dungeon"); }
  init(w: World) { this.w = w; }

  create() {
    makeTextures(this);
    const { lecture, save } = this.w, beaten = (save.defeated[lecture.id] ??= []);
    let n = 0, door = { x: 0, y: 0 };
    MAP.forEach((row, y) => [...row].forEach((ch, x) => {
      this.add.image(x * T, y * T, ch === "#" ? "wall" : "floor").setOrigin(0);
      const id = `${x},${y}`;
      if (ch === "@") this.pos = { x, y };
      if (ch === "m") {
        const i = n++;
        if (!beaten.includes(id)) this.monsters.set(id, this.add.image(x * T, y * T, "slime").setOrigin(0).setTint(TINTS[i % TINTS.length]).setName(NAMES[i % NAMES.length]));
      }
      if (ch === "D") door = { x, y };
      if (ch === "B") this.boss = this.add.image(x * T, y * T, this.cleared() ? "altar" : "boss").setOrigin(0);
    }));
    if (this.monsters.size) this.door = this.add.image(door.x * T, door.y * T, "door").setOrigin(0);
    this.hero = this.add.image(this.pos.x * T, this.pos.y * T, "hero").setOrigin(0);
    this.monsters.forEach((m) => this.tweens.add({ targets: m, y: m.y - 2, duration: 500 + Math.random() * 300, yoyo: true, repeat: -1 }));
    // enableCapture false: let typing in the answer boxes through
    this.keys = this.input.keyboard!.addKeys("UP,DOWN,LEFT,RIGHT,W,A,S,D,J", false) as any;
    this.keys.J.on("down", () => this.openJournal());
    this.updateHud();
    if (!save.tick) void this.run(() => say(`<b>${lecture.id}: ${lecture.title}</b><br><br>Beat the monsters (${HITS} right answers each) to open the boss door. Missed questions come back later until you get them right twice.<br><br>Move: arrows/WASD · Journal: J`, "Start"));
  }

  cleared() { return this.w.save.cleared.includes(this.w.lecture.id); }
  pool() { return this.w.lecture.file.questions.filter((q) => q.type !== "multistep"); }

  updateHud() {
    const { lecture, save } = this.w, total = MAP.join("").split("m").length - 1;
    hud(`<b>${lecture.id}</b> ${lecture.title} · Monsters ${total - this.monsters.size}/${total} · Review queue ${Object.keys(save.review).length}${this.cleared() ? " · ★ Cleared" : ""} · <span class="dim">J: journal</span>`);
  }

  /** Run a UI flow with movement paused, then save. */
  async run(flow: () => Promise<unknown>) {
    this.busy = true;
    try { await flow(); } finally {
      persist(this.w.save);
      this.updateHud();
      this.busy = false;
    }
  }

  update() {
    // held keys walk; JustDown catches taps shorter than a frame. Read every flag each frame so none go stale.
    const on = Object.fromEntries(Object.entries(this.keys).map(([n, k]) => [n, Phaser.Input.Keyboard.JustDown(k) || k.isDown]));
    if (this.busy) return;
    const dx = on.LEFT || on.A ? -1 : on.RIGHT || on.D ? 1 : 0;
    const dy = dx ? 0 : on.UP || on.W ? -1 : on.DOWN || on.S ? 1 : 0;
    if (dx || dy) this.step(this.pos.x + dx, this.pos.y + dy);
  }

  step(x: number, y: number) {
    const ch = MAP[y][x], id = `${x},${y}`;
    if (ch === "#" || (ch === "D" && this.door)) {
      if (ch === "D") void this.run(() => say("The door is sealed. Defeat every monster on this floor first."));
      return;
    }
    const m = this.monsters.get(id);
    if (m) return void this.run(() => this.encounter(id, m));
    if (ch === "B") return void this.run(() => this.bossFight());
    this.busy = true;
    this.pos = { x, y };
    this.tweens.add({ targets: this.hero, x: x * T, y: y * T, duration: 110, onComplete: () => (this.busy = false) });
  }

  async answer(q: Question, header: string) {
    const r = await ask(q, { header, lecture: this.w.lecture.id, given: q.given });
    record(this.w.save, q, r.ok, r.mistakes);
    return r.ok;
  }

  async encounter(id: string, m: Phaser.GameObjects.Image) {
    let hits = 0;
    while (hits < HITS) {
      const ok = await this.answer(pick(this.w.save, this.pool()), `⚔ ${m.name} · ${"♥".repeat(HITS - hits)}`);
      if (ok) hits++;
      persist(this.w.save);
    }
    this.monsters.delete(id);
    this.w.save.defeated[this.w.lecture.id].push(id);
    this.tweens.add({ targets: m, alpha: 0, scale: 1.6, duration: 300, onComplete: () => m.destroy() });
    if (!this.monsters.size && this.door) {
      const d = this.door;
      this.door = undefined;
      this.tweens.add({ targets: d, alpha: 0, duration: 400, onComplete: () => d.destroy() });
      await say(`${m.name} is defeated! You hear a heavy door grind open somewhere...`);
    } else await say(`${m.name} is defeated!`);
  }

  /** Multistep boss: each step is graded on its own; beat it by getting enough steps right, otherwise it returns with a fresh generated problem. */
  async bossFight() {
    const { lecture, save } = this.w;
    if (this.cleared()) {
      const i = await choose("The altar hums. Practice a boss problem again?", ["Practice", "Leave"]);
      if (i === 0) await this.fight(this.generated(), "Practice altar");
      return;
    }
    let q = this.bossQuestion();
    const name = lecture.file.boss_name ?? "Dungeon Guardian";
    await say(`<b>The ${name}</b> rises! It attacks in phases: one per step of the procedure. Each right step lands a hit; a missed step shows you the right answer and the fight goes on.`, "Fight");
    for (;;) {
      if (await this.fight(q, `☠ ${name}`)) break;
      await say(`The ${name} staggers but recovers${this.gens().length ? ", and reshapes itself into a new problem" : ""}. Try again!`);
      q = this.generated();
    }
    save.cleared.push(lecture.id);
    this.boss?.setTexture("altar");
    await say(`<b>Dungeon cleared!</b> The ${lecture.id} pages of the codex are unlocked (J). The altar here gives boss problems for practice.`);
  }

  bossQuestion() { return this.w.lecture.file.questions.find((x) => x.id === this.w.lecture.file.boss)!; }
  gens() { return (this.w.lecture.file.generators ?? []).filter((g) => g.difficulty === 3); }

  /** A fresh generated boss problem, or the lecture's own boss again if it has no difficulty-3 generator. */
  generated(): Question {
    const g = this.gens();
    if (!g.length) return this.bossQuestion();
    const ref = g[Math.floor(Math.random() * g.length)];
    return generators[ref.id](Math.floor(Math.random() * 1e9), { ...ref.params, lecture: this.w.lecture.id });
  }

  async fight(q: Question, name: string): Promise<boolean> {
    const steps = q.steps!;
    let right = 0;
    for (const [i, s] of steps.entries()) {
      const r = await ask(s, { header: `${name} · phase ${i + 1}/${steps.length} · hits ${right}`, context: q.prompt, given: q.given, lecture: q.lecture });
      record(this.w.save, { id: `${q.id}#${i}`, topic: q.topic }, r.ok, r.mistakes, false);
      if (r.ok) right++;
      persist(this.w.save);
    }
    const won = right >= Math.ceil(BOSS_PASS * steps.length);
    await say(`${right}/${steps.length} phases right. ${won ? "Victory!" : `You needed ${Math.ceil(BOSS_PASS * steps.length)}.`}`);
    return won;
  }

  async openJournal() {
    if (this.busy) return;
    const { save, lecture, mistakeInfo, codexFor } = this.w;
    const top = Object.entries(save.mistakes).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, n]) => {
      const m = mistakeInfo.get(id);
      return [m?.name ?? id, m?.description ?? "", m ? `${m.source.lecture}, p.${m.source.page}` : "", n] as [string, string, string, number];
    });
    await this.run(() => journal({ topics: lecture.topics, mastery: save.mastery, mistakes: top, review: Object.keys(save.review).length, codex: codexFor(save.cleared), locked: !save.cleared.length }));
  }
}
