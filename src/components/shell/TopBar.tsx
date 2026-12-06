'use client';

import Link from 'next/link';
import { useNow } from '@/hooks/useNow';
import { cn } from '@/lib/utils/cn';
import { useAssistantStore } from '@/store/assistantStore';
import type { VoiceLang } from '@/types/speech';

const LANGS: { id: VoiceLang; label: string }[] = [
  { id: 'en-US', label: 'EN' },
  { id: 'ru-RU', label: 'RU' },
];

export function TopBar() {
  const now = useNow();
  const lang = useAssistantStore((s) => s.lang);
  const setLang = useAssistantStore((s) => s.setLang);
  const online = useAssistantStore((s) => s.state !== 'error');

  const time = now ? new Date(now).toLocaleTimeString('en-GB') : '--:--:--';
  const date = now ? new Date(now).toLocaleDateString('en-GB').replace(/\//g, '.') : '--.--.----';

  return (
    <header className="flex items-center justify-between gap-4 border-b border-holo-400/15 px-5 py-3 sm:px-8">
      <div className="flex items-baseline gap-3">
        <span className="font-display text-lg tracking-[0.3em] text-ice text-shadow-glow">J.A.R.V.I.S.</span>
        <span className="hidden font-mono text-[10px] text-holo-400/60 sm:inline">{'// PROTOTYPE MK-I'}</span>
      </div>

      <div className="flex items-center gap-4 sm:gap-6">
        <span className={cn('hidden items-center gap-2 font-ui text-xs tracking-[0.3em] sm:flex', online ? 'text-cyan' : 'text-alert')}>
          <span className={cn('size-1.5 rounded-full', online ? 'animate-pulse-dot bg-cyan' : 'bg-alert')} />
          {online ? 'ONLINE' : 'FAULT'}
        </span>
        <span className="font-mono text-sm text-ice tabular-nums">{time}</span>
        <span className="hidden font-mono text-xs text-holo-400/70 tabular-nums md:inline">{date}</span>

        {/* Язык распознавания речи */}
        <div className="flex border border-holo-400/30" role="group" aria-label="Voice language">
          {LANGS.map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => setLang(l.id)}
              aria-pressed={lang === l.id}
              className={cn(
                'px-2 py-0.5 font-mono text-[11px] transition-colors',
                lang === l.id ? 'bg-holo-400/25 text-ice' : 'text-holo-400/60 hover:text-holo-300',
              )}
            >
              {l.label}
            </button>
          ))}
        </div>

        <Link href="/dev" className="font-mono text-[10px] text-holo-400/50 hover:text-holo-300">
          DEV
        </Link>
      </div>
    </header>
  );
}
