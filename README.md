# J.A.R.V.I.S. — прототип ИИ-ассистента

Учебный проект: кинематографичный ИИ-ассистент на Next.js.

## Запуск

```bash
npm install                 # установить зависимости (node_modules)
cp .env.example .env.local  # Windows: copy .env.example .env.local
# открой .env.local и впиши GEMINI_API_KEY
npm run dev                 # http://localhost:3000
```

Связь с ИИ проверяется на странице http://localhost:3000/dev.

## Структура

```
src/
├─ app/            страницы и API-маршруты (App Router)
│  ├─ api/chat/    POST /api/chat — сервер ⇄ Gemini
│  └─ dev/         лаборатория для проверки компонентов
├─ components/     React-компоненты, разложенные по зонам (core, hud, voice ...)
├─ hooks/          свои хуки (голос, метрики, часы)
├─ lib/            логика без UI (команды, системные данные, fetch-обёртки)
├─ server/         код только для сервера (ключи API!) — помечен 'server-only'
├─ store/          глобальное состояние (Zustand)
└─ types/          общие TypeScript-типы
```

## Roadmap

- [x] Phase 0 — каркас проекта
- [x] Phase 1 — дизайн-система
- [ ] Phase 2 — ИИ-ядро
- [ ] Phase 3 — «мозг» ассистента
- [ ] Phase 4 — голос
- [ ] Phase 5 — загрузка и оболочка
- [ ] Phase 6 — системный дашборд
- [ ] Phase 7 — модули
- [ ] Phase 8 — полировка
