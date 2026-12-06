'use client';
// Отдельный клиентский компонент, потому что кнопкам нужен onClick (а значит, браузер).
// Сама страница /dev остаётся серверной — так в браузер уходит минимум JavaScript.

import { useState } from 'react';
import { Mic, Power, Send, X } from 'lucide-react';
import { HudButton } from '@/components/hud';

export function ButtonShowcase() {
  const [clicks, setClicks] = useState(0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-4">
        <HudButton variant="primary" icon={Power} onClick={() => setClicks((c) => c + 1)}>
          Initiate
        </HudButton>
        <HudButton icon={Mic} onClick={() => setClicks((c) => c + 1)}>
          Listen
        </HudButton>
        <HudButton icon={Send} onClick={() => setClicks((c) => c + 1)}>
          Transmit
        </HudButton>
        <HudButton variant="danger" icon={X} onClick={() => setClicks((c) => c + 1)}>
          Abort
        </HudButton>
        <HudButton disabled>Offline</HudButton>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <HudButton size="sm" variant="primary">
          Small
        </HudButton>
        <HudButton size="sm">Ghost</HudButton>
        <HudButton size="sm" variant="danger">
          Danger
        </HudButton>
      </div>
      <p className="font-mono text-[11px] text-holo-400/60">
        Hover for the light sweep · Tab for keyboard focus · clicks registered:{' '}
        <span className="text-cyan tabular-nums">{clicks}</span>
      </p>
    </div>
  );
}
