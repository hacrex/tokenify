import React, { useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { requestExplanation } from '@/utils/explain';
import type { ExplainFacts } from '@/server/explainInput';

interface Props {
  /** Builds the facts at click time so the explanation matches what is on screen now */
  getFacts: () => ExplainFacts;
  label?: string;
}

const ExplainButton: React.FC<Props> = ({ getFacts, label = 'Explain in plain words' }) => {
  const [state, setState] = useState<{ busy: boolean; text?: string; error?: string }>({ busy: false });

  const run = async () => {
    setState({ busy: true });
    const outcome = await requestExplanation(getFacts());
    setState('text' in outcome ? { busy: false, text: outcome.text } : { busy: false, error: outcome.message });
  };

  return (
    <div className="space-y-2">
      <Button type="button" variant="outline" size="sm" onClick={run} disabled={state.busy}>
        {state.busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
        {label}
      </Button>
      {state.error && <p className="text-sm text-muted-foreground" role="status">{state.error}</p>}
      {state.text && (
        <div className="rounded-lg border border-border bg-muted/30 p-3 text-sm" role="status">
          <p className="whitespace-pre-line">{state.text}</p>
          <p className="mt-2 text-xs text-muted-foreground">
            AI-written summary of the facts on this page. It can be wrong and is not financial advice. Check the details yourself.
          </p>
        </div>
      )}
    </div>
  );
};

export default ExplainButton;
