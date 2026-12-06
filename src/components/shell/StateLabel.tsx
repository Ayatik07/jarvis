'use client';

import { AnimatePresence, motion } from 'motion/react';
import { STATE_LABEL } from '@/components/core/profiles';
import { cn } from '@/lib/utils/cn';
import { useAssistantStore } from '@/store/assistantStore';

const COLOR = {
  idle: 'text-holo-300',
  listening: 'text-cyan',
  processing: 'text-amber',
  speaking: 'text-ice',
  error: 'text-alert',
} as const;

/**
 * Подпись под ядром. Здесь впервые используем Motion:
 * AnimatePresence умеет анимировать элемент, который УХОДИТ со страницы
 * (обычный CSS так не может — элемент исчезает мгновенно).
 * key={state} говорит React: «это новый элемент» → старый уезжает, новый приезжает.
 */
export function StateLabel() {
  const state = useAssistantStore((s) => s.state);
  const interim = useAssistantStore((s) => s.interim);

  return (
    <div className="flex h-16 flex-col items-center justify-start text-center" aria-live="polite">
      <AnimatePresence mode="wait">
        <motion.p
          key={state}
          initial={{ opacity: 0, y: 6, filter: 'blur(6px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: -6, filter: 'blur(6px)' }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className={cn('font-ui text-sm font-semibold tracking-[0.5em]', COLOR[state])}
        >
          {STATE_LABEL[state]}
          {(state === 'processing' || state === 'listening') && <span className="animate-pulse">…</span>}
        </motion.p>
      </AnimatePresence>
      {/* Что распознано прямо сейчас, пока ты говоришь */}
      <p className="mt-2 max-w-md truncate text-sm text-ice/80 italic">{state === 'listening' ? interim : ''}</p>
    </div>
  );
}
