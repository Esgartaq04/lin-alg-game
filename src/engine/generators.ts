// Procedural practice. Each generator: (seed, params) => a Question that `npm run validate` checks
// like a stored one, so the construction here is verified by independent recomputation.
import { Q, tex, unitStrings } from "./num.ts";
import { dot, eigenspace, perp, type Mat, type Vec } from "./linalg.ts";
import type { Question } from "./types.ts";

export function rng(seed: number) {
  let a = seed >>> 0; // mulberry32
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const texMatrix = (A: (string | Q)[][]) => `\\begin{bmatrix}${A.map((r) => r.map((x) => tex(String(x))).join("&")).join("\\\\")}\\end{bmatrix}`;
const strs = (v: Q[]) => v.map(String);

// Mutually orthogonal integer vectors whose normalized forms look like the notes' (1/3, 1/√2, 1/√5, ...).
// shortcut: 3×3 only; add 2×2/4×4 tables when a lecture's questions need them.
const BASES = [
  [[1, 2, 2], [2, 1, -2], [2, -2, 1]],
  [[2, 2, 1], [1, -2, 2], [2, -1, -2]],
  [[1, 1, 0], [1, -1, 0], [0, 0, 1]],
  [[1, 0, 1], [1, 0, -1], [0, 1, 0]],
  [[1, 1, 1], [1, -1, 0], [1, 1, -2]],
  [[1, 2, 0], [2, -1, 0], [0, 0, 1]],
];

/** Symmetric 3×3 integer A = Σ λᵢ vᵢvᵢᵀ/(vᵢ·vᵢ), as a multistep orthogonal diagonalization (13-1 procedure). */
export function orthodiag(seed: number, params: { repeated?: boolean; lecture?: string } = {}): Question {
  const r = rng(seed), pick = <T>(xs: T[]) => xs[Math.floor(r() * xs.length)];
  for (let tries = 0; tries < 2000; tries++) {
    const perm = pick([[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]);
    const signs = [0, 1, 2].map(() => pick([1, -1]));
    const vs = pick(BASES).map((v) => perm.map((p, i) => signs[i] * v[p]));
    const lam = Array.from({ length: 3 }, () => Math.floor(r() * 16) - 6);
    if (params.repeated) lam[2] = lam[1];
    if (lam[0] === lam[1] || (!params.repeated && (lam[0] === lam[2] || lam[1] === lam[2]))) continue;
    const A = [0, 1, 2].map((i) => [0, 1, 2].map((j) =>
      vs.reduce((s, v, k) => s.add(new Q(lam[k] * v[i] * v[j], v[0] ** 2 + v[1] ** 2 + v[2] ** 2)), new Q(0))));
    const flat = A.flat();
    if (flat.some((x) => x.d !== 1 || Math.abs(x.n) > 12) || A.every((row, i) => row.every((x, j) => i === j || x.isZero()))) continue;
    return build(A, lam, seed, params.lecture ?? "13-1");
  }
  throw new Error(`orthodiag: no nice matrix for seed ${seed}`);
}

function build(A: Mat, lam: number[], seed: number, lecture: string): Question {
  const Astr = A.map(strs);
  const distinct = [...new Set(lam)].sort((x, y) => x - y);
  const bases = distinct.map((l) => eigenspace(A, new Q(l)));
  const orthos = bases.map((b) => b.reduce<Vec[]>((acc, v) => [...acc, perp(v, acc)], []).map(unitStrings));
  const cols = orthos.flat(), diag = distinct.flatMap((l, i) => bases[i].map(() => l));
  const space = (l: number) => ({ op: "eigenspace", A: "$A", lambda: String(l) });
  return {
    id: `gen-orthodiag-${seed}`, lecture, topic: "orthogonal-diagonalization", difficulty: 3, type: "multistep", seed,
    prompt: `Orthogonally diagonalize $A=${texMatrix(Astr)}$.`,
    given: { A: Astr },
    answer: null,
    steps: [
      { prompt: "Step 1: the eigenvalues of $A$ (with repeats).", type: "multiset", answer: diag.map(String),
        task: { op: "eigenvalues", A: "$A" }, explanation: "Solve $\\det(A-\\lambda I)=0$. A repeated root is listed as often as it repeats.", source: { page: 6 } },
      ...distinct.map((l, i) => ({
        prompt: `Step 2: a basis for the $${l}$-eigenspace.`, type: "vectors" as const, answer: bases[i].map(strs), check: { kind: "basis-of" as const, space: space(l) },
        explanation: `Row reduce $A-(${l})I$ and write its null space in parametric vector form: one basis vector per free variable.`, source: { page: 6 } })),
      ...distinct.map((l, i) => ({
        prompt: `Step 3: an orthonormal basis for the $${l}$-eigenspace.`, type: "vectors" as const, answer: orthos[i], check: { kind: "orthonormal-basis-of" as const, space: space(l) },
        explanation: bases[i].length === 1
          ? "A non-repeated eigenvalue's eigenvector is automatically orthogonal to the others: just normalize it."
          : bases[i].every((u, a) => bases[i].every((v, b) => a >= b || dot(u, v).isZero()))
            ? "Repeated eigenvalue, but this basis happens to be orthogonal already: just normalize each vector."
            : "Repeated eigenvalue: run Gram–Schmidt on the eigenspace basis, then normalize each vector.",
        source: { page: bases[i].length === 1 ? 6 : 7 } })),
      { prompt: "Step 4: assemble $P$ and $D$ with $A=PDP^T$.", type: "matrices",
        answer: { P: [0, 1, 2].map((i) => cols.map((c) => c[i])), D: diag.map((l, i) => diag.map((_, j) => (i === j ? String(l) : "0"))) },
        check: { kind: "orthogonal-diagonalization", A: "$A" },
        explanation: "Columns of $P$ are the orthonormal eigenvectors, in the same order as their eigenvalues on the diagonal of $D$. No inverse needed: $P^{-1}=P^T$.", source: { page: 11 } },
    ],
    explanation: "Eigenvalues, eigenspace bases, orthonormal bases, then $P$ and $D$.",
    source: { page: 6 },
  };
}

export const generators: Record<string, (seed: number, params?: any) => Question> = { orthodiag };
