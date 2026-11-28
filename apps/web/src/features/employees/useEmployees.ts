import { useCallback, useEffect, useState } from 'react';
import type { CreateEmployeeInput, Employee } from '@amaccao/shared';
import { api } from '../../services/api';

export function useEmployees() {
  const [items, setItems] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await api.employees.list());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const create = async (data: CreateEmployeeInput) => {
    await api.employees.create(data);
    await load();
  };

  const remove = async (id: number) => {
    await api.employees.remove(id);
    await load();
  };

  return { items, loading, error, create, remove };
}
