import type { Metadata, Viewport } from 'next';
import { Exo_2, JetBrains_Mono, Oxanium, Rajdhani } from 'next/font/google';
import { GridBackground } from '@/components/hud';
import './globals.css';

// next/font скачивает шрифты во время сборки и раздаёт их с твоего же сервера:
// нет запросов к Google при каждом заходе и нет «прыжка» текста при загрузке.
// `variable` создаёт CSS-переменную, которую мы подключим в globals.css.

/** Заголовки и крупные надписи (только латиница — для английских HUD-надписей). */
const display = Oxanium({ subsets: ['latin'], variable: '--font-oxanium' });

/** Подписи интерфейса: капс + разрядка. Шрифт не вариативный, поэтому веса указываем явно. */
const ui = Rajdhani({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-rajdhani',
});

/** Основной текст: транскрипт, ответы. Поддерживает кириллицу — JARVIS может ответить по-русски. */
const body = Exo_2({ subsets: ['latin', 'cyrillic'], variable: '--font-exo2' });

/** Все цифры и данные: моноширинный, чтобы цифры не «прыгали» при обновлении. */
const mono = JetBrains_Mono({ subsets: ['latin', 'cyrillic'], variable: '--font-jetbrains' });

export const metadata: Metadata = {
  title: 'J.A.R.V.I.S.',
  description: 'Cinematic AI assistant prototype',
};

export const viewport: Viewport = {
  themeColor: '#02040a',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${ui.variable} ${body.variable} ${mono.variable}`}
    >
      <body>
        {/* Фон один на всё приложение: он не перерисовывается при переходах между страницами */}
        <GridBackground />
        {children}
      </body>
    </html>
  );
}
