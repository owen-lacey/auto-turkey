import type { Plan, SolveInput } from '../types';
import type { SolveRequest, SolveResponse } from '../solver/solver.worker';

interface Pending {
  resolve: (plan: Plan) => void;
  reject: (error: Error) => void;
}

const pending = new Map<number, Pending>();
let worker: Worker | null = null;
let nextId = 0;

function startWorker(): Worker {
  const w = new Worker(new URL('../solver/solver.worker.ts', import.meta.url), { type: 'module' });
  w.onmessage = ({ data }: MessageEvent<SolveResponse>) => {
    const request = pending.get(data.id);
    pending.delete(data.id);
    if (!request) return;
    if ('error' in data) request.reject(new Error(data.error));
    else request.resolve(data.plan);
  };
  w.onerror = (event) => {
    const error = new Error(`Solver worker failed: ${event.message}`);
    pending.forEach((p) => p.reject(error));
    pending.clear();
  };
  return w;
}

/** Solves off the main thread so the UI never blocks. */
export function solveInWorker(input: SolveInput): Promise<Plan> {
  worker ??= startWorker();
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    worker!.postMessage({ id, input } satisfies SolveRequest);
  });
}
