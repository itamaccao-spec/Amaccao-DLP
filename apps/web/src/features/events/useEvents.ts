import { useCallback, useEffect, useState } from 'react';
import type { DlpEvent } from '@amaccao/shared';
import { api } from '../../services/api';

export function useEvents() {
  const [items, setItems] = useState<DlpEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await api.events.list());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { items, loading, error, reload: load };
}
