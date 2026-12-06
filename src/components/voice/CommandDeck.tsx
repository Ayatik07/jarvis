'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Send, VolumeX } from 'lucide-react';
import { HudButton } from '@/components/hud';
import type { JarvisController } from '@/hooks/useJarvis';
import { MicButton } from './MicButton';

/** Нижняя панель управления: микрофон + поле ввода текста. */
export function CommandDeck({ jarvis }: { jarvis: JarvisController }) {
  const [text, setText] = useState('');
  const { state, voiceInput, toggleListening, submit, stopSpeaking } = jarvis;

  // Горячая клавиша Ctrl+Space — включить/выключить микрофон
  useEffect(() => {
    if (!voiceInput) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.code === 'Space') {
        e.preventDefault();
        toggleListening();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [voiceInput, toggleListening]);

  function onSubmit(e: FormEvent) {
    e.preventDefault(); // без этого браузер перезагрузил бы страницу (так работают формы по умолчанию)
    if (!text.trim()) return;
    void submit(text, 'text');
    setText('');
  }

  return (
    <div className="border-t border-holo-400/15 px-5 py-4 sm:px-8">
      {!voiceInput && (
        <p className="mb-3 font-mono text-[11px] tracking-wider text-amber">
          VOICE INPUT UNAVAILABLE IN THIS BROWSER · TEXT MODE — use Chrome or Edge for voice
        </p>
      )}
      <form onSubmit={onSubmit} className="mx-auto flex max-w-4xl items-center gap-4">
        <MicButton state={state} supported={voiceInput} onToggle={toggleListening} />

        <div className="relative flex-1">
          <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 font-mono text-sm text-cyan">&gt;</span>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={state === 'listening' ? 'Listening…' : 'Type a command or ask anything…'}
            aria-label="Command"
            className="h-11 w-full border border-holo-400/30 bg-void/70 pr-3 pl-8 font-mono text-sm text-ice outline-none transition-colors placeholder:text-holo-400/40 focus:border-cyan"
          />
        </div>

        {state === 'speaking' ? (
          <HudButton type="button" variant="danger" icon={VolumeX} onClick={stopSpeaking}>
            <span className="hidden sm:inline">Silence</span>
          </HudButton>
        ) : (
          <HudButton type="submit" variant="primary" icon={Send} disabled={!text.trim() || state === 'processing'}>
            <span className="hidden sm:inline">Send</span>
          </HudButton>
        )}
      </form>
      <p className="mx-auto mt-2 max-w-4xl pl-18 font-mono text-[10px] text-holo-400/40">
        {voiceInput ? 'Click the mic or press Ctrl+Space to talk · ' : ''}
        Language for voice: switch EN / RU in the top bar
      </p>
    </div>
  );
}
