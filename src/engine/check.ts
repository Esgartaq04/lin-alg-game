// Grading by properties, shared by the game and `npm run validate`. Everything is compared as floats
// with a relative tolerance: stored answers are exact strings, player input may be decimals.
import { Q, num } from "./num.ts";
import { ops } from "./linalg.ts";

export type Task = { op: string; [arg: string]: unknown };
export type Check =
  | { kind: "exact" }
  | { kind: "multiset" }
  | { kind: "scalar-multiple" }
  | { kind: "unit-multiple" }
  | { kind: "basis-of"; space: Task }
  | { kind: "orthonormal-basis-of"; space: Task }
  | { kind: "orthogonal-basis-of"; space: Task }
  | { kind: "orthogonal-diagonalization"; A: unknown }
  | { kind: "solution-set"; A: unknown; b: unknown }
  | { kind: "extends-independent"; vs: unknown }
  | { kind: "diagonalization"; A: unknown }
  | { kind: "qr"; A: unknown }
  | { kind: "svd"; A: unknown }; // answer {U, S, Vt}: U, Vt orthogonal, S same size as A, decreasing nonnegative diagonal, U S Vt = A (14-1 p. 3) // answer {Q, R}: QᵀQ = I, R upper triangular with positive diagonal, QR = A (12-1 p. 3) // answer {P, D}: P invertible, D diagonal, AP = PD (10-1 p. 6) // answer: one vector that keeps vs independent (8-1 pp. 6–8) // answer {p, dirs}: x = p + s·dirs[0] + t·dirs[1] + ...
export type Given = Record<string, unknown>;

/** Player answers within 1e-3 (relative) count; stored answers are validated at STRICT. */
export const PLAYER_TOL = 1e-3;
export const STRICT = 1e-9;

/** Replace "$name" strings with given[name], recursively. */
export function resolve(x: unknown, given: Given = {}): any {
  if (typeof x === "string" && x.startsWith("$")) {
    if (!(x.slice(1) in given)) throw new Error(`unknown reference ${x}`);
    return given[x.slice(1)];
  }
  if (Array.isArray(x)) return x.map((y) => resolve(y, given));
  if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, resolve(v, given)]));
  return x;
}

export function runTask(t: Task, given: Given = {}): unknown {
  const f = ops[t.op];
  if (!f) throw new Error(`unknown op "${t.op}"`);
  return f(resolve(t, given));
}

type F = number | string | F[] | { [k: string]: F };
const isObj = (x: unknown): x is Record<string, F> => !!x && typeof x === "object" && !Array.isArray(x);
const toF = (x: unknown): any =>
  Array.isArray(x) ? x.map(toF)
    : x && typeof x === "object" && !(x instanceof Q) ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, toF(v)]))
    : typeof x === "string" && !/^[\d\s.+\-*/()√]|sqrt/.test(x) ? x // a word answer like "infinite"
    : num(x as string | number | Q);
const close = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
const same = (a: F, b: F, tol: number): boolean =>
  Array.isArray(a) && Array.isArray(b) ? a.length === b.length && a.every((x, i) => same(x, b[i], tol))
    : isObj(a) && isObj(b) ? Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((k) => k in b && same((a as any)[k], (b as any)[k], tol))
    : typeof a === "string" || typeof b === "string" ? a === b
    : typeof a === "number" && typeof b === "number" && close(a, b, tol);

const fdot = (u: number[], v: number[]) => u.reduce((s, x, i) => s + x * v[i], 0);
const norm = (v: number[]) => Math.sqrt(fdot(v, v));
/** Orthonormal basis of span(vs); null if vs is (numerically) dependent. */
function orth(vs: number[][], tol: number): number[][] | null {
  const out: number[][] = [];
  for (const v of vs) {
    let w = v;
    for (const q of out) { const c = fdot(w, q); w = w.map((x, i) => x - c * q[i]); }
    if (norm(w) <= tol * Math.max(1, norm(v))) return null;
    out.push(w.map((x) => x / norm(w)));
  }
  return out;
}
const inSpan = (v: number[], Qb: number[][], tol: number) => {
  let w = v;
  for (const q of Qb) { const c = fdot(w, q); w = w.map((x, i) => x - c * q[i]); }
  return norm(w) <= tol * Math.max(1, norm(v));
};
const T = (A: number[][]) => A[0].map((_, j) => A.map((r) => r[j]));
const mm = (A: number[][], B: number[][]) => A.map((r) => B[0].map((_, j) => r.reduce((s, x, k) => s + x * B[k][j], 0)));
const isId = (A: number[][], tol: number) => same(A, A.map((r, i) => r.map((_, j) => (i === j ? 1 : 0))), tol);

function basisOf(vs: number[][], space: number[][], tol: number): boolean {
  const S = orth(space, STRICT);
  return !!S && vs.length === space.length && vs.every((v) => v.length === space[0].length && inSpan(v, S, tol)) && !!orth(vs, tol);
}

/**
 * Is `answer` right? `expected` is the task result (omit for checks that carry their own reference).
 * mc/tf compare to the stored index/boolean; everything else goes through `check` (default exact).
 */
export function grade(q: { type: string; check?: Check; answer: unknown }, answer: unknown, expected: unknown, given: Given = {}, tol = PLAYER_TOL): boolean {
  if (q.type === "mc" && expected === undefined) return answer === q.answer;
  if (q.type === "tf") return answer === (expected ?? q.answer);
  const check = q.check ?? { kind: q.type === "multiset" ? "multiset" : "exact" };
  try {
    const a = toF(answer);
    switch (check.kind) {
      case "exact": return same(a, toF(expected ?? q.answer), tol);
      case "multiset": {
        const s = (x: number[]) => [...x].sort((p, r) => p - r);
        return same(s(a), s(toF(expected ?? q.answer)), tol);
      }
      case "scalar-multiple":
      case "unit-multiple": {
        const e = toF(expected ?? q.answer) as number[];
        if (a.length !== e.length || norm(a) <= tol) return false;
        return inSpan(a, [e.map((x) => x / norm(e))], tol) && (check.kind === "scalar-multiple" || close(norm(a), 1, tol));
      }
      case "basis-of":
      case "orthogonal-basis-of":
      case "orthonormal-basis-of": {
        const space = toF(runTask(check.space, given)) as number[][], G = mm(a, T(a));
        const orthogonal = G.every((r, i) => r.every((x, j) => i === j || Math.abs(x) <= tol * Math.sqrt(G[i][i] * G[j][j])));
        return basisOf(a, space, tol) && (check.kind === "basis-of" || (check.kind === "orthogonal-basis-of" ? orthogonal : isId(G, tol)));
      }
      case "extends-independent": {
        const vs = toF(resolve(check.vs, given)) as number[][];
        return a.length === vs[0].length && !!orth([...vs, a], tol);
      }
      case "solution-set": {
        const { p, dirs } = a as { p: number[]; dirs: number[][] };
        const A = toF(resolve(check.A, given)) as number[][], b = toF(resolve(check.b, given)) as number[];
        const N = toF(runTask({ op: "nullspace", A: resolve(check.A, given) })) as number[][];
        const Ax = (x: number[]) => A.map((r) => fdot(r, x));
        return p.length === A[0].length && same(Ax(p), b, tol) && (N.length ? basisOf(dirs, N, tol) : dirs.length === 0);
      }
      case "svd": {
        const { U, S, Vt } = a as { U: number[][]; S: number[][]; Vt: number[][] };
        const A = toF(resolve(check.A, given)) as number[][], m = A.length, n = A[0].length;
        const shape = U.length === m && U.every((r) => r.length === m) && Vt.length === n && Vt.every((r) => r.length === n) && S.length === m && S.every((r) => r.length === n);
        if (!shape) return false;
        const d = S.map((r, i) => r[i] ?? 0).slice(0, Math.min(m, n));
        const sigmaOk = S.every((r, i) => r.every((x, j) => i === j || close(x, 0, tol))) && d.every((x, i) => x >= -tol && (i === 0 || x <= d[i - 1] + tol));
        return sigmaOk && isId(mm(T(U), U), tol) && isId(mm(Vt, T(Vt)), tol) && same(mm(mm(U, S), Vt), A, tol);
      }
      case "qr": {
        const { Q, R } = a as { Q: number[][]; R: number[][] };
        const A = toF(resolve(check.A, given)) as number[][], n = A[0].length;
        const upper = R.length === n && R.every((r, i) => r.length === n && r[i] > tol && r.every((x, j) => j >= i || close(x, 0, tol)));
        return upper && Q.length === A.length && Q.every((r) => r.length === n) && isId(mm(T(Q), Q), tol) && same(mm(Q, R), A, tol);
      }
      case "diagonalization": {
        const { P, D } = a as { P: number[][]; D: number[][] };
        const A = toF(resolve(check.A, given)) as number[][];
        const diag = D.length === A.length && D.every((r, i) => r.length === D.length && r.every((x, j) => i === j || close(x, 0, tol)));
        return diag && P.length === A.length && P.every((r) => r.length === A.length) && !!orth(T(P), tol) && same(mm(A, P), mm(P, D), tol);
      }
      case "orthogonal-diagonalization": {
        const { P, D } = a as { P: number[][]; D: number[][] };
        const A = toF(resolve(check.A, given)) as number[][];
        const diag = D.every((r, i) => r.length === D.length && r.every((x, j) => i === j || close(x, 0, tol)));
        return P.length === A.length && D.length === A.length && diag && isId(mm(T(P), P), tol) && same(mm(mm(P, D), T(P)), A, tol);
      }
    }
  } catch {
    return false; // unreadable or wrongly shaped input is just wrong
  }
}
