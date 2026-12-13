# Roadmap — from a virtual lab gallery to a mathematics learning platform

> **Status:** living document · **Baseline:** v0.9 (15 live labs, client-only) · **Horizon:** v1.0 → v3.x

This roadmap describes where Virtual Math Lab is going and *why*, in enough technical detail that a contributor can
pick up a milestone and start. Dates are deliberately absent — the project is volunteer-driven and prefers honest
sequencing over missed promises. Each phase is shippable on its own.

---

## 1. Vision

> **Every Class 10 student in Tamil Nadu should be able to open a link on a cheap phone and *see* the mathematics
> move — and every teacher should be able to see who understood it.**

The end state is a **mathematics-first learning platform** with three concentric layers:

```
                     ┌──────────────────────────────┐
                     │  3. Adaptive learning layer  │  mastery, hints, revision
                     │  ┌────────────────────────┐  │
                     │  │ 2. LMS layer           │  │  classes, assignments, grading
                     │  │  ┌──────────────────┐  │  │
                     │  │  │ 1. Virtual labs  │  │  │  the 3D manipulative (exists today)
                     │  │  └──────────────────┘  │  │
                     │  └────────────────────────┘  │
                     └──────────────────────────────┘
```

Layer 1 is **already built and useful**. Everything else must preserve its defining property: *it works with no
account, no server, and no network, from a single URL.*

---

## 2. Product principles

1. **The lab is the product.** No dashboard, streak counter or badge may ever come between a student and the
   manipulative.
2. **Zero-login must survive.** Anonymous, local-only use stays a supported mode forever. Accounts unlock
   *saving and teaching*, never *learning*.
3. **Low-end first.** Target device: Android phone, 3 GB RAM, 4G, Chrome. If it does not run there, it does not ship.
4. **Offline is a feature, not a fallback.** Labs must load and run without a network once visited.
5. **Teacher time is the scarcest resource.** Every workflow should save marking or preparation minutes.
6. **No dark patterns.** No ads, no engagement streaks, no shame mechanics, no selling learner data.
7. **Curriculum fidelity.** Samacheer Kalvi Class 10 is the reference; content is reviewed against the current
   textbook, not against memory.

---

## 3. Where we are (baseline v0.9)

| Capability | State |
| --- | --- |
| 3D lab engine + shared canvas | ✅ 15 labs across 8 chapters |
| Concept Intro pedagogy panel | ✅ every lab |
| Share-by-URL (lz-string) | ✅ lab maths + camera + whiteboard |
| Undo/redo (lab + ink, 60 steps) | ✅ |
| Teacher whiteboard | ✅ pen, eraser, rect, circle, arrow |
| Draggable/resizable 3D labels | ✅ |
| Mobile layout (drawer + bottom sheet) | ✅ |
| Backend / accounts | ❌ |
| Automated tests | ❌ |
| CI (typecheck + build) | ✅ `.github/workflows/ci.yml` |
| i18n (Tamil) | ❌ |
| Offline / PWA | ❌ |
| Analytics on learning | ❌ |

The gap is **not** the 3D work. It is the platform around it: identity, persistence, assessment, and evidence.

---

## 4. Phase plan

| Phase | Name | Outcome | Depends on |
| --- | --- | --- | --- |
| **v1.0** | Hardened foundation | Trustworthy, fast, testable, bilingual, installable | — |
| **v1.5** | Complete Class 10 | Full syllabus coverage + authoring kit | v1.0 |
| **v2.0** | LMS core | Accounts, classes, assignments, auto-grading | v1.0 |
| **v2.5** | Live classroom | Real-time shared sessions | v2.0 |
| **v3.0** | Adaptive platform | Mastery model, hints, revision plans | v2.0 + data |
| **v3.x** | Ecosystem | Plugins, SSO/LTI, marketplace, apps | v2.5 |

---

## 5. v1.0 — Hardened foundation

**Goal:** make the existing product something a school can depend on. No new pedagogy, all engineering.

### 5.1 Test infrastructure
- Extract every lab's maths into pure, exported functions (pattern already used by `applyMachine`,
  `specialHits`, `horizontalLineHits`, `validateMapping`).
- **Vitest** unit suites per engine: boundary values, degenerate cases, floating-point tolerance, monotonicity.
- **Playwright** smoke flows: landing → each lab → drag a pill → draw + clear → share → hydrate in a new context.
- **Visual regression** on the 15 lab viewports (fixed camera + `toHaveScreenshot`), tolerant thresholds for GPU diffs.

**Acceptance:** ≥ 80 % statement coverage on `src/labs/**` maths; CI blocks merges on red.

### 5.2 CI/CD
- The repository already ships `.github/workflows/ci.yml`: install → typecheck → build on every PR.
- **Extend it** with `test` and `test:e2e` jobs once suites exist; publish the Playwright report as an artifact.
- PR template with checklist (done); conventional commits (documented); Dependabot for npm (to add).
- Keep the repo hygiene already in place: `dist/`, `node_modules/` and `*.tsbuildinfo` are ignored and untracked;
  add `.nvmrc` (done), `.editorconfig` (done), ESLint + Prettier with a conservative ruleset.
- Optional: a `main` ruleset that blocks direct pushes — the project is PR-only by policy.

### 5.3 Performance & delivery
- **Route-level code splitting:** `React.lazy` per lab so the shell ships without three.js lab code.
- Target budgets: **≤ 250 KB gzip** initial shell, **≤ 1.5 s** TTI on a mid-range Android over 4G, 60 fps orbit.
- Preload the next likely lab on landing-page hover/intent.
- Replace the single-chunk build with vendor chunks (`three`, `katex`, `react`).

### 5.4 Accessibility (WCAG 2.2 AA)
- Keyboard path for every control; visible focus rings; logical tab order across the three panels.
- Sliders: `aria-valuetext` with human-readable units ("angle of elevation, 34 degrees").
- Announce verdict changes (`aria-live="polite"`): "not a function — two intersections".
- `prefers-reduced-motion`: disable parcel/pulse loops and auto-rotate by default.
- Contrast audit on orange-on-white chips (currently borderline for small text).
- Screen-reader alternative for each scene: a text summary table of the current state.

### 5.5 Internationalisation
- Extract all strings to typed dictionaries (`en`, `ta`); no string literals in components.
- Tamil first (majority medium of instruction), then Hindi/Kannada/Malayalam as community PRs arrive.
- Font strategy for Tamil: Noto Sans Tamil subset, loaded per locale.
- Number formatting and formula captions localised; KaTeX stays language-neutral.

### 5.6 Offline & installability
- `vite-plugin-pwa`: precache the shell, runtime-cache lab chunks and KaTeX fonts.
- IndexedDB snapshot of the current scene per lab (last N sessions) so a closed tab is recoverable locally.
- Explicit "offline" banner; queue nothing (there is no server to sync to yet).

### 5.7 Observability without surveillance
- Local-only diagnostics panel (`?debug=1`): renderer info, FPS, mesh count, share-payload size.
- Optional, **opt-in** crash reports via a self-hosted endpoint (no PII, no identifiers) — off by default.

---

## 6. v1.5 — Complete Class 10

**Goal:** every sub-concept in the Class 10 textbook has a home; teachers can author without touching React.

### 6.1 Content coverage
Map the full Samacheer Kalvi Class 10 syllabus (Ch 1–8) to labs, and mark each as `Live`, `Planned` or
`Not visual` (some topics are better served by proof than by manipulation — say so honestly).

Chapter targets:

| Chapter | Theme | Lab candidates |
| --- | --- | --- |
| 1 | Relations & Functions | ✅ 8 labs live (ordered pairs → composition) |
| 2 | Numbers & Sequences | ✅ Euclid lemma · **add:** fundamental theorem of arithmetic, AP/GP nth-term and sum, series convergence visual |
| 3 | Algebra | ✅ 3-variable planes · **add:** GCD/LCM of polynomials, quadratic roots & discriminant, matrix transformations |
| 4 | Geometry | ✅ Thales · **add:** similarity, tangent–chord (alternate segment), circle theorems, construction walkthroughs |
| 5 | Coordinate Geometry | ✅ shoelace · **add:** section formula, slope/parallel-perpendicular, straight-line forms |
| 6 | Trigonometry | ✅ heights & distances · **add:** unit circle, identities, reciprocal ratios, angle-of-depression variants |
| 7 | Mensuration | ✅ cylinder nets · **add:** cone, sphere, frustum, combined solids |
| 8 | Statistics & Probability | ✅ dice · **add:** mean/median/mode from grouped data, ogive, tree diagrams, without-replacement draws |

### 6.2 Guided discovery mode
A scripted overlay per lab: a 3–5 step sequence ("drag the line until the circle fails — what changed?"), with
step gating, checkpoints and a completion state. Reuses existing scene + state; no new maths.

### 6.3 Teacher presets
Named, ready-made scenes ("Thales: isosceles, D at midpoint", "Probability: unfair die") that a teacher can jump to
instantly instead of dragging into place in front of a class. Stored as share payloads.

### 6.4 Worksheets & export
- Print-friendly one-pager per lab: the figure, the formula, three exercises, QR code back to the live lab.
- PNG/SVG export of the current viewport (with or without annotations).

### 6.5 Lab authoring kit
- Documented JSON/MDX manifest for a lab: metadata, objectives, engine functions, scene geometry, controls schema.
- Template generator: `npm run new:lab ch2.3`.
- Sandbox route (`#sandbox`) that hot-mounts a lab under development with a state inspector.

**Acceptance:** a teacher with no React experience can add a lab by editing one manifest and one maths file.

---

## 7. v2.0 — LMS core

**Goal:** turn anonymous labs into a class workflow, while keeping anonymous use intact.

### 7.1 Identity

Two supported modes:

| Mode | Who | How |
| --- | --- | --- |
| **Anonymous (default)** | Student opening a link | No account; state in URL/IndexedDB |
| **Classroom account** | Student enrolled in a class | Email + password **or** school Google/Microsoft SSO, **or** class join code with a display name (pseudonymous) |

Design notes:
- A student can always "continue without an account"; the platform must not gate learning.
- **Join-code-only accounts** are important: many students have no email. Identity = `(class_id, display_name)`
  with an optional upgrade path to a real account.
- No public profiles, no social graph, no leaderboards by default.

### 7.2 Data model (first cut)

```sql
users            (id, role, name, email?, locale, created_at)
classes          (id, teacher_id, name, join_code, academic_year, board)
enrollments      (class_id, student_id, status, joined_at)          -- unique(class_id, student_id)
courses          (id, board, grade, subject)
units            (id, course_id, chapter_no, title, ordinal)
lessons          (id, unit_id, lab_id, title, objectives_json, ordinal)
lab_sessions     (id, user_id?, lab_id, state_json, created_at)     -- anonymous rows allowed
assignments      (id, class_id, lesson_id, due_at, settings_json, published)
submissions      (id, assignment_id, student_id, status, score, feedback, attempt_no, submitted_at)
quiz_items       (id, lesson_id, type, prompt_json, answer_spec_json, difficulty, concept_id)
attempts         (id, item_id, user_id, response_json, correct, latency_ms, hints_used, created_at)
concepts         (id, code, title, description, prerequisites)       -- DAG
mastery          (user_id, concept_id, p_known, observations, last_seen)  -- v3.0
events           (id, user_id?, type, payload_json, ts)             -- privacy-scoped analytics
```

Indexes: `enrollments(class_id)`, `submissions(assignment_id, student_id)`, `attempts(user_id, item_id)`,
`lab_sessions(user_id, lab_id, created_at)`.

### 7.3 Course & assignment workflow
1. Teacher creates a class → gets a 6-character join code.
2. Teacher builds a unit from labs ("Ch 4 · Geometry, lessons 1–4") and publishes an assignment with a due date.
3. Student joins by code, opens the lesson, and the lab **starts from the teacher's preset**.
4. Student's scene is saved (server-side snapshot of the share payload) and submitted.
5. Teacher sees a class roster with status: not started / in progress / submitted / needs help.

### 7.4 Assessment engine

Three item types, all auto-gradable:

| Type | Answer spec | Marking |
| --- | --- | --- |
| **MCQ / multi-select** | option ids + optional misconception tags | exact match; tags feed misconception analytics |
| **Numeric** | value, tolerance (abs/rel), units, significant figures | tolerance check; unit mismatch recorded separately |
| **Constructed response in a lab** | target predicate over state (e.g. "a triangle where `AD/DB = 2` and `DE ∥ BC`") | run the lab's pure engine against the student's saved state |

Plus **free response** with rubric-based manual marking (v2.x) and **step-based marking** for multi-part problems.

Design rules:
- Every item carries a `concept_id` — grading output must be *diagnostic*, not just a score.
- Attempts are append-only; the latest attempt counts by default, all attempts remain visible to the teacher.
- Randomise numeric parameters per student from a seeded template to discourage answer sharing.

### 7.5 Teacher dashboard
- Class heatmap: concept × student, coloured by mastery evidence (not by raw score).
- "Who needs help today?" list derived from failed attempts and stalled lab sessions.
- Per-student timeline: labs opened, time on task, attempts, hints used.
- Export: CSV of scores; printable progress report per student.

### 7.6 Backend choice

Recommended: **Supabase** (Postgres + row-level security + Auth + storage + realtime) behind a thin service layer.

| Option | Pros | Cons |
| --- | --- | --- |
| **Supabase** (recommended) | SQL, RLS for per-class isolation, realtime channels, self-hostable, generous free tier | Postgres ops knowledge needed for scale |
| Firebase | Fast start, offline SDK | NoSQL modelling pain for relational grading data; vendor lock-in |
| Custom (Node/Fastify + Postgres) | Full control, cheap to host on a VPS | You now own auth, security, backups, on-call |
| No backend (BaaS-less) | Keeps the purity | Cannot do classes or grading |

Keep the client **offline-first**: local queue of mutations, server revision numbers, last-write-wins per field with
an explicit conflict banner. Never block a lab on a network call.

---

## 8. v2.5 — Live classroom

**Goal:** a teacher can run a 40-minute lab session with 40 devices and no login friction.

- **Session channel:** WebSocket/Realtime room per class; teacher is the only publisher of `state` messages.
- **Broadcast a lab:** teacher taps "Follow me" → every student's canvas mirrors the teacher's share payload
  (the same `SharePayload` object becomes the sync primitive — no new format).
- **Student hand-raise / stuck flag** → teacher roster shows a badge.
- **Polls & quick checks:** one-question MCQ pushed to all devices, live bar chart of responses.
- **Shared whiteboard:** teacher annotations mirror; optional student annotations visible only to the teacher.
- **Attendance & recap:** auto-generated session summary (labs opened, questions asked, concepts that produced the
  most wrong answers), exportable.
- **Degraded mode:** if the socket drops, students keep working locally and the teacher keeps the last state; the
  client reconnects with backoff and reconciles.

Non-goal: video conferencing. Integrate with whatever the school already uses.

---

## 9. v3.0 — Adaptive platform

**Goal:** use the evidence generated by labs to teach the *next* thing well.

### 9.1 Concept graph
Nodes = concepts ("vertical line test", "one-one", "composition", "HCF by Euclid", "tan ratio", …), edges =
prerequisites. Each lab declares the concepts it exercises and the evidence it emits
(e.g. *student swept past a 2-hit region and still answered "function"* → misconception `VLT-confusion`).

### 9.2 Mastery estimation
- Start with **Bayesian Knowledge Tracing** per concept (simple, interpretable, few parameters).
- Upgrade to **IRT / Elo-style** item difficulty if the item bank grows.
- Mastery is evidence-based: quiz correctness **+** lab interaction signals (e.g. number of attempts before a
  correct construction, hint usage, time-to-first-correct).
- Never show a single "grade"; show **concept-level confidence** with the evidence behind it.

### 9.3 Misconception detection
Curated catalogue per chapter, e.g.:
- "Composition is commutative" → detect `f∘g = g∘f` answers that ignore order.
- "`x² = 4` has one root" → numeric items with ± pairs.
- "HCF is the smaller number" → Euclid constructions that stop before remainder 0.
- "tan = opposite/hypotenuse" → trig ratio selection errors.

Each misconception maps to a 60-second remedial micro-lab (a preset scene + two questions), not a paragraph of text.

### 9.4 Hints & tutoring
- **Deterministic hints first:** authored, staged, Socratic ("What does the vertical line hit at x = 0?").
- **AI assistance later, opt-in and privacy-first:** hint *generation* reviewed by teachers; no student data used for
  training; every AI suggestion labelled and dismissible. Hallucination risk in maths is unacceptable — constrain
  generation to templates + verifiable computation (the lab engine itself).
- Revision plans: weekly "5 things to revisit" derived from mastery decay (spaced repetition, SM-2 style).

### 9.5 Multilingual & low-bandwidth
- Tamil voice-over for Concept Intros (recorded, human), subtitles, and a "read aloud" mode.
- Text-first fallback for devices that cannot run WebGL: the same lab as a sequence of static figures with sliders
  rendered as SVG (engine functions reused, renderer swapped).

---

## 10. v3.x — Ecosystem

- **Plugin API:** third-party labs as ES modules registered at runtime, sandboxed, with a manifest and a review
  process. Community labs distributed as signed bundles.
- **SSO & interoperability:** Google Classroom, Microsoft Teams for Education, **LTI 1.3** (so the platform can be
  launched from an existing LMS), **xAPI/SCORM** export of attempts.
- **Content marketplace:** teachers publish presets and item banks; quality bar via peer review, not payment.
- **Mobile shells:** Capacitor build for Android (offline-first, Play Store), with the web app unchanged.
- **District analytics:** aggregated, anonymised, opt-in dashboards for administrators (concept-level gaps per
  school), with a hard rule: no individual student leaves the school's tenant.

---

## 11. Privacy, safety & compliance

The product serves **minors**, which raises the bar.

- **India DPDP Act 2023:** children's data requires verifiable parental consent and no behavioural tracking or
  targeted advertising. Practical stance: **data minimisation** — collect a display name and a class code, nothing
  more; no ads ever; no third-party trackers; no data sale.
- **GDPR-K / COPPA** if distributed outside India: school-managed accounts with a documented legitimate-interest
  basis; parental deletion requests honoured within 30 days.
- **Tenant isolation:** row-level security keyed on `class_id`; a teacher can never read another school's rows.
- **Retention:** raw events 12 months, submissions for the academic year + 1, then aggregated or deleted.
- **Deletion:** one endpoint removes a student's attempts, submissions and sessions; anonymous data is never linked.
- **Security:** no secrets in the client, rate-limited join codes, signed share payloads are *not* trusted as auth,
  CSP, dependency scanning.
- **Content safety:** no external links inside student-facing surfaces without review; no user-generated text
  visible to other students.

---

## 12. Quality bars per phase

| Concern | v1.0 target | v2.0 target | v3.0 target |
| --- | --- | --- | --- |
| Initial load (4G, mid Android) | ≤ 1.5 s TTI, ≤ 250 KB gz shell | + auth ≤ 2.0 s | + cached shell ≤ 1.0 s |
| Frame rate | 60 fps orbit, 30 fps min on low-end | unchanged | unchanged |
| Test coverage (lab engines) | ≥ 80 % | ≥ 85 % | ≥ 85 % |
| Accessibility | WCAG 2.2 AA audit passed | + auth flows audited | + screen-reader lab summaries |
| Offline | labs usable offline after first visit | queue submissions offline | full offline learning |
| Uptime | n/a (static) | 99.5 % | 99.9 % |
| Privacy | no tracking, no PII | DPDP-compliant consent | audited annually |

---

## 13. Success metrics

Learning, not vanity:

- **Concept gain:** pre/post 5-item checks per lab — target ≥ 1.0 SD improvement.
- **Transfer:** performance on a novel item of the same concept two weeks later.
- **Time-to-first-correct** on constructed-response items (should fall across a unit).
- **Teacher time saved:** minutes spent preparing a lab session and marking, before vs after.
- **Accessibility of access:** share of sessions on devices ≤ 3 GB RAM and on 2G/3G-class connections.
- **Retention:** classes still active at week 6 of a term.
- **Failure transparency:** % of labs opened that end in an error boundary (must stay < 0.5 %).

Explicitly **not** metrics: daily active users for their own sake, session length, streaks, notification click-through.

---

## 14. Risks & mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Scope creep turns a sharp lab tool into a generic LMS | Product loses its edge | Ship the LMS *around* the labs; labs stay dependency-free and usable anonymously |
| Volunteer bandwidth | Milestones stall | Phase-sized deliverables; each phase independently valuable; no hard dates |
| Low-end device performance in v2 dashboards | Teachers cannot use it | Budget-driven development on a real cheap Android; server-render dashboards, no heavy charts |
| Curriculum change (new textbook edition) | Content drift | Syllabus registry is data, not code; one file to update; tag content by edition year |
| AI hint hallucination in maths | Trust collapse | Templates + engine-verified computation; human review; AI opt-in only |
| Privacy incident with minors | Existential | Data minimisation, tenant isolation, no trackers, deletion by design, external audit before v2 GA |
| Free-tier backend limits | Outage during exams | Self-host path documented from day one; offline-first client keeps working |
| Maintainer burnout | Project dies | Open governance, documented architecture, tests that let others contribute safely |

---

## 15. Non-goals

- A general-purpose LMS for every subject (maths first, or nothing).
- Video hosting or live video classes.
- A social network (feeds, follows, public profiles, leaderboards by default).
- High-stakes summative examination delivery or proctoring.
- Replacing the textbook or the teacher.
- Advertising, data brokerage, or "engagement" mechanics.

---

## 16. How to help

| You are… | Start here |
| --- | --- |
| A **teacher** | Review a Concept Intro for accuracy; record a Tamil explanation; test a lab in your class and file friction reports |
| A **student** | Try to break a lab; report anything confusing with a share link |
| A **React/Three.js dev** | Pick a v1.0 engineering milestone (tests, code-splitting, a11y) |
| A **backend dev** | Prototype the v2.0 data model and RLS policies on Supabase |
| A **designer** | Audit contrast, motion, and the mobile bottom-sheet flow |
| A **translator** | Start the `ta` dictionary; maths terminology review is the hard part |

Every contribution should leave the anonymous, single-URL experience intact. That is the promise the project was
built on.

---

*Last updated: v0.9 baseline · maintained in [`docs/ROADMAP.md`](ROADMAP.md)*
