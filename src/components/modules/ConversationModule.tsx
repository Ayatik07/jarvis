'use client';

import { Download, Trash2 } from 'lucide-react';
import { HudButton } from '@/components/hud';
import { useAssistantStore } from '@/store/assistantStore';

/**
 * Модуль диалога: статистика текущей сессии и выгрузка журнала в .txt.
 * Сам разговор идёт в журнале справа (COMMS LOG) и голосом.
 */
export function ConversationModule() {
  const transcript = useAssistantStore((s) => s.transcript);
  const clear = useAssistantStore((s) => s.clearTranscript);

  const count = (pred: (e: (typeof transcript)[number]) => boolean) => transcript.filter(pred).length;
  const stats: [string, number][] = [
    ['Messages', transcript.length],
    ['From you', count((e) => e.role === 'user')],
    ['By voice', count((e) => e.source === 'voice')],
    ['Local commands', count((e) => e.source === 'local')],
    ['AI answers', count((e) => e.source === 'ai')],
    ['Errors', count((e) => !!e.isError)],
  ];

  function download() {
    const lines = transcript.map((e) => {
      const time = new Date(e.at).toLocaleTimeString('en-GB');
      const who = e.role === 'user' ? 'YOU' : e.role === 'assistant' ? 'JARVIS' : 'SYSTEM';
      return `[${time}] ${who}: ${e.text}`;
    });
    // Blob — «файл в памяти». Создаём ссылку на него и программно нажимаем её — начинается скачивание.
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `jarvis-transcript-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url); // освобождаем память
  }

  return (
    <div className="space-y-5">
      <dl className="grid grid-cols-3 gap-3">
        {stats.map(([label, value]) => (
          <div key={label} className="border border-holo-400/15 px-3 py-2">
            <dt className="font-mono text-[10px] tracking-widest text-holo-400/60 uppercase">{label}</dt>
            <dd className="mt-1 font-mono text-lg text-ice">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex gap-3">
        <HudButton size="sm" variant="primary" icon={Download} onClick={download} disabled={!transcript.length}>
          Export .txt
        </HudButton>
        <HudButton size="sm" variant="danger" icon={Trash2} onClick={clear} disabled={!transcript.length}>
          Clear log
        </HudButton>
      </div>
      <p className="font-mono text-[10px] leading-relaxed text-holo-400/60">
        Talk with the mic button (Ctrl+Space) or type below. The full conversation is in the comms log on the right.
      </p>
    </div>
  );
}
