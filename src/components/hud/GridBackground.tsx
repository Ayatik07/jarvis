/**
 * Фон «лаборатории»: пять полупрозрачных слоёв друг на друге.
 * По отдельности каждый почти не виден — вместе они дают глубину.
 *
 * Здесь нет 'use client': компоненту не нужны ни состояние, ни клики,
 * поэтому он рендерится на сервере и не добавляет JavaScript в браузер.
 * Всё движение — чистый CSS.
 */
export function GridBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* 1. Глубина: мягкое свечение в центре экрана */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#0b1a33_0%,#06101f_35%,#02040a_75%)]" />

      {/* 2. Техническая сетка, гаснущая к краям */}
      <div className="bg-hud-grid absolute inset-0" />

      {/* 3. Медленная полоса сканера */}
      <div className="animate-scan absolute inset-x-0 top-0 h-[30vh] bg-linear-to-b from-transparent via-holo-400/[0.04] to-transparent" />

      {/* 4. Строки развёртки + шум */}
      <div className="bg-scanlines absolute inset-0" />
      <div className="bg-noise absolute inset-0 opacity-[0.035] mix-blend-overlay" />

      {/* 5. Виньетка: затемнение по краям фокусирует взгляд в центре */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_55%,rgb(0_0_0/0.7)_100%)]" />
    </div>
  );
}
