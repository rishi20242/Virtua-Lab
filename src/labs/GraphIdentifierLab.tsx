import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import LabelPin from '../components/LabelPin';
import { Waves, Lightbulb, MousePointerClick } from 'lucide-react';
import Katex from '../components/Katex';
import { useCanvasStore, type GraphCurve } from '../store/useCanvasStore';

// ---------------------------------------------------------------------------
// CH 1.10 — Identifying key graphs: linear / quadratic / cubic / reciprocal.
// Two tube-halves (A: left, B: right) morph between curve targets every frame.
// ---------------------------------------------------------------------------

const INK = '#0F172A';
const ORANGE = '#EA580C';
const GRAY = '#CBD5E1';
const N = 80; // samples per half

type V3 = [number, number, number];

const CURVES: { id: GraphCurve; label: string; tex: string; domain: string }[] = [
  { id: 'linear', label: 'Linear', tex: 'y = x', domain: 'x \\in \\mathbb{R}' },
  { id: 'quadratic', label: 'Quadratic', tex: 'y = x^2', domain: 'x \\in \\mathbb{R}' },
  { id: 'cubic', label: 'Cubic', tex: 'y = x^3', domain: 'x \\in \\mathbb{R}' },
  { id: 'reciprocal', label: 'Reciprocal', tex: 'y = \\tfrac{1}{x}', domain: 'x \\ne 0' },
];

const clampY = (y: number) => Math.max(-4.4, Math.min(4.4, y));

/** Target polyline halves for each curve. A covers x<0, B covers x>0. */
export function curveTargets(curve: GraphCurve): { A: V3[]; B: V3[] } {
  const A: V3[] = [];
  const B: V3[] = [];
  if (curve === 'reciprocal') {
    for (let i = 0; i < N; i++) {
      const xA = -5 + (i / (N - 1)) * 4.7; // [-5, -0.3]
      const xB = 0.3 + (i / (N - 1)) * 4.7; // [0.3, 5]
      A.push([xA, clampY(1 / xA), 0]);
      B.push([xB, clampY(1 / xB), 0]);
    }
    return { A, B };
  }
  const f = curve === 'linear' ? (x: number) => x : curve === 'quadratic' ? (x: number) => (x * x) / 4 : (x: number) => (x * x * x) / 16;
  for (let i = 0; i < N; i++) {
    const xA = -5 + (i / (N - 1)) * 5; // [-5, 0]
    const xB = (i / (N - 1)) * 5; // [0, 5]
    A.push([xA, clampY(f(xA)), 0]);
    B.push([xB, clampY(f(xB)), 0]);
  }
  return { A, B };
}

// ---------------------------------------------------------------------------
// 3D scene content (rendered INSIDE <Canvas>)
// ---------------------------------------------------------------------------

function MorphLine({ id, target }: { id: 'A' | 'B'; target: V3[] }) {
  const current = useRef<V3[]>(target.map((p) => [...p] as V3));
  const [, setTick] = useState(0);

  // Snap instantly on first mount, morph on curve change
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      current.current = target.map((p) => [...p] as V3);
      setTick((t) => t + 1);
    }
  }, [target]);

  useFrame(() => {
    let maxD = 0;
    const c = current.current;
    for (let i = 0; i < c.length; i++) {
      const t = target[i];
      for (let k = 0; k < 3; k++) {
        const d = t[k] - c[i][k];
        c[i][k] += d * 0.14;
        const ad = Math.abs(d);
        if (ad > maxD) maxD = ad;
      }
    }
    if (maxD > 1e-4) setTick((t) => t + 1);
  });

  return <Line key={id} points={current.current} color={ORANGE} lineWidth={5} />;
}

export function GraphIdentifierLabScene() {
  const curve = useCanvasStore((s) => s.graphId.curve);
  const targets = useMemo(() => curveTargets(curve), [curve]);
  const meta = CURVES.find((c) => c.id === curve)!;

  return (
    <group>
      {/* Cartesian plane backdrop */}
      <mesh position={[0, 0, -0.06]}>
        <planeGeometry args={[11.6, 9.6]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.95} />
      </mesh>
      {Array.from({ length: 11 }, (_, i) => (
        <Line key={`v${i}`} points={[[-5.5 + i, -4.8, -0.03], [-5.5 + i, 4.8, -0.03]]} color="#E2E8F0" lineWidth={1} />
      ))}
      {Array.from({ length: 9 }, (_, j) => (
        <Line key={`h${j}`} points={[[-5.5, -4 + j, -0.03], [5.5, -4 + j, -0.03]]} color="#E2E8F0" lineWidth={1} />
      ))}
      <Line points={[[-5.7, 0, 0], [5.7, 0, 0]]} color={INK} lineWidth={2.5} />
      <Line points={[[0, -4.9, 0], [0, 4.9, 0]]} color={INK} lineWidth={2.5} />

      {/* asymptotes for reciprocal */}
      {curve === 'reciprocal' && (
        <>
          <Line points={[[0, -4.8, 0.01], [0, 4.8, 0.01]]} color={GRAY} lineWidth={2} dashed dashSize={0.18} gapSize={0.14} />
          <Line points={[[-5.5, 0, 0.01], [5.5, 0, 0.01]]} color={GRAY} lineWidth={2} dashed dashSize={0.18} gapSize={0.14} />
        </>
      )}

      {/* morphing halves */}
      <MorphLine id="A" target={targets.A} />
      <MorphLine id="B" target={targets.B} />

      {/* HUD equation card */}
      <LabelPin position={[0, 5.55, 0]} zIndexRange={[10, 0]}>
        <div className="whitespace-nowrap rounded-2xl border-2 border-orange-500 bg-white/95 px-4 py-2 text-center shadow-lg">
          <Katex tex={meta.tex} className="text-[16px] font-bold" />
          <Katex tex={meta.domain} className="mt-0.5 block text-[12px] font-semibold text-slate-500" />
        </div>
      </LabelPin>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Left panel — 4 big curve buttons
// ---------------------------------------------------------------------------

export function GraphIdentifierLabControls() {
  const curve = useCanvasStore((s) => s.graphId.curve);
  const setGraphId = useCanvasStore((s) => s.setGraphId);

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-2">
        {CURVES.map((c) => {
          const active = c.id === curve;
          return (
            <button
              key={c.id}
              onClick={() => setGraphId({ curve: c.id })}
              className={`rounded-2xl border-2 p-3 text-center transition ${
                active
                  ? 'border-orange-500 bg-orange-50 shadow-md shadow-orange-100'
                  : 'border-slate-200 bg-white hover:border-orange-300'
              }`}
            >
              <p className={`text-[13px] font-extrabold ${active ? 'text-orange-700' : 'text-slate-800'}`}>{c.label}</p>
              <Katex tex={c.tex} className="mt-0.5 block" />
            </button>
          );
        })}
      </div>

      <div className="rounded-2xl border border-orange-200 bg-orange-50 p-3 text-center">
        <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700">Now showing</p>
        <Katex display tex={CURVES.find((c) => c.id === curve)!.tex} />
        <Katex display tex={CURVES.find((c) => c.id === curve)!.domain} />
        {curve === 'reciprocal' && (
          <p className="mt-1 text-[12px] font-semibold text-slate-700">
            Two branches — the tube can never touch x = 0.
          </p>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Right panel — Concept Intro (gravity, sound, economics)
// ---------------------------------------------------------------------------

const BLURBS: Record<GraphCurve, { title: string; body: string }> = {
  linear: {
    title: 'Phone plans & steady speed',
    body: 'A flat monthly fee plus a per-GB charge is y = mx + c — constant slope, constant change. Cruise control at 80 km/h draws distance as a straight line against time.',
  },
  quadratic: {
    title: 'Gravity throws parabolas',
    body: 'Throw a ball and gravity bends its path into y = x². Satellite dishes and headlight reflectors are parabolas spun into 3D — every ray lands on one focus.',
  },
  cubic: {
    title: 'Volume lives in cubes',
    body: 'Double a box’s side and its volume grows 8×: V = s³. Cubics model snap-through buckling and the S-curve of charges filling a tank with sloped walls.',
  },
  reciprocal: {
    title: 'Economics breathes hyperbolas',
    body: 'Price up, demand down: units × price = constant is xy = k, a hyperbola. Boyle’s law (pressure × volume) and server load-balancing curves obey the same shape.',
  },
};

export function GraphIdentifierLabIntro() {
  const curve = useCanvasStore((s) => s.graphId.curve);
  const blurb = BLURBS[curve];

  return (
    <div className="p-5">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-2.5 py-1 text-[11px] font-extrabold text-orange-700">
        <Lightbulb size={13} /> CONCEPT INTRO · CH 1.10
      </p>
      <h1 className="mt-2 text-[22px] font-extrabold leading-tight tracking-tight text-slate-900">
        Four shapes that run the world
      </h1>
      <p className="mt-1 font-mono text-[12px] text-slate-500">Identifying graphs · Samacheer Kalvi Class 10, Ch 1</p>

      <div className="mt-4 space-y-3 text-[13.5px] leading-relaxed text-slate-700">
        <p>
          <strong className="text-slate-900">The big idea.</strong> Thousands of formulas, but a handful of{' '}
          <em>shapes</em>. Learn to recognize straight lines, bowls, S-curves and hyperbolas the way you recognize
          faces — then every new equation is just a familiar shape, shifted or stretched.
        </p>
      </div>

      <div className="mt-4 grid gap-2.5">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="flex items-center gap-1.5 text-[13px] font-extrabold text-slate-900">
            <Waves size={16} className="text-orange-600" /> {blurb.title}
          </p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">{blurb.body}</p>
        </div>
      </div>

      <div className="mt-4 rounded-2xl bg-slate-900 p-3.5 text-white">
        <p className="flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-wider text-orange-300">
          <MousePointerClick size={14} /> Try this in the lab
        </p>
        <ol className="mt-1.5 list-decimal space-y-1 pl-5 text-[12.5px] leading-relaxed text-slate-100">
          <li>Jump Linear → Quadratic. The tube bends but stays one piece — still a function.</li>
          <li>Jump to Reciprocal mid-morph. Watch it split into two branches at x = 0.</li>
          <li>Run the Vertical Line Test (Ch 1.6) mentally on each shape. All four pass.</li>
        </ol>
      </div>

      <div className="mt-4 rounded-2xl border border-orange-200 bg-orange-50 p-3.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700">Right now on the plane</p>
        <Katex display tex={CURVES.find((c) => c.id === curve)!.tex} />
        <Katex display tex={CURVES.find((c) => c.id === curve)!.domain} />
      </div>
    </div>
  );
}
