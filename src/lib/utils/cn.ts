/**
 * Склеивает CSS-классы и выбрасывает пустые значения.
 *
 *   cn('px-4', isActive && 'text-cyan', undefined)  →  'px-4 text-cyan'
 *
 * Так удобно включать классы по условию. Популярные аналоги — clsx и
 * tailwind-merge, но нам хватает этих трёх строк без лишней зависимости.
 */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}
