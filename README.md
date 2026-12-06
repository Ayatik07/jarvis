# J.A.R.V.I.S. — Cinematic AI Assistant Prototype

A voice-controlled AI assistant with a holographic, film-style interface, built with Next.js and TypeScript.
You talk to it, the animated core reacts, and it answers out loud.

![Main screen](docs/screenshots/main-screen.jpg)

> A personal learning project, built phase by phase to learn modern frontend development.
> Fan-inspired and **not affiliated with Marvel or Disney**. The interface is an original design.

## Features

- **Animated AI core.** SVG rings, Canvas particles and a circular waveform. It has five states: idle, listening, processing, speaking and error, and eases smoothly between them.
- **Voice chat.** Speech recognition (Web Speech API) in **English and Russian**, plus spoken replies (SpeechSynthesis).
- **Real microphone visualisation.** While you speak, the waveform is drawn from your actual microphone spectrum (Web Audio API).
- **Instant local commands.** Time, date, system status, dashboard and more are handled without the network.
- **AI answers.** Any other question goes to Google Gemini through a server-side API route. The API key never reaches the browser.
- **Honest telemetry.** Every metric is tagged **LIVE**, **EST** or **SIM**, so real browser data is never confused with simulated data.
- **Weather.** Current conditions and a 5-day forecast from [Open-Meteo](https://open-meteo.com/) (free, no API key).
- **Tasks.** A persistent task list you can manage by voice.
- **Knowledge Center.** Detailed AI answers (a longer "knowledge" mode than the spoken replies), with read-aloud.
- **Data analysis.** A simulated dataset with column chart, statistics (mean, deviation, trend) and table view.
- **Conversation export.** Session statistics and a one-click `.txt` export of the comms log.
- **Text fallback.** It still works in browsers that don't support speech recognition.
- **Accessibility.** Animations respect the system's `prefers-reduced-motion` setting.

| AI core: processing state | System status module |
|---|---|
| ![Processing](docs/screenshots/core-processing.jpg) | ![Status](docs/screenshots/system-status.jpg) |

## Tech stack

| | |
|---|---|
| Framework | [Next.js 16](https://nextjs.org) (App Router, Turbopack) |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS v4 |
| Animation | [Motion](https://motion.dev), Canvas 2D, SVG |
| State | [Zustand](https://zustand.docs.pmnd.rs) |
| AI | Google Gemini (`@google/genai`) |
| Icons | Lucide |

## Getting started

**Requirements:** Node.js 20+ and a free Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey).

```bash
git clone https://github.com/Ayatik07/jarvis.git
cd jarvis
npm install
cp .env.example .env.local      # Windows: copy .env.example .env.local
```

Open `.env.local` and fill in your key:

```env
LLM_PROVIDER=gemini
GEMINI_API_KEY=your-key-here
GEMINI_MODEL=gemini-3.5-flash-lite
```

Then run the dev server:

```bash
npm run dev
```

Open **http://localhost:3000** in **Chrome or Edge**. Voice recognition is not available in Firefox. The component lab lives at **/dev**.

## Voice commands

| English | Русский |
|---|---|
| Hello, JARVIS | Привет, Джарвис |
| What time is it? | Который час? |
| What's the date? | Какое сегодня число? |
| Show system status | Покажи статус системы |
| Open system dashboard | Открой системную панель |
| Tell me about yourself | Расскажи о себе |
| What can you do? | Что ты умеешь? |
| Add task buy milk | Добавь задачу купить молоко |
| What are my tasks? | Какие у меня задачи? |
| What's the weather in Astana? | Какая погода в Астане? |

Anything else is sent to Gemini. Press **Ctrl + Space** or click the mic button to talk, and switch the voice language with **EN / RU** in the top bar.

## How it works

```
voice / text ──► local command? ──yes──► reply
                       │
                       no ──► POST /api/chat ──► Gemini (server only) ──► reply
                                                                          │
                     transcript ◄── speak (SpeechSynthesis) ◄─────────────┘
```

- **State machine.** The assistant is always in exactly one of five states, and only certain transitions are allowed. For example, it cannot start processing while it is still speaking, so it never hears its own voice.
- **One animation loop.** The core runs in a single `requestAnimationFrame` loop that writes to the DOM through refs, so there are zero React re-renders per frame.
- **Secrets stay on the server.** All LLM code lives in `src/server/` behind `import 'server-only'`. If client code imports it by mistake, the build fails.
- **Provider layer.** Gemini sits behind an `LLMProvider` interface (Strategy pattern), so another provider can be added without touching the UI.

## Project structure

```
src/
├─ app/              pages + /api/chat route
├─ components/
│  ├─ core/          animated AI core (rings, particles, waveform)
│  ├─ hud/           design system (panels, buttons, badges)
│  ├─ shell/         main screen layout
│  └─ voice/         transcript, mic button, command input
├─ hooks/            speech recognition, speech synthesis, mic level, controller
├─ lib/              commands, browser info, API client
├─ server/llm/       server-only AI providers
├─ store/            Zustand store
└─ types/            shared TypeScript types
```

## Roadmap

- [x] Phase 0: project scaffold
- [x] Phase 1: HUD design system
- [x] Phase 2: animated AI core
- [x] Phase 3: assistant brain (state machine, commands, AI)
- [x] Phase 4: voice chat
- [x] Phase 5: boot sequence and module navigation
- [x] Phase 6: full system dashboard with live graphs
- [x] Phase 7: modules (tasks, weather, knowledge center, data analysis, conversation)
- [ ] Phase 8: polish, mobile layout, deployment

Each phase is a separate commit, so you can browse the history to see the project grow.

## Author

[@Ayatik07](https://github.com/Ayatik07)
