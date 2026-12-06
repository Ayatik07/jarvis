import { cn } from '@/lib/utils/cn';

export type Corner = 'tl' | 'tr' | 'bl' | 'br';

// Для каждого угла — позиция и какие две стороны рамки рисовать.
// Record<Corner, string> заставляет TypeScript проверить, что описаны все 4 угла.
const POSITION: Record<Corner, string> = {
  tl: 'top-0 left-0 border-t border-l',
  tr: 'top-0 right-0 border-t border-r',
  bl: 'bottom-0 left-0 border-b border-l',
  br: 'bottom-0 right-0 border-b border-r',
};

interface CornerBracketsProps {
  /** Какие углы показать. По умолчанию все четыре. */
  corners?: Corner[];
  /** Длина «уголка» в пикселях. */
  size?: number;
  className?: string;
}

/**
 * Уголки-скобки по краям элемента — типичная деталь HUD-интерфейсов.
 * Родитель обязательно должен иметь position: relative.
 */
export function CornerBrackets({
  corners = ['tl', 'tr', 'bl', 'br'],
  size = 10,
  className,
}: CornerBracketsProps) {
  return (
    <>
      {corners.map((corner) => (
        <span
          key={corner}
          aria-hidden
          style={{ width: size, height: size }}
          className={cn('pointer-events-none absolute border-holo-300/80', POSITION[corner], className)}
        />
      ))}
    </>
  );
}
