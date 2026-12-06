'use client';

import { useState } from 'react';
import { BarChart3, RefreshCw, Table2 } from 'lucide-react';
import { ColumnChart } from '@/components/charts/ColumnChart';
import { HudButton, MetricReadout } from '@/components/hud';
import { ouStep } from '@/lib/system/simulator';
import { cn } from '@/lib/utils/cn';
import type { Metric } from '@/types/metrics';

interface DayValue {
  label: string; // «02.12»
  value: number; // кВт·ч
}

/** Симулированное энергопотребление лаборатории за 14 дней (будни выше выходных). */
function simulateEnergy(): DayValue[] {
  let level = 380;
  const today = new Date();
  return Array.from({ length: 14 }, (_, i) => {
    const day = new Date(today);
    day.setDate(today.getDate() - (13 - i));
    const weekend = day.getDay() === 0 || day.getDay() === 6;
    level = ouStep(level, 400, 0.3, 35);
    const value = Math.max(80, level * (weekend ? 0.55 : 1));
    return { label: day.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit' }), value };
  });
}

/** Простая статистика по ряду — то, что делает «анализ данных». */
function analyze(data: DayValue[]) {
  const values = data.map((d) => d.value);
  const total = values.reduce((a, b) => a + b, 0);
  const mean = total / values.length;
  // Стандартное отклонение: насколько в среднем значения разбросаны вокруг среднего
  const std = Math.sqrt(values.reduce((a, v) => a + (v - mean) ** 2, 0) / values.length);
  const peak = data.reduce((best, d) => (d.value > best.value ? d : best), data[0]);
  // Тренд: вторая неделя относительно первой, в процентах
  const week1 = values.slice(0, 7).reduce((a, b) => a + b, 0);
  const week2 = values.slice(7).reduce((a, b) => a + b, 0);
  const trend = ((week2 - week1) / week1) * 100;
  return { total, mean, std, peak, trend };
}

/**
 * Модуль анализа данных. Набор данных СИМУЛИРОВАН — это пометка на самом графике
 * (значок SIM) и в подписи, а не только в коде: человек, который видит график,
 * должен знать, что цифры не настоящие.
 */
export function DataAnalysis() {
  const [data, setData] = useState(simulateEnergy);
  const [view, setView] = useState<'chart' | 'table'>('chart');
  const s = analyze(data);
  const kwh = (v: number) => v.toFixed(0);

  const tiles: Metric<string>[] = [
    { label: 'Total', value: kwh(s.total), unit: 'kWh', source: 'simulated' },
    { label: 'Daily mean', value: kwh(s.mean), unit: '± ' + kwh(s.std), source: 'simulated' },
    { label: 'Peak day', value: s.peak.label, unit: kwh(s.peak.value) + ' kWh', source: 'simulated' },
    { label: 'Week trend', value: `${s.trend >= 0 ? '+' : ''}${s.trend.toFixed(1)}%`, source: 'simulated' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-[10px] text-amber">SIMULATED DATASET · lab energy draw, last 14 days</p>
        <div className="flex items-center gap-2">
          <div className="flex border border-holo-400/30" role="group" aria-label="View">
            {(
              [
                ['chart', BarChart3, 'Chart'],
                ['table', Table2, 'Table'],
              ] as const
            ).map(([id, Icon, text]) => (
              <button
                key={id}
                type="button"
                onClick={() => setView(id)}
                aria-pressed={view === id}
                className={cn(
                  'flex items-center gap-1.5 px-2 py-1 font-mono text-[10px]',
                  view === id ? 'bg-holo-400/25 text-ice' : 'text-holo-400/60 hover:text-holo-300',
                )}
              >
                <Icon size={12} strokeWidth={1.5} />
                {text}
              </button>
            ))}
          </div>
          <HudButton size="sm" icon={RefreshCw} onClick={() => setData(simulateEnergy())}>
            Re-run
          </HudButton>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
        {tiles.map((m) => (
          <MetricReadout key={m.label} metric={m} />
        ))}
      </div>

      {view === 'chart' ? (
        <ColumnChart title="Energy per day" data={data} source="simulated" unit=" kWh" format={kwh} />
      ) : (
        <table className="w-full font-mono text-xs">
          <thead>
            <tr className="border-b border-holo-400/20 text-left text-[10px] tracking-widest text-holo-400/70">
              <th className="py-1.5 font-normal">DATE</th>
              <th className="py-1.5 text-right font-normal">ENERGY, kWh</th>
              <th className="py-1.5 text-right font-normal">VS MEAN</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.label} className="border-b border-holo-400/10 text-ice">
                <td className="py-1.5 text-holo-300">{d.label}</td>
                <td className="py-1.5 text-right tabular-nums">{kwh(d.value)}</td>
                <td className="py-1.5 text-right tabular-nums text-holo-300">
                  {d.value >= s.mean ? '+' : ''}
                  {(((d.value - s.mean) / s.mean) * 100).toFixed(0)}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
