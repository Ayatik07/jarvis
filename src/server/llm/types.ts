import type { ChatMessage } from '@/types/assistant';

/**
 * Контракт, который обязан выполнить любой «мозг» (Gemini, OpenAI, ...).
 * Остальной код знает только об этом интерфейсе и не знает,
 * кто именно отвечает. Это паттерн «Стратегия» (Strategy).
 */
/**
 * voice     — короткий ответ для озвучки (1–3 предложения)
 * knowledge — развёрнутый ответ для Центра знаний (читается глазами)
 */
export type ChatMode = 'voice' | 'knowledge';

export interface ChatOptions {
  mode?: ChatMode;
}

export interface LLMProvider {
  readonly name: string;
  chat(messages: ChatMessage[], options?: ChatOptions): Promise<string>;
}

/** Ошибка, которую можно безопасно показать пользователю (без секретов). */
export class LLMError extends Error {
  constructor(
    message: string,
    readonly status: number = 502,
  ) {
    super(message);
    this.name = 'LLMError';
  }
}
