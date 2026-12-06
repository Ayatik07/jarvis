import type { RGB } from './profiles';

// ─────────────────────────────────────────────────────────────
// Частицы вокруг ядра. Чистая логика на Canvas 2D, без React:
// функции получают данные и рисуют. Так их проще понять и проверить.
// ─────────────────────────────────────────────────────────────

export interface Particle {
  angle: number; // радианы
  radius: number; // в единицах viewBox (0..200)
  spin: number; // угловая скорость, рад/с
  size: number;
  alpha: number;
  drift: number; // индивидуальная скорость дрейфа к центру/от центра
}

const rand = (min: number, max: number) => min + Math.random() * (max - min);

function spawn(radius = rand(115, 198)): Particle {
  return {
    angle: rand(0, Math.PI * 2),
    radius,
    spin: rand(0.04, 0.22) * (Math.random() < 0.5 ? -1 : 1),
    size: rand(0.5, 1.8),
    alpha: rand(0.25, 0.9),
    drift: rand(18, 55),
  };
}

export function createParticles(count: number): Particle[] {
  return Array.from({ length: count }, () => spawn());
}

export interface ParticleParams {
  dt: number;
  speed: number;
  pull: number; // -1 к центру, +1 наружу
  jitter: number;
}

export function updateParticles(list: Particle[], { dt, speed, pull, jitter }: ParticleParams) {
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    p.angle += p.spin * speed * dt;
    p.radius += pull * p.drift * dt;
    if (jitter > 0.01) p.radius += (Math.random() - 0.5) * jitter * 5;

    // Улетели слишком близко или далеко — перерождаем с другой стороны
    if (p.radius < 72) list[i] = spawn(rand(185, 200));
    else if (p.radius > 202) list[i] = spawn(rand(80, 100));
  }
}

export function drawParticles(
  ctx: CanvasRenderingContext2D,
  list: Particle[],
  scale: number, // пикселей на единицу viewBox
  color: RGB,
) {
  const [r, g, b] = color;
  const c = 200 * scale;
  // 'lighter' складывает цвета: где частицы перекрываются, становится ярче — эффект свечения
  ctx.globalCompositeOperation = 'lighter';
  for (const p of list) {
    // Прозрачнее у краёв, чтобы частицы не обрывались резко
    const edgeFade = Math.min(1, (202 - p.radius) / 20, (p.radius - 72) / 20);
    ctx.fillStyle = `rgba(${r},${g},${b},${(p.alpha * edgeFade).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(c + Math.cos(p.angle) * p.radius * scale, c + Math.sin(p.angle) * p.radius * scale, p.size * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
}
