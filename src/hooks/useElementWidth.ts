'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Ширина элемента в пикселях, обновляется при изменении размера.
 * Графики рисуем в настоящих пикселях (а не растягиваем SVG),
 * иначе линии толщиной 2px и точки искажались бы при растяжении.
 */
export function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // ResizeObserver сам вызовет колбэк сразу после подписки — первый размер придёт оттуда
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return [ref, width] as const;
}
