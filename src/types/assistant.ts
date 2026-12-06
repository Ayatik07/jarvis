// ─────────────────────────────────────────────────────────────
// Типы «мозга» JARVIS. Этот файл используют и браузер, и сервер,
// поэтому здесь только типы и константы — без кода, который
// зависит от window или от секретных ключей.
// ─────────────────────────────────────────────────────────────

import type { ModuleId } from './modules';

/** Пять состояний ядра. JARVIS всегда находится ровно в одном из них. */
export type AssistantState = 'idle' | 'listening' | 'processing' | 'speaking' | 'error';

/**
 * Таблица разрешённых переходов (конечный автомат / state machine).
 * Например, из 'speaking' нельзя сразу попасть в 'processing':
 * сначала JARVIS должен договорить (idle) или быть прерван (listening).
 * Именно это защищает от бага, когда микрофон слышит голос самого JARVIS.
 */
export const ASSISTANT_TRANSITIONS: Record<AssistantState, readonly AssistantState[]> = {
  // idle → speaking: JARVIS может заговорить сам (приветствие после загрузки)
  idle: ['listening', 'processing', 'speaking', 'error'],
  listening: ['processing', 'idle', 'error'],
  processing: ['speaking', 'idle', 'error'],
  speaking: ['idle', 'listening', 'error'],
  error: ['idle'],
};

export function canTransition(from: AssistantState, to: AssistantState): boolean {
  return ASSISTANT_TRANSITIONS[from].includes(to);
}

/** Одна реплика в диалоге. 'assistant' — это ответ JARVIS. */
export type ChatRole = 'user' | 'assistant';

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

/**
 * Действия, которые ответ может попросить выполнить интерфейс.
 * Discriminated union: по полю `type` TypeScript сам понимает,
 * какие ещё поля есть у объекта.
 */
export type UIAction =
  | { type: 'open-module'; module: ModuleId }
  | { type: 'close-module' };

/** Что возвращает любой обработчик команды: текст + (необязательно) действия. */
export interface AssistantResponse {
  text: string;
  actions?: UIAction[];
  /** Язык ответа — по нему выбирается голос озвучки. */
  lang?: 'en' | 'ru';
  /** Откуда ответ: локальная команда или ИИ. Показываем в транскрипте. */
  source?: 'local' | 'ai';
}

/** Строка в журнале разговора (транскрипте). */
export interface TranscriptEntry {
  id: string;
  role: ChatRole | 'system';
  text: string;
  /** Время в мс (Date.now()). */
  at: number;
  source?: 'local' | 'ai' | 'voice' | 'text';
  isError?: boolean;
}
