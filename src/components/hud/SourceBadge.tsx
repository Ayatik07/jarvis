import type { DataSource } from '@/types/metrics';
import { cn } from '@/lib/utils/cn';

// Record<DataSource, ...>: если когда-нибудь добавим новый тип источника,
// TypeScript подсветит ошибку здесь, пока мы не опишем для него значок.
const BADGE: Record<DataSource, { label: string; hint: string; box: string; dot: string }> = {
  live: {
    label: 'LIVE',
    hint: 'Real data from your browser',
    box: 'border-cyan/45 bg-cyan/10 text-cyan',
    dot: 'bg-cyan animate-pulse-dot',
  },
  estimated: {
    label: 'EST',
    hint: 'Real but approximate — the browser rounds it for privacy',
    box: 'border-holo-300/40 bg-holo-300/10 text-holo-300',
    dot: 'bg-holo-300',
  },
  simulated: {
    label: 'SIM',
    hint: 'Simulated for atmosphere — browsers cannot read this',
    box: 'border-amber/45 bg-amber/10 text-amber',
    dot: 'bg-amber',
  },
};

interface SourceBadgeProps {
  source: DataSource;
  className?: string;
}

/** Маленький значок происхождения данных: LIVE / EST / SIM. */
export function SourceBadge({ source, className }: SourceBadgeProps) {
  const b = BADGE[source];
  return (
    <span
      title={b.hint} // всплывающая подсказка при наведении
      className={cn(
        'inline-flex items-center gap-1.5 border px-1.5 py-0.5 font-mono text-[10px] leading-none tracking-widest',
        b.box,
        className,
      )}
    >
      <span aria-hidden className={cn('size-1.5 rounded-full', b.dot)} />
      {b.label}
    </span>
  );
}
