import { useMemo } from 'react';
import { Line } from '@react-three/drei';
import LabelPin from '../components/LabelPin';
import { Activity, Lightbulb, MousePointerClick, RotateCcw } from 'lucide-react';
import Katex from '../components/Katex';
import { useCanvasStore } from '../store/useCanvasStore';

// ---------------------------------------------------------------------------
// CH 1.6 — Vertical Line Test: one orange sweeper across three graphs.
// Circle (no) · Parabola (yes) · Sideways parabola (no). Red = intersection.
// ---------------------------------------------------------------------------

const INK = '#0F172A';
const ORANGE = '#F97316';
const RED = '#DC2626';
const GREEN = '#16A34A';
const GRAY = '#94A3B8';

const CX = [-7, 0, 7] as const; // graph centers: circle, parabola, sideways
const HALF = 2.5;
const TOP = 3.6;

type V3 = [number, number, number];

interface GraphHits {
  points: V3[];
}

/** Pure engine — intersections of x=sweep with each graph. */
export function verticalLineHits(sweep: number): [GraphHits, GraphHits, GraphHits] {
  // Circle: (x+7)² + y² = 4
  const circle: V3[] = [];
  const dxC = sweep - CX[0];
  if (Math.abs(dxC) <= 2) {
    const y = Math.sqrt(Math.max(0, 4 - dxC * dxC));
    circle.push([sweep, y, 0]);
    if (y > 1e-9) circle.push([sweep, -y, 0]);
  }
  // Parabola: y = x²/2 (local)
  const parabola: V3[] = [];
  const dxP = sweep - CX[1];
  if (Math.abs(dxP) <= HALF) parabola.push([sweep, (dxP * dxP) / 2, 0]);
  // Sideways: drawn shifted −2.2 in x, so local dx accounts for it.
  // x = y²/2 → y = ±√(2x) (local)
  const side: V3[] = [];
  const dxS = sweep - CX[2] + 2.2;
  if (dxS >= 0 && dxS <= 4.5) {
    const y = Math.sqrt(2 * dxS);
    side.push([sweep, y, 0]);
    if (y > 1e-9) side.push([sweep, -y, 0]);
  }
  return [{ points: circle }, { points: parabola }, { points: side }];
}

/** Pure engine — intersections of the horizontal line y=sweep (one-one test). */
export function horizontalLineHits(sweep: number): [GraphHits, GraphHits, GraphHits] {
  // Circle: (x+7)² + s² = 4
  const circle: V3[] = [];
  if (Math.abs(sweep) <= 2) {
    const dx = Math.sqrt(Math.max(0, 4 - sweep * sweep));
    circle.push([CX[0] + dx, sweep, 0]);
    if (dx > 1e-9) circle.push([CX[0] - dx, sweep, 0]);
  }
  // Parabola drawn y = x²/2 − 1.2 → x = ±√(2(s+1.2)), drawn |x| ≤ 2.5
  const parabola: V3[] = [];
  if (sweep >= -1.2 && sweep <= 1.925) {
    const x = Math.sqrt(Math.max(0, 2 * (sweep + 1.2)));
    parabola.push([CX[1] + x, sweep, 0]);
    if (x > 1e-9) parabola.push([CX[1] - x, sweep, 0]);
  }
  // Sideways drawn x = cx−2.2 + y²/2, y ∈ [−3, 3]: exactly one hit per level
  const side: V3[] = [];
  if (Math.abs(sweep) <= 3) side.push([CX[2] - 2.2 + (sweep * sweep) / 2, sweep, 0]);
  return [{ points: circle }, { points: parabola }, { points: side }];
}

// ---------------------------------------------------------------------------
// 3D scene content (rendered INSIDE <Canvas>)
// ---------------------------------------------------------------------------

function useGraphLines() {
  return useMemo(() => {
    const circle: V3[] = [];
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      circle.push([CX[0] + 2 * Math.cos(a), 2 * Math.sin(a), 0]);
    }
    const parabola: V3[] = [];
    for (let i = 0; i <= 48; i++) {
      const x = -HALF + (i / 48) * HALF * 2;
      parabola.push([CX[1] + x, (x * x) / 2 - 1.2, 0]);
    }
    const sideways: V3[] = [];
    for (let i = 0; i <= 48; i++) {
      const y = -3 + (i / 48) * 6;
      sideways.push([CX[2] + (y * y) / 2 - 2.2, y, 0]);
    }
    return { circle, parabola, sideways };
  }, []);
}

const TITLES = ['Circle: x² + y² = 4', 'Parabola: y = x²/2', 'Sideways: x = y²/2'] as const;

export function VerticalLineTestLabScene() {
  const { sweep, mode } = useCanvasStore((s) => s.verticalLine);
  const lines = useGraphLines();
  const [circ, parab, side] = useMemo(
    () => (mode === 'vertical' ? verticalLineHits(sweep) : horizontalLineHits(sweep)),
    [mode, sweep],
  );

  // NOTE: parabola drawn shifted −1.2 and sideways −2.2 for framing;
  // vertical hit math accounts for both; horizontal math is level-based.
  const hitList: { hits: V3[]; kind: 'bad' | 'good' | 'none'; label: string; verdict: string }[] =
    mode === 'vertical'
      ? [
          {
            hits: circ.points,
            kind: circ.points.length >= 2 ? 'bad' : 'none',
            label: TITLES[0],
            verdict: circ.points.length >= 2 ? 'NOT a function' : circ.points.length === 1 ? 'tangent — 1 hit' : 'line misses here',
          },
          {
            hits: parab.points.map(([x, y, z]) => [x, y - 1.2, z] as V3),
            kind: parab.points.length === 1 ? 'good' : 'none',
            label: TITLES[1],
            verdict: parab.points.length === 1 ? 'Function ✓ — 1 hit' : 'line misses here',
          },
          {
            hits: side.points,
            kind: side.points.length >= 2 ? 'bad' : 'none',
            label: TITLES[2],
            verdict: side.points.length >= 2 ? 'NOT a function' : side.points.length === 1 ? 'vertex — 1 hit' : 'line misses here',
          },
        ]
      : [
          {
            hits: circ.points,
            kind: circ.points.length >= 2 ? 'bad' : 'none',
            label: TITLES[0],
            verdict: circ.points.length >= 2 ? 'NOT one-one — 2 hits' : circ.points.length === 1 ? 'tangent — 1 hit' : 'line misses here',
          },
          {
            hits: parab.points,
            kind: parab.points.length >= 2 ? 'bad' : 'none',
            label: TITLES[1],
            verdict: parab.points.length >= 2 ? 'many-one — 2 hits' : parab.points.length === 1 ? 'tip — 1 hit' : 'line misses here',
          },
          {
            hits: side.points,
            kind: 'none',
            label: TITLES[2],
            verdict: side.points.length === 1 ? '1 hit (fails vertical test anyway)' : 'line misses here',
          },
        ];

  const anyBad = hitList.some((g) => g.kind === 'bad');

  return (
    <group>
      <Line points={lines.circle} color={INK} lineWidth={3} />
      <Line points={lines.parabola} color={INK} lineWidth={3} />
      <Line points={lines.sideways} color={INK} lineWidth={3} />

      {/* titles + verdict chips */}
      {CX.map((cx, i) => {
        const g = hitList[i];
        const bad = g.kind === 'bad';
        const good = g.kind === 'good';
        return (
          <LabelPin key={i} position={[cx, 4.35, 0]} zIndexRange={[10, 0]}>
            <div className="whitespace-nowrap rounded-xl border border-slate-200 bg-white/95 px-2.5 py-1 text-center shadow-md">
              <p className="font-mono text-[11.5px] font-bold text-slate-800">{g.label}</p>
              <p className={`text-[11px] font-extrabold ${bad ? 'text-red-600' : good ? 'text-green-700' : 'text-slate-400'}`}>
                {g.verdict}
              </p>
            </div>
          </LabelPin>
        );
      })}

      {/* the sweeper — vertical (function?) or horizontal (one-one?) */}
      {mode === 'vertical' ? (
        <>
          <Line points={[[sweep, -TOP, 0], [sweep, TOP, 0]]} color={ORANGE} lineWidth={4} />
          <LabelPin position={[sweep, TOP + 0.45, 0]} zIndexRange={[10, 0]}>
            <div className="pointer-events-none whitespace-nowrap rounded-lg bg-orange-500 px-2 py-0.5 font-mono text-[11px] font-bold text-white shadow-md">
              x = {sweep.toFixed(1)}
            </div>
          </LabelPin>
        </>
      ) : (
        <>
          <Line points={[[-9.5, sweep, 0], [9.5, sweep, 0]]} color={GREEN} lineWidth={4} />
          <LabelPin position={[9.9, sweep, 0]} zIndexRange={[10, 0]}>
            <div className="pointer-events-none whitespace-nowrap rounded-lg bg-green-700 px-2 py-0.5 font-mono text-[11px] font-bold text-white shadow-md">
              y = {sweep.toFixed(1)}
            </div>
          </LabelPin>
        </>
      )}

      {/* intersection hits in red */}
      {hitList.flatMap((g, gi) =>
        g.hits.map((pt, pi) => (
          <mesh key={`${gi}-${pi}`} position={pt}>
            <sphereGeometry args={[0.14, 18, 18]} />
            <meshStandardMaterial color={RED} emissive={RED} emissiveIntensity={0.7} roughness={0.3} />
          </mesh>
        )),
      )}

      {/* global verdict banner */}
      <LabelPin position={[0, -4.5, 0]} zIndexRange={[10, 0]}>
        <div
          className={`whitespace-nowrap rounded-2xl border-2 px-4 py-2 text-center shadow-lg ${
            anyBad ? 'border-red-500 bg-red-50' : 'border-green-600 bg-green-50'
          }`}
        >
          {mode === 'vertical' ? (
            anyBad ? (
              <Katex tex="\text{Intersects at >1 point = NOT a Function}" className="text-[13.5px] font-bold text-red-700" />
            ) : (
              <Katex tex="\text{At most 1 hit everywhere — passes (here)}" className="text-[13.5px] font-bold text-green-700" />
            )
          ) : anyBad ? (
            <Katex tex="\text{Horizontal hits >1 → NOT one-one (many-one)}" className="text-[13.5px] font-bold text-red-700" />
          ) : (
            <Katex tex="\text{1 hit per level — one-one here}" className="text-[13.5px] font-bold text-green-700" />
          )}
        </div>
      </LabelPin>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Left panel — sweep slider + jump chips + live verdict
// ---------------------------------------------------------------------------

export function VerticalLineTestLabControls() {
  const { sweep, mode } = useCanvasStore((s) => s.verticalLine);
  const setVerticalLine = useCanvasStore((s) => s.setVerticalLine);
  const resetVerticalLine = useCanvasStore((s) => s.resetVerticalLine);

  const [circ, parab, side] = useMemo(
    () => (mode === 'vertical' ? verticalLineHits(sweep) : horizontalLineHits(sweep)),
    [mode, sweep],
  );
  const counts = [circ.points.length, parab.points.length, side.points.length];
  const anyBad = counts.some((c) => c >= 2);
  const horizontal = mode === 'horizontal';

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-1.5">
        {(
          [
            ['vertical', 'Vertical · function?'],
            ['horizontal', 'Horizontal · 1-1?'],
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            onClick={() => setVerticalLine({ mode: m, sweep: 0 })}
            className={`rounded-xl border-2 py-2 text-[12px] font-extrabold transition ${
              mode === m
                ? 'border-orange-500 bg-orange-50 text-orange-700 shadow-md shadow-orange-100'
                : 'border-slate-200 bg-white text-slate-500 hover:border-orange-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <label className="block rounded-2xl border border-orange-500 bg-white p-3 shadow-md shadow-orange-100">
        <span className="mb-0.5 flex items-center justify-between text-[11px] font-bold text-slate-600">
          <span className="text-[12.5px] text-orange-700">
            {horizontal ? 'Horizontal line position' : 'Vertical line position'}
          </span>
          <span className="rounded bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] text-slate-900 ring-1 ring-slate-200">
            {horizontal ? 'y' : 'x'} = {sweep.toFixed(2)}
          </span>
        </span>
        <input
          type="range"
          min={horizontal ? -4 : -9.5}
          max={horizontal ? 4 : 9.5}
          step={0.05}
          value={sweep}
          onChange={(e) => setVerticalLine({ sweep: Number(e.target.value) })}
          className="w-full"
        />
      </label>

      <div className="grid grid-cols-3 gap-1.5">
        {(horizontal
          ? ([
              ['y = −2', -2],
              ['y = 0', 0],
              ['y = 2', 2],
            ] as const)
          : ([
              ['Circle', CX[0]],
              ['Parabola', CX[1]],
              ['Sideways', CX[2]],
            ] as const)
        ).map(([label, v]) => (
          <button
            key={label}
            onClick={() => setVerticalLine({ sweep: v })}
            className="rounded-xl border border-slate-200 bg-white py-2 font-mono text-[11.5px] font-bold text-slate-700 hover:border-orange-500 hover:text-orange-700"
          >
            {label}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-3 font-mono text-[12px]">
        {['Circle', 'Parabola', 'Sideways'].map((name, i) => (
          <p key={name} className="flex justify-between py-0.5">
            <span className="text-slate-500">{name}</span>
            <strong className={counts[i] >= 2 ? 'text-red-600' : counts[i] === 1 ? 'text-green-700' : 'text-slate-400'}>
              {counts[i]} hit{counts[i] === 1 ? '' : 's'}
            </strong>
          </p>
        ))}
      </div>

      <div className={`rounded-2xl border-2 p-3 text-center ${anyBad ? 'border-red-500 bg-red-50' : 'border-green-600 bg-green-50'}`}>
        {horizontal ? (
          anyBad ? (
            <Katex display tex="\text{Horizontal hits >1 → NOT one-one}" />
          ) : (
            <Katex display tex="\text{1 hit per level — one-one here}" />
          )
        ) : anyBad ? (
          <Katex display tex="\text{Hits >1 point = NOT a Function}" />
        ) : (
          <Katex display tex="\text{Max 1 hit — passes here}" />
        )}
      </div>

      <button
        onClick={resetVerticalLine}
        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-[12px] font-bold text-slate-600 hover:border-orange-400 hover:text-orange-600"
      >
        <RotateCcw size={14} /> Reset sweeper
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Right panel — Concept Intro (EKG)
// ---------------------------------------------------------------------------

export function VerticalLineTestLabIntro() {
  const { sweep, mode } = useCanvasStore((s) => s.verticalLine);
  const [circ, parab, side] = useMemo(
    () => (mode === 'vertical' ? verticalLineHits(sweep) : horizontalLineHits(sweep)),
    [mode, sweep],
  );
  const bad = mode === 'vertical'
    ? circ.points.length >= 2 || side.points.length >= 2
    : circ.points.length >= 2 || parab.points.length >= 2;

  return (
    <div className="p-5">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-2.5 py-1 text-[11px] font-extrabold text-orange-700">
        <Lightbulb size={13} /> CONCEPT INTRO · CH 1.6
      </p>
      <h1 className="mt-2 text-[22px] font-extrabold leading-tight tracking-tight text-slate-900">
        One line, one question: function or not?
      </h1>
      <p className="mt-1 font-mono text-[12px] text-slate-500">Representing functions · Samacheer Kalvi Class 10, Ch 1</p>

      <div className="mt-4 space-y-3 text-[13.5px] leading-relaxed text-slate-700">
        <p>
          <strong className="text-slate-900">The big idea.</strong> A graph shows a function exactly when{' '}
          <strong className="text-slate-900">no vertical line ever cuts it twice</strong>. Why? Each x is one input —
          two intersections would mean one input producing two outputs, which is precisely what functions forbid.
        </p>
        <Katex display tex="\text{vertical line hits } > 1 \implies \text{NOT a function}" />
        <p>
          Flip the line sideways and you get the <strong className="text-slate-900">horizontal line test</strong>: a
          function is <em>one-one</em> exactly when no horizontal line ever hits twice. Same idea, rotated 90° — the
          lab’s green sweeper runs it. Note the parabola passes the first test but fails the second.
        </p>
      </div>

      <div className="mt-4 grid gap-2.5">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="flex items-center gap-1.5 text-[13px] font-extrabold text-slate-900">
            <Activity size={16} className="text-orange-600" /> EKG heart monitor
          </p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">
            An EKG plots heartbeat against time — and time only marches forward. A vertical line is one frozen
            millisecond: it can never strike two beats, or the patient would have two hearts. Every valid EKG trace{' '}
            <strong>passes the vertical line test by physics</strong>. Circles fail it; parabolas pass it.
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-2xl bg-slate-900 p-3.5 text-white">
        <p className="flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-wider text-orange-300">
          <MousePointerClick size={14} /> Try this in the lab
        </p>
        <ol className="mt-1.5 list-decimal space-y-1 pl-5 text-[12.5px] leading-relaxed text-slate-100">
          <li>Park the line at x = −7 (circle centre). Two red dots = guilty.</li>
          <li>Slide to the parabola. One green verdict everywhere — innocent.</li>
          <li>Creep to the sideways vertex. Watch 0 → 1 → 2 hits at the tip.</li>
        </ol>
      </div>

      <div className={`mt-4 rounded-2xl border p-3.5 ${bad ? 'border-red-400 bg-red-50' : 'border-orange-200 bg-orange-50'}`}>
        <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700">
          Right now · {mode === 'vertical' ? `x = ${sweep.toFixed(2)}` : `y = ${sweep.toFixed(2)}`}
        </p>
        {mode === 'vertical' ? (
          bad ? (
            <Katex display tex="\text{Intersects at >1 point = NOT a Function}" />
          ) : (
            <Katex display tex="\text{At most 1 hit — passes here}" />
          )
        ) : bad ? (
          <Katex display tex="\text{Horizontal hits >1 → NOT one-one}" />
        ) : (
          <Katex display tex="\text{1 hit per level — one-one here}" />
        )}
      </div>
    </div>
  );
}
