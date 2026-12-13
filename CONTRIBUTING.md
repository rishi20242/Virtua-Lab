# Contributing to Virtual Math Lab

Thanks for wanting to help. This project exists so that a Class 10 student with a cheap phone and a link can
*see* mathematics move. Everything below protects that.

- [Ways to contribute](#ways-to-contribute)
- [Ground rules](#ground-rules)
- [Fork-first workflow](#fork-first-workflow)
- [Development setup](#development-setup)
- [Building a lab](#building-a-lab)
- [Concept Intro standard](#concept-intro-standard)
- [Code style](#code-style)
- [Testing before a PR](#testing-before-a-pr)
- [Pull request checklist](#pull-request-checklist)
- [Reporting bugs](#reporting-bugs)
- [Translations](#translations)
- [Commit & branch conventions](#commit--branch-conventions)
- [Code of conduct](#code-of-conduct)
- [Licence of contributions](#licence-of-contributions)

---

## Ways to contribute

| Contribution | Difficulty | Where to start |
| --- | --- | --- |
| Report a confusing lab or a wrong formula | easy | open an issue with a share link |
| Fix copy, typos, hints | easy | `src/data/syllabus.data.ts`, lab intros |
| Add a missing lab | medium | follow [Building a lab](#building-a-lab) |
| Improve pedagogy of an existing intro | medium | `src/labs/*Intro` |
| Write tests for a lab engine | medium | `src/labs/*` pure functions |
| Add Tamil translations | medium | see [Translations](#translations) |
| Accessibility pass | hard | roadmap 5.4 |
| Backend / LMS work | hard | roadmap v2.0 |

If you plan anything larger than a typo, **open an issue first** so two people do not build the same thing.

---

## Ground rules

1. **Never break the anonymous path.** The app must keep working with no account, no network and a single URL.
2. **No new runtime dependencies without discussion.** The bundle is already dominated by three.js.
3. **No tracking, no ads, no analytics SDKs.** Not now, not "just for debugging".
4. **Mathematics must be correct.** If you are unsure, say so in the PR and cite a textbook page or a derivation.
5. **Light theme only.** No dark mode, no neon, no glassmorphism.
6. **Respect the student's device.** Bounds, DPR caps and frame budgets are not suggestions.

---

## Fork-first workflow

> **You do not have — and do not need — write access to `rishi20242/Virtua-Lab`.**
> Clone your own fork, push to your own fork, and open a pull request. The canonical `main` is PR-only.

```bash
# 1. Fork on GitHub, then clone YOUR fork (not the upstream)
git clone https://github.com/<your-username>/Virtua-Lab.git
cd Virtua-Lab

# 2. Track the canonical repo as read-only "upstream"
git remote add upstream https://github.com/rishi20242/Virtua-Lab.git
git remote set-url --push upstream DISABLED   # makes an accidental upstream push fail

# 3. Install and run
npm install
npm run dev

# 4. Work on a branch in your fork
git switch -c fix/whiteboard-clear

# 5. Publish to YOUR fork and open a PR
git push -u origin fix/whiteboard-clear
```

| Remote | Purpose | Push allowed? |
| --- | --- | --- |
| `origin` | Your fork on GitHub | ✅ yes — this is your workspace |
| `upstream` | `rishi20242/Virtua-Lab` | ❌ never — changes arrive by pull request |

The step-by-step walkthrough (sync, rebase, review, troubleshooting) is in
**[`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md)**.

### For maintainers

Recommended repository settings on GitHub:

- **Branch protection on `main`:** require a pull request, require the `CI / Typecheck & build` check, dismiss stale
  approvals, block force pushes, and do not allow direct pushes (including your own).
- Enable **private vulnerability reporting** (Security tab) so [`SECURITY.md`](SECURITY.md) works.
- Enable **Discussions** only if you intend to answer them; otherwise the issue templates are enough.

---

## Development setup

Requirements: **Node 20+**, npm 10+ (see `.nvmrc`).

```bash
git clone https://github.com/<your-username>/Virtua-Lab.git   # your fork
cd Virtua-Lab
npm install
npm run dev
```

Useful scripts:

| Command | Purpose |
| --- | --- |
| `npm run dev` | Vite dev server (default port 4327) |
| `npm run typecheck` | `tsc --noEmit` — must be clean |
| `npm run build` | production build to `dist/` |
| `npm run preview` | serve the production build |

Port override: `npm run dev -- --port 5180 --strictPort`.

Editor: TypeScript strict mode is on. Prefer VS Code with the TypeScript and Tailwind CSS IntelliSense
extensions (there is no ESLint config yet — see roadmap v1.0).

---

## Building a lab

A lab is three components in one file, plus four registrations. Read
[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) first — especially the lab contract and the store section.

### 1. Choose the concept and the id

Take the id from `LabId` in `src/data/syllabus.data.ts` (e.g. `ch2.3`). One sub-concept per lab. If you need two
manipulatives, ship two labs.

### 2. Write the engine first

Pure functions, no React, no three.js:

```ts
export function nthTerm(a: number, d: number, n: number): number {
  return a + (n - 1) * d;
}

export function sumToN(a: number, d: number, n: number): number {
  return (n / 2) * (2 * a + (n - 1) * d);
}
```

These are the only parts future tests can exercise headlessly, and the parts teachers can trust.

### 3. Build the scene

- Render **inside** the shared `<Canvas>`; import primitives from three via JSX.
- Use `LabelPin` for every floating label (never raw `Html`).
- Keep meshes bounded: derive counts from clamped integers.
- Animate with `useFrame` + refs, not React state.

### 4. Build the controls

- Left panel, `space-y-2.5`, `rounded-2xl` cards, orange accent for the active control.
- Every free-text number goes through `ValidatedNumberField` with explicit `min`/`max`.
- Every slider must have a visible numeric readout.
- Include a reset action.

### 5. Add the store slice

- Interface, default, setters with clamping (`Number.isFinite` + `Math.min/max`).
- Add to `CanvasState`, the creator defaults, and **`temporal(...).partialize`**.
- Add an optional field to `SharePayload` / `ShareableState`, `buildSharePayload`, and hydration in `MainLayout`.

### 6. Register

- `LABS[id] = { scene, controls, intro }` in `src/App.tsx`.
- Flip `status` to `'Live lab'` and write a short, imperative `hint` ("Drag point D · Scroll to zoom").

### 7. Prove it

Run the [pre-PR checks](#testing-before-a-pr), then manually: extremes, garbage input, share/reopen, mobile drawer,
and a mid-lab chapter switch.

---

## Concept Intro standard

Every lab's right-hand panel must contain, in this order:

1. **Label** — `CONCEPT INTRO · CH x.y` with the lightbulb icon.
2. **Title** — one human sentence, not the textbook heading.
3. **Lineage** — `Concept · Samacheer Kalvi Class 10, Ch n`.
4. **The big idea** — 2–4 sentences a 15-year-old would read voluntarily.
5. **The formula** — KaTeX, display mode, using the lab's live values where possible.
6. **A real-world technical example** — an actual engineering/economic situation, specific enough to be interesting
   (a vending machine's fixed coil cycle; currency conversion *then* GST, not the reverse).
7. **"Try this in the lab"** — three numbered prompts that produce a discovery, not a definition.
8. **"Right now in your …"** — a live KaTeX card reflecting the student's current state.

Tone: direct, warm, zero condescension. No emoji in body copy (icons are fine). Define jargon on first use.

---

## Code style

- **TypeScript strict.** No `any` unless interfacing with a library type hole, and then comment why.
- **Components:** function components, named exports for lab triplets, default export for shared components.
- **Naming:** `*LabScene`, `*LabControls`, `*LabIntro`; engines named after the mathematics (`shoelaceArea`).
- **Styling:** Tailwind utility classes inline; arbitrary sizes follow the existing scale (`text-[12.5px]`).
- **Colours:** use the semantic palette — orange = accent/active, blue = input, green = verified output,
  red = violation. Never introduce new brand colours.
- **Comments:** explain *why*, not *what*. Section banners (`// ---`) are used per file; follow them.
- **No dead code, no commented-out blocks, no `console.log`** in committed code (errors are fine).

---

## Testing before a PR

There is no test suite yet (see roadmap v1.0). Until then, every PR must pass:

```bash
npm run typecheck     # 0 errors
npm run build         # successful, static output
```

And a manual pass:

- [ ] Open the lab from the landing page and by direct hash link.
- [ ] Drag every slider to both extremes.
- [ ] Type `abc`, `-`, `.`, `1e999`, and an out-of-range number into each field.
- [ ] Share the link, reopen it in a private window, confirm the scene matches.
- [ ] Reload: no stale state leaks between labs.
- [ ] Resize to 360 px wide: drawer and bottom sheet usable.
- [ ] Undo/redo across both lab changes and whiteboard strokes.
- [ ] If you touched the whiteboard: draw, clear mid-stroke, draw again — no ghost ink.

If your PR adds pure maths, include a small Node harness in the PR description showing the cases you checked
(inputs and expected outputs). Reviewers will re-run it.

---

## Pull request checklist

- [ ] One logical change; PR title states the user-visible outcome.
- [ ] `typecheck` and `build` pass locally.
- [ ] Screenshot or short screen recording attached (3D changes need visual proof).
- [ ] No new dependencies, or the PR explains why.
- [ ] Accessibility: keyboard reachable, labels present, contrast acceptable.
- [ ] Mobile checked at 360 px and 768 px.
- [ ] Docs updated (`README.md` lab table, `docs/ARCHITECTURE.md` if architecture changed).
- [ ] No secrets, keys, personal data, or school-identifying screenshots.

---

## Reporting bugs

A useful bug report contains:

1. **What you expected** vs **what happened**.
2. **The share link** — it encodes the exact scene, which is usually the whole reproduction.
3. Device, OS, browser version, and whether WebGL is hardware-accelerated.
4. Console errors (DevTools → Console), if any.
5. A screenshot when the issue is visual.

For maths errors, cite the textbook page or show the correct derivation. "This looks wrong" is not actionable;
"`AD/DB` should be `2/3` here, not `3/2`" is.

Security or privacy issues: do **not** open a public issue. Follow [`SECURITY.md`](SECURITY.md) and use GitHub's
private vulnerability reporting.

---

## Translations

- Strings will move to typed dictionaries under `src/i18n/` (roadmap 5.5). Until then, open an issue rather than
  hard-coding translated text.
- Tamil is the first target language. Mathematical terminology matters more than literary fluency — prefer the
  terms used in the Tamil-medium textbook.
- Keep formulas language-neutral; translate the surrounding prose and captions.
- Do not translate variable names or KaTeX.

---

## Commit & branch conventions

Branches: `lab/<chapter>-<slug>`, `fix/<slug>`, `docs/<slug>`, `chore/<slug>`.

Commits follow Conventional Commits:

```
feat(lab): add Ch 2.3 arithmetic progression lab
fix(whiteboard): prevent stale repaint after clear
docs: document share payload schema
```

Keep commits reviewable. Squash fixups before requesting review.

---

## Code of conduct

Be respectful, assume good faith, and critique the work rather than the person. Harassment, discrimination and
dismissiveness have no place here. See [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) for the full policy and reporting
route.

---

## Licence of contributions

By submitting a pull request you agree that your contribution is licensed under the project's **MIT License**
(inbound = outbound). Do not contribute code or assets you do not have the right to license.
