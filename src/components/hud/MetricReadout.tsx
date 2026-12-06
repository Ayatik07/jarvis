import type { Metric } from '@/types/metrics';
import { cn } from '@/lib/utils/cn';
import { SourceBadge } from './SourceBadge';

interface MetricReadoutProps<T extends string | number> {
  metric: Metric<T>;
  className?: string;
}

/**
 * Показания прибора: подпись, крупное значение, единица измерения и значок источника.
 *
 * <T extends string | number> — это дженерик (generic): компонент принимает
 * Metric<number> или Metric<string>, и TypeScript помнит, какой именно.
 * Значок рисуется из metric.source, поэтому «забыть» пометку невозможно.
 */
export function MetricReadout<T extends string | number>({ metric, className }: MetricReadoutProps<T>) {
  return (
    <div className={cn('min-w-0', className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="truncate font-ui text-xs tracking-[0.25em] text-holo-400/80 uppercase">
          {metric.label}
        </span>
        <SourceBadge source={metric.source} />
      </div>
      <div className="mt-1.5 flex items-baseline gap-1.5">
        {/* tabular-nums: все цифры одной ширины — значение не дёргается при обновлении */}
        <span className="font-mono text-2xl text-ice tabular-nums text-shadow-glow">{metric.value}</span>
        {metric.unit && <span className="font-mono text-xs text-holo-300/70">{metric.unit}</span>}
      </div>
    </div>
  );
}
