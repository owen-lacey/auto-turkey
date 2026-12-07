import { useCallback, useState } from 'react';

const STORAGE_KEY = 'autoturkey:name';

/**
 * The user's name, which is optional. `askName` opens the name prompt and resolves
 * with the name given, or null if the prompt is cancelled.
 */
export function useIdentity() {
  const [name, setName] = useState<string | null>(() => localStorage.getItem(STORAGE_KEY));
  const [resolve, setResolve] = useState<((name: string | null) => void) | null>(null);

  const askName = useCallback(() => new Promise<string | null>((r) => setResolve(() => r)), []);

  const answer = (given: string | null) => {
    const trimmed = given?.trim() || null;
    if (trimmed) {
      localStorage.setItem(STORAGE_KEY, trimmed);
      setName(trimmed);
    }
    resolve?.(trimmed);
    setResolve(null);
  };

  return { name, askName, asking: resolve !== null, answer };
}
