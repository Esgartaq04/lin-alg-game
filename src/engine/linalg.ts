// Exact linear algebra on small rational matrices, and the task ops `npm run validate` recomputes.
import { Q, num } from "./num.ts";

export type Vec = Q[];
export type Mat = Q[][];
type In = Q | string | number;

export const vec = (v: In[]): Vec => v.map(Q.of);
export const mat = (A: In[][]): Mat => A.map(vec);
const Z = new Q(0), ONE = new Q(1);

export const eye = (n: number): Mat => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? ONE : Z)));
export const transpose = (A: Mat): Mat => A[0].map((_, j) => A.map((r) => r[j]));
export const matmul = (A: Mat, B: Mat): Mat => A.map((r) => B[0].map((_, j) => r.reduce((s, x, k) => s.add(x.mul(B[k][j])), Z)));
export const dot = (u: Vec, v: Vec): Q => u.reduce((s, x, i) => s.add(x.mul(v[i])), Z);
export const scale = (c: Q, v: Vec): Vec => v.map((x) => c.mul(x));
export const minus = (u: Vec, v: Vec): Vec => u.map((x, i) => x.sub(v[i]));
export const isSymmetric = (A: Mat): boolean => A.every((r, i) => r.length === A.length && r.every((x, j) => x.eq(A[j][i])));

export function rref(A: Mat): { R: Mat; pivots: number[] } {
  const R = A.map((r) => [...r]), pivots: number[] = [];
  let row = 0;
  for (let c = 0; c < R[0].length && row < R.length; c++) {
    const p = R.findIndex((r, i) => i >= row && !r[c].isZero());
    if (p < 0) continue;
    [R[row], R[p]] = [R[p], R[row]];
    const inv = ONE.div(R[row][c]);
    R[row] = R[row].map((x) => x.mul(inv));
    for (let i = 0; i < R.length; i++) if (i !== row && !R[i][c].isZero()) R[i] = minus(R[i], scale(R[i][c], R[row]));
    pivots.push(c);
    row++;
  }
  return { R, pivots };
}

/** Null space basis in the notes' parametric-vector-form style: one vector per free variable, that variable = 1. */
export function nullspace(A: Mat): Vec[] {
  const { R, pivots } = rref(A), n = A[0].length;
  return [...Array(n).keys()].filter((c) => !pivots.includes(c)).map((f) => {
    const v = Array<Q>(n).fill(Z);
    v[f] = ONE;
    pivots.forEach((p, i) => (v[p] = R[i][f].neg()));
    return v;
  });
}

/** Coefficients of det(xI - A), lowest degree first (Faddeev–LeVerrier). */
export function charpoly(A: Mat): Q[] {
  const n = A.length, c = Array<Q>(n + 1).fill(Z);
  c[n] = ONE;
  let M: Mat = A.map((r) => r.map(() => Z));
  for (let k = 1; k <= n; k++) {
    M = matmul(A, M).map((r, i) => r.map((x, j) => (i === j ? x.add(c[n - k + 1]) : x)));
    const tr = matmul(A, M).reduce((s, r, i) => s.add(r[i]), Z);
    c[n - k] = tr.div(new Q(-k));
  }
  return c;
}

const horner = (p: Q[], x: Q) => p.reduceRight((s, a) => s.mul(x).add(a), Z);
const divisors = (m: number) => { m = Math.abs(m); const d: number[] = []; for (let i = 1; i <= m; i++) if (m % i === 0) d.push(i); return d; };

/** Eigenvalues with multiplicity, ascending.
 * shortcut: rational eigenvalues only (rational root theorem); add the quadratic formula when a lecture needs irrational ones. */
export function eigenvalues(A: Mat): Q[] {
  let p = charpoly(A);
  const roots: Q[] = [];
  outer: while (p.length > 1) {
    if (p[0].isZero()) { roots.push(Z); p = p.slice(1); continue; }
    const L = p.reduce((l, a) => (l * a.d) / gcdInt(l, a.d), 1);
    const ints = p.map((a) => a.mul(new Q(L)).n);
    for (const a of divisors(ints[0])) for (const b of divisors(ints[ints.length - 1])) for (const s of [1, -1]) {
      const r = new Q(s * a, b);
      if (horner(p, r).isZero()) {
        roots.push(r);
        // synthetic division by (x - r)
        const q: Q[] = Array(p.length - 1);
        let carry = Z;
        for (let i = p.length - 1; i >= 1; i--) { carry = carry.mul(r).add(p[i]); q[i - 1] = carry; }
        p = q;
        continue outer;
      }
    }
    throw new Error(`eigenvalues: characteristic polynomial has non-rational roots`);
  }
  return roots.sort((x, y) => x.toNumber() - y.toNumber());
}
const gcdInt = (a: number, b: number): number => (b ? gcdInt(b, a % b) : Math.abs(a));

export const eigenspace = (A: Mat, l: Q): Vec[] => nullspace(A.map((r, i) => r.map((x, j) => (i === j ? x.sub(l) : x))));

/** One Gram–Schmidt step: v minus its projections onto the (mutually orthogonal) vectors in `from`. */
export const perp = (v: Vec, from: Vec[]): Vec => from.reduce((w, u) => minus(w, scale(dot(v, u).div(dot(u, u)), u)), v);

export const normalize = (v: In[]): number[] => {
  const f = v.map(num), n = Math.hypot(...f);
  return f.map((x) => x / n);
};

/** Task ops: `{ "op": name, ...args }` in question JSON. Args arrive as strings/arrays (already `$`-resolved). */
export const ops: Record<string, (a: any) => unknown> = {
  "is-symmetric": ({ A }) => A.length > 0 && A.every((r: unknown[]) => r.length === A.length) && isSymmetric(mat(A)),
  transpose: ({ A }) => transpose(mat(A)),
  matmul: ({ A, B }) => matmul(mat(A), mat(B)),
  dot: ({ u, v }) => dot(vec(u), vec(v)),
  "proj-coeff": ({ v, onto }) => dot(vec(v), vec(onto)).div(dot(vec(onto), vec(onto))),
  perp: ({ v, from }) => perp(vec(v), from.map(vec)),
  normalize: ({ v }) => normalize(v),
  charpoly: ({ A }) => charpoly(mat(A)),
  eigenvalues: ({ A }) => eigenvalues(mat(A)),
  eigenspace: ({ A, lambda }) => eigenspace(mat(A), Q.of(lambda)),
  nullspace: ({ A }) => nullspace(mat(A)),
};
