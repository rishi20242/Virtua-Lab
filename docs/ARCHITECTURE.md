# Architecture

How Virtual Math Lab is put together, why each decision was made, and how to extend it without breaking the
promises the product makes (no login, no backend, no white screens, no frozen GPUs).

- **Codebase:** 29 TypeScript files · ~7,600 lines · 15 lab modules
- **Runtime:** React 19 · three.js r170 · Zustand 5 · Zundo 2 · KaTeX
- **Build:** Vite 6 → static `dist/`
- **Hosting:** any static host (a `vercel.json` is included)

---

## 1. Constraints that shape everything

| Promise | Architectural consequence |
| --- | --- |
| No login | No auth layer, no protected routes, no user state on a server |
| No backend | All persistence is URL compression + `localStorage`; deployment is static files |
| Never lose a lesson to a crash | Every lab slot is error-bounded; the shell is independent of lab internals |
| Never freeze the GPU | Numeric ranges are enforced at the store boundary, not in the scene |
| Work on a phone | Layout is responsive by breakpoint; panels collapse; canvas sizes to its container |
| Share the exact scene | Every lab slice must be serialisable and derivable from plain JSON |

---

## 2. Rendering layers

```
z-40  Header / panels / hint pill          ← React DOM (Tailwind)
z-30  Concept Intro bottom sheet (mobile)
z-20  Teacher whiteboard                   ← 2D <canvas>, transparent, pointer-events: none until active
z-10  3D scene                             ← R3F <Canvas>: lights, grid, lab geometry
z-0    White page                          ← index.css base
```

The whiteboard is **not** part of the WebGL scene. It is a sibling 2D canvas layered on top, which is why it can
annotate any lab uniformly, and why its ink survives chapter switches.

---

## 3. Module map

| Path | Responsibility |
| --- | --- |
| `src/main.tsx` | React root, KaTeX CSS import, StrictMode |
| `src/App.tsx` | Hash router, `LABS` registry, mounts scene/controls/intro, per-slot error boundaries |
| `src/components/MainLayout.tsx` | Shell: header, resizable panels, chapter navigator, mobile drawer/sheet, share, undo/redo, hint pill |
| `src/components/ThreeScene.tsx` | Shared `<Canvas>`, camera, classroom lighting, grid, OrbitControls, camera persistence |
| `src/components/TeacherWhiteboard.tsx` | 2D annotation layer: freehand, eraser, rect, circle, arrow |
| `src/components/LabelPin.tsx` | Draggable/resizable screen-space pills with anchor threads |
| `src/components/ValidatedNumberField.tsx` | Crash-proof numeric input + pure `validateNumericInput` gate |
| `src/components/LabErrorBoundary.tsx` | Class error boundary with retry card |
| `src/components/Katex.tsx` | Safe KaTeX renderer (`throwOnError: false`, `trust: false`) |
| `src/components/LandingPage.tsx` | Marketing/entry page and chapter grid |
| `src/data/syllabus.data.ts` | **Single source of truth**: lab ids, labels, titles, hints, live/stub status |
| `src/lib/urlCompression.ts` | Share payload build/encode/decode, legacy hash extraction |
| `src/store/useCanvasStore.ts` | All lab slices, clamped setters, defaults, Zundo history |
| `src/labs/*.tsx` | 15 self-contained labs, each exporting Scene / Controls / Intro |

A lab file never imports another lab. Shared behaviour lives in `components/` or `lib/`.

---

## 4. Boot sequence

1. `main.tsx` mounts `<App/>` in StrictMode.
2. `App` reads `window.location.hash` once (`parseRoute`) to choose landing vs workspace.
3. `MainLayout` mounts. It reads panel widths from `localStorage` (`vml:leftW`, `vml:rightW`).
4. **Only if the hash contains `share=`**, `MainLayout` decodes the payload and hydrates the store. A bare
   `#lab/ch3.2` never hydrates — so a fresh visit always starts from defaults, not from a stale tab's scene.
5. `ThreeScene` creates the renderer once; changing labs changes the `key`, remounting the `<Canvas>` for a clean
   GPU state (no leaked geometries/materials between labs).

---

## 5. Routing

No router dependency. `parseRoute` is a pure function over the hash:

| Hash | Route |
| --- | --- |
| `""`, `#` | landing |
| `#lab/<id>` | workspace with that lab (if its status is `Live lab`) |
| `#lab/<id>&share=<lz>` | workspace, hydrated |
| `#share=<lz>` (legacy) | workspace, lab id taken from the payload |
| `#lab/<stub-id>` | landing (stub deep links redirect rather than 404) |

```ts
// App.tsx (abridged)
export function parseRoute(hash: string): Route {
  if (hash.startsWith('#lab/')) {
    const id = hash.slice(5).split(/[&#?]/)[0];
    const entry = SYLLABUS.find((s) => s.id === id);
    if (entry && entry.status === 'Live lab') return { name: 'lab', labId: entry.id };
    return { name: 'landing' };
  }
  ...
}
```

`hashchange` is the only navigation event. `openLab` writes `window.location.hash`, which keeps the browser back
button working and makes every lab linkable. Hash routing also means **no server rewrites are required** — though
`vercel.json` includes an SPA rewrite for safety.

---

## 6. The lab contract

Every lab exports exactly three components. This is the contract the router depends on:

```tsx
export function MyLabScene() { /* rendered INSIDE <Canvas> — three.js only */ }
export function MyLabControls() { /* left panel — DOM controls, reads/writes the store */ }
export function MyLabIntro() { /* right panel — pedagogy, KaTeX, real-world example */ }
```

Rules that keep the system coherent:

1. **The scene is declarative.** No `useEffect`-driven imperative mutation of shared state; derive from the store.
2. **Maths is pure and exported.** e.g. `applyMachine(rule, m, c, x)`, `specialHits(fn, c, probe)`,
   `horizontalLineHits(sweep)`, `validateMapping(domain, codomain, edges)`, `shoelaceArea(points)`.
   Pure engines are the only part of a lab that can be unit-tested headlessly — treat them as the public API.
3. **Controls never render 3D.** They call store setters; scenes subscribe.
4. **Intro reads state but never writes it.** It is a teaching surface, not a control.
5. **Bounds live in the store setter**, not only in the UI. A crafted share URL must not be able to request
   1,500 meshes.

---

## 7. State architecture

One Zustand store, sliced by lab, with Zundo wrapping it for history.

### 7.1 Slices

| Slice | Used by | Key fields |
| --- | --- | --- |
| `planes`, `selectedPlaneId` | Ch 3.2 | `a,b,c,d`, colour, opacity, visibility |
| `cylinder` | Ch 7.2 | `r`, `h`, `unfold`, label/cap toggles |
| `domainValues`, `codomainValues`, `mappingEdges` | Ch 1.7 | set members + arrows |
| `trig` | Ch 6.3 | `distance`, `thetaDeg`, labels |
| `thales` | Ch 4.3 | `t`, `base`, `height` |
| `euclid` | Ch 2.2 | `a`, `b`, `step` |
| `shoelace` | Ch 5.2 | polygon vertices |
| `prob` | Ch 8.4 | dice faces, counts, roll total |
| `orderedPair` | Ch 1.2 | `x`, `y` |
| `cartesian` | Ch 1.3 | `p`, `q`, `r`, `show3D` |
| `verticalLine` | Ch 1.6 | `sweep`, `mode: 'vertical' | 'horizontal'` |
| `graphId` | Ch 1.10 | selected curve |
| `machine` | Ch 1.5 | rule, `m`, `c`, `x` |
| `composition` | Ch 1.9 | `f`, `g`, `x` |
| `special` | Ch 1.8 | `fn`, `c` |
| `strokes`, `whiteboard*` | all labs | ink, tool, colour, size |
| `cameraPosition`, `autoRotate` | all labs | persisted in share payload |

### 7.2 Clamped setters

Setters are the trust boundary. Example:

```ts
setMachine: (patch) =>
  set((s) => ({
    machine: {
      rule: patch.rule ?? s.machine.rule,
      m: Number.isFinite(patch.m ?? NaN) ? clamp(patch.m!, -10, 10) : s.machine.m,
      c: Number.isFinite(patch.c ?? NaN) ? clamp(patch.c!, -20, 20) : s.machine.c,
      x: Number.isFinite(patch.x ?? NaN) ? clamp(patch.x!, -20, 20) : s.machine.x,
    },
  })),
```

Hard limits that exist for GPU safety, not aesthetics:

| Lab | Limit | Reason |
| --- | --- | --- |
| Euclid tiling | typed `a`, `b` integers `1–200` (sliders capped tighter at `4–24` / `2–16`) | Each unit tile is a mesh; larger values allocate thousands |
| Three planes | coefficients `±100` | Prevents degenerate near-vertical planes at extreme scale |
| Cartesian product | `p, q, r` small integers | Lattice is `p × q × r` spheres |
| Composition / machine | `x ∈ [−20, 20]` (machine), `[−10, 10]` (composition) | Keeps KaTeX output readable and arcs on-screen |

### 7.3 History (undo/redo)

```ts
temporal(creator, {
  partialize: (s) => ({
    planes: s.planes,
    /* …every lab slice… */
    strokes: s.strokes,
  }) as CanvasState,
  limit: 60,
})
```

- **Included:** lab maths and whiteboard ink.
- **Excluded:** camera position, active tool, panel widths, whiteboard colour/size.
  Undo should never "un-orbit" the camera or switch your pen back.
- `MainLayout.useTemporalControls` subscribes and forces a re-render so the buttons enable/disable correctly.
- Adding a slice? **Add it to `partialize` too**, or its changes silently skip history.

---

## 8. Share links

### 8.1 Payload

```ts
interface SharePayload {
  v: 1;                       // schema version, validated on decode
  lab?: string;               // active lab id
  planes: PlaneEquation[];
  strokes: WhiteboardStroke[];// capped to last 80
  cameraPosition: Vec3;
  cylinder?: …; trig?: …; thales?: …; euclid?: …; shoelace?: …; prob?: …;
  orderedPair?: …; cartesian?: …; verticalLine?: …; graphId?: …;
  machine?: …; composition?: …; special?: …;
}
```

Every lab field is **optional**. That is what makes the format backward compatible: a link created before Ch 1.5
existed simply has no `machine` key, and hydration leaves the default in place. Never make a field required.

### 8.2 Pipeline

```
store → buildSharePayload() → JSON.stringify → lz-string compressToEncodedURIComponent
      → "#lab/<id>&share=<encoded>" → history.replaceState + clipboard
```

Hydration runs in `MainLayout` **only when** `hash.includes('share=')`, via
`decodeShareHash` → validate `v === 1` and `Array.isArray(planes)` → `setState` per present slice.

Failure is silent and safe: a truncated or hand-edited payload returns `null`, and the lab opens with defaults.

### 8.3 Why not localStorage for scenes?

`localStorage` is per-device and per-browser-profile. Teachers need to move a scene from their laptop to a projector
phone, or paste it into WhatsApp. The URL is the only channel that survives every one of those hops without an
account.

---

## 9. Numeric input safety

Free-text numeric inputs were the source of two classes of bug: freezes (unbounded mesh counts) and un-editable
fields (controlled inputs fighting backspace).

`ValidatedNumberField` solves both with a **commit gate**:

```ts
export function validateNumericInput(text, { min, max, integer }): NumericVerdict {
  if (['', '-', '.', '-.'].includes(text.trim())) return { ok: false, reason: 'typing' };
  const n = Number(text.trim());
  if (!Number.isFinite(n)) return { ok: false, reason: 'nan' };
  if (integer && !Number.isInteger(n)) return { ok: false, reason: 'integer' };
  if (n < min || n > max) return { ok: false, reason: 'range' };
  return { ok: true, value: n };
}
```

Behaviour:

| Input | Result |
| --- | --- |
| empty / `-` / `.` (mid-typing) | no commit, no error — backspace always works |
| `abc`, `1e999` | popup "numbers only", value not committed |
| `2.5` where integer required | popup "whole numbers only" |
| out of range | popup with the allowed range, value not committed |
| valid | committed immediately to the store |
| blur / Enter | field snaps back to the last committed value |

The bad value **never reaches the store**, so the scene can never be asked to render an impossible state.

---

## 10. `LabelPin` — interactive 3D pills

Replacement for drei's `<Html>`. Three behaviours:

**Move.** Pointer-down captures the card; `pointermove` on `window` updates a `[dx, dy]` screen-space offset.
OrbitControls are disabled during the gesture (`useThree(s => s.controls).enabled = false`) so the camera cannot
fight the drag, then re-enabled on pointer-up.

**Thread.** When `hypot(dx, dy) > 6 px`, an absolutely-positioned SVG draws a dashed orange line from the anchor
point to the pill's centre, with a white-ringed dot at the anchor. Geometry:

```
left = min(0, dx), top = min(0, dy)     // SVG box spans anchor → pill
anchor  = (−left, −top)
pill    = (dx − left, dy − top)
```

**Resize.** A corner handle (revealed on hover) scales the card between **0.5× and 2.4×** at
`0.006 / px` of vertical drag. Scaling uses CSS `transform`, so KaTeX stays vector-crisp.

**Reset.** Double-click restores `defaultOffset` and `1×`.

Notes:

- `pointerEvents: 'none'` is set on the drei wrapper; the card re-enables it on itself. Empty space around a pill
  never steals orbit gestures.
- Pill transforms are **session-only** and intentionally not in the share payload (see limitations).
- `touch-action: none` makes drags work on tablets without scrolling the page.

---

## 11. Teacher whiteboard

- `<canvas>` sized to its container via `ResizeObserver`, backing store multiplied by `min(devicePixelRatio, 2)`.
- Stroke coordinates are **CSS pixels** (pointer position minus bounding rect), so the same data renders correctly
  on any DPR.
- Freehand uses `perfect-freehand` → outline polygon → quadratic-curve SVG path → `ctx.fill()`.
- Shapes are stamped from `shapeFrom`/`shapeTo`: rounded rect, ellipse, arrow head.
- Eraser removes the nearest committed stroke within 20 px of the pointer.
- **Redraw always reads `useCanvasStore.getState().strokes`.** It never closes over the render's `strokes` array.
  This single rule prevents a stale pointer handler from repainting cleared ink after a Clear.
- **Clear** (`onClearAll`) drops any in-flight draft, empties the store and wipes the bitmap under an identity
  transform — a synchronous, pixel-exact clear with no dependency on React's render cycle.

Known caveat: strokes are stored in the coordinate space at draw time, so resizing the panel after drawing does not
reflow existing ink. Acceptable for a projector workflow; a normalised (0–1) coordinate space is the future fix.

---

## 12. 3D scene

| Concern | Choice |
| --- | --- |
| Renderer | WebGL, `antialias: true`, `alpha: false`, `powerPreference: 'high-performance'` |
| DPR | capped at `[1, 2]` — phones with DPR 3+ would otherwise quadruple fragment cost |
| Camera | perspective, fov 45, `near 0.1`, `far 200`, initial `[7, 6, 7]` |
| Lighting | hemisphere + ambient + two directionals (one warm fill) — no shadows, for performance |
| Ground | drei `Grid` (24×24, section lines every 4), `axesHelper(5.5)`, subtle fog |
| Controls | OrbitControls: damping, `minDistance 2.5`, `maxDistance 30`, `maxPolarAngle ≈ 89°` |
| Camera persistence | `onEnd` writes rounded position into the store → included in share links |
| Remount | `<ThreeScene key={labId}>` guarantees a fresh scene graph per lab |

Scenes are built from primitives (boxes, spheres, lines, planes) — **no external models or textures**, so the app
has no asset pipeline and stays tiny on the wire.

---

## 13. Mathematics rendering

`Katex.tsx` wraps `katex.renderToString` with:

```ts
{ displayMode, throwOnError: false, trust: false }
```

- `throwOnError: false` means a malformed TeX renders as an error-coloured string instead of crashing a panel.
- `trust: false` disables `\href`, `\htmlClass` etc. — the renderer never emits arbitrary HTML/URLs.
- KaTeX CSS is imported once in `main.tsx`; fonts are bundled by Vite (no runtime font fetch).

---

## 14. Layout, responsiveness, typography

| Breakpoint | Behaviour |
| --- | --- |
| `≥ 1024 px` | three columns: left controls, canvas, right Concept Intro |
| `768–1023 px` | two columns; Concept Intro becomes a bottom sheet ("Concept Intro" pill) |
| `< 768 px` | canvas + header; chapters/controls in a slide-over drawer; intro in a bottom sheet |

- Panel widths: left default **320** (248–460), right default **420** (320–620), persisted as
  `vml:leftW` / `vml:rightW`; double-click a seam to reset.
- Height uses `100dvh` so mobile browser chrome cannot clip the canvas.
- `.panel-boost` (in `index.css`) applies an absolute type scale inside header and panels. Absolute sizes (not
  `em`) avoid compounding, and scoping avoids touching 3D labels or the canvas.

---

## 15. Error isolation

```
<MainLayout>
  ├─ left panel  ← <LabErrorBoundary labName="… controls">
  ├─ right panel ← <LabErrorBoundary labName="… intro">
  └─ canvas      ← <LabErrorBoundary labName="… 3D scene">
                     <ThreeScene>…</ThreeScene>
```

A crash in one slot renders a retry card **in that slot only**; the shell, other panels and whiteboard survive.
The boundary resets when the lab name changes, so switching chapters recovers automatically.

Because the boundary lives outside `<Canvas>`, a WebGL context loss or a thrown render inside R3F is caught too.

---

## 16. Performance

Current measured production build: **one ~1.78 MB (pre-gzip) JS chunk**, dominated by three.js.

Deliberate choices:

- No shadows, capped DPR, no post-processing, no external assets.
- Primitive geometry only; mesh counts bounded by store ranges.
- 60-step history cap so undo snapshots stay bounded (structured clones of small slices).
- Animated elements (`Parcel`, `Pulse`) mutate refs inside `useFrame` — **no React re-renders per frame**.
- Store selectors are narrow (`s.machine`, not the whole store) to avoid over-subscription.

Known budget gap: labs are not code-split. Code-splitting per lab is milestone 5.3 in the roadmap, targeting
≤ 250 KB gzip for the shell.

---

## 17. Accessibility status

Implemented: semantic buttons, `aria-label`s on icon-only actions, `aria-expanded` on the chapter toggle, modal
drawer/sheet with `role="dialog"` and `aria-modal`, browser-native focus outlines left intact (never suppressed),
32 px icon buttons with generous padding, and keyboard-operable sliders and fields.

Not yet done (tracked in roadmap 5.4): full keyboard path for 3D manipulation, `aria-live` announcements for verdict
changes, `prefers-reduced-motion` handling, contrast audit for small orange-on-white chips, and text alternatives
for scene state.

---

## 18. Build & deploy

```bash
npm run typecheck   # tsc --noEmit
npm run build       # vite build → dist/
npm run preview     # serve dist locally
```

`vite.config.ts`: `target: 'es2020'`, `chunkSizeWarningLimit: 1500` (raised knowingly for three.js), dev port 4327.

`vercel.json`: framework `vite`, `outputDirectory: dist`, SPA rewrite to `/index.html`. Because routing is hash-based,
the rewrite is a convenience rather than a requirement — GitHub Pages works without it.

---

## 19. Adding a lab (end-to-end)

1. **Pick the id** from `LabId` in `src/data/syllabus.data.ts` (e.g. `ch2.3`).
2. **Write the pure engine first.** Export every calculation so it can be tested without React.
3. **Create `src/labs/MyLab.tsx`** with the three exports. Reuse `LabelPin`, `ValidatedNumberField`, `Katex`,
   `Line` from drei, and the shared grid.
4. **Add a store slice**: interface + default + setters with clamping. Add the field to `CanvasState`.
5. **Wire history:** add the slice to `temporal(...).partialize`.
6. **Wire sharing:** add an optional field to `SharePayload` and `ShareableState`; include it in
   `buildSharePayload`; hydrate it in `MainLayout` behind a presence check.
7. **Register it:** `LABS['ch2.3'] = { scene, controls, intro }` in `App.tsx`.
8. **Flip the syllabus entry** to `status: 'Live lab'` and write a useful `hint`.
9. **Verify:** `npm run typecheck`, `npm run build`, and run the engine through a temporary esbuild harness:

   ```bash
   npx esbuild verify.ts --bundle --format=cjs --platform=node --outfile=verify.cjs
   node verify.cjs
   ```

10. **Manual pass:** open the lab, drag every control to both extremes, type garbage into each field, share the
    link, reopen it in a private window, and check the mobile drawer.

---

## 20. Debugging notes

| Symptom | Likely cause |
| --- | --- |
| Scene is empty / black | Check the error boundary message; a thrown render inside `<Canvas>` will now be caught |
| Undo does nothing for a new control | The slice is missing from `partialize` |
| Share link opens defaults | Payload field missing, or the hash was truncated by a chat app |
| Input shows an error and reverts | `ValidatedNumberField` rejected the value — check `min`/`max`/`integer` |
| Camera jumps between labs | A lab is mutating `cameraPosition` directly instead of letting OrbitControls report it |
| Orbit drags the wrong thing | A label is capturing the gesture; check `pointerEvents` on the wrapper |
| Dev console: "Attempted to synchronously unmount a root…" | Known R3F + React 19 StrictMode dev-only warning; not present in production |

---

## 21. Known technical debt

1. No test suite (CI currently verifies typecheck + build only).
2. Single bundle, no per-lab code splitting.
3. Whiteboard coordinates are not resize-normalised.
4. Label offsets are not shareable and reset on reload.
5. Build output and `tsconfig.tsbuildinfo` are no longer tracked, but repository history still contains the old
   `node_modules` blobs (~50 MB pack). A history rewrite is optional future maintenance.
6. English-only strings are inlined in components; i18n requires extraction.
7. No automated accessibility or visual-regression checks.
