# Virtual Math Lab

**Interactive 3D mathematics labs for Samacheer Kalvi Class 10 — zero login, zero backend, 100 % client-side.**

![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-r170-000000?logo=three.js&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-3.4-06B6D4?logo=tailwindcss&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-16A34A)

[![CI](https://github.com/rishi20242/Virtua-Lab/actions/workflows/ci.yml/badge.svg)](https://github.com/rishi20242/Virtua-Lab/actions/workflows/ci.yml)
![PRs welcome](https://img.shields.io/badge/PRs-welcome-16A34A)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/rishi20242/Virtua-Lab)

![Virtual Math Lab landing page](docs/images/landing.png)

---

## Table of contents

1. [The problem](#the-problem)
2. [The approach](#the-approach)
3. [What exists today](#what-exists-today)
4. [Lab catalogue](#lab-catalogue)
5. [Quick start](#quick-start)
6. [How the workspace works](#how-the-workspace-works)
7. [Architecture at a glance](#architecture-at-a-glance)
8. [Tech stack](#tech-stack)
9. [Project layout](#project-layout)
10. [Design language](#design-language)
11. [Reliability guardrails](#reliability-guardrails)
12. [Honest limitations](#honest-limitations)
13. [Roadmap](#roadmap)
14. [Contributing](#contributing)
15. [License & disclaimer](#license--disclaimer)

---

## The problem

Class 10 geometry, trigonometry and functions are **spatial** subjects taught on **flat paper**. A student reads

> "The vertical line test: a relation is a function if no vertical line meets its graph more than once."

…and memorises it. Nothing in a textbook lets them *drag the line* and watch a circle fail while a parabola passes.

Meanwhile, most "EdTech" solutions demand an account, a phone number, an app install, a subscription, a school
contract, or a stable 4G connection. In a Tamil Nadu government classroom, that is three too many preconditions.

**Virtual Math Lab takes the opposite bet:** the physics of the browser are enough.

| Constraint | Consequence |
| --- | --- |
| No accounts | Nothing to sign up for, nothing to leak |
| No backend | Nothing to host, nothing to pay for, nothing to go down |
| Share by URL | The *entire* scene compresses into the link |
| Works on a projector, a laptop, a phone | One codebase, responsive down to 360 px |
| Free and open source | Schools can fork, translate, and self-host |

---

## The approach

Four design decisions carry the whole product:

### 1. Lab = 3D scene + controls + pedagogy panel

Every sub-concept is a **self-contained module** exporting three components: `*Scene`, `*Controls`, `*Intro`.
The scene renders inside one shared `<Canvas>`; the controls drive a Zustand slice; the intro panel explains
the mathematics, shows the live formula with KaTeX, and grounds it in a real-world engineering example.

The module owns its mathematics as **pure functions** (`applyMachine`, `specialHits`, `validateMapping`, …) so the
engine can be reasoned about — and unit-tested — without touching React or WebGL.

### 2. State lives in the URL

There is no database. The lab's scientific state (plane coefficients, polygon vertices, mapping arrows, hypothesis
counts, even the 2D whiteboard strokes) is serialised to JSON, compressed with **lz-string**, and appended to the
hash:

```
https://<host>/#lab/ch4.3&share=N4IgzgLg...
```

Open the link on any device and you see **the exact same triangle, the exact same annotations**. No cookies, no
session, no server round-trip. This is the single feature teachers ask for most: *"send me what you drew."*

### 3. The teacher layer is a first-class citizen

A transparent, 2D whiteboard sits above the 3D canvas: pen, eraser, rectangle, circle, arrow, five sizes. Strokes
live in the same temporal store as the lab maths, so **Undo/Redo covers both the geometry and the handwriting**.
Auto-rotate ("Spin") and high-contrast labels are built for projection.

### 4. Pills are manipulable, not decorative

Every in-scene label — a formula card, a verdict chip, an `adjacent d` tag — is a **draggable, resizable pill**
tethered to its anchor by a dashed orange thread. Overlapping labels are the #1 readability problem in 3D teaching
visuals; rather than guess at layout, the lab hands layout control to the teacher.

---

## What exists today

**15 live labs · 8 chapters · 29 source files · ~7,600 lines · zero placeholders.**

| Thales / BPT — Ch 4.3 | Cylinder nets — Ch 7.2 |
| --- | --- |
| ![Thales theorem lab](docs/images/thales.png) | ![Cylinder nets lab](docs/images/nets.png) |

*Left panel drives the mathematics, the centre is the shared 3D canvas, the right panel teaches the concept.
Every floating label is a draggable, resizable pill tethered to its anchor.*

### Landing page
- Brand strip, hero, "8 chapters" grid with live/stub status per card.
- Hash-based deep links: every lab has its own URL.

### Workspace shell
- Three resizable regions: **left controls**, centre **3D viewport**, right **Concept Intro**.
- Panels drag wider/narrower (hover the seam, double-click to reset) and the widths persist in `localStorage`.
- Full undo/redo (60-step history) across lab state **and** whiteboard strokes.
- Share button copies a compressed permalink of the current scene.
- Responsive: collapsible chapter drawer on tablets/phones, Concept Intro becomes a bottom sheet.

### Chapter navigator
- Auto-groups sub-labs under a collapsible **Chapter 1 · Relations & Functions** card with a lab count badge.
- Status badges (`Live lab` / `Stub`); stub deep-links fall back to the landing page rather than erroring.

### The whiteboard
- Pressure-free freehand ink via `perfect-freehand`, plus rectangle, circle and arrow stamps.
- Eraser hit-tests committed strokes; Clear wipes the bitmap synchronously (no ghost ink).

### Share links
- `#lab/<id>&share=<lz-string>` — backward compatible with the older `#share=…` shape.
- Optional payload fields let old links keep working as new labs are added.
- Stroke history capped at the last 80 strokes to keep URLs short.

---

## Lab catalogue

All entries below are **live** and reachable from the landing page or by hash route.

| # | Chapter | Lab | Core concept | What the student can do |
| --- | --- | --- | --- | --- |
| 1 | 1.2 | **Ordered Pairs** | `(3, 6) ≠ (6, 3)` | Move row/seat sliders; compare orange `(x, y)` against blue `(y, x)` on a theatre-seat grid |
| 2 | 1.3 | **Cartesian Product** | `A × B` | Set `p`, `q` (and `r` on Z), toggle the 3D lattice; count pairs |
| 3 | 1.5 | **Function Machine** | Rules and I/O tables | Choose `2x+3`, `x²`, `x÷2` or a custom `mx+c`; send `x` through and read `f(x)` |
| 4 | 1.6 | **Vertical Line Test** | Function? / one-one? | Sweep a vertical line over three graphs, then flip to horizontal mode to test injectivity |
| 5 | 1.7 | **Relations & Functions** | Domain, co-domain, range | Drag arrows between sets A and B; live verdict on function / one-one / onto |
| 6 | 1.8 | **Special Functions** | Identity, constant, square | Gallery view with a moving test line, hit counts and a property verdict table |
| 7 | 1.9 | **Composition** | `(g ∘ f)(x) = g(f(x))` | Chain two machines; compare `g∘f` with `f∘g` numerically |
| 8 | 1.10 | **Key Graphs** | Linear, quadratic, cubic, reciprocal | Morph a tube between the four canonical curves |
| 9 | 2.2 | **Euclid Division Lemma** | HCF as square packing | Tile an `a × b` room, step through Euclid's algorithm |
| 10 | 3.2 | **Linear Equations (3 variables)** | Three planes, one point | Edit coefficients, orbit the planes, read the solution |
| 11 | 4.3 | **Thales / BPT** | Parallel cut ⇒ proportional sides | Drag point D along AB and watch `AD/DB = AE/EC` |
| 12 | 5.2 | **Shoelace Area** | Polygon area from coordinates | Drag vertices on the grid; shoelace formula updates live |
| 13 | 6.3 | **Heights & Distances** | `tan θ` in the field | Drag distance and elevation; watch the tower and the ratio |
| 14 | 7.2 | **Mensuration: Nets** | CSA / TSA from a net | Unfold a cylinder into its flat net, slider by slider |
| 15 | 8.4 | **Probability (Dice)** | Empirical → theoretical | Roll 1 / 100 / 1000 times; watch frequencies settle on theory |

Each lab also ships a **Concept Intro** panel containing:
- the "big idea" in plain language,
- the governing formula in KaTeX,
- a real-world technical example (vending machines, GST pipelines, courier flat fees, …),
- three "try this in the lab" prompts,
- a live card showing the current state of the student's own experiment.

---

## Quick start

### Just want to run it?

```bash
git clone https://github.com/rishi20242/Virtua-Lab.git
cd Virtua-Lab
npm install          # Node 20+ (see .nvmrc)
npm run dev          # http://localhost:4327
```

Production check:

```bash
npm run typecheck
npm run build
npm run preview
```

> **Note:** in some environments port 4327 is overridden on the command line, e.g.
> `npm run dev -- --port 5180 --strictPort`.

### Want to contribute?

Contributors work from **their own fork** and open pull requests. The canonical `main` is PR-only — nobody pushes
to it directly.

```bash
# Fork the repo on GitHub first, then:
git clone https://github.com/<your-username>/Virtua-Lab.git
cd Virtua-Lab
git remote add upstream https://github.com/rishi20242/Virtua-Lab.git
git remote set-url --push upstream DISABLED      # upstream is read-only, by design

npm install
npm run dev
git switch -c feat/your-change
```

Full walkthrough — sync, rebase, CI, review: **[`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md)**.

### Deploy

The repo ships a `vercel.json` (framework `vite`, output `dist`, SPA rewrite). Any static host works —
Vercel, Netlify, GitHub Pages, Cloudflare Pages, or a school's own nginx box. There is no server component to deploy.

---

## How the workspace works

```
┌───────────────────────────────────────────────────────────────────────────┐
│ Header: brand · undo · redo · spin · whiteboard · share                   │
├──────────────┬────────────────────────────────────────┬───────────────────┤
│ Chapter      │                                        │ Concept Intro     │
│ navigator    │           3D viewport                  │ (pedagogy)        │
│ + lab        │   ┌──────────────────────────────┐     │                   │
│ controls     │   │ shared <Canvas>              │     ├───────────────────┤
│ (resizable)  │   │  scene for the active lab    │     │ live formula      │
│              │   │  + draggable LabelPins       │     │ real-world note   │
│              │   │  + whiteboard overlay (2D)   │     │ try-this prompts  │
├──────────────┴────────────────────────────────────────┴───────────────────┤
│ Hint pill: per-lab interaction reminder                                   │
└───────────────────────────────────────────────────────────────────────────┘
```

**Interaction conventions**
- Drag = orbit · wheel = zoom · right-drag = pan (OrbitControls).
- Drag a **pill** to move it, drag its corner dot to resize (0.5×–2.4×), double-click to snap home.
- Typed numeric fields validate on blur/Enter and show an inline popup on invalid input — never crash, never freeze.

---

## Architecture at a glance

```
hash route ──► parseRoute() ──► LABS[id] ──► { scene, controls, intro }
                                              │        │          │
                                              ▼        ▼          ▼
                                      <Canvas>   zustand     KaTeX panel
                                        │       (slices)
                                        │          │
                                   LabelPin   zundo history
                                        │          │
                                   whiteboard ◄────┘
                                        │
                                   lz-string ──► URL hash
```

- **Routing:** dependency-free hash router (`#lab/<id>`, legacy `#share=…`).
- **State:** one Zustand store with a slice per lab; setters clamp and reject `NaN` at the edge.
- **History:** `zundo` with a `partialize` whitelist (lab maths + strokes only — camera and tool choice are not undoable).
- **Persistence:** compressed URL payload; panel widths in `localStorage`; nothing else leaves the device.
- **Isolation:** every lab slot is wrapped in `LabErrorBoundary`, so one bad module shows a retry card instead of a white screen.

Full detail — including the lab authoring contract, share-payload schema, input-safety rules and performance
budgets — lives in **[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)**.

---

## Tech stack

| Layer | Choice | Why |
| --- | --- | --- |
| UI | React 19 + TypeScript (strict) | Concurrent rendering, first-class types across 15 modules |
| Build | Vite 6 | Instant HMR, tiny config, static output |
| 3D | three.js r170 + `@react-three/fiber` + `@react-three/drei` | Declarative scene graph, `Html` overlays, `Line`, `Grid`, `OrbitControls` |
| State | Zustand 5 + Zundo 2 | Minimal store, middleware-based undo/redo with per-field control |
| Styling | Tailwind CSS 3.4 | Strict light theme, no runtime CSS-in-JS cost |
| Maths type | KaTeX 0.16 | Fast, offline-capable, print-quality formulas |
| Ink | perfect-freehand | Natural freehand strokes on a 2D canvas |
| Share encoding | lz-string | URL-safe compression, works with any static host |

No router library, no UI kit, no analytics SDK, no font CDN dependency at runtime beyond Google Fonts.

---

## Project layout

```
.
├── index.html
├── package.json
├── vite.config.ts
├── vercel.json
├── tailwind.config.js
├── tsconfig.json
├── .nvmrc                   # Node 20
├── .editorconfig
├── .github/
│   ├── workflows/ci.yml     # typecheck + build on every PR
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── ISSUE_TEMPLATE/
├── docs/
│   ├── DEVELOPMENT.md       # fork → clone → PR walkthrough
│   ├── ARCHITECTURE.md      # implementation deep-dive
│   └── ROADMAP.md           # LMS + platform vision, phased
├── CONTRIBUTING.md
├── CODE_OF_CONDUCT.md
├── SECURITY.md
├── LICENSE
├── src/
│   ├── main.tsx
│   ├── App.tsx              # hash router + LABS registry
│   ├── index.css            # base theme, panel-boost, KaTeX, scrollbars
│   ├── components/
│   │   ├── LandingPage.tsx
│   │   ├── MainLayout.tsx   # shell, panels, drawer/sheet, share, history
│   │   ├── ThreeScene.tsx   # Canvas, lighting, grid, orbit controls
│   │   ├── TeacherWhiteboard.tsx
│   │   ├── LabelPin.tsx     # draggable / resizable 3D pills
│   │   ├── ValidatedNumberField.tsx
│   │   ├── LabErrorBoundary.tsx
│   │   └── Katex.tsx
│   ├── data/
│   │   └── syllabus.data.ts # single source of truth for chapters/labs
│   ├── lib/
│   │   └── urlCompression.ts
│   ├── store/
│   │   └── useCanvasStore.ts
│   └── labs/                # 15 self-contained lab modules
└── dist/                    # build output — generated, never committed
```

---

## Design language

A deliberately **light, print-adjacent** aesthetic so screenshots survive projectors, photocopiers and WhatsApp
compression:

- **Surfaces:** `#FFFFFF` and `#F8FAFC`; text `#0F172A`; borders `#E2E8F0`.
- **Accent:** orange `#F97316` (primary) / `#EA580C` (hover, emphasis).
- **Semantic colour:** blue = input/domain, green = output/verified, red = violation/misconception.
- **Type:** Inter for UI, JetBrains Mono for numbers and formulas, KaTeX for mathematics.
- **Spacing:** 2 / 3 / 4 Tailwind rhythm; 12–16 px radii; soft shadows, never neon.
- **No dark mode** — on purpose: classroom projectors wash out dark themes.

Readability is enforced through a scoped `.panel-boost` type scale rather than a global page zoom, so 3D labels
and the canvas keep their own spatial sizing while side-panel text stays comfortable at 100 % browser zoom.

---

## Reliability guardrails

Bugs in an educational tool cost a lesson, so the project is defensive by default:

| Risk | Guard |
| --- | --- |
| A lab throws during render | `LabErrorBoundary` per slot (scene / controls / intro), with retry |
| Student types garbage into a field | `ValidatedNumberField` + pure `validateNumericInput` gate: type, `NaN`, min/max, integer-only |
| A numeric value creates 1,500 meshes and freezes the GPU | Hard ranges at the store edge (Euclid `1–200`, plane coefficients `±100`) |
| A shared link is truncated or corrupted | `decodeShareHash` validates `v === 1` and the `planes` array; failures fall back to defaults |
| A stub lab is deep-linked | `parseRoute` checks `status === 'Live lab'` and redirects to the landing page |
| Whiteboard clear leaves ghost ink | Redraw reads strokes from the store (never a render closure) and Clear wipes the bitmap synchronously |
| One panel crashes the app | Panels are separately bounded; the shell, canvas and whiteboard stay alive |

---

## Honest limitations

Published today, not hidden in a backlog:

1. **No accounts, no backend, no persistence.** Work survives only as long as the URL or the tab. Closing the
   browser without sharing loses the scene (whiteboard included).
2. **No automated test suite.** CI verifies `typecheck` and a production build on every pull request, but there are
   no unit or end-to-end tests yet. Ad-hoc engine checks are run manually during development. This is the first
   milestone in the roadmap.
3. **One large JS bundle.** The production build currently emits a single ~1.78 MB (pre-gzip) chunk; labs are not
   yet code-split, so the first load pays for all 15.
4. **English only.** Tamil medium is the majority in Tamil Nadu government schools; localisation is planned, not done.
5. **No offline/PWA layer.** A flaky classroom connection means a failed load.
6. **Accessibility is un-audited.** Keyboard users can reach sliders and buttons, but 3D manipulation is
   pointer-centric and there is no formal WCAG 2.2 AA pass yet.
7. **Content coverage is 15 sub-concepts**, chosen for visual leverage — not every exercise in the textbook.
8. **No analytics, by design.** That also means there is no evidence loop on learning outcomes yet.
9. **Pill positions are session-only.** Dragging/resizing a label is not yet part of the share payload.
10. **Not officially affiliated** with TN SCERT / Samacheer Kalvi. The syllabus mapping is community-maintained.

---

## Roadmap

The long-term goal is bigger than a lab gallery: a **mathematics-first LMS** — virtual labs at the core, wrapped in
classes, assignments, auto-graded practice and mastery tracking, all still usable on a low-end phone.

| Version | Theme | Headline deliverables |
| --- | --- | --- |
| **v1.0** | *Hardened foundation* | Vitest + Playwright suites, CI extended with tests, code-splitting per lab, WCAG pass, Tamil/English i18n, installable PWA, repo hygiene |
| **v1.5** | *Complete Class 10* | Every syllabus sub-concept mapped to a lab, guided-discovery mode, teacher presets, printable worksheets, lab authoring kit |
| **v2.0** | *LMS core* | Accounts, classes & join codes, assignments, auto-graded quizzes (MCQ / numeric / graph), progress dashboards for teachers |
| **v2.5** | *Live classroom* | Real-time sessions, teacher broadcasts a lab state, students follow, polls, synced whiteboard |
| **v3.0** | *Adaptive platform* | Concept knowledge graph, mastery estimation, misconception detection from lab interactions, privacy-first hints, offline sync |
| **v3.x** | *Ecosystem* | Plugin API for community labs, LTI 1.3 / Google Classroom / school SSO, content marketplace, mobile shells, district analytics |

Read the full plan — data model, assessment engine, privacy obligations under India's DPDP Act, risks, metrics and
non-goals — in **[`docs/ROADMAP.md`](docs/ROADMAP.md)**.

---

## Contributing

Contributions are welcome in four shapes: **new labs**, **pedagogy rewrites**, **bug fixes**, and **translations**.

**The workflow is fork-first.** You do not need write access to this repository; you clone your own fork, push there,
and open a pull request against `main`. Direct pushes to the canonical repo are not part of the process.

```bash
# 1. Fork on GitHub, then clone YOUR fork
git clone https://github.com/<your-username>/Virtua-Lab.git
cd Virtua-Lab

# 2. Make the upstream remote read-only
git remote add upstream https://github.com/rishi20242/Virtua-Lab.git
git remote set-url --push upstream DISABLED

# 3. Develop on a branch
npm install
npm run dev
git switch -c feat/your-change

# 4. Verify, publish to your fork, open a PR
npm run typecheck && npm run build
git push -u origin feat/your-change
```

Read, in this order:

1. **[`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md)** — fork, clone, sync, rebase, troubleshooting.
2. **[`CONTRIBUTING.md`](CONTRIBUTING.md)** — lab contract, Concept Intro standard, code style, PR checklist.
3. **[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)** — how state, sharing and rendering fit together.

CI runs `npm ci`, `npm run typecheck` and `npm run build` on every pull request. If you are picking up an issue,
comment on it first so two people do not build the same lab. First-time contributors: look for the
`good first issue` label.

Please be decent to each other — see [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md). Security reports go through
[`SECURITY.md`](SECURITY.md), never a public issue.

---

## License & disclaimer

Released under the **MIT License** — see [`LICENSE`](LICENSE). You may use it in a classroom, fork it for a
school, translate it, or build a commercial product on top of it; attribution is appreciated.

> **Disclaimer:** Virtual Math Lab is an independent, community-built teaching aid. It is **not affiliated with,
> endorsed by, or sponsored by** the Tamil Nadu State Council of Educational Research and Training (SCERT) or the
> Samacheer Kalvi board. Textbook chapter references are provided for alignment only. Verify all content against
> the current official syllabus before classroom use.

**Built for the classroom, not the boardroom.**
