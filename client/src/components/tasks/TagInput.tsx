import { useId, useState, type KeyboardEvent } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export const MAX_TAGS = 5;
export const MAX_TAG_LENGTH = 20;

interface TagInputProps {
  value: string[];
  onChange: (tags: string[]) => void;
  label?: string;
  error?: string;
}

export function TagInput({ value, onChange, label = 'Tags', error }: TagInputProps) {
  const id = useId();
  const [draft, setDraft] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const full = value.length >= MAX_TAGS;

  const commit = () => {
    const tag = draft.trim().replace(/^#/, '').toLowerCase();
    if (!tag) return;
    if (tag.length > MAX_TAG_LENGTH) {
      setLocalError(`Tags can be at most ${MAX_TAG_LENGTH} characters`);
      return;
    }
    if (full) {
      setLocalError(`You can add up to ${MAX_TAGS} tags`);
      return;
    }
    if (!value.includes(tag)) onChange([...value, tag]);
    setDraft('');
    setLocalError(null);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      commit();
    } else if (e.key === 'Backspace' && !draft && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  };

  const message = localError ?? error;

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-slate-700 dark:text-slate-300">
        {label}
      </label>
      <div
        className={cn(
          'flex min-h-10 flex-wrap items-center gap-1.5 rounded-lg border bg-white px-2 py-1.5 shadow-sm focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/40 dark:bg-slate-900',
          message ? 'border-red-500' : 'border-slate-300 dark:border-slate-700',
        )}
      >
        {value.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-full bg-brand-50 py-0.5 pl-2 pr-1 text-xs font-medium text-brand-700 dark:bg-brand-500/15 dark:text-brand-300"
          >
            #{tag}
            <button
              type="button"
              onClick={() => onChange(value.filter((t) => t !== tag))}
              className="rounded-full p-0.5 hover:bg-brand-100 dark:hover:bg-brand-500/20"
              aria-label={`Remove tag ${tag}`}
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setLocalError(null);
          }}
          onKeyDown={onKeyDown}
          onBlur={commit}
          disabled={full}
          maxLength={MAX_TAG_LENGTH + 1}
          placeholder={
            full ? 'Tag limit reached' : value.length ? 'Add another…' : 'Type and press Enter'
          }
          aria-invalid={message ? true : undefined}
          aria-describedby={`${id}-help`}
          className="min-w-[8rem] flex-1 border-0 bg-transparent px-1 py-0.5 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-0 disabled:cursor-not-allowed"
        />
      </div>
      <p
        id={`${id}-help`}
        role={message ? 'alert' : undefined}
        className={cn(
          'text-xs',
          message ? 'text-red-600 dark:text-red-400' : 'text-slate-500 dark:text-slate-400',
        )}
      >
        {message ?? `Up to ${MAX_TAGS} tags, ${MAX_TAG_LENGTH} characters each.`}
      </p>
    </div>
  );
}
