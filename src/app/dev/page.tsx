import { HudButton, HudPanel, MetricReadout, SourceBadge } from '@/components/hud';
import type { Metric } from '@/types/metrics';
import { AiLinkTest } from './ai-link-test';
import { ButtonShowcase } from './button-showcase';
import { CoreLab } from './core-lab';

// ─────────────────────────────────────────────────────────────
// /dev — «лаборатория компонентов». Здесь каждый кирпичик дизайн-системы
// можно увидеть отдельно, прежде чем собирать из них интерфейс.
// ─────────────────────────────────────────────────────────────

const SWATCHES = [
  { name: 'void', className: 'bg-void', hex: '#02040A' },
  { name: 'deep', className: 'bg-deep', hex: '#06101F' },
  { name: 'navy', className: 'bg-navy', hex: '#0B1A33' },
  { name: 'holo-300', className: 'bg-holo-300', hex: '#7DD3FC' },
  { name: 'holo-400', className: 'bg-holo-400', hex: '#38BDF8' },
  { name: 'cyan', className: 'bg-cyan', hex: '#22E4F0' },
  { name: 'ice', className: 'bg-ice', hex: '#E6FAFF' },
  { name: 'amber', className: 'bg-amber', hex: '#FFB547' },
  { name: 'alert', className: 'bg-alert', hex: '#FF3B4E' },
];

// Демо-метрики. В Phase 6 они станут живыми, а пока — статичные примеры.
// Тип Metric<...> гарантирует, что у каждой есть source.
const DEMO_METRICS: Metric<string | number>[] = [
  { label: 'Local time', value: '19:42:07', source: 'live' },
  { label: 'CPU cores', value: 8, unit: 'threads', source: 'live' },
  { label: 'Memory', value: 8, unit: 'GB', source: 'estimated' },
  { label: 'Core load', value: 37.4, unit: '%', source: 'simulated' },
  { label: 'Reactor temp', value: 412, unit: 'K', source: 'simulated' },
  { label: 'Uplink', value: '4G', source: 'live' },
];

function SectionTitle({ index, children }: { index: string; children: string }) {
  return (
    <h2 className="mb-4 flex items-center gap-3 font-ui text-xs tracking-[0.4em] text-holo-400/80">
      <span className="font-mono text-holo-400/50">{index}</span>
      {children}
      <span aria-hidden className="h-px flex-1 bg-linear-to-r from-holo-400/30 to-transparent" />
    </h2>
  );
}

export default function DevLab() {
  return (
    <main className="mx-auto max-w-5xl space-y-14 px-6 py-12">
      {/* ── Шапка ── */}
      <header>
        <p className="font-ui text-sm tracking-[0.5em] text-holo-400">DEV LAB · PHASE 2–4</p>
        <h1 className="animate-flicker mt-2 font-display text-4xl tracking-[0.15em] text-ice text-shadow-glow">
          Design System
        </h1>
        <p className="mt-3 max-w-xl text-sm text-holo-300/70">
          Every building block of the J.A.R.V.I.S. interface, one at a time.
        </p>
      </header>

      {/* ── 00 Ядро ── */}
      <section>
        <SectionTitle index="00">AI CORE · STATE DEBUGGER</SectionTitle>
        <CoreLab />
      </section>

      {/* ── 01 Палитра ── */}
      <section>
        <SectionTitle index="01">COLOR TOKENS</SectionTitle>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-9">
          {SWATCHES.map((s) => (
            <div key={s.name}>
              <div className={`h-14 border border-holo-400/20 ${s.className}`} />
              <p className="mt-1.5 font-mono text-[11px] text-ice">{s.name}</p>
              <p className="font-mono text-[10px] text-holo-400/60">{s.hex}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── 02 Типографика ── */}
      <section>
        <SectionTitle index="02">TYPOGRAPHY</SectionTitle>
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <p className="font-mono text-[10px] text-holo-400/60">font-display · Oxanium</p>
            <p className="font-display text-3xl tracking-[0.15em] text-shadow-glow">SYSTEM INITIALIZED</p>
          </div>
          <div>
            <p className="font-mono text-[10px] text-holo-400/60">font-ui · Rajdhani</p>
            <p className="font-ui text-xl font-semibold tracking-[0.3em] text-holo-300">KNOWLEDGE CENTER</p>
          </div>
          <div>
            <p className="font-mono text-[10px] text-holo-400/60">font-sans · Exo 2 (кириллица ✓)</p>
            <p className="text-lg">Добрый вечер. All systems are operating within normal parameters.</p>
          </div>
          <div>
            <p className="font-mono text-[10px] text-holo-400/60">font-mono · JetBrains Mono</p>
            <p className="font-mono text-lg tabular-nums text-cyan">0x3F2A · 98.6% · 12:04:51</p>
          </div>
        </div>
      </section>

      {/* ── 03 Панели ── */}
      <section>
        <SectionTitle index="03">HOLO PANELS</SectionTitle>
        <div className="grid gap-6 md:grid-cols-3">
          <HudPanel title="Diagnostics" code="MOD-01" materialize>
            <p className="text-sm text-holo-300/80">
              Default tone. Chamfered corners, 1px border that follows the cut, frosted glass.
            </p>
          </HudPanel>
          <HudPanel title="Processing" code="SYS-07" tone="amber" materialize>
            <p className="text-sm text-holo-300/80">Amber tone — used while the core is thinking.</p>
          </HudPanel>
          <HudPanel title="Fault" code="ERR-02" tone="alert" materialize>
            <p className="text-sm text-holo-300/80">Alert tone — something went wrong.</p>
          </HudPanel>
        </div>
      </section>

      {/* ── 04 Кнопки ── */}
      <section>
        <SectionTitle index="04">CONTROLS</SectionTitle>
        <ButtonShowcase />
      </section>

      {/* ── 05 Данные ── */}
      <section>
        <SectionTitle index="05">TELEMETRY READOUTS</SectionTitle>
        <HudPanel
          title="System telemetry"
          code="TLM-00"
          headerRight={
            <div className="flex gap-2">
              <SourceBadge source="live" />
              <SourceBadge source="estimated" />
              <SourceBadge source="simulated" />
            </div>
          }
        >
          <div className="grid grid-cols-2 gap-x-8 gap-y-6 md:grid-cols-3">
            {DEMO_METRICS.map((m) => (
              <MetricReadout key={m.label} metric={m} />
            ))}
          </div>
          <p className="mt-6 font-mono text-[11px] text-holo-400/50">
            Hover a badge to see what it means. Values here are static samples until Phase 6.
          </p>
        </HudPanel>
      </section>

      {/* ── 06 Связь с ИИ (из Phase 0) ── */}
      <section>
        <SectionTitle index="06">AI LINK</SectionTitle>
        <AiLinkTest />
      </section>

      <footer className="pb-4">
        <HudButton size="sm" disabled>
          Phase 5 · Boot sequence — next
        </HudButton>
      </footer>
    </main>
  );
}
