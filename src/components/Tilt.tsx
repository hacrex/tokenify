import React, { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

/** Tilts its 3D children toward the pointer (max degrees). Does nothing when reduced motion is requested. */
const Tilt: React.FC<React.HTMLAttributes<HTMLDivElement> & { max?: number }> = ({ max = 8, className, style, children, ...rest }) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const x = ((e.clientX - (r.left + r.width / 2)) / window.innerWidth) * 2;
        const y = ((e.clientY - (r.top + r.height / 2)) / window.innerHeight) * 2;
        const c = (n: number) => Math.max(-max, Math.min(max, n * max));
        el.style.transform = `rotateY(${c(x)}deg) rotateX(${c(-y)}deg)`;
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
    };
  }, [max]);

  return (
    <div ref={ref} className={cn('transition-transform duration-150 ease-out', className)} style={{ transformStyle: 'preserve-3d', ...style }} {...rest}>
      {children}
    </div>
  );
};

export default Tilt;
