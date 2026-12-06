'use client';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export interface Task {
  id: string;
  text: string;
  done: boolean;
  createdAt: number;
}

interface TasksStore {
  tasks: Task[];
  add: (text: string) => Task | null;
  toggle: (id: string) => void;
  remove: (id: string) => void;
  clearDone: () => void;
}

const MAX_LENGTH = 200;

/**
 * Задачи хранятся в localStorage через persist — переживают перезагрузку страницы.
 * Этот store можно использовать и вне React: useTasksStore.getState().add('...')
 * — так голосовые команды добавляют задачи, не будучи компонентами.
 */
export const useTasksStore = create<TasksStore>()(
  persist(
    (set) => ({
      tasks: [],

      add: (raw) => {
        const text = raw.trim().slice(0, MAX_LENGTH);
        if (!text) return null;
        // crypto.randomUUID() — встроенный в браузер генератор уникальных id
        const task: Task = { id: crypto.randomUUID(), text, done: false, createdAt: Date.now() };
        set((s) => ({ tasks: [task, ...s.tasks] }));
        return task;
      },

      toggle: (id) => set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) })),
      remove: (id) => set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),
      clearDone: () => set((s) => ({ tasks: s.tasks.filter((t) => !t.done) })),
    }),
    {
      name: 'jarvis-tasks',
      storage: createJSONStorage(() => localStorage),
      skipHydration: true, // восстанавливаем после загрузки страницы (см. JarvisShell), как и язык
    },
  ),
);
