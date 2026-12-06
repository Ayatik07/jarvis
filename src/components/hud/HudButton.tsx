import type { ButtonHTMLAttributes, CSSProperties } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

type Variant = 'primary' | 'ghost' | 'danger';
type Size = 'sm' | 'md';

// outer — цвет рамки (нижний слой), inner — заливка (верхний слой), text — цвет текста.
//
// Важно: заливка должна быть НЕПРОЗРАЧНОЙ (bg-void), иначе цвет рамки просвечивает
// сквозь всю кнопку и она становится сплошной. Цветной оттенок добавляем
// градиентом поверх непрозрачного фона: bg-color и bg-image работают одновременно.
const VARIANT: Record<Variant, { outer: string; inner: string; text: string }> = {
  primary: {
    outer: 'bg-cyan/70 hover:bg-cyan focus-visible:bg-ice',
    inner: 'bg-void bg-linear-to-b from-cyan/20 to-cyan/5 group-hover:from-cyan/30 group-hover:to-cyan/10',
    text: 'text-cyan text-shadow-glow-sm',
  },
  ghost: {
    outer: 'bg-holo-400/35 hover:bg-holo-400/70 focus-visible:bg-ice',
    inner: 'bg-void bg-linear-to-b from-holo-400/5 to-transparent group-hover:from-holo-400/15',
    text: 'text-holo-300 hover:text-ice',
  },
  danger: {
    outer: 'bg-alert/60 hover:bg-alert focus-visible:bg-ice',
    inner: 'bg-void bg-linear-to-b from-alert/20 to-alert/5 group-hover:from-alert/30 group-hover:to-alert/10',
    text: 'text-alert',
  },
};

const SIZE: Record<Size, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-10 px-5 text-sm gap-2',
};

// Наследуем ВСЕ стандартные атрибуты <button> (onClick, disabled, type, aria-*...)
// и добавляем свои. Так компонент ведёт себя как обычная кнопка.
interface HudButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  /** Иконка из lucide-react: передаём сам компонент, например icon={Mic}. */
  icon?: LucideIcon;
}

/**
 * HUD-кнопка со срезанными углами и бликом при наведении.
 * Хуков здесь нет, поэтому 'use client' не нужен: кнопку можно использовать
 * и в серверных, и в клиентских компонентах (onClick — только в клиентских).
 */
export function HudButton({
  variant = 'ghost',
  size = 'md',
  icon: Icon, // переименовываем в Icon: React-компоненты должны начинаться с заглавной
  className,
  children,
  type = 'button', // по умолчанию 'submit' внутри <form> — частая причина случайной отправки
  ...rest
}: HudButtonProps) {
  const v = VARIANT[variant];

  return (
    <button
      type={type}
      style={{ '--cut': size === 'sm' ? '6px' : '9px' } as CSSProperties}
      className={cn(
        'group hud-chamfer relative isolate inline-flex items-center justify-center overflow-hidden',
        'font-ui font-semibold tracking-[0.25em] uppercase outline-none',
        'transition-colors duration-200 ease-hud',
        'disabled:pointer-events-none disabled:opacity-35',
        v.outer,
        v.text,
        SIZE[size],
        className,
      )}
      {...rest}
    >
      {/* Заливка, сдвинутая на 1px внутрь — тот же приём, что в HudPanel */}
      <span aria-hidden className={cn('hud-chamfer absolute inset-px -z-10 transition-colors duration-200', v.inner)} />
      {/* Блик: стоит за левым краем, при наведении пробегает вправо */}
      <span
        aria-hidden
        className="absolute inset-0 -z-10 -translate-x-full bg-linear-to-r from-transparent via-ice/20 to-transparent group-hover:animate-sweep"
      />
      {Icon && <Icon aria-hidden size={size === 'sm' ? 14 : 16} strokeWidth={1.5} />}
      {children}
    </button>
  );
}
