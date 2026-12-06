'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BootSequence } from '@/components/boot/BootSequence';
import { InitiateGate } from '@/components/boot/InitiateGate';
import { AICore } from '@/components/core/AICore';
import { CommandDeck } from '@/components/voice/CommandDeck';
import { Transcript } from '@/components/voice/Transcript';
import { useJarvis } from '@/hooks/useJarvis';
import { welcomeLine } from '@/lib/commands/intents';
import { useAssistantStore } from '@/store/assistantStore';
import { useTasksStore } from '@/store/tasksStore';
import { ModuleOverlay } from './ModuleOverlay';
import { ModuleRail } from './ModuleRail';
import { StateLabel } from './StateLabel';
import { TopBar } from './TopBar';

/**
 * Три фазы запуска:
 *   gate    — экран с кнопкой INITIATE (интерфейс за ним приглушён)
 *   booting — загрузочный журнал и «SYSTEM INITIALIZED»
 *   ready   — интерфейс «включается», JARVIS здоровается голосом
 */
type BootPhase = 'gate' | 'booting' | 'ready';

const SESSION_KEY = 'jarvis-booted';
const EASE = [0.16, 1, 0.3, 1] as const;

export function JarvisShell() {
  const jarvis = useJarvis();
  const { announce } = jarvis;
  const [phase, setPhase] = useState<BootPhase>('gate');
  const [fastBoot, setFastBoot] = useState(false);
  const ready = phase === 'ready';

  // Восстанавливаем сохранённые язык и задачи из localStorage уже после загрузки (см. skipHydration в store)
  useEffect(() => {
    void useAssistantStore.persist.rehydrate();
    void useTasksStore.persist.rehydrate();
  }, []);

  const initiate = () => {
    // Уже загружались в этой вкладке? Тогда короткая версия загрузки.
    // sessionStorage живёт, пока открыта вкладка (в отличие от localStorage).
    try {
      setFastBoot(sessionStorage.getItem(SESSION_KEY) === '1');
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // приватный режим может запрещать storage — просто полная загрузка
    }
    setPhase('booting');
  };

  // announce меняется при каждом рендере. Храним свежую версию в ref,
  // чтобы finishBoot оставался одной и той же функцией.
  const announceRef = useRef(announce);
  useEffect(() => {
    announceRef.current = announce;
  });

  // Флаг «уже загрузились»: SKIP и таймер могут вызвать finishBoot оба
  const bootedRef = useRef(false);

  // useCallback без зависимостей: BootSequence получает СТАБИЛЬНУЮ функцию,
  // поэтому его таймеры не перезапускаются при каждом рендере оболочки.
  // Важно: побочные эффекты (таймер приветствия) — здесь, а НЕ внутри setPhase(...):
  // в режиме разработки React специально вызывает функции-обновления дважды,
  // и JARVIS поздоровался бы два раза.
  const finishBoot = useCallback(() => {
    if (bootedRef.current) return;
    bootedRef.current = true;
    setPhase('ready');
    const lang = useAssistantStore.getState().lang === 'ru-RU' ? 'ru' : 'en';
    // Небольшая пауза, чтобы голос прозвучал, когда ядро уже «включилось»
    setTimeout(() => void announceRef.current(welcomeLine(lang), lang), 700);
  }, []);

  // Анимация «включения»: пока не готово, всё приглушено и размыто
  const dim = { opacity: 0.12, filter: 'blur(4px)' };
  const lit = { opacity: 1, filter: 'blur(0px)' };

  return (
    <div className="grid h-dvh grid-rows-[auto_1fr_auto] overflow-hidden">
      <motion.div initial={dim} animate={ready ? lit : dim} transition={{ duration: 0.8, ease: EASE, delay: 0.5 }}>
        <TopBar />
      </motion.div>

      <main className="grid min-h-0 gap-6 overflow-y-auto px-5 py-6 sm:px-8 lg:grid-cols-[210px_1fr_360px] lg:overflow-hidden">
        <motion.div initial={dim} animate={ready ? lit : dim} transition={{ duration: 0.8, ease: EASE, delay: 0.7 }}>
          <ModuleRail />
        </motion.div>

        {/* Центрируем по вертикали только на широких экранах. На узких justify-center
            выталкивал бы верх ядра за край, куда нельзя прокрутить — классическая ловушка flexbox. */}
        <section className="relative flex flex-col items-center lg:min-h-0 lg:justify-center">
          {/* Ядро «включается»: из маленького тусклого — в полный размер */}
          <motion.div
            className="relative w-[min(62vh,88vw,540px)]"
            initial={{ scale: 0.7, opacity: 0.25, filter: 'blur(6px) brightness(0.6)' }}
            animate={
              ready
                ? { scale: 1, opacity: 1, filter: 'blur(0px) brightness(1)' }
                : { scale: 0.7, opacity: 0.25, filter: 'blur(6px) brightness(0.6)' }
            }
            transition={{ duration: 1.2, ease: EASE }}
          >
            <AICore state={jarvis.state} />
          </motion.div>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: ready ? 1 : 0 }} transition={{ delay: 0.9 }}>
            <StateLabel />
          </motion.div>
          <ModuleOverlay />
        </section>

        <motion.div
          className="min-h-0"
          initial={{ ...dim, x: 24 }}
          animate={ready ? { ...lit, x: 0 } : { ...dim, x: 24 }}
          transition={{ duration: 0.8, ease: EASE, delay: 0.6 }}
        >
          <Transcript className="h-[50vh] lg:h-full" />
        </motion.div>
      </main>

      <motion.div
        initial={{ ...dim, y: 24 }}
        animate={ready ? { ...lit, y: 0 } : { ...dim, y: 24 }}
        transition={{ duration: 0.8, ease: EASE, delay: 0.8 }}
        // inert: пока идёт загрузка, панель нельзя нажать или сфокусировать клавиатурой
        inert={!ready}
      >
        <CommandDeck jarvis={jarvis} />
      </motion.div>

      <AnimatePresence>
        {phase === 'gate' && <InitiateGate onInitiate={initiate} />}
        {phase === 'booting' && <BootSequence fast={fastBoot} onComplete={finishBoot} />}
      </AnimatePresence>
    </div>
  );
}
