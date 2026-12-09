// All art is drawn here, in code: each sprite is a 16×16 grid of palette letters ("." = transparent).
import type Phaser from "phaser";

const SPRITES: Record<string, { pal: Record<string, string>; rows: string[] }> = {
  floor: {
    pal: { a: "#2a2440", b: "#312a4a", c: "#3a3256" },
    rows: [
      "aaaaaaaaaaaaaaab", "abbbbbbbabbbbbbb", "abbbbbbbabbbbbbb", "abbbcbbbabbbbbbb",
      "abbbbbbbabbbbbcb", "abbbbbbbabbbbbbb", "abbbbbbbabbbbbbb", "aaaaaaaaaaaaaaaa",
      "bbbbabbbbbbbabbb", "bbbbabbbbcbbabbb", "bbbbabbbbbbbabbb", "bcbbabbbbbbbabbb",
      "bbbbabbbbbbbabbb", "bbbbabbbbbbbabbb", "bbbbabbbbbbbabbb", "aaaaaaaaaaaaaaaa",
    ],
  },
  wall: {
    pal: { d: "#120e1f", m: "#5b4f7d", l: "#7a6ca3", s: "#3d3459" },
    rows: [
      "dddddddddddddddd", "dlllllldlllllllm", "dlmmmmmsdlmmmmms", "dlmmmmmsdlmmmmms",
      "dsssssssdsssssss", "dddddddddddddddd", "lllldllllllldlll", "mmmsdlmmmmmsdlmm",
      "mmmsdlmmmmmsdlmm", "sssdssssssssdsss", "dddddddddddddddd", "dlllllldlllllllm",
      "dlmmmmmsdlmmmmms", "dlmmmmmsdlmmmmms", "dsssssssdsssssss", "dddddddddddddddd",
    ],
  },
  door: {
    pal: { d: "#120e1f", g: "#c9a227", y: "#f2d16b", b: "#3a2a12" },
    rows: [
      "dddddddddddddddd", "dbgbbgbbgbbgbbgd", "dbybbybbybbybbyd", "dbgbbgbbgbbgbbgd",
      "dbgbbgbbgbbgbbgd", "dggggggggggggggd", "dbgbbgbbgbbgbbgd", "dbgbbgbbgbbgbbgd",
      "dbgbbgbbgbbgbbgd", "dbgbbgbbgbbgbbgd", "dggggggggggggggd", "dbgbbgbbgbbgbbgd",
      "dbgbbgbbgbbgbbgd", "dbybbybbybbybbyd", "dbgbbgbbgbbgbbgd", "dddddddddddddddd",
    ],
  },
  hero: {
    pal: { h: "#6b4bd6", H: "#9b7cf0", y: "#f2d16b", k: "#f0c39a", e: "#1a1226", r: "#2f6fd6", R: "#5a95f0", b: "#6b3f1f" },
    rows: [
      ".......hy.......", "......hhh.......", ".....hHhhh......", "....hHhhhhh.....",
      "...hhhhhhhhhh...", "......kkkk......", ".....kekkek.....", "......kkkk......",
      ".....rRrrrr.....", "....rRrrrrrr....", "...k.rRrrrr.k...", ".....rRrrrr.....",
      "....rRrrrrrrr...", "....rrrrrrrrr...", ".....bb...bb....", "................",
    ],
  },
  slime: {
    pal: { o: "#1a1226", g: "#d8d8d8", G: "#ffffff", s: "#a8a8a8", e: "#1a1226" },
    rows: [
      "................", "................", "................", "................",
      "......oooo......", "....oogGGgoo....", "...ogGGggggso...", "..ogGgggggggso..",
      "..ogg[eg]eggso..", "..ogg[eg]eggso..", ".oggggggggggsso.", ".ogggggggggssso.",
      ".osgggggggsssso.", "..ossssssssso...", "...oooooooooo...", "................",
    ].map((r) => r.replace(/\[/g, "o").replace(/\]/g, "g")),
  },
  boss: {
    pal: { o: "#1a1226", r: "#c43a3a", R: "#e86a6a", d: "#7a1f2b", y: "#f2d16b", w: "#ffffff" },
    rows: [
      "..y..y....y..y..", "..yy.yy..yy.yy..", "...yyyyyyyyyy...", "...oooooooooo...",
      "..orRRrrrrrrrdo.", ".orRrrrrrrrrrrdo", ".orrwwrrrrwwrrdo", ".orrwoorrrwoorrd",
      ".orrrrrrrrrrrrdo", ".orrroooooorrrdo", ".orrrowwwworrrdo", ".orrrrrrrrrrrrdo",
      "..ordddddddddo..", "..oddd.oo.dddo..", "...ooo....ooo...", "................",
    ],
  },
  altar: {
    pal: { o: "#1a1226", s: "#8a8aa8", S: "#c0c0d8", c: "#62e0d8" },
    rows: [
      "................", "................", ".......cc.......", "......cccc......",
      ".......cc.......", "................", "....oooooooo....", "...oSSSSSSSSo...",
      "...osssssssso...", "....osssssso....", ".....osssso.....", ".....osssso.....",
      "....oSSSSSSo....", "...osssssssso...", "...oooooooooo...", "................",
    ],
  },
};

export function makeTextures(scene: Phaser.Scene) {
  for (const [key, { pal, rows }] of Object.entries(SPRITES)) {
    const c = scene.textures.createCanvas(key, 16, 16)!;
    const ctx = c.getContext();
    rows.forEach((row, y) => [...row].forEach((ch, x) => {
      if (pal[ch]) { ctx.fillStyle = pal[ch]; ctx.fillRect(x, y, 1, 1); }
    }));
    c.refresh();
  }
}
