'use client';

import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '@/lib/utils/cn';
import { buildBootScript } from './bootScript';

interface BootSequenceProps {
  /** Короткая версия — при повторном запуске в той же вкладке. */
  fast?: boolean;
  onComplete: () => void;
}

const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * Загрузочная последовательность:
 *   1) строки журнала появляются одна за другой, растёт шкала прогресса;
 *   2) вспыхивает «J.A.R.V.I.S. SYSTEM INITIALIZED»;
 *   3) экран растворяется и открывает интерфейс.
 *
 * Тайминг — обычные setTimeout. Все таймеры собираем в массив и
 * отменяем в функции очистки: если компонент исчезнет раньше времени
 * (например, нажали SKIP), «забытые» таймеры не сработают.
 */
export function BootSequence({ fast = false, onComplete }: BootSequenceProps) {
  const script = useMemo(() => buildBootScript(), []);
  const [visibleLines, setVisibleLines] = useState(0);
  const [showTitle, setShowTitle] = useState(false);

  const step = fast ? 90 : 320; // пауза между строками, мс

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    script.forEach((_, i) => timers.push(setTimeout(() => setVisibleLines(i + 1), step * (i + 1))));
    const titleAt = step * (script.length + 1);
    timers.push(setTimeout(() => setShowTitle(true), titleAt));
    timers.push(setTimeout(onComplete, titleAt + (fast ? 700 : 1500)));
    return () => timers.forEach(clearTimeout);
  }, [script, step, fast, onComplete]);

  // Esc — пропустить загрузку
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onComplete();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onComplete]);

  const progress = Math.round((visibleLines / script.length) * 100);

  return (
    <motion.div
      key="boot"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.04, filter: 'blur(10px)' }}
      transition={{ duration: 0.7, ease: EASE }}
      className="fixed inset-0 z-50 grid place-items-center bg-void/90 px-6"
    >
      <div className="w-full max-w-lg">
        <AnimatePresence mode="wait">
          {!showTitle ? (
            <motion.div key="log" exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3 }}>
              <p className="font-ui text-xs tracking-[0.4em] text-holo-400">BOOT SEQUENCE</p>

              {/* Журнал */}
              <ul className="mt-5 space-y-1.5 font-mono text-xs">
                {script.slice(0, visibleLines).map((line) => (
                  <motion.li
                    key={line.label}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.25, ease: EASE }}
                    className="flex items-center gap-3"
                  >
                    <span className={cn('w-12 shrink-0', line.status === 'OK' ? 'text-cyan' : 'text-amber')}>
                      [{line.status === 'OK' ? ' OK ' : 'WARN'}]
                    </span>
                    <span className="text-holo-300">{line.label}</span>
                    <span aria-hidden className="h-px flex-1 border-b border-dotted border-holo-400/25" />
                    <span className={line.status === 'OK' ? 'text-ice' : 'text-amber'}>{line.value}</span>
                  </motion.li>
                ))}
              </ul>

              {/* Шкала прогресса */}
              <div className="mt-6 flex items-center gap-3">
                <div className="h-1 flex-1 overflow-hidden bg-holo-400/15">
                  <motion.div
                    className="h-full bg-cyan shadow-[0_0_10px_rgb(34_228_240/0.8)]"
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.3, ease: EASE }}
                  />
                </div>
                <span className="w-10 text-right font-mono text-xs text-cyan tabular-nums">{progress}%</span>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="title"
              initial={{ opacity: 0, scale: 0.92, filter: 'blur(12px) brightness(2.5)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px) brightness(1)' }}
              transition={{ duration: 0.8, ease: EASE }}
              className="text-center"
            >
              <h1 className="font-display text-3xl tracking-[0.3em] text-ice text-shadow-glow sm:text-4xl">J.A.R.V.I.S.</h1>
              <p className="mt-3 font-ui text-sm font-semibold tracking-[0.55em] text-cyan">SYSTEM INITIALIZED</p>
              <motion.div
                aria-hidden
                className="mx-auto mt-5 h-px bg-linear-to-r from-transparent via-cyan to-transparent"
                initial={{ width: 0 }}
                animate={{ width: '100%' }}
                transition={{ duration: 0.9, ease: EASE, delay: 0.15 }}
              />
            </motion.div>
          )}
        </AnimatePresence>

        <button
          type="button"
          onClick={onComplete}
          className="fixed right-6 bottom-6 font-mono text-[10px] tracking-widest text-holo-400/50 hover:text-ice"
        >
          SKIP [ESC]
        </button>
      </div>
    </motion.div>
  );
}
