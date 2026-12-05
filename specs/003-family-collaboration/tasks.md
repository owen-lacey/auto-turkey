# Tasks: Family Collaboration

**Input**: Design documents from `/specs/003-family-collaboration/`
**Prerequisites**: plan.md ✓, spec.md ✓

**Organization**: Tasks grouped by user story for independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US6)
- File paths are relative to repository root

---

## Phase 0: Unblock

- [x] T001 Resolve spec US5: claimed dishes are still cooked here; claims don't affect the solver
- [x] T002 Spike: port the model to cpsat-js and time it (see plan.md "Performance")
- [ ] T003 cpsat-js: add `newOptionalIntervalVar(start, size, end, isPresent, name)` (interval constraint with `enforcementLiteral`), with a test
- [ ] T004 [P] cpsat-js: `LinearExpr.plus` accepts `LinearExprLike`; ship or un-document `maxDeterministicTime` / `randomSeed`. Publish a new version

**Checkpoint**: Solver API covers the current model

---

## Phase 1: Setup

- [ ] T005 Add `cpsat-js` and `@supabase/supabase-js` to frontend/package.json
- [ ] T006 [P] Add `optimizeDeps.exclude: ['cpsat-js']` to frontend/vite.config.ts
- [ ] T007 [P] Add `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` to frontend/.env.local, using the values from the SDOKB project
- [ ] T008 [P] Move backend/AutoTurkey.Api/Data/dishes.json to frontend/src/data/dishes.json

---

## Phase 2: Foundational (Solver + Data)

### Supabase

- [ ] T009 Create `autoturkey_settings`, `autoturkey_task_state` and `autoturkey_dishes` in the SDOKB Supabase project (schema in plan.md)
- [ ] T010 Enable RLS with anon policies on the three tables, and add them to the `supabase_realtime` publication

### Solver

- [ ] T011 Port ScheduleOptimizer.cs to frontend/src/solver/buildModel.ts and solve.ts (`numWorkers: 1`), run it in solver.worker.ts, and confirm the solve time on a real phone
- [ ] T012 Add the tie-break objective: maximise the earliest start, then the sum of starts
- [ ] T013 frontend/src/solver/solve.test.ts: the TS port meets dinner time with the same earliest start as the .NET version

**Checkpoint**: The client produces today's schedule with no backend

---

## Phase 3: US1 - Identify Myself (P1)

- [ ] T014 [US1] frontend/src/hooks/useIdentity.ts: name in localStorage
- [ ] T015 [US1] Name prompt on first visit, and a way to change the name

---

## Phase 4: US3 - Live Recalculation (P1)

- [ ] T016 [US3] frontend/src/services/supabase.ts: client, plus reads and writes of facts (upsert keeps the earliest `started_at`)
- [ ] T017 [US3] frontend/src/hooks/useFacts.ts: initial fetch + Realtime subscription
- [ ] T018 [US3] Solver: fix done and started intervals; unstarted tasks start ≥ shared "now"
- [ ] T019 [US3] Solver: when infeasible, minimise the latest end and return the earliest achievable dinner time
- [ ] T020 [US3] frontend/src/hooks/usePlan.ts: facts → solve → plan (replaces useSchedule.ts and services/api.ts)
- [ ] T021 [US3] solve.test.ts: identical facts give identical plans; a late start shifts dependents; an infeasible plan returns the earliest dinner time

---

## Phase 5: US2 - Mobile Start / Done (P1) 🎯 MVP

- [ ] T022 [US2] frontend/src/views/MobileView.tsx: Now / Next / Later, big Start / Done buttons
- [ ] T023 [US2] "Started earlier…" time input and Undo
- [ ] T024 [US2] Prep tasks use the same Start / Done flow (replaces the PrepSection toggle)
- [ ] T025 [US2] Routing: `/` Gantt, `/me` mobile

**Checkpoint**: The kitchen can run the day from phones

---

## Phase 6: US4 - Tablet Gantt (P2)

- [ ] T026 [US4] Move GanttChart into frontend/src/views/GanttView.tsx, with status styles for pending / started / done / late
- [ ] T027 [P] [US4] Tap-to-open task details (TaskPopover without hover)
- [ ] T028 [P] [US4] Landscape tablet layout: all machine rows and the now-marker visible
- [ ] T029 [US4] Earliest-achievable-dinner info banner, no actions (shared with MobileView)

---

## Phase 7: US5 - Claims (P2)

- [ ] T030 [US5] frontend/src/components/NamePicker.tsx: me / known names / free text (shared with US6)
- [ ] T031 [US5] Claim / release dish on MobileView, for anyone, plus a "My dishes" filter (claimed or cooking)
- [ ] T032 [US5] Claim badges on the Gantt

---

## Phase 8: US6 - Due-Now Nudges (P2)

- [ ] T033 [US6] Set or clear a dish's cook on MobileView with NamePicker; show the cook on the Gantt
- [ ] T034 [US6] frontend/src/hooks/useNudges.ts: due, unstarted, unacknowledged tasks for this device (tablet: all; phone: cook = me, or every task whose dish has no cook), re-checked every 15 s
- [ ] T035 [US6] frontend/src/components/NudgeModal.tsx: one modal listing the due tasks, with Start and Acknowledge buttons; writes `nudge_acked_at`; vibration and sound
- [ ] T036 [US6] Test: useNudges selection rules (cook, no cook, acknowledged, already started)

---

## Phase 9: Ship & Clean Up

- [ ] T037 Delete backend/, DevTimeControls and useMockTime
- [ ] T038 Update README.md architecture section
- [ ] T039 Create the Vercel project, set env vars, deploy, and share the link
- [ ] T040 Dry run on real devices: a tablet and two phones, simulating early and late starts and a due-now nudge

---

## Dependencies & Execution Order

- Phase 0 (T003) blocks the solver port (T011)
- T011's phone check is a go / no-go gate for client-side solving
- US1 and US3 come before US2 (writes need a name, and the mobile view shows the plan)
- US4, US5 and US6 can run in parallel after US2; T030 (NamePicker) comes before T031 and T033
