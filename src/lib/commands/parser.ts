import type { AssistantResponse } from '@/types/assistant';
import { INTENTS, type ReplyLang } from './intents';

/** Есть кириллица — отвечаем по-русски, иначе по-английски. */
export function detectLang(text: string): ReplyLang {
  return /[а-яё]/i.test(text) ? 'ru' : 'en';
}

/**
 * Приводим фразу к единому виду, чтобы шаблонам было проще:
 * «Hello, JARVIS!» → «hello»,  «Джарвис, который час?» → «который час».
 */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[.,!?;:"«»()]/g, ' ') // убираем знаки препинания
    .replace(/\b(j\.?a\.?r\.?v\.?i\.?s\.?|jarvis)\b/g, ' ') // убираем обращение
    .replace(/(^|\s)джарвис\w*/g, ' ') // \b не работает с кириллицей в JS, поэтому так
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Ищет подходящую локальную команду.
 * Возвращает ответ или null — тогда вопрос уйдёт в ИИ.
 */
export async function matchLocalCommand(raw: string): Promise<AssistantResponse | null> {
  const lang = detectLang(raw);
  const text = normalize(raw);

  // Просто «Джарвис?» или «JARVIS» без вопроса — считаем приветствием
  const intent =
    text === ''
      ? INTENTS.find((i) => i.id === 'greeting')
      : INTENTS.find((i) => i.patterns.some((p) => p.test(text)) || i.match?.(text));

  if (!intent) return null;
  const response = await intent.handle(lang, text);
  return { ...response, lang, source: 'local' };
}
