import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';

type MetricCardProps = {
  title: string;
  value: React.ReactNode;
  description?: React.ReactNode;
  icon?: LucideIcon;
  tone?: 'teal' | 'gold' | 'neutral';
  loading?: boolean;
};

const toneMap = {
  teal: 'text-accent-primary bg-accent-primary/10',
  gold: 'text-[#9A6A13] bg-[#F7E9C8]',
  neutral: 'text-text-secondary bg-bg-list/80',
};

export function MetricCard({
  title,
  value,
  description,
  icon: Icon,
  tone = 'teal',
  loading,
}: MetricCardProps) {
  return (
    <section className="rounded-xl border border-border-button bg-bg-component p-5 shadow-[0_10px_30px_rgba(16,42,42,0.04)]">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm text-text-secondary">{title}</p>
          <div className="mt-3 min-h-7 text-2xl font-semibold leading-none text-text-primary">
            {loading ? <span className="inline-block h-6 w-20 animate-pulse rounded bg-bg-card" /> : value}
          </div>
        </div>
        {Icon && (
          <div className={cn('flex size-10 shrink-0 items-center justify-center rounded-lg', toneMap[tone])}>
            <Icon className="size-5" />
          </div>
        )}
      </div>
      {description && (
        <div className="mt-4 text-xs leading-5 text-text-secondary">{description}</div>
      )}
    </section>
  );
}

type StatusBadgeProps = {
  children: React.ReactNode;
  status?: 'success' | 'warning' | 'error' | 'neutral';
};

const statusMap = {
  success: 'bg-state-success-5 text-state-success',
  warning: 'bg-state-warning-5 text-state-warning',
  error: 'bg-state-error-5 text-state-error',
  neutral: 'bg-bg-list text-text-secondary',
};

export function StatusBadge({ children, status = 'neutral' }: StatusBadgeProps) {
  return (
    <span className={cn('inline-flex h-6 items-center rounded-full px-2.5 text-xs font-medium', statusMap[status])}>
      {children}
    </span>
  );
}

export function FileTypeBadge({ type }: { type?: string }) {
  const label = (type || 'file').replace('.', '').slice(0, 5).toUpperCase();
  return (
    <span className="inline-flex size-10 items-center justify-center rounded-lg bg-accent-primary/10 text-[11px] font-semibold text-accent-primary">
      {label}
    </span>
  );
}

export function CitationBlock({
  title,
  children,
}: React.PropsWithChildren<{ title: string }>) {
  return (
    <aside className="rounded-lg border border-border-button bg-bg-component p-4">
      <div className="border-l-[3px] border-accent-primary pl-3">
        <p className="text-sm font-medium text-text-primary">{title}</p>
        <div className="mt-2 text-sm leading-6 text-text-secondary">{children}</div>
      </div>
    </aside>
  );
}

type WorkspacePageHeaderProps = {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
};

export function WorkspacePageHeader({
  title,
  description,
  actions,
}: WorkspacePageHeaderProps) {
  return (
    <header className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <h1 className="text-[22px] font-semibold leading-tight text-text-primary">{title}</h1>
        {description && (
          <p className="mt-2 max-w-3xl text-sm leading-6 text-text-secondary">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function WorkspaceCard({
  className,
  ...props
}: React.HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={cn(
        'rounded-xl border border-border-button bg-bg-component p-5 shadow-[0_10px_30px_rgba(16,42,42,0.04)]',
        className,
      )}
      {...props}
    />
  );
}
