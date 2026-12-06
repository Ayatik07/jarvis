'use client';

import { useEffect, useId, useRef } from 'react';
import { audioLevels } from '@/lib/audio/levels';
import { cn } from '@/lib/utils/cn';
import type { AssistantState } from '@/types/assistant';
import { CoreRings, RING_NAMES, type RingName } from './CoreRings';
import { createParticles, drawParticles, updateParticles } from './particles';
import { CORE_PROFILES, approach, type RGB } from './profiles';
import { BAR_COUNT, drawBars, updateBars } from './waveform';

// Базовые скорости вращения колец, градусов в секунду (минус — против часовой)
const RING_SPEED = { ticks: 4, dashed: -9, segments: 22, label: 3, inner: -14 } as const;

interface AICoreProps {
  state: AssistantState;
  className?: string;
}

/**
 * Голографическое ИИ-ядро.
 *
 * Слои (снизу вверх):
 *   1) мягкое свечение (div с радиальным градиентом)
 *   2) canvas с частицами
 *   3) SVG с кольцами
 *   4) canvas с круговой звуковой волной
 *
 * Всё движется в ОДНОМ цикле requestAnimationFrame. Внутри цикла мы не трогаем
 * React-состояние вообще — только меняем атрибуты DOM напрямую через refs.
 * Так 60 кадров в секунду не вызывают ни одной перерисовки React.
 */
export function AICore({ state, className }: AICoreProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  const rootRef = useRef<HTMLDivElement>(null);
  const shakeRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLCanvasElement>(null);
  const frontRef = useRef<HTMLCanvasElement>(null);

  // Цикл читает состояние из ref: так смена state не перезапускает цикл
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    const root = rootRef.current;
    const back = backRef.current;
    const front = frontRef.current;
    if (!root || !back || !front) return;
    const bctx = back.getContext('2d');
    const fctx = front.getContext('2d');
    if (!bctx || !fctx) return;

    // Находим группы колец по data-ring один раз — дальше цикл работает с готовыми ссылками
    const r = {} as Record<RingName, SVGGElement | null>;
    for (const name of RING_NAMES) r[name] = root.querySelector<SVGGElement>(`[data-ring="${name}"]`);

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const motion = reduceMotion ? 0.15 : 1;

    // ── Размер холстов. Canvas рисует в пикселях, поэтому на экранах
    //    с плотностью 2x (Retina, многие ноутбуки) умножаем размер на devicePixelRatio,
    //    иначе картинка будет мыльной. Ограничиваем 2, чтобы не грузить слабые ноутбуки.
    let size = 0;
    let dpr = 1;
    const resize = () => {
      size = root.clientWidth;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      for (const cv of [back, front]) {
        cv.width = Math.round(size * dpr);
        cv.height = Math.round(size * dpr);
      }
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(root);

    const particles = createParticles(size < 360 ? 70 : 130);
    const bars = new Float32Array(BAR_COUNT);

    // «Живые» значения, которые плавно догоняют профиль текущего состояния
    const start = CORE_PROFILES[stateRef.current];
    const live = { ...start, main: [...start.main] as RGB, accent: [...start.accent] as RGB };
    const angles = { ticks: 0, dashed: 0, segments: 0, label: 0, inner: 0 };

    let raf = 0;
    let last = performance.now();
    const t0 = last;

    const frame = (now: number) => {
      // dt — сколько секунд прошло с прошлого кадра. Если вкладка была скрыта,
      // dt может быть огромным — ограничиваем, чтобы анимация не «прыгнула».
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const t = (now - t0) / 1000;
      const s = stateRef.current;
      const goal = CORE_PROFILES[s];

      // ── 1. Подтягиваем живые значения к целевым
      live.speed = approach(live.speed, goal.speed, 2.5, dt);
      live.glow = approach(live.glow, goal.glow, 4, dt);
      live.particleSpeed = approach(live.particleSpeed, goal.particleSpeed, 2.5, dt);
      live.radialPull = approach(live.radialPull, goal.radialPull, 3, dt);
      live.jitter = approach(live.jitter, goal.jitter, 6, dt);
      for (let i = 0; i < 3; i++) {
        live.main[i] = approach(live.main[i], goal.main[i], 5, dt);
        live.accent[i] = approach(live.accent[i], goal.accent[i], 5, dt);
      }
      const main = live.main.map(Math.round) as RGB;
      const accent = live.accent.map(Math.round) as RGB;
      root.style.setProperty('--core-main', `rgb(${main.join(' ')})`);
      root.style.setProperty('--core-accent', `rgb(${accent.join(' ')})`);

      // ── 2. Звук: реальный микрофон или «энергия» речи
      audioLevels.speech *= Math.exp(-dt * 5); // всплески от слов затухают
      // Если голос не присылает события слов — имитируем ритм слогов
      const syllables = 0.3 + 0.25 * Math.abs(Math.sin(t * 10.5) * Math.sin(t * 3.1));
      const speechEnergy = s === 'speaking' ? Math.max(audioLevels.speech, syllables) : 0;
      const level = s === 'listening' ? audioLevels.mic : speechEnergy;

      // ── 3. Вращаем кольца (у сегментов при «обработке» — дополнительный разгон)
      const boost = s === 'processing' ? 1.8 : 1;
      angles.ticks += RING_SPEED.ticks * live.speed * motion * dt;
      angles.dashed += RING_SPEED.dashed * live.speed * motion * dt;
      angles.segments += RING_SPEED.segments * live.speed * boost * motion * dt;
      angles.label += RING_SPEED.label * live.speed * motion * dt;
      angles.inner += RING_SPEED.inner * live.speed * motion * dt;
      r.ticks?.setAttribute('transform', `rotate(${angles.ticks.toFixed(2)} 200 200)`);
      r.dashed?.setAttribute('transform', `rotate(${angles.dashed.toFixed(2)} 200 200)`);
      r.segments?.setAttribute('transform', `rotate(${angles.segments.toFixed(2)} 200 200)`);
      r.label?.setAttribute('transform', `rotate(${angles.label.toFixed(2)} 200 200)`);
      r.inner?.setAttribute('transform', `rotate(${angles.inner.toFixed(2)} 200 200)`);

      // ── 4. «Дыхание» центра + реакция на звук
      const breath = 1 + 0.035 * Math.sin(t * 1.6) * motion + level * 0.16;
      r.core?.setAttribute('transform', `translate(200 200) scale(${breath.toFixed(3)}) translate(-200 -200)`);
      if (glowRef.current) glowRef.current.style.opacity = Math.min(1, live.glow * 0.8 + level * 0.35).toFixed(3);

      // ── 5. Ошибка: ядро дрожит
      if (shakeRef.current) {
        const j = live.jitter * motion;
        shakeRef.current.style.transform =
          j > 0.02 ? `translate(${((Math.random() - 0.5) * 6 * j).toFixed(1)}px, ${((Math.random() - 0.5) * 6 * j).toFixed(1)}px)` : '';
      }

      // ── 6. Холсты: частицы сзади, волна спереди
      const scale = (size * dpr) / 400;
      bctx.clearRect(0, 0, back.width, back.height);
      updateParticles(particles, { dt, speed: live.particleSpeed * motion, pull: live.radialPull * motion, jitter: live.jitter });
      drawParticles(bctx, particles, scale, main);

      fctx.clearRect(0, 0, front.width, front.height);
      updateBars(bars, { state: s, t, dt, micLevel: audioLevels.mic, spectrum: audioLevels.spectrum, speechEnergy });
      drawBars(fctx, bars, scale, accent);

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    // Уборка при размонтировании: остановить цикл и наблюдатель размера.
    // Без этого цикл продолжал бы крутиться в памяти после ухода со страницы.
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  return (
    <div ref={rootRef} className={cn('relative aspect-square w-full select-none', className)}>
      <div ref={shakeRef} className="absolute inset-0">
        {/* 1. Свечение */}
        <div
          ref={glowRef}
          className="absolute inset-[18%] rounded-full blur-2xl"
          style={{ background: 'radial-gradient(circle, var(--core-main) 0%, transparent 70%)', opacity: 0.4 }}
        />
        {/* 2. Частицы */}
        <canvas ref={backRef} className="absolute inset-0 size-full" />
        {/* 3. Кольца */}
        <CoreRings uid={uid} />
        {/* 4. Волна */}
        <canvas ref={frontRef} className="absolute inset-0 size-full" />
      </div>
    </div>
  );
}
