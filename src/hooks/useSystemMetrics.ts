'use client';

import { useEffect, useState } from 'react';
import { readBrowserSnapshot, type BrowserSnapshot } from '@/lib/system/browserInfo';
import { createSim, processLoads, stepSim, type SimState } from '@/lib/system/simulator';

export const HISTORY = 60; // точек на графике = 60 секунд

/** Один замер раз в секунду. undefined — браузер этого не умеет. */
export interface SystemSample {
  t: number;
  /** LIVE: кадров в секунду, реально измеренных. NaN — замера ещё не было. */
  fps: number;
  /** LIVE (только Chrome/Edge): память, занятая JavaScript, МБ. */
  heapMb?: number;
  /** LIVE (только Chrome/Edge): задержка сети по оценке браузера, мс. */
  rttMs?: number;
  /** SIM: загрузка ядра, %. */
  cpu: number;
  /** SIM: температура, K. */
  temp: number;
}

export interface SystemMetrics {
  samples: SystemSample[];
  snapshot: BrowserSnapshot | null;
  processes: { name: string; cpu: number }[];
  /** Сколько секунд открыта страница (LIVE). */
  uptimeS: number;
}

interface PerformanceWithMemory extends Performance {
  memory?: { usedJSHeapSize: number }; // нестандартное API Chrome
}
interface NavigatorWithConnection extends Navigator {
  connection?: { rtt?: number };
}

/** Заранее заполняем историю симуляции, чтобы SIM-графики не начинались с пустоты. */
function seedSim(): { sim: SimState; samples: SystemSample[] } {
  let sim = createSim();
  const now = Date.now();
  const samples: SystemSample[] = [];
  for (let i = HISTORY - 1; i > 0; i--) {
    sim = stepSim(sim);
    samples.push({ t: now - i * 1000, fps: NaN, cpu: sim.cpu, temp: sim.temp });
  }
  return { sim, samples };
}

/**
 * Собирает метрики раз в секунду, пока компонент на экране.
 * FPS меряем честно: отдельный requestAnimationFrame просто считает кадры.
 */
export function useSystemMetrics(): SystemMetrics {
  // Функция-инициализатор useState вызывается только при ПЕРВОМ рендере
  const [seed] = useState(seedSim);
  const [metrics, setMetrics] = useState<SystemMetrics>(() => ({
    samples: seed.samples,
    snapshot: null,
    processes: processLoads(seed.sim),
    uptimeS: 0,
  }));

  useEffect(() => {
    // Состояние симулятора живёт в замыкании эффекта, а не в React-состоянии
    let sim = seed.sim;
    let frames = 0;
    let raf = 0;
    const countFrame = () => {
      frames++;
      raf = requestAnimationFrame(countFrame);
    };
    raf = requestAnimationFrame(countFrame);

    let last = performance.now();
    let tick = 0;

    const id = setInterval(() => {
      const now = performance.now();
      const fps = Math.round((frames * 1000) / (now - last));
      frames = 0;
      last = now;

      // Все вычисления (включая случайные) — ДО setMetrics.
      // Функция внутри setMetrics только собирает новое состояние из готовых данных:
      // её можно вызвать дважды, и результат будет тот же (так и делает React в режиме разработки).
      sim = stepSim(sim);
      const mem = (performance as PerformanceWithMemory).memory;
      const sample: SystemSample = {
        t: Date.now(),
        fps,
        heapMb: mem ? mem.usedJSHeapSize / 1048576 : undefined,
        rttMs: (navigator as NavigatorWithConnection).connection?.rtt,
        cpu: sim.cpu,
        temp: sim.temp,
      };
      const processes = processLoads(sim);
      const uptimeS = Math.round(now / 1000);

      setMetrics((prev) => ({
        ...prev,
        samples: [...prev.samples, sample].slice(-HISTORY),
        processes,
        uptimeS,
      }));

      // Батарея и сеть меняются редко — обновляем раз в 5 секунд (и сразу на первом тике)
      if (tick++ % 5 === 0) {
        void readBrowserSnapshot().then((snapshot) => setMetrics((prev) => ({ ...prev, snapshot })));
      }
    }, 1000);

    return () => {
      clearInterval(id);
      cancelAnimationFrame(raf);
    };
  }, [seed]);

  return metrics;
}
