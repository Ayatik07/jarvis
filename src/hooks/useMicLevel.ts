'use client';

import { useEffect } from 'react';
import { audioLevels } from '@/lib/audio/levels';

/**
 * Пока active = true, слушает микрофон через Web Audio API и пишет
 * НАСТОЯЩУЮ громкость и спектр в audioLevels. Ядро рисует по ним волну.
 *
 * Почему отдельно от распознавания: SpeechRecognition выдаёт только текст,
 * а уровень звука не отдаёт. Поэтому параллельно открываем микрофон сами
 * и анализируем сигнал AnalyserNode-ом.
 */
export function useMicLevel(active: boolean) {
  useEffect(() => {
    if (!active || !navigator.mediaDevices?.getUserMedia) return;

    let cancelled = false;
    let raf = 0;
    let stream: MediaStream | null = null;
    let ctx: AudioContext | null = null;

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true },
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        ctx = new AudioContext();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256; // 128 частотных полос
        analyser.smoothingTimeConstant = 0.75;
        ctx.createMediaStreamSource(stream).connect(analyser);

        const freq = new Uint8Array(analyser.frequencyBinCount);
        const wave = new Uint8Array(analyser.fftSize);
        audioLevels.spectrum = freq;

        const tick = () => {
          analyser.getByteFrequencyData(freq);
          analyser.getByteTimeDomainData(wave);
          // RMS (среднеквадратичное) — стандартная мера громкости сигнала
          let sum = 0;
          for (let i = 0; i < wave.length; i++) {
            const x = (wave[i] - 128) / 128;
            sum += x * x;
          }
          audioLevels.mic = Math.min(1, Math.sqrt(sum / wave.length) * 5);
          raf = requestAnimationFrame(tick);
        };
        tick();
      } catch (err) {
        // Нет доступа к микрофону — волна просто будет «имитационной»
        console.warn('[mic] level meter unavailable:', err);
      }
    })();

    // Уборка: останавливаем микрофон (гаснет значок записи в браузере) и аудиоконтекст
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
      void ctx?.close();
      audioLevels.mic = 0;
      audioLevels.spectrum = null;
    };
  }, [active]);
}
