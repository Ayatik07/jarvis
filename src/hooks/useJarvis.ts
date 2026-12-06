'use client';

import { useCallback, useEffect, useRef } from 'react';
import { askAI } from '@/lib/api/chat';
import { detectLang, matchLocalCommand } from '@/lib/commands/parser';
import { useAssistantStore } from '@/store/assistantStore';
import type { AssistantResponse, ChatMessage, UIAction } from '@/types/assistant';
import type { SpeechRecognitionErrorCode } from '@/types/speech';
import { useMicLevel } from './useMicLevel';
import { useSpeechRecognition } from './useSpeechRecognition';
import { useSpeechSynthesis } from './useSpeechSynthesis';

// ─────────────────────────────────────────────────────────────
// «Дирижёр» JARVIS. Весь путь одной реплики:
//
//   голос/текст → [processing] → локальная команда ИЛИ Gemini
//              → ответ в транскрипт → [speaking] → озвучка → [idle]
//
// Состояние живёт в Zustand, поэтому любой компонент (ядро, подпись,
// транскрипт) видит одно и то же и реагирует сам.
// ─────────────────────────────────────────────────────────────

const ERROR_RECOVERY_MS = 2600;
const MIN_THINK_MS = 450; // локальные команды мгновенные — даём ядру «подумать» для эффекта

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const store = () => useAssistantStore.getState(); // читать актуальное состояние вне рендера

const RECOGNITION_ERRORS: Partial<Record<SpeechRecognitionErrorCode, string>> = {
  'not-allowed': 'Microphone access denied. Allow the microphone in the browser address bar.',
  'service-not-allowed': 'Speech recognition is blocked in this browser. Try Chrome or Edge.',
  'audio-capture': 'No microphone detected.',
  network: 'Speech service unreachable. Voice recognition needs internet and Chrome or Edge.',
  'language-not-supported': 'This language is not supported by the speech service.',
};

/** Последние реплики разговора в формате для ИИ (без системных сообщений). */
function chatHistory(limit = 10): ChatMessage[] {
  return store()
    .transcript.filter((e) => (e.role === 'user' || e.role === 'assistant') && !e.isError)
    .slice(-limit)
    .map((e) => ({ role: e.role as ChatMessage['role'], content: e.text }));
}

export function useJarvis() {
  const tts = useSpeechSynthesis();
  const state = useAssistantStore((s) => s.state);
  const lang = useAssistantStore((s) => s.lang);
  const abortRef = useRef<AbortController | null>(null);
  const recoveryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Пока слушаем — меряем настоящую громкость микрофона для волны
  useMicLevel(state === 'listening');

  useEffect(
    () => () => {
      abortRef.current?.abort();
      if (recoveryTimer.current) clearTimeout(recoveryTimer.current);
    },
    [],
  );

  /** Ошибка: красное ядро, сообщение в журнал, через пару секунд — снова idle. */
  const fail = useCallback((message: string) => {
    const s = store();
    s.addEntry({ role: 'system', text: message, isError: true });
    s.setInterim('');
    s.transition('error');
    if (recoveryTimer.current) clearTimeout(recoveryTimer.current);
    recoveryTimer.current = setTimeout(() => {
      if (store().state === 'error') store().transition('idle');
    }, ERROR_RECOVERY_MS);
  }, []);

  const runAction = useCallback((action: UIAction) => {
    if (action.type === 'open-module') store().openModule(action.module);
    if (action.type === 'close-module') store().closeModule();
  }, []);

  /** Показать и произнести ответ. */
  const respond = useCallback(
    async (res: AssistantResponse) => {
      const s = store();
      s.addEntry({ role: 'assistant', text: res.text, source: res.source });
      res.actions?.forEach(runAction);

      if (tts.supported && s.transition('speaking')) {
        await tts.speak(res.text, res.lang ?? detectLang(res.text));
        // Если за время речи нас перебили (state уже другой) — ничего не трогаем
        if (store().state === 'speaking') store().transition('idle');
      } else {
        store().transition('idle');
      }
    },
    [runAction, tts],
  );

  /** Главная функция: обработать фразу пользователя. */
  const submit = useCallback(
    async (raw: string, via: 'voice' | 'text') => {
      const text = raw.trim();
      if (!text) return;

      const s = store();
      if (s.state === 'processing') return; // уже думаем над прошлым вопросом
      if (s.state === 'speaking') {
        tts.cancel(); // перебили JARVIS — он замолкает
        s.transition('idle');
      }
      if (s.state === 'error') s.transition('idle');

      s.addEntry({ role: 'user', text, source: via });
      s.setInterim('');
      if (!store().transition('processing')) return;

      try {
        const [local] = await Promise.all([matchLocalCommand(text), sleep(MIN_THINK_MS)]);
        if (local) return await respond(local);

        abortRef.current = new AbortController();
        const reply = await askAI(chatHistory(), abortRef.current.signal);
        await respond({ text: reply, lang: detectLang(reply), source: 'ai' });
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        fail(err instanceof Error ? err.message : 'Unknown error');
      }
    },
    [fail, respond, tts],
  );

  const recognition = useSpeechRecognition({
    onInterim: (t) => store().setInterim(t),
    onEnd: (finalText) => {
      if (finalText) {
        void submit(finalText, 'voice');
      } else if (store().state === 'listening') {
        store().setInterim('');
        store().transition('idle'); // ничего не сказали — тихо возвращаемся
      }
    },
    onError: (code) => {
      if (code === 'no-speech' || code === 'aborted') return; // не ошибка, onEnd вернёт в idle
      fail(RECOGNITION_ERRORS[code] ?? `Speech recognition error: ${code}`);
    },
  });

  const startListening = useCallback(() => {
    const s = store();
    if (s.state === 'speaking') tts.cancel(); // можно перебить JARVIS голосом
    if (s.state === 'processing') return;
    if (s.state === 'error') s.transition('idle');
    if (!store().transition('listening')) return;
    s.setInterim('');
    if (!recognition.start(store().lang)) fail('Could not start speech recognition.');
  }, [fail, recognition, tts]);

  const stopListening = useCallback(() => recognition.stop(), [recognition]);

  const toggleListening = useCallback(() => {
    if (store().state === 'listening') stopListening();
    else startListening();
  }, [startListening, stopListening]);

  /** JARVIS говорит сам, без вопроса пользователя (например, приветствие после загрузки). */
  const announce = useCallback(
    (text: string, replyLang: 'en' | 'ru') => respond({ text, lang: replyLang, source: 'local' }),
    [respond],
  );

  return {
    state,
    lang,
    announce,
    voiceInput: recognition.supported,
    voiceOutput: tts.supported,
    submit,
    toggleListening,
    stopSpeaking: () => {
      tts.cancel();
      if (store().state === 'speaking') store().transition('idle');
    },
  };
}

export type JarvisController = ReturnType<typeof useJarvis>;
