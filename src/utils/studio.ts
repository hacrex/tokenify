import { STYLES, type NameIdea, type SocialKit, type Style } from '@/server/studio';

export type { NameIdea, SocialKit, Style };
export const STYLE_OPTIONS = STYLES;

const call = async <T>(body: unknown): Promise<{ ok: true; data: T } | { ok: false; message: string }> => {
  try {
    const res = await fetch('/.netlify/functions/studio', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => ({}))) as T & { error?: string };
    if (res.ok) return { ok: true, data };
    if (res.status === 501) return { ok: false, message: 'The AI studio is not switched on for this site yet.' };
    return { ok: false, message: data.error ?? 'Something went wrong. Try again.' };
  } catch {
    return { ok: false, message: 'Could not reach the studio. Try again.' };
  }
};

export const suggestNames = (theme: string, style: Style) =>
  call<{ ideas: NameIdea[] }>({ kind: 'names', theme, style });

export const generateLogoSvg = (theme: string, style: Style, symbol: string) =>
  call<{ svg: string }>({ kind: 'logo', theme, style, symbol });

export const generateSocialKit = (theme: string, style: Style, name: string, symbol: string) =>
  call<{ kit: SocialKit }>({ kind: 'social', theme, style, name, symbol });

/**
 * Draw the (already server-sanitised) SVG onto a canvas and export a PNG data URL. Only the PNG
 * is ever uploaded or stored, so no vector markup reaches IPFS or wallets.
 */
export function svgToPngDataUrl(svg: string, size = 512): Promise<string> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Canvas is not available.'));
      ctx.drawImage(image, 0, 0, size, size);
      resolve(canvas.toDataURL('image/png'));
    };
    image.onerror = () => reject(new Error('The logo could not be drawn.'));
    // An <img> never runs scripts or loads external resources from an SVG, which is a second
    // layer of safety on top of the server-side allowlist.
    image.src = `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}`;
  });
}
