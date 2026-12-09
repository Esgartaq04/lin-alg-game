# Linear algebra retro RPG

A browser game that teaches and tests a semester of UIC Math 310 (Linear Algebra; textbooks Lay and Kuttler/Lyryx), built from the user's lecture notes.

## Status
- Phase 1 (content extraction): all 31 lectures done (2026-12-08), every `content/verify/*.py` passes. Approved by the user; committed on branch `phase-1-content`. Errors found in the notes are summarized in `content/index.md`.
- Phase 2 (question bank): all 31 lectures have `questions/<id>.json` (411 questions, a multistep boss each, 25 generators in `src/engine/generators.ts`). `npm run validate` recomputes every stored answer and 200 instances of each generator.
- Phase 3 (game): playable (`npm run dev`). World map by unit (lectures in course order) → dungeons (monsters ask bank questions plus single steps of generated problems; a miss heals the monster), multistep bosses with generated retries, practice altar, region bosses (3 `exam_style` problems, unlocked when the unit is cleared), cram sprints, review by session and by day (boxes 1/2/4/8/16 days), journal (lecture mastery, weakest topics course-wide, mistakes, codex with study mode), touch pad, localStorage save. All dungeons share one map layout.

## Layout
- `MATH218 Optional Lecture Notes/`: source PDFs (the user's spec calls this `notes/`). Filenames say "218" but the notes are Math 310. 31 lectures, 430 pages.
- `reference/`: syllabus, homework, exams, if the user adds it. Not present yet.
- `content/<id>.md`: extracted lecture content, format in `content/TEMPLATE.md`. `content/index.md`: lecture order, units, dependencies.
- `content/verify/<id>.py`: sympy script that recomputes every worked example in that lecture with `assert`s.
- `questions/<id>.json`: question bank, schema in `questions/SCHEMA.md`. `questions/mistakes.json`: mistake catalog.
- `tools/render_pages.py`: render a PDF's pages to PNG for reading.

## Conventions
- **Lecture id** = the `X-Y` in the filename (`13-1`). Order by `(X, Y)` numerically, never alphabetically.
- **Read the notes visually.** Handwritten PDFs have a handwriting-recognition text layer that mangles math: ignore it. Render pages (`.venv/Scripts/python tools/render_pages.py <pdf> <outdir>`) and read the PNGs. 8-2 is typed LaTeX: its text layer is usable, but still check pages visually.
- **Verify everything.** Every worked example gets recomputed in `content/verify/<id>.py`. Anything that doesn't check out goes in the content file's "Possible errors in the notes" table (page, written, correct, impact). Never copy an error into questions or the game.
- **Stick to the notes.** Anything beyond them is tagged `extra`.
- **Page numbers** are PDF page numbers (title page = p. 1), cited everywhere as "13-1, p.9".
- **Topic slugs** are global kebab-case, declared in each content file's frontmatter `topics`. Questions, mastery and the codex use them.
- **Codex headings** in content files: `### <def|thm|fact|proc>:<slug> — Name (p. N)`. The game parses this format; keep it exact.
- **Same codex slug in two lectures = same concept revisited** (e.g. `def:rank` in 2-2 and 8-2). The codex groups by slug and shows each lecture's wording; don't rename to make them unique.
- **`sections.lay` / `sections.kuttler`** are display-only and may be a list or a string (many title pages give page ranges, not section numbers).
- **Never cite the textbooks from memory.** Only what the notes say or what code can check goes in content files.
- **Content lives in data files**, not code. Adding a lecture = adding `content/<id>.md` + `questions/<id>.json`. Only a new kind of computation needs code (an engine op or generator).
- **Answers are checked by properties** (any nonzero multiple of an eigenvector, any orthonormal basis of the eigenspace, eigenvalues in any order), never by string match. Exact numbers are stored as strings (`"-1/2"`, `"sqrt(5)/5"`).
- **Art is original**: drawn in code (`src/game/art.ts`, 16×16 palette grids) or CC0. Nothing from real games. UI font is the system monospace (no font files).
- Skip lectures that already have `content/<id>.md` (Phase 1 is resumable).

## Environment
- Python venv for verification and PDF rendering: `python -m venv .venv && .venv/Scripts/python -m pip install sympy pymupdf`.
- CI: `.github/workflows/ci.yml` runs typecheck, tests, validate, every `content/verify/*.py` and the build on each push. Python deps: `requirements.txt`.
- Node 22. `npm test` (Vitest), `npm run validate` (recomputes every stored answer; runs `.ts` directly via Node's type stripping, so imports use `.ts` extensions), `npm run typecheck`. `npm run dev` / `npm run build` (Vite; static `dist/` for Vercel). Game code in `src/game/`: Phaser draws the map, the DOM overlay (`#ui`) does questions and KaTeX.
- Engine numbers: exact rationals (`Q`) for computation, floats with relative tolerance for grading. `eigenvalues` handles rational eigenvalues only; extend it when a lecture needs irrational ones.
