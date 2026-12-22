import React, { useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TokenParams } from '@/types/token';
import { NameIdea, STYLE_OPTIONS, SocialKit, Style, generateLogoSvg, generateSocialKit, suggestNames, svgToPngDataUrl } from '@/utils/studio';

interface Props {
  tokenParams: TokenParams;
  updateTokenParams: (params: Partial<TokenParams>) => void;
  setLogoPreview: (preview: string | null) => void;
}

const AiStudio: React.FC<Props> = ({ tokenParams, updateTokenParams, setLogoPreview }) => {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState('');
  const [style, setStyle] = useState<Style>('cool');
  const [busy, setBusy] = useState<'names' | 'logo' | 'social' | null>(null);
  const [ideas, setIdeas] = useState<NameIdea[]>([]);
  const [logo, setLogo] = useState<string | null>(null);
  const [kit, setKit] = useState<SocialKit | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const ready = theme.trim().length >= 3;

  const names = async () => {
    setBusy('names');
    setMessage(null);
    const result = await suggestNames(theme, style);
    if ('data' in result) setIdeas(result.data.ideas);
    else setMessage(result.message);
    setBusy(null);
  };

  const makeLogo = async () => {
    setBusy('logo');
    setMessage(null);
    const result = await generateLogoSvg(theme, style, tokenParams.symbol ?? '');
    if (!('data' in result)) {
      setMessage(result.message);
    } else {
      try {
        setLogo(await svgToPngDataUrl(result.data.svg));
      } catch {
        setMessage('The logo could not be drawn. Try again.');
      }
    }
    setBusy(null);
  };

  const posts = async () => {
    setBusy('social');
    setMessage(null);
    const result = await generateSocialKit(theme, style, tokenParams.name ?? '', tokenParams.symbol ?? '');
    if ('data' in result) setKit(result.data.kit);
    else setMessage(result.message);
    setBusy(null);
  };

  const copy = (text: string) => void navigator.clipboard?.writeText(text).catch(() => undefined);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full flex items-center justify-center gap-2 rounded-lg border border-dashed border-primary/50 p-3 text-sm text-primary hover:bg-primary/5"
      >
        <Sparkles className="w-4 h-4" /> Need ideas? Try the AI studio (names, taglines and a logo)
      </button>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold flex items-center gap-2"><Sparkles className="w-4 h-4" /> AI studio</h3>
        <button type="button" className="text-sm text-muted-foreground" onClick={() => setOpen(false)}>Close</button>
      </div>

      <div className="grid sm:grid-cols-[1fr_auto] gap-2">
        <Input value={theme} onChange={(e) => setTheme(e.target.value)} maxLength={200} placeholder="Describe your idea, e.g. a sleepy frog who loves pizza" aria-label="Describe your idea" />
        <select value={style} onChange={(e) => setStyle(e.target.value as Style)} aria-label="Style" className="rounded-md border border-input bg-background px-3 py-2 text-sm">
          {STYLE_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" disabled={!ready || busy !== null} onClick={names}>
          {busy === 'names' && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Suggest names
        </Button>
        <Button type="button" variant="outline" size="sm" disabled={!ready || busy !== null} onClick={makeLogo}>
          {busy === 'logo' && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Make a logo
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!ready || busy !== null || !tokenParams.name || !tokenParams.symbol}
          onClick={posts}
          title={!tokenParams.name || !tokenParams.symbol ? 'Fill in the token name and symbol first' : undefined}
        >
          {busy === 'social' && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Write launch posts
        </Button>
      </div>

      {message && <p className="text-sm text-muted-foreground" role="status">{message}</p>}

      {ideas.length > 0 && (
        <ul className="grid sm:grid-cols-2 gap-2">
          {ideas.map((idea) => (
            <li key={idea.symbol} className="rounded-lg border border-border p-3 text-sm">
              <p className="font-medium">{idea.name} <span className="text-muted-foreground">({idea.symbol})</span></p>
              {idea.tagline && <p className="text-xs text-muted-foreground">{idea.tagline}</p>}
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="mt-1 px-0 text-primary"
                onClick={() => updateTokenParams({ name: idea.name, symbol: idea.symbol, ...(idea.tagline ? { description: idea.tagline } : {}) })}
              >
                Use this
              </Button>
            </li>
          ))}
        </ul>
      )}

      {logo && (
        <div className="flex items-center gap-4">
          <img src={logo} alt="Generated logo" className="w-24 h-24 rounded-full border border-border" />
          <div className="space-x-2">
            <Button type="button" size="sm" onClick={() => { setLogoPreview(logo); updateTokenParams({ logo }); }}>
              Use this logo
            </Button>
            <Button type="button" size="sm" variant="outline" disabled={busy !== null} onClick={makeLogo}>Try another</Button>
          </div>
        </div>
      )}

      {kit && (
        <div className="space-y-3">
          {([['Post for X', kit.tweet], ['Telegram announcement', kit.telegram], ['Short bio', kit.bio]] as const).map(([label, text]) => (
            <div key={label} className="rounded-lg border border-border p-3 text-sm">
              <p className="text-xs text-muted-foreground mb-1">{label}</p>
              <p className="whitespace-pre-line">{text}</p>
              <Button type="button" size="sm" variant="ghost" className="mt-1 px-0 text-primary" onClick={() => copy(text)}>Copy</Button>
            </div>
          ))}
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        AI suggestions can be wrong or look like something that already exists. Check names and logos for lookalikes and do not use
        the name or likeness of real people or brands. Review everything before you create the token.
      </p>
    </div>
  );
};

export default AiStudio;
