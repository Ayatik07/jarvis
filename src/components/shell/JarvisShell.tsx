'use client';

import { useEffect } from 'react';
import { AICore } from '@/components/core/AICore';
import { CommandDeck } from '@/components/voice/CommandDeck';
import { Transcript } from '@/components/voice/Transcript';
import { useJarvis } from '@/hooks/useJarvis';
import { useAssistantStore } from '@/store/assistantStore';
import { ModuleOverlay } from './ModuleOverlay';
import { StateLabel } from './StateLabel';
import { TopBar } from './TopBar';

/**
 * Главный экран. В Phase 5 сюда добавится загрузочная анимация
 * и боковое меню модулей; сейчас — ядро, журнал и панель команд.
 */
export function JarvisShell() {
  const jarvis = useJarvis();

  // Восстанавливаем сохранённый язык из localStorage уже после загрузки (см. skipHydration в store)
  useEffect(() => {
    void useAssistantStore.persist.rehydrate();
  }, []);

  return (
    <div className="grid h-dvh grid-rows-[auto_1fr_auto] overflow-hidden">
      <TopBar />

      <main className="grid min-h-0 gap-6 overflow-y-auto px-5 py-6 sm:px-8 lg:grid-cols-[1fr_380px] lg:overflow-hidden">
        {/* Центрируем по вертикали только на широких экранах. На узких justify-center
            выталкивал бы верх ядра за край, куда нельзя прокрутить — классическая ловушка flexbox. */}
        <section className="relative flex flex-col items-center lg:min-h-0 lg:justify-center">
          {/* Размер ядра: не больше 70% высоты экрана, 90% ширины и 560px */}
          <div className="relative w-[min(66vh,88vw,560px)]">
            <AICore state={jarvis.state} />
          </div>
          <StateLabel />
          <ModuleOverlay />
        </section>

        <Transcript className="h-[50vh] lg:h-full" />
      </main>

      <CommandDeck jarvis={jarvis} />
    </div>
  );
}
