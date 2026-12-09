// One lecture = one dungeon. Walk with arrows/WASD (or the on-screen pad); bumping a monster starts an encounter;
// beating every monster opens the boss door; the boss is the lecture's multistep problem. M returns to the map.
import Phaser from "phaser";
import type { Question, QuestionFile } from "../engine/types.ts";
import { generators } from "../engine/generators.ts";
import { makeTextures } from "./art.ts";
import { due, hasFresh, persist, pick, type Save } from "./progress.ts";
import { answer, BOSS_PASS, fightSteps, genStep } from "./modes.ts";
import { choose, hud, say } from "./ui.ts";
import type { CodexEntry } from "./render.ts";

// shortcut: every lecture uses this layout; give lectures their own maps if the shared one gets boring.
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
const T = 16, HITS = 2, GEN_SHARE = 0.3;
// Each region (unit) gets its own monsters, so the names match what's being tested.
const BESTIARY: Record<string, { names: string[]; tints: number[] }> = {
  "linear-systems": { names: ["Pivot Imp", "Echelon Bat", "Free-Variable Wisp", "Augmented Slime", "Back-Sub Beetle"], tints: [0x7ee07e, 0x9ad65a, 0x5ac88a] },
  "matrix-algebra": { names: ["Row-Column Crab", "Inverse Imp", "Elementary Eel", "Composite Cobra", "Triangular Toad"], tints: [0x62b8f0, 0x5a8af0, 0x7ad0e0] },
  determinants: { names: ["Cofactor Crawler", "Minor Mite", "Sign-Flip Sprite", "Vandermonde Viper", "Zero-Row Rat"], tints: [0xf0a05a, 0xe0805a, 0xf0c05a] },
  subspaces: { names: ["Span Spider", "Null Newt", "Column Kobold", "Basis Bat", "Kernel Crawler"], tints: [0xd77ef0, 0xb07ef0, 0xe07ec0] },
  eigenvalues: { names: ["Eigen Blob", "Lambda Leech", "Markov Moth", "Diagonal Drip", "Charpoly Chimera"], tints: [0xf0e05a, 0xe0f05a, 0xf0d07a] },
  orthogonality: { names: ["Orthogonal Ooze", "Projection Phantom", "Gram–Schmidt Gloop", "Unit Jelly", "Residual Rat"], tints: [0x5af0c8, 0x5ae0f0, 0x7af0b0] },
  "symmetric-svd": { names: ["Transpose Slime", "Spectral Sprite", "Singular Slug", "Rank-One Wraith", "Sigma Snake"], tints: [0xf07070, 0xf0909a, 0xe07090] },
};

export interface Lecture { id: string; title: string; unit: string; topics: string[]; file: QuestionFile; codex: CodexEntry[] }
export interface World {
  lecture: Lecture;
  save: Save;
  exit: () => void; // back to the map
  openJournal: (lecture: Lecture) => Promise<void>;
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
  init(w: World) { // the scene object is reused across dungeons: reset its state
    this.w = w;
    this.monsters = new Map();
    this.door = this.boss = undefined;
    this.busy = false;
  }

  create() {
    if (!this.textures.exists("hero")) makeTextures(this);
    const { lecture, save } = this.w, beaten = (save.defeated[lecture.id] ??= []), beasts = BESTIARY[lecture.unit] ?? BESTIARY["linear-systems"];
    let n = 0, door = { x: 0, y: 0 };
    MAP.forEach((row, y) => [...row].forEach((ch, x) => {
      this.add.image(x * T, y * T, ch === "#" ? "wall" : "floor").setOrigin(0);
      const id = `${x},${y}`;
      if (ch === "@") this.pos = { x, y };
      if (ch === "m") {
        const i = n++;
        if (!beaten.includes(id)) this.monsters.set(id, this.add.image(x * T, y * T, "slime").setOrigin(0).setTint(beasts.tints[i % beasts.tints.length]).setName(beasts.names[i % beasts.names.length]));
      }
      if (ch === "D") door = { x, y };
      if (ch === "B") this.boss = this.add.image(x * T, y * T, this.cleared() ? "altar" : "boss").setOrigin(0);
    }));
    if (this.monsters.size) this.door = this.add.image(door.x * T, door.y * T, "door").setOrigin(0);
    this.hero = this.add.image(this.pos.x * T, this.pos.y * T, "hero").setOrigin(0);
    this.monsters.forEach((m) => this.tweens.add({ targets: m, y: m.y - 2, duration: 500 + Math.random() * 300, yoyo: true, repeat: -1 }));
    // enableCapture false: let typing in the answer boxes through
    this.keys = this.input.keyboard!.addKeys("UP,DOWN,LEFT,RIGHT,W,A,S,D,J,M", false) as any;
    this.keys.J.on("down", () => this.journal());
    this.keys.M.on("down", () => this.leave());
    // on-screen pad (shown on touch screens by CSS)
    const dirs: Record<string, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    document.querySelectorAll<HTMLButtonElement>("#pad button").forEach((b) => {
      const d = dirs[b.dataset.dir!];
      b.onpointerdown = (e) => { e.preventDefault(); if (d) { if (!this.busy) this.step(this.pos.x + d[0], this.pos.y + d[1]); } else if (b.dataset.dir === "journal") this.journal(); else this.leave(); };
    });
    this.updateHud();
    if (!beaten.length && !this.pool().some((q) => save.stats[q.id])) { // first visit
      void this.run(() => say(`<b>${lecture.id}: ${lecture.title}</b><br><br>Beat the monsters (${HITS} right answers each; a miss lets them heal) to open the boss door. Missed questions come back until you get them right twice, and again on later days.<br><br>Move: arrows/WASD · Journal: J · Map: M`, "Start"));
    }
  }

  cleared() { return this.w.save.cleared.includes(this.w.lecture.id); }
  pool() { return this.w.lecture.file.questions.filter((q) => q.type !== "multistep"); }

  updateHud() {
    const { lecture, save } = this.w, total = MAP.join("").split("m").length - 1;
    hud(`<b>${lecture.id}</b> ${lecture.title} · Monsters ${total - this.monsters.size}/${total} · Due ${due(save, this.pool()).length}${this.cleared() ? " · ★ Cleared" : ""} · <span class="dim">J: journal · M: map</span>`);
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

  /** Bank questions while there are missed/due/unseen ones; otherwise (and sometimes anyway) a step of a fresh generated problem. */
  next(): Question {
    const pool = this.pool(), g = genStep(this.w.lecture.file);
    return g && (!hasFresh(this.w.save, pool) || Math.random() < GEN_SHARE) ? g : pick(this.w.save, pool);
  }

  async encounter(id: string, m: Phaser.GameObjects.Image) {
    let hits = 0;
    while (hits < HITS) {
      const ok = await answer(this.w.save, this.next(), `⚔ ${m.name} · ${"♥".repeat(HITS - hits)}`);
      // a miss lets the monster heal, so guessing doesn't pay
      hits = ok ? hits + 1 : Math.max(0, hits - 1);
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

  /** Multistep boss: beat it by getting enough steps right, otherwise it returns with a fresh generated problem. */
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
    const [right, total] = await fightSteps(this.w.save, q, name);
    const won = right >= Math.ceil(BOSS_PASS * total);
    await say(`${right}/${total} phases right. ${won ? "Victory!" : `You needed ${Math.ceil(BOSS_PASS * total)}.`}`);
    return won;
  }

  journal() { if (!this.busy) void this.run(() => this.w.openJournal(this.w.lecture)); }
  leave() { if (!this.busy) { this.busy = true; persist(this.w.save); this.scene.stop(); this.w.exit(); } }
}
