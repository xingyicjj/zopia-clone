# Home Risk-Reduction Refactor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reduce regression risk on the Home page by extracting deterministic view-model logic into pure functions and locking current behavior with tests before refactoring.

**Architecture:** Keep `useWorkspaceController` and server contracts unchanged. Only extract pure derivation logic from `StudioHomePanel` and normalize UI label helpers in `app-helpers` to remove string corruption risk. Refactor incrementally with strict Red-Green cycles.

**Tech Stack:** React 19, TypeScript, Vitest, Testing Library, Vite.

---

### Task 1: Lock Existing Label Behavior (`app-helpers`)

**Objective:** Add focused tests for current helper contract before touching implementation.

**Files:**
- Create: `src/lib/app-helpers.test.ts`
- Modify: none
- Verify: targeted Vitest

- [ ] **Step 1: Write failing tests first**
  - Add tests for:
    - `displayRunStatus` (`idle/running/succeeded/failed`)
    - `displayGenericStatus` important statuses (`ready/queued/processing/completed/failed`)
    - `createRunningSteps` returns 5 ordered stages

- [ ] **Step 2: Run tests and confirm RED**
  - Run: `npx vitest run --pool=forks --maxWorkers=1 --fileParallelism=false src/lib/app-helpers.test.ts`
  - Expected: test file fails (missing file/expectation mismatch)

- [ ] **Step 3: Implement minimal helper normalization**
  - Use explicit escaped unicode strings in `src/lib/app-helpers.ts` for status and stage labels.
  - Keep function signatures and return semantics unchanged.

- [ ] **Step 4: Re-run targeted tests and confirm GREEN**
  - Run: `npx vitest run --pool=forks --maxWorkers=1 --fileParallelism=false src/lib/app-helpers.test.ts`
  - Expected: pass

---

### Task 2: Extract Home Derivation Logic to Pure Module

**Objective:** Reduce component coupling by moving session/fallback/background derivation out of `StudioHomePanel`.

**Files:**
- Create: `src/lib/studio-home.ts`
- Create: `src/lib/studio-home.test.ts`
- Modify: `src/components/studio-shell.tsx`
- Verify: targeted Vitest + existing component test

- [ ] **Step 1: Write failing tests first (`studio-home`)**
  - Add tests for:
    - filtering sessions by `baseId + episodeId`
    - sorting by `updatedAt` desc
    - limiting recent sessions to 4
    - fallback project fill count and de-duplication
    - deterministic showcase background output by title seed

- [ ] **Step 2: Run tests and confirm RED**
  - Run: `npx vitest run --pool=forks --maxWorkers=1 --fileParallelism=false src/lib/studio-home.test.ts`
  - Expected: fail because module/functions do not exist yet

- [ ] **Step 3: Implement minimal pure helpers**
  - Add:
    - `getRecentSessionsForHome(...)`
    - `getFallbackProjectsForHome(...)`
    - `buildShowcaseBackground(title: string)`
  - Avoid importing React in this module.

- [ ] **Step 4: Integrate component with helper module**
  - Update `StudioHomePanel` to use extracted helpers.
  - Keep existing rendering and handlers unchanged.

- [ ] **Step 5: Re-run tests and confirm GREEN**
  - Run:
    - `npx vitest run --pool=forks --maxWorkers=1 --fileParallelism=false src/lib/studio-home.test.ts`
    - `npx vitest run --pool=forks --maxWorkers=1 --fileParallelism=false src/components/studio-home-panel.test.tsx`
  - Expected: pass

---

### Task 3: Regression Guard for Home Rendering

**Objective:** Ensure extracted logic does not change visible home behavior.

**Files:**
- Modify: `src/components/studio-home-panel.test.tsx`
- Verify: targeted + broader app tests

- [ ] **Step 1: Add one behavior test (RED first)**
  - Add assertion that Home page can render with sparse `routeBrowser` and still shows stable project cards.

- [ ] **Step 2: Run single test and confirm RED**
  - Run: `npx vitest run --pool=forks --maxWorkers=1 --fileParallelism=false src/components/studio-home-panel.test.tsx`
  - Expected: new test fails before implementation adjustment

- [ ] **Step 3: Minimal implementation adjustment**
  - Apply only the smallest component change required to satisfy new assertion.

- [ ] **Step 4: Re-run targeted tests and confirm GREEN**
  - Run: `npx vitest run --pool=forks --maxWorkers=1 --fileParallelism=false src/components/studio-home-panel.test.tsx`
  - Expected: pass

---

### Task 4: Full Verification + Architecture Review Exit Criteria

**Objective:** Verify no regressions and generate review findings.

**Files:**
- Modify: none (verification/reporting only)
- Verify: full tests + build + browser check

- [ ] **Step 1: Run full tests**
  - Run: `npx vitest run --pool=forks --maxWorkers=1 --fileParallelism=false`
  - Expected: all tests pass

- [ ] **Step 2: Run production build**
  - Run: `npm run build`
  - Expected: build passes

- [ ] **Step 3: Browser smoke check**
  - Verify `/home` on desktop + mobile screenshots and key text/buttons.

- [ ] **Step 4: gstack-review style findings**
  - Report by severity:
    - regression risk
    - missing test cases
    - edge cases
    - latent bugs
    - “surface fix but root cause unresolved” risks
