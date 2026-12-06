import { SourceBadge } from '@/components/hud';
import { cn } from '@/lib/utils/cn';
import type { DataSource } from '@/types/metrics';

interface MeterProps {
  label: string;
  /** 0..100 или null, если данных нет. */
  value: number | null;
  source: DataSource;
  /** Подпись справа под шкалой (например, «CHARGING»). */
  note?: string;
  /** Для батареи «мало» — плохо; для нагрузки наоборот. */
  lowIsBad?: boolean;
}

/**
 * Шкала-индикатор. Цвет заполнения говорит о состоянии
 * (норма → внимание → критично), а состояние дублируется текстом —
 * чтобы смысл не держался на одном цвете (важно для дальтоников).
 */
export function Meter({ label, value, source, note, lowIsBad = false }: MeterProps) {
  const level = value === null ? null : lowIsBad ? value : 100 - value;
  const severity = level === null ? 'none' : level <= 10 ? 'critical' : level <= 20 ? 'warning' : 'ok';
  const fill = { ok: 'bg-cyan', warning: 'bg-amber', critical: 'bg-alert', none: '' }[severity];
  const word = { ok: '', warning: 'LOW', critical: 'CRITICAL', none: '' }[severity];

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="font-ui text-xs font-semibold tracking-[0.2em] text-holo-300 uppercase">{label}</span>
        <span className="flex items-center gap-2">
          <span className="font-mono text-sm text-ice">{value === null ? 'N/A' : `${Math.round(value)}%`}</span>
          <SourceBadge source={source} />
        </span>
      </div>
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value ?? undefined}
        className="h-2 bg-holo-400/12"
      >
        {value !== null && (
          <div className={cn('h-full rounded-r-[4px] transition-[width] duration-700 ease-hud', fill)} style={{ width: `${value}%` }} />
        )}
      </div>
      <div className="mt-1.5 flex justify-between font-mono text-[10px] text-holo-400/60">
        <span className={cn(severity === 'warning' && 'text-amber', severity === 'critical' && 'text-alert')}>{word}</span>
        <span>{value === null ? 'not supported by this browser' : note}</span>
      </div>
    </div>
  );
}
