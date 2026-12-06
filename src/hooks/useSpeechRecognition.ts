'use client';

import { useCallback, useEffect, useRef } from 'react';
import type {
  SpeechRecognitionConstructor,
  SpeechRecognitionErrorCode,
  SpeechRecognitionLike,
  VoiceLang,
  WindowWithSpeech,
} from '@/types/speech';
import { useBrowserSupport } from './useBrowserSupport';

function getRecognitionCtor(): SpeechRecognitionConstructor | undefined {
  const w = window as WindowWithSpeech;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

export interface RecognitionHandlers {
  /** Промежуточный текст, пока человек говорит. */
  onInterim?: (text: string) => void;
  /** Распознавание закончилось. finalText пустой, если ничего не услышали. */
  onEnd?: (finalText: string) => void;
  onError?: (code: SpeechRecognitionErrorCode) => void;
}

/**
 * Распознавание речи (Web Speech API).
 * Работает в Chrome, Edge и Safari. В Chrome звук отправляется на серверы Google,
 * поэтому нужен интернет. В Firefox API нет — тогда supported = false.
 */
export function useSpeechRecognition(handlers: RecognitionHandlers) {
  const supported = useBrowserSupport(() => Boolean(getRecognitionCtor()));
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  // Паттерн «свежие обработчики»: start() создаётся один раз, но всегда
  // вызывает самые новые обработчики из последнего рендера.
  const handlersRef = useRef(handlers);
  useEffect(() => {
    handlersRef.current = handlers;
  });

  const start = useCallback((lang: VoiceLang): boolean => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) return false;

    recRef.current?.abort();
    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = false; // одна фраза — и стоп (как «push to talk»)
    rec.interimResults = true; // присылать текст ещё до конца фразы
    rec.maxAlternatives = 1;

    let finalText = '';

    rec.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) finalText += result[0].transcript;
        else interim += result[0].transcript;
      }
      handlersRef.current.onInterim?.((finalText + interim).trim());
    };
    rec.onerror = (event) => handlersRef.current.onError?.(event.error);
    rec.onend = () => {
      recRef.current = null;
      handlersRef.current.onEnd?.(finalText.trim());
    };

    recRef.current = rec;
    try {
      rec.start();
      return true;
    } catch {
      recRef.current = null;
      return false;
    }
  }, []);

  /** Мягкая остановка: браузер дораспознает сказанное и вызовет onEnd. */
  const stop = useCallback(() => recRef.current?.stop(), []);

  /** Жёсткая отмена без результата. */
  const abort = useCallback(() => {
    const rec = recRef.current;
    if (!rec) return;
    rec.onend = null;
    rec.onresult = null;
    rec.abort();
    recRef.current = null;
  }, []);

  // При уходе со страницы обязательно отключаем микрофон
  useEffect(() => abort, [abort]);

  return { supported, start, stop, abort };
}
