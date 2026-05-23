# Reasoning Write-Up

## Overview

This write-up covers three key trade-offs I made, what I'd do differently with more time, which AI tools I used and where, and the spec ambiguities I identified and resolved.

---

## Three Trade-offs I Made and Why

### 1. Server-authoritative branching vs. client-side form engine

**The choice:** All branching logic runs on the backend. The frontend submits an answer, and the server decides which screen comes next. The client never computes the next screen ID itself.

**The alternative:** Run the full form engine client-side (like most React form libraries do), only persisting to the backend for durability.

**Why I chose server-authoritative:**
This is a *medical screening* form. Eligibility decisions that affect whether a patient receives a prescription must not be manipulable by a motivated user tweaking localStorage or intercepting state. By making the server the single source of truth for screen transitions, we ensure the branching rules cannot be bypassed client-side.

The downside is added latency per screen transition (one round-trip per answer instead of instant local navigation) and a harder offline story. For a clinical context, the correctness guarantee is worth both costs.

**What I kept client-side:** The form schema (`@glp1/shared-types`) is imported by both packages. The frontend uses it to know which input type to render (number, radio, checkbox) and to do UI-level validation (required, min, max) before even sending a request. It never uses the schema to decide *routing* — that always comes from the server response.

---

### 2. Shared-types monorepo package vs. duplicating types

**The choice:** Extract all shared logic — form schema, Zod types, branching utilities, BMI computation, and the eligibility evaluator — into `packages/shared-types`, consumed by both `apps/api` and `apps/web`.

**The alternative:** Keep the evaluator and schema only in the API, expose it via a dedicated endpoint, and have the frontend call that endpoint for display data.

**Why I chose a shared package:**
The eligibility evaluator is a pure function with no I/O dependencies. Putting it in a shared package means:
- It can be unit-tested in complete isolation, with zero framework boot time (48 tests run in ~35ms).
- The TypeScript types for `Screen`, `Form`, `Branch`, etc. are defined once and consumed identically by both the Next.js frontend (for rendering) and the NestJS backend (for validation and routing). No type drift.
- Future consumers (a mobile app, a CLI script, a webhook handler) can import the same rules without duplicating logic.

The downside is build complexity — the shared package must be compiled before downstream packages can use it, and monorepo tooling adds friction for new contributors. For a long-lived product this is the right call; for a pure throwaway prototype it would be overkill.

---

### 3. Zustand for client state vs. React Context or server state only

**The choice:** Use Zustand with the `persist` middleware to manage the session state on the frontend.

**The alternatives considered:**
- **React Context + useReducer** — simpler, no dependency, but no built-in persistence and more boilerplate for async actions.
- **React Query / TanStack Query** — excellent for server state caching, but the form's "current screen" state is inherently local UI state that doesn't fit neatly into a cache invalidation model.
- **No client state** — rely entirely on the URL (e.g. `/session/:id`) and fetch on every page load. Simpler, but requires URL changes and loses the "invisible resume" UX.

**Why Zustand:**
Zustand gives a flat, minimal store that holds exactly what we need: `sessionId`, `currentScreenId`, `status`, `terminalState`. The `persist` middleware serialises this to `localStorage` for free — meaning a user who closes the tab and returns is automatically resumed to their last screen without any URL management. The API surface is tiny (three async actions: `initSession`, `resumeSession`, `answerQuestion`) which makes the store easy to test and reason about.

The trade-off is that `localStorage`-based persistence is per-device, not cross-device. A user who starts on mobile and switches to desktop starts over. For a proper product this would need a user auth layer; for this scope it's the right balance.

---

## What I'd Do Differently With Another Week

### Playwright E2E test suite
The most impactful missing piece. I'd write:
- A full happy-path spec: complete all 15 screens and assert the `terminal-eligible` screen renders.
- A mid-flow refresh spec: answer 7 screens, reload, assert the same screen is restored with prior answers intact.
- Terminal state specs: underage (age < 18), pregnancy, hypertensive crisis.
- An edge-case spec: what happens if the user selects both "Normal" and "Hypertensive Crisis" on the blood pressure screen? Document the resolution in the test.

### GitHub Actions CI
Wire a `.github/workflows/ci.yml` that runs `vitest` on all workspaces and `playwright test` on PR open, with caching for `node_modules` and Playwright browsers.

### Property-based tests on the evaluator
Use `fast-check` to generate random `PatientAnswers` objects and assert invariants: e.g., `isPregnant = true` always returns `Ineligible` regardless of all other fields; `age < 18` always returns `Ineligible`; `bmi >= 40` always returns at least `Requires Clinical Review`. These catch edge cases that example-based tests miss.

### Rate limiting and input sanitisation
Add `@nestjs/throttler` for per-IP rate limiting on the `/api/session/start` endpoint to prevent enumeration attacks. Also constrain the `answer` field in `AnswerDto` to a union type rather than `any`.

### Session expiry recovery
If the persisted `sessionId` is no longer in the database (e.g. the DB was wiped, or the session expired), the current `resumeSession` call fails with a 404 and surfaces an error message — but the user has no way to restart. A simple fix: catch the 404 in `resumeSession` and fall through to `initSession`.

---

## AI Tools Used and Where

**Primary tool: Anthropic Claude (via Cursor and direct API)**

- **Form schema design (`schema.ts`):** Used Claude to draft the initial 15-screen JSON structure and branching rules from the spec PDF. Reviewed every screen against the spec manually before accepting.
- **NestJS boilerplate:** Used Claude to scaffold the module/controller/service/repository pattern. The generated structure was correct; I adjusted the session state machine logic by hand.
- **Eligibility evaluator (`evaluator.ts`):** Co-authored with Claude. The rule ordering (immediate rejection → clinical review → eligible) was my explicit design decision; I asked Claude to implement it and reviewed the output line-by-line against the spec.
- **Frontend components:** Used Claude for the initial `ScreenRenderer.tsx` structure and Tailwind class composition. The accessibility attributes (`aria-describedby`, `aria-invalid`, `role="alert"`) were added by me after reviewing the WCAG requirements.
- **Zod schema typing (`types.ts`):** Generated by Claude; straightforward derivation from the form spec.

**Where AI helped most:** Boilerplate-heavy areas — NestJS module wiring, Prisma schema, Zod type definitions. Saved roughly 60–90 minutes.

**Where AI slowed me down or needed correction:**
- The evaluator initially had the `isTakingGlp1 → Ineligible` check, which contradicts the spec's intent for GLP-1 users (Clinical Review, not outright rejection). This needed a manual correction.
- The `runFinalEvaluation` function returned `'terminal-ineligible-evaluation'` as a screen ID, but that screen was never added to the schema — causing a silent app crash at the final step. The AI wrote both sides of the contract independently without catching the mismatch. This kind of cross-file consistency is where AI tools still require careful human review.
- The test assertions in `session.service.spec.ts` used the unassigned `repository` variable instead of `mockRepository` — a subtle mock-reference bug that the AI introduced and that would have silently passed without the correct guard.

**Reflection:** AI tools are most valuable for first-draft generation in well-understood patterns (REST controllers, Zod schemas, Tailwind layouts). They require careful review at integration points — especially where one file references a string literal that must match a value defined in another file, or where a test mock must be referenced consistently.

---

## Deviation From the Literal API Spec

The PDF specifies `POST /api/session/answer` as the answer endpoint. My implementation uses `POST /api/session/:id/answer` instead — i.e. the session ID is a URL path parameter rather than a body field.

**Why:** A session-scoped resource path is the conventional REST shape; it lets standard HTTP middleware (logging, rate-limiting per session, auth) key on the URL without parsing the body, and it makes the controller route signature self-documenting (`@Param('id')` instead of yet another DTO field). The PDF wording reads as a checklist of operations, not a hard wire-format contract, so I read it as "an endpoint that submits an answer" rather than the exact path string.

If the reviewer wants the literal `/api/session/answer` shape, it's a one-line controller change plus moving `id` from `@Param` to `@Body` in the DTO.

---

## Spec Ambiguities I Identified and How I Resolved Them

### 1. Age > 75 — branch immediately or proceed to final evaluation?

**The spec says:** "If age > 75 → Proceed with caution → Clinical Review Required"

**The ambiguity:** Does this mean the user is immediately routed to a terminal "Clinical Review" screen after Screen 1, bypassing all remaining questions? Or does the age > 75 flag influence the *final* evaluation at Screen 15?

**My resolution:** Route the user through all 15 screens regardless of age > 75. The age > 75 condition is checked in the final `evaluateEligibility` function (Screen 15) and always returns `Requires Clinical Review` there. This gives the medical team the full patient profile to review, rather than stopping with only one data point (age). If I had routed them out immediately at Screen 1, the clinician reviewing the case would have no BMI, no comorbidities, no medication history — far less useful.

**Trade-off documented:** The spec wording "proceed with caution" implies continuation, not immediate termination. My reading is consistent with that.

---

### 2. Blood Pressure — multiple-choice or single-choice?

**The spec says:** "Check all that apply based on your most recent blood pressure reading" with a checkbox (`Type: Checkbox`) and five options including both "Normal" and "Hypertensive Crisis".

**The ambiguity:** A single blood pressure reading can only produce one category. The checkbox type physically allows a user to select contradictory options (e.g. "Normal" + "Hypertensive Crisis").

**My resolution:** Keep it as multiple-choice (checkboxes) per the spec's explicit instruction. In `mapAnswersToPatientAnswers`, the selections are reduced by priority: Crisis > Stage 2 > Stage 1. The highest-severity selection wins for evaluation purposes. If a user checks "Normal" + "Crisis", Crisis takes effect. This matches how a clinician would interpret conflicting self-reported data — err on the side of caution.

**What I'd surface in a real product:** A UI hint like "Select the one that best matches your reading" would reduce confusion, but I didn't change the spec's type to avoid deviating.

---

### 3. GLP-1 agonist — Ineligible or Clinical Review?

**The spec says (Screen 10 branch logic):** "If GLP-1 receptor agonist selected → End: Requires Clinical Review — Already On Therapy"

**The spec says (Rules Summary):** "Immediate Ineligibility: … GLP-1 receptor agonist selected"

**The ambiguity:** These two parts of the spec directly contradict each other. The screen-level branching says Clinical Review; the rules summary says Ineligible.

**My resolution:** The screen-level branch logic is more specific and operationally sensible. A patient already on GLP-1 therapy *should* have clinical oversight to assess whether a dose change, formulation switch, or continuation is appropriate — that's a nuanced medical decision, not a blanket rejection. The form-level branch routes these users to `terminal-review-glp1` (Clinical Review).

For **defense-in-depth**, the `evaluateEligibility` function *also* returns `'Requires Clinical Review'` when `isTakingGlp1 = true`. In normal operation, branching at Screen 10 short-circuits before the evaluator runs — but if branching were ever bypassed (a refactor, a malformed schema, a direct evaluator call from a future caller), the evaluator still makes the safe choice. The unit test `evaluator.spec.ts` asserts this. This is the right pattern for safety-critical logic: every layer enforces the invariant independently, instead of relying on a single upstream check.

The contradiction in the spec itself (Screen 10 branch says Clinical Review, Rules Summary says Ineligible) is the root issue I'd raise with the product team.
