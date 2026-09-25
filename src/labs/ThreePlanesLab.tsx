import { useMemo } from 'react';
import * as THREE from 'three';
import { Line } from '@react-three/drei';
import LabelPin from '../components/LabelPin';
import { det } from 'mathjs';
import { Eye, EyeOff, Satellite, Building2, Lightbulb, MousePointerClick } from 'lucide-react';
import Katex from '../components/Katex';
import ValidatedNumberField from '../components/ValidatedNumberField';
import { useCanvasStore, type PlaneEquation } from '../store/useCanvasStore';

// ---------------------------------------------------------------------------
// CH 3.2 — Linear equations in 3 variables: ax + by + cz + d = 0
// Three interactive planes + live intersection solver.
// ---------------------------------------------------------------------------

type Solution =
  | { kind: 'point'; point: [number, number, number] }
  | { kind: 'line'; point: [number, number, number]; dir: [number, number, number] }
  | { kind: 'none'; reason: string };

const EPS = 1e-7;

function cross(a: number[], b: number[]): [number, number, number] {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function norm(v: number[]): number {
  return Math.hypot(v[0], v[1], v[2]);
}
function det3(m: number[][]): number {
  try {
    return Number(det(m));
  } catch {
    return 0;
  }
}

export function solveThreePlanes(planes: PlaneEquation[]): Solution {
  const M = planes.map((p) => [p.a, p.b, p.c]);
  const rhs = planes.map((p) => -p.d);
  const D = det3(M);

  if (Math.abs(D) > EPS) {
    // Cramer's rule
    const Dx = det3([
      [rhs[0], M[0][1], M[0][2]],
      [rhs[1], M[1][1], M[1][2]],
      [rhs[2], M[2][1], M[2][2]],
    ]);
    const Dy = det3([
      [M[0][0], rhs[0], M[0][2]],
      [M[1][0], rhs[1], M[1][2]],
      [M[2][0], rhs[2], M[2][2]],
    ]);
    const Dz = det3([
      [M[0][0], M[0][1], rhs[0]],
      [M[1][0], M[1][1], rhs[1]],
      [M[2][0], M[2][1], rhs[2]],
    ]);
    return { kind: 'point', point: [Dx / D, Dy / D, Dz / D] };
  }

  // Degenerate: try to find a line of intersection from two independent planes
  const normals = planes.map((p) => [p.a, p.b, p.c]);
  const pairs: [number, number][] = [
    [0, 1],
    [0, 2],
    [1, 2],
  ];
  for (const [i, j] of pairs) {
    const dir = cross(normals[i], normals[j]);
    if (norm(dir) < EPS) continue;
    // Fix one coordinate to 0, solve the remaining 2x2
    const orders: (('x' | 'y' | 'z')[])[] = [['x'], ['y'], ['z']];
    for (const [fixed] of orders) {
      const cols = [0, 1, 2].filter((c) => (fixed === 'x' ? c !== 0 : fixed === 'y' ? c !== 1 : c !== 2));
      const A = [
        [M[i][cols[0]], M[i][cols[1]]],
        [M[j][cols[0]], M[j][cols[1]]],
      ];
      const dd = A[0][0] * A[1][1] - A[0][1] * A[1][0];
      if (Math.abs(dd) < EPS) continue;
      const b = [rhs[i], rhs[j]];
      const u = (b[0] * A[1][1] - A[0][1] * b[1]) / dd;
      const v = (A[0][0] * b[1] - b[0] * A[1][0]) / dd;
      const pt: [number, number, number] = fixed === 'x' ? [0, u, v] : fixed === 'y' ? [u, 0, v] : [u, v, 0];
      const len = norm(dir);
      return { kind: 'line', point: pt, dir: [dir[0] / len, dir[1] / len, dir[2] / len] };
    }
  }

  // All normals parallel?
  const c01 = norm(cross(normals[0], normals[1]));
  const c02 = norm(cross(normals[0], normals[2]));
  if (c01 < EPS && c02 < EPS) {
    return { kind: 'none', reason: 'All three planes are parallel (normals aligned). No unique crossing — like stacked floors of a building that never meet.' };
  }
  return { kind: 'none', reason: 'Determinant ≈ 0 — planes form a triangular prism (pairwise crossings, no common point) or are coincident. Nudge a slider to recover a unique solution.' };
}

function fmt(n: number): string {
  if (!isFinite(n)) return '—';
  return Number(n.toFixed(2)).toString();
}

// ---------------------------------------------------------------------------
// 3D scene content (rendered INSIDE <Canvas>)
// ---------------------------------------------------------------------------

function SinglePlane({ plane, selected, onSelect }: { plane: PlaneEquation; selected: boolean; onSelect: () => void }) {
  const { quat, pos } = useMemo(() => {
    const n = new THREE.Vector3(plane.a, plane.b, plane.c);
    if (n.length() < 1e-9) n.set(0, 1, 0);
    const nNorm = n.clone().normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), nNorm);
    // closest point to origin: -d * n / |n|^2
    const denom = plane.a ** 2 + plane.b ** 2 + plane.c ** 2 || 1;
    const pos = new THREE.Vector3(
      (-plane.d * plane.a) / denom,
      (-plane.d * plane.b) / denom,
      (-plane.d * plane.c) / denom,
    );
    pos.clampLength(0, 9);
    return { quat, pos };
  }, [plane.a, plane.b, plane.c, plane.d]);

  if (!plane.visible) return null;
  return (
    <mesh position={pos} quaternion={quat} onClick={(e) => { e.stopPropagation(); onSelect(); }}>
      <planeGeometry args={[11, 11]} />
      <meshStandardMaterial
        color={plane.color}
        transparent
        opacity={selected ? Math.min(0.85, plane.opacity + 0.2) : plane.opacity}
        side={THREE.DoubleSide}
        roughness={0.85}
        metalness={0.0}
        emissive={selected ? plane.color : '#000000'}
        emissiveIntensity={selected ? 0.25 : 0}
        depthWrite={false}
      />
      {selected && (
        <lineSegments>
          <edgesGeometry args={[new THREE.PlaneGeometry(11, 11)]} />
          <lineBasicMaterial color="#0F172A" />
        </lineSegments>
      )}
    </mesh>
  );
}

export function ThreePlanesLabScene() {
  const planes = useCanvasStore((s) => s.planes);
  const selectedPlaneId = useCanvasStore((s) => s.selectedPlaneId);
  const selectPlane = useCanvasStore((s) => s.selectPlane);

  const solution = useMemo(() => solveThreePlanes(planes), [planes]);

  return (
    <group>
      {planes.map((p) => (
        <SinglePlane key={p.id} plane={p} selected={p.id === selectedPlaneId} onSelect={() => selectPlane(p.id)} />
      ))}

      {solution.kind === 'point' && (
        <group position={solution.point}>
          <mesh>
            <sphereGeometry args={[0.14, 32, 32]} />
            <meshStandardMaterial color="#EA580C" emissive="#F97316" emissiveIntensity={0.9} roughness={0.35} />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.22, 24, 24]} />
            <meshBasicMaterial color="#F97316" transparent opacity={0.22} depthWrite={false} />
          </mesh>
          <LabelPin position={[0.35, 0.35, 0]} zIndexRange={[10, 0]}>
            <div className="whitespace-nowrap rounded-lg border border-orange-300 bg-white px-2 py-1 font-mono text-[11px] font-semibold text-slate-900 shadow-md">
              ({solution.point.map(fmt).join(', ')})
            </div>
          </LabelPin>
        </group>
      )}

      {solution.kind === 'line' && (
        <Line
          points={[
            [
              solution.point[0] - solution.dir[0] * 7,
              solution.point[1] - solution.dir[1] * 7,
              solution.point[2] - solution.dir[2] * 7,
            ],
            [
              solution.point[0] + solution.dir[0] * 7,
              solution.point[1] + solution.dir[1] * 7,
              solution.point[2] + solution.dir[2] * 7,
            ],
          ]}
          color="#EA580C"
          lineWidth={4}
        />
      )}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Left panel — sliders + color picker + live KaTeX validation
// ---------------------------------------------------------------------------

const PRESET_COLORS = ['#F97316', '#2563EB', '#16A34A'];

function Slider({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="block">
      <span className="mb-0.5 flex items-center justify-between text-[11px] font-bold text-slate-600">
        <span className="font-mono">{label}</span>
        <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-slate-900 shadow-sm ring-1 ring-slate-200">
          {fmt(value)}
        </span>
      </span>
      <input
        type="range"
        min={-5}
        max={5}
        step={0.1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
      />
    </label>
  );
}

const COEF_MIN = -100;
const COEF_MAX = 100;
const COEF_INPUT =
  'w-16 rounded-md border border-orange-300 bg-white px-1.5 py-1 text-center font-mono text-[13px] font-bold text-slate-900 shadow-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200';

/** Editable equation row: [a]x + [b]y + [c]z + [d] = 0 — validated, crash-proof. */
function EquationEditor({
  a,
  b,
  c,
  d,
  onChange,
}: {
  a: number;
  b: number;
  c: number;
  d: number;
  onChange: (patch: Partial<PlaneEquation>) => void;
}) {
  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="mb-1 flex flex-wrap items-center gap-x-1 gap-y-1.5 rounded-xl border border-orange-200 bg-orange-50/60 px-2 py-2 font-mono text-[13px] font-bold text-slate-800"
    >
      <ValidatedNumberField value={a} min={COEF_MIN} max={COEF_MAX} ariaLabel="Coefficient a" inputClassName={COEF_INPUT} onCommit={(v) => onChange({ a: v })} />
      <span>x</span>
      <ValidatedNumberField value={b} min={COEF_MIN} max={COEF_MAX} ariaLabel="Coefficient b" inputClassName={COEF_INPUT} onCommit={(v) => onChange({ b: v })} />
      <span>y</span>
      <ValidatedNumberField value={c} min={COEF_MIN} max={COEF_MAX} ariaLabel="Coefficient c" inputClassName={COEF_INPUT} onCommit={(v) => onChange({ c: v })} />
      <span>z</span>
      <ValidatedNumberField value={d} min={COEF_MIN} max={COEF_MAX} ariaLabel="Constant d" inputClassName={COEF_INPUT} onCommit={(v) => onChange({ d: v })} />
      <span>= 0</span>
    </div>
  );
}

export function ThreePlanesLabControls() {
  const planes = useCanvasStore((s) => s.planes);
  const selectedPlaneId = useCanvasStore((s) => s.selectedPlaneId);
  const updatePlane = useCanvasStore((s) => s.updatePlane);
  const selectPlane = useCanvasStore((s) => s.selectPlane);

  const solution = useMemo(() => solveThreePlanes(planes), [planes]);
  const D = useMemo(() => det3(planes.map((p) => [p.a, p.b, p.c])), [planes]);

  return (
    <div className="space-y-3">
      <p className="-mb-1 rounded-xl bg-slate-100 px-2.5 py-1.5 text-[11px] font-semibold leading-snug text-slate-500">
        Tap any equation number to type a custom value (e.g. 40, −50). Sliders below span −5…5.
      </p>
      {planes.map((p, idx) => {
        const isSel = p.id === selectedPlaneId;
        return (
          <div
            key={p.id}
            onClick={() => selectPlane(p.id)}
            className={`cursor-pointer rounded-2xl border bg-white p-3 transition ${
              isSel ? 'border-orange-500 shadow-md shadow-orange-100' : 'border-slate-200 hover:border-orange-200'
            }`}
          >
            <div className="mb-1 flex items-center gap-2">
              <span className="h-4 w-4 rounded-md border border-black/10" style={{ background: p.color }} />
              <span className="text-[13px] font-extrabold text-slate-900">Plane {idx + 1}</span>
              <button
                onClick={(e) => { e.stopPropagation(); updatePlane(p.id, { visible: !p.visible }); }}
                className="ml-auto flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                title={p.visible ? 'Hide plane' : 'Show plane'}
              >
                {p.visible ? <Eye size={15} /> : <EyeOff size={15} />}
              </button>
            </div>

            <EquationEditor a={p.a} b={p.b} c={p.c} d={p.d} onChange={(patch) => updatePlane(p.id, patch)} />

            <div className="space-y-1.5">
              {(['a', 'b', 'c', 'd'] as const).map((k) => (
                <Slider key={k} label={k} value={p[k]} onChange={(v) => updatePlane(p.id, { [k]: v })} />
              ))}
            </div>

            <div className="mt-2 flex items-center gap-1.5">
              <span className="text-[11px] font-bold text-slate-500">Color</span>
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={(e) => { e.stopPropagation(); updatePlane(p.id, { color: c }); }}
                  className={`h-6 w-6 rounded-full border-2 ${p.color === c ? 'border-slate-900' : 'border-slate-200'}`}
                  style={{ background: c }}
                />
              ))}
              <input
                type="color"
                value={p.color}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => updatePlane(p.id, { color: e.target.value })}
                className="h-6 w-8 cursor-pointer rounded border border-slate-200 bg-white"
                title="Custom color"
              />
              <label className="ml-auto flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                α
                <input
                  type="range"
                  min={0.15}
                  max={0.9}
                  step={0.05}
                  value={p.opacity}
                  onChange={(e) => updatePlane(p.id, { opacity: Number(e.target.value) })}
                  onClick={(e) => e.stopPropagation()}
                  className="w-16"
                />
              </label>
            </div>
          </div>
        );
      })}

      {/* Live solution readout */}
      <div className="rounded-2xl border border-orange-200 bg-orange-50 p-3">
        <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700">Live intersection</p>
        <p className="mt-0.5 font-mono text-[11px] text-slate-600">det(M) = {fmt(D)}</p>
        {solution.kind === 'point' ? (
          <Katex
            display
            tex={`P = \\left(${solution.point.map((v) => fmt(v)).join(',\\;')}\\right)`}
          />
        ) : solution.kind === 'line' ? (
          <p className="mt-1 text-[12px] font-semibold text-slate-800">
            Infinitely many solutions — planes meet along a <span className="text-orange-700">thick orange line</span>.
          </p>
        ) : (
          <p className="mt-1 text-[12px] font-medium leading-snug text-slate-700">{solution.reason}</p>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Right panel — Concept Intro (pedagogy first, manipulatives second)
// ---------------------------------------------------------------------------

export function ThreePlanesLabIntro() {
  const planes = useCanvasStore((s) => s.planes);
  const solution = useMemo(() => solveThreePlanes(planes), [planes]);

  return (
    <div className="p-5">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-2.5 py-1 text-[11px] font-extrabold text-orange-700">
        <Lightbulb size={13} /> CONCEPT INTRO · CH 3.2
      </p>
      <h1 className="mt-2 text-[22px] font-extrabold leading-tight tracking-tight text-slate-900">
        Three planes, one meeting point — solving 3 unknowns
      </h1>
      <p className="mt-1 font-mono text-[12px] text-slate-500">ax + by + cz + d = 0 · Samacheer Kalvi Class 10, Ch 3</p>

      <div className="mt-4 space-y-3 text-[13.5px] leading-relaxed text-slate-700">
        <p>
          <strong className="text-slate-900">The big idea.</strong> One linear equation in{' '}
          <Katex tex="x, y, z" /> is not a line — it is a <strong className="text-slate-900">flat sheet (plane)</strong>{' '}
          floating in 3D space. Every point on the sheet satisfies the equation. With three equations you get three
          sheets, and solving the system means asking: <em>where do all three sheets agree?</em>
        </p>
        <Katex display tex="a_1x+b_1y+c_1z+d_1=0 \;\;,\;\; a_2x+b_2y+c_2z+d_2=0 \;\;,\;\; a_3x+b_3y+c_3z+d_3=0" />
        <p>
          If the determinant <Katex tex="\det(M) \ne 0" /> the three planes pierce at exactly one point — the{' '}
          <span className="rounded bg-orange-100 px-1.5 py-0.5 font-bold text-orange-700">glowing orange sphere</span> in
          the scene. If <Katex tex="\det(M) \approx 0" /> they may meet along a line (infinite solutions) or never all
          meet (no solution) — like three pages of a book fanned into a triangular tunnel.
        </p>
      </div>

      {/* Real-world cards */}
      <div className="mt-4 grid gap-2.5">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="flex items-center gap-1.5 text-[13px] font-extrabold text-slate-900">
            <Satellite size={16} className="text-orange-600" /> GPS — intersecting spheres & planes
          </p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">
            Your phone listens to 4+ GPS satellites. Each satellite says “you are somewhere on a sphere centred on me.”
            Intersecting those spheres (approximated locally as planes) pinpoints your street corner — exactly the same
            mathematics as these three planes meeting at one glowing point. Move the sliders and watch your “phone
            location” swim through the city.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="flex items-center gap-1.5 text-[13px] font-extrabold text-slate-900">
            <Building2 size={16} className="text-orange-600" /> 3D architecture & rendering
          </p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">
            A game engine or an architect’s CAD tool clips every wall, roof slab and glass façade as a plane. Ray
            tracing fires a ray from the camera and solves plane intersections millions of times per frame. Parallel
            planes (no solution) mean “no shadow here”; a clean single point means “paint this pixel.”
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-2xl bg-slate-900 p-3.5 text-white">
        <p className="flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-wider text-orange-300">
          <MousePointerClick size={14} /> Try this in the lab
        </p>
        <ol className="mt-1.5 list-decimal space-y-1 pl-5 text-[12.5px] leading-relaxed text-slate-100">
          <li>Click each plane in 3D (or its card) to select it, then drag sliders a–d.</li>
          <li>Make two planes nearly parallel — watch the orange point fly far away, then vanish.</li>
          <li>Set all c = 0. What happens? (Hint: planes become vertical walls.)</li>
          <li>Press Share to copy a link that restores your exact scene for your teacher.</li>
        </ol>
      </div>

      <div className="mt-4 rounded-2xl border border-orange-200 bg-orange-50 p-3.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700">Right now in your scene</p>
        {solution.kind === 'point' ? (
          <Katex display tex={`\\text{Unique solution } P = (${solution.point.map(fmt).join(',\\;')})`} />
        ) : solution.kind === 'line' ? (
          <p className="mt-1 text-[13px] font-semibold text-slate-800">Infinite solutions along the orange line.</p>
        ) : (
          <p className="mt-1 text-[13px] text-slate-700">{solution.reason}</p>
        )}
      </div>
    </div>
  );
}
