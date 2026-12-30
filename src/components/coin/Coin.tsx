import React, { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

/**
 * Decorative CSS 3D coin. The face shows a plain engraved ticker, never an official logo.
 * Colors are [light, mid, dark] metal stops.
 */
export const COIN_METALS: Record<string, [string, string, string]> = {
  MEME: ['#FFF0A8', '#F2C14E', '#9A6A06'],
  M: ['#FFF0A8', '#F2C14E', '#9A6A06'],
  BTC: ['#FFD98A', '#E8A33D', '#8A4F12'],
  ETH: ['#F1F3FA', '#AEB6CC', '#4E566B'],
  SOL: ['#B9C2E8', '#5B6286', '#1C2033'],
  BNB: ['#FFE27A', '#E0B422', '#7A5A06'],
  XRP: ['#DCE7F5', '#8FA6C6', '#3B4C69'],
  DOGE: ['#F6D9A0', '#C99650', '#6B4518'],
  USDC: ['#BFE6F5', '#3AA0C8', '#155573'],
  ADA: ['#FFFFFF', '#D7DAE2', '#7B8194'],
  TRX: ['#FFC2B0', '#F0583A', '#8A2412'],
  POL: ['#E6D9FF', '#9B7BE0', '#472A8A'],
  BASE: ['#CFE0FF', '#3F6CF0', '#1B2F8A'],
  ARB: ['#C9D3E6', '#5C6F94', '#222C48'],
};

const LAYERS = 10;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export interface CoinProps extends React.HTMLAttributes<HTMLDivElement> {
  /** ticker engraved on the face; also picks the metal when known */
  sym: string;
  size?: number;
  /** tilt around the vertical axis in degrees, capped at 25 */
  lean?: number;
  /** thickness as a share of width, default 9%. 0 gives a flat disc. */
  thickness?: number;
  shadow?: boolean;
  /** tilt toward the pointer, up to 12 degrees. Off when reduced motion is requested. */
  interactive?: boolean;
  /** change this number to play one 360 degree turn (700ms) */
  spinKey?: number;
  blur?: number;
}

const Coin: React.FC<CoinProps> = ({
  sym,
  size = 120,
  lean = 0,
  thickness = 0.09,
  shadow = false,
  interactive = false,
  spinKey,
  blur = 0,
  className,
  style,
  ...rest
}) => {
  const tiltRef = useRef<HTMLDivElement>(null);
  const spinRef = useRef<HTMLDivElement>(null);
  const firstSpin = useRef(true);
  const [l, m, d] = COIN_METALS[sym.toUpperCase()] ?? COIN_METALS.MEME;
  const depth = Math.round(size * thickness);
  const tilt = clamp(lean, -25, 25);
  const text = sym.toUpperCase().slice(0, 5);
  const fontSize = size * (text.length <= 1 ? 0.5 : text.length === 2 ? 0.34 : text.length === 3 ? 0.26 : text.length === 4 ? 0.21 : 0.18);

  useEffect(() => {
    if (!interactive) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduce.matches) return;
    const el = tiltRef.current;
    if (!el) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / window.innerWidth;
        const dy = (e.clientY - (r.top + r.height / 2)) / window.innerHeight;
        el.style.transform = `rotateY(${clamp(dx * 24, -12, 12)}deg) rotateX(${clamp(-dy * 24, -12, 12)}deg)`;
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
    };
  }, [interactive]);

  useEffect(() => {
    if (spinKey === undefined) return;
    if (firstSpin.current) {
      firstSpin.current = false;
      return;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    spinRef.current?.animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(360deg)' }], {
      duration: 700,
      easing: 'cubic-bezier(.3,.7,.2,1)',
    });
  }, [spinKey]);

  const face: React.CSSProperties = {
    position: 'absolute',
    inset: 0,
    borderRadius: '50%',
    backfaceVisibility: 'hidden',
  };

  return (
    <div
      className={cn('relative', className)}
      style={{
        width: size,
        height: size,
        perspective: size * 6,
        filter: blur ? `blur(${blur}px)` : undefined,
        ...style,
      }}
      {...rest}
    >
      {shadow && (
        <div
          aria-hidden
          style={{
            position: 'absolute',
            left: '12%',
            right: '12%',
            bottom: -size * 0.1,
            height: size * 0.12,
            borderRadius: '50%',
            background: 'radial-gradient(closest-side, rgba(0,0,0,.55), transparent)',
          }}
        />
      )}
      <div ref={tiltRef} style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transition: 'transform 120ms ease-out' }}>
        <div ref={spinRef} style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d' }}>
          <div style={{ position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: `rotateY(${tilt}deg) rotateX(${tilt ? -Math.abs(tilt) * 0.3 : 0}deg)` }}>
            {depth > 0 &&
              Array.from({ length: LAYERS }, (_, i) => (
                <div
                  key={i}
                  aria-hidden
                  style={{
                    ...face,
                    backfaceVisibility: 'visible',
                    background: i % 2 ? d : m,
                    transform: `translateZ(${-(depth * (i + 1)) / LAYERS + depth / 2}px)`,
                    filter: `brightness(${0.62 + (i / LAYERS) * 0.25})`,
                  }}
                />
              ))}
            <div style={{ ...face, transform: `translateZ(${depth / 2}px)`, background: `conic-gradient(from 210deg, ${l}, ${m} 18%, ${d} 38%, ${m} 55%, ${l} 72%, ${m} 88%, ${l})` }}>
              {/* reeded rim */}
              <div
                aria-hidden
                style={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: '50%',
                  background: 'repeating-conic-gradient(rgba(0,0,0,.30) 0 1.4deg, transparent 1.4deg 3deg)',
                  WebkitMask: `radial-gradient(circle, transparent calc(50% - ${size * 0.07}px), #000 calc(50% - ${size * 0.07 - 1}px))`,
                  mask: `radial-gradient(circle, transparent calc(50% - ${size * 0.07}px), #000 calc(50% - ${size * 0.07 - 1}px))`,
                }}
              />
              {/* inner field with bevel */}
              <div
                aria-hidden
                style={{
                  position: 'absolute',
                  inset: '9%',
                  borderRadius: '50%',
                  background: `radial-gradient(circle at 32% 26%, ${l}, ${m} 52%, ${d} 125%)`,
                  boxShadow: `inset 0 ${size * 0.012}px ${size * 0.02}px rgba(255,255,255,.55), inset 0 -${size * 0.02}px ${size * 0.04}px rgba(0,0,0,.35)`,
                }}
              />
              <span
                aria-hidden
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'grid',
                  placeItems: 'center',
                  fontFamily: "'Red Hat Display Variable', system-ui, sans-serif",
                  fontWeight: 900,
                  fontSize,
                  letterSpacing: '-0.02em',
                  color: d,
                  textShadow: `0 ${Math.max(1, size * 0.008)}px 0 rgba(255,255,255,.5), 0 -${Math.max(1, size * 0.006)}px 0 rgba(0,0,0,.25)`,
                }}
              >
                {text}
              </span>
              {/* gloss */}
              <div
                aria-hidden
                style={{
                  position: 'absolute',
                  inset: '9%',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, rgba(255,255,255,.35), transparent 42%)',
                  pointerEvents: 'none',
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Coin;
