'use client';

import { Activity, BarChart3, BookOpen, CloudSun, ListChecks, MessagesSquare, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import { useAssistantStore } from '@/store/assistantStore';
import { MODULES, type ModuleId } from '@/types/modules';

// Иконки держим здесь, а не в types/modules.ts: типы не должны зависеть от React-библиотек.
const ICONS: Record<ModuleId, LucideIcon> = {
  status: Activity,
  knowledge: BookOpen,
  tasks: ListChecks,
  environment: CloudSun,
  analysis: BarChart3,
  conversation: MessagesSquare,
};

/**
 * Боковое меню модулей. На широком экране — колонка слева,
 * на узком — горизонтальная полоса, которую можно прокручивать.
 * Повторный клик по активному модулю закрывает его.
 */
export function ModuleRail({ className }: { className?: string }) {
  const active = useAssistantStore((s) => s.activeModule);
  const openModule = useAssistantStore((s) => s.openModule);
  const closeModule = useAssistantStore((s) => s.closeModule);

  return (
    <nav aria-label="Modules" className={cn('flex gap-2 overflow-x-auto lg:flex-col lg:overflow-visible', className)}>
      <p className="hidden px-3 pb-2 font-mono text-[10px] tracking-[0.3em] text-holo-400/50 lg:block">MODULES</p>
      {MODULES.map((m) => {
        const Icon = ICONS[m.id];
        const isActive = active === m.id;
        return (
          <button
            key={m.id}
            type="button"
            onClick={() => (isActive ? closeModule() : openModule(m.id))}
            aria-pressed={isActive}
            className={cn(
              'group relative flex shrink-0 items-center gap-3 border-l-2 px-3 py-2.5 text-left transition-colors duration-200',
              isActive
                ? 'border-cyan bg-cyan/10 text-ice'
                : 'border-transparent text-holo-400/70 hover:border-holo-400/40 hover:bg-holo-400/5 hover:text-holo-300',
            )}
          >
            <Icon size={16} strokeWidth={1.5} className={cn(isActive && 'drop-shadow-glow')} />
            <span className="flex flex-col">
              <span className="font-ui text-xs font-semibold tracking-[0.2em] whitespace-nowrap">{m.label}</span>
              <span className="hidden font-mono text-[9px] text-holo-400/50 lg:block">{m.code}</span>
            </span>
          </button>
        );
      })}
    </nav>
  );
}
