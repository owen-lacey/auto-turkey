import { useState } from 'react';

const STORAGE_KEY = 'autoturkey:name';

export function useIdentity() {
  const [name, setStoredName] = useState<string | null>(() => localStorage.getItem(STORAGE_KEY));
  const setName = (next: string) => {
    const trimmed = next.trim();
    if (!trimmed) return;
    localStorage.setItem(STORAGE_KEY, trimmed);
    setStoredName(trimmed);
  };
  return { name, setName };
}
