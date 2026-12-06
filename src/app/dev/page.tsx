import { AiLinkTest } from './ai-link-test';

// /dev — «лаборатория»: здесь мы будем проверять компоненты по одному,
// прежде чем собирать их в общий интерфейс. Сейчас тут один тест — связь с ИИ.
export default function DevLab() {
  return (
    <main className="mx-auto max-w-2xl p-8">
      <p className="font-ui text-sm tracking-[0.4em] text-holo-400">DEV LAB</p>
      <h1 className="mt-2 font-display text-3xl tracking-[0.15em]">Component testing bay</h1>
      <AiLinkTest />
    </main>
  );
}
