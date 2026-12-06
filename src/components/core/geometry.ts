// ─────────────────────────────────────────────────────────────
// Геометрия колец. Считается ОДИН раз при загрузке модуля, а не на каждом кадре.
// Система координат — viewBox 400×400, центр в (200, 200).
// ─────────────────────────────────────────────────────────────

export const C = 200; // центр
const r2 = (n: number) => Number(n.toFixed(2)); // округляем, чтобы сервер и браузер выдали одинаковые строки

/** Точка на окружности радиуса r под углом deg (0° — вверх, по часовой). */
export function polar(r: number, deg: number) {
  const rad = ((deg - 90) * Math.PI) / 180;
  return { x: r2(C + r * Math.cos(rad)), y: r2(C + r * Math.sin(rad)) };
}

/** SVG-путь дуги от угла a0 до a1. */
export function arcPath(r: number, a0: number, a1: number): string {
  const p0 = polar(r, a0);
  const p1 = polar(r, a1);
  const large = a1 - a0 > 180 ? 1 : 0;
  return `M ${p0.x} ${p0.y} A ${r} ${r} 0 ${large} 1 ${p1.x} ${p1.y}`;
}

/** Полная окружность как путь (нужна для текста по кругу). */
export function circlePath(r: number): string {
  return `M ${C} ${C - r} a ${r} ${r} 0 1 1 0 ${2 * r} a ${r} ${r} 0 1 1 0 ${-2 * r}`;
}

/** Внешняя шкала: 90 рисок, каждая 15-я длинная. */
export const TICKS = Array.from({ length: 90 }, (_, i) => {
  const deg = i * 4;
  const major = i % 15 === 0;
  const a = polar(major ? 178 : 183, deg);
  const b = polar(190, deg);
  return { ...a, x2: b.x, y2: b.y, major, key: i };
});

/** Три сегмента среднего кольца (по 70° с промежутками). */
export const SEGMENTS = [0, 120, 240].map((start) => arcPath(156, start, start + 70));

/** Две «скобки» внутреннего кольца. */
export const INNER_ARCS = [arcPath(108, 20, 140), arcPath(108, 200, 320)];

/** Маленькие засечки на кольце с подписью. */
export const MARKERS = Array.from({ length: 12 }, (_, i) => polar(130, i * 30 + 15));
