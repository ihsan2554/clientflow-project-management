import { Search, X } from 'lucide-react';

/**
 * Search input + arbitrary filter controls row.
 */
export default function DataToolbar({ search, onSearch, placeholder = 'Search…', children, onClear, hasFilters }) {
  return (
    <div className="flex flex-col gap-3 border-b border-slate-200 p-4 dark:border-slate-800 sm:flex-row sm:items-center">
      <div className="relative flex-1">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder={placeholder}
          className="input pl-9"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {children}
        {hasFilters && (
          <button onClick={onClear} className="btn-ghost px-2 py-2 text-xs">
            <X size={14} /> Clear
          </button>
        )}
      </div>
    </div>
  );
}

export function FilterSelect({ value, onChange, options, placeholder }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className="input w-auto min-w-[130px] py-2 text-sm">
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
