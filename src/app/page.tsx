import { JarvisShell } from '@/components/shell/JarvisShell';

// Страница — серверный компонент. Она лишь вставляет клиентскую «оболочку»,
// внутри которой живут голос, анимации и состояние.
export default function Home() {
  return <JarvisShell />;
}
