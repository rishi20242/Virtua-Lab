import { useEffect, useRef, useState } from 'react';
import { TriangleAlert } from 'lucide-react';

export type NumericReject = 'typing' | 'nan' | 'integer' | 'range';

export interface NumericRule {
  min?: number;
  max?: number;
  integer?: boolean;
}

export type NumericVerdict = { ok: true; value: number } | { ok: false; reason: NumericReject };

/** Pure commit-gate shared by every lab input — unit-tested in CI style. */
export function validateNumericInput(text: string, rule: NumericRule = {}): NumericVerdict {
  const { min = -Infinity, max = Infinity, integer = false } = rule;
  const trimmed = text.trim();
  if (trimmed === '' || trimmed === '-' || trimmed === '.' || trimmed === '-.') {
    return { ok: false, reason: 'typing' };
  }
  const n = Number(trimmed);
  if (!Number.isFinite(n)) return { ok: false, reason: 'nan' };
  if (integer && !Number.isInteger(n)) return { ok: false, reason: 'integer' };
  if (n < min || n > max) return { ok: false, reason: 'range' };
  return { ok: true, value: n };
}

interface Props {
  value: number;
  onCommit: (v: number) => void;
  /** Inclusive bounds. Out-of-range input is rejected with a popup (never committed). */
  min?: number;
  max?: number;
  integer?: boolean;
  ariaLabel?: string;
  wrapperClassName?: string;
  inputClassName?: string;
  outOfRangeMessage?: string;
}

/**
 * Crash-proof numeric field shared by every lab's custom inputs.
 * - Free typing (backspace, "-", "4.") never fights the user.
 * - Non-numeric / fractional (when integer) / out-of-range input is REJECTED
 *   with an inline popup — the bad value never reaches the store, so the 3D
 *   scene can never be asked to render e.g. 1500 tiles and freeze.
 * - Blur / Enter snaps back to the last good value.
 */
export default function ValidatedNumberField({
  value,
  onCommit,
  min = -Infinity,
  max = Infinity,
  integer = false,
  ariaLabel = 'Numeric value — type a custom number',
  wrapperClassName = '',
  inputClassName = '',
  outOfRangeMessage,
}: Props) {
  const [text, setText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<number | null>(null);

  const flash = (msg: string) => {
    setError(msg);
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setError(null), 2600);
  };
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  const tryCommit = (t: string) => {
    const verdict = validateNumericInput(t, { min, max, integer });
    if (verdict.ok) {
      setError(null);
      onCommit(verdict.value);
    } else if (verdict.reason === 'nan') {
      flash('Invalid value — numbers only');
    } else if (verdict.reason === 'integer') {
      flash('Whole numbers only — no decimals here');
    } else if (verdict.reason === 'range') {
      flash(outOfRangeMessage ?? `Keep it between ${min} and ${max} — larger values freeze the 3D view`);
    }
    // 'typing' (empty, "-", backspacing): stay silent, commit nothing
  };

  return (
    <span className={`relative inline-flex ${wrapperClassName}`} onClick={(e) => e.stopPropagation()}>
      <input
        value={text ?? String(value)}
        inputMode="decimal"
        autoComplete="off"
        spellCheck={false}
        aria-label={ariaLabel}
        onChange={(e) => {
          const t = e.target.value;
          setText(t);
          tryCommit(t);
        }}
        onBlur={() => {
          setText(null);
          setError(null);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
        }}
        className={inputClassName}
      />
      {error && (
        <span className="absolute left-1/2 top-full z-40 mt-1 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-lg border border-red-300 bg-white px-2 py-1 text-[11px] font-bold text-red-600 shadow-lg">
          <TriangleAlert size={13} /> {error}
        </span>
      )}
    </span>
  );
}
