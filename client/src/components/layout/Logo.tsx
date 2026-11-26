import { CheckCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Logo({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2 font-semibold', className)}>
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-white shadow-sm">
        <CheckCheck className="h-5 w-5" aria-hidden="true" />
      </span>
      {!compact && <span className="text-lg tracking-tight">TaskFlow</span>}
    </span>
  );
}
