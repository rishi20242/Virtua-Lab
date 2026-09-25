import { useMemo } from 'react';
import { Line } from '@react-three/drei';
import LabelPin from '../components/LabelPin';
import { Shirt, Lightbulb, MousePointerClick, RotateCcw } from 'lucide-react';
import Katex from '../components/Katex';
import { useCanvasStore } from '../store/useCanvasStore';

// ---------------------------------------------------------------------------
// CH 1.3 — Cartesian product: A on X, B on Y (dots = A×B),
// optional C on Z for the A×B×C cubic lattice.
// ---------------------------------------------------------------------------

const INK = '#0F172A';
const ORANGE = '#F97316';
const GREEN = '#16A34A';

// ---------------------------------------------------------------------------
// 3D scene content (rendered INSIDE <Canvas>)
// ---------------------------------------------------------------------------

export function CartesianProductLabScene() {
  const { p, q, r, show3D } = useCanvasStore((s) => s.cartesian);

  const dots = useMemo(() => {
    const arr: [number, number, number][] = [];
    const ox = (p + 1) / 2;
    const oy = (q + 1) / 2;
    const oz = (r + 1) / 2;
    for (let i = 1; i <= p; i++)
      for (let j = 1; j <= q; j++)
        if (!show3D) arr.push([i - ox, j - oy, 0]);
        else for (let k = 1; k <= r; k++) arr.push([i - ox, j - oy, k - oz]);
    return arr;
  }, [p, q, r, show3D]);

  const xExtent = (p - 1) / 2 + 0.9;
  const yExtent = (q - 1) / 2 + 0.9;
  const count = dots.length;

  return (
    <group>
      {/* axes */}
      <Line points={[[-xExtent, 0, 0], [xExtent, 0, 0]]} color={INK} lineWidth={2.5} />
      <Line points={[[0, -yExtent, 0], [0, yExtent, 0]]} color={INK} lineWidth={2.5} />
      {show3D && <Line points={[[0, 0, -(r - 1) / 2 - 0.9], [0, 0, (r - 1) / 2 + 0.9]]} color={GREEN} lineWidth={2.5} />}

      <LabelPin position={[xExtent + 0.35, 0, 0]} zIndexRange={[10, 0]}>
        <div className="pointer-events-none rounded-lg bg-white/95 px-2 py-0.5 font-mono text-[12px] font-extrabold text-slate-800 shadow">
          A ({p})
        </div>
      </LabelPin>
      <LabelPin position={[0, yExtent + 0.45, 0]} zIndexRange={[10, 0]}>
        <div className="pointer-events-none rounded-lg bg-white/95 px-2 py-0.5 font-mono text-[12px] font-extrabold text-slate-800 shadow">
          B ({q})
        </div>
      </LabelPin>
      {show3D && (
        <LabelPin position={[0.4, 0.35, (r - 1) / 2 + 0.9]} zIndexRange={[10, 0]}>
          <div className="pointer-events-none rounded-lg bg-white/95 px-2 py-0.5 font-mono text-[12px] font-extrabold text-green-700 shadow">
            C ({r})
          </div>
        </LabelPin>
      )}

      {/* axis ticks with element names */}
      {Array.from({ length: p }, (_, i) => (
        <LabelPin key={`a${i}`} position={[i + 1 - (p + 1) / 2, -0.42, 0]} zIndexRange={[10, 0]}>
          <div className="pointer-events-none font-mono text-[10.5px] font-bold text-slate-500">a{i + 1}</div>
        </LabelPin>
      ))}
      {Array.from({ length: q }, (_, j) => (
        <LabelPin key={`b${j}`} position={[-((p - 1) / 2) - 0.62, j + 1 - (q + 1) / 2, 0]} zIndexRange={[10, 0]}>
          <div className="pointer-events-none font-mono text-[10.5px] font-bold text-slate-500">b{j + 1}</div>
        </LabelPin>
      ))}

      {/* the product dots */}
      {dots.map(([dx, dy, dz], i) => (
        <mesh key={i} position={[dx, dy, dz]}>
          <sphereGeometry args={[show3D ? 0.11 : 0.14, 16, 16]} />
          <meshStandardMaterial color={ORANGE} emissive={ORANGE} emissiveIntensity={0.45} roughness={0.3} />
        </mesh>
      ))}

      {/* HUD cardinality card */}
      <LabelPin position={[0, yExtent + 1.35, 0]} zIndexRange={[10, 0]}>
        <div className="whitespace-nowrap rounded-2xl border-2 border-orange-500 bg-white/95 px-4 py-2 text-center shadow-lg">
          {show3D ? (
            <Katex tex={`n(A\\!\\times\\! B\\!\\times\\! C) = ${p} \\times ${q} \\times ${r} = ${count}`} className="text-[14px] font-bold" />
          ) : (
            <Katex tex={`n(A \\times B) = ${p} \\times ${q} = ${count}`} className="text-[15px] font-bold" />
          )}
          <p className="font-mono text-[10.5px] text-slate-500">{count} glowing pairs{show3D ? ' (triples)' : ''}</p>
        </div>
      </LabelPin>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Left panel — p/q/r sliders + 3D toggle + pair list
// ---------------------------------------------------------------------------

function CountSlider({
  label,
  value,
  max,
  onChange,
}: {
  label: string;
  value: number;
  max: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block rounded-2xl border border-slate-200 bg-white p-3">
      <span className="mb-0.5 flex items-center justify-between text-[11px] font-bold text-slate-600">
        <span className="font-mono">{label}</span>
        <span className="rounded bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] text-slate-900 ring-1 ring-slate-200">
          {value}
        </span>
      </span>
      <input
        type="range"
        min={1}
        max={max}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
      />
    </label>
  );
}

export function CartesianProductLabControls() {
  const { p, q, r, show3D } = useCanvasStore((s) => s.cartesian);
  const setCartesian = useCanvasStore((s) => s.setCartesian);
  const resetCartesian = useCanvasStore((s) => s.resetCartesian);

  const pairs = useMemo(() => {
    const arr: string[] = [];
    for (let i = 1; i <= p; i++) for (let j = 1; j <= q; j++) arr.push(`(a${i}, b${j})`);
    return arr;
  }, [p, q]);

  return (
    <div className="space-y-2.5">
      <CountSlider label="p = n(A) — shirts" value={p} max={6} onChange={(v) => setCartesian({ p: v })} />
      <CountSlider label="q = n(B) — pants" value={q} max={6} onChange={(v) => setCartesian({ q: v })} />

      <button
        onClick={() => setCartesian({ show3D: !show3D })}
        className={`w-full rounded-xl border py-2.5 text-[12.5px] font-bold transition ${
          show3D
            ? 'border-green-600 bg-green-600 text-white shadow-md shadow-green-200'
            : 'border-slate-200 bg-white text-slate-600 hover:border-green-500 hover:text-green-700'
        }`}
      >
        {show3D ? '3D cube ON — A × B × C' : 'Enable A × B × C (3D cube)'}
      </button>
      {show3D && (
        <CountSlider label="r = n(C) — shoes" value={r} max={3} onChange={(v) => setCartesian({ r: v })} />
      )}

      <div className="rounded-2xl border border-orange-200 bg-orange-50 p-3 text-center">
        {show3D ? (
          <Katex display tex={`n(A\\!\\times\\! B\\!\\times\\! C) = ${p} \\times ${q} \\times ${r} = ${p * q * r}`} />
        ) : (
          <Katex display tex={`n(A \\times B) = ${p} \\times ${q} = ${p * q}`} />
        )}
      </div>

      {!show3D && (
        <div className="rounded-2xl border border-slate-200 bg-white p-3">
          <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            The {pairs.length} pairs
          </p>
          <div className="flex flex-wrap gap-1">
            {pairs.map((s) => (
              <span key={s} className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                {s}
              </span>
            ))}
          </div>
        </div>
      )}

      <button
        onClick={resetCartesian}
        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-[12px] font-bold text-slate-600 hover:border-orange-400 hover:text-orange-600"
      >
        <RotateCcw size={14} /> Reset to 3 × 2
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Right panel — Concept Intro (wardrobe)
// ---------------------------------------------------------------------------

export function CartesianProductLabIntro() {
  const { p, q, r, show3D } = useCanvasStore((s) => s.cartesian);

  return (
    <div className="p-5">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-2.5 py-1 text-[11px] font-extrabold text-orange-700">
        <Lightbulb size={13} /> CONCEPT INTRO · CH 1.3
      </p>
      <h1 className="mt-2 text-[22px] font-extrabold leading-tight tracking-tight text-slate-900">
        Pair everything with everything
      </h1>
      <p className="mt-1 font-mono text-[12px] text-slate-500">Cartesian product · Samacheer Kalvi Class 10, Ch 1</p>

      <div className="mt-4 space-y-3 text-[13.5px] leading-relaxed text-slate-700">
        <p>
          <strong className="text-slate-900">The big idea.</strong> Given set <Katex tex="A" /> and set{' '}
          <Katex tex="B" />, the product <Katex tex="A \times B" /> is the set of <em>all possible ordered pairs</em> —
          every member of A matched with every member of B. No favourites, no omissions:
        </p>
        <Katex display tex="A \times B = \{(a, b) \mid a \in A,\; b \in B\}" />
        <p>
          Counting them needs no listing: each of the <Katex tex="p" /> choices from A combines with each of the{' '}
          <Katex tex="q" /> from B, so
        </p>
        <Katex display tex="n(A \times B) = n(A) \times n(B) = pq" />
      </div>

      <div className="mt-4 grid gap-2.5">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="flex items-center gap-1.5 text-[13px] font-extrabold text-slate-900">
            <Shirt size={16} className="text-orange-600" /> Wardrobe combinatorics
          </p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">
            <strong>3 shirts × 2 pants = 6 outfits.</strong> Each dot in your grid is one morning’s decision. Add shoes
            (set C) and the grid extrudes into a cube — flip the 3D toggle and count the triples. Databases do the same
            thing with a <em>cross join</em>: every row × every row.
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-2xl bg-slate-900 p-3.5 text-white">
        <p className="flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-wider text-orange-300">
          <MousePointerClick size={14} /> Try this in the lab
        </p>
        <ol className="mt-1.5 list-decimal space-y-1 pl-5 text-[12.5px] leading-relaxed text-slate-100">
          <li>Set p = 3, q = 2. Point at each of the 6 dots and name its outfit.</li>
          <li>Enable the 3D cube. Why does r multiply (not add)?</li>
          <li>Max everything out. How many triples? Check the HUD card.</li>
        </ol>
      </div>

      <div className="mt-4 rounded-2xl border border-orange-200 bg-orange-50 p-3.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700">Right now in your lattice</p>
        {show3D ? (
          <Katex display tex={`${p} \\times ${q} \\times ${r} = ${p * q * r} \\text{ triples}`} />
        ) : (
          <Katex display tex={`${p} \\times ${q} = ${p * q} \\text{ pairs}`} />
        )}
        <p className="mt-1 font-mono text-[11px] text-slate-500">
          A = {'{'}a1…a{p}{'}'} · B = {'{'}b1…b{q}{'}'}{show3D && ` · C = {c1…c${r}}`}
        </p>
      </div>
    </div>
  );
}
