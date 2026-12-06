import type { ChatMessage } from '@/types/assistant';

// Обёртка над fetch('/api/chat'). UI-компоненты не знают про URL и формат ответа —
// они просто вызывают askAI(). Если формат API поменяется, правим только этот файл.

export async function askAI(
  messages: ChatMessage[],
  signal?: AbortSignal,
  mode: 'voice' | 'knowledge' = 'voice',
): Promise<string> {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages, mode }),
    signal, // позволяет отменить запрос (например, если пользователь перебил)
  });

  let data: { text?: string; error?: string } = {};
  try {
    data = await res.json();
  } catch {
    // сервер ответил не JSON — обработаем ниже как ошибку
  }

  if (!res.ok || !data.text) {
    throw new Error(data.error ?? `AI core unreachable (HTTP ${res.status})`);
  }
  return data.text;
}
