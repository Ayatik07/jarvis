// ─────────────────────────────────────────────────────────────
// Симулятор «железа» JARVIS. Браузер не даёт читать загрузку процессора,
// температуру и процессы — поэтому эти данные выдуманы и везде помечены SIM.
//
// Чтобы цифры выглядели живо, а не как случайный шум, используем процесс
// Орнштейна–Уленбека: значение блуждает случайно, но его постоянно
// «тянет» обратно к среднему (как пружиной). Так ведут себя реальные метрики.
// ─────────────────────────────────────────────────────────────

/** Нормальное распределение (преобразование Бокса–Мюллера). */
function gaussian(): number {
  const u = 1 - Math.random();
  const v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** Один шаг процесса: x тянется к mean со скоростью pull, плюс шум силой noise. */
export function ouStep(x: number, mean: number, pull: number, noise: number, dt = 1): number {
  return x + pull * (mean - x) * dt + noise * Math.sqrt(dt) * gaussian();
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export const PROCESS_NAMES = ['neural.core', 'voice.synth', 'holo.render', 'uplink.daemon', 'telemetry.svc', 'knowledge.idx'];

export interface SimState {
  cpu: number; // %
  temp: number; // K
  shares: number[]; // доля каждого процесса
}

export function createSim(): SimState {
  return { cpu: 34, temp: 345, shares: PROCESS_NAMES.map(() => 1 + Math.random()) };
}

export function stepSim(s: SimState): SimState {
  const cpu = clamp(ouStep(s.cpu, 36, 0.25, 7), 4, 96);
  // Температура следует за нагрузкой с запаздыванием — так выглядит правдоподобно
  const temp = clamp(ouStep(s.temp, 320 + cpu * 0.9, 0.2, 1.5), 300, 420);
  const shares = s.shares.map((x) => clamp(ouStep(x, 1.2, 0.15, 0.25), 0.1, 4));
  return { cpu, temp, shares };
}

/** Распределяем общую загрузку CPU по процессам пропорционально их долям. */
export function processLoads(s: SimState): { name: string; cpu: number }[] {
  const total = s.shares.reduce((a, b) => a + b, 0);
  return PROCESS_NAMES.map((name, i) => ({ name, cpu: (s.shares[i] / total) * s.cpu })).sort((a, b) => b.cpu - a.cpu);
}
