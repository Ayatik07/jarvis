'use client';
// 'use client' — этот компонент работает в браузере: у него есть состояние
// и обработчики кликов. Серверные компоненты так не умеют.

import { useState } from 'react';

type Status = 'idle' | 'loading' | 'ok' | 'error';

export function AiLinkTest() {
  const [input, setInput] = useState('Hello, JARVIS. Status report?');
  const [status, setStatus] = useState<Status>('idle');
  const [reply, setReply] = useState('');

  async function send() {
    setStatus('loading');
    setReply('');
    try {
      // Браузер стучится в НАШ сервер (/api/chat), а не в Google напрямую —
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
    <section className="mt-10 border border-holo-400/30 bg-deep/60 p-6">
      <h2 className="font-ui text-sm tracking-[0.3em] text-holo-300">AI LINK TEST · /api/chat</h2>

      <div className="mt-4 flex gap-3">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && status !== 'loading' && send()}
          className="flex-1 border border-holo-400/30 bg-void px-3 py-2 font-mono text-sm outline-none focus:border-cyan"
        />
        <button
          onClick={send}
          disabled={status === 'loading' || !input.trim()}
          className="border border-cyan/60 px-4 font-ui text-sm tracking-[0.25em] text-cyan transition-opacity disabled:opacity-40"
        >
          {status === 'loading' ? 'LINKING…' : 'SEND'}
        </button>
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
    </section>
  );
}
