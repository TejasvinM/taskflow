import type { LucideIcon } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { cn } from '@/lib/utils';

const tones = {
  brand: 'bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300',
  slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  blue: 'bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-300',
  green: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-300',
  red: 'bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-300',
};

interface StatCardProps {
  label: string;
  value: number | undefined;
  icon: LucideIcon;
  tone: keyof typeof tones;
  loading?: boolean;
}

export function StatCard({ label, value, icon: Icon, tone, loading }: StatCardProps) {
  return (
    <Card className="flex items-center gap-3 p-4">
      <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-lg', tones[tone])}>
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
        {loading ? (
          <Skeleton className="mt-1 h-6 w-10" />
        ) : (
          <p className="text-2xl font-semibold tabular-nums text-slate-900 dark:text-white">
            {value ?? 0}
          </p>
        )}
      </div>
    </Card>
  );
}
