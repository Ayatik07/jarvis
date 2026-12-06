import type { AssistantResponse } from '@/types/assistant';
import { readBrowserSnapshot } from '@/lib/system/browserInfo';

// ─────────────────────────────────────────────────────────────
// Локальные команды (intents). Они срабатывают мгновенно и без интернета.
// Всё, что сюда не подошло, уйдёт в ИИ (Gemini).
//
// Каждый intent — это объект: id, набор регулярных выражений и обработчик.
//
// Ловушка: в JavaScript \b («граница слова») понимает только латиницу.
// Для кириллицы \b не срабатывает никогда, поэтому в русских шаблонах его нет.
// Чтобы добавить команду, достаточно дописать объект в массив INTENTS.
// ─────────────────────────────────────────────────────────────

export type ReplyLang = 'en' | 'ru';

interface Intent {
  id: string;
  /** Срабатывает, если ЛЮБОЙ из шаблонов совпал с нормализованным текстом. */
  patterns: RegExp[];
  handle: (lang: ReplyLang) => AssistantResponse | Promise<AssistantResponse>;
}

/** Небольшой помощник: выбрать фразу по языку. */
const t = (lang: ReplyLang, en: string, ru: string) => (lang === 'ru' ? ru : en);

/** Случайная фраза из нескольких — чтобы JARVIS не звучал как автоответчик. */
const pick = <T,>(items: T[]): T => items[Math.floor(Math.random() * items.length)];

function timeOfDay(lang: ReplyLang): string {
  const h = new Date().getHours();
  if (h < 5) return t(lang, 'Working late, I see', 'Работаем допоздна, вижу');
  if (h < 12) return t(lang, 'Good morning', 'Доброе утро');
  if (h < 18) return t(lang, 'Good afternoon', 'Добрый день');
  return t(lang, 'Good evening', 'Добрый вечер');
}

export const INTENTS: Intent[] = [
  {
    id: 'greeting',
    // Приветствие — только если фраза ЦЕЛИКОМ приветствие (^...$).
    // Иначе «hi jarvis, what time is it» ответил бы «добрый вечер» вместо времени.
    // ( ... \s*)+ — одно или несколько приветствий подряд: «hello hello», «привет привет».
    patterns: [
      /^((hello|hi|hey)( there)?\s*)+$/,
      /^good (morning|afternoon|evening)$/,
      /^((привет|здравствуй(те)?|здарова|хай)\s*)+$/,
      /^добр(ое|ый) (утро|день|вечер)$/,
    ],
    handle: (lang) => ({
      text: pick([
        t(lang, `${timeOfDay(lang)}. All systems are online and at your disposal.`, `${timeOfDay(lang)}. Все системы в сети и в вашем распоряжении.`),
        t(lang, `${timeOfDay(lang)}. What are we working on today?`, `${timeOfDay(lang)}. Над чем сегодня работаем?`),
      ]),
    }),
  },
  {
    id: 'time',
    patterns: [/\bwhat( i|')?s the time\b/, /\bwhat time is it\b/, /(который час|сколько (сейчас )?времени)/],
    handle: (lang) => {
      const time = new Intl.DateTimeFormat(lang === 'ru' ? 'ru-RU' : 'en-US', {
        hour: 'numeric',
        minute: '2-digit',
      }).format(new Date());
      return { text: t(lang, `It's ${time}.`, `Сейчас ${time}.`) };
    },
  },
  {
    id: 'date',
    patterns: [/\bwhat( i|')?s the date\b/, /\bwhat day is (it|today)\b/, /(какое (сегодня )?число|какой сегодня день)/],
    handle: (lang) => {
      const date = new Intl.DateTimeFormat(lang === 'ru' ? 'ru-RU' : 'en-US', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      }).format(new Date());
      return { text: t(lang, `Today is ${date}.`, `Сегодня ${date}.`) };
    },
  },
  {
    id: 'open-dashboard',
    patterns: [/\bopen (the )?(system )?dashboard\b/, /(открой|покажи|запусти) (системн[а-я]* )?(дашборд|панель)/],
    handle: (lang) => ({
      text: t(lang, 'Opening the system dashboard.', 'Открываю системную панель.'),
      actions: [{ type: 'open-module', module: 'status' }],
    }),
  },
  {
    id: 'system-status',
    patterns: [/\b(show )?(the )?system status\b/, /\bstatus report\b/, /(статус|состояние) систем/],
    handle: async (lang) => {
      const s = await readBrowserSnapshot();
      const parts: string[] = [];
      if (s.cores) parts.push(t(lang, `${s.cores} logical cores online`, `ядер в работе: ${s.cores}`));
      parts.push(s.online ? t(lang, 'network connected', 'сеть подключена') : t(lang, 'network offline', 'сеть недоступна'));
      if (s.battery) {
        parts.push(
          t(
            lang,
            `battery at ${s.battery.percent} percent${s.battery.charging ? ' and charging' : ''}`,
            `заряд ${s.battery.percent} процентов${s.battery.charging ? ', идёт зарядка' : ''}`,
          ),
        );
      }
      return {
        text: t(lang, `All systems nominal: ${parts.join(', ')}.`, `Все системы в норме: ${parts.join(', ')}.`),
        actions: [{ type: 'open-module', module: 'status' }],
      };
    },
  },
  {
    id: 'about',
    patterns: [/\b(tell me about yourself|who are you)\b/, /^what are you$/, /(расскажи о себе|кто ты|что ты такое)/],
    handle: (lang) => ({
      text: t(
        lang,
        "I'm J.A.R.V.I.S., the assistant that runs this lab. I keep an eye on the systems, answer questions, and try to stay one step ahead.",
        'Я J.A.R.V.I.S., ассистент этой лаборатории. Слежу за системами, отвечаю на вопросы и стараюсь быть на шаг впереди.',
      ),
    }),
  },
  {
    id: 'capabilities',
    patterns: [/\b(what can you do|your capabilities)\b/, /^help$/, /(что ты умеешь|что ты можешь)/, /^помощь$/],
    handle: (lang) => ({
      text: t(
        lang,
        'I can tell you the time and date, report system status, open the dashboard, and answer just about any question you put to me.',
        'Могу подсказать время и дату, доложить о состоянии систем, открыть панель и ответить почти на любой вопрос.',
      ),
    }),
  },
  {
    id: 'close',
    patterns: [/\b(close|hide) (the )?(dashboard|panel|module)\b/, /(закрой|скрой|убери) (дашборд|панель|модуль)/],
    handle: (lang) => ({
      text: t(lang, 'Done.', 'Готово.'),
      actions: [{ type: 'close-module' }],
    }),
  },
];
