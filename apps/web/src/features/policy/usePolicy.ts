import { useCallback, useEffect, useState } from 'react';
import type { Policy, PolicyMode } from '@amaccao/shared';
import { api } from '../../services/api';

export function usePolicy() {
  const [mode, setMode] = useState<PolicyMode | null>(null);
  const [latest, setLatest] = useState<Policy | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [m, list] = await Promise.all([api.policies.getMode(), api.policies.list()]);
      setMode(m.mode);
      setLatest(list[0] ?? null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const changeMode = async (next: PolicyMode) => {
    const res = await api.policies.setMode(next);
    setMode(res.mode);
  };

  return { mode, latest, loading, error, reload: load, changeMode };
}
