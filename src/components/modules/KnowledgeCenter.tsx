'use client';

import { useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Search, Square, Volume2 } from 'lucide-react';
import { HudButton } from '@/components/hud';
import { useSpeechSynthesis } from '@/hooks/useSpeechSynthesis';
import { askAI } from '@/lib/api/chat';
import { detectLang } from '@/lib/commands/parser';

interface Entry {
  id: number;
  question: string;
  answer?: string;
  error?: string;
}

const MAX_ENTRIES = 5;

/**
 * Центр знаний: вопрос → развёрнутый ответ ИИ (режим 'knowledge').
 * В отличие от голосового JARVIS, здесь ответ читают глазами,
 * поэтому он длиннее. Озвучить можно кнопкой «Read».
 */
export function KnowledgeCenter() {
  const [question, setQuestion] = useState('');
  const [entries, setEntries] = useState<Entry[]>([]);
  const [busy, setBusy] = useState(false);
  const [speakingId, setSpeakingId] = useState<number | null>(null);
  const nextId = useRef(0);
  const tts = useSpeechSynthesis();

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const q = question.trim();
    if (!q || busy) return;
    const id = nextId.current++;
    setEntries((list) => [{ id, question: q }, ...list].slice(0, MAX_ENTRIES));
    setQuestion('');
    setBusy(true);
    try {
      const answer = await askAI([{ role: 'user', content: q }], undefined, 'knowledge');
      setEntries((list) => list.map((x) => (x.id === id ? { ...x, answer } : x)));
    } catch (err) {
      const error = err instanceof Error ? err.message : 'Request failed';
      setEntries((list) => list.map((x) => (x.id === id ? { ...x, error } : x)));
    } finally {
      setBusy(false); // finally выполняется и при успехе, и при ошибке
    }
  }

  async function read(entry: Entry) {
    if (!entry.answer) return;
    if (speakingId === entry.id) {
      tts.cancel();
      setSpeakingId(null);
      return;
    }
    setSpeakingId(entry.id);
    await tts.speak(entry.answer, detectLang(entry.answer));
    setSpeakingId((cur) => (cur === entry.id ? null : cur));
  }

  return (
    <div className="space-y-4">
      <form onSubmit={onSubmit} className="flex gap-2">
        <input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask anything — e.g. How does a transistor work?"
          aria-label="Question"
          maxLength={500}
          className="h-9 min-w-0 flex-1 border border-holo-400/30 bg-void/70 px-3 font-mono text-sm text-ice outline-none placeholder:text-holo-400/40 focus:border-cyan"
        />
        <HudButton type="submit" size="sm" variant="primary" icon={Search} disabled={!question.trim() || busy}>
          {busy ? 'Querying…' : 'Query'}
        </HudButton>
      </form>

      {entries.length === 0 && (
        <p className="py-6 text-center font-mono text-xs text-holo-400/50">
          The Knowledge Center gives longer, detailed answers than voice replies.
        </p>
      )}

      <ul className="max-h-[55vh] space-y-4 overflow-y-auto pr-1 [scrollbar-width:thin]">
        <AnimatePresence initial={false}>
          {entries.map((e) => (
            <motion.li
              key={e.id}
              layout
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="border border-holo-400/15 bg-void/40 p-4"
            >
              <p className="font-mono text-xs text-holo-300">&gt; {e.question}</p>
              {!e.answer && !e.error && <p className="mt-3 animate-pulse font-mono text-xs text-amber">Retrieving…</p>}
              {e.error && <p className="mt-3 text-sm text-alert">{e.error}</p>}
              {e.answer && (
                <>
                  {/* whitespace-pre-line сохраняет переносы строк из ответа (абзацы) */}
                  <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-ice">{e.answer}</p>
                  {tts.supported && (
                    <button
                      type="button"
                      onClick={() => void read(e)}
                      className="mt-3 flex items-center gap-1.5 font-mono text-[10px] tracking-widest text-holo-400/70 hover:text-cyan"
                    >
                      {speakingId === e.id ? <Square size={11} /> : <Volume2 size={12} />}
                      {speakingId === e.id ? 'STOP' : 'READ ALOUD'}
                    </button>
                  )}
                </>
              )}
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}
