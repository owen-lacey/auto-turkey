# Feature Specification: Family Collaboration

**Feature Branch**: `003-family-collaboration`
**Created**: 2026-12-05
**Status**: Draft
**Input**: User description: "Host this website. A tablet-friendly gantt chart showing the state of play. A mobile view where people mark tasks as started / done. People claim parts of the meal ('we'll bring that'). No login, just shared with family. Live recalculation when things change, e.g. something goes in the oven early or late."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Identify Myself Without Logging In (Priority: P1)

A family member opens the shared link for the first time and types their name. The app remembers them on that device, and every action they take is attributed to them.

**Why this priority**: Every other story attributes actions to a person.

**Independent Test**: Open the link on a fresh device, enter a name, reload, and confirm the name is remembered.

**Acceptance Scenarios**:

1. **Given** a device that has never opened the app, **When** the user opens the link, **Then** they are asked for their name before seeing anything else
2. **Given** a name has been entered, **When** the user reloads or reopens the app, **Then** they are not asked again
3. **Given** a name has been entered, **When** the user wants to change it, **Then** they can

---

### User Story 2 - Mark Tasks Started / Done From a Phone (Priority: P1) 🎯 MVP

A family member in the kitchen uses their phone to see what is due now and next, and taps Start or Done as they work. They can record that something started earlier than the moment they tapped ("went in 10 minutes ago").

**Why this priority**: Real progress is what drives live recalculation, and it is the main way the kitchen interacts with the app.

**Independent Test**: On a phone, start a task, then mark it done, and confirm both states show on every other open device.

**Acceptance Scenarios**:

1. **Given** the mobile view, **When** the user opens it, **Then** tasks are grouped into "Now", "Next" and "Later", with large Start / Done buttons
2. **Given** a pending task, **When** the user taps Start, **Then** it is recorded as started at that time, by that person
3. **Given** a pending task, **When** the user records a start time in the past, **Then** that time is used instead of now
4. **Given** a started task, **When** the user taps Done, **Then** it is recorded as done
5. **Given** a task marked by mistake, **When** the user undoes it, **Then** the task returns to its previous state

---

### User Story 3 - Live Recalculation (Priority: P1)

When something starts early or late, the schedule for everything not yet started is recalculated so the meal still lands at dinner time, or the app says it can't and shows the earliest achievable dinner time.

**Why this priority**: This is the reason to use the app on the day instead of a printed plan.

**Independent Test**: Start the turkey 20 minutes late, and confirm the remaining tasks shift and every device shows the same new plan.

**Acceptance Scenarios**:

1. **Given** a task is started late, **When** the plan recalculates, **Then** the task stays fixed at its real start time and dependent tasks move to fit
2. **Given** tasks have not started, **When** the plan recalculates, **Then** none of them is scheduled before the moment of the last change
3. **Given** the dinner time can no longer be met, **When** the plan recalculates, **Then** every device shows the earliest achievable dinner time as information only (no prompt to change dinner time)
4. **Given** several devices are open, **When** any change is made, **Then** all devices show the same plan within a few seconds

---

### User Story 4 - Tablet Gantt "State of Play" (Priority: P2)

A tablet propped up in the kitchen shows the Gantt chart for the whole meal: what is pending, started, done and late, where "now" is, and who is bringing what.

**Why this priority**: A shared overview, but the phones work without it.

**Independent Test**: Open the Gantt on a landscape tablet and confirm it is readable at arm's length and updates on its own when a phone changes a task.

**Acceptance Scenarios**:

1. **Given** the Gantt view on a landscape tablet, **When** it loads, **Then** every machine row and the current-time marker are visible without horizontal page scroll
2. **Given** a task changes state on any device, **When** the tablet is left untouched, **Then** the tablet updates on its own
3. **Given** a task is past its planned start and not started, **Then** it is shown as late
4. **Given** a touch device, **When** the user taps a task, **Then** its details show (no hover-only interactions)

---

### User Story 5 - Claim a Dish (Priority: P2)

Ahead of the day, a family member claims a dish ("we'll bring that"), for themselves or on behalf of someone else. Everyone can see who is bringing what, and a claim can be released.

**Why this priority**: The planning that happens before the day, which spreads the load.

**Independent Test**: Claim a dish on one phone, and confirm it shows as claimed, with the name, on another device.

**Acceptance Scenarios**:

1. **Given** an unclaimed dish, **When** the user claims it, **Then** it shows as claimed by them on every device
2. **Given** an unclaimed dish, **When** the user claims it for someone else (picking a known name or typing a new one), **Then** it shows as claimed by that person
3. **Given** a claimed dish, **When** anyone releases it, **Then** it is unclaimed again
4. **Given** a claimed dish, **When** the plan is calculated, **Then** it is scheduled exactly like an unclaimed dish (it is still cooked here; claims are information only)
5. **Given** the mobile view, **When** the user filters to "My dishes", **Then** only dishes they claimed or cook are shown

---

### User Story 6 - "Due Now" Nudges (Priority: P2)

Each dish can have a cook: the person in the kitchen responsible for its tasks. When a task's planned start arrives, a modal tells people to start it, to keep the day on track. Anyone acknowledging it dismisses it for everyone.

**Why this priority**: The turkey has zero slack in the plan, so a missed start delays dinner. Phones still work without nudges.

**Independent Test**: Assign a cook to a dish, let one of its tasks come due, and confirm the modal appears on the tablet and on the cook's phone, and that acknowledging it on one device clears it on both.

**Acceptance Scenarios**:

1. **Given** a dish, **When** the user sets its cook (themselves or someone else), **Then** every device shows that cook
2. **Given** a task whose planned start has arrived and that hasn't started, **Then** a modal appears on the tablet (Gantt view) and on the cook's phone
3. **Given** the dish has no cook, **When** its task comes due, **Then** the modal appears on the tablet and on every phone
4. **Given** a nudge is showing, **When** anyone acknowledges it or starts the task, **Then** it is dismissed on every device
5. **Given** a nudge has been acknowledged, **When** a re-solve moves that task, **Then** it is not nudged again
6. **Given** several tasks come due together, **Then** they are shown in one modal, not stacked modals

---

### Edge Cases

- Two people tap Start on the same task at almost the same time: the earliest start wins and the task is not duplicated
- A device is offline when a change is made: it shows the current plan as soon as it reconnects
- A task is marked done without having been started: it is treated as started and finished at the same time
- The dinner time is changed after tasks have started: started and done tasks keep their real times

### Assumptions

- One event (this Christmas). No multi-event or multi-year support.
- Nudge acknowledgements are anonymous.
- Prep tasks (Morning / Day before) have no planned start, so they are never nudged.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The app MUST be reachable on the public internet at a shareable link, with no login
- **FR-002**: The app MUST remember the user's name per device (localStorage) and attribute every change to it
- **FR-003**: Users MUST be able to start, finish and undo any task, with an optional start time in the past
- **FR-004**: The plan MUST be recalculated whenever dinner time, task state or claims change
- **FR-005**: Every device MUST show the same plan for the same shared state
- **FR-006**: Users MUST be able to claim and release dishes, for themselves or for someone else
- **FR-010**: Users MUST be able to set a cook for each dish, for themselves or for someone else
- **FR-011**: The app MUST show an in-app modal when a task is due to start: on the tablet, and on the cook's phone (or on every phone if the dish has no cook). Acknowledging it MUST dismiss it on every device
- **FR-007**: The app MUST provide a tablet Gantt view and a mobile task view
- **FR-008**: The app MUST show the earliest achievable dinner time, as information only, when dinner time can't be met
- **FR-009**: Shared state MUST persist in the existing Supabase project, in tables prefixed `autoturkey_`

## Success Criteria *(mandatory)*

- **SC-001**: A change made on one device appears on every other open device within 5 seconds
- **SC-002**: A recalculation completes in under 2 seconds on a mid-range phone
- **SC-004**: A due-now nudge appears within 30 seconds of the task's planned start
- **SC-003**: A family member who has never seen the app can mark their first task in under a minute
