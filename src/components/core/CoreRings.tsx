import { C, INNER_ARCS, MARKERS, SEGMENTS, TICKS, circlePath } from './geometry';

/** Имена вращающихся групп. Цикл анимации находит их по атрибуту data-ring. */
export const RING_NAMES = ['ticks', 'dashed', 'segments', 'label', 'inner', 'core'] as const;
export type RingName = (typeof RING_NAMES)[number];

interface CoreRingsProps {
  /** Уникальный префикс для id градиентов (на странице может быть несколько ядер). */
  uid: string;
}

const MAIN = 'var(--core-main)';
const ACCENT = 'var(--core-accent)';

/**
 * SVG-разметка колец. Сам компонент ничего не анимирует — он лишь помечает
 * группы <g> атрибутом data-ring. Цикл анимации в AICore находит их и вращает,
 * напрямую меняя атрибут transform. React при этом не перерисовывает ничего.
 *
 * Цвета берутся из CSS-переменных --core-main / --core-accent, которые
 * цикл анимации тоже плавно меняет.
 */
export function CoreRings({ uid }: CoreRingsProps) {
  const glowId = `${uid}-glow`;
  const labelPathId = `${uid}-label`;

  return (
    <svg viewBox="0 0 400 400" className="absolute inset-0 size-full overflow-visible" aria-hidden>
      <defs>
        <radialGradient id={glowId}>
          <stop offset="0%" style={{ stopColor: 'var(--color-ice)', stopOpacity: 1 }} />
          <stop offset="35%" style={{ stopColor: MAIN, stopOpacity: 0.9 }} />
          <stop offset="70%" style={{ stopColor: MAIN, stopOpacity: 0.25 }} />
          <stop offset="100%" style={{ stopColor: MAIN, stopOpacity: 0 }} />
        </radialGradient>
        <path id={labelPathId} d={circlePath(138)} />
      </defs>

      {/* 1. Внешняя шкала с рисками */}
      <g data-ring="ticks">
        {TICKS.map((t) => (
          <line
            key={t.key}
            x1={t.x}
            y1={t.y}
            x2={t.x2}
            y2={t.y2}
            style={{ stroke: MAIN }}
            strokeWidth={t.major ? 1.6 : 0.8}
            opacity={t.major ? 0.9 : 0.45}
          />
        ))}
      </g>

      {/* 2. Пунктирное кольцо (крутится в обратную сторону) */}
      <g data-ring="dashed">
        <circle cx={C} cy={C} r={170} fill="none" style={{ stroke: MAIN }} strokeWidth={1} strokeDasharray="2 7" opacity={0.6} />
      </g>

      {/* 3. Сегменты акцентного цвета: широкая «подсветка» + тонкая линия */}
      <g data-ring="segments">
        {SEGMENTS.map((d) => (
          <g key={d}>
            <path d={d} fill="none" style={{ stroke: ACCENT }} strokeWidth={9} opacity={0.12} />
            <path d={d} fill="none" style={{ stroke: ACCENT }} strokeWidth={2.5} strokeLinecap="round" />
          </g>
        ))}
      </g>

      {/* 4. Кольцо с бегущей надписью */}
      <g data-ring="label">
        <circle cx={C} cy={C} r={130} fill="none" style={{ stroke: MAIN }} strokeWidth={0.6} opacity={0.5} />
        {MARKERS.map((m, i) => (
          <circle key={i} cx={m.x} cy={m.y} r={1.4} style={{ fill: MAIN }} opacity={0.8} />
        ))}
        <text className="font-mono" fontSize={7} letterSpacing={2.4} style={{ fill: MAIN }} opacity={0.55}>
          <textPath href={`#${labelPathId}`}>
            J.A.R.V.I.S. · NEURAL INTERFACE · CORE ONLINE · SYS 7.4.2 · QUANTUM LINK STABLE · LAB NODE 01 ·
          </textPath>
        </text>
      </g>

      {/* 5. Внутренние «скобки» */}
      <g data-ring="inner">
        {INNER_ARCS.map((d) => (
          <path key={d} d={d} fill="none" style={{ stroke: MAIN }} strokeWidth={2} opacity={0.85} />
        ))}
        <circle cx={C} cy={C} r={96} fill="none" style={{ stroke: MAIN }} strokeWidth={0.5} opacity={0.35} />
      </g>

      {/* 6. Сердце ядра: светящийся шар (его «дыхание» — масштаб из цикла анимации) */}
      <g data-ring="core">
        <circle cx={C} cy={C} r={66} fill={`url(#${glowId})`} />
        <circle cx={C} cy={C} r={60} fill="none" style={{ stroke: 'var(--color-ice)' }} strokeWidth={0.8} opacity={0.6} />
        <circle cx={C} cy={C} r={22} style={{ fill: 'var(--color-ice)' }} opacity={0.95} />
      </g>
    </svg>
  );
}
