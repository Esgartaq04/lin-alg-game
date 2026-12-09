# Question bank schema

Types: `src/engine/types.ts`. Checks and ops: `src/engine/check.ts`, `src/engine/linalg.ts`. Working example: `questions/13-1.json`.

One file per lecture: `questions/<lecture-id>.json`. The game discovers files by glob, so adding a lecture means adding this file plus `content/<id>.md`; no code changes, unless the lecture needs a brand-new generator.

## File

```ts
interface QuestionFile {
  lecture: string;                 // "13-1"
  questions: Question[];
  generators?: GeneratorRef[];     // procedural practice for this lecture
  boss: string;                    // id of the dungeon boss (a multistep question)
}
```

## Question

```ts
interface Question {
  id: string;                      // "13-1-q007", unique across the bank
  lecture: string;
  topic: string;                   // slug from the content file's `topics`
  difficulty: 1 | 2 | 3;           // 1 recall/recognize, 2 one computation, 3 multi-step/exam
  type: "mc" | "tf" | "numeric" | "vector" | "matrix" | "vectors" | "multiset" | "multistep";
  prompt: string;                  // Markdown + KaTeX ($…$, $$…$$)
  answer: Answer;                  // shape depends on type, see below
  check?: Check;                   // how to grade; default "exact" for the type
  task?: Task;                     // machine-readable computation; `npm run validate` recomputes it
  explanation: string;             // shown after every answer (Markdown + KaTeX)
  source: { page: number; lecture?: string };  // displayed "13-1, p.9"; lecture defaults to own
  mistakes?: string[];             // mistake ids this question probes (see mistakes.json)
  exam_style?: boolean;            // eligible for region bosses
  extra?: boolean;                 // beyond the notes
}
```

Numbers in answers are **strings** so they stay exact: `"-1/2"`, `"7"`, `"sqrt(5)/5"`, `"4/(3*sqrt(5))"`. Player input accepts fractions, decimals (within 10⁻³ relative), `sqrt(…)` or `√`, and implicit products (`3sqrt(5)`). Validate grades stored answers at 10⁻⁹ and mc distractors at the player tolerance (a distractor must fail even for a lenient grader). Multistep questions put their data in `given` and refer to it as `"$A"`.

### By type

| type | `answer` | default check | notes |
|---|---|---|---|
| `mc` | index into `choices` | exact | `choices: {text?, value?, mistake?}[]`; a `value` is rendered as math. With a `task`, every choice needs a `value` |
| `tf` | `true \| false` | exact | `why` (required): the reason, shown after answering |
| `numeric` | `"7/2"` | value-equal | |
| `vector` | `["-1","-1/2","1"]` | exact | |
| `matrix` | `[["1","0"],["0","1"]]` | exact | |
| `matrices` | `{ "P": [[…]], "D": [[…]] }` | exact | named matrices, e.g. for `orthogonal-diagonalization`, `qr` ({Q,R}), `svd` ({U,S,Vt}) |
| `param` | `{ "p": [...], "dirs": [[...], ...] }` | `solution-set` | $ec x=ec p+sec d_1+tec d_2+\cdots$; the player chooses how many parameters |
| `vectors` | list of vectors | exact | for bases; usually paired with `basis-of` |
| `multiset` | `["-2","7","7"]` | multiset | order-free list (eigenvalues) |
| `multistep` | n/a | per step | `given` + `steps: Step[]` |

### Checks (property-based, not string matching)

```ts
type Check =
  | { kind: "exact" }                                   // entrywise value-equal
  | { kind: "multiset" }                                // any order, multiplicities matter
  | { kind: "scalar-multiple" }                         // any nonzero multiple (eigenvectors)
  | { kind: "unit-multiple" }                           // ± the unit vector
  | { kind: "basis-of"; space: Task }                   // right size, L.I., spans the space
  | { kind: "orthonormal-basis-of"; space: Task }       // + orthonormal
  | { kind: "orthogonal-diagonalization"; A: Ref }      // PᵀP=I, D diagonal, PDPᵀ=A
  | { kind: "diagonalization"; A: Ref }                 // P invertible, D diagonal, AP=PD
  | { kind: "solution-set"; A: Ref; b: Ref }            // particular + null basis describe same set
  | { kind: "orthogonal-basis-of"; space: Task }        // basis + pairwise orthogonal (any lengths)
  | { kind: "extends-independent"; vs: Ref }            // one vector that keeps vs independent
  | { kind: "qr"; A: Ref }                              // QᵀQ=I, R upper triangular with positive diagonal, QR=A
  | { kind: "svd"; A: Ref };                            // U, Vᵀ orthogonal, Σ same size as A, decreasing diagonal, UΣVᵀ=A
```

### Tasks (what `validate` recomputes)

`{ "op": "<engine op>", ...args }`; args may reference `given` with `"$A"`. The ops are the `ops` table at the bottom of `src/engine/linalg.ts`. Ops returning a word (`classify`, `form`, `triangular`) are graded by exact string match; give such mc choices both `text` and `value`.

`npm run validate`:
- question with `task`: recompute, then grade the stored `answer` with the question's own `check`. For `mc`, the correct choice must pass and **every distractor must fail**.
- question without `task` (conceptual `mc`/`tf`): structural checks only (valid index, distinct choices, page ≤ lecture page count, KaTeX parses). Reported as a count so nothing hides.
- every generator: run 200 seeds, verify each instance with an independent recomputation.

### Multistep (bosses)

Steps follow the notes' own step names. Each step is graded against `given`, not against the player's earlier answer, and after each step the game shows the canonical answer and continues from it. So one slip costs one phase, not the whole fight.

```ts
interface Step { prompt: string; type: Question["type"]; answer: Answer; check?: Check; task?: Task; explanation: string; source: {page: number} }
```

### Generators

```ts
interface GeneratorRef { id: string; topic: string; difficulty: 1|2|3; params?: object }
```
Generators live in `src/engine/generators/` (code), one per skill, reused across lectures. Example: `orthodiag` picks small integer eigenvalues and an orthogonal P from a table of "nice" orthonormal bases (rational ones such as (1/3)(1,2,2), (1/3)(2,1,-2), …, plus √2/√5 ones), so A = PDPᵀ has integer entries. Instances carry their seed so a missed one comes back identical in review.

## Examples (13-1)

```json
{
  "lecture": "13-1",
  "boss": "13-1-boss",
  "generators": [
    { "id": "is-symmetric", "topic": "symmetric-matrices", "difficulty": 1 },
    { "id": "orthodiag", "topic": "orthogonal-diagonalization", "difficulty": 3, "params": { "n": 3, "repeated": true } }
  ],
  "questions": [
    {
      "id": "13-1-q001", "lecture": "13-1", "topic": "spectral-theorem", "difficulty": 1, "type": "tf",
      "prompt": "If $A$ is any $n\\times n$ matrix, eigenvectors of $A$ for distinct eigenvalues are orthogonal.",
      "answer": false,
      "why": "Only for symmetric $A$. In general we can only say they are linearly independent.",
      "explanation": "Spectral theorem (b) needs $A=A^T$.",
      "source": { "page": 5 }, "mistakes": ["assume-orthogonal-eigvecs-nonsymmetric"]
    },
    {
      "id": "13-1-q002", "lecture": "13-1", "topic": "orthogonal-diagonalization", "difficulty": 2, "type": "mc",
      "prompt": "$\\vec v=\\begin{bmatrix}-1\\\\-\\tfrac12\\\\1\\end{bmatrix}$ spans the $(-2)$-eigenspace of a symmetric $A$. Which vector goes in $P$?",
      "choices": [
        { "text": "$\\begin{bmatrix}-2/3\\\\-1/3\\\\2/3\\end{bmatrix}$" },
        { "text": "$\\begin{bmatrix}-1\\\\-1/2\\\\1\\end{bmatrix}$", "mistake": "forget-normalize" },
        { "text": "$\\begin{bmatrix}-2/3\\\\1/3\\\\2/3\\end{bmatrix}$", "mistake": "sign-slip" }
      ],
      "answer": 0,
      "task": { "op": "normalize", "v": ["-1", "-1/2", "1"] }, "check": { "kind": "unit-multiple" },
      "explanation": "$\\|\\vec v\\|=\\tfrac32$, so $\\vec u=\\tfrac23\\vec v$.",
      "source": { "page": 10 }
    },
    {
      "id": "13-1-boss", "lecture": "13-1", "topic": "orthogonal-diagonalization", "difficulty": 3, "type": "multistep",
      "prompt": "Orthogonally diagonalize $A=\\begin{bmatrix}3&-2&4\\\\-2&6&2\\\\4&2&3\\end{bmatrix}$.",
      "given": { "A": [["3","-2","4"],["-2","6","2"],["4","2","3"]] },
      "steps": [
        { "prompt": "Step 1: eigenvalues of $A$.", "type": "multiset", "answer": ["-2","7","7"],
          "task": { "op": "eigenvalues", "A": "$A" }, "explanation": "…", "source": { "page": 8 } },
        { "prompt": "Step 2: a basis for the $7$-eigenspace.", "type": "vectors", "answer": [["-1/2","1","0"],["1","0","1"]],
          "check": { "kind": "basis-of", "space": { "op": "eigenspace", "A": "$A", "lambda": "7" } }, "explanation": "…", "source": { "page": 9 } },
        { "prompt": "Step 3: an orthonormal basis for the $7$-eigenspace.", "type": "vectors",
          "answer": [["-1/sqrt(5)","2/sqrt(5)","0"],["4/(3*sqrt(5))","2/(3*sqrt(5))","5/(3*sqrt(5))"]],
          "check": { "kind": "orthonormal-basis-of", "space": { "op": "eigenspace", "A": "$A", "lambda": "7" } }, "explanation": "…", "source": { "page": 10 } },
        { "prompt": "Assemble $P$ and $D$.", "type": "matrix", "answer": { "P": "…", "D": "…" },
          "check": { "kind": "orthogonal-diagonalization", "A": "$A" }, "explanation": "…", "source": { "page": 12 } }
      ],
      "explanation": "…", "source": { "page": 8 }, "exam_style": true
    }
  ]
}
```
(The real boss also has the (−2)-eigenspace and normalization phases; trimmed here.)

## Mistakes catalog

`questions/mistakes.json`: `{ id, name, description, source? }`, e.g. `forget-normalize`, `assume-orthogonal-eigvecs-nonsymmetric`, `transpose-order` ((AB)ᵀ = AᵀBᵀ), `basis-from-rref-columns` (8-2 p.6: taking columns of R instead of A), `nullity-is-vector-length` (8-2 p.11). Distractors and missed questions are tagged with these ids, so the weak-spots screen can say *which* mistakes you keep making, not only which topics.
