import { useCallback, useEffect, useRef, useState } from 'react';
import { FACT_TABLES, fetchFacts, supabase } from '../services/supabase';
import type { Facts } from '../types';

interface FactsState {
  facts: Facts | null;
  error: string | null;
}

/**
 * All shared facts, refetched whenever any fact table changes (Realtime), the device
 * comes back online, or the tab becomes visible again.
 */
export function useFacts() {
  const [state, setState] = useState<FactsState>({ facts: null, error: null });
  const issued = useRef(0);
  const applied = useRef(0);

  const refresh = useCallback(async () => {
    const request = ++issued.current;
    try {
      const facts = await fetchFacts();
      if (request < applied.current) return; // a newer fetch already landed
      applied.current = request;
      setState({ facts, error: null });
    } catch (error) {
      setState((prev) => ({ ...prev, error: String(error) }));
    }
  }, []);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    const channel = FACT_TABLES.reduce(
      (c, table) => c.on('postgres_changes', { event: '*', schema: 'public', table }, () => void refresh()),
      supabase.channel('autoturkey-facts'),
    ).subscribe((status) => {
      // Also fires on reconnect, covering anything missed while disconnected.
      if (status === 'SUBSCRIBED') void refresh();
    });
    const onOnline = () => void refresh();
    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onVisible);
      void supabase.removeChannel(channel);
    };
  }, [refresh]);

  return { ...state, refresh };
}
