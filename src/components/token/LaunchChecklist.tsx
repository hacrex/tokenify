import React, { useEffect, useState } from 'react';
import { CheckCircle2, Circle } from 'lucide-react';
import type { TokenReport } from '@/utils/token/inspectToken';
import { MANUAL_ITEMS, onChainChecklist, progress } from '@/utils/token/launchChecklist';

const key = (mint: string) => `memebyte.checklist.${mint}`;

const read = (mint: string): Record<string, boolean> => {
  try {
    return JSON.parse(localStorage.getItem(key(mint)) ?? '{}');
  } catch {
    return {};
  }
};

const FIX_TEXT = {
  'revoke-mint': 'Use "Revoke authorities" above',
  'revoke-freeze': 'Use "Revoke authorities" above',
  'revoke-update': 'Use "Revoke authorities" above',
};

const LaunchChecklist: React.FC<{ report: TokenReport }> = ({ report }) => {
  const [manual, setManual] = useState<Record<string, boolean>>({});
  useEffect(() => setManual(read(report.mint)), [report.mint]);

  const items = onChainChecklist(report);
  const { done, total } = progress(items, manual);

  const toggle = (id: string) => {
    const next = { ...manual, [id]: !manual[id] };
    setManual(next);
    try {
      localStorage.setItem(key(report.mint), JSON.stringify(next));
    } catch {
      // private window: the tick just is not remembered
    }
  };

  return (
    <section className="rounded-xl border border-border bg-card p-5 space-y-3" aria-label="Launch checklist">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold">Launch checklist</h3>
        <span className="text-sm text-muted-foreground">{done} of {total} done</span>
      </div>
      <div className="h-2 rounded-full bg-muted overflow-hidden" role="progressbar" aria-label="Launch progress" aria-valuenow={done} aria-valuemin={0} aria-valuemax={total}>
        <div className="h-full bg-primary transition-all" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
      </div>

      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.id} className="flex gap-3 text-sm">
            {item.done ? <CheckCircle2 className="w-5 h-5 text-success flex-shrink-0" aria-label="Done" /> : <Circle className="w-5 h-5 text-muted-foreground flex-shrink-0" aria-label="Not done" />}
            <span>
              <span className="font-medium block">{item.title}</span>
              <span className="text-muted-foreground">{item.detail}</span>
              {item.fix && <span className="block text-primary">{FIX_TEXT[item.fix]}</span>}
            </span>
          </li>
        ))}
        {MANUAL_ITEMS.map((item) => (
          <li key={item.id} className="flex gap-3 text-sm">
            <input
              type="checkbox"
              id={`manual-${item.id}`}
              checked={Boolean(manual[item.id])}
              onChange={() => toggle(item.id)}
              className="mt-1 h-4 w-4 flex-shrink-0"
            />
            <label htmlFor={`manual-${item.id}`}>
              <span className="font-medium block">{item.title}</span>
              <span className="text-muted-foreground">{item.detail}</span>
            </label>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">
        Items with a check mark come from the chain. The last four are for you to tick off yourself, and the ticks are saved in this browser only.
      </p>
    </section>
  );
};

export default LaunchChecklist;
