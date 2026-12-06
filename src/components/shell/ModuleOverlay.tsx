'use client';

import type { ComponentType } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { HudPanel } from '@/components/hud';
import { ConversationModule } from '@/components/modules/ConversationModule';
import { DataAnalysis } from '@/components/modules/DataAnalysis';
import { Environment } from '@/components/modules/Environment';
import { KnowledgeCenter } from '@/components/modules/KnowledgeCenter';
import { SystemDashboard } from '@/components/modules/SystemDashboard';
import { TaskManager } from '@/components/modules/TaskManager';
import { cn } from '@/lib/utils/cn';
import { useAssistantStore } from '@/store/assistantStore';
import { MODULES, type ModuleId } from '@/types/modules';

// Таблица «модуль → компонент и ширина панели» вместо цепочки if/else.
// Record<ModuleId, ...>: если добавить новый модуль в types/modules.ts,
// TypeScript потребует описать его и здесь.
const MODULE_VIEW: Record<ModuleId, { Component: ComponentType; width: string }> = {
  status: { Component: SystemDashboard, width: 'w-[min(98%,860px)]' },
  knowledge: { Component: KnowledgeCenter, width: 'w-[min(96%,640px)]' },
  tasks: { Component: TaskManager, width: 'w-[min(92%,460px)]' },
  environment: { Component: Environment, width: 'w-[min(92%,500px)]' },
  analysis: { Component: DataAnalysis, width: 'w-[min(98%,760px)]' },
  conversation: { Component: ConversationModule, width: 'w-[min(92%,460px)]' },
};

/**
 * Панель модуля, «материализующаяся» поверх ядра.
 *
 * AnimatePresence mode="wait": при переключении модулей старая панель
 * сначала полностью уходит, и только потом появляется новая. Без "wait"
 * они бы наложились друг на друга.
 */
export function ModuleOverlay() {
  const active = useAssistantStore((s) => s.activeModule);
  const close = useAssistantStore((s) => s.closeModule);
  const meta = MODULES.find((m) => m.id === active);
  const view = meta ? MODULE_VIEW[meta.id] : null;

  return (
    <AnimatePresence mode="wait">
      {meta && view && (
        <motion.div
          key={meta.id}
          initial={{ opacity: 0, scale: 0.92, filter: 'blur(10px) brightness(2)', clipPath: 'inset(0 0 100% 0)' }}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px) brightness(1)', clipPath: 'inset(0 0 0% 0)' }}
          exit={{ opacity: 0, scale: 0.96, filter: 'blur(8px) brightness(1.5)', clipPath: 'inset(100% 0 0 0)' }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          // Длинное содержимое прокручивается внутри панели
          className={cn(
            'absolute top-1/2 left-1/2 z-20 max-h-full -translate-x-1/2 -translate-y-1/2 overflow-y-auto [scrollbar-width:thin]',
            view.width,
          )}
        >
          {/* Линия сканера пробегает сверху вниз при появлении панели */}
          <motion.span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 z-10 h-px bg-cyan shadow-[0_0_12px_2px_rgb(34_228_240/0.7)]"
            initial={{ top: '0%', opacity: 1 }}
            animate={{ top: '100%', opacity: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          />
          <HudPanel
            title={meta.label}
            code={meta.code}
            headerRight={
              <button type="button" onClick={close} aria-label="Close module" className="text-holo-400/60 hover:text-ice">
                <X size={16} strokeWidth={1.5} />
              </button>
            }
          >
            <view.Component />
          </HudPanel>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
