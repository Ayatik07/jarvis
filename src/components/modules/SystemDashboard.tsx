'use client';

import { useState } from 'react';
import { BarChart3, Table2 } from 'lucide-react';
import { BarList } from '@/components/charts/BarList';
import { LineChart } from '@/components/charts/LineChart';
import { Meter } from '@/components/charts/Meter';
import { MetricReadout } from '@/components/hud';
import { HISTORY, useSystemMetrics, type SystemSample } from '@/hooks/useSystemMetrics';
import { cn } from '@/lib/utils/cn';
import type { DataSource, Metric } from '@/types/metrics';

function formatUptime(s: number): string {
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  return h ? `${h}h ${m % 60}m` : m ? `${m}m ${s % 60}s` : `${s}s`;
}

interface SeriesDef {
  key: keyof Pick<SystemSample, 'fps' | 'heapMb' | 'rttMs' | 'cpu' | 'temp'>;
  label: string;
  unit: string;
  source: DataSource;
  domain?: [number, number];
  zeroBased?: boolean;
  format?: (v: number) => string;
}

// Список графиков. Каждый ряд данных — на СВОЁМ графике со своей осью:
// у FPS и температуры разные единицы, совмещать их на одной оси нельзя.
const SERIES: SeriesDef[] = [
  { key: 'fps', label: 'Frame rate', unit: ' fps', source: 'live', domain: [0, 120] },
  { key: 'heapMb', label: 'JS memory', unit: ' MB', source: 'live', zeroBased: true, format: (v) => v.toFixed(1) },
  { key: 'rttMs', label: 'Network latency', unit: ' ms', source: 'estimated', zeroBased: true },
  { key: 'cpu', label: 'Core load', unit: '%', source: 'simulated', domain: [0, 100], format: (v) => v.toFixed(1) },
  { key: 'temp', label: 'Reactor temp', unit: ' K', source: 'simulated' },
];

/**
 * Полный системный дашборд (Phase 6).
 * Вверху — плитки с главными числами, ниже — графики за минуту,
 * батарея и процессы. Переключатель «Table» показывает те же данные таблицей:
 * это доступная альтернатива графикам (например, для программ чтения с экрана).
 */
export function SystemDashboard() {
  const { samples, snapshot, processes, uptimeS } = useSystemMetrics();
  const [view, setView] = useState<'charts' | 'table'>('charts');
  const latest = samples.at(-1);
  const times = samples.map((s) => s.t);

  // Графики показываем только для того, что браузер реально отдаёт.
  // FPS меряем сами, поэтому он есть всегда (первые секунды — «collecting…»).
  const available = SERIES.filter((d) => d.key === 'fps' || samples.some((s) => Number.isFinite(s[d.key])));

  const tiles: Metric<string | number>[] = [
    { label: 'Uptime', value: formatUptime(uptimeS), source: 'live' },
    { label: 'Threads', value: snapshot?.cores ?? '—', source: 'live' },
    { label: 'Memory', value: snapshot?.memoryGb ?? '—', unit: snapshot?.memoryGb ? 'GB' : undefined, source: 'estimated' },
    {
      label: 'Network',
      value: snapshot ? (snapshot.online ? (snapshot.connection?.toUpperCase() ?? 'ONLINE') : 'OFFLINE') : '—',
      source: 'live',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Переключатель вида — один на весь дашборд, над всеми графиками */}
      <div className="flex items-center justify-between gap-3">
        <p className="font-mono text-[10px] text-holo-400/60">
          LIVE = read from your browser · EST = approximate · SIM = simulated for atmosphere
        </p>
        <div className="flex border border-holo-400/30" role="group" aria-label="View">
          {(
            [
              ['charts', BarChart3, 'Charts'],
              ['table', Table2, 'Table'],
            ] as const
          ).map(([id, Icon, text]) => (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              aria-pressed={view === id}
              className={cn(
                'flex items-center gap-1.5 px-2 py-1 font-mono text-[10px] transition-colors',
                view === id ? 'bg-holo-400/25 text-ice' : 'text-holo-400/60 hover:text-holo-300',
              )}
            >
              <Icon size={12} strokeWidth={1.5} />
              {text}
            </button>
          ))}
        </div>
      </div>

      {/* Плитки */}
      <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
        {tiles.map((m) => (
          <MetricReadout key={m.label} metric={m} />
        ))}
      </div>

      {view === 'charts' ? (
        <>
          <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
            {available.map((d) => (
              <LineChart
                key={d.key}
                label={d.label}
                unit={d.unit}
                source={d.source}
                domain={d.domain}
                zeroBased={d.zeroBased}
                format={d.format}
                capacity={HISTORY}
                times={times}
                values={samples.map((s) => s[d.key] ?? NaN)}
              />
            ))}
          </div>
          <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
            <Meter
              label="Battery"
              value={snapshot?.battery?.percent ?? null}
              source="live"
              lowIsBad
              note={snapshot?.battery ? (snapshot.battery.charging ? 'CHARGING' : 'ON BATTERY') : undefined}
            />
            <BarList
              label="Active processes"
              source="simulated"
              // Шкала по самому «тяжёлому» процессу (+25% запаса), чтобы разница между полосами была видна
              max={Math.max(1, ...processes.map((p) => p.cpu)) * 1.25}
              unit="%"
              items={processes.map((p) => ({ name: p.name, value: p.cpu }))}
            />
          </div>
        </>
      ) : (
        <MetricsTable samples={samples} series={available} />
      )}

      {!latest && <p className="font-mono text-xs text-holo-400/60">Collecting telemetry…</p>}
    </div>
  );
}

/** Табличный «двойник» графиков: сейчас / минимум / максимум / среднее за минуту. */
function MetricsTable({ samples, series }: { samples: SystemSample[]; series: SeriesDef[] }) {
  return (
    <table className="w-full font-mono text-xs">
      <thead>
        <tr className="border-b border-holo-400/20 text-left text-[10px] tracking-widest text-holo-400/70">
          <th className="py-2 font-normal">METRIC</th>
          <th className="py-2 text-right font-normal">NOW</th>
          <th className="py-2 text-right font-normal">MIN</th>
          <th className="py-2 text-right font-normal">MAX</th>
          <th className="py-2 text-right font-normal">AVG</th>
          <th className="py-2 pl-4 font-normal">SOURCE</th>
        </tr>
      </thead>
      <tbody>
        {series.map((d) => {
          const vs = samples.map((s) => s[d.key]).filter((v): v is number => Number.isFinite(v));
          const f = d.format ?? ((v: number) => v.toFixed(0));
          const cell = (v: number | undefined) => (v === undefined ? '—' : `${f(v)}${d.unit}`);
          return (
            <tr key={d.key} className="border-b border-holo-400/10 text-ice">
              <td className="py-2 text-holo-300">{d.label}</td>
              <td className="py-2 text-right tabular-nums">{cell(vs.at(-1))}</td>
              <td className="py-2 text-right tabular-nums">{cell(vs.length ? Math.min(...vs) : undefined)}</td>
              <td className="py-2 text-right tabular-nums">{cell(vs.length ? Math.max(...vs) : undefined)}</td>
              <td className="py-2 text-right tabular-nums">
                {cell(vs.length ? vs.reduce((a, b) => a + b, 0) / vs.length : undefined)}
              </td>
              <td className="py-2 pl-4 text-holo-400/70 uppercase">{d.source}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
