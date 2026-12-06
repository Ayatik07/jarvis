'use client';

import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Trash2 } from 'lucide-react';
import { HudPanel } from '@/components/hud';
import { cn } from '@/lib/utils/cn';
import { useAssistantStore } from '@/store/assistantStore';
import type { TranscriptEntry } from '@/types/assistant';

const ROLE_LABEL: Record<TranscriptEntry['role'], string> = {
  user: 'YOU',
  assistant: 'JARVIS',
  system: 'SYSTEM',
};

function Entry({ entry }: { entry: TranscriptEntry }) {
  const time = new Date(entry.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const tag =
    entry.source === 'voice' ? 'VOICE' : entry.source === 'ai' ? 'AI' : entry.source === 'local' ? 'CMD' : null;

  return (
    <motion.li
      layout // при добавлении новой строки старые плавно сдвигаются
      initial={{ opacity: 0, x: entry.role === 'user' ? 12 : -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className={cn(
        'border-l-2 py-1 pl-3',
        entry.isError ? 'border-alert' : entry.role === 'user' ? 'border-holo-400/40' : 'border-cyan',
      )}
    >
      <div className="flex items-center gap-2 font-mono text-[10px] text-holo-400/60">
        <span className={cn(entry.role === 'assistant' && 'text-cyan', entry.isError && 'text-alert')}>
          {ROLE_LABEL[entry.role]}
        </span>
        <span>{time}</span>
        {tag && <span className="border border-holo-400/25 px-1 leading-tight">{tag}</span>}
      </div>
      <p className={cn('mt-0.5 text-sm leading-relaxed', entry.isError ? 'text-alert' : entry.role === 'user' ? 'text-holo-300' : 'text-ice')}>
        {entry.text}
      </p>
    </motion.li>
  );
}

/** Журнал разговора с автопрокруткой вниз. */
export function Transcript({ className }: { className?: string }) {
  const transcript = useAssistantStore((s) => s.transcript);
  const clear = useAssistantStore((s) => s.clearTranscript);
  const listRef = useRef<HTMLDivElement>(null);

  // Новая реплика → прокручиваем вниз. Зависимость — длина журнала.
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [transcript.length]);

  return (
    <HudPanel
      title="Comms log"
      code="COM-01"
      className={cn('flex min-h-0 flex-col', className)}
      bodyClassName="min-h-0 flex-1 p-0"
      headerRight={
        transcript.length > 0 && (
          <button type="button" onClick={clear} className="text-holo-400/50 hover:text-alert" aria-label="Clear log">
            <Trash2 size={14} strokeWidth={1.5} />
          </button>
        )
      }
    >
      <div ref={listRef} className="h-full overflow-y-auto px-5 py-4 [scrollbar-width:thin]">
        {transcript.length === 0 ? (
          <p className="font-mono text-xs leading-relaxed text-holo-400/50">
            No transmissions yet.
            <br />
            Try: “Hello, JARVIS” · “What time is it?” · “Show system status”
          </p>
        ) : (
          <ul className="space-y-3">
            <AnimatePresence initial={false}>
              {transcript.map((e) => (
                <Entry key={e.id} entry={e} />
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </HudPanel>
  );
}
