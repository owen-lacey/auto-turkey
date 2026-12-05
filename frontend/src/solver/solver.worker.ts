import type { Plan, SolveInput } from '../types';
import { solve } from './solve';

export interface SolveRequest {
  id: number;
  input: SolveInput;
}

export type SolveResponse = { id: number; plan: Plan } | { id: number; error: string };

self.onmessage = async ({ data }: MessageEvent<SolveRequest>) => {
  try {
    self.postMessage({ id: data.id, plan: await solve(data.input) } satisfies SolveResponse);
  } catch (error) {
    self.postMessage({ id: data.id, error: String(error) } satisfies SolveResponse);
  }
};
