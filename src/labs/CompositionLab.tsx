import { useMemo, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import LabelPin from '../components/LabelPin';
import { Link2, Lightbulb, MousePointerClick, RotateCcw } from 'lucide-react';
import Katex from '../components/Katex';
import ValidatedNumberField from '../components/ValidatedNumberField';
import { useCanvasStore, type CompRule } from '../store/useCanvasStore';

// ---------------------------------------------------------------------------
// CH 1.9 — Composition: x → f → f(x) → g → g(f(x)). Order matters.
// ---------------------------------------------------------------------------

const ORANGE = '#F97316';
const BLUE = '#2563EB';
const GREEN = '#16A34A';

const RULES: { id: CompRule; label: string; tex: string }[] = [
  { id: 'double', label: '×2', tex: '2x' },
  { id: 'square', label: 'x²', tex: 'x^2' },
  { id: 'plus3', label: '+3', tex: 'x+3' },
];

/** Pure engine. */
export function evalRule(rule: CompRule, x: number): number {
  return rule === 'double' ? 2 * x : rule === 'square' ? x * x : x + 3;
}

const bare: Record<CompRule, string> = { double: '2x', square: 'x^2', plus3: 'x+3' };

/** Symbolic (g∘f)(x) as KaTeX. */
export function composeTex(f: CompRule, g: CompRule): string {
  const inner = bare[f];
  if (g === 'double') return `2(${inner})`;
  if (g === 'plus3') return `${inner}+3`;
  return `(${inner})^2`;
}

export interface CompositionResult {
  fx: number;
  gfx: number;
  fgx: number;
}

export function composeValues(f: CompRule, g: CompRule, x: number): CompositionResult {
  const fx = evalRule(f, x);
  const gx = evalRule(g, x);
  return { fx, gfx: evalRule(g, fx), fgx: evalRule(f, gx) };
}

// ---------------------------------------------------------------------------
// 3D scene content (rendered INSIDE <Canvas>)
// ---------------------------------------------------------------------------

function Pulse({ phase, offset }: { phase: MutableRefObject<number>; offset: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    phase.current = (phase.current + dt * 0.35) % 1;
    const g = ref.current;
    if (!g) return;
    const t = (phase.current + offset) % 1;
    g.position.set(-5 + 10 * t, 0.35 + Math.sin(t * Math.PI) * 0.8, 0);
  });
  return (
    <group ref={ref}>
      <mesh>
        <sphereGeometry args={[0.18, 18, 18]} />
        <meshStandardMaterial color={ORANGE} emissive={ORANGE} emissiveIntensity={0.8} roughness={0.3} />
      </mesh>
    </group>
  );
}

function MachineBox({ x, title, tex, color }: { x: number; title: string; tex: string; color: string }) {
  return (
    <group position={[x, 0.9, 0]}>
      <mesh>
        <boxGeometry args={[1.7, 1.7, 1.4]} />
        <meshStandardMaterial color={color} roughness={0.55} />
      </mesh>
      <mesh position={[0, 0, 0.72]}>
        <planeGeometry args={[1.4, 1.0]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.4} />
      </mesh>
      <LabelPin position={[0, 0, 0.75]} zIndexRange={[10, 0]}>
        <div className="pointer-events-none whitespace-nowrap text-center">
          <Katex tex={tex} className="text-[13px] font-bold" />
        </div>
      </LabelPin>
      <LabelPin position={[0, 1.3, 0]} zIndexRange={[10, 0]}>
        <div className="pointer-events-none whitespace-nowrap rounded-full bg-slate-900 px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider text-white shadow">
          {title}
        </div>
      </LabelPin>
    </group>
  );
}

export function CompositionLabScene() {
  const { f, g, x } = useCanvasStore((s) => s.composition);
  const res = useMemo(() => composeValues(f, g, x), [f, g, x]);
  const phase = useRef(0);
  const fTex = RULES.find((r) => r.id === f)!.tex;
  const gTex = RULES.find((r) => r.id === g)!.tex;

  return (
    <group>
      <Line points={[[-5.8, 0.1, 0], [5.8, 0.1, 0]]} color="#CBD5E1" lineWidth={3} />

      {/* x node */}
      <group position={[-5, 0, 0]}>
        <mesh position={[0, 0.4, 0]}>
          <sphereGeometry args={[0.3, 24, 24]} />
          <meshStandardMaterial color={BLUE} emissive={BLUE} emissiveIntensity={0.4} roughness={0.3} />
        </mesh>
        <LabelPin position={[0, 1.1, 0]} zIndexRange={[10, 0]}>
          <div className="whitespace-nowrap rounded-xl border border-blue-300 bg-white/95 px-2 py-0.5 text-center shadow-md">
            <Katex tex={`x = ${x}`} className="text-[13px] font-bold" />
          </div>
        </LabelPin>
      </group>

      <MachineBox x={-2.5} title="first: f" tex={`f(x) = ${fTex}`} color={BLUE} />

      {/* middle value */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, 0.4, 0]}>
          <sphereGeometry args={[0.3, 24, 24]} />
          <meshStandardMaterial color={ORANGE} emissive={ORANGE} emissiveIntensity={0.5} roughness={0.3} />
        </mesh>
        <LabelPin position={[0, 1.1, 0]} zIndexRange={[10, 0]}>
          <div className="whitespace-nowrap rounded-xl border border-orange-400 bg-white/95 px-2 py-0.5 text-center shadow-md">
            <Katex tex={`f(x) = ${Number(res.fx.toFixed(2))}`} className="text-[13px] font-bold" />
          </div>
        </LabelPin>
      </group>

      <MachineBox x={2.5} title="then: g" tex={`g(x) = ${gTex}`} color={GREEN} />

      {/* final value */}
      <group position={[5, 0, 0]}>
        <mesh position={[0, 0.4, 0]}>
          <sphereGeometry args={[0.34, 24, 24]} />
          <meshStandardMaterial color={GREEN} emissive={GREEN} emissiveIntensity={0.5} roughness={0.3} />
        </mesh>
        <LabelPin position={[0, 1.15, 0]} zIndexRange={[10, 0]}>
          <div className="whitespace-nowrap rounded-2xl border-2 border-green-600 bg-white/95 px-2.5 py-1 text-center shadow-lg">
            <Katex tex={`(g\\circ f)(x) = ${Number(res.gfx.toFixed(2))}`} className="text-[13.5px] font-bold" />
          </div>
        </LabelPin>
      </group>

      <Pulse phase={phase} offset={0} />
      <Pulse phase={phase} offset={0.5} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// Left panel — f/g pickers + x + both orders
// ---------------------------------------------------------------------------

function RuleRow({
  label,
  value,
  onPick,
}: {
  label: string;
  value: CompRule;
  onPick: (r: CompRule) => void;
}) {
  return (
    <div>
      <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">{label}</p>
      <div className="grid grid-cols-3 gap-1.5">
        {RULES.map((r) => (
          <button
            key={r.id}
            onClick={() => onPick(r.id)}
            className={`rounded-xl border-2 py-1.5 font-mono text-[12.5px] font-bold transition ${
              value === r.id
                ? 'border-orange-500 bg-orange-50 text-orange-700'
                : 'border-slate-200 bg-white text-slate-600 hover:border-orange-300'
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function CompositionLabControls() {
  const { f, g, x } = useCanvasStore((s) => s.composition);
  const setComposition = useCanvasStore((s) => s.setComposition);
  const resetComposition = useCanvasStore((s) => s.resetComposition);
  const res = useMemo(() => composeValues(f, g, x), [f, g, x]);

  return (
    <div className="space-y-2.5">
      <div className="rounded-2xl border border-slate-200 bg-white p-3">
        <RuleRow label="First machine f" value={f} onPick={(r) => setComposition({ f: r })} />
        <div className="my-2" />
        <RuleRow label="Second machine g" value={g} onPick={(r) => setComposition({ g: r })} />
      </div>

      <label className="block rounded-2xl border border-orange-500 bg-white p-3 shadow-md shadow-orange-100">
        <span className="mb-0.5 flex items-center justify-between text-[11px] font-bold text-slate-600">
          <span className="text-[12.5px] text-orange-700">Input x</span>
          <ValidatedNumberField
            value={x}
            min={-10}
            max={10}
            ariaLabel="Composition input x"
            inputClassName="w-16 rounded-md border border-orange-300 bg-white px-1.5 py-0.5 text-right font-mono text-[12px] font-bold shadow-sm outline-none focus:border-orange-500"
            onCommit={(v) => setComposition({ x: v })}
          />
        </span>
        <input
          type="range"
          min={-10}
          max={10}
          step={0.5}
          value={Math.min(10, Math.max(-10, x))}
          onChange={(e) => setComposition({ x: Number(e.target.value) })}
          className="w-full"
        />
      </label>

      <div className="rounded-2xl border-2 border-orange-400 bg-orange-50 p-3 text-center">
        <Katex display tex={`(g\\circ f)(x) = ${composeTex(f, g)}`} />
        <Katex display tex={`= ${Number(res.gfx.toFixed(2))} \\quad \\text{at } x = ${x}`} />
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-3 text-center">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Order matters — reverse it</p>
        <Katex display tex={`(f\\circ g)(${x}) = ${Number(res.fgx.toFixed(2))} \\ne ${Number(res.gfx.toFixed(2))}`} />
      </div>

      <button
        onClick={resetComposition}
        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-[12px] font-bold text-slate-600 hover:border-orange-400 hover:text-orange-600"
      >
        <RotateCcw size={14} /> Reset chain
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Right panel — Concept Intro
// ---------------------------------------------------------------------------

export function CompositionLabIntro() {
  const { f, g, x } = useCanvasStore((s) => s.composition);
  const res = useMemo(() => composeValues(f, g, x), [f, g, x]);

  return (
    <div className="p-5">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-2.5 py-1 text-[11px] font-extrabold text-orange-700">
        <Lightbulb size={13} /> CONCEPT INTRO · CH 1.9
      </p>
      <h1 className="mt-2 text-[22px] font-extrabold leading-tight tracking-tight text-slate-900">
        Chain the machines: g after f
      </h1>
      <p className="mt-1 font-mono text-[12px] text-slate-500">Composition of functions · Samacheer Kalvi Class 10, Ch 1</p>

      <div className="mt-4 space-y-3 text-[13.5px] leading-relaxed text-slate-700">
        <p>
          <strong className="text-slate-900">The big idea.</strong> Feed x into f, take the output, and feed{' '}
          <em>that</em> straight into g. The chained rule is written <Katex tex="(g \circ f)(x) = g(f(x))" /> — read
          right to left, “g after f”. One input walks through two machines and exits transformed twice.
        </p>
        <Katex display tex={`(g\\circ f)(x) = ${composeTex(f, g)}`} />
        <p className="rounded-xl bg-red-50 p-2.5 text-[13px] font-semibold text-red-700">
          Warning: order matters. In general <Katex tex="(g \circ f)(x) \ne (f \circ g)(x)" /> — socks then shoes is not
          shoes then socks.
        </p>
      </div>

      <div className="mt-4 grid gap-2.5">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="flex items-center gap-1.5 text-[13px] font-extrabold text-slate-900">
            <Link2 size={16} className="text-orange-600" /> Currency, then tax
          </p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">
            A $100 jacket: first convert dollars to rupees (f), then add 18% GST (g). Swap the order — tax the dollars,
            then convert — and the register shows a different total. Every checkout pipeline is a composition.
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-2xl bg-slate-900 p-3.5 text-white">
        <p className="flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-wider text-orange-300">
          <MousePointerClick size={14} /> Try this in the lab
        </p>
        <ol className="mt-1.5 list-decimal space-y-1 pl-5 text-[12.5px] leading-relaxed text-slate-100">
          <li>Set f = square, g = double, x = 3. Predict (g∘f)(3) before looking.</li>
          <li>Read the reverse card. Same machines, different answer — why?</li>
          <li>Find f and g that DO commute (same both ways). Hint: try +3 with…?</li>
        </ol>
      </div>

      <div className="mt-4 rounded-2xl border border-orange-200 bg-orange-50 p-3.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700">Right now in your chain</p>
        <Katex display tex={`f(${x}) = ${Number(res.fx.toFixed(2))}, \\quad g(${Number(res.fx.toFixed(2))}) = ${Number(res.gfx.toFixed(2))}`} />
      </div>
    </div>
  );
}
