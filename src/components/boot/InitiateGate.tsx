'use client';

import { motion } from 'motion/react';
import { Power } from 'lucide-react';
import { HudButton } from '@/components/hud';

/**
 * Первый экран: кнопка INITIATE.
 *
 * Она нужна не только для красоты. Браузеры запрещают сайтам говорить
 * и включать звук, пока человек сам не нажал что-нибудь на странице
 * (autoplay policy). Этот клик и есть то самое «разрешение»: после него
 * JARVIS может поприветствовать голосом.
 */
export function InitiateGate({ onInitiate }: { onInitiate: () => void }) {
  return (
    <motion.div
      key="gate"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, filter: 'blur(8px)' }}
      transition={{ duration: 0.5 }}
      className="fixed inset-0 z-50 grid place-items-center bg-void/80 backdrop-blur-sm"
    >
      <div className="flex flex-col items-center text-center">
        <p className="font-mono text-[11px] tracking-[0.4em] text-holo-400/60">SYSTEM STANDBY</p>
        <h1 className="animate-flicker mt-4 font-display text-4xl tracking-[0.35em] text-ice text-shadow-glow sm:text-5xl">
          J.A.R.V.I.S.
        </h1>
        <p className="mt-3 font-ui text-xs tracking-[0.3em] text-holo-300/70">JUST A RATHER VERY INTELLIGENT SYSTEM</p>

        <HudButton variant="primary" icon={Power} onClick={onInitiate} autoFocus className="mt-12 h-12 px-8">
          Initiate
        </HudButton>

        <p className="mt-6 max-w-xs font-mono text-[10px] leading-relaxed text-holo-400/50">
          Voice output and microphone activate on initiation. Press Enter or click.
        </p>
      </div>
    </motion.div>
  );
}
