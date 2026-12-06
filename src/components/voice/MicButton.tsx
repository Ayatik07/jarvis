'use client';

import { Mic, MicOff, Square } from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import type { AssistantState } from '@/types/assistant';

interface MicButtonProps {
  state: AssistantState;
  supported: boolean;
  onToggle: () => void;
}

/**
 * Кнопка микрофона. Круглая — единственный круглый элемент интерфейса,
 * чтобы главное действие было видно сразу. Пока слушаем, вокруг расходятся «волны».
 */
export function MicButton({ state, supported, onToggle }: MicButtonProps) {
  const listening = state === 'listening';
  const busy = state === 'processing';
  const Icon = !supported ? MicOff : listening ? Square : Mic;

  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={!supported || busy}
      aria-pressed={listening}
      aria-label={listening ? 'Stop listening' : 'Start listening'}
      title={supported ? 'Ctrl + Space' : 'Voice input is not supported in this browser'}
      className={cn(
        'relative grid size-14 shrink-0 place-items-center rounded-full border transition-all duration-300 ease-hud',
        'outline-none focus-visible:ring-2 focus-visible:ring-ice disabled:cursor-not-allowed disabled:opacity-40',
        listening
          ? 'border-cyan bg-cyan/20 text-ice shadow-[0_0_24px_rgb(34_228_240/0.6)]'
          : 'border-holo-400/50 bg-void/80 text-holo-300 hover:border-cyan hover:text-cyan hover:shadow-glow-sm',
      )}
    >
      {/* Расходящиеся кольца, пока микрофон включён */}
      {listening && (
        <>
          <span aria-hidden className="absolute inset-0 animate-ping rounded-full border border-cyan/60" />
          <span aria-hidden className="absolute -inset-2 animate-ping rounded-full border border-cyan/30 [animation-delay:300ms]" />
        </>
      )}
      <Icon size={listening ? 18 : 22} strokeWidth={1.5} fill={listening ? 'currentColor' : 'none'} />
    </button>
  );
}
