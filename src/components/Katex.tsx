import { useEffect, useMemo } from 'react';
import katex from 'katex';

interface Props {
  tex: string;
  display?: boolean;
  className?: string;
}

/** Tiny KaTeX wrapper — light theme, black text. */
export default function Katex({ tex, display = false, className = '' }: Props) {
  const html = useMemo(
    () =>
      katex.renderToString(tex, {
        displayMode: display,
        throwOnError: false,
        trust: false,
      }),
    [tex, display],
  );

  // KaTeX CSS is imported once in main.tsx
  useEffect(() => undefined, []);
  if (display) {
    return <div className={`overflow-x-auto py-1 ${className}`} dangerouslySetInnerHTML={{ __html: html }} />;
  }
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
