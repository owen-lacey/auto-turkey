# Auto Turkey 🦃

A Christmas dinner scheduling optimizer that helps you coordinate cooking multiple dishes across limited kitchen resources (ovens, hobs, etc.) so everything is ready at the same time.

![Auto Turkey Screenshot](docs/screenshot.png)

## Architecture

There is no backend. Supabase stores only **facts** (dinner time, task starts and finishes, claims, cooks, nudge acknowledgements). Every device solves the schedule itself from those facts, and the solve is deterministic, so every device shows the same plan.

```
 Tablet (/)            Phone (/me)           Phone (/me)
 ┌───────────────┐    ┌───────────────┐    ┌───────────────┐
 │ facts ─► solve│    │ facts ─► solve│    │ facts ─► solve│
 │  (cpsat-js)   │    │  (cpsat-js)   │    │  (cpsat-js)   │
 └──────┬────────┘    └──────┬────────┘    └──────┬────────┘
        │   read / write facts + Realtime changes │
        └──────────────────┬──────────────────────┘
                           ▼
              Supabase (autoturkey_* tables)
```

- **Frontend**: Vite + React, deployed as a static site (see `frontend/vercel.json`).
- **Solver**: [cpsat-js](https://github.com/owen-lacey/cpsat-js) (CP-SAT compiled to WebAssembly, single worker) in a Web Worker: `frontend/src/solver/`.
- **Sync**: one Supabase Realtime channel on the `autoturkey_*` tables; any change refetches the facts and re-solves.
- **Config**: `frontend/src/data/dishes.json` (machines and dishes).
- **Specs**: `specs/003-family-collaboration/`.

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18+ recommended)
- A Supabase project with the `autoturkey_*` tables: run `supabase/migrations/20261205170000_autoturkey.sql` (safe to re-run)

### Run

```bash
cd frontend
npm install
cp .env.example .env.local   # then set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
npm run dev
```

The app starts on `http://localhost:5173`. On the tablet, open `/` for dishes, `/progress` for progress or `/timeline` for the Gantt chart. Open `/me` on a phone.

Other scripts: `npm test`, `npm run lint`, `npm run build`.

### Use it

1. Enter your name on first visit (stored on the device, attached to everything you do).
2. Set the dinner time. Everyone's plan is calculated from it.
3. On a phone (`/me`), tap Start and Done as you cook, claim dishes, and set who cooks what.
4. Leave a tablet on `/timeline`. It shows the Gantt chart and nudges when a task is due to start.

If something starts late, the plan for everything not yet started is recalculated. If dinner can no longer be met, every device shows the earliest achievable time (information only).

## Customizing Your Menu

The menu and kitchen setup are configured in `frontend/src/data/dishes.json`.

### Structure

```json
{
  "machines": [
    { "name": "Kitchen Oven", "maxCapacity": 2 },
    { "name": "Hob", "maxCapacity": 4 }
  ],
  "dishes": [
    {
      "name": "Turkey",
      "recipeUrl": "https://example.com/recipe",
      "prepTasks": [
        {
          "name": "prep",
          "description": "Season the turkey"
        }
      ],
      "scheduledTasks": [
        {
          "name": "roast",
          "durationMinutes": 180,
          "machine": "Kitchen Oven"
        }
      ]
    }
  ]
}
```

### Machines

Define your kitchen equipment. `maxCapacity` allows multiple items to cook simultaneously (e.g., a hob with 4 burners).

### Dishes

Each dish can have:

| Field | Description |
|-------|-------------|
| `name` | Display name for the dish |
| `recipeUrl` | Optional link to the recipe |
| `prepTasks` | Tasks to complete before cooking (not scheduled on machines) |
| `scheduledTasks` | Timed cooking tasks that use machines |

### Prep Tasks

| Field | Description |
|-------|-------------|
| `name` | Task name |
| `description` | Optional notes |

### Scheduled Tasks

| Field | Description |
|-------|-------------|
| `durationMinutes` | How long the task takes |
| `machine` | Which machine it uses (must match a machine name), or `null` for tasks like "rest" |

Tasks within a dish are scheduled **sequentially** - each task starts after the previous one finishes.

## How the Optimizer Works

The scheduler uses the [CP-SAT](https://developers.google.com/optimization) constraint solver (via cpsat-js) to find a cooking schedule.

### Objective

**Push all tasks as late as possible** while still finishing by dinner time. Maximise the earliest start first, then the sum of all starts, so tasks off the critical path also run as late as possible and the plan doesn't jump around on a re-solve.

### Constraints

1. **Machine capacity**: Each machine can only handle `maxCapacity` items at once (e.g., 2 trays in an oven)
2. **Task sequence**: Tasks within a dish run in order, unless the later task has already started
3. **Deadline**: Everything unfinished ends by dinner time
4. **Real progress**: Done tasks are fixed to their real times, started tasks to their real start, and unstarted tasks can't begin before the latest recorded change (the shared "now", so every device agrees)

### How It Works

1. Creates time interval variables for each cooking task
2. Expands multi-capacity machines into one optional interval per copy (e.g., "Hob #1"-"Hob #4"), exactly one present
3. Adds no-overlap constraints per machine copy and precedence constraints per dish
4. Maximises the earliest start, then the sum of starts
5. If dinner can't be met, re-solves to minimise the latest end, and plans for that earliest achievable dinner instead (never written to the database)
