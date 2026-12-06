'use client';

import { useCallback, useEffect, useRef } from 'react';
import { audioLevels } from '@/lib/audio/levels';
import { useBrowserSupport } from './useBrowserSupport';

type Lang = 'en' | 'ru';

// Голоса, которые лучше всего подходят JARVIS (по порядку предпочтения).
// В Windows встроены голоса Microsoft, в Chrome есть ещё сетевые голоса Google.
const PREFERRED_VOICES: Record<Lang, RegExp[]> = {
  en: [/Ryan/i, /George/i, /Thomas/i, /Google UK English Male/i, /Daniel/i, /en-GB/i, /David/i],
  ru: [/Dmitry/i, /Pavel/i, /Google русский/i, /ru-RU/i],
};

function pickVoice(voices: SpeechSynthesisVoice[], lang: Lang): SpeechSynthesisVoice | null {
  const pool = voices.filter((v) => v.lang.toLowerCase().startsWith(lang));
  for (const re of PREFERRED_VOICES[lang]) {
    const match = pool.find((v) => re.test(v.name) || re.test(v.lang));
    if (match) return match;
  }
  return pool[0] ?? null;
}

/**
 * Озвучка текста через встроенный синтезатор речи браузера (SpeechSynthesis).
 * Работает почти везде и без интернета (если голос локальный).
 */
export function useSpeechSynthesis() {
  const supported = useBrowserSupport(() => 'speechSynthesis' in window);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  // Держим ссылку на текущую фразу: известный баг Chrome — если на объект
  // никто не ссылается, сборщик мусора удаляет его и событие onend не приходит.
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Голоса загружаются асинхронно: в Chrome первый getVoices() часто пустой,
  // а настоящий список приходит позже, с событием voiceschanged.
  useEffect(() => {
    if (!supported) return;
    const synth = window.speechSynthesis;
    const load = () => {
      voicesRef.current = synth.getVoices();
    };
    load();
    synth.addEventListener('voiceschanged', load);
    return () => {
      synth.removeEventListener('voiceschanged', load);
      synth.cancel();
    };
  }, [supported]);

  /** Произнести текст. Promise завершается, когда JARVIS договорил (или его прервали). */
  const speak = useCallback(
    (text: string, lang: Lang) =>
      new Promise<void>((resolve) => {
        if (!supported) return resolve();
        const synth = window.speechSynthesis;
        synth.cancel(); // на всякий случай останавливаем предыдущую фразу

        const u = new SpeechSynthesisUtterance(text);
        const voice = pickVoice(voicesRef.current, lang);
        if (voice) u.voice = voice;
        u.lang = voice?.lang ?? (lang === 'ru' ? 'ru-RU' : 'en-GB');
        u.rate = 1.02;
        u.pitch = 0.92; // чуть ниже — звучит спокойнее и «солиднее»

        let finished = false;
        const finish = () => {
          if (finished) return;
          finished = true;
          clearTimeout(safety);
          audioLevels.speech = 0;
          utteranceRef.current = null;
          resolve();
        };

        u.onstart = () => {
          audioLevels.speech = 0.6;
        };
        // Событие на каждом слове — всплеск «энергии» для волны вокруг ядра.
        // (Сетевые голоса Google его не присылают — тогда ядро имитирует ритм само.)
        u.onboundary = () => {
          audioLevels.speech = 0.55 + Math.random() * 0.45;
        };
        u.onend = finish;
        u.onerror = finish;

        // Страховка: если браузер так и не прислал onend, через расчётное время завершаем сами.
        const words = text.split(/\s+/).length;
        const safety = setTimeout(finish, words * 550 + 4000);

        utteranceRef.current = u;
        synth.speak(u);
      }),
    [supported],
  );

  const cancel = useCallback(() => {
    if (supported) window.speechSynthesis.cancel();
    audioLevels.speech = 0;
  }, [supported]);

  return { supported, speak, cancel };
}
