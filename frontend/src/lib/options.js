import { useMemo } from 'react';
import { api } from './api';
import { useAsync } from './hooks';

export function useOptions(path, label = (item) => String(item.id)) {
  const state = useAsync(() => {
    const separator = path.includes('?') ? '&' : '?';
    return api.get(`${path}${separator}per_page=100`);
  }, [path]);

  const options = useMemo(
    () => (state.data?.data || []).map((item) => ({ value: item.id, label: label(item) })),
    [state.data, label],
  );

  return options;
}
