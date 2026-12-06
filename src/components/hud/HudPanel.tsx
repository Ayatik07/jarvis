import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';
import { CornerBrackets } from './CornerBrackets';

export type HudTone = 'holo' | 'amber' | 'alert';

// Цвет рамки и заголовка для каждого «тона» панели.
const TONE: Record<HudTone, { border: string; title: string }> = {
  holo: { border: 'bg-holo-400/35', title: 'text-holo-300' },
  amber: { border: 'bg-amber/45', title: 'text-amber' },
  alert: { border: 'bg-alert/50', title: 'text-alert' },
};

interface HudPanelProps {
  title?: string;
  /** Технический код в углу, например "MOD-01". */
  code?: string;
  /** Что показать справа в шапке: значок, кнопку, статус. */
  headerRight?: ReactNode;
  tone?: HudTone;
  /** Размер срезанного угла, px. */
  cut?: number;
  /** Проиграть анимацию «материализации» при появлении. */
  materialize?: boolean;
  className?: string;
  /** Классы для области с содержимым (например, другой padding). */
  bodyClassName?: string;
  children?: ReactNode;
}

/**
 * Голографическая панель — главный «кирпич» интерфейса.
 *
 * Как сделаны срезанные углы с рамкой. У clip-path есть подвох:
 * он отрезает и обычный border, поэтому на скосах рамки не будет.
 * Решение — два слоя с одинаковой формой:
 *   1) нижний слой залит цветом рамки;
 *   2) верхний слой (фон панели) сдвинут внутрь на 1px (inset-px).
 * Из-под верхнего слоя выглядывает полоска в 1px — это и есть рамка,
 * причём она идёт и по скосам тоже.
 *
 * Верхний слой специально чуть прозрачный (85%): цвет рамки слегка
 * подкрашивает «стекло», и amber/alert-панели получают свой оттенок.
 */
export function HudPanel({
  title,
  code,
  headerRight,
  tone = 'holo',
  cut = 14,
  materialize = false,
  className,
  bodyClassName,
  children,
}: HudPanelProps) {
  const hasHeader = Boolean(title || code || headerRight);

  return (
    <section
      // CSS-переменную передаём через style. TypeScript не знает про '--cut',
      // поэтому явно говорим ему: «это допустимые CSS-свойства».
      style={{ '--cut': `${cut}px` } as CSSProperties}
      className={cn('relative isolate', materialize && 'animate-materialize', className)}
    >
      {/* Слой 1: рамка */}
      <div aria-hidden className={cn('hud-chamfer absolute inset-0 -z-10', TONE[tone].border)} />
      {/* Слой 2: «стекло» — полупрозрачный фон + размытие того, что позади */}
      <div aria-hidden className="hud-chamfer absolute inset-px -z-10 bg-deep/85 backdrop-blur-md" />
      {/* Лёгкий блик сверху, чтобы панель не была плоской */}
      <div
        aria-hidden
        className="hud-chamfer absolute inset-px -z-10 bg-linear-to-b from-holo-400/[0.07] to-transparent to-40%"
      />

      {/* Скобки — на тех углах, которые НЕ срезаны */}
      <CornerBrackets corners={['tr', 'bl']} />

      {hasHeader && (
        <header className="flex items-center justify-between gap-4 border-b border-holo-400/15 px-5 py-3 pl-7">
          <div className="flex items-baseline gap-3">
            {code && <span className="font-mono text-[10px] text-holo-400/60">{code}</span>}
            {title && (
              <h2 className={cn('font-ui text-sm font-semibold tracking-[0.3em] uppercase', TONE[tone].title)}>
                {title}
              </h2>
            )}
          </div>
          {headerRight}
        </header>
      )}

      <div className={cn('p-5', bodyClassName)}>{children}</div>
    </section>
  );
}
