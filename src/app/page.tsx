import Link from 'next/link';

// Временная заглушка. В Phase 5 здесь появится <JarvisShell />
// с загрузочной анимацией и ядром.
export default function Home() {
  return (
    <main className="grid min-h-dvh place-items-center p-8">
      <div className="text-center">
        <p className="font-ui text-sm tracking-[0.4em] text-holo-400">PHASE 0 · SKELETON</p>
        <h1 className="mt-4 font-display text-5xl tracking-[0.2em] text-ice drop-shadow-[0_0_18px_rgba(56,189,248,0.6)]">
          J.A.R.V.I.S.
        </h1>
        <p className="mt-6 font-mono text-sm text-holo-300/80">project structure online</p>
        <Link
          href="/dev"
          className="mt-10 inline-block border border-holo-400/40 px-6 py-2 font-ui text-sm tracking-[0.3em] text-holo-300 transition-colors duration-300 ease-hud hover:border-cyan hover:text-cyan"
        >
          OPEN DEV LAB →
        </Link>
      </div>
    </main>
  );
}
