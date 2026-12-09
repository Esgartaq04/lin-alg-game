// Procedural practice. Each generator: (seed, params) => a Question that `npm run validate` checks
// like a stored one, so the construction here is verified by independent recomputation.
import { Q, sqrtString, tex, unitStrings } from "./num.ts";
import { det, dot, eigenspace, eigenvalues, form, inverse, mat, nullspace, perp, rank, rref, type Mat, type Vec } from "./linalg.ts";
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

/** "ax + by = e" in TeX, dropping 1s and showing minus signs properly. */
export const equation = (coefs: number[], rhs: number | string, vars = ["x", "y", "z", "w"]) => {
  const terms = coefs.map((c, i) => [c, vars[i]] as const).filter(([c]) => c !== 0);
  const s = terms.map(([c, v], k) => `${c < 0 ? "-" : k ? "+" : ""}${Math.abs(c) === 1 ? "" : Math.abs(c)}${v}`).join(" ");
  return `${s || "0"} = ${rhs}`;
};

/** 2×2 system by elimination (1-1 pp. 10–12): eliminate x from (2), solve for y, back-substitute. */
export function elim2(seed: number, params: { lecture?: string } = {}): Question {
  const r = rng(seed), int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
  for (;;) {
    const [x, y, b, c, d] = [int(-5, 5), int(-5, 5), int(-4, 4), int(-4, 4), int(-4, 4)];
    const e1 = x + b * y, e2 = c * x + d * y, d2 = d - c * b, f2 = e2 - c * e1;
    if (!b || !c || !d2) continue;
    const src = (page: number) => ({ page, lecture: "1-1" });
    return {
      id: `gen-elim2-${seed}`, lecture: params.lecture ?? "1-1", topic: "linear-systems", difficulty: 3, type: "multistep", seed,
      prompt: `Solve by elimination: $\\quad(1)\\ ${equation([1, b], e1)},\\quad(2)\\ ${equation([c, d], e2)}$`,
      given: { M: [[1, b, e1], [c, d, e2]].map((row) => row.map(String)) }, answer: null,
      steps: [
        { prompt: `Replace (2) by itself plus $${-c}$ times (1). Enter the new (2) as [coefficient of $x$, coefficient of $y$, right side].`, type: "vector",
          answer: ["0", String(d2), String(f2)], task: { op: "row-replace", M: "$M", i: 2, j: 1, c: String(-c) },
          explanation: `Add $${-c}$ times each side of (1) to (2): the $x$ terms cancel, leaving $${equation([0, d2], f2)}$.`, source: src(11) },
        { prompt: "Solve the new (2) for $y$.", type: "numeric", answer: String(y), task: { op: "div", a: String(f2), b: String(d2) },
          explanation: `Divide both sides by $${d2}$.`, source: src(10) },
        { prompt: "Back-substitute into (1). The solution $(x, y)$:", type: "vector", answer: [String(x), String(y)],
          task: { op: "solve", A: [["1", String(b)], [String(c), String(d)]], b: [String(e1), String(e2)] },
          explanation: `Put $y=${y}$ into (1) and solve: $x=${x}$. Check it in both original equations.`, source: src(12) },
      ],
      explanation: "Replace the system by equivalent, simpler ones: eliminate, solve, back-substitute.", source: src(10),
    };
  }
}

/** RREF of a 3×4 integer matrix (1-2 pp. 9–14): A = E·R with E a product of integer row operations, so R is known. */
export function rrefGen(seed: number, params: { lecture?: string } = {}): Question {
  const r = rng(seed), int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
  for (;;) {
    const patterns = [[0, 1, 2], [0, 1, 3], [0, 2, 3], [0, 1], [0, 2]];
    const piv = patterns[int(0, patterns.length - 1)];
    const R = [0, 1, 2].map((i) => [0, 1, 2, 3].map((c) => (piv[i] === c ? 1 : i < piv.length && c > piv[i] && !piv.includes(c) ? int(-3, 3) : 0)));
    let A = R.map((row) => [...row]);
    for (let k = 0; k < 4; k++) { // random replacements Ri += c·Rj and swaps keep A integer and row-equivalent to R
      const i = int(0, 2), j = (i + int(1, 2)) % 3, c = int(-3, 3);
      A[i] = A[i].map((x, col) => x + c * A[j][col]);
      if (r() < 0.3) [A[i], A[j]] = [A[j], A[i]];
    }
    if (A.flat().some((x) => Math.abs(x) > 12) || A.some((row) => row.every((x) => !x)) && piv.length === 3) continue;
    const As = A.map((row) => row.map(String)), src = (page: number) => ({ page, lecture: "1-2" });
    if (form(mat(As)) !== "none") continue; // not already in echelon form
    return {
      id: `gen-rref-${seed}`, lecture: params.lecture ?? "1-2", topic: "rref", difficulty: 3, type: "multistep", seed,
      prompt: `Row reduce $A=${texMatrix(As)}$.`, given: { A: As }, answer: null,
      steps: [
        { prompt: "The reduced row-echelon form of $A$:", type: "matrix", answer: R.map((row) => row.map(String)), task: { op: "rref", A: "$A" },
          explanation: "Forward phase: a 1 in the top-left, clear below, repeat. Backward phase: from the bottom pivot up, clear above each pivot.", source: src(13) },
        { prompt: "Which columns of $A$ are pivot columns? (List the column numbers.)", type: "vector", answer: piv.map((c) => String(c + 1)), task: { op: "pivot-cols", A: "$A" },
          explanation: "The pivot columns are where the RREF has its leading 1s.", source: src(7) },
      ],
      explanation: "The RREF is unique: the only correct final answer, however you got there.", source: src(9),
    };
  }
}

/** Solve a consistent 3-equation, 4-variable system with free variables (2-1 pp. 9–13): RREF, then parametric form. */
export function solset(seed: number, params: { lecture?: string; homogeneous?: boolean } = {}): Question {
  const r = rng(seed), int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
  for (;;) {
    const patterns = [[0, 1, 3], [0, 2, 3], [0, 1, 2], [0, 1], [0, 2], [1, 3]];
    const piv = patterns[int(0, patterns.length - 1)];
    if (piv.length === 3 && piv.join() === "0,1,2" && r() < 0.5) continue;
    const R = [0, 1, 2].map((i) => [...[0, 1, 2, 3].map((c) => (piv[i] === c ? 1 : i < piv.length && c > piv[i] && !piv.includes(c) ? int(-3, 3) : 0)), i < piv.length && !params.homogeneous ? int(-5, 5) : 0]);
    const A = R.map((row) => [...row]);
    for (let k = 0; k < 4; k++) {
      const i = int(0, 2), j = (i + int(1, 2)) % 3, c = int(-3, 3);
      A[i] = A[i].map((x, col) => x + c * A[j][col]);
    }
    if (A.flat().some((x) => Math.abs(x) > 15) || piv.length === 4) continue;
    const M = A.map((row) => row.map(String)), src = (page: number) => ({ page, lecture: "2-1" });
    if (form(mat(M)) !== "none" || (params.homogeneous && piv.length === 4)) continue;
    const coef = M.map((row) => row.slice(0, 4)), rhs = M.map((row) => row[4]);
    const p = [0, 1, 2, 3].map((c) => (piv.includes(c) ? String(R[piv.indexOf(c)][4]) : "0"));
    const dirs = nullspace(mat(R.map((row) => row.slice(0, 4)))).map((v) => v.map(String));
    return {
      id: `gen-solset-${seed}`, lecture: params.lecture ?? "2-1", topic: "parametric-form", difficulty: 3, type: "multistep", seed,
      prompt: `Find all solutions of the system with augmented matrix $${texMatrix(M)}$ (variables $x_1,\\dots,x_4$).`,
      given: { M, A: coef, b: rhs }, answer: null,
      steps: [
        { prompt: "Step 2: the RREF of the augmented matrix.", type: "matrix", answer: R.map((row) => row.map(String)), task: { op: "rref", A: "$M" },
          explanation: "Row reduce the whole augmented matrix. No pivot lands in the last column, so the system is consistent.", source: src(3) },
        { prompt: "Step 3: the solution set, $\\vec x=\\vec p+s\\vec v_1+t\\vec v_2+\\cdots$ (one parameter per free variable).", type: "param",
          answer: { p, dirs }, check: { kind: "solution-set", A: "$A", b: "$b" },
          explanation: "Non-pivot columns are free variables: give each its own parameter, then solve each pivot row for its basic variable.", source: src(13) },
      ],
      explanation: "Augmented matrix → RREF → read off the solutions.", source: src(3),
    };
  }
}

/** Interpolating polynomial through 3 or 4 points with distinct x-values (3-1 pp. 5–9). */
export function interp(seed: number, params: { lecture?: string } = {}): Question {
  const r = rng(seed), int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
  for (;;) {
    const n = int(3, 4), a = Array.from({ length: n }, () => int(-4, 4));
    const xs = [-2, -1, 0, 1, 2, 3].sort(() => r() - 0.5).slice(0, n).sort((p, q) => p - q);
    const pts = xs.map((x) => [x, a.reduce((s, c, k) => s + c * x ** k, 0)]);
    if (!a[n - 1] || pts.some(([, y]) => Math.abs(y) > 60)) continue;
    const P = pts.map((p) => p.map(String)), src = (page: number) => ({ page, lecture: "3-1" });
    const coeffs = Array.from({ length: n }, (_, k) => `a_${k}`).join(",");
    return {
      id: `gen-interp-${seed}`, lecture: params.lecture ?? "3-1", topic: "interpolation", difficulty: 3, type: "multistep", seed,
      prompt: `Find the polynomial $p(x)=a_0+a_1x+\\cdots+a_${n - 1}x^${n - 1}$ through ${pts.map(([x, y]) => `$(${x},${y})$`).join(", ")}.`,
      given: { points: P }, answer: null,
      steps: [
        { prompt: `The augmented matrix of the system for $${coeffs}$:`, type: "matrix", answer: pts.map(([x, y]) => [...Array.from({ length: n }, (_, k) => String(x ** k)), String(y)]),
          task: { op: "interp-aug", points: "$points" }, explanation: "Row $i$ is $[\\,1\\ \\ x_i\\ \\ x_i^2\\ \\cdots\\mid y_i\\,]$: one equation $p(x_i)=y_i$ per point.", source: src(8) },
        { prompt: `The coefficients $(${coeffs})$:`, type: "vector", answer: a.map(String), task: { op: "interpolate", points: "$points" },
          explanation: "Row reduce; the unique solution gives the coefficients. Check by plugging the points back in.", source: src(9) },
      ],
      explanation: "Each point gives one linear equation in the unknown coefficients.", source: src(6),
    };
  }
}

/** Matrix product with the row-column rule (3-2 pp. 12–17): size, one entry, the whole product. */
export function matmulGen(seed: number, params: { lecture?: string } = {}): Question {
  const r = rng(seed), int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
  const [m, n, p] = [int(2, 3), int(2, 4), int(2, 3)];
  const A = Array.from({ length: m }, () => Array.from({ length: n }, () => String(int(-3, 4))));
  const B = Array.from({ length: n }, () => Array.from({ length: p }, () => String(int(-3, 4))));
  const AB = A.map((row) => B[0].map((_, j) => String(row.reduce((s, x, k) => s + Number(x) * Number(B[k][j]), 0))));
  const [i, j] = [int(1, m), int(1, p)], src = (page: number) => ({ page, lecture: "3-2" });
  return {
    id: `gen-matmul-${seed}`, lecture: params.lecture ?? "3-2", topic: "matrix-multiplication", difficulty: 3, type: "multistep", seed,
    prompt: `$A=${texMatrix(A)}$, $B=${texMatrix(B)}$. Compute $AB$.`, given: { A, B }, answer: null,
    steps: [
      { prompt: "Size of $AB$ as (rows, columns):", type: "vector", answer: [String(m), String(p)], task: { op: "product-size", A: "$A", B: "$B" },
        explanation: `$(${m}\\times${n})(${n}\\times${p})$ is $${m}\\times${p}$: the inner sizes match, the outer ones give the size.`, source: src(12) },
      { prompt: `The $(${i},${j})$-entry of $AB$:`, type: "numeric", answer: AB[i - 1][j - 1], task: { op: "product-entry", A: "$A", B: "$B", i, j },
        explanation: `Go along row ${i} of $A$ and down column ${j} of $B$, multiplying pairs and adding.`, source: src(15) },
      { prompt: "The whole product $AB$:", type: "matrix", answer: AB, task: { op: "matmul", A: "$A", B: "$B" },
        explanation: "Repeat the row-column rule for every entry.", source: src(17) },
    ],
    explanation: "Check sizes first, then row times column for each entry.", source: src(14),
  };
}

/** 2×2 inverse by the shortcut, then solve AX = B with it (3-3 pp. 4–8). */
export function inverse2(seed: number, params: { lecture?: string } = {}): Question {
  const r = rng(seed), int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
  for (;;) {
    const [a, b, c, d] = [int(-5, 6), int(-5, 6), int(-5, 6), int(-5, 6)], D = a * d - b * c;
    if (!D || Math.abs(D) > 12) continue;
    const A = [[a, b], [c, d]].map((row) => row.map(String)), B = [String(int(-6, 6)), String(int(-6, 6))];
    const inv = [[d, -b], [-c, a]].map((row) => row.map((x) => new Q(x, D).toString()));
    const X = [0, 1].map((i) => [0, 1].reduce((s, k) => s.add(Q.of(inv[i][k]).mul(Q.of(B[k]))), new Q(0)).toString());
    const src = (page: number) => ({ page, lecture: "3-3" });
    return {
      id: `gen-inverse2-${seed}`, lecture: params.lecture ?? "3-3", topic: "matrix-inverse", difficulty: 3, type: "multistep", seed,
      prompt: `Solve $AX=B$ with $A=${texMatrix(A)}$, $B=${texMatrix(B.map((x) => [x]))}$ using $A^{-1}$.`, given: { A, B }, answer: null,
      steps: [
        { prompt: "$\\det A$:", type: "numeric", answer: String(D), task: { op: "det", A: "$A" }, explanation: `$ad-bc=(${a})(${d})-(${b})(${c})=${D}\\neq0$, so $A$ is invertible.`, source: src(4) },
        { prompt: "$A^{-1}$:", type: "matrix", answer: inv, task: { op: "inverse", A: "$A" }, explanation: "$\\frac{1}{\\det A}$ times: switch the diagonal entries, negate the off-diagonal ones.", source: src(5) },
        { prompt: "$X=A^{-1}B$:", type: "vector", answer: X, task: { op: "solve", A: "$A", b: "$B" }, explanation: "Multiply $B$ on the LEFT by $A^{-1}$.", source: src(7) },
      ],
      explanation: "Determinant, inverse by the shortcut, then $X=A^{-1}B$.", source: src(7),
    };
  }
}

/** 3×3 inverse by row reducing [A | I] (4-1 pp. 6–8). A is a product of integer replacements, so A⁻¹ has integer entries too. */
export function inverse3(seed: number, params: { lecture?: string } = {}): Question {
  const r = rng(seed), int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
  for (;;) {
    let A = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    for (let k = 0; k < 5; k++) {
      const i = int(0, 2), j = (i + int(1, 2)) % 3, c = int(-2, 2) || 1;
      A[i] = A[i].map((x, col) => x + c * A[j][col]);
    }
    const As = A.map((row) => row.map(String)), inv = inverse(mat(As)).map((row) => row.map(String));
    if (A.flat().some((x) => Math.abs(x) > 9) || inv.flat().some((x) => Math.abs(Number(x)) > 15) || A.flat().filter((x) => x === 0).length > 3) continue;
    const AI = As.map((row, i) => [...row, ...["0", "0", "0"].map((_, j) => (i === j ? "1" : "0"))]), src = (page: number) => ({ page, lecture: "4-1" });
    return {
      id: `gen-inverse3-${seed}`, lecture: params.lecture ?? "4-1", topic: "matrix-inverse", difficulty: 3, type: "multistep", seed,
      prompt: `Is $A=${texMatrix(As)}$ invertible? If so, find $A^{-1}$.`, given: { A: As, AI }, answer: null,
      steps: [
        { prompt: "The RREF of $[A\\mid I]$:", type: "matrix", answer: AI.map((row, i) => [...row.slice(0, 3).map((_, j) => (i === j ? "1" : "0")), ...inv[i]]), task: { op: "rref", A: "$AI" },
          explanation: "Row reduce the $3\\times6$ matrix. The left piece became $I_3$, so $A$ is invertible.", source: src(7) },
        { prompt: "$A^{-1}$:", type: "matrix", answer: inv, task: { op: "inverse", A: "$A" },
          explanation: "Read it off the right-hand piece. Check: $AA^{-1}=I_3$.", source: src(8) },
      ],
      explanation: "Make sure $A$ is square, row reduce $[A\\mid I]$, read off $A^{-1}$ if the left piece is $I$.", source: src(6),
    };
  }
}

/** Linearity in action (4-2 pp. 15–17): from T(x), T(y), find T(b) for b = a·x + c·y. */
export function linext(seed: number, params: { lecture?: string } = {}): Question {
  const r = rng(seed), int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
  for (;;) {
    const x = [int(-3, 3), int(-3, 3), int(-3, 3)], y = [int(-3, 3), int(-3, 3), int(-3, 3)], [a, c] = [int(-3, 3), int(-3, 3)];
    if (!a || !c || rank(mat([x, y].map((v) => v.map(String)))) < 2) continue;
    const b = x.map((xi, i) => a * xi + c * y[i]), Tx = [int(-4, 4), int(-4, 4), int(-4, 4)], Ty = [int(-4, 4), int(-4, 4), int(-4, 4)];
    const Tb = Tx.map((t, i) => a * t + c * Ty[i]), S = (v: number[]) => v.map(String), col = (v: number[]) => texMatrix(v.map((e) => [String(e)]));
    const src = (page: number) => ({ page, lecture: "4-2" });
    return {
      id: `gen-linext-${seed}`, lecture: params.lecture ?? "4-2", topic: "linear-transformations", difficulty: 3, type: "multistep", seed,
      prompt: `$T$ is linear with $T\\left(${col(x)}\\right)=${col(Tx)}$ and $T\\left(${col(y)}\\right)=${col(Ty)}$. Find $T\\left(${col(b)}\\right)$.`,
      given: { inputs: [S(x), S(y)], outputs: [S(Tx), S(Ty)], b: S(b), XY: [0, 1, 2].map((i) => [String(x[i]), String(y[i])]) }, answer: null,
      steps: [
        { prompt: `Write $\\vec b$ as $x_1\\vec x+x_2\\vec y$: enter $(x_1,x_2)$.`, type: "vector", answer: [String(a), String(c)], task: { op: "solve", A: "$XY", b: "$b" },
          explanation: "Row reduce $[\\vec x\\ \\vec y\\mid\\vec b]$; it has a unique solution.", source: src(16) },
        { prompt: "$T(\\vec b)$:", type: "vector", answer: S(Tb), task: { op: "linear-extend", inputs: "$inputs", outputs: "$outputs", b: "$b" },
          explanation: `Key step, $T$ is linear: $T(${a}\\vec x+${c}\\vec y)=${a}T(\\vec x)+${c}T(\\vec y)$.`.replace(/\+-/g, "-"), source: src(17) },
      ],
      explanation: "Express the new input as a combination of the known inputs, then use linearity.", source: src(15),
    };
  }
}

/** LU factorization of a 3×3 matrix, then solve Ax = b with it (5-2 pp. 6–15). */
export function luGen(seed: number, params: { lecture?: string } = {}): Question {
  const r = rng(seed), int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
  for (;;) {
    const L = [[1, 0, 0], [int(-3, 3), 1, 0], [int(-3, 3), int(-3, 3), 1]];
    const U = [[int(1, 3) * (r() < 0.5 ? -1 : 1), int(-3, 3), int(-3, 3)], [0, int(1, 3), int(-3, 3)], [0, 0, int(1, 3) * (r() < 0.5 ? -1 : 1)]];
    const A = L.map((row) => [0, 1, 2].map((j) => row.reduce((s, x, k) => s + x * U[k][j], 0)));
    const x = [int(-3, 3), int(-3, 3), int(-3, 3)], b = A.map((row) => row.reduce((s, v, k) => s + v * x[k], 0));
    const yy = [b[0], b[1] - L[1][0] * b[0], 0]; // forward substitution
    yy[2] = b[2] - L[2][0] * yy[0] - L[2][1] * yy[1];
    if (A.flat().some((v) => Math.abs(v) > 15) || !L[1][0] && !L[2][0] && !L[2][1]) continue;
    const S = (M: number[][]) => M.map((row) => row.map(String)), src = (page: number) => ({ page, lecture: "5-2" });
    return {
      id: `gen-lu-${seed}`, lecture: params.lecture ?? "5-2", topic: "lu-factorization", difficulty: 3, type: "multistep", seed,
      prompt: `Find an LU factorization of $A=${texMatrix(S(A))}$ and use it to solve $A\\vec x=${texMatrix(b.map((v) => [String(v)]))}$.`,
      given: { A: S(A), L: S(L), U: S(U), b: b.map(String), y: yy.map(String) }, answer: null,
      steps: [
        { prompt: "$L$ and $U$ (replacement operations only):", type: "matrices", answer: { L: S(L), U: S(U) }, task: { op: "lu", A: "$A" },
          explanation: "Row reduce with $R_i\\to R_i+cR_j$ ($i>j$) only; $U$ is the echelon form, and $L$'s $(i,j)$-entry is $-c$.", source: src(8) },
        { prompt: "Forward substitution: solve $L\\vec y=\\vec b$.", type: "vector", answer: yy.map(String), task: { op: "solve", A: "$L", b: "$b" },
          explanation: "Top row first; each row gives the next $y_i$. $\\vec y$ is NOT the final answer.", source: src(14) },
        { prompt: "Back substitution: solve $U\\vec x=\\vec y$.", type: "vector", answer: x.map(String), task: { op: "solve", A: "$U", b: "$y" },
          explanation: "Bottom row first. This $\\vec x$ solves $A\\vec x=\\vec b$.", source: src(15) },
      ],
      explanation: "$A\\vec x=\\vec b$ becomes two easy problems: $L\\vec y=\\vec b$, then $U\\vec x=\\vec y$.", source: src(12),
    };
  }
}

/** 3×3 determinant by cofactor expansion along the first row (6-1 pp. 4–5): the three cofactors, then the sum. */
export function cofactor3(seed: number, params: { lecture?: string } = {}): Question {
  const r = rng(seed), int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
  const A = Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => String(int(-5, 5))));
  const src = (page: number) => ({ page, lecture: "6-1" }), sgn = ["+", "-", "+"];
  const C = [1, 2, 3].map((j) => det(mat(A.slice(1).map((row) => row.filter((_, c) => c !== j - 1)))).mul(new Q(j % 2 ? 1 : -1)));
  return {
    id: `gen-cofactor3-${seed}`, lecture: params.lecture ?? "6-1", topic: "cofactor-expansion", difficulty: 3, type: "multistep", seed,
    prompt: `Compute $\\det A$ for $A=${texMatrix(A)}$ by cofactor expansion along the first row.`, given: { A }, answer: null,
    steps: [
      ...[1, 2, 3].map((j) => ({
        prompt: `The $(1,${j})$-cofactor $C_{1${j}}=(-1)^{1+${j}}\\det A_{1${j}}$:`, type: "numeric" as const, answer: C[j - 1].toString(),
        task: { op: "cofactor", A: "$A", i: 1, j }, explanation: `Delete row 1 and column ${j}, take the $2\\times2$ determinant, and attach the sign $${sgn[j - 1]}$ from the checkerboard.`, source: src(8) })),
      { prompt: "$\\det A=a_{11}C_{11}+a_{12}C_{12}+a_{13}C_{13}$:", type: "numeric", answer: det(mat(A)).toString(), task: { op: "det", A: "$A" },
        explanation: "Multiply each first-row entry by its cofactor and add.", source: src(5) },
    ],
    explanation: "Each $3\\times3$ determinant is three $2\\times2$ determinants with alternating signs.", source: src(4),
  };
}

/** Three vectors in R^3 or R^4: independent? If not, a dependence relation (7-1 pp. 11–13). */
export function indep(seed: number, params: { lecture?: string } = {}): Question {
  const r = rng(seed), int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
  for (;;) {
    const n = int(3, 4), v1 = Array.from({ length: n }, () => int(-3, 3)), v2 = Array.from({ length: n }, () => int(-3, 3));
    const dependent = r() < 0.6, [a, b] = [int(-3, 3), int(-3, 3)];
    const v3 = dependent ? v1.map((x, i) => a * x + b * v2[i]) : Array.from({ length: n }, () => int(-3, 3));
    const vs = [v1, v2, v3].map((v) => v.map(String)), M = v1.map((_, i) => [v1[i], v2[i], v3[i]].map(String));
    const rk = rank(mat(M));
    if (rank(mat(vs.slice(0, 2))) < 2 || (dependent ? !a || !b : rk < 3) || [...v1, ...v2, ...v3].filter((x) => !x).length > n) continue;
    const src = (page: number) => ({ page, lecture: "7-1" }), col = (v: string[]) => texMatrix(v.map((x) => [x]));
    const steps: Question["steps"] = [
      { prompt: "The RREF of $[\\vec v_1\\ \\vec v_2\\ \\vec v_3]$:", type: "matrix", answer: rref(mat(M)).R.map((row) => row.map(String)), task: { op: "rref", A: "$M" },
        explanation: "Row reduce the coefficient matrix.", source: src(11) },
      { prompt: "Are $\\vec v_1,\\vec v_2,\\vec v_3$ linearly independent?", type: "tf", answer: !dependent, task: { op: "is-independent", vs: "$vs" },
        explanation: dependent ? "Column 3 has no pivot (a free variable), so they're dependent." : "A pivot in every column: independent.", source: src(11) },
    ];
    if (dependent) steps.push({ prompt: "A nontrivial dependence relation: $(a_1,a_2,a_3)$ with $a_1\\vec v_1+a_2\\vec v_2+a_3\\vec v_3=\\vec 0$.", type: "vectors",
      answer: [[String(a), String(b), "-1"]], check: { kind: "basis-of", space: { op: "nullspace", A: "$M" } },
      explanation: `Solve $[\\vec v_1\\ \\vec v_2\\ \\vec v_3\\mid\\vec 0]$ with $a_3=t$ free; any $t\\neq0$ works. Here $\\vec v_3=${a}\\vec v_1+${b}\\vec v_2$.`.replace(/\+-/g, "-"), source: src(13) });
    return {
      id: `gen-indep-${seed}`, lecture: params.lecture ?? "7-1", topic: "linear-independence", difficulty: 3, type: "multistep", seed,
      prompt: `$\\vec v_1=${col(vs[0])}$, $\\vec v_2=${col(vs[1])}$, $\\vec v_3=${col(vs[2])}$. Linearly independent or dependent?`,
      given: { vs, M }, answer: null, steps,
      explanation: "Row reduce the coefficient matrix; a non-pivot column means dependent, and solving the homogeneous system gives the relation.", source: src(11),
    };
  }
}

/** Coordinates of w with respect to a basis of R^3 (8-1 pp. 9–12). */
export function coords(seed: number, params: { lecture?: string } = {}): Question {
  const r = rng(seed), int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
  for (;;) {
    const B = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    for (let k = 0; k < 4; k++) { const i = int(0, 2), j = (i + int(1, 2)) % 3, c = int(-2, 2) || 1; B[i] = B[i].map((x, col) => x + c * B[j][col]); }
    const c = [int(-4, 4), int(-4, 4), int(-4, 4)], w = B.map((row) => row.reduce((s, x, k) => s + x * c[k], 0));
    if (B.flat().some((x) => Math.abs(x) > 6) || w.some((x) => Math.abs(x) > 20)) continue;
    const vs = [0, 1, 2].map((j) => B.map((row) => String(row[j]))), col = (v: string[]) => texMatrix(v.map((x) => [x]));
    const src = (page: number) => ({ page, lecture: "8-1" });
    return {
      id: `gen-coords-${seed}`, lecture: params.lecture ?? "8-1", topic: "coordinates", difficulty: 3, type: "multistep", seed,
      prompt: `$\\vec v_1=${col(vs[0])}$, $\\vec v_2=${col(vs[1])}$, $\\vec v_3=${col(vs[2])}$, $\\vec w=${col(w.map(String))}$.`,
      given: { vs, w: w.map(String) }, answer: null,
      steps: [
        { prompt: "Is $\\{\\vec v_1,\\vec v_2,\\vec v_3\\}$ a basis for $\\mathbb R^3$?", type: "tf", answer: true, task: { op: "is-basis-rn", vs: "$vs" },
          explanation: "The coefficient matrix has a pivot in every column: independent, and 3 is the magic number for $\\mathbb R^3$.", source: src(9) },
        { prompt: "The coordinates of $\\vec w$ with respect to this basis:", type: "vector", answer: c.map(String), task: { op: "span-coeffs", vs: "$vs", w: "$w" },
          explanation: "Row reduce $[\\vec v_1\\ \\vec v_2\\ \\vec v_3\\mid\\vec w]$; the unique solution is the coordinates.", source: src(12) },
      ],
      explanation: "A basis gives every vector unique coordinates.", source: src(11),
    };
  }
}

/** Bases for null(A) and col(A) of a 3×5 matrix (8-2 crib sheet, pp. 7–8). */
export function nullcol(seed: number, params: { lecture?: string } = {}): Question {
  const r = rng(seed), int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
  for (;;) {
    const patterns = [[0, 1, 3], [0, 2, 3], [0, 1, 4], [0, 2], [0, 1], [0, 3]];
    const piv = patterns[int(0, patterns.length - 1)];
    const R = [0, 1, 2].map((i) => [0, 1, 2, 3, 4].map((c) => (piv[i] === c ? 1 : i < piv.length && c > piv[i] && !piv.includes(c) ? int(-3, 3) : 0)));
    const A = R.map((row) => [...row]);
    for (let k = 0; k < 4; k++) { const i = int(0, 2), j = (i + int(1, 2)) % 3, c = int(-2, 2) || 1; A[i] = A[i].map((x, col) => x + c * A[j][col]); }
    const M = A.map((row) => row.map(String));
    if (A.flat().some((x) => Math.abs(x) > 12) || form(mat(M)) !== "none") continue;
    const src = (page: number) => ({ page, lecture: "8-2" });
    return {
      id: `gen-nullcol-${seed}`, lecture: params.lecture ?? "8-2", topic: "null-space", difficulty: 3, type: "multistep", seed,
      prompt: `Find bases for $\\operatorname{null}(A)$ and $\\operatorname{col}(A)$, $A=${texMatrix(M)}$.`, given: { A: M }, answer: null,
      steps: [
        { prompt: "$R=\\operatorname{RREF}(A)$:", type: "matrix", answer: R.map((row) => row.map(String)), task: { op: "rref", A: "$A" },
          explanation: "Always the first step: the pivots tell you which columns are redundant.", source: src(7) },
        { prompt: "A basis for $\\operatorname{col}(A)$:", type: "vectors", answer: piv.map((c) => M.map((row) => row[c])), check: { kind: "basis-of", space: { op: "colspace", A: "$A" } },
          explanation: "The pivot columns of $A$ itself, not of $R$. Sanity check: vectors in $\\mathbb R^3$.", source: src(6) },
        { prompt: "A basis for $\\operatorname{null}(A)$:", type: "vectors", answer: nullspace(mat(R)).map((v) => v.map(String)), check: { kind: "basis-of", space: { op: "nullspace", A: "$A" } },
          explanation: "Solve $R\\vec x=\\vec 0$, one parameter per free variable; the vectors in the parametric form are the basis. Sanity check: vectors in $\\mathbb R^5$.", source: src(7) },
        { prompt: "The nullity of $A$:", type: "numeric", answer: String(5 - piv.length), task: { op: "nullity", A: "$A" },
          explanation: `The number of basis vectors, not their length. Rank-nullity: ${piv.length}+${5 - piv.length}=5.`, source: src(11) },
      ],
      explanation: "RREF; pivot columns of $A$ for col; parametric solution of $R\\vec x=\\vec 0$ for null.", source: src(7),
    };
  }
}

/** A = P D P⁻¹ with P a product of integer replacements, so A, P⁻¹ and the eigenvalues are integers. Used by eigen and diag. */
function eigenMatrix(r: () => number, n: number, repeated: boolean) {
  const int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
  for (;;) {
    const P: number[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
    for (let k = 0; k < n + 1; k++) { const i = int(0, n - 1), j = (i + int(1, n - 1)) % n, c = int(-2, 2) || 1; P[i] = P[i].map((x, col) => x + c * P[j][col]); }
    const lam = Array.from({ length: n }, () => int(-3, 5));
    if (repeated && n === 3) lam[2] = lam[1];
    const distinct = new Set(lam).size;
    if (distinct !== (repeated && n === 3 ? 2 : n)) continue;
    const Pi = inverse(mat(P.map((row) => row.map(String)))).map((row) => row.map((x) => x.n));
    const A = P.map((row) => Pi[0].map((_, j) => row.reduce((s, x, k) => s + x * lam[k] * Pi[k][j], 0)));
    if (A.flat().some((x) => Math.abs(x) > 12) || A.every((row, i) => row.every((x, j) => i === j || !x))) continue;
    return { A: A.map((row) => row.map(String)), P, lam };
  }
}

/** Eigenvalues, then a basis for each eigenspace (9-1 pp. 8–13, 19). */
export function eigen(seed: number, params: { lecture?: string; n?: number } = {}): Question {
  const r = rng(seed), n = params.n ?? (r() < 0.5 ? 2 : 3), { A, lam } = eigenMatrix(r, n, false);
  const distinct = [...new Set(lam)].sort((a, b) => a - b), src = (page: number) => ({ page, lecture: "9-1" });
  return {
    id: `gen-eigen-${seed}`, lecture: params.lecture ?? "9-1", topic: "eigenvectors", difficulty: 3, type: "multistep", seed,
    prompt: `Find the eigenvalues and eigenvectors of $A=${texMatrix(A)}$.`, given: { A }, answer: null,
    steps: [
      { prompt: "The eigenvalues of $A$:", type: "multiset", answer: [...lam].sort((a, b) => a - b).map(String), task: { op: "eigenvalues", A: "$A" },
        explanation: "Roots of the characteristic polynomial $\\det(A-\\lambda I)$ (cofactor expansion, not row reduction).", source: src(11) },
      ...distinct.map((l) => ({
        prompt: `A basis for the $${l}$-eigenspace:`, type: "vectors" as const, answer: eigenspace(mat(A), new Q(l)).map((v) => v.map(String)),
        check: { kind: "basis-of" as const, space: { op: "eigenspace", A: "$A", lambda: String(l) } },
        explanation: `Row reduce $A-(${l})I$; there must be a free variable. Any nonzero multiple of an eigenvector is also one.`, source: src(12) })),
    ],
    explanation: "Work backward: eigenvalues first, then one eigenspace at a time.", source: src(8),
  };
}

/** Diagonalize A = PDP⁻¹ (10-1 pp. 13–17), sometimes with a repeated eigenvalue. */
export function diag(seed: number, params: { lecture?: string } = {}): Question {
  const r = rng(seed), n = r() < 0.4 ? 2 : 3, { A, lam } = eigenMatrix(r, n, n === 3 && r() < 0.5);
  const distinct = [...new Set(lam)].sort((a, b) => a - b), bases = distinct.map((l) => eigenspace(mat(A), new Q(l)).map((v) => v.map(String)));
  const cols = bases.flat(), D = distinct.flatMap((l, i) => bases[i].map(() => l)), src = (page: number) => ({ page, lecture: "10-1" });
  return {
    id: `gen-diag-${seed}`, lecture: params.lecture ?? "10-1", topic: "diagonalization", difficulty: 3, type: "multistep", seed,
    prompt: `Diagonalize $A=${texMatrix(A)}$.`, given: { A }, answer: null,
    steps: [
      { prompt: "The eigenvalues (with repeats):", type: "multiset", answer: [...lam].sort((a, b) => a - b).map(String), task: { op: "eigenvalues", A: "$A" },
        explanation: "Characteristic polynomial by cofactor expansion, then its roots.", source: src(14) },
      ...distinct.map((l, i) => ({
        prompt: `A basis for the $${l}$-eigenspace:`, type: "vectors" as const, answer: bases[i], check: { kind: "basis-of" as const, space: { op: "eigenspace", A: "$A", lambda: String(l) } },
        explanation: bases[i].length > 1 ? `Repeated eigenvalue: ${bases[i].length} free variables, matching its multiplicity.` : "One free variable.", source: src(15) })),
      { prompt: "Is $A$ diagonalizable?", type: "tf", answer: true, task: { op: "is-diagonalizable", A: "$A" },
        explanation: "Every repeated eigenvalue has as many independent eigenvectors as its multiplicity.", source: src(13) },
      { prompt: "$P$ and $D$ with $A=PDP^{-1}$:", type: "matrices",
        answer: { P: A.map((_, i) => cols.map((c) => c[i])), D: D.map((l, i) => D.map((_, j) => (i === j ? String(l) : "0"))) }, check: { kind: "diagonalization", A: "$A" },
        explanation: "Eigenvectors as the columns of $P$, in the same order as their eigenvalues on the diagonal of $D$.", source: src(17) },
    ],
    explanation: "Eigenvalues, eigenspace bases, the diagonalizability check, then $P$ and $D$.", source: src(6),
  };
}

/** 2-state Markov chain (10-2 pp. 8–14): one step, then the steady state. Entries are tenths, all positive (regular). */
export function markov(seed: number, params: { lecture?: string } = {}): Question {
  const r = rng(seed), int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
  const [a, b, x] = [int(1, 9), int(1, 9), int(1, 9)], t = (k: number) => new Q(k, 10).toString();
  const P = [[t(10 - a), t(b)], [t(a), t(10 - b)]], x0 = [t(x), t(10 - x)];
  const x1 = [new Q((10 - a) * x + b * (10 - x), 100).toString(), new Q(a * x + (10 - b) * (10 - x), 100).toString()];
  const src = (page: number) => ({ page, lecture: "10-2" }), dec = (k: number) => (k / 10).toFixed(1);
  return {
    id: `gen-markov-${seed}`, lecture: params.lecture ?? "10-2", topic: "steady-state", difficulty: 3, type: "multistep", seed,
    prompt: `Each step, ${a * 10}% of state 1 moves to state 2 and ${b * 10}% of state 2 moves to state 1. The transition matrix is $P=\\begin{bmatrix}${dec(10 - a)}&${dec(b)}\\\\${dec(a)}&${dec(10 - b)}\\end{bmatrix}$; now $\\vec x_0=\\begin{bmatrix}${dec(x)}\\\\${dec(10 - x)}\\end{bmatrix}$.`,
    given: { P, x0 }, answer: null,
    steps: [
      { prompt: "$\\vec x_1=P\\vec x_0$:", type: "vector", answer: x1, task: { op: "matvec", A: "$P", x: "$x0" },
        explanation: "One step of the chain is one multiplication by $P$.", source: src(8) },
      { prompt: "The steady-state vector $\\vec q$:", type: "vector", answer: [new Q(b, a + b).toString(), new Q(a, a + b).toString()], task: { op: "steady-state", P: "$P" },
        explanation: `Solve $(P-I)\\vec q=\\vec 0$: $\\vec q=t\\begin{bmatrix}${b}\\\\${a}\\end{bmatrix}$; then pick $t$ so the entries add to 1.`, source: src(14) },
    ],
    explanation: "A steady-state vector is a 1-eigenvector that is also a probability vector.", source: src(12),
  };
}

/** Project y onto the line through u, split y, and find the distance to the line (11-1 pp. 17–20). */
export function projLine(seed: number, params: { lecture?: string } = {}): Question {
  const r = rng(seed), int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
  for (;;) {
    const n = r() < 0.6 ? 2 : 3, y = Array.from({ length: n }, () => int(-5, 5)), u = Array.from({ length: n }, () => int(-5, 5));
    const yu = y.reduce((s, x, i) => s + x * u[i], 0), uu = u.reduce((s, x) => s + x * x, 0);
    if (!uu || !yu || y.every((x, i) => x * uu === yu * u[i])) continue; // need y off the line, not orthogonal to it
    const c = new Q(yu, uu), p = u.map((x) => c.mul(new Q(x))), left = y.map((x, i) => new Q(x).sub(p[i]));
    const d2 = left.reduce((s, x) => s.add(x.mul(x)), new Q(0)), S = (v: number[]) => v.map(String), col = (v: string[]) => texMatrix(v.map((e) => [e]));
    const src = (page: number) => ({ page, lecture: "11-1" });
    return {
      id: `gen-projline-${seed}`, lecture: params.lecture ?? "11-1", topic: "orthogonal-projection", difficulty: 3, type: "multistep", seed,
      prompt: `$\\vec y=${col(S(y))}$, $L=\\operatorname{Span}\\left\\{${col(S(u))}\\right\\}$.`, given: { y: S(y), u: S(u), r: left.map(String), p: p.map(String) }, answer: null,
      steps: [
        { prompt: "$\\operatorname{proj}_L\\vec y$:", type: "vector", answer: p.map(String), task: { op: "proj", y: "$y", u: "$u" },
          explanation: `$\\frac{\\vec y\\cdot\\vec u}{\\vec u\\cdot\\vec u}\\vec u=\\frac{${yu}}{${uu}}\\vec u$.`, source: src(18) },
        { prompt: "The leftover $\\vec y-\\operatorname{proj}_L\\vec y$:", type: "vector", answer: left.map(String), task: { op: "lincomb", vs: ["$y", "$p"], cs: ["1", "-1"] },
          explanation: "It's orthogonal to $L$: check that its dot product with $\\vec u$ is $0$.", source: src(19) },
        { prompt: "The distance from $\\vec y$ to $L$:", type: "numeric", answer: sqrtString(d2), task: { op: "dist-to-line", y: "$y", u: "$u" },
          explanation: "The length of the leftover, $\\|\\vec y-\\operatorname{proj}_L\\vec y\\|$ (not the distance from $\\vec y$ to $\\vec u$).", source: src(20) },
      ],
      explanation: "Shadow on the line, leftover perpendicular to it, distance = length of the leftover.", source: src(17),
    };
  }
}

/** Fourier expansion in an orthogonal basis of R^3 (11-2 pp. 5–7). */
export function fourierGen(seed: number, params: { lecture?: string } = {}): Question {
  const r = rng(seed), int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1)), pick = <T>(xs: T[]) => xs[int(0, xs.length - 1)];
  const perm = pick([[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]), signs = [0, 1, 2].map(() => pick([1, -1]));
  const us = pick(BASES).map((v) => perm.map((p, i) => signs[i] * v[p]));
  const c = [int(-3, 3), int(-3, 3), int(-3, 3)].map((k) => new Q(k, pick([1, 1, 2]))), x = [0, 1, 2].map((i) => us.reduce((s, u, k) => s.add(c[k].mul(new Q(u[i]))), new Q(0)));
  const S = (v: number[]) => v.map(String), col = (v: string[]) => texMatrix(v.map((e) => [e])), src = (page: number) => ({ page, lecture: "11-2" });
  return {
    id: `gen-fourier-${seed}`, lecture: params.lecture ?? "11-2", topic: "fourier-expansion", difficulty: 3, type: "multistep", seed,
    prompt: `$\\vec u_1=${col(S(us[0]))}$, $\\vec u_2=${col(S(us[1]))}$, $\\vec u_3=${col(S(us[2]))}$, $\\vec x=${col(x.map(String))}$.`,
    given: { us: us.map(S), x: x.map(String) }, answer: null,
    steps: [
      { prompt: "Is $\\{\\vec u_1,\\vec u_2,\\vec u_3\\}$ an orthogonal set?", type: "tf", answer: true, task: { op: "is-orthogonal-set", vs: "$us" },
        explanation: "All three pairwise dot products are $0$, so it's also a basis of $\\mathbb R^3$, no row reduction needed.", source: src(3) },
      { prompt: "The Fourier coefficients $(c_1,c_2,c_3)$ with $\\vec x=c_1\\vec u_1+c_2\\vec u_2+c_3\\vec u_3$:", type: "vector", answer: c.map(String), task: { op: "fourier", x: "$x", vs: "$us" },
        explanation: "$c_i=\\dfrac{\\vec x\\cdot\\vec u_i}{\\vec u_i\\cdot\\vec u_i}$: dot products instead of row reduction.", source: src(7) },
    ],
    explanation: "For an orthogonal set, coefficients come from dot products.", source: src(5),
  };
}

/** Gram–Schmidt on x's built as x1 = v1, x2 = v2 + a·v1, x3 = v3 + b·v1 + c·v2 from an orthogonal v's, so the v's come back exactly (11-3 pp. 4–9). */
export function gramSchmidt(seed: number, params: { lecture?: string } = {}): Question {
  const r = rng(seed), int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1)), pick = <T>(xs: T[]) => xs[int(0, xs.length - 1)];
  for (;;) {
    const perm = pick([[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]), signs = [0, 1, 2].map(() => pick([1, -1]));
    const vs = pick(BASES).map((v) => perm.map((p, i) => signs[i] * v[p])).sort(() => r() - 0.5);
    const p = r() < 0.5 ? 2 : 3, [a, b, c] = [int(-2, 2), int(-2, 2), int(-2, 2)];
    if (!a && !b) continue;
    const xs = [vs[0], vs[1].map((x, i) => x + a * vs[0][i]), vs[2].map((x, i) => x + b * vs[0][i] + c * vs[1][i])].slice(0, p);
    if (xs.flat().some((x) => Math.abs(x) > 9)) continue;
    const S = (v: number[]) => v.map(String), col = (v: string[]) => texMatrix(v.map((e) => [e])), src = (page: number) => ({ page, lecture: "11-3" });
    const X = [0, 1, 2].map((i) => xs.map((x) => String(x[i])));
    const steps: Question["steps"] = [
      { prompt: "$\\vec v_2=\\vec x_2-\\dfrac{\\vec x_2\\cdot\\vec v_1}{\\vec v_1\\cdot\\vec v_1}\\vec v_1$ (any nonzero multiple accepted):", type: "vector", answer: S(vs[1]),
        task: { op: "perp", v: "$x2", from: ["$x1"] }, check: { kind: "scalar-multiple" }, explanation: "Subtract the projection of $\\vec x_2$ onto $\\vec v_1=\\vec x_1$. Check: $\\vec v_2\\cdot\\vec v_1=0$.", source: src(7) },
    ];
    if (p === 3) steps.push({ prompt: "$\\vec v_3$: subtract the projections of $\\vec x_3$ onto $\\vec v_1$ and $\\vec v_2$ (any nonzero multiple accepted):", type: "vector", answer: S(vs[2]),
      task: { op: "perp", v: "$x3", from: ["$x1", "$v2"] }, check: { kind: "scalar-multiple" }, explanation: "Use the new $\\vec v$'s in the projections, not the original $\\vec x$'s.", source: src(7) });
    steps.push({ prompt: "An orthonormal basis for $W$:", type: "vectors", answer: vs.slice(0, p).map((v) => unitStrings(v.map((x) => new Q(x)))),
      check: { kind: "orthonormal-basis-of", space: { op: "colspace", A: "$X" } }, explanation: "Normalize each $\\vec v_i$: divide by its length.", source: src(9) });
    return {
      id: `gen-gs-${seed}`, lecture: params.lecture ?? "11-3", topic: "gram-schmidt", difficulty: 3, type: "multistep", seed,
      prompt: `Apply Gram–Schmidt to ${xs.map((x, i) => `$\\vec x_${i + 1}=${col(S(x))}$`).join(", ")} to get a basis of $W=\\operatorname{Span}$ of them.`,
      given: { x1: S(xs[0]), x2: S(xs[1]), x3: S(xs[p - 1]), v2: S(vs[1]), X }, answer: null, steps,
      explanation: "$\\vec v_1=\\vec x_1$; each next $\\vec v_k$ is $\\vec x_k$ minus its projections onto the earlier $\\vec v$'s; normalize at the end.", source: src(4),
    };
  }
}

/** k/sqrt(m) as an exact string (k integer, m > 0). */
const overSqrt = (k: number, m: number) => (k < 0 ? "-" : "") + sqrtString(new Q(k * k, m));

/** QR factorization of a 3×2 or 3×3 matrix (12-1 pp. 3–8): Gram–Schmidt for Q, then R = QᵀA. */
export function qrGen(seed: number, params: { lecture?: string } = {}): Question {
  const g = gramSchmidt(seed), xs = (g.given!.X as string[][]), p = xs[0].length, A = xs, src = (page: number) => ({ page, lecture: "12-1" });
  const cols = [0, 1, 2].slice(0, p).map((j) => A.map((row) => Number(row[j])));
  const vs: number[][] = [cols[0]];
  for (let k = 1; k < p; k++) { // integer G–S is exact here by construction
    vs.push(cols[k].map((x, i) => x - vs.reduce((s, v) => s + (cols[k].reduce((t, y, l) => t + y * v[l], 0) / v.reduce((t, y) => t + y * y, 0)) * v[i], 0)));
  }
  const vInt = vs.map((v) => v.map((x) => Math.round(x)));
  const Qs = vInt.map((v) => unitStrings(v.map((x) => new Q(x)))), n2 = vInt.map((v) => v.reduce((s, x) => s + x * x, 0));
  const R = vInt.map((v, i) => cols.map((c, j) => (j < i ? "0" : overSqrt(c.reduce((s, x, l) => s + x * v[l], 0), n2[i]))));
  return {
    id: `gen-qr-${seed}`, lecture: params.lecture ?? "12-1", topic: "qr-factorization", difficulty: 3, type: "multistep", seed,
    prompt: `Find the QR factorization of $A=${texMatrix(A)}$.`, given: { A, x1: g.given!.x1, x2: g.given!.x2 }, answer: null,
    steps: [
      { prompt: "Gram–Schmidt: $\\vec v_2$ (any nonzero multiple accepted):", type: "vector", answer: vInt[1].map(String), task: { op: "perp", v: "$x2", from: ["$x1"] }, check: { kind: "scalar-multiple" },
        explanation: "Run G–S on the columns of $A$. This is the real work.", source: src(4) },
      { prompt: "$Q$ and $R$:", type: "matrices", answer: { Q: [0, 1, 2].map((i) => Qs.map((u) => u[i])), R }, check: { kind: "qr", A: "$A" },
        explanation: "$Q$: the normalized G–S vectors, in order. $R=Q^TA$: upper triangular with positive diagonal.", source: src(8) },
    ],
    explanation: "QR packages Gram–Schmidt: $Q$ is its output, $R$ records the combinations.", source: src(3),
  };
}

/** Closest point on a plane ax1 + bx2 + cx3 = 0 to y, and the distance (12-2 pp. 4–7). */
export function projPlane(seed: number, params: { lecture?: string } = {}): Question {
  const r = rng(seed), int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
  for (;;) {
    const nrm = [int(-3, 3), int(-3, 3), int(1, 3)], y = [int(-4, 4), int(-4, 4), int(-4, 4)];
    const yn = y.reduce((s, x, i) => s + x * nrm[i], 0), nn = nrm.reduce((s, x) => s + x * x, 0);
    if (!nrm[0] && !nrm[1] || !yn) continue;
    const N = [nrm.map(String)], basis = nullspace(mat(N)), og = basis.reduce<Vec[]>((acc, v) => [...acc, perp(v, acc)], []);
    const proj = y.map((x, i) => new Q(x).sub(new Q(yn * nrm[i], nn)));
    const src = (page: number) => ({ page, lecture: "12-2" }), S = (v: Vec) => v.map(String);
    const eq = equation(nrm, 0, ["x_1", "x_2", "x_3"]);
    return {
      id: `gen-projplane-${seed}`, lecture: params.lecture ?? "12-2", topic: "orthogonal-projection", difficulty: 3, type: "multistep", seed,
      prompt: `$W$ is the plane $${eq}$ in $\\mathbb R^3$. Find the point of $W$ closest to $(${y.join(",")})$ and the distance to it.`,
      given: { N, y: y.map(String), og: og.map(S) }, answer: null,
      steps: [
        { prompt: "A basis for $W=\\operatorname{null}\\left([\\," + nrm.join("\\ \\ ") + "\\,]\\right)$:", type: "vectors", answer: basis.map(S), check: { kind: "basis-of", space: { op: "nullspace", A: "$N" } },
          explanation: "Solve the single equation: two free variables, two basis vectors (clear fractions if you like).", source: src(4) },
        { prompt: "An orthogonal basis for $W$:", type: "vectors", answer: og.map(S), check: { kind: "orthogonal-basis-of", space: { op: "nullspace", A: "$N" } },
          explanation: "If the basis isn't orthogonal, Gram–Schmidt it. The projection formula only works with an orthogonal basis.", source: src(6) },
        { prompt: "$\\operatorname{proj}_W\\vec y$:", type: "vector", answer: S(proj), task: { op: "proj-onto", y: "$y", vs: "$og" },
          explanation: "Sum of $\\frac{\\vec y\\cdot\\vec v_i}{\\vec v_i\\cdot\\vec v_i}\\vec v_i$ over the orthogonal basis. Check: it satisfies the plane's equation.", source: src(7) },
        { prompt: "The distance from $\\vec y$ to $W$:", type: "numeric", answer: overSqrt(Math.abs(yn), nn), task: { op: "dist-to-subspace", y: "$y", vs: "$og" },
          explanation: "$\\|\\vec y-\\operatorname{proj}_W\\vec y\\|$.", source: src(7) },
      ],
      explanation: "Orthogonal basis first, then the Fourier-style sum, then the length of the leftover.", source: src(3),
    };
  }
}

/** Least-squares line of best fit through 4 points (12-3 pp. 12–14). */
export function lsLine(seed: number, params: { lecture?: string } = {}): Question {
  const r = rng(seed), int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
  for (;;) {
    const xs = [-2, -1, 0, 1, 2, 3, 4].sort(() => r() - 0.5).slice(0, 4).sort((a, b) => a - b), ys = xs.map(() => int(-3, 8));
    const n = 4, sx = xs.reduce((s, x) => s + x, 0), sxx = xs.reduce((s, x) => s + x * x, 0), sy = ys.reduce((s, y) => s + y, 0), sxy = xs.reduce((s, x, i) => s + x * ys[i], 0);
    const D = n * sxx - sx * sx;
    // exact fit on a line makes the problem trivial; skip
    if (!D || xs.every((x, i) => (ys[i] - ys[0]) * (xs[1] - xs[0]) === (ys[1] - ys[0]) * (x - xs[0]))) continue;
    const b0 = new Q(sxx * sy - sx * sxy, D), b1 = new Q(n * sxy - sx * sy, D);
    if (b0.d > 20 || b1.d > 20) continue;
    const pts = xs.map((x, i) => [String(x), String(ys[i])]), X = xs.map((x) => ["1", String(x)]), src = (page: number) => ({ page, lecture: "12-3" });
    return {
      id: `gen-lsline-${seed}`, lecture: params.lecture ?? "12-3", topic: "linear-regression", difficulty: 3, type: "multistep", seed,
      prompt: `Find the least-squares line $y=\\beta_0+\\beta_1x$ for ${pts.map(([x, y]) => `$(${x},${y})$`).join(", ")}.`,
      given: { points: pts, X, y: ys.map(String) }, answer: null,
      steps: [
        { prompt: "The design matrix $X$:", type: "matrix", answer: X, task: { op: "design", points: "$points" },
          explanation: "A column of 1s, then the $x$-coordinates, in the same order as $\\vec y$.", source: src(13) },
        { prompt: "$X^TX$:", type: "matrix", answer: [[String(n), String(sx)], [String(sx), String(sxx)]], task: { op: "ata", A: "$X" },
          explanation: "$\\begin{bmatrix}n&\\sum x_i\\\\\\sum x_i&\\sum x_i^2\\end{bmatrix}$.", source: src(13) },
        { prompt: "$X^T\\vec y$:", type: "vector", answer: [String(sy), String(sxy)], task: { op: "atb", A: "$X", b: "$y" },
          explanation: "$\\begin{bmatrix}\\sum y_i\\\\\\sum x_iy_i\\end{bmatrix}$.", source: src(14) },
        { prompt: "$\\vec\\beta=(\\beta_0,\\beta_1)$:", type: "vector", answer: [b0.toString(), b1.toString()], task: { op: "least-squares", A: "$X", b: "$y" },
          explanation: "Solve the normal equations $X^TX\\vec\\beta=X^T\\vec y$, e.g. with the $2\\times2$ inverse.", source: src(14) },
      ],
      explanation: "Set up $X$ and $\\vec y$, form the normal equations, solve.", source: src(12),
    };
  }
}

/** Singular values via AᵀA (13-2 pp. 4–9). Rejection-samples A until AᵀA has rational eigenvalues. */
export function svals(seed: number, params: { lecture?: string } = {}): Question {
  const r = rng(seed), int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
  for (;;) {
    const [m, n] = [[2, 2], [2, 3], [3, 2]][int(0, 2)];
    const A = Array.from({ length: m }, () => Array.from({ length: n }, () => String(int(-2, 3))));
    const AtA = A[0].map((_, i) => A[0].map((_, j) => A.reduce((s, row) => s + Number(row[i]) * Number(row[j]), 0)));
    let lam: Q[];
    try { lam = eigenvalues(mat(AtA.map((row) => row.map(String)))); } catch { continue; }
    if (lam.every((l) => l.isZero()) || A.flat().filter((x) => x === "0").length > m * n / 2) continue;
    const dec = [...lam].sort((a, b) => b.toNumber() - a.toNumber()), rk = dec.filter((l) => !l.isZero()).length;
    const src = (page: number) => ({ page, lecture: "13-2" });
    return {
      id: `gen-svals-${seed}`, lecture: params.lecture ?? "13-2", topic: "singular-values", difficulty: 3, type: "multistep", seed,
      prompt: `Find the singular values of $A=${texMatrix(A)}$.`, given: { A }, answer: null,
      steps: [
        { prompt: "$A^TA$:", type: "matrix", answer: AtA.map((row) => row.map(String)), task: { op: "ata", A: "$A" },
          explanation: `Always symmetric, $${n}\\times${n}$.`, source: src(5) },
        { prompt: "The eigenvalues of $A^TA$:", type: "multiset", answer: dec.map(String), task: { op: "eigenvalues", A: AtA.map((row) => row.map(String)) },
          explanation: "Roots of $\\det(A^TA-\\lambda I)$; always real and nonnegative.", source: src(5) },
        { prompt: "The singular values $\\sigma_1\\ge\\sigma_2\\ge\\cdots$, in decreasing order:", type: "vector", answer: dec.map((l) => sqrtString(l)), task: { op: "singular-values", A: "$A" },
          explanation: "Square roots of the eigenvalues of $A^TA$ (not the eigenvalues of $A$), largest first.", source: src(9) },
        { prompt: "$\\operatorname{rank}A$:", type: "numeric", answer: String(rk), task: { op: "rank", A: "$A" },
          explanation: "The number of positive singular values.", source: src(9) },
      ],
      explanation: "$A^TA$, its eigenvalues in decreasing order, then square roots.", source: src(4),
    };
  }
}

/** SVD of a 3×2 matrix built as σ1·u1v1ᵀ + σ2·u2v2ᵀ from rational orthonormal vectors, so Step 4 (extending U) is always needed (14-1 pp. 4–8). */
export function svdGen(seed: number, params: { lecture?: string } = {}): Question {
  const r = rng(seed), int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1)), pick = <T>(xs: T[]) => xs[int(0, xs.length - 1)];
  const perm = pick([[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]), signs = [0, 1, 2].map(() => pick([1, -1]));
  const us = BASES[int(0, 1)].map((v) => perm.map((p, i) => new Q(signs[i] * v[p], 3))).sort(() => r() - 0.5);
  const rot = r() < 0.5, sv = rot ? pick([[30, 15], [45, 15], [45, 30]]) : pick([[9, 6], [9, 3], [6, 3]]);
  const [s1, s2] = [pick([1, -1]), pick([1, -1])];
  const vs = rot ? (r() < 0.5 ? [[3, 4], [-4, 3]] : [[4, 3], [3, -4]]).map((v, k) => v.map((x) => new Q((k ? s2 : s1) * x, 5))) : (r() < 0.5 ? [[1, 0], [0, 1]] : [[0, 1], [1, 0]]).map((v, k) => v.map((x) => new Q((k ? s2 : s1) * x)));
  const A = [0, 1, 2].map((i) => [0, 1].map((j) => us[0][i].mul(vs[0][j]).mul(new Q(sv[0])).add(us[1][i].mul(vs[1][j]).mul(new Q(sv[1]))).toString()));
  const S = (v: Q[]) => v.map(String), src = (page: number) => ({ page, lecture: "14-1" });
  return {
    id: `gen-svd-${seed}`, lecture: params.lecture ?? "14-1", topic: "svd", difficulty: 3, type: "multistep", seed,
    prompt: `Find an SVD $A=U\\Sigma V^T$ of $A=${texMatrix(A)}$.`, given: { A, v1: S(vs[0]), u3: S(us[2]) }, answer: null,
    steps: [
      { prompt: "Step 1: the singular values $\\sigma_1\\ge\\sigma_2$:", type: "vector", answer: sv.map(String), task: { op: "singular-values", A: "$A" },
        explanation: `$A^TA$ has eigenvalues $${sv[0] ** 2}$ and $${sv[1] ** 2}$; take square roots, largest first.`, source: src(4) },
      { prompt: "Step 2: $\\vec v_1$, the unit eigenvector of $A^TA$ for the largest eigenvalue:", type: "vector", answer: S(vs[0]), task: { op: "normalize", v: "$v1" }, check: { kind: "unit-multiple" },
        explanation: "Row reduce $A^TA-\\sigma_1^2I$ and normalize.", source: src(4) },
      { prompt: "Step 3: $\\vec u_1=A\\vec v_1/\\sigma_1$:", type: "vector", answer: S(us[0]), task: { op: "normalize-Av", A: "$A", v: "$v1" }, check: { kind: "unit-multiple" },
        explanation: "$\\|A\\vec v_1\\|=\\sigma_1$, so you already know the denominator.", source: src(5) },
      { prompt: "Step 4: rank $2<3$, so extend $\\{\\vec u_1,\\vec u_2\\}$: a unit vector $\\vec u_3$ orthogonal to both:", type: "vector", answer: S(us[2]), task: { op: "normalize", v: "$u3" }, check: { kind: "unit-multiple" },
        explanation: "Only needed in the \"worst case\" $r<m$: solve for a vector orthogonal to $\\vec u_1,\\vec u_2$ (a null space), then normalize.", source: src(5) },
      { prompt: "Step 5: $U$, $\\Sigma$ and $V^T$:", type: "matrices",
        answer: { U: [0, 1, 2].map((i) => us.map((u) => u[i].toString())), S: [[String(sv[0]), "0"], ["0", String(sv[1])], ["0", "0"]], Vt: vs.map(S) }, check: { kind: "svd", A: "$A" },
        explanation: "$\\Sigma$ is $3\\times2$, the same size as $A$. $V^T$ has the $\\vec v$'s as rows.", source: src(5) },
    ],
    explanation: "Singular values, right singular vectors, left singular vectors (extended to a basis), assemble.", source: src(3),
  };
}

export const generators: Record<string, (seed: number, params?: any) => Question> = { orthodiag, elim2, rref: rrefGen, solset, interp, matmul: matmulGen, inverse2, inverse3, linext, lu: luGen, cofactor3, indep, coords, nullcol, eigen, diag, markov, projline: projLine, fourier: fourierGen, gs: gramSchmidt, qr: qrGen, projplane: projPlane, lsline: lsLine, svals, svd: svdGen };
