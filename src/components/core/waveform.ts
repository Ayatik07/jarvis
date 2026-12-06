import type { AssistantState } from '@/types/assistant';
import type { RGB } from './profiles';

// ─────────────────────────────────────────────────────────────
// Круговая звуковая волна: 72 полоски вокруг центра ядра.
// Для каждого состояния своя формула «желаемой высоты» полоски,
// а сглаживание делает переход между формулами плавным.
// ─────────────────────────────────────────────────────────────

export const BAR_COUNT = 72;
const INNER_R = 70; // откуда начинаются полоски (viewBox)
const MAX_LEN = 24; // максимальная длина

export interface WaveInput {
  state: AssistantState;
  t: number; // время, с
  dt: number;
  micLevel: number; // 0..1, реальный
  spectrum: Uint8Array | null; // реальный спектр микрофона
  speechEnergy: number; // 0..1
}

/** Желаемая высота i-й полоски (0..1) в текущем состоянии. */
function target(i: number, { state, t, micLevel, spectrum, speechEnergy }: WaveInput): number {
  const angle = (i / BAR_COUNT) * Math.PI * 2;

  switch (state) {
    case 'listening': {
      if (spectrum) {
        // Зеркалим спектр: низкие частоты (голос) сверху и снизу, симметрично
        const half = BAR_COUNT / 2;
        const k = i < half ? i : BAR_COUNT - 1 - i;
        const bin = Math.floor((k / half) * spectrum.length * 0.45); // голос — в нижних 45% спектра
        return Math.min(1, (spectrum[bin] / 255) * 1.3);
      }
      return micLevel * (0.5 + 0.5 * Math.sin(i * 1.3 + t * 9));
    }
    case 'processing': {
      // «Комета», бегущая по кругу
      const head = (t * 4) % (Math.PI * 2);
      let d = Math.abs(angle - head);
      d = Math.min(d, Math.PI * 2 - d);
      return 0.08 + 0.8 * Math.exp(-d * d * 6);
    }
    case 'speaking': {
      const wobble = 0.5 + 0.5 * Math.sin(i * 1.7 + t * 17) * Math.sin(i * 0.55 - t * 6.5);
      return 0.06 + speechEnergy * wobble;
    }
    case 'error':
      return Math.random() < 0.07 ? Math.random() * 0.9 : 0.04;
    case 'idle':
    default:
      return 0.1 + 0.07 * Math.sin(angle * 3 + t * 1.4);
  }
}

export function updateBars(bars: Float32Array, input: WaveInput) {
  // Быстро вверх, медленнее вниз — как у настоящих индикаторов уровня
  for (let i = 0; i < bars.length; i++) {
    const goal = target(i, input);
    const rate = goal > bars[i] ? 22 : 7;
    bars[i] += (goal - bars[i]) * (1 - Math.exp(-rate * input.dt));
  }
}

export function drawBars(ctx: CanvasRenderingContext2D, bars: Float32Array, scale: number, color: RGB) {
  const [r, g, b] = color;
  const c = 200 * scale;
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.8 * scale;
  ctx.strokeStyle = `rgba(${r},${g},${b},0.9)`;
  ctx.beginPath();
  for (let i = 0; i < bars.length; i++) {
    const a = (i / bars.length) * Math.PI * 2 - Math.PI / 2;
    const r0 = INNER_R * scale;
    const r1 = (INNER_R + 2 + bars[i] * MAX_LEN) * scale;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    ctx.moveTo(c + cos * r0, c + sin * r0);
    ctx.lineTo(c + cos * r1, c + sin * r1);
  }
  ctx.stroke(); // одна команда отрисовки на все 72 полоски — так быстрее
}
