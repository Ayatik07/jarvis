'use client';

import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { SourceBadge } from '@/components/hud';
import { useElementWidth } from '@/hooks/useElementWidth';
import type { DataSource } from '@/types/metrics';

interface LineChartProps {
  label: string;
  unit?: string;
  /** Значения по времени, самое новое — последнее. NaN = «нет замера». */
  values: number[];
  /** Время каждой точки, мс. */
  times: number[];
  source: DataSource;
  /** Сколько точек помещается по ширине (окно времени). */
  capacity: number;
  /** Фиксированный диапазон оси Y. Без него — по данным. */
  domain?: [number, number];
  /** Ось от нуля: для величин вроде «задержка» или «память», где 0 — естественное начало. */
  zeroBased?: boolean;
  format?: (v: number) => string;
}

const HEIGHT = 112; // высота графика ВМЕСТЕ с полосой подписей оси X
const PAD = { top: 8, right: 10, bottom: 18, left: 36 };

// LIVE — циановая линия, SIM — янтарная (тот же цвет, что у значка SIM).
// Цвета проверены валидатором на контраст с тёмным фоном (≥ 3:1).
const STROKE: Record<DataSource, string> = {
  live: 'var(--color-cyan)',
  estimated: 'var(--color-holo-300)',
  simulated: 'var(--color-amber)',
};

/** «Красивые» границы оси: 0–60 вместо 3.7–57.2. */
function niceDomain(min: number, max: number, zeroBased = false): [number, number] {
  if (zeroBased) min = 0;
  if (max <= min) max = min + Math.max(1, Math.abs(min) * 0.2); // постоянное значение — не сжимаем ось в ноль
  const step = 10 ** Math.floor(Math.log10(max - min));
  return [Math.floor(min / step) * step, Math.ceil(max / step) * step];
}

/**
 * Линейный график за последние N секунд.
 * Правила (из гайда по визуализации): линия 2px, под ней заливка 10%,
 * сетка — тонкие сплошные линии, подпись только у последней точки,
 * при наведении — вертикальная линия-прицел и подсказка со значением.
 * С клавиатуры: Tab на график, затем стрелки ← →.
 */
export function LineChart({ label, unit = '', values, times, source, capacity, domain, zeroBased, format }: LineChartProps) {
  const [boxRef, width] = useElementWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const fmt = format ?? ((v: number) => v.toFixed(0));

  // Берём только настоящие замеры
  const points = values.map((v, i) => ({ v, t: times[i], i })).filter((p) => Number.isFinite(p.v));
  const n = values.length;
  const latest = points.at(-1);

  const vs = points.map((p) => p.v);
  const [y0, y1] = domain ?? (vs.length ? niceDomain(Math.min(...vs), Math.max(...vs), zeroBased) : [0, 1]);

  const plotW = Math.max(0, width - PAD.left - PAD.right);
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  // Новые точки прижаты к правому краю — график «едет» влево
  const x = (i: number) => PAD.left + (plotW * (i + capacity - n)) / (capacity - 1);
  const y = (v: number) => PAD.top + plotH * (1 - (v - y0) / (y1 - y0 || 1));

  const line = points.map((p, k) => `${k ? 'L' : 'M'}${x(p.i).toFixed(1)},${y(p.v).toFixed(1)}`).join('');
  const area = points.length > 1 ? `${line}L${x(points.at(-1)!.i).toFixed(1)},${y(y0)}L${x(points[0].i).toFixed(1)},${y(y0)}Z` : '';

  const hovered = hover !== null ? points[hover] : null;
  const stroke = STROKE[source];

  // Указатель → ближайшая точка по X (целиться в линию толщиной 2px не нужно)
  function onPointerMove(e: PointerEvent<SVGSVGElement>) {
    if (!points.length) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    let best = 0;
    points.forEach((p, k) => {
      if (Math.abs(x(p.i) - px) < Math.abs(x(points[best].i) - px)) best = k;
    });
    setHover(best);
  }

  function onKeyDown(e: KeyboardEvent<SVGSVGElement>) {
    if (!points.length) return;
    if (e.key === 'ArrowLeft') setHover((h) => Math.max(0, (h ?? points.length - 1) - 1));
    if (e.key === 'ArrowRight') setHover((h) => Math.min(points.length - 1, (h ?? points.length - 1) + 1));
  }

  const summary = vs.length
    ? `${label}: now ${fmt(latest!.v)}${unit}, min ${fmt(Math.min(...vs))}${unit}, max ${fmt(Math.max(...vs))}${unit} over the last ${capacity} seconds`
    : `${label}: collecting data`;

  return (
    <figure className="min-w-0">
      <figcaption className="mb-2 flex items-center justify-between gap-2">
        <span className="font-ui text-xs font-semibold tracking-[0.2em] text-holo-300 uppercase">{label}</span>
        <span className="flex items-center gap-2">
          <span className="font-mono text-sm text-ice">
            {latest ? fmt(latest.v) : '—'}
            <span className="ml-0.5 text-[10px] text-holo-400/70">{unit}</span>
          </span>
          <SourceBadge source={source} />
        </span>
      </figcaption>

      <div ref={boxRef} className="relative" style={{ height: HEIGHT }}>
        {width > 0 && (
          <svg
            width={width}
            height={HEIGHT}
            role="img"
            aria-label={summary}
            tabIndex={0}
            onPointerMove={onPointerMove}
            onPointerLeave={() => setHover(null)}
            onFocus={() => setHover(points.length - 1)}
            onBlur={() => setHover(null)}
            onKeyDown={onKeyDown}
            className="block outline-none focus-visible:ring-1 focus-visible:ring-cyan/60"
          >
            {/* Сетка: три тонкие сплошные линии и подписи min/max */}
            {[y0, (y0 + y1) / 2, y1].map((v) => (
              <g key={v}>
                <line x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} stroke="rgb(56 189 248 / 0.12)" strokeWidth={1} />
                <text x={PAD.left - 6} y={y(v) + 3} textAnchor="end" className="fill-holo-400/60 font-mono text-[9px] tabular-nums">
                  {fmt(v)}
                </text>
              </g>
            ))}
            {/* Ось времени */}
            <text x={PAD.left} y={HEIGHT - 4} className="fill-holo-400/50 font-mono text-[9px]">
              −{capacity}s
            </text>
            <text x={width - PAD.right} y={HEIGHT - 4} textAnchor="end" className="fill-holo-400/50 font-mono text-[9px]">
              now
            </text>

            {/* Данные: заливка 10% + линия 2px */}
            {area && <path d={area} fill={stroke} opacity={0.1} />}
            {points.length > 1 && (
              <path d={line} fill="none" stroke={stroke} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            )}
            {/* Последняя точка: кольцо цвета фона отделяет её от линии */}
            {latest && !hovered && (
              <circle cx={x(latest.i)} cy={y(latest.v)} r={3.5} fill={stroke} stroke="var(--color-deep)" strokeWidth={2} />
            )}

            {/* Прицел при наведении */}
            {hovered && (
              <g pointerEvents="none">
                <line x1={x(hovered.i)} x2={x(hovered.i)} y1={PAD.top} y2={PAD.top + plotH} stroke="rgb(230 250 255 / 0.35)" strokeWidth={1} />
                <circle cx={x(hovered.i)} cy={y(hovered.v)} r={4} fill={stroke} stroke="var(--color-deep)" strokeWidth={2} />
              </g>
            )}
            {!points.length && (
              <text x={width / 2} y={HEIGHT / 2} textAnchor="middle" className="fill-holo-400/50 font-mono text-[10px]">
                collecting…
              </text>
            )}
          </svg>
        )}

        {/* Подсказка: значение крупно, время — мелко */}
        {hovered && latest && (
          <div
            className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 border border-holo-400/30 bg-void/95 px-2 py-1 whitespace-nowrap"
            style={{ left: Math.min(Math.max(x(hovered.i), 40), width - 40) }}
          >
            <span className="font-mono text-xs text-ice">
              {fmt(hovered.v)}
              {unit}
            </span>
            <span className="ml-2 font-mono text-[10px] text-holo-400/70">
              {Math.round((latest.t - hovered.t) / 1000) === 0 ? 'now' : `${Math.round((latest.t - hovered.t) / 1000)}s ago`}
            </span>
          </div>
        )}
      </div>
    </figure>
  );
}
