import type { AssistantState } from '@/types/assistant';

export type RGB = [number, number, number];

/**
 * «Характер» ядра в каждом состоянии. Ядро не переключается между ними
 * скачком: каждый кадр текущие значения плавно подтягиваются к целевым.
 * Поэтому смена состояния выглядит как разгон/торможение, а не как рывок.
 */
export interface CoreProfile {
  /** Множитель скорости вращения колец. */
  speed: number;
  /** Основной цвет линий. */
  main: RGB;
  /** Акцентный цвет (сегментное кольцо, волна). */
  accent: RGB;
  /** Яркость свечения центра 0..1. */
  glow: number;
  /** Скорость орбит частиц. */
  particleSpeed: number;
  /** Куда тянет частицы: -1 к центру (слушает), +1 наружу (говорит). */
  radialPull: number;
  /** Дрожь (ошибка). */
  jitter: number;
}

export const CORE_PROFILES: Record<AssistantState, CoreProfile> = {
  idle: {
    speed: 1,
    main: [56, 189, 248],
    accent: [125, 211, 252],
    glow: 0.5,
    particleSpeed: 1,
    radialPull: 0,
    jitter: 0,
  },
  listening: {
    speed: 1.8,
    main: [34, 228, 240],
    accent: [230, 250, 255],
    glow: 0.85,
    particleSpeed: 1.5,
    radialPull: -1,
    jitter: 0,
  },
  processing: {
    speed: 4.5,
    main: [56, 189, 248],
    accent: [255, 181, 71],
    glow: 0.7,
    particleSpeed: 4,
    radialPull: 0,
    jitter: 0,
  },
  speaking: {
    speed: 1.3,
    main: [125, 211, 252],
    accent: [230, 250, 255],
    glow: 1,
    particleSpeed: 1.3,
    radialPull: 1,
    jitter: 0,
  },
  error: {
    speed: 0.3,
    main: [255, 59, 78],
    accent: [255, 59, 78],
    glow: 0.6,
    particleSpeed: 0.4,
    radialPull: 0,
    jitter: 1,
  },
};

/** Подпись состояния для интерфейса. */
export const STATE_LABEL: Record<AssistantState, string> = {
  idle: 'STANDING BY',
  listening: 'LISTENING',
  processing: 'PROCESSING',
  speaking: 'SPEAKING',
  error: 'SYSTEM FAULT',
};

/**
 * Плавное приближение a → b, не зависящее от частоты кадров.
 * rate = насколько быстро догоняем (больше — резче). dt в секундах.
 * Обычный lerp(a, b, 0.1) на 144 Гц-мониторе работал бы вдвое быстрее, чем на 60 Гц —
 * экспонента решает эту проблему.
 */
export function approach(a: number, b: number, rate: number, dt: number): number {
  return a + (b - a) * (1 - Math.exp(-rate * dt));
}
