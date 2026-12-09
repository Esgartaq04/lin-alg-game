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

const aug = (A: Mat, b: Vec): Mat => A.map((r, i) => [...r, b[i]]);
/** "none" | "one" | "infinite" (1-1 p.9). */
export function classify(A: Mat, b: Vec): "none" | "one" | "infinite" {
  const { pivots } = rref(aug(A, b)), n = A[0].length;
  return pivots.includes(n) ? "none" : pivots.length === n ? "one" : "infinite";
}
/** The unique solution of Ax = b; throws if there isn't exactly one. */
export function solve(A: Mat, b: Vec): Vec {
  const kind = classify(A, b);
  if (kind !== "one") throw new Error(`solve: system has ${kind} solutions`);
  const { R } = rref(aug(A, b)), n = A[0].length;
  return R.slice(0, n).map((r) => r[n]);
}
/** Apply elementary row operations in order (1-based rows): ["swap",i,j], ["scale",i,c], ["add",i,j,c] meaning Ri -> Ri + c·Rj. */
export function rowOps(M: Mat, list: [string, number, ...unknown[]][]): Mat {
  const R = M.map((r) => [...r]);
  for (const [kind, i, a, b] of list) {
    if (kind === "swap") [R[i - 1], R[(a as number) - 1]] = [R[(a as number) - 1], R[i - 1]];
    else if (kind === "scale") { if (Q.of(a as string).isZero()) throw new Error("scale by 0 is not a row operation"); R[i - 1] = scale(Q.of(a as string), R[i - 1]); }
    else if (kind === "add") R[i - 1] = minus(R[i - 1], scale(Q.of(b as string).neg(), R[(a as number) - 1]));
    else throw new Error(`unknown row op ${kind}`);
  }
  return R;
}
/** "rref" | "echelon" | "none" (1-2 pp. 6–7). */
export function form(A: Mat): "rref" | "echelon" | "none" {
  const lead = A.map((r) => r.findIndex((x) => !x.isZero())); // -1 for a zero row
  const echelon = lead.every((l, i) => i === 0 || (l === -1 ? true : lead[i - 1] !== -1 && l > lead[i - 1]))
    && lead.every((l, i) => l !== -1 || lead.slice(i).every((m) => m === -1));
  if (!echelon) return "none";
  const reduced = lead.every((l, i) => l === -1 || (A[i][l].eq(ONE) && A.every((r, k) => k === i || r[l].isZero())));
  return reduced ? "rref" : "echelon";
}
export const rank = (A: Mat) => rref(A).pivots.length;
export const pivotCols = (A: Mat) => rref(A).pivots.map((c) => c + 1);
/** Rows [1 x x^2 ... x^(n-1) | y] for the points (3-1 p. 8). */
export const interpAug = (pts: Q[][]): Mat => pts.map(([x, y]) => [...pts.map((_, k) => pts.slice(0, k).reduce((p) => p.mul(x), ONE)), y]);
/** Coefficients a0..a(n-1) of the interpolating polynomial. */
export const interpolate = (pts: Q[][]) => { const M = interpAug(pts); return solve(M.map((r) => r.slice(0, -1)), M.map((r) => r.at(-1)!)); };
/** Smallest positive integer solution of a homogeneous system with one free variable (balancing, 3-1 p. 15). */
export function balance(A: Mat): number[] {
  const N = nullspace(A);
  if (N.length !== 1) throw new Error(`balance: ${N.length} free variables`);
  const L = N[0].reduce((l, x) => (l * x.d) / gcdInt(l, x.d), 1);
  const ints = N[0].map((x) => x.mul(new Q(L)).n), g = ints.reduce((a, b) => gcdInt(a, b));
  const out = ints.map((x) => x / g * Math.sign(ints[0]));
  if (out.some((x) => x <= 0)) throw new Error("balance: no all-positive solution");
  return out;
}
/** Determinant by elimination (exact). */
export function det(A: Mat): Q {
  const R = A.map((r) => [...r]), n = R.length;
  if (R.some((r) => r.length !== n)) throw new Error("det: matrix not square");
  let d = ONE;
  for (let c = 0; c < n; c++) {
    const p = R.findIndex((r, i) => i >= c && !r[c].isZero());
    if (p < 0) return Z;
    if (p !== c) { [R[c], R[p]] = [R[p], R[c]]; d = d.neg(); }
    d = d.mul(R[c][c]);
    for (let i = c + 1; i < n; i++) if (!R[i][c].isZero()) R[i] = minus(R[i], scale(R[i][c].div(R[c][c]), R[c]));
  }
  return d;
}
/** A^{-1} by row reducing [A | I]; throws if singular. */
export function inverse(A: Mat): Mat {
  const n = A.length, { R, pivots } = rref(A.map((r, i) => [...r, ...eye(n)[i]]));
  if (A.some((r) => r.length !== n) || pivots.slice(0, n).some((p, i) => p !== i) || pivots.length < n || pivots[n - 1] !== n - 1) throw new Error("inverse: matrix is not invertible");
  return R.map((r) => r.slice(n));
}
/** A = LU with L unit lower triangular and U echelon, using only replacements Ri - c·Rj, i > j (5-2 pp. 6–11). */
export function lu(A: Mat): { L: Mat; U: Mat } {
  const m = A.length, U = A.map((r) => [...r]), L = eye(m).map((r) => [...r]);
  let row = 0;
  for (let c = 0; c < A[0].length && row < m; c++) {
    if (U[row][c].isZero()) {
      if (U.slice(row + 1).some((r) => !r[c].isZero())) throw new Error("lu: needs a row swap (no LU factorization)");
      continue;
    }
    for (let i = row + 1; i < m; i++) {
      const k = U[i][c].div(U[row][c]); // R_i -> R_i - k R_row, so L gets +k
      L[i][row] = k;
      U[i] = minus(U[i], scale(k, U[row]));
    }
    row++;
  }
  return { L, U };
}
/** "upper" | "lower" | "both" | "neither" (5-2 p. 3). */
export function triangular(A: Mat): string {
  const up = A.every((r, i) => r.every((x, j) => j >= i || x.isZero())), low = A.every((r, i) => r.every((x, j) => j <= i || x.isZero()));
  return up && low ? "both" : up ? "upper" : low ? "lower" : "neither";
}
/** Orthogonal projection of y onto span(vs) for ANY basis vs, via the normal equations (independent of the notes' orthogonal-basis formula). */
export function projOnto(y: Vec, vs: Vec[]): Vec {
  const B = transpose(vs), c = solve(matmul(vs, B), vs.map((v) => dot(v, y)));
  return B.map((r) => dot(r, c));
}
export const isSolution = (A: Mat, b: Vec, x: Vec) => A.every((r, i) => dot(r, x).eq(b[i]));

/** Task ops: `{ "op": name, ...args }` in question JSON. Args arrive as strings/arrays (already `$`-resolved). */
export const ops: Record<string, (a: any) => unknown> = {
  "is-symmetric": ({ A }) => A.length > 0 && A.every((r: unknown[]) => r.length === A.length) && isSymmetric(mat(A)),
  transpose: ({ A }) => transpose(mat(A)),
  rref: ({ A }) => rref(mat(A)).R,
  solve: ({ A, b }) => solve(mat(A), vec(b)),
  augment: ({ A, b }) => aug(mat(A), vec(b)),
  div: ({ a, b }) => Q.of(a).div(Q.of(b)),
  classify: ({ A, b }) => classify(mat(A), vec(b)),
  "is-solution": ({ A, b, x }) => isSolution(mat(A), vec(b), vec(x)),
  // row i + c·row j (1-based), e.g. elimination "replace (2) by itself plus -2 times (1)"
  "row-replace": ({ M, i, j, c }) => minus(vec(M[i - 1]), scale(Q.of(c).neg(), vec(M[j - 1]))),
  "row-ops": ({ M, ops }) => rowOps(mat(M), ops),
  form: ({ A }) => form(mat(A)),
  "pivot-cols": ({ A }) => pivotCols(mat(A)),
  rank: ({ A }) => rank(mat(A)),
  size: ({ A }) => [A.length, A[0].length],
  "in-rn": ({ v, n }) => v.length === n,
  // vectors given as a list; they become the columns of the coefficient matrix
  "in-span": ({ vs, w }) => vs[0].length === w.length && classify(transpose(mat(vs)), vec(w)) !== "none",
  // basis of the column space: the pivot columns of A itself (8-1 p. 5)
  colspace: ({ A }) => { const M = mat(A); return rref(M).pivots.map((c) => M.map((r) => r[c])); },
  "in-null": ({ A, x }) => A[0].length === x.length && matmul(mat(A), vec(x).map((v) => [v])).every((r) => r[0].isZero()),
  "in-col": ({ A, b }) => A.length === b.length && classify(mat(A), vec(b)) !== "none",
  "is-basis-rn": ({ vs }) => vs.length === vs[0].length && rank(transpose(mat(vs))) === vs.length,
  "is-independent": ({ vs }) => rank(transpose(mat(vs))) === vs.length,
  "span-coeffs": ({ vs, w }) => solve(transpose(mat(vs)), vec(w)),
  lu: ({ A }) => lu(mat(A)),
  triangular: ({ A }) => triangular(mat(A)),
  // Σ cs[k]·vs[k]
  lincomb: ({ vs, cs }) => vs.map(vec).reduce((acc: Vec, v: Vec, k: number) => acc.map((x, i) => x.add(Q.of(cs[k]).mul(v[i]))), vec(vs[0]).map(() => Z)),
  // T(b) from T(inputs[k]) = outputs[k], T linear (4-2 pp. 15–17): write b as a combination of the inputs, apply T
  "linear-extend": ({ inputs, outputs, b }) => {
    const c = solve(transpose(mat(inputs)), vec(b));
    return outputs.map(vec).reduce((acc: Vec, v: Vec, k: number) => acc.map((x, i) => x.add(c[k].mul(v[i]))), vec(outputs[0]).map(() => Z));
  },
  det: ({ A }) => det(mat(A)),
  // A_ij: delete row i and column j (1-based, 6-1 p. 5)
  minor: ({ A, i, j }) => mat(A).filter((_, r) => r !== i - 1).map((row) => row.filter((_, c) => c !== j - 1)),
  cofactor: ({ A, i, j }) => det(mat(A).filter((_, r) => r !== i - 1).map((row) => row.filter((_, c) => c !== j - 1))).mul(new Q((i + j) % 2 ? -1 : 1)),
  "cofactor-sign": ({ i, j }) => new Q((i + j) % 2 ? -1 : 1),
  inverse: ({ A }) => inverse(mat(A)),
  "is-invertible": ({ A }) => A.length === A[0].length && !det(mat(A)).isZero(),
  "interp-aug": ({ points }) => interpAug(points.map(vec)),
  vandermonde: ({ xs }) => interpAug(xs.map((x: string) => [Q.of(x), Z])).map((r) => r.slice(0, -1)),
  interpolate: ({ points }) => interpolate(points.map(vec)),
  balance: ({ A }) => balance(mat(A)),
  nullity: ({ A }) => A[0].length - rref(mat(A)).pivots.length, // number of free variables
  matmul: ({ A, B }) => matmul(mat(A), mat(B)),
  matvec: ({ A, x }) => matmul(mat(A), vec(x).map((v) => [v])).map((r) => r[0]),
  matpow: ({ A, n }) => Array.from({ length: n - 1 }).reduce<Mat>((P) => matmul(P, mat(A)), mat(A)),
  add: ({ A, B }) => mat(A).map((r, i) => r.map((x, j) => x.add(Q.of(B[i][j])))),
  scale: ({ c, A }) => mat(A).map((r) => r.map((x) => x.mul(Q.of(c)))),
  entry: ({ A, i, j }) => Q.of(A[i - 1][j - 1]),
  column: ({ A, j }) => mat(A).map((r) => r[j - 1]),
  "product-size": ({ A, B }) => { if (A[0].length !== B.length) throw new Error("product undefined"); return [A.length, B[0].length]; },
  "product-entry": ({ A, B, i, j }) => dot(vec(A[i - 1]), mat(B).map((r) => r[j - 1])),
  dot: ({ u, v }) => dot(vec(u), vec(v)),
  norm: ({ v }) => Math.sqrt(dot(vec(v), vec(v)).toNumber()),
  dist: ({ u, v }) => { const d = minus(vec(u), vec(v)); return Math.sqrt(dot(d, d).toNumber()); },
  "is-orthogonal": ({ u, v }) => dot(vec(u), vec(v)).isZero(),
  "is-orthogonal-set": ({ vs }) => vs.map(vec).every((u: Vec, i: number) => !u.every((x) => x.isZero()) && vs.map(vec).every((v: Vec, j: number) => i === j || dot(u, v).isZero())),
  "is-orthonormal-set": ({ vs }) => vs.map(vec).every((u: Vec, i: number) => vs.map(vec).every((v: Vec, j: number) => dot(u, v).eq(i === j ? ONE : Z))),
  // c_i = x·u_i / u_i·u_i (11-2 p. 5)
  fourier: ({ x, vs }) => vs.map(vec).map((u: Vec) => dot(vec(x), u).div(dot(u, u))),
  // proj_L y = (y·u / u·u) u, and the distance from y to L (11-1 pp. 17–20)
  proj: ({ y, u }) => scale(dot(vec(y), vec(u)).div(dot(vec(u), vec(u))), vec(u)),
  // least squares (12-3): normal equations AᵀAx = Aᵀb
  // square roots of the eigenvalues of AᵀA, decreasing (13-2 p. 9)
  "singular-values": ({ A }) => eigenvalues(matmul(transpose(mat(A)), mat(A))).map((l) => Math.sqrt(l.toNumber())).sort((a, b) => b - a),
  "sigma-matrix": ({ A }) => {
    const sv = eigenvalues(matmul(transpose(mat(A)), mat(A))).map((l) => Math.sqrt(l.toNumber())).sort((a, b) => b - a);
    return A.map((_: unknown, i: number) => A[0].map((_: unknown, j: number) => (i === j ? sv[i] : 0)));
  },
  // u = Av/|Av| in floats (v may contain radicals), 14-1 step 3
  "normalize-Av": ({ A, v }) => { const Av = A.map((r: string[]) => r.reduce((s, x, k) => s + num(x) * num(v[k]), 0)), l = Math.hypot(...Av); return Av.map((x: number) => x / l); },
  // c·u·vᵀ in floats (u, v may contain radicals), 14-2 p. 3
  outer: ({ c, u, v }) => u.map((x: string) => v.map((y: string) => num(c) * num(x) * num(y))),
  "is-rank-one": ({ A }) => rank(mat(A)) === 1,
  // the column of multipliers when every row is a multiple of the first (14-2 p. 5)
  "rank-one-multipliers": ({ A }) => { const M = mat(A), j = M[0].findIndex((x) => !x.isZero()); return M.map((r) => r[j].div(M[0][j])); },
  ata: ({ A }) => matmul(transpose(mat(A)), mat(A)),
  atb: ({ A, b }) => transpose(mat(A)).map((r) => dot(r, vec(b))),
  "least-squares": ({ A, b }) => solve(matmul(transpose(mat(A)), mat(A)), transpose(mat(A)).map((r) => dot(r, vec(b)))),
  "ls-error": ({ A, b }) => {
    const x = solve(matmul(transpose(mat(A)), mat(A)), transpose(mat(A)).map((r) => dot(r, vec(b)))), e = minus(vec(b), mat(A).map((r) => dot(r, x)));
    return Math.sqrt(dot(e, e).toNumber());
  },
  design: ({ points }) => points.map(([x]: string[]) => [ONE, Q.of(x)]),
  "is-consistent": ({ A, b }) => classify(mat(A), vec(b)) !== "none",
  "proj-onto": ({ y, vs }) => projOnto(vec(y), vs.map(vec)),
  "dist-to-subspace": ({ y, vs }) => { const l = minus(vec(y), projOnto(vec(y), vs.map(vec))); return Math.sqrt(dot(l, l).toNumber()); },
  "dist-to-line": ({ y, u }) => { const l = minus(vec(y), scale(dot(vec(y), vec(u)).div(dot(vec(u), vec(u))), vec(u))); return Math.sqrt(dot(l, l).toNumber()); },
  "proj-coeff": ({ v, onto }) => dot(vec(v), vec(onto)).div(dot(vec(onto), vec(onto))),
  perp: ({ v, from }) => perp(vec(v), from.map(vec)),
  normalize: ({ v }) => normalize(v),
  charpoly: ({ A }) => charpoly(mat(A)),
  eigenvalues: ({ A }) => eigenvalues(mat(A)),
  "is-markov": ({ P }) => mat(P).every((r) => r.length === P.length) && transpose(mat(P)).every((c) => c.every((x) => x.n >= 0) && c.reduce((s, x) => s.add(x), Z).eq(ONE)),
  // the probability vector in null(P - I) (10-2 pp. 12–14); throws unless that null space is a line
  "steady-state": ({ P }) => {
    const N = eigenspace(mat(P), ONE);
    if (N.length !== 1) throw new Error(`steady-state: 1-eigenspace has dimension ${N.length}`);
    const s = N[0].reduce((t, x) => t.add(x), Z);
    return N[0].map((x) => x.div(s));
  },
  "is-steady-state": ({ P, q }) => {
    const v = vec(q), Pq = matmul(mat(P), v.map((x) => [x])).map((r) => r[0]);
    return v.every((x) => x.n >= 0) && v.reduce((t, x) => t.add(x), Z).eq(ONE) && Pq.every((x, i) => x.eq(v[i]));
  },
  // n independent eigenvectors? (10-1 p. 13; rational eigenvalues only)
  "is-diagonalizable": ({ A }) => { const M = mat(A); return [...new Set(eigenvalues(M).map(String))].reduce((s, l) => s + eigenspace(M, Q.of(l)).length, 0) === M.length; },
  // Ax = λx for some λ, x ≠ 0 (9-1 p. 6); wrong sizes are simply "no"
  "is-eigenvector": ({ A, x }) => {
    if (A[0].length !== x.length || vec(x).every((v) => v.isZero())) return false;
    const Ax = matmul(mat(A), vec(x).map((v) => [v])).map((r) => r[0]), k = vec(x).findIndex((v) => !v.isZero()), l = Ax[k].div(vec(x)[k]);
    return Ax.every((y, i) => y.eq(l.mul(vec(x)[i])));
  },
  "eigenvalue-of": ({ A, x }) => { const v = vec(x), k = v.findIndex((e) => !e.isZero()); return matmul(mat(A), v.map((e) => [e]))[k][0].div(v[k]); },
  eigenspace: ({ A, lambda }) => eigenspace(mat(A), Q.of(lambda)),
  nullspace: ({ A }) => nullspace(mat(A)),
};
