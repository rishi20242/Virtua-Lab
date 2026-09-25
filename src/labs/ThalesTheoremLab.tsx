import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import LabelPin from '../components/LabelPin';
import { Landmark, Lightbulb, MousePointerClick, RotateCcw } from 'lucide-react';
import Katex from '../components/Katex';
import { useCanvasStore } from '../store/useCanvasStore';

// ---------------------------------------------------------------------------
// CH 4.3 — Thales / Basic Proportionality Theorem.
// D on AB at fraction t from A; E on AC at the same fraction ⇒ DE ∥ BC,
// and AD/DB = AE/EC = t/(1−t) for every position of the cut.
// ---------------------------------------------------------------------------

const ORANGE = '#F97316';
const ORANGE_DARK = '#EA580C';
const BLUE = '#2563EB';
const INK = '#0F172A';

type V3 = [number, number, number];
const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const dist = (a: V3, b: V3) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
const fmt = (n: number) => Number(n.toFixed(2)).toString();
const fmt3 = (n: number) => Number(n.toFixed(3)).toString();

export interface ThalesLengths {
  AD: number;
  DB: number;
  AE: number;
  EC: number;
  left: number;
  right: number;
}

/** Pure math engine — lengths and both ratios from triangle params. */
export function thalesLengths(base: number, height: number, t: number): ThalesLengths {
  const A: V3 = [0, height, 0];
  const B: V3 = [-base / 2, 0, 0];
  const C: V3 = [base / 2, 0, 0];
  const D = lerp3(A, B, t);
  const E = lerp3(A, C, t);
  const AD = dist(A, D);
  const DB = dist(D, B);
  const AE = dist(A, E);
  const EC = dist(E, C);
  return { AD, DB, AE, EC, left: AD / DB, right: AE / EC };
}

// ---------------------------------------------------------------------------
// 3D scene content (rendered INSIDE <Canvas>)
// ---------------------------------------------------------------------------

function VertexChip({ letter, accent }: { letter: string; accent: 'orange' | 'ink' | 'blue' }) {
  const ring =
    accent === 'orange'
      ? 'border-orange-500 text-orange-700'
      : accent === 'blue'
        ? 'border-blue-500 text-blue-700'
        : 'border-slate-800 text-slate-900';
  return (
    <div
      className={`pointer-events-none flex h-7 w-7 items-center justify-center rounded-full border-2 bg-white text-[13px] font-extrabold shadow ${ring}`}
    >
      {letter}
    </div>
  );
}

export function ThalesTheoremLabScene() {
  const { t, base, height } = useCanvasStore((s) => s.thales);
  const setThales = useCanvasStore((s) => s.setThales);
  const [dragging, setDragging] = useState(false);

  const controls = useThree((s) => s.controls) as unknown as { enabled: boolean } | null;
  useEffect(() => {
    if (controls) controls.enabled = !dragging;
  }, [controls, dragging]);
  useEffect(() => () => {
    if (controls) controls.enabled = true;
  }, [controls]);
  useEffect(() => {
    const up = () => setDragging(false);
    window.addEventListener('pointerup', up);
    return () => window.removeEventListener('pointerup', up);
  }, []);

  const A: V3 = [0, height, 0];
  const B: V3 = [-base / 2, 0, 0];
  const C: V3 = [base / 2, 0, 0];
  const D = lerp3(A, B, t);
  const E = lerp3(A, C, t);

  const fill = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(A[0], A[1]);
    shape.lineTo(B[0], B[1]);
    shape.lineTo(C[0], C[1]);
    shape.closePath();
    return shape;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base, height]);

  const L = useMemo(() => thalesLengths(base, height, t), [base, height, t]);
  const midDE: V3 = [(D[0] + E[0]) / 2, (D[1] + E[1]) / 2 + 0.15, 0];

  // Project a dropped pointer point onto segment AB → new t
  const tFromPoint = (p: THREE.Vector3) => {
    const abx = B[0] - A[0];
    const aby = B[1] - A[1];
    const len2 = abx * abx + aby * aby;
    const tt = ((p.x - A[0]) * abx + (p.y - A[1]) * aby) / len2;
    return THREE.MathUtils.clamp(tt, 0.08, 0.92);
  };

  return (
    <group>
      {/* Invisible drag-catch plane on the triangle's plane */}
      <mesh
        position={[0, height / 2, -0.4]}
        onPointerMove={(e) => {
          if (dragging) setThales({ t: tFromPoint(e.point) });
        }}
      >
        <planeGeometry args={[30, 30]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>

      {/* Filled triangle */}
      <mesh position={[0, 0, -0.05]}>
        <shapeGeometry args={[fill]} />
        <meshStandardMaterial color="#F1F5F9" transparent opacity={0.85} side={THREE.DoubleSide} roughness={0.9} />
      </mesh>

      {/* Triangle edges */}
      <Line points={[A, B, C, A]} color={INK} lineWidth={3} />
      {/* The parallel cut — hero of the lab */}
      <Line points={[D, E]} color={ORANGE_DARK} lineWidth={6} />

      {/* Vertices */}
      {(
        [
          { p: A, letter: 'A', accent: 'orange', r: 0.16 },
          { p: B, letter: 'B', accent: 'ink', r: 0.14 },
          { p: C, letter: 'C', accent: 'ink', r: 0.14 },
        ] as const
      ).map((v) => (
        <group key={v.letter} position={v.p}>
          <mesh>
            <sphereGeometry args={[v.r, 20, 20]} />
            <meshStandardMaterial
              color={v.accent === 'orange' ? ORANGE : INK}
              emissive={v.accent === 'orange' ? ORANGE : INK}
              emissiveIntensity={0.3}
              roughness={0.35}
            />
          </mesh>
          <LabelPin position={[0, 0.42, 0]} zIndexRange={[10, 0]}>
            <VertexChip letter={v.letter} accent={v.accent} />
          </LabelPin>
        </group>
      ))}

      {/* Draggable D, auto-placed E */}
      <group position={D}>
        <mesh
          onPointerDown={(e) => {
            e.stopPropagation();
            setDragging(true);
          }}
        >
          <sphereGeometry args={[0.19, 24, 24]} />
          <meshStandardMaterial color={BLUE} emissive={BLUE} emissiveIntensity={dragging ? 0.8 : 0.35} roughness={0.3} />
        </mesh>
        <LabelPin position={[0, 0.45, 0]} zIndexRange={[10, 0]}>
          <VertexChip letter="D" accent="blue" />
        </LabelPin>
      </group>
      <group position={E}>
        <mesh>
          <sphereGeometry args={[0.19, 24, 24]} />
          <meshStandardMaterial color={BLUE} emissive={BLUE} emissiveIntensity={0.35} roughness={0.3} />
        </mesh>
        <LabelPin position={[0, 0.45, 0]} zIndexRange={[10, 0]}>
          <VertexChip letter="E" accent="blue" />
        </LabelPin>
      </group>

      {/* Live proof card floating over the cut */}
      <LabelPin position={midDE} zIndexRange={[10, 0]}>
        <div className="whitespace-nowrap rounded-2xl border-2 border-orange-400 bg-white/95 px-3.5 py-2 text-center shadow-lg">
          <Katex tex="\frac{AD}{DB} = \frac{AE}{EC}" className="text-[14px] font-bold" />
          <p className="mt-0.5 font-mono text-[12px] font-bold text-orange-700">
            {fmt3(L.left)} = {fmt3(L.right)} ✓
          </p>
        </div>
      </LabelPin>

      {/* Segment length tags along the left side */}
      <LabelPin position={lerp3(A, D, 0.5)} zIndexRange={[10, 0]}>
        <div className="pointer-events-none whitespace-nowrap rounded-lg bg-white/90 px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-slate-600 shadow">
          AD {fmt(L.AD)}
        </div>
      </LabelPin>
      <LabelPin position={lerp3(D, B, 0.5)} zIndexRange={[10, 0]}>
        <div className="pointer-events-none whitespace-nowrap rounded-lg bg-white/90 px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-slate-600 shadow">
          DB {fmt(L.DB)}
        </div>
      </LabelPin>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Left panel — cut position + triangle size + live proof
// ---------------------------------------------------------------------------

function Slider({
  label,
  value,
  min,
  max,
  step,
  display,
  accent = false,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  accent?: boolean;
  onChange: (v: number) => void;
}) {
  return (
    <label className={`block rounded-2xl border bg-white p-3 ${accent ? 'border-orange-500 shadow-md shadow-orange-100' : 'border-slate-200'}`}>
      <span className="mb-0.5 flex items-center justify-between text-[11px] font-bold text-slate-600">
        <span className={accent ? 'text-[12.5px] text-orange-700' : ''}>{label}</span>
        <span className="rounded bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] text-slate-900 ring-1 ring-slate-200">
          {display}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(ev) => onChange(Number(ev.target.value))}
        className="w-full"
      />
    </label>
  );
}

export function ThalesTheoremLabControls() {
  const thales = useCanvasStore((s) => s.thales);
  const setThales = useCanvasStore((s) => s.setThales);
  const resetThales = useCanvasStore((s) => s.resetThales);

  const L = useMemo(() => thalesLengths(thales.base, thales.height, thales.t), [thales]);

  return (
    <div className="space-y-2.5">
      <Slider
        label="Position of D along AB"
        value={thales.t}
        min={0.08}
        max={0.92}
        step={0.005}
        display={`${Math.round(thales.t * 100)}% down`}
        accent
        onChange={(v) => setThales({ t: v })}
      />
      <Slider label="Base BC" value={thales.base} min={4} max={10} step={0.1} display={fmt(thales.base)} onChange={(v) => setThales({ base: v })} />
      <Slider label="Height" value={thales.height} min={3} max={7} step={0.1} display={fmt(thales.height)} onChange={(v) => setThales({ height: v })} />

      <div className="rounded-2xl border border-slate-200 bg-white p-3 font-mono text-[12px]">
        <div className="grid grid-cols-2 gap-1">
          <span className="text-slate-500">AD = <strong className="text-slate-900">{fmt(L.AD)}</strong></span>
          <span className="text-slate-500">AE = <strong className="text-slate-900">{fmt(L.AE)}</strong></span>
          <span className="text-slate-500">DB = <strong className="text-slate-900">{fmt(L.DB)}</strong></span>
          <span className="text-slate-500">EC = <strong className="text-slate-900">{fmt(L.EC)}</strong></span>
        </div>
      </div>

      <div className="rounded-2xl border-2 border-orange-400 bg-orange-50 p-3">
        <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700">Live BPT verification</p>
        <Katex display tex={`\\frac{AD}{DB} = \\frac{${fmt(L.AD)}}{${fmt(L.DB)}} = ${fmt3(L.left)}`} />
        <Katex display tex={`\\frac{AE}{EC} = \\frac{${fmt(L.AE)}}{${fmt(L.EC)}} = ${fmt3(L.right)}`} />
        <p className="mt-1 text-[12px] font-bold text-green-700">Equal for every position of DE ✓</p>
      </div>

      <button
        onClick={resetThales}
        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-[12px] font-bold text-slate-600 hover:border-orange-400 hover:text-orange-600"
      >
        <RotateCcw size={14} /> Reset triangle
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Right panel — Concept Intro (bridge trusses)
// ---------------------------------------------------------------------------

export function ThalesTheoremLabIntro() {
  const thales = useCanvasStore((s) => s.thales);
  const L = useMemo(() => thalesLengths(thales.base, thales.height, thales.t), [thales]);

  return (
    <div className="p-5">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-2.5 py-1 text-[11px] font-extrabold text-orange-700">
        <Lightbulb size={13} /> CONCEPT INTRO · CH 4.3
      </p>
      <h1 className="mt-2 text-[22px] font-extrabold leading-tight tracking-tight text-slate-900">
        Cut parallel, divide proportionally — always
      </h1>
      <p className="mt-1 font-mono text-[12px] text-slate-500">Basic Proportionality Theorem · Samacheer Kalvi Class 10, Ch 4</p>

      <div className="mt-4 space-y-3 text-[13.5px] leading-relaxed text-slate-700">
        <p>
          <strong className="text-slate-900">The big idea.</strong> Draw any triangle ABC, then cut it with a line DE{' '}
          <strong className="text-slate-900">parallel to the base BC</strong>. Thales promises the cut divides the two
          sides in exactly the same ratio — slide DE up or down and the equality never breaks:
        </p>
        <Katex display tex="\text{If } DE \parallel BC \text{ then } \frac{AD}{DB} = \frac{AE}{EC}" />
        <p>
          Why? The parallel cut carves out a smaller triangle ADE with the <em>same three angles</em> as ABC
          (corresponding angles). Same angles ⇒ <strong className="text-slate-900">similar triangles</strong> ⇒
          matching sides in matching ratio. Similarity is the engine; BPT is its favourite consequence.
        </p>
      </div>

      <div className="mt-4 grid gap-2.5">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="flex items-center gap-1.5 text-[13px] font-extrabold text-slate-900">
            <Landmark size={16} className="text-orange-600" /> Bridge engineering &amp; roof trusses
          </p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">
            A truss bridge is a forest of triangles braced by <strong>parallel cross-members</strong>. Because each
            brace runs parallel to its chord, Thales fixes exactly where it meets every beam — so a tonne of load on
            the deck splits into predictable, proportional forces down each member. No proportionality, no safe bridge:
            engineers size every steel beam from these ratios.
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-2xl bg-slate-900 p-3.5 text-white">
        <p className="flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-wider text-orange-300">
          <MousePointerClick size={14} /> Try this in the lab
        </p>
        <ol className="mt-1.5 list-decimal space-y-1 pl-5 text-[12.5px] leading-relaxed text-slate-100">
          <li>Drag the blue point D up and down AB. E mirrors it — DE stays parallel by construction.</li>
          <li>Watch both ratios in the proof card. Push D near A, then near B. Ever unequal?</li>
          <li>Stretch the base BC wide. Does the theorem care about the triangle’s shape?</li>
        </ol>
      </div>

      <div className="mt-4 rounded-2xl border border-orange-200 bg-orange-50 p-3.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700">Right now in your scene</p>
        <Katex display tex={`\\frac{${fmt(L.AD)}}{${fmt(L.DB)}} = ${fmt3(L.left)} \\quad = \\quad \\frac{${fmt(L.AE)}}{${fmt(L.EC)}} = ${fmt3(L.right)}`} />
      </div>
    </div>
  );
}
