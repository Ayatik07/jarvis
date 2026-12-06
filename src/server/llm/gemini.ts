import 'server-only'; // если этот файл случайно импортируют в браузерный код — сборка упадёт
import { GoogleGenAI } from '@google/genai';
import { JARVIS_PERSONA, KNOWLEDGE_PERSONA } from './persona';
import { LLMError, type LLMProvider } from './types';

// Модель вынесена в .env, чтобы её можно было поменять без правки кода
// (Google регулярно выпускает новые версии и выключает старые).
const DEFAULT_MODEL = 'gemini-3.8-flash';

// Клиент создаётся один раз и переиспользуется (лениво — при первом запросе),
// а не заново на каждый вопрос.
let client: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new LLMError('GEMINI_API_KEY is not set in .env.local', 500);
  }
  client ??= new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 15_000, // голосовой ассистент не может «думать» дольше 15 секунд
      // По умолчанию SDK повторяет неудачный запрос до 5 раз с растущими паузами
      // (1с, 2с, 4с, 8с...) — пользователь ждал бы ~25 секунд, прежде чем увидеть ошибку.
      // Для живого диалога лучше быстро сказать «не вышло», чем молчать полминуты.
      retryOptions: { attempts: 1 },
    },
  });
  return client;
}

/**
 * Переводим HTTP-код ошибки Gemini в понятное сообщение.
 * Ключ и внутренние детали наружу не уходят — только причина и что делать.
 */
function explainGeminiError(err: unknown): string {
  const status = typeof err === 'object' && err !== null && 'status' in err ? Number(err.status) : 0;
  switch (status) {
    case 400:
      return 'Gemini rejected the request (400): check GEMINI_MODEL format and the API key.';
    case 403:
      return 'Gemini access denied (403): the API key is invalid or the Gemini API is not enabled for it.';
    case 404:
      return 'Gemini model not found (404): set a different GEMINI_MODEL in .env.local.';
    case 429:
      return 'Gemini free-tier limit reached (429). Wait a minute, or switch GEMINI_MODEL to a Flash-Lite model.';
    case 500:
    case 503:
      return `Gemini servers are overloaded (${status}). Try again in a moment.`;
    default:
      return /timeout|timed out|abort/i.test(String(err) + (err instanceof Error ? err.name : ''))
        ? 'Gemini took too long to answer (timeout). The model may be overloaded — try a Flash-Lite model.'
        : 'Gemini request failed. See the terminal running npm run dev for details.';
  }
}

export const geminiProvider: LLMProvider = {
  name: 'gemini',

  async chat(messages, options) {
    const ai = getClient();
    const knowledge = options?.mode === 'knowledge';

    // У Gemini свои названия ролей: 'model' вместо 'assistant',
    // а текст лежит внутри массива parts. Переводим наш формат в их формат.
    const contents = messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    try {
      const response = await ai.models.generateContent({
        model: process.env.GEMINI_MODEL || DEFAULT_MODEL,
        contents,
        config: {
          systemInstruction: knowledge ? KNOWLEDGE_PERSONA : JARVIS_PERSONA,
          maxOutputTokens: knowledge ? 1200 : 400, // развёрнутому ответу нужно больше места
          temperature: 0.7,
        },
      });

      const text = response.text?.trim();
      if (!text) throw new LLMError('Empty response from Gemini');
      return text;
    } catch (err) {
      if (err instanceof LLMError) throw err;
      // Полную ошибку пишем в консоль сервера (её видишь только ты),
      // а наружу отдаём короткое безопасное сообщение.
      console.error('[gemini]', err);
      throw new LLMError(explainGeminiError(err));
    }
  },
};
