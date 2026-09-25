import { useMemo, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import LabelPin from '../components/LabelPin';
import { Cog, Lightbulb, MousePointerClick, RotateCcw } from 'lucide-react';
import Katex from '../components/Katex';
import ValidatedNumberField from '../components/ValidatedNumberField';
import { useCanvasStore } from '../store/useCanvasStore';

// ---------------------------------------------------------------------------
// CH 1.5 — Function machine: drop x in, rule runs, f(x) drops out.
// ---------------------------------------------------------------------------

const INK = '#0F172A';
const ORANGE = '#F97316';
const BLUE = '#2563EB';

export type MachineRule = 'double-plus' | 'square' | 'halve' | 'custom';

export const MACHINE_RULES: { id: MachineRule; label: string }[] = [
  { id: 'double-plus', label: '×2 + 3' },
  { id: 'square', label: 'x²' },
  { id: 'halve', label: 'x ÷ 2' },
  { id: 'custom', label: 'mx + c' },
];

/** Pure engine — the rule itself. */
export function applyMachine(rule: MachineRule, m: number, c: number, x: number): number {
  switch (rule) {
    case 'double-plus':
      return 2 * x + 3;
    case 'square':
      return x * x;
    case 'halve':
      return x / 2;
    case 'custom':
      return m * x + c;
  }
}

export function machineTex(rule: MachineRule, m: number, c: number): string {
  switch (rule) {
    case 'double-plus':
      return 'f(x) = 2x + 3';
    case 'square':
      return 'f(x) = x^2';
    case 'halve':
      return 'f(x) = \\tfrac{x}{2}';
    case 'custom':
      return `f(x) = ${m}x ${c < 0 ? '-' : '+'} ${Math.abs(c)}`;
  }
}

// ---------------------------------------------------------------------------
// 3D scene content (rendered INSIDE <Canvas>)
// ---------------------------------------------------------------------------

function Parcel({ phase }: { phase: MutableRefObject<number> }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    phase.current = (phase.current + dt * 0.45) % 1;
    const g = ref.current;
    if (!g) return;
    // input (-3.5) → machine (0) → output (+3.5), slight arc
    const t = phase.current;
    const x = -3.5 + 7 * t;
    g.position.set(x, 0.4 + Math.sin(t * Math.PI) * 0.9, 0);
  });
  return (
    <group ref={ref}>
      <mesh>
        <sphereGeometry args={[0.22, 20, 20]} />
        <meshStandardMaterial color={ORANGE} emissive={ORANGE} emissiveIntensity={0.7} roughness={0.3} />
      </mesh>
    </group>
  );
}

export function FunctionMachineLabScene() {
  const { rule, m, c, x } = useCanvasStore((s) => s.machine);
  const y = useMemo(() => applyMachine(rule, m, c, x), [rule, m, c, x]);
  const phase = useRef(0);

  return (
    <group>
      {/* conveyor */}
      <Line points={[[-4.6, 0.1, 0], [4.6, 0.1, 0]]} color="#CBD5E1" lineWidth={3} />

      {/* input hopper */}
      <group position={[-3.5, 0, 0]}>
        <mesh position={[0, 0.45, 0]}>
          <sphereGeometry args={[0.34, 24, 24]} />
          <meshStandardMaterial color={BLUE} emissive={BLUE} emissiveIntensity={0.35} roughness={0.3} />
        </mesh>
        <LabelPin position={[0, 1.15, 0]} zIndexRange={[10, 0]}>
          <div className="whitespace-nowrap rounded-xl border border-blue-300 bg-white/95 px-2.5 py-1 text-center shadow-md">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-blue-700">input x</p>
            <Katex tex={`x = ${x}`} className="text-[14px] font-bold" />
          </div>
        </LabelPin>
      </group>

      {/* the machine */}
      <group position={[0, 0.9, 0]}>
        <mesh>
          <boxGeometry args={[2.1, 1.9, 1.6]} />
          <meshStandardMaterial color={ORANGE} roughness={0.55} />
        </mesh>
        <mesh position={[0, 0, 0.82]}>
          <planeGeometry args={[1.7, 1.2]} />
          <meshStandardMaterial color="#FFFFFF" roughness={0.4} />
        </mesh>
        <LabelPin position={[0, 0, 0.85]} zIndexRange={[10, 0]}>
          <div className="pointer-events-none whitespace-nowrap text-center">
            <Katex tex={machineTex(rule, m, c)} className="text-[13px] font-bold" />
          </div>
        </LabelPin>
        <LabelPin position={[0, 1.45, 0]} zIndexRange={[10, 0]}>
          <div className="pointer-events-none flex items-center gap-1.5 whitespace-nowrap rounded-full bg-slate-900 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-white shadow">
            <Cog size={13} /> function machine
          </div>
        </LabelPin>
      </group>

      {/* output hopper */}
      <group position={[3.5, 0, 0]}>
        <mesh position={[0, 0.45, 0]}>
          <sphereGeometry args={[0.34, 24, 24]} />
          <meshStandardMaterial color="#16A34A" emissive="#16A34A" emissiveIntensity={0.35} roughness={0.3} />
        </mesh>
        <LabelPin position={[0, 1.15, 0]} zIndexRange={[10, 0]}>
          <div className="whitespace-nowrap rounded-xl border border-green-500 bg-white/95 px-2.5 py-1 text-center shadow-md">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-green-700">output f(x)</p>
            <Katex tex={`= ${Number(y.toFixed(2))}`} className="text-[14px] font-bold" />
          </div>
        </LabelPin>
      </group>

      <Parcel phase={phase} />
    </group>
  );
}

// ---------------------------------------------------------------------------
// Left panel — rule picker + x + I/O table
// ---------------------------------------------------------------------------

export function FunctionMachineLabControls() {
  const { rule, m, c, x } = useCanvasStore((s) => s.machine);
  const setMachine = useCanvasStore((s) => s.setMachine);
  const resetMachine = useCanvasStore((s) => s.resetMachine);

  const rows = useMemo(() => [-2, -1, 0, 1, 2, 3].map((v) => [v, applyMachine(rule, m, c, v)] as const), [rule, m, c]);

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-2 gap-1.5">
        {MACHINE_RULES.map((r) => (
          <button
            key={r.id}
            onClick={() => setMachine({ rule: r.id })}
            className={`rounded-xl border-2 py-2 font-mono text-[13px] font-bold transition ${
              rule === r.id
                ? 'border-orange-500 bg-orange-50 text-orange-700 shadow-md shadow-orange-100'
                : 'border-slate-200 bg-white text-slate-600 hover:border-orange-300'
            }`}
          >
            {r.id === 'custom' ? 'mx + c' : r.label}
          </button>
        ))}
      </div>

      {rule === 'custom' && (
        <div className="flex items-center gap-2 rounded-2xl border border-orange-300 bg-orange-50/60 p-3 font-mono text-[13px] font-bold">
          <span>f(x) =</span>
          <ValidatedNumberField value={m} min={-10} max={10} ariaLabel="Slope m" inputClassName="w-16 rounded-md border border-orange-300 bg-white px-1.5 py-1 text-center font-mono text-[13px] font-bold shadow-sm outline-none focus:border-orange-500" onCommit={(v) => setMachine({ m: v })} />
          <span>x {c < 0 ? '−' : '+'}</span>
          <ValidatedNumberField value={Math.abs(c)} min={0} max={20} ariaLabel="Intercept magnitude" inputClassName="w-16 rounded-md border border-orange-300 bg-white px-1.5 py-1 text-center font-mono text-[13px] font-bold shadow-sm outline-none focus:border-orange-500" onCommit={(v) => setMachine({ c: c < 0 ? -v : v })} />
          <button
            onClick={() => setMachine({ c: -c })}
            title="Flip sign"
            className="rounded-lg border border-orange-300 bg-white px-2 py-1 text-[12px] font-bold text-orange-700"
          >
            ±
          </button>
        </div>
      )}

      <label className="block rounded-2xl border border-orange-500 bg-white p-3 shadow-md shadow-orange-100">
        <span className="mb-0.5 flex items-center justify-between text-[11px] font-bold text-slate-600">
          <span className="text-[12.5px] text-orange-700">Test input x</span>
          <ValidatedNumberField
            value={x}
            min={-20}
            max={20}
            ariaLabel="Test input x"
            inputClassName="w-16 rounded-md border border-orange-300 bg-white px-1.5 py-0.5 text-right font-mono text-[12px] font-bold shadow-sm outline-none focus:border-orange-500"
            onCommit={(v) => setMachine({ x: v })}
          />
        </span>
        <input
          type="range"
          min={-10}
          max={10}
          step={0.5}
          value={Math.min(10, Math.max(-10, x))}
          onChange={(e) => setMachine({ x: Number(e.target.value) })}
          className="w-full"
        />
      </label>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <table className="w-full font-mono text-[12px]">
          <thead>
            <tr className="bg-slate-50 text-[10.5px] uppercase text-slate-500">
              <th className="px-2 py-1.5">x in</th>
              <th className="px-2 py-1.5">f(x) out</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([ix, iv]) => (
              <tr key={ix} className={`border-t border-slate-100 ${ix === Math.round(x) ? 'bg-orange-50 font-bold' : ''}`}>
                <td className="px-2 py-1 text-center text-blue-700">{ix}</td>
                <td className="px-2 py-1 text-center text-green-700">{Number(iv.toFixed(2))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <button
        onClick={resetMachine}
        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-[12px] font-bold text-slate-600 hover:border-orange-400 hover:text-orange-600"
      >
        <RotateCcw size={14} /> Reset machine
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Right panel — Concept Intro
// ---------------------------------------------------------------------------

export function FunctionMachineLabIntro() {
  const { rule, m, c, x } = useCanvasStore((s) => s.machine);
  const y = useMemo(() => applyMachine(rule, m, c, x), [rule, m, c, x]);

  return (
    <div className="p-5">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-2.5 py-1 text-[11px] font-extrabold text-orange-700">
        <Lightbulb size={13} /> CONCEPT INTRO · CH 1.5
      </p>
      <h1 className="mt-2 text-[22px] font-extrabold leading-tight tracking-tight text-slate-900">
        Drop a number in, get a number out
      </h1>
      <p className="mt-1 font-mono text-[12px] text-slate-500">Functions · Samacheer Kalvi Class 10, Ch 1</p>

      <div className="mt-4 space-y-3 text-[13.5px] leading-relaxed text-slate-700">
        <p>
          <strong className="text-slate-900">The big idea.</strong> A function is a <em>rule with discipline</em>: every
          input goes in, the rule crunches it, exactly one output drops out. Same input twice? Same output twice —
          guaranteed. That reliability is what separates functions from loose relations.
        </p>
        <Katex display tex={machineTex(rule, m, c)} />
      </div>

      <div className="mt-4 grid gap-2.5">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="flex items-center gap-1.5 text-[13px] font-extrabold text-slate-900">
            <Cog size={16} className="text-orange-600" /> Vending machines & microwaves
          </p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">
            Press B7 and the coil turns exactly once — the machine never improvises. A microwave’s “2 minutes” button
            runs one fixed power curve. Engineers design every appliance as a function machine first, wiring second.
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-2xl bg-slate-900 p-3.5 text-white">
        <p className="flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-wider text-orange-300">
          <MousePointerClick size={14} /> Try this in the lab
        </p>
        <ol className="mt-1.5 list-decimal space-y-1 pl-5 text-[12.5px] leading-relaxed text-slate-100">
          <li>Run x = 4 through ×2+3, then x². Same input, different machines.</li>
          <li>Build a custom rule and predict the output before the parcel arrives.</li>
          <li>Find an x where ×2+3 and x÷2 agree. (Solve it on paper first!)</li>
        </ol>
      </div>

      <div className="mt-4 rounded-2xl border border-orange-200 bg-orange-50 p-3.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700">Right now in your machine</p>
        <Katex display tex={`f(${x}) = ${Number(y.toFixed(2))}`} />
      </div>
    </div>
  );
}
