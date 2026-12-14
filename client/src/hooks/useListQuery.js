import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import useDebounce from './useDebounce';

/**
 * Manages list-page state: search, filters, sort, pagination, and fetching.
 * `fetcher(params)` must resolve to { data, meta }.
 */
export default function useListQuery(fetcher, { initialFilters = {}, initialSort, defaultLimit = 10 } = {}) {
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState(initialFilters);
  const [sort, setSort] = useState(initialSort || { field: '', dir: 'desc' });
  const [page, setPage] = useState(1);

  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const debouncedSearch = useDebounce(search, 350);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const params = useMemo(() => {
    const p = { page, limit: defaultLimit };
    if (debouncedSearch) p.search = debouncedSearch;
    if (sort.field) {
      p.sort = sort.field;
      p.dir = sort.dir;
    }
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== '' && v != null) p[k] = v;
    });
    return p;
  }, [page, defaultLimit, debouncedSearch, sort, filters]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetcherRef.current(params);
      setRows(res.data || []);
      setMeta(res.meta || null);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [params]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, filters, sort]);

  const setFilter = (key, value) => setFilters((f) => ({ ...f, [key]: value }));
  const clearFilters = () => {
    setFilters(initialFilters);
    setSearch('');
  };
  const toggleSort = (field) =>
    setSort((s) => ({
      field,
      dir: s.field === field && s.dir === 'asc' ? 'desc' : 'asc',
    }));

  const hasFilters =
    !!search || Object.entries(filters).some(([k, v]) => v !== (initialFilters[k] ?? '') && v !== '');

  return {
    rows,
    meta,
    loading,
    error,
    search,
    setSearch,
    filters,
    setFilter,
    clearFilters,
    hasFilters,
    sort,
    toggleSort,
    page,
    setPage,
    reload: load,
  };
}
