'use client';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { canTransition, type AssistantState, type TranscriptEntry } from '@/types/assistant';
import type { ModuleId } from '@/types/modules';
import type { VoiceLang } from '@/types/speech';

// ─────────────────────────────────────────────────────────────
// Глобальное состояние JARVIS на Zustand.
//
// create() возвращает хук. Любой компонент может написать
//   const state = useAssistantStore((s) => s.state);
// и будет перерисовываться ТОЛЬКО когда меняется s.state, а не любое поле.
// Функция (s) => s.state называется селектором.
// ─────────────────────────────────────────────────────────────

interface AssistantStore {
  state: AssistantState;
  transcript: TranscriptEntry[];
  /** Промежуточный текст распознавания («пока говоришь»). */
  interim: string;
  lang: VoiceLang;
  activeModule: ModuleId | null;

  /** Переход по правилам state machine. Возвращает false, если переход запрещён. */
  transition: (to: AssistantState) => boolean;
  /** Принудительно задать состояние (только для отладки на /dev). */
  forceState: (to: AssistantState) => void;
  addEntry: (entry: Omit<TranscriptEntry, 'id' | 'at'>) => void;
  setInterim: (text: string) => void;
  setLang: (lang: VoiceLang) => void;
  openModule: (id: ModuleId) => void;
  closeModule: () => void;
  clearTranscript: () => void;
}

let nextId = 0;
const MAX_ENTRIES = 100; // журнал не должен расти бесконечно

export const useAssistantStore = create<AssistantStore>()(
  persist(
    (set, get) => ({
      state: 'idle',
      transcript: [],
      interim: '',
      lang: 'en-US',
      activeModule: null,

      transition: (to) => {
        const from = get().state;
        if (from === to) return true;
        if (!canTransition(from, to)) {
          // Не падаем, а предупреждаем в консоли: так баги в логике видны сразу
          console.warn(`[jarvis] blocked transition ${from} → ${to}`);
          return false;
        }
        set({ state: to });
        return true;
      },

      forceState: (to) => set({ state: to }),

      addEntry: (entry) =>
        set((s) => ({
          transcript: [...s.transcript, { ...entry, id: `e${nextId++}`, at: Date.now() }].slice(-MAX_ENTRIES),
        })),

      setInterim: (interim) => set({ interim }),
      setLang: (lang) => set({ lang }),
      openModule: (activeModule) => set({ activeModule }),
      closeModule: () => set({ activeModule: null }),
      clearTranscript: () => set({ transcript: [] }),
    }),
    {
      // persist сохраняет часть состояния в localStorage — язык переживёт перезагрузку.
      name: 'jarvis-settings',
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ lang: s.lang }), // сохраняем ТОЛЬКО язык
      // Сервер не знает, что лежит в localStorage. Если восстановить язык сразу,
      // HTML с сервера и первый рендер в браузере не совпадут (hydration mismatch).
      // Поэтому восстанавливаем вручную, уже после загрузки страницы (см. JarvisShell).
      skipHydration: true,
    },
  ),
);
