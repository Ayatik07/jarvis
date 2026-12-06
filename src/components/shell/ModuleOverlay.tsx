'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { HudPanel, MetricReadout } from '@/components/hud';
import { useNow } from '@/hooks/useNow';
import { readBrowserSnapshot, type BrowserSnapshot } from '@/lib/system/browserInfo';
import { useAssistantStore } from '@/store/assistantStore';
import { MODULES } from '@/types/modules';
import type { Metric } from '@/types/metrics';

/** Мини-версия системной панели. Полный дашборд с графиками — в Phase 6. */
function StatusModuleBody() {
  const now = useNow();
  const [snap, setSnap] = useState<BrowserSnapshot | null>(null);
  const [load, setLoad] = useState(32);

  useEffect(() => {
    let alive = true;
    const refresh = () => readBrowserSnapshot().then((s) => alive && setSnap(s));
    refresh();
    // Симуляция «загрузки ядра»: случайное блуждание (честно помечено как SIM)
    const id = setInterval(() => {
      setLoad((l) => Math.max(8, Math.min(92, l + (Math.random() - 0.5) * 12)));
      refresh();
    }, 1500);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  const metrics: Metric<string | number>[] = [
    { label: 'Local time', value: now ? new Date(now).toLocaleTimeString('en-GB') : '--:--:--', source: 'live' },
    { label: 'CPU threads', value: snap?.cores ?? '—', source: 'live' },
    { label: 'Memory', value: snap?.memoryGb ?? '—', unit: snap?.memoryGb ? 'GB' : undefined, source: 'estimated' },
    { label: 'Network', value: snap ? (snap.online ? 'ONLINE' : 'OFFLINE') : '—', source: 'live' },
    {
      label: 'Battery',
      value: snap?.battery ? snap.battery.percent : 'N/A',
      unit: snap?.battery ? (snap.battery.charging ? '% ⚡' : '%') : undefined,
      source: 'live',
    },
    { label: 'Core load', value: load.toFixed(1), unit: '%', source: 'simulated' },
  ];

  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-5">
      {metrics.map((m) => (
        <MetricReadout key={m.label} metric={m} />
      ))}
    </div>
  );
}

/** Панель модуля, «материализующаяся» поверх ядра. */
export function ModuleOverlay() {
  const active = useAssistantStore((s) => s.activeModule);
  const close = useAssistantStore((s) => s.closeModule);
  const meta = MODULES.find((m) => m.id === active);

  return (
    <AnimatePresence>
      {meta && (
        <motion.div
          key={meta.id}
          initial={{ opacity: 0, scale: 0.92, filter: 'blur(10px) brightness(2)', clipPath: 'inset(0 0 100% 0)' }}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px) brightness(1)', clipPath: 'inset(0 0 0% 0)' }}
          exit={{ opacity: 0, scale: 0.96, filter: 'blur(8px) brightness(1.5)', clipPath: 'inset(100% 0 0 0)' }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="absolute top-1/2 left-1/2 z-20 w-[min(92%,440px)] -translate-x-1/2 -translate-y-1/2"
        >
          <HudPanel
            title={meta.label}
            code={meta.code}
            headerRight={
              <button type="button" onClick={close} aria-label="Close module" className="text-holo-400/60 hover:text-ice">
                <X size={16} strokeWidth={1.5} />
              </button>
            }
          >
            {meta.id === 'status' ? (
              <StatusModuleBody />
            ) : (
              <p className="font-mono text-xs text-holo-400/70">Module coming online in a later phase.</p>
            )}
          </HudPanel>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
