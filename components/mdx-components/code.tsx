'use client';

import { Check, Copy } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';

import { playSound } from '@/lib/sound';

interface CodeProps {
  children: string;
  className?: string;
}

export function Code(props: CodeProps) {
  const { children, className } = props;
  const codeRef = useRef<HTMLPreElement>(null);
  const [copyStatus, setCopyStatus] = useState<'idle' | 'success' | 'error'>(
    'idle',
  );

  const handleCopy = useCallback(async () => {
    if (!codeRef.current?.textContent) {
      return;
    }

    try {
      await navigator.clipboard.writeText(codeRef.current.textContent);
      playSound('tick');
      setCopyStatus('success');
      setTimeout(() => setCopyStatus('idle'), 1500);
    } catch (err) {
      setCopyStatus('error');
      setTimeout(() => setCopyStatus('idle'), 2000);
      console.error('Failed to copy:', err);
    }
  }, []);

  return (
    <pre ref={codeRef} className={`relative ${className ?? ''}`}>
      <button
        onClick={handleCopy}
        type="button"
        className="copy-button absolute top-2 right-2 rounded p-2 transition-colors hover:bg-gray-200 dark:hover:bg-gray-800"
        aria-label={copyStatus === 'success' ? 'Copied!' : 'Copy code'}
      >
        {copyStatus === 'success' ? (
          <Check className="h-4 w-4 text-green-500" aria-hidden="true" />
        ) : (
          <Copy
            className="h-4 w-4 text-gray-600 dark:text-gray-400"
            aria-hidden="true"
          />
        )}
      </button>
      <output aria-live="polite" className="sr-only">
        {copyStatus === 'success' ? 'Code copied to clipboard' : ''}
      </output>
      {/* Long lines scroll sideways, and Safari lets the keyboard scroll only
          what can take focus. */}
      <div
        className="overflow-x-auto"
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a fieldset is for form controls
        role="group"
        aria-label="Code"
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scroll area needs a tab stop
        tabIndex={0}
      >
        {children}
      </div>
    </pre>
  );
}
