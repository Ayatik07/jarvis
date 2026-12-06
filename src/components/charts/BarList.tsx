import { SourceBadge } from '@/components/hud';
import type { DataSource } from '@/types/metrics';

interface BarListProps {
  label: string;
  items: { name: string; value: number }[];
  source: DataSource;
  /** Значение, соответствующее полной ширине полосы. */
  max: number;
  unit?: string;
}

/**
 * Горизонтальные полосы (как список процессов в диспетчере задач).
 * Один ряд данных → один цвет для всех полос. Скругление 4px только
 * на конце со значением, у основания — прямой угол.
 */
export function BarList({ label, items, source, max, unit = '' }: BarListProps) {
  return (
    <figure>
      <figcaption className="mb-3 flex items-center justify-between gap-2">
        <span className="font-ui text-xs font-semibold tracking-[0.2em] text-holo-300 uppercase">{label}</span>
        <SourceBadge source={source} />
      </figcaption>
      <ul className="space-y-2.5">
        {items.map((item) => (
          <li key={item.name} className="grid grid-cols-[120px_1fr_48px] items-center gap-3" title={`${item.name}: ${item.value.toFixed(1)}${unit}`}>
            <span className="truncate font-mono text-[11px] text-holo-300">{item.name}</span>
            <span className="h-1.5 bg-holo-400/10">
              <span
                className="block h-full rounded-r-[4px] bg-amber/80 transition-[width] duration-700 ease-hud"
                style={{ width: `${Math.min(100, (item.value / max) * 100)}%` }}
              />
            </span>
            <span className="text-right font-mono text-[11px] text-ice tabular-nums">
              {item.value.toFixed(1)}
              {unit}
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
