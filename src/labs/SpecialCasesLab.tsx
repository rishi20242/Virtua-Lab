import { useMemo } from 'react';
import { Line } from '@react-three/drei';
import LabelPin from '../components/LabelPin';
import { Star, Lightbulb, MousePointerClick, RotateCcw } from 'lucide-react';
import Katex from '../components/Katex';
import { useCanvasStore } from '../store/useCanvasStore';

// ---------------------------------------------------------------------------
// CH 1.8 — Special cases: identity, constant, square.
// Graph + horizontal test line + one-one/onto verdicts.
// ---------------------------------------------------------------------------

const INK = '#0F172A';
const ORANGE = '#EA580C';
const RED = '#DC2626';
const GREEN = '#16A34A';
const GRAY = '#94A3B8';

type V3 = [number, number, number];
type FnId = 'identity' | 'constant' | 'square';

const FNS: { id: FnId; label: string; tex: string }[] = [
  { id: 'identity', label: 'Identity', tex: 'f(x) = x' },
  { id: 'constant', label: 'Constant', tex: 'f(x) = c' },
  { id: 'square', label: 'Square', tex: 'f(x) = x^2' },
];

export interface SpecialVerdict {
  injective: boolean;
  surjective: boolean;
  note: string;
}

/** Pure engine — curve points, test-line hits, verdicts. */
export function specialCurve(fn: FnId, c: number): V3[] {
  const pts: V3[] = [];
  if (fn === 'identity') {
    for (let i = 0; i <= 60; i++) {
      const x = -4.4 + (i / 60) * 8.8;
      pts.push([x, x, 0]);
    }
  } else if (fn === 'constant') {
    for (let i = 0; i <= 60; i++) {
      const x = -5 + (i / 60) * 10;
      pts.push([x, c, 0]);
    }
  } else {
    for (let i = 0; i <= 80; i++) {
      const x = -5 + (i / 80) * 10;
      pts.push([x, Math.min(4.4, (x * x) / 4), 0]);
    }
  }
  return pts;
}

export function specialHits(fn: FnId, c: number, probe: number): { kind: 'one' | 'two' | 'infinite' | 'none'; points: V3[] } {
  if (fn === 'identity') {
    if (Math.abs(probe) > 4.4) return { kind: 'none', points: [] };
    return { kind: 'one', points: [[probe, probe, 0]] };
  }
  if (fn === 'constant') {
    if (Math.abs(probe - c) < 1e-9) return { kind: 'infinite', points: [] };
    return { kind: 'none', points: [] };
  }
  if (probe < 0) return { kind: 'none', points: [] };
  if (probe < 1e-9) return { kind: 'one', points: [[0, 0, 0]] };
  const x = Math.sqrt(4 * probe);
  if (x > 5) return { kind: 'none', points: [] };
  return { kind: 'two', points: [[-x, probe, 0], [x, probe, 0]] };
}

export function specialVerdict(fn: FnId): SpecialVerdict {
  if (fn === 'identity')
    return { injective: true, surjective: true, note: 'Every y has exactly one x. The perfect pairing — bijective.' };
  if (fn === 'constant')
    return { injective: false, surjective: false, note: 'All inputs collapse to one output. Neither one-one nor onto.' };
  return { injective: false, surjective: false, note: 'x and −x share every image; negatives are never hit. Many-one, into.' };
}

// ---------------------------------------------------------------------------
// 3D scene content (rendered INSIDE <Canvas>)
// ---------------------------------------------------------------------------

export function SpecialCasesLabScene() {
  const { fn, c } = useCanvasStore((s) => s.special);
  const curve = useMemo(() => specialCurve(fn, c), [fn, c]);
  const hits = useMemo(() => specialHits(fn, c, c), [fn, c]);
  const verdict = specialVerdict(fn);

  return (
    <group>
      <mesh position={[0, 0, -0.06]}>
        <planeGeometry args={[11.4, 9.4]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.95} />
      </mesh>
      <Line points={[[-5.6, 0, 0], [5.6, 0, 0]]} color={INK} lineWidth={2} />
      <Line points={[[0, -4.7, 0], [0, 4.7, 0]]} color={INK} lineWidth={2} />
      <Line points={curve} color={ORANGE} lineWidth={5} />

      {/* horizontal test line rides at y = c */}
      <Line points={[[-5.5, c, 0.01], [5.5, c, 0.01]]} color={GRAY} lineWidth={2} dashed dashSize={0.18} gapSize={0.14} />
      <LabelPin position={[5.9, c, 0]} zIndexRange={[10, 0]}>
        <div className="pointer-events-none whitespace-nowrap rounded-lg bg-white/95 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-500 shadow">
          test y = {c}
        </div>
      </LabelPin>

      {hits.points.map((pt, i) => (
        <mesh key={i} position={pt}>
          <sphereGeometry args={[0.15, 18, 18]} />
          <meshStandardMaterial color={RED} emissive={RED} emissiveIntensity={0.7} roughness={0.3} />
        </mesh>
      ))}
      {hits.kind === 'infinite' && (
        <LabelPin position={[0, c + 0.7, 0]} zIndexRange={[10, 0]}>
          <div className="whitespace-nowrap rounded-xl border-2 border-red-500 bg-red-50 px-3 py-1 text-center shadow-lg">
            <p className="text-[12px] font-extrabold text-red-700">every x is a hit!</p>
          </div>
        </LabelPin>
      )}

      <LabelPin position={[0, 5.4, 0]} zIndexRange={[10, 0]}>
        <div
          className={`whitespace-nowrap rounded-2xl border-2 bg-white/95 px-4 py-2 text-center shadow-lg ${
            verdict.injective && verdict.surjective ? 'border-green-600' : 'border-orange-500'
          }`}
        >
          <Katex tex={FNS.find((f) => f.id === fn)!.tex} className="text-[15px] font-bold" />
          <p className={`mt-0.5 text-[12px] font-extrabold ${verdict.injective && verdict.surjective ? 'text-green-700' : 'text-orange-700'}`}>
            {verdict.injective && verdict.surjective ? 'Bijective ✓' : verdict.injective ? 'One-one, not onto' : 'Many-one, into'}
          </p>
        </div>
      </LabelPin>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Left panel — gallery + constant/test-line slider + verdict table
// ---------------------------------------------------------------------------

const TICK = <span className="font-bold text-green-600">✓</span>;
const CROSS = <span className="font-bold text-red-500">✗</span>;

export function SpecialCasesLabControls() {
  const { fn, c } = useCanvasStore((s) => s.special);
  const setSpecial = useCanvasStore((s) => s.setSpecial);
  const resetSpecial = useCanvasStore((s) => s.resetSpecial);
  const verdict = specialVerdict(fn);
  const hits = useMemo(() => specialHits(fn, c, c), [fn, c]);

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-3 gap-1.5">
        {FNS.map((f) => (
          <button
            key={f.id}
            onClick={() => setSpecial({ fn: f.id })}
            className={`rounded-xl border-2 py-2 text-[12px] font-extrabold transition ${
              fn === f.id
                ? 'border-orange-500 bg-orange-50 text-orange-700 shadow-md shadow-orange-100'
                : 'border-slate-200 bg-white text-slate-600 hover:border-orange-300'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <label className="block rounded-2xl border border-slate-200 bg-white p-3">
        <span className="mb-0.5 flex items-center justify-between text-[11px] font-bold text-slate-600">
          <span className="font-mono">{fn === 'constant' ? 'Constant c' : 'Test line y'}</span>
          <span className="rounded bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] text-slate-900 ring-1 ring-slate-200">
            {c}
          </span>
        </span>
        <input
          type="range"
          min={-4}
          max={4}
          step={0.25}
          value={c}
          onChange={(e) => setSpecial({ c: Number(e.target.value) })}
          className="w-full"
        />
      </label>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white font-mono text-[12px]">
        <div className="grid grid-cols-3 bg-slate-50 px-3 py-1.5 text-[10.5px] font-bold uppercase text-slate-500">
          <span>Property</span>
          <span className="text-center">Here</span>
          <span className="text-right">Test hits</span>
        </div>
        {(
          [
            ['Function?', true, '—'],
            ['One-one?', verdict.injective, hits.kind === 'one' ? '1' : hits.kind === 'two' ? '2' : hits.kind === 'infinite' ? '∞' : '0'],
            ['Onto ℝ?', verdict.surjective, '—'],
          ] as const
        ).map(([label, val, extra]) => (
          <div key={label} className="grid grid-cols-3 border-t border-slate-100 px-3 py-1.5">
            <span className="text-slate-600">{label}</span>
            <span className="text-center">{val === true ? TICK : val === false ? CROSS : val}</span>
            <span className="text-right font-bold text-slate-800">{extra}</span>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-orange-200 bg-orange-50 p-3">
        <p className="text-[12.5px] leading-snug text-slate-700">{verdict.note}</p>
      </div>

      <button
        onClick={resetSpecial}
        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-[12px] font-bold text-slate-600 hover:border-orange-400 hover:text-orange-600"
      >
        <RotateCcw size={14} /> Reset gallery
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Right panel — Concept Intro
// ---------------------------------------------------------------------------

export function SpecialCasesLabIntro() {
  const { fn, c } = useCanvasStore((s) => s.special);
  const verdict = specialVerdict(fn);

  return (
    <div className="p-5">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-2.5 py-1 text-[11px] font-extrabold text-orange-700">
        <Lightbulb size={13} /> CONCEPT INTRO · CH 1.8
      </p>
      <h1 className="mt-2 text-[22px] font-extrabold leading-tight tracking-tight text-slate-900">
        Three celebrities of function-land
      </h1>
      <p className="mt-1 font-mono text-[12px] text-slate-500">Special functions · Samacheer Kalvi Class 10, Ch 1</p>

      <div className="mt-4 space-y-3 text-[13.5px] leading-relaxed text-slate-700">
        <p>
          <strong className="text-slate-900">Identity</strong> <Katex tex="f(x) = x" /> changes nothing — the perfect
          mirror, bijective. <strong className="text-slate-900">Constant</strong> <Katex tex="f(x) = c" /> ignores its
          input entirely — every arrow lands on one dot. <strong className="text-slate-900">Square</strong>{' '}
          <Katex tex="f(x) = x^2" /> folds the number line in half: <Katex tex="2" /> and <Katex tex="-2" /> share an
          image, negatives are never hit.
        </p>
      </div>

      <div className="mt-4 grid gap-2.5">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="flex items-center gap-1.5 text-[13px] font-extrabold text-slate-900">
            <Star size={16} className="text-orange-600" /> Flat fees & floor area
          </p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">
            A courier’s ₹50 flat fee is a constant function of distance — the graph is dead horizontal. Floor tiling
            area is a square function of tile side. Identity shows up whenever units match: 1 kg of rice <em>is</em> 1
            kg on the bill.
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-2xl bg-slate-900 p-3.5 text-white">
        <p className="flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-wider text-orange-300">
          <MousePointerClick size={14} /> Try this in the lab
        </p>
        <ol className="mt-1.5 list-decimal space-y-1 pl-5 text-[12.5px] leading-relaxed text-slate-100">
          <li>Open Constant, slide c. The whole graph floats — verdict never changes. Why?</li>
          <li>On Square, park the test line at y = 0, then y = 4. Count the red dots.</li>
          <li>Which celebrity passes BOTH line tests? (Check Ch 1.6’s logic.)</li>
        </ol>
      </div>

      <div className="mt-4 rounded-2xl border border-orange-200 bg-orange-50 p-3.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700">Right now in your gallery</p>
        <Katex display tex={`${FNS.find((f) => f.id === fn)!.tex}${fn === 'constant' ? `,\\; c = ${c}` : ''}`} />
        <p className="mt-1 text-[12.5px] text-slate-700">{verdict.note}</p>
      </div>
    </div>
  );
}
