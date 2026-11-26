import { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { useTagsQuery } from '@/api/tasks';
import { PRIORITY_LABELS, STATUS_LABELS } from '@/lib/utils';
import { TASK_PRIORITIES, TASK_STATUSES } from '@/types';
import { SORT_OPTIONS, type ListFilterValues } from '@/lib/listFilters';

const SEARCH_DEBOUNCE_MS = 300;

interface Props {
  values: ListFilterValues;
  onChange: (key: keyof ListFilterValues, value: string) => void;
  onClear: () => void;
  hasActiveFilters: boolean;
}

export function TaskFiltersBar({ values, onChange, onClear, hasActiveFilters }: Props) {
  const tags = useTagsQuery();
  const [search, setSearch] = useState(values.search);
  const timer = useRef<number>();

  // Reflect external changes (e.g. the top-bar search or "Clear filters").
  useEffect(() => setSearch(values.search), [values.search]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const onSearchChange = (value: string) => {
    setSearch(value);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => onChange('search', value.trim()), SEARCH_DEBOUNCE_MS);
  };

  const tagOptions = [
    { value: '', label: 'All tags' },
    ...(tags.data ?? []).map((t) => ({ value: t, label: `#${t}` })),
  ];
  // Keep a selected tag visible even if it no longer exists.
  if (values.tag && !tagOptions.some((o) => o.value === values.tag)) {
    tagOptions.push({ value: values.tag, label: `#${values.tag}` });
  }

  return (
    <div className="space-y-3">
      <div className="relative">
        <label htmlFor="list-search" className="sr-only">
          Search tasks by title or description
        </label>
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <input
          id="list-search"
          type="search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search title or description…"
          className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm shadow-sm placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/40 dark:border-slate-700 dark:bg-slate-900"
        />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        <Select
          label="Status"
          hideLabel
          value={values.status}
          onChange={(e) => onChange('status', e.target.value)}
          options={[
            { value: '', label: 'All statuses' },
            ...TASK_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] })),
          ]}
        />
        <Select
          label="Priority"
          hideLabel
          value={values.priority}
          onChange={(e) => onChange('priority', e.target.value)}
          options={[
            { value: '', label: 'All priorities' },
            ...TASK_PRIORITIES.map((p) => ({ value: p, label: PRIORITY_LABELS[p] })),
          ]}
        />
        <Select
          label="Tag"
          hideLabel
          value={values.tag}
          onChange={(e) => onChange('tag', e.target.value)}
          options={tagOptions}
        />
        <Select
          label="Due"
          hideLabel
          value={values.due}
          onChange={(e) => onChange('due', e.target.value)}
          options={[
            { value: '', label: 'Any due date' },
            { value: 'overdue', label: 'Overdue' },
            { value: 'today', label: 'Due today' },
            { value: 'week', label: 'Due this week' },
          ]}
        />
        <Select
          label="Sort by"
          hideLabel
          value={values.sort}
          onChange={(e) => onChange('sort', e.target.value)}
          options={SORT_OPTIONS}
        />
        <Button variant="ghost" onClick={onClear} disabled={!hasActiveFilters} className="h-[38px]">
          <X className="h-4 w-4" aria-hidden="true" /> Clear filters
        </Button>
      </div>
    </div>
  );
}
