# Linear Algebra Quest

A retro dungeon crawler that teaches and tests a semester of linear algebra (UIC Math 310), built from a set of lecture notes. Each lecture is a dungeon: monsters ask quick questions, and the boss is a multistep problem done the way the notes do it. Units are regions with an exam-style region boss.

## Play

```
npm install
npm run dev
```

Or with Docker (static build served by nginx):

```
docker build -t lin-alg-game .
docker run --rm -p 8080:80 lin-alg-game
```

Open the printed URL (or localhost:8080 for Docker). The world map lists every dungeon by region. Arrows/WASD move (on touch screens, an on-screen pad), **J** opens the journal (mastery, weakest topics, mistakes, codex), **M** returns to the map. `?lecture=13-1` in the URL jumps straight into a dungeon.

- After every answer you see the right answer, the reasoning, and the page of the notes it comes from.
- A missed question comes back until you get it right twice, and every question you've seen comes back on later days (1, 2, 4, 8, 16 days).
- **Cram sprint** (from the map): 12 questions over the lectures you pick, overdue and weakest first.
- Progress is saved in the browser (localStorage).

## Content

| Path | What |
|---|---|
| `content/<id>.md` | What each lecture says: definitions, theorems, procedures, worked examples, errors found in the notes |
| `content/verify/<id>.py` | sympy script recomputing every worked example in that lecture |
| `questions/<id>.json` | Question bank (format: `questions/SCHEMA.md`) |
| `questions/mistakes.json` | Catalog of common mistakes the questions are tagged with |
| `src/engine/` | Exact arithmetic, linear algebra ops, answer checking, problem generators |
| `src/game/` | The game (Phaser for the map, DOM + KaTeX for questions) |

Answers are checked by their properties (any basis of the right space, any valid P and D, eigenvalues in any order, decimals within 0.1%), not by matching text.

## Checks

```
npm test            # engine, grading and progress tests
npm run validate    # recompute every stored answer; run every generator 200 times
npm run typecheck
pip install -r requirements.txt && for f in content/verify/*.py; do python "$f"; done
```

GitHub Actions runs all of these on every push (`.github/workflows/ci.yml`). `npm run build` produces a static site in `dist/`.

## Adding a lecture

Add `content/<id>.md` (format in `content/TEMPLATE.md`) and `questions/<id>.json`, then run `npm run validate`. No code changes unless the lecture needs a new kind of computation (an op in `src/engine/linalg.ts`) or a new problem generator.

All art is drawn in code (`src/game/art.ts`).
