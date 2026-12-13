# Development guide — clone, run, and contribute

This is the newcomer path: from a GitHub account to a pull request, without breaking anything.

> **The rule:** you clone **your fork**, you push to **your fork**, and you open a pull request.
> Nobody except the maintainer pushes to `rishi20242/Virtua-Lab`. Do not ask for write access — you do not need it.

---

## 1. How the remotes work

```
                    ┌─────────────────────────────────────┐
                    │  upstream: rishi20242/Virtua-Lab    │  ← read-only for you
                    └──────────────────┬──────────────────┘
                                       │ fork
                    ┌──────────────────▼──────────────────┐
                    │  origin: <you>/Virtua-Lab           │  ← you push here
                    └──────────────────┬──────────────────┘
                                       │ clone
                    ┌──────────────────▼──────────────────┐
                    │  your laptop → feature branch → PR  │
                    └─────────────────────────────────────┘
```

- `origin` = your fork. **All pushes go here.**
- `upstream` = the canonical repo. **Fetch only, never push.**

---

## 2. Prerequisites

| Tool | Version | Check |
| --- | --- | --- |
| Git | any recent | `git --version` |
| Node.js | **20 LTS or newer** | `node -v` |
| npm | 10+ (ships with Node 20) | `npm -v` |

Optional but recommended: [nvm](https://github.com/nvm-sh/nvm) (macOS/Linux) or
[nvm-windows](https://github.com/coreybutler/nvm-windows), so `nvm use` reads the repo's `.nvmrc` automatically.

---

## 3. Fork the repository

Open <https://github.com/rishi20242/Virtua-Lab> and click **Fork** → **Create fork**.

You now own `https://github.com/<your-username>/Virtua-Lab`.

---

## 4. Clone **your fork**

```bash
git clone https://github.com/<your-username>/Virtua-Lab.git
cd Virtua-Lab
```

Clone the whole repository (do not use `--depth 1`) — you need the full history to rebase cleanly later.

---

## 5. Connect `upstream`

```bash
git remote add upstream https://github.com/rishi20242/Virtua-Lab.git
git remote -v
```

Expected:

```
origin    https://github.com/<your-username>/Virtua-Lab.git (fetch)
origin    https://github.com/<your-username>/Virtua-Lab.git (push)
upstream  https://github.com/rishi20242/Virtua-Lab.git (fetch)
upstream  https://github.com/rishi20242/Virtua-Lab.git (push)
```

To make an accidental `git push upstream` fail loudly:

```bash
git remote set-url --push upstream DISABLED
```

---

## 6. Install and run

```bash
npm install          # reads .npmrc (legacy-peer-deps) and package-lock.json
npm run dev          # http://localhost:4327
```

If 4327 is busy:

```bash
npm run dev -- --port 5180 --strictPort
```

Open the printed URL, click **Start Exploring**, and confirm a lab renders before you change anything. That is your
baseline.

### Platform notes

| OS | Notes |
| --- | --- |
| **Windows** | PowerShell is fine. If `npm` scripts are blocked, run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once. Use `npm.cmd` only if your shell requires it. |
| **macOS** | If `node` is missing, `brew install node@20` or use nvm. |
| **Linux** | Same as macOS; ensure `build-essential` is present for native optional deps. |
| **WSL** | Works, but run the dev server inside WSL and open the forwarded port in Windows. |

---

## 7. Create a branch

Never work on `main` in your fork — it must stay clean for syncing.

```bash
git switch -c lab/ch2-3-arithmetic-progression
# or fix/<slug>, docs/<slug>, chore/<slug>
```

---

## 8. Develop

Read these before writing code:

- [`CONTRIBUTING.md`](../CONTRIBUTING.md) — code style, Concept Intro standard, PR checklist.
- [`docs/ARCHITECTURE.md`](ARCHITECTURE.md) — store, share payload, lab contract.
- [`docs/ROADMAP.md`](ROADMAP.md) — what is planned and what is explicitly out of scope.

A new lab touches, at minimum:

1. `src/data/syllabus.data.ts` — id, label, title, hint, status.
2. `src/labs/YourLab.tsx` — `Scene`, `Controls`, `Intro` + pure maths functions.
3. `src/store/useCanvasStore.ts` — slice, defaults, clamped setters, `partialize`.
4. `src/lib/urlCompression.ts` — optional share field.
5. `src/components/MainLayout.tsx` — hydration for that field.
6. `src/App.tsx` — `LABS[id]` registration.

---

## 9. Verify before pushing

```bash
npm run typecheck    # must be 0 errors
npm run build        # must succeed
npm run preview      # optional: test the production build
```

Then the manual pass (extreme values, invalid input, share/reopen, 360 px width, undo/redo). The full checklist is in
[`CONTRIBUTING.md`](../CONTRIBUTING.md#testing-before-a-pr).

CI runs exactly `npm ci && npm run typecheck && npm run build` on every pull request. If it is red, the PR will not be
reviewed yet.

---

## 10. Commit

Conventional Commits, one logical change per commit:

```bash
git add .
git commit -m "feat(lab): add Ch 2.3 arithmetic progression lab"
```

Do **not** commit:

- `node_modules/` (ignored),
- `dist/` (ignored),
- `*.tsbuildinfo` (ignored),
- `.env` files, editor folders, or screenshots of students.

---

## 11. Push to **your fork**

```bash
git push -u origin lab/ch2-3-arithmetic-progression
```

If you accidentally try to push to the canonical repo, it will be rejected — you have no write access, by design.

---

## 12. Open the pull request

GitHub will show a **Compare & pull request** button on your fork. Target:

```
base repository: rishi20242/Virtua-Lab   base: main
head repository: <you>/Virtua-Lab        compare: lab/ch2-3-arithmetic-progression
```

In the description, fill the PR template: what changed, how to verify, screenshots for 3D/layout work. Link the issue
it closes (`Closes #42`).

A maintainer reviews, may ask for changes, and merges. You do not need to delete your branch immediately.

---

## 13. Keep your fork in sync

Before starting new work, or when a PR sits for a while:

```bash
git switch main
git fetch upstream
git rebase upstream/main
git push origin main            # your fork only
```

Then rebase your feature branch:

```bash
git switch lab/ch2-3-arithmetic-progression
git rebase main
git push --force-with-lease     # safe force: only your branch, only if nobody else uses it
```

`--force-with-lease` refuses to overwrite work you have not seen. Never use plain `--force` on `main`.

---

## 14. Troubleshooting

| Symptom | Fix |
| --- | --- |
| `npm install` fails on a peer-dependency conflict | Confirm `.npmrc` exists with `legacy-peer-deps=true`, then `npm install` again |
| `npm ci` fails locally | `npm ci` requires the lockfile to match `package.json`; run `npm install` first, and do not edit the lockfile by hand |
| Blank white screen | Open DevTools → Console. A lab crash is caught by an error boundary; a module error appears here |
| Canvas is empty but controls work | WebGL may be disabled or software-rendered; check `chrome://gpu` |
| Port already in use | `npm run dev -- --port 5180 --strictPort` |
| Fonts or KaTeX look wrong | Hard reload (Ctrl/Cmd + Shift + R) — Vite caches aggressively |
| `npm run typecheck` fails only in CI | You are on a different Node version; `nvm use` reads `.nvmrc` |
| Windows: `npm` not recognized in Git Bash | Use PowerShell, or ensure Node is on `PATH` |

---

## 15. What to expect from review

- Response time is best effort; this is a volunteer project.
- Reviews focus on: mathematical correctness, student experience, performance on low-end devices, and the anonymous
  path staying intact.
- "No" usually means "not yet" or "not in this shape" — the roadmap explains the sequencing.
- First-time contributors are explicitly welcome. Say so in the PR if it is your first; you will get more guidance,
  not more scrutiny.

Thank you for making a classroom somewhere a little better.
