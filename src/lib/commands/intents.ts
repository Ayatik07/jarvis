import type { AssistantResponse } from '@/types/assistant';
import type { ModuleId } from '@/types/modules';
import { readBrowserSnapshot } from '@/lib/system/browserInfo';
import { useTasksStore } from '@/store/tasksStore';
import { getWeather } from '@/lib/api/weather';
import { describeWeather } from '@/lib/weather/codes';
import { getSavedCity, saveCity } from '@/lib/weather/savedPlace';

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
  /** Срабатывает, если ЛЮБОЙ из шаблонов совпал с нормализованным текстом... */
  patterns: RegExp[];
  /** ...или если эта функция вернула true (для более сложных условий). */
  match?: (text: string) => boolean;
  handle: (lang: ReplyLang, text: string) => AssistantResponse | Promise<AssistantResponse>;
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

/** Приветствие после загрузки системы. */
export function welcomeLine(lang: ReplyLang): string {
  return t(
    lang,
    `${timeOfDay(lang)}. All systems are online. How can I help?`,
    `${timeOfDay(lang)}. Все системы в сети. Чем могу помочь?`,
  );
}

// Ключевые слова модулей (англ. + рус.) и как их назвать в ответе
const MODULE_WORDS: Record<ModuleId, { re: RegExp; en: string; ru: string }> = {
  status: { re: /dashboard|diagnostics|status|дашборд|панель|диагностик|статус/, en: 'the system dashboard', ru: 'системную панель' },
  knowledge: { re: /knowledge|знани/, en: 'the knowledge center', ru: 'центр знаний' },
  tasks: { re: /tasks?|to ?do|задач/, en: 'the task manager', ru: 'менеджер задач' },
  environment: { re: /environment|weather|погод|окружени/, en: 'environment monitoring', ru: 'модуль окружения' },
  analysis: { re: /analysis|analytics|data|анализ|данн/, en: 'data analysis', ru: 'анализ данных' },
  conversation: { re: /conversation|chat|диалог|чат|разговор/, en: 'the conversation module', ru: 'модуль диалога' },
};

// (?:...) — группа БЕЗ захвата: нужна для «или», но в результат не попадает.
// Единственная захватывающая группа (.+) — это текст задачи, он будет в m[1].
// (Именованные группы ?<name> красивее, но требуют ES2018, а проект собирается под ES2017.)
const ADD_TASK_EN = /^(?:add|create|new)(?: a)?(?: new)? (?:task|to ?do)(?: to my list)?:? (.+)$/;
const REMIND_EN = /^remind me to (.+)$/;
const ADD_TASK_RU = /^(?:добавь|создай|запиши)(?: новую)? задачу:? (.+)$/;

// «weather in London», «погода в Астане» — город в конце фразы
const WEATHER_CITY_EN = /weather (?:in|for|at) ([a-z .'-]+)$/;
const WEATHER_CITY_RU = /погод[а-я]* (?:в|во) ([а-я -]+)$/;

/** Температура словами — синтезатор речи читает «−12°» по-разному, а «minus 12 degrees» одинаково. */
function sayTemp(v: number, lang: ReplyLang): string {
  const n = Math.round(v);
  return lang === 'ru' ? `${n < 0 ? 'минус ' : ''}${Math.abs(n)} градусов` : `${n < 0 ? 'minus ' : ''}${Math.abs(n)} degrees`;
}

const OPEN_VERB = /^(open|show|launch|display|bring up)( me)? |^(открой|покажи|запусти|выведи|включи) /;

function findModule(text: string): ModuleId | null {
  if (!OPEN_VERB.test(text)) return null;
  const rest = text.replace(OPEN_VERB, '');
  const entry = (Object.keys(MODULE_WORDS) as ModuleId[]).find((id) => MODULE_WORDS[id].re.test(rest));
  return entry ?? null;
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
    // «add task buy milk», «remind me to call mom», «добавь задачу купить молоко»
    id: 'add-task',
    patterns: [ADD_TASK_EN, REMIND_EN, ADD_TASK_RU],
    handle: (lang, text) => {
      const m = text.match(ADD_TASK_EN) ?? text.match(REMIND_EN) ?? text.match(ADD_TASK_RU);
      const body = (m?.[1] ?? '').trim();
      // Zustand-store можно вызвать и вне React-компонента — через getState()
      const task = useTasksStore.getState().add(body.charAt(0).toUpperCase() + body.slice(1));
      if (!task) return { text: t(lang, 'What should the task say?', 'Что записать в задачу?') };
      return {
        text: t(lang, `Added to your tasks: ${task.text}.`, `Добавил задачу: ${task.text}.`),
        actions: [{ type: 'open-module', module: 'tasks' }],
      };
    },
  },
  {
    id: 'list-tasks',
    patterns: [/\b(what are my tasks|list (my )?tasks|my tasks|what'?s on my (list|to ?do))\b/, /(какие (у меня )?задачи|мои задачи|список задач|что (у меня )?по задачам)/],
    handle: (lang) => {
      const open = useTasksStore.getState().tasks.filter((x) => !x.done);
      const action = { type: 'open-module' as const, module: 'tasks' as const };
      if (!open.length) return { text: t(lang, 'Your task list is clear.', 'Список задач пуст.'), actions: [action] };
      const first = open.slice(0, 3).map((x) => x.text).join('; ');
      const more = open.length > 3 ? t(lang, `, and ${open.length - 3} more`, ` и ещё ${open.length - 3}`) : '';
      return {
        text: t(lang, `You have ${open.length} open: ${first}${more}.`, `Открытых задач: ${open.length}. ${first}${more}.`),
        actions: [action],
      };
    },
  },
  {
    // «what's the weather», «weather in London», «какая погода», «погода в Астане»
    id: 'weather',
    patterns: [/\b(weather|how (cold|hot|warm) is it( outside)?)\b/, /(погод|холодно ли|жарко ли)/],
    handle: async (lang, text) => {
      const action = { type: 'open-module' as const, module: 'environment' as const };
      const city = text.match(WEATHER_CITY_EN)?.[1] ?? text.match(WEATHER_CITY_RU)?.[1] ?? getSavedCity();
      if (!city) {
        return {
          text: t(lang, 'Which city? Type it in the environment panel.', 'Какой город? Введите его в панели окружения.'),
          actions: [action],
        };
      }
      try {
        const w = await getWeather({ city, lang });
        saveCity(w.place.name); // модуль Environment откроется сразу с этим городом
        const info = describeWeather(w.current.code);
        const today = w.daily[0];
        return {
          text: t(
            lang,
            `In ${w.place.name} it's ${sayTemp(w.current.temp, 'en')}, ${info.en}. Today's high is ${sayTemp(today.max, 'en')}.`,
            `${w.place.name}: сейчас ${sayTemp(w.current.temp, 'ru')}, ${info.ru}. Днём до ${sayTemp(today.max, 'ru')}.`,
          ),
          actions: [action],
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        return {
          text: t(lang, `I couldn't get the weather. ${msg}`, `Не удалось получить погоду. ${msg}`),
          actions: [action],
        };
      }
    },
  },
  {
    // «открой задачи», «open the weather», «покажи анализ данных»...
    // Стоит ПОСЛЕ system-status, чтобы «show system status» давал голосовой отчёт.
    id: 'open-module',
    patterns: [],
    match: (text) => findModule(text) !== null,
    handle: (lang, text) => {
      const id = findModule(text) as ModuleId;
      return {
        text: t(lang, `Opening ${MODULE_WORDS[id].en}.`, `Открываю ${MODULE_WORDS[id].ru}.`),
        actions: [{ type: 'open-module', module: id }],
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
