import 'server-only'; // если этот файл случайно импортируют в браузерный код — сборка упадёт
import { GoogleGenAI } from '@google/genai';
import { JARVIS_PERSONA } from './persona';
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
  client ??= new GoogleGenAI({ apiKey });
  return client;
}

export const geminiProvider: LLMProvider = {
  name: 'gemini',

  async chat(messages) {
    const ai = getClient();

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
          systemInstruction: JARVIS_PERSONA,
          maxOutputTokens: 400,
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
      throw new LLMError('Gemini request failed');
    }
  },
};
