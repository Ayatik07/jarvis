// ─────────────────────────────────────────────────────────────
// Настоящие данные, которые браузер разрешает прочитать.
// Многие API есть только в Chrome/Edge, поэтому каждое поле может быть undefined:
// «нет данных» — нормальный результат, а не ошибка.
// ─────────────────────────────────────────────────────────────

interface NavigatorExtras {
  deviceMemory?: number; // только Chromium, округлено (2, 4, 8...) ради приватности
  connection?: { effectiveType?: string; downlink?: number };
  getBattery?: () => Promise<{ level: number; charging: boolean }>;
}

export interface BrowserSnapshot {
  cores?: number;
  memoryGb?: number;
  online: boolean;
  connection?: string;
  battery?: { percent: number; charging: boolean };
}

export async function readBrowserSnapshot(): Promise<BrowserSnapshot> {
  const nav = navigator as Navigator & NavigatorExtras;

  let battery: BrowserSnapshot['battery'];
  try {
    if (nav.getBattery) {
      const b = await nav.getBattery();
      battery = { percent: Math.round(b.level * 100), charging: b.charging };
    }
  } catch {
    // Firefox и Safari убрали Battery API — просто пропускаем
  }

  return {
    cores: nav.hardwareConcurrency || undefined,
    memoryGb: nav.deviceMemory,
    online: nav.onLine,
    connection: nav.connection?.effectiveType,
    battery,
  };
}
