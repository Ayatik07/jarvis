'use client';
// 'use client' — этот компонент работает в браузере: у него есть состояние
// и обработчики событий. Серверные компоненты так не умеют.

import { useState } from 'react';
import { Send } from 'lucide-react';
import { HudButton, HudPanel } from '@/components/hud';

type Status = 'idle' | 'loading' | 'ok' | 'error';

export function AiLinkTest() {
  const [input, setInput] = useState('Hello, JARVIS. Status report?');
  const [status, setStatus] = useState<Status>('idle');
  const [reply, setReply] = useState('');

  async function send() {
    if (status === 'loading' || !input.trim()) return;
    setStatus('loading');
    setReply('');
    try {
      // Браузер стучится в НАШ сервер (/api/chat), а не в Google напрямую,
      // поэтому ключ никогда не попадает в браузер.
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [{ role: 'user', content: input }] }),
      });
      const data: { text?: string; error?: string } = await res.json();
      if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
      setReply(data.text ?? '');
      setStatus('ok');
    } catch (err) {
      setReply(err instanceof Error ? err.message : 'Unknown error');
      setStatus('error');
    }
  }

  return (
    <HudPanel
      title="AI link test"
      code="/api/chat"
      tone={status === 'error' ? 'alert' : status === 'loading' ? 'amber' : 'holo'}
    >
      <div className="flex gap-3">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && send()}
          aria-label="Message to JARVIS"
          className="min-w-0 flex-1 border border-holo-400/30 bg-void/80 px-3 py-2 font-mono text-sm outline-none transition-colors focus:border-cyan"
        />
        <HudButton variant="primary" icon={Send} onClick={send} disabled={status === 'loading' || !input.trim()}>
          {status === 'loading' ? 'Linking…' : 'Send'}
        </HudButton>
      </div>

      {reply && (
        <p
          className={`mt-5 border-l-2 pl-4 text-sm leading-relaxed ${
            status === 'error' ? 'border-alert text-alert' : 'border-cyan text-ice'
          }`}
        >
          {reply}
        </p>
      )}
    </HudPanel>
  );
}
