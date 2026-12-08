import { useCallback, type HTMLAttributes, type PointerEvent, type ReactNode } from 'react';

interface SpecularCardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'glass' | 'obsidian';
  children: ReactNode;
}

export function SpecularCard({
  variant = 'glass',
  className = '',
  children,
  onPointerMove,
  ...rest
}: SpecularCardProps) {
  const handlePointerMove = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === 'mouse') {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        e.currentTarget.style.setProperty('--mx', `${x}px`);
        e.currentTarget.style.setProperty('--my', `${y}px`);
      }
      onPointerMove?.(e);
    },
    [onPointerMove]
  );

  const surfaceClass = variant === 'glass' ? 'glass-instrument' : 'obsidian-panel';

  return (
    <div
      onPointerMove={handlePointerMove}
      className={`specular-card ${surfaceClass} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
