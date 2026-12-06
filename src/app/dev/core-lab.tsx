'use client';

import { useEffect, useState } from 'react';
import { AICore } from '@/components/core/AICore';
import { STATE_LABEL } from '@/components/core/profiles';
import { HudButton } from '@/components/hud';
import { audioLevels } from '@/lib/audio/levels';
import type { AssistantState } from '@/types/assistant';

const STATES: AssistantState[] = ['idle', 'listening', 'processing', 'speaking', 'error'];

/**
 * Отладка ядра: переключай состояния вручную и смотри, как ядро плавно перестраивается.
 * Здесь своё локальное состояние — оно не трогает настоящего JARVIS на главной.
 */
export function CoreLab() {
  const [state, setState] = useState<AssistantState>('idle');

  // В режиме «listening» без микрофона имитируем голос, чтобы увидеть реакцию волны
  useEffect(() => {
    if (state !== 'listening') return;
    const id = setInterval(() => {
      audioLevels.mic = Math.random() < 0.3 ? 0.05 : 0.3 + Math.random() * 0.6;
    }, 120);
    return () => {
      clearInterval(id);
      audioLevels.mic = 0;
    };
  }, [state]);

  return (
    <div className="grid items-center gap-8 md:grid-cols-[1fr_220px]">
      <div className="mx-auto w-full max-w-md">
        <AICore state={state} />
      </div>
      <div className="flex flex-col gap-3">
        {STATES.map((s) => (
          <HudButton
            key={s}
            size="sm"
            variant={s === 'error' ? 'danger' : state === s ? 'primary' : 'ghost'}
            onClick={() => setState(s)}
            aria-pressed={state === s}
          >
            {STATE_LABEL[s]}
          </HudButton>
        ))}
        <p className="font-mono text-[10px] text-holo-400/50">Switch states and watch the core ease between them.</p>
      </div>
    </div>
  );
}
