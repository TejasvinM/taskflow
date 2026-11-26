import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';
import { UserMenu } from './UserMenu';

export function TopBar({ actions }: { actions?: ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const urlSearch = location.pathname === '/list' ? (params.get('search') ?? '') : '';
  const [query, setQuery] = useState(urlSearch);

  // Keep the box in sync when the List page changes the search param.
  useEffect(() => setQuery(urlSearch), [urlSearch]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/list?search=${encodeURIComponent(q)}` : '/list');
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90 sm:px-6">
      <span className="md:hidden">
        <Logo compact />
      </span>
      <form role="search" onSubmit={onSubmit} className="relative min-w-0 flex-1 md:max-w-md">
        <label htmlFor="global-search" className="sr-only">
          Search tasks
        </label>
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <input
          id="global-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search tasks…"
          className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/40 dark:border-slate-700 dark:bg-slate-800 dark:focus:bg-slate-900"
        />
      </form>
      <div className="ml-auto flex items-center gap-1 sm:gap-2">
        {actions}
        <ThemeToggle />
        <UserMenu />
      </div>
    </header>
  );
}
