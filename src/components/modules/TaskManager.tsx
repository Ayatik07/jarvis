'use client';

import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { HudButton } from '@/components/hud';
import { cn } from '@/lib/utils/cn';
import { useTasksStore } from '@/store/tasksStore';

/**
 * Менеджер задач: добавить, отметить выполненной, удалить.
 * Голосом тоже можно: «Add task buy milk» / «Добавь задачу купить молоко».
 */
export function TaskManager() {
  const tasks = useTasksStore((s) => s.tasks);
  const add = useTasksStore((s) => s.add);
  const toggle = useTasksStore((s) => s.toggle);
  const remove = useTasksStore((s) => s.remove);
  const clearDone = useTasksStore((s) => s.clearDone);
  const [text, setText] = useState('');

  const open = tasks.filter((t) => !t.done).length;
  const done = tasks.length - open;

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (add(text)) setText('');
  }

  return (
    <div className="space-y-4">
      <form onSubmit={onSubmit} className="flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="New task…"
          aria-label="New task"
          maxLength={200}
          className="h-9 min-w-0 flex-1 border border-holo-400/30 bg-void/70 px-3 font-mono text-sm text-ice outline-none placeholder:text-holo-400/40 focus:border-cyan"
        />
        <HudButton type="submit" size="sm" variant="primary" icon={Plus} disabled={!text.trim()}>
          Add
        </HudButton>
      </form>

      <div className="flex items-center justify-between font-mono text-[10px] tracking-wider text-holo-400/70">
        <span>
          {open} OPEN · {done} DONE
        </span>
        {done > 0 && (
          <button type="button" onClick={clearDone} className="hover:text-alert">
            CLEAR DONE
          </button>
        )}
      </div>

      {tasks.length === 0 ? (
        <p className="py-6 text-center font-mono text-xs text-holo-400/50">
          No tasks yet. Type one above or say “Add task …”.
        </p>
      ) : (
        <ul className="max-h-72 space-y-1.5 overflow-y-auto pr-1 [scrollbar-width:thin]">
          <AnimatePresence initial={false}>
            {tasks.map((t) => (
              <motion.li
                key={t.id}
                layout
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10, height: 0 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="group flex items-center gap-3 border border-holo-400/15 bg-void/40 px-3 py-2"
              >
                {/* Настоящий чекбокс спрятан визуально, но доступен клавиатуре и программам чтения экрана */}
                <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                  <input type="checkbox" checked={t.done} onChange={() => toggle(t.id)} className="peer sr-only" />
                  <span
                    aria-hidden
                    className={cn(
                      'grid size-4 shrink-0 place-items-center border transition-colors peer-focus-visible:ring-1 peer-focus-visible:ring-ice',
                      t.done ? 'border-cyan bg-cyan/20 text-cyan' : 'border-holo-400/50',
                    )}
                  >
                    {t.done && <Check size={11} strokeWidth={2.5} />}
                  </span>
                  <span className={cn('truncate text-sm', t.done ? 'text-holo-400/50 line-through' : 'text-ice')}>{t.text}</span>
                </label>
                <button
                  type="button"
                  onClick={() => remove(t.id)}
                  aria-label={`Delete task: ${t.text}`}
                  className="text-holo-400/40 opacity-0 transition-opacity group-hover:opacity-100 hover:text-alert focus-visible:opacity-100"
                >
                  <Trash2 size={14} strokeWidth={1.5} />
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
      <p className="font-mono text-[10px] text-holo-400/40">Saved in this browser (localStorage).</p>
    </div>
  );
}
