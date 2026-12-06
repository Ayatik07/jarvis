'use client';

import { useSyncExternalStore } from 'react';

// Часы как «внешний источник данных»: подписываемся на тиканье раз в секунду.
// На сервере время = null (иначе время сервера и браузера не совпадёт → ошибка гидратации).

function subscribe(onTick: () => void) {
  const id = setInterval(onTick, 1000);
  return () => clearInterval(id);
}

// Снимок округляем до секунды: React перерисует компонент, только когда секунда сменилась
const getSnapshot = () => Math.floor(Date.now() / 1000) * 1000;
const getServerSnapshot = () => null;

/** Текущее время (мс), обновляется раз в секунду. null до загрузки в браузере. */
export function useNow(): number | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
