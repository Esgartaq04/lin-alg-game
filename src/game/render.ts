// Text → HTML: a tiny Markdown subset (bold, italics, blockquotes, line breaks) with KaTeX math; answers as TeX; codex parsing.
import katex from "katex";
import { tex } from "../engine/num.ts";
import type { Question, Step } from "../engine/types.ts";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
export const math = (t: string, display = false) => katex.renderToString(t, { throwOnError: false, displayMode: display });

export function md(s: string): string {
  return s
    .split(/(\$\$[\s\S]+?\$\$|\$[^$]+?\$)/)
    .map((part, i) => {
      if (i % 2) return part.startsWith("$$") ? math(part.slice(2, -2), true) : math(part.slice(1, -1));
      return esc(part)
        .replace(/^&gt; ?/gm, "")
        .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
        .replace(/\*(.+?)\*/g, "<i>$1</i>")
        .replace(/`([^`]+)`/g, "<code>$1</code>")
        .replace(/\n/g, "<br>");
    })
    .join("");
}

export const col = (v: string[]) => `\\begin{bmatrix}${v.map(tex).join("\\\\")}\\end{bmatrix}`;
export const grid = (A: string[][]) => `\\begin{bmatrix}${A.map((r) => r.map(tex).join("&")).join("\\\\")}\\end{bmatrix}`;
export const valueTex = (v: unknown): string => (Array.isArray(v) ? (Array.isArray(v[0]) ? grid(v as string[][]) : col(v as string[])) : tex(String(v)));

/** The canonical answer, as HTML. */
export function answerHtml(q: Question | Step): string {
  const a = q.answer as any;
  switch (q.type) {
    case "tf": return a ? "True" : "False";
    case "mc": {
      const c = (q as Question).choices![a];
      return c.text !== undefined ? md(c.text) : math(valueTex(c.value));
    }
    case "multiset": return math((a as string[]).map(tex).join(",\\ "));
    case "param": {
      const ps = ["s", "t", "u", "v", "w"];
      return math(`\\vec x=${col(a.p)}${(a.dirs as string[][]).map((d, i) => `+${ps[i]}${col(d)}`).join("")}`);
    }
    case "vectors": return math(`\\left\\{${(a as string[][]).map(col).join(",\\ ")}\\right\\}`);
    case "matrices": return math(Object.entries(a as Record<string, string[][]>).map(([k, m]) => `${k}=${grid(m)}`).join(",\\quad "));
    default: return math(valueTex(a));
  }
}

export interface CodexEntry { kind: string; slug: string; name: string; body: string; lecture: string }

/** `### <def|thm|fact|proc>:<slug> — Name (p. N)` headings and their text, up to the next heading. */
export function parseCodex(lecture: string, markdown: string): CodexEntry[] {
  const out: CodexEntry[] = [];
  for (const block of markdown.split(/^(?=#{2,3} )/m)) {
    const m = /^### (def|thm|fact|proc):(\S+) — (.*)\n([\s\S]*)$/.exec(block);
    if (m) out.push({ kind: m[1], slug: m[2], name: m[3].trim(), body: m[4].trim(), lecture });
  }
  return out;
}
