'use client';

import { useSyncExternalStore } from 'react';

const noopSubscribe = () => () => {};

/**
 * Проверяет поддержку браузерного API так, чтобы не сломать гидратацию.
 *
 * На сервере нет window, поэтому там ответ всегда false.
 * useSyncExternalStore сначала рендерит серверный ответ (false), а затем
 * сам переключается на настоящий (check()) — без ошибок hydration mismatch
 * и без setState внутри useEffect.
 *
 *   const canSpeak = useBrowserSupport(() => 'speechSynthesis' in window);
 */
export function useBrowserSupport(check: () => boolean): boolean {
  return useSyncExternalStore(noopSubscribe, check, () => false);
}
