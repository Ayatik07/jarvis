// POST /api/chat — единственная «дверь», через которую браузер общается с ИИ.
// Ключ API живёт только здесь, на сервере, и никогда не уходит в браузер.

import { getLLM, LLMError } from '@/server/llm';
import type { ChatMessage } from '@/types/assistant';

const MAX_MESSAGES = 10; // история дороже с каждой репликой — берём только хвост
const MAX_CHARS = 2000; // защита от гигантских вставок

/**
 * Проверка входных данных. Всё, что пришло из браузера, — недоверенное:
 * его мог прислать кто угодно и в каком угодно виде.
 * Функция с `value is ChatMessage` — это type guard: после проверки
 * TypeScript знает, что объект действительно ChatMessage.
 */
function isChatMessage(value: unknown): value is ChatMessage {
  if (typeof value !== 'object' || value === null) return false;
  const m = value as Record<string, unknown>;
  return (
    (m.role === 'user' || m.role === 'assistant') &&
    typeof m.content === 'string' &&
    m.content.trim().length > 0 &&
    m.content.length <= MAX_CHARS
  );
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Body must be JSON' }, { status: 400 });
  }

  const messages = (body as { messages?: unknown })?.messages;
  if (!Array.isArray(messages) || messages.length === 0 || !messages.every(isChatMessage)) {
    return Response.json({ error: 'Expected { messages: ChatMessage[] }' }, { status: 400 });
  }

  // Режим ответа: принимаем только известные значения, всё остальное — 'voice'
  const rawMode = (body as { mode?: unknown })?.mode;
  const mode = rawMode === 'knowledge' ? 'knowledge' : 'voice';

  try {
    const text = await getLLM().chat(messages.slice(-MAX_MESSAGES), { mode });
    return Response.json({ text });
  } catch (err) {
    const status = err instanceof LLMError ? err.status : 500;
    const error = err instanceof LLMError ? err.message : 'AI core unreachable';
    return Response.json({ error }, { status });
  }
}
