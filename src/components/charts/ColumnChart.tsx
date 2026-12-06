'use client';

import { useState } from 'react';
import { SourceBadge } from '@/components/hud';
import { useElementWidth } from '@/hooks/useElementWidth';
import type { DataSource } from '@/types/metrics';

interface ColumnChartProps {
  title: string;
  data: { label: string; value: number }[];
  source: DataSource;
  unit?: string;
  format?: (v: number) => string;
}

const HEIGHT = 180; // вместе с полосой подписей оси X
const PAD = { top: 10, right: 8, bottom: 22, left: 40 };
const MAX_BAR = 24; // столбик не толще 24px — остальное место «воздух»
const GAP = 2; // зазор между столбиками цветом фона

/** Красивый верх оси: 437 → 500. */
function niceMax(v: number): number {
  if (v <= 0) return 1;
  const step = 10 ** Math.floor(Math.log10(v));
  return Math.ceil(v / step) * step;
}

/**
 * Столбчатая диаграмма. Один ряд данных → один цвет у всех столбиков.
 * Скругление 4px только сверху (у значения), у оси — прямой угол.
 * Наведение/фокус на столбик → подсказка с точным значением.
 */
export function ColumnChart({ title, data, source, unit = '', format }: ColumnChartProps) {
  const [boxRef, width] = useElementWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const fmt = format ?? ((v: number) => v.toFixed(0));

  const max = niceMax(Math.max(0, ...data.map((d) => d.value)));
  const plotW = Math.max(0, width - PAD.left - PAD.right);
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const slot = data.length ? plotW / data.length : 0;
  const barW = Math.max(2, Math.min(MAX_BAR, slot - GAP));
  const y = (v: number) => PAD.top + plotH * (1 - v / max);
  const color = source === 'simulated' ? 'var(--color-amber)' : 'var(--color-cyan)';

  /** Путь столбика: прямоугольник со скруглёнными ВЕРХНИМИ углами (r = 4px). */
  function barPath(x: number, top: number, w: number) {
    const bottom = PAD.top + plotH;
    const r = Math.min(4, w / 2, bottom - top);
    return `M${x},${bottom}V${top + r}Q${x},${top} ${x + r},${top}H${x + w - r}Q${x + w},${top} ${x + w},${top + r}V${bottom}Z`;
  }

  const hovered = hover !== null ? data[hover] : null;

  return (
    <figure className="min-w-0">
      <figcaption className="mb-2 flex items-center justify-between gap-2">
        <span className="font-ui text-xs font-semibold tracking-[0.2em] text-holo-300 uppercase">{title}</span>
        <SourceBadge source={source} />
      </figcaption>
      <div ref={boxRef} className="relative" style={{ height: HEIGHT }}>
        {width > 0 && (
          <svg width={width} height={HEIGHT} role="img" aria-label={`${title}: ${data.map((d) => `${d.label} ${fmt(d.value)}${unit}`).join(', ')}`}>
            {[0, max / 2, max].map((v) => (
              <g key={v}>
                <line x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} stroke="rgb(56 189 248 / 0.12)" strokeWidth={1} />
                <text x={PAD.left - 6} y={y(v) + 3} textAnchor="end" className="fill-holo-400/60 font-mono text-[9px] tabular-nums">
                  {fmt(v)}
                </text>
              </g>
            ))}
            {data.map((d, i) => {
              const cx = PAD.left + slot * i + slot / 2;
              const x = cx - barW / 2;
              const active = hover === i;
              return (
                // Зона наведения — вся колонка по высоте и ширине слота, а не только сам столбик
                <g
                  key={d.label}
                  tabIndex={0}
                  role="img"
                  aria-label={`${d.label}: ${fmt(d.value)}${unit}`}
                  onPointerEnter={() => setHover(i)}
                  onPointerLeave={() => setHover(null)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                  className="outline-none"
                >
                  <rect x={PAD.left + slot * i} y={PAD.top} width={slot} height={plotH} fill="transparent" />
                  <path d={barPath(x, y(d.value), barW)} fill={color} opacity={hover === null || active ? 1 : 0.45} />
                  {/* Подписи оси X — через одну, если тесно */}
                  {(slot > 28 || i % 2 === 0) && (
                    <text x={cx} y={HEIGHT - 6} textAnchor="middle" className="fill-holo-400/60 font-mono text-[9px]">
                      {d.label}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        )}
        {hovered && hover !== null && (
          <div
            className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 border border-holo-400/30 bg-void/95 px-2 py-1 whitespace-nowrap"
            style={{ left: Math.min(Math.max(PAD.left + slot * hover + slot / 2, 50), width - 50) }}
          >
            <span className="font-mono text-xs text-ice">
              {fmt(hovered.value)}
              {unit}
            </span>
            <span className="ml-2 font-mono text-[10px] text-holo-400/70">{hovered.label}</span>
          </div>
        )}
      </div>
    </figure>
  );
}
