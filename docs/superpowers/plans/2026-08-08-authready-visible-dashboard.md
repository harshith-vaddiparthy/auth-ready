# AuthReady Visible Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Run the requested shadcn `sidebar-07` dashboard with the Tangerine theme at a verified local URL before any AuthReady customization or backend implementation.

**Architecture:** This phase creates a standalone Next.js application in `web/` while preserving the approved specification in `docs/`. shadcn owns the initial block and theme installation. The phase ends with lint, production-build, HTTP, and browser checks against the real local development server.

**Tech Stack:** Node.js, pnpm, Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, TweakCN Tangerine theme

---

## Scope boundary

This plan implements Phase 1 only. It does not rename the dashboard for AuthReady, add synthetic healthcare data, create backend services, install OCR tools, or add persistence. Those are separate working phases after the user sees and approves the live baseline.

## File structure for this phase

```text
auth ready/
├── .gitignore                                      # root development artifacts
├── docs/superpowers/specs/2026-08-08-authready-design.md
├── docs/superpowers/plans/2026-08-08-authready-visible-dashboard.md
└── web/
    ├── package.json                                # frontend commands and dependencies
    ├── components.json                             # shadcn registry configuration
    ├── src/app/layout.tsx                          # root document and global styles
    ├── src/app/page.tsx                            # sidebar-07 dashboard entry point
    ├── src/app/globals.css                         # Tangerine design tokens
    ├── src/components/                             # sidebar-07 and shadcn components
    └── public/                                     # dashboard assets
```

The exact component files below `web/src/components/` are registry-controlled output. Do not manually pre-create or rewrite them during this baseline phase.

### Task 1: Scaffold the smallest compatible Next.js application

**Files:**
- Create: `.gitignore`
- Create: `web/package.json`
- Create: `web/src/app/layout.tsx`
- Create: `web/src/app/page.tsx`
- Create: remaining standard `create-next-app` files under `web/`
- Preserve: `docs/superpowers/specs/2026-08-08-authready-design.md`

- [ ] **Step 1: Record the clean pre-scaffold state**

Run:

```bash
git status --short --branch
test -f docs/superpowers/specs/2026-08-08-authready-design.md
test ! -e web
```

Expected: branch `main` is clean, the specification exists, and `web/` does not exist.

- [ ] **Step 2: Scaffold Next.js non-interactively**

Run from the repository root:

```bash
pnpm create next-app web \
  --typescript \
  --tailwind \
  --eslint \
  --app \
  --src-dir \
  --import-alias '@/*' \
  --use-pnpm \
  --yes
```

Expected: `web/package.json`, `web/src/app/page.tsx`, and `web/src/app/globals.css` exist and dependencies install successfully.

- [ ] **Step 3: Add root-only development ignores**

Create `.gitignore` with exactly:

```gitignore
.DS_Store
.superpowers/
.playwright/
test-results/
playwright-report/
```

The generated `web/.gitignore` remains responsible for `.next/`, `node_modules/`, environment files, and other Next.js artifacts.

- [ ] **Step 4: Verify the untouched scaffold**

Run:

```bash
pnpm --dir web lint
pnpm --dir web build
```

Expected: both commands exit with status 0.

- [ ] **Step 5: Commit the scaffold**

Run:

```bash
git add .gitignore web docs/superpowers/plans/2026-08-08-authready-visible-dashboard.md
git commit -m "chore: scaffold AuthReady web app"
```

Expected: a new commit containing the plan, root ignore file, and generated Next.js application.

### Task 2: Initialize shadcn and install the requested dashboard

**Files:**
- Create: `web/components.json`
- Create/modify: `web/src/app/page.tsx`
- Create: registry-selected files under `web/src/components/`
- Create/modify: shadcn utility files under `web/src/lib/`
- Modify: `web/package.json`
- Modify: `web/pnpm-lock.yaml`

- [ ] **Step 1: Initialize shadcn with defaults**

Run:

```bash
cd web
pnpm dlx shadcn@latest init --defaults
```

Expected: `components.json` is created and the command exits without an interactive question.

- [ ] **Step 2: Install the user-selected sidebar block**

Run from `web/` exactly as requested:

```bash
pnpm dlx shadcn@latest add sidebar-07
```

If the CLI asks whether to overwrite the generated demo page or components, accept the registry version because this is a new scaffold with no user-authored UI.

Expected: `src/app/page.tsx` renders the sidebar block and the referenced sidebar/chart/table components exist.

- [ ] **Step 3: Verify registry imports and generated files**

Run:

```bash
test -f components.json
rg -n "AppSidebar|SidebarProvider|SidebarInset" src/app src/components
pnpm lint
```

Expected: the three sidebar symbols are found and lint exits with status 0.

- [ ] **Step 4: Commit the dashboard block**

Run from the repository root:

```bash
git add web
git commit -m "feat: install shadcn sidebar dashboard"
```

Expected: a new commit containing the registry-generated dashboard.

### Task 3: Apply the Tangerine theme after the dashboard

**Files:**
- Modify: `web/src/app/globals.css`
- Potentially modify: `web/package.json`, `web/pnpm-lock.yaml`, and registry configuration if required by the theme installer

- [ ] **Step 1: Capture the pre-theme token values**

Run from `web/`:

```bash
rg -n -- "--primary:|--accent:|--chart-1:" src/app/globals.css
```

Expected: the existing shadcn token definitions are printed for comparison.

- [ ] **Step 2: Install the exact requested theme**

Run from `web/`:

```bash
pnpm dlx shadcn@latest add https://tweakcn.com/r/themes/tangerine.json
```

If the CLI asks to overwrite `src/app/globals.css`, accept because applying Tangerine is the explicit purpose of this step.

Expected: the command succeeds and updates the theme tokens.

- [ ] **Step 3: Confirm Tangerine tokens are present**

Run:

```bash
rg -n -- "--primary:|--accent:|--chart-1:|--sidebar-primary:" src/app/globals.css
```

Expected: all four token families exist in the resulting stylesheet and differ appropriately between `:root` and `.dark` where provided by the registry.

- [ ] **Step 4: Run static and production verification**

Run:

```bash
pnpm lint
pnpm build
```

Expected: both commands exit with status 0, with `/` included in the successful Next.js route output.

- [ ] **Step 5: Commit the theme**

Run from the repository root:

```bash
git add web
git commit -m "style: apply Tangerine dashboard theme"
```

Expected: a focused commit containing only theme-related changes.

### Task 4: Launch and visually verify the live dashboard

**Files:**
- No source changes expected
- Runtime artifact: local Next.js development process

- [ ] **Step 1: Start the development server on a known port**

Run from `web/` in a persistent terminal session:

```bash
pnpm dev --hostname 127.0.0.1 --port 3000
```

Expected: Next.js prints `Ready` and `http://127.0.0.1:3000` without compilation errors.

- [ ] **Step 2: Verify the HTTP response independently**

Run in another shell:

```bash
curl --fail --silent --show-error http://127.0.0.1:3000/ > /tmp/authready-dashboard.html
rg -n "Dashboard|sidebar" /tmp/authready-dashboard.html
```

Expected: `curl` exits with status 0 and the rendered HTML contains dashboard/sidebar content.

- [ ] **Step 3: Inspect the real page in a browser**

Open `http://127.0.0.1:3000/` and verify:

- sidebar and header render;
- dashboard content renders without a runtime error overlay;
- Tangerine/orange primary accents are visible;
- there is no horizontal page overflow at desktop width;
- the browser console has no application errors.

Expected: all checks pass. Any registry/runtime defect is fixed before handoff, followed by another `pnpm lint` and `pnpm build`.

- [ ] **Step 4: Hand off the live visual baseline**

Provide the user with `http://127.0.0.1:3000/`, state that this is the uncustomized shadcn/Tangerine baseline, and leave the development server running so the page remains available for visual review.

### Task 5: Baseline checkpoint

**Files:**
- No source changes expected unless visual verification found a defect

- [ ] **Step 1: Verify repository cleanliness and commit history**

Run from the repository root:

```bash
git status --short --branch
git log --oneline -4
```

Expected: branch `main` is clean and the history includes the design, scaffold, sidebar, and Tangerine commits.

- [ ] **Step 2: Stop before AuthReady customization**

Do not begin healthcare UI changes in this phase. Wait for the user to view the live baseline and confirm the next visual iteration.

