import 'server-only';
import { geminiProvider } from './gemini';
import { LLMError, type LLMProvider } from './types';

/**
 * Выбирает «мозг» по переменной LLM_PROVIDER из .env.local.
 * Когда появится ключ OpenAI, добавим сюда case 'openai' —
 * и больше ничего в проекте менять не придётся.
 */
export function getLLM(): LLMProvider {
  const provider = process.env.LLM_PROVIDER ?? 'gemini';

  switch (provider) {
    case 'gemini':
      return geminiProvider;
    // case 'openai':
    //   return openaiProvider;
    default:
      throw new LLMError(`Unknown LLM_PROVIDER "${provider}"`, 500);
  }
}

export { LLMError } from './types';
