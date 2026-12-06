import type { WindowWithSpeech } from '@/types/speech';

// ─────────────────────────────────────────────────────────────
// Строки загрузочного журнала. Часть из них — НАСТОЯЩИЕ проверки браузера
// (голос, распознавание речи, сеть, ядра процессора), поэтому журнал
// честно показывает WARN, если чего-то нет. Остальное — атмосфера.
// ─────────────────────────────────────────────────────────────

export type BootStatus = 'OK' | 'WARN';

export interface BootLine {
  label: string;
  value: string;
  status: BootStatus;
}

export function buildBootScript(): BootLine[] {
  const w = window as WindowWithSpeech;
  const canListen = Boolean(w.SpeechRecognition ?? w.webkitSpeechRecognition);
  const canSpeak = 'speechSynthesis' in window;
  const online = navigator.onLine;
  const cores = navigator.hardwareConcurrency;

  return [
    { label: 'Power distribution', value: 'nominal', status: 'OK' },
    { label: 'Neural core v7.4.2', value: cores ? `${cores} threads` : 'loaded', status: 'OK' },
    { label: 'Voice synthesis', value: canSpeak ? 'online' : 'unavailable', status: canSpeak ? 'OK' : 'WARN' },
    { label: 'Speech recognition', value: canListen ? 'online' : 'text mode', status: canListen ? 'OK' : 'WARN' },
    { label: 'Network uplink', value: online ? 'connected' : 'offline', status: online ? 'OK' : 'WARN' },
    { label: 'Knowledge link', value: 'standby', status: 'OK' },
    { label: 'Holographic interface', value: 'calibrated', status: 'OK' },
  ];
}
