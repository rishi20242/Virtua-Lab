import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import LabelPin from '../components/LabelPin';
import { Fingerprint, Database, Lightbulb, MousePointerClick, Trash2, Plus } from 'lucide-react';
import Katex from '../components/Katex';
import { useCanvasStore, uid, type MappingEdge } from '../store/useCanvasStore';

// ---------------------------------------------------------------------------
// CH 1.7 — Relations & Functions as arrow diagrams.
// Drag arrows from Set A to Set B; FunctionValidator classifies live.
// ---------------------------------------------------------------------------

const ORANGE = '#F97316';
const ORANGE_DARK = '#EA580C';
const BLUE = '#2563EB';
const RED = '#DC2626';
const GRAY = '#94A3B8';

const AX = -2.6;
const BX = 2.6;
const SPACING = 1.05;

const nodeY = (i: number, n: number) => ((n - 1) / 2 - i) * SPACING;

// ---------------------------------------------------------------------------
// Math engine — pure & testable
// ---------------------------------------------------------------------------

export type MappingVerdict = 'not-function' | 'into' | 'injective' | 'surjective' | 'bijective';

export interface MappingReport {
  verdict: MappingVerdict;
  reasons: string[];
  multiMapped: number[];
  unmappedDomain: number[];
  unhitCodomain: number[];
  tex: string;
}

const VERDICT_TEX: Record<MappingVerdict, string> = {
  'not-function': '\\text{Not a Function}',
  into: '\\text{Function (many-one, into)}',
  injective: '\\text{Injective (One-to-One)}',
  surjective: '\\text{Surjective (Onto)}',
  bijective: '\\text{Bijective}',
};

export function validateMapping(
  domain: number[],
  codomain: number[],
  edges: Pick<MappingEdge, 'from' | 'to'>[],
): MappingReport {
  const targetsOf = (v: number) => edges.filter((e) => e.from === v).map((e) => e.to);
  const multiMapped = domain.filter((v) => new Set(targetsOf(v)).size > 1);
  const unmappedDomain = domain.filter((v) => targetsOf(v).length === 0);
  const hit = new Set(edges.map((e) => e.to));
  const unhitCodomain = codomain.filter((v) => !hit.has(v));

  if (multiMapped.length > 0 || unmappedDomain.length > 0) {
    const reasons: string[] = [];
    if (multiMapped.length > 0)
      reasons.push(`${multiMapped.join(', ')} ha${multiMapped.length > 1 ? 've' : 's'} more than one arrow — one input, two outputs.`);
    if (unmappedDomain.length > 0)
      reasons.push(`${unmappedDomain.join(', ')} ha${unmappedDomain.length > 1 ? 've' : 's'} no outgoing arrow — every input needs exactly one image.`);
    return { verdict: 'not-function', reasons, multiMapped, unmappedDomain, unhitCodomain, tex: VERDICT_TEX['not-function'] };
  }

  const images = edges.map((e) => e.to);
  const injective = new Set(images).size === images.length;
  const surjective = unhitCodomain.length === 0;
  const verdict: MappingVerdict = injective && surjective ? 'bijective' : injective ? 'injective' : surjective ? 'surjective' : 'into';
  const reasons =
    verdict === 'bijective'
      ? ['Every input has exactly one arrow, no two share an image, and every output is hit.']
      : verdict === 'injective'
        ? [`No two inputs share an image — but ${unhitCodomain.join(', ')} is never hit, so not onto.`]
        : verdict === 'surjective'
          ? ['Every output is hit — but at least two inputs share an image, so not one-to-one.']
          : ['A valid function, but neither one-to-one nor onto.'];
  return { verdict, reasons, multiMapped, unmappedDomain, unhitCodomain, tex: VERDICT_TEX[verdict] };
}

// ---------------------------------------------------------------------------
// Presets (each sets domain + codomain + arrows)
// ---------------------------------------------------------------------------

interface Preset {
  label: string;
  domain: number[];
  codomain: number[];
  edges: [number, number][];
}

export const MAPPING_PRESETS: Record<string, Preset> = {
  into: {
    label: 'Many-one function',
    domain: [1, 2, 3],
    codomain: [10, 20, 30],
    edges: [[1, 10], [2, 10], [3, 30]],
  },
  injective: {
    label: 'Injective (one-to-one)',
    domain: [1, 2, 3],
    codomain: [10, 20, 30, 40],
    edges: [[1, 10], [2, 20], [3, 30]],
  },
  surjective: {
    label: 'Surjective (onto)',
    domain: [1, 2, 3, 4],
    codomain: [10, 20],
    edges: [[1, 10], [2, 10], [3, 20], [4, 20]],
  },
  bijective: {
    label: 'Bijective',
    domain: [1, 2, 3],
    codomain: [10, 20, 30],
    edges: [[1, 10], [2, 20], [3, 30]],
  },
  broken: {
    label: 'Not a function',
    domain: [1, 2, 3],
    codomain: [10, 20, 30],
    edges: [[1, 10], [1, 20], [2, 20]],
  },
};

// ---------------------------------------------------------------------------
// 3D scene content (rendered INSIDE <Canvas>)
// ---------------------------------------------------------------------------

function EdgeTube({
  from,
  to,
  index,
  bad,
}: {
  from: [number, number, number];
  to: [number, number, number];
  index: number;
  bad: boolean;
}) {
  const curve = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const bow = ((index % 3) - 1) * 0.45;
    return new THREE.CubicBezierCurve3(
      a,
      new THREE.Vector3(a.x + 1.7, a.y, 0.35 + bow),
      new THREE.Vector3(b.x - 1.7, b.y, 0.35 + bow),
      b,
    );
  }, [from, to, index]);

  const tube = useMemo(() => new THREE.TubeGeometry(curve, 36, 0.035, 8, false), [curve]);
  useEffect(() => () => tube.dispose(), [tube]);

  const head = useMemo(() => {
    const end = curve.getPoint(1);
    const tan = curve.getTangent(1).normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
    const pos = end.clone().addScaledVector(tan, -0.14);
    return { quat, pos };
  }, [curve]);

  const color = bad ? RED : ORANGE_DARK;
  return (
    <group>
      <mesh geometry={tube}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.25} roughness={0.4} />
      </mesh>
      <mesh position={head.pos} quaternion={head.quat}>
        <coneGeometry args={[0.075, 0.22, 12]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.4} roughness={0.4} />
      </mesh>
    </group>
  );
}

function NodeChip({ value, accent }: { value: number; accent: 'orange' | 'blue' | 'red' | 'gray' }) {
  const ring = accent === 'orange' ? 'border-orange-500 text-orange-700' : accent === 'blue' ? 'border-blue-500 text-blue-700' : accent === 'red' ? 'border-red-500 text-red-600' : 'border-slate-300 text-slate-400';
  return (
    <div className={`pointer-events-none flex h-7 w-7 items-center justify-center rounded-full border-2 bg-white font-mono text-[12px] font-bold shadow ${ring}`}>
      {value}
    </div>
  );
}

export function ArrowMappingLabScene() {
  const domain = useCanvasStore((s) => s.domainValues);
  const codomain = useCanvasStore((s) => s.codomainValues);
  const edges = useCanvasStore((s) => s.mappingEdges);
  const addMappingEdge = useCanvasStore((s) => s.addMappingEdge);

  const [pending, setPending] = useState<number | null>(null);
  const [cursor, setCursor] = useState<THREE.Vector3 | null>(null);

  const controls = useThree((s) => s.controls) as unknown as { enabled: boolean } | null;
  useEffect(() => {
    if (controls) controls.enabled = pending === null;
  }, [controls, pending]);
  useEffect(() => () => {
    if (controls) controls.enabled = true;
  }, [controls]);
  useEffect(() => {
    const up = () => {
      setPending(null);
      setCursor(null);
    };
    window.addEventListener('pointerup', up);
    return () => window.removeEventListener('pointerup', up);
  }, []);

  const report = useMemo(() => validateMapping(domain, codomain, edges), [domain, codomain, edges]);
  const yOfA = useMemo(() => new Map(domain.map((v, i) => [v, nodeY(i, domain.length)])), [domain]);
  const yOfB = useMemo(() => new Map(codomain.map((v, i) => [v, nodeY(i, codomain.length)])), [codomain]);

  const capLenA = Math.max(2.6, (domain.length - 1) * SPACING + 1.7);
  const capLenB = Math.max(2.6, (codomain.length - 1) * SPACING + 1.7);
  const topY = Math.max(capLenA, capLenB) / 2 + 1.1;

  const hitB = useMemo(() => new Set(edges.map((e) => e.to)), [edges]);

  return (
    <group>
      {/* Invisible drag-catch plane (opacity 0 but raycastable) */}
      <mesh
        position={[0, 0, -0.6]}
        onPointerMove={(e) => {
          if (pending !== null) setCursor(e.point.clone());
        }}
      >
        <planeGeometry args={[30, 30]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>

      {/* Set capsules — frosted glass look on white */}
      {(
        [
          { x: AX, len: capLenA, title: 'Set A · Domain', sub: `{${domain.join(', ')}}`, orange: true },
          { x: BX, len: capLenB, title: 'Set B · Co-domain', sub: `{${codomain.join(', ')}}`, orange: false },
        ] as const
      ).map((c) => (
        <group key={c.title} position={[c.x, 0, -0.35]}>
          <mesh>
            <capsuleGeometry args={[1.0, c.len, 8, 28]} />
            <meshPhysicalMaterial
              color="#FFFFFF"
              transparent
              opacity={0.55}
              roughness={0.12}
              metalness={0}
              clearcoat={1}
              clearcoatRoughness={0.15}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          <mesh>
            <capsuleGeometry args={[1.0, c.len, 8, 28]} />
            <meshBasicMaterial color={c.orange ? ORANGE : BLUE} wireframe transparent opacity={0.06} />
          </mesh>
          <LabelPin position={[0, c.len / 2 + 1.35, 0]} zIndexRange={[10, 0]}>
            <div className="pointer-events-none whitespace-nowrap rounded-xl border border-slate-200 bg-white/95 px-3 py-1.5 text-center shadow-md">
              <p className={`text-[12px] font-extrabold ${c.orange ? 'text-orange-700' : 'text-blue-700'}`}>{c.title}</p>
              <p className="font-mono text-[10.5px] text-slate-500">{c.sub}</p>
            </div>
          </LabelPin>
        </group>
      ))}

      {/* Arrows */}
      {edges.map((e, i) => {
        const ya = yOfA.get(e.from);
        const yb = yOfB.get(e.to);
        if (ya === undefined || yb === undefined) return null;
        return (
          <EdgeTube
            key={e.id}
            index={i}
            from={[AX + 0.28, ya, 0]}
            to={[BX - 0.28, yb, 0]}
            bad={report.multiMapped.includes(e.from)}
          />
        );
      })}

      {/* Live drag preview */}
      {pending !== null && cursor && (
        <Line
          points={[
            [AX + 0.28, yOfA.get(pending) ?? 0, 0],
            [cursor.x, cursor.y, 0],
          ]}
          color={ORANGE}
          lineWidth={2}
          dashed
          dashSize={0.14}
          gapSize={0.1}
        />
      )}

      {/* Domain nodes — drag sources */}
      {domain.map((v, i) => {
        const bad = report.multiMapped.includes(v);
        const active = pending === v;
        return (
          <group key={`a-${v}`} position={[AX, nodeY(i, domain.length), 0]}>
            <mesh
              onPointerDown={(e) => {
                e.stopPropagation();
                setPending(v);
              }}
              scale={active ? 1.3 : 1}
            >
              <sphereGeometry args={[0.24, 24, 24]} />
              <meshStandardMaterial
                color={bad ? RED : ORANGE}
                emissive={bad ? RED : ORANGE}
                emissiveIntensity={active ? 0.7 : 0.25}
                roughness={0.3}
              />
            </mesh>
            <LabelPin position={[0, 0, 0]} zIndexRange={[10, 0]}>
              <NodeChip value={v} accent={bad ? 'red' : 'orange'} />
            </LabelPin>
          </group>
        );
      })}

      {/* Co-domain nodes — drop targets */}
      {codomain.map((v, i) => {
        const used = hitB.has(v);
        return (
          <group key={`b-${v}`} position={[BX, nodeY(i, codomain.length), 0]}>
            <mesh
              onPointerUp={(e) => {
                e.stopPropagation();
                if (pending !== null) {
                  addMappingEdge(pending, v);
                  setPending(null);
                  setCursor(null);
                }
              }}
            >
              <sphereGeometry args={[0.24, 24, 24]} />
              <meshStandardMaterial
                color={used ? BLUE : GRAY}
                emissive={used ? BLUE : GRAY}
                emissiveIntensity={0.25}
                roughness={0.3}
              />
            </mesh>
            <LabelPin position={[0, 0, 0]} zIndexRange={[10, 0]}>
              <NodeChip value={v} accent={used ? 'blue' : 'gray'} />
            </LabelPin>
          </group>
        );
      })}

      {/* Verdict HUD */}
      <LabelPin position={[0, topY, 0]} zIndexRange={[10, 0]}>
        <div
          className={`pointer-events-none whitespace-nowrap rounded-2xl border-2 bg-white/95 px-4 py-2 text-center shadow-lg ${
            report.verdict === 'not-function' ? 'border-red-400' : report.verdict === 'bijective' ? 'border-green-500' : 'border-orange-400'
          }`}
        >
          <Katex tex={report.tex} className="text-[14px] font-bold" />
          <p className="font-mono text-[10px] font-semibold text-slate-500">f : A → B · {edges.length} arrow{edges.length === 1 ? '' : 's'}</p>
        </div>
      </LabelPin>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Left panel — presets + manual arrow builder + validator readout
// ---------------------------------------------------------------------------

export function ArrowMappingLabControls() {
  const domain = useCanvasStore((s) => s.domainValues);
  const codomain = useCanvasStore((s) => s.codomainValues);
  const edges = useCanvasStore((s) => s.mappingEdges);
  const setMappingSets = useCanvasStore((s) => s.setMappingSets);
  const setMappingEdges = useCanvasStore((s) => s.setMappingEdges);
  const addMappingEdge = useCanvasStore((s) => s.addMappingEdge);
  const removeMappingEdge = useCanvasStore((s) => s.removeMappingEdge);
  const clearMappingEdges = useCanvasStore((s) => s.clearMappingEdges);

  const [fromSel, setFromSel] = useState<number>(domain[0] ?? 0);
  const [toSel, setToSel] = useState<number>(codomain[0] ?? 0);

  const report = useMemo(() => validateMapping(domain, codomain, edges), [domain, codomain, edges]);
  const range = useMemo(() => [...new Set(edges.map((e) => e.to))].sort((a, b) => a - b), [edges]);

  const applyPreset = (key: string) => {
    const p = MAPPING_PRESETS[key];
    setMappingSets(p.domain, p.codomain);
    setMappingEdges(p.edges.map(([from, to]) => ({ id: uid(), from, to })));
    setFromSel(p.domain[0]);
    setToSel(p.codomain[0]);
  };

  return (
    <div className="space-y-2.5">
      <div className="rounded-2xl border border-slate-200 bg-white p-3">
        <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">One-click demos</p>
        <div className="grid grid-cols-2 gap-1.5">
          {Object.entries(MAPPING_PRESETS).map(([key, p]) => (
            <button
              key={key}
              onClick={() => applyPreset(key)}
              className="rounded-xl border border-slate-200 px-2 py-1.5 text-[11.5px] font-bold text-slate-700 transition hover:border-orange-500 hover:bg-orange-50 hover:text-orange-700"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-orange-500 bg-white p-3 shadow-md shadow-orange-100">
        <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-orange-700">Draw arrow by hand</p>
        <div className="flex items-center gap-1.5">
          <select
            value={fromSel}
            onChange={(e) => setFromSel(Number(e.target.value))}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 font-mono text-[13px] font-bold"
          >
            {domain.map((v) => (
              <option key={v} value={v}>A: {v}</option>
            ))}
          </select>
          <span className="font-bold text-orange-500">→</span>
          <select
            value={toSel}
            onChange={(e) => setToSel(Number(e.target.value))}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 font-mono text-[13px] font-bold"
          >
            {codomain.map((v) => (
              <option key={v} value={v}>B: {v}</option>
            ))}
          </select>
          <button
            onClick={() => addMappingEdge(fromSel, toSel)}
            title="Add / toggle arrow"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-orange-500 text-white hover:bg-orange-600"
          >
            <Plus size={17} strokeWidth={2.5} />
          </button>
        </div>
        <p className="mt-1.5 text-[11px] text-slate-500">Tip: adding an existing arrow removes it (toggle).</p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-3">
        <div className="mb-1.5 flex items-center justify-between">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Arrows ({edges.length})</p>
          <button
            onClick={clearMappingEdges}
            className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-slate-400 hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 size={13} /> Clear
          </button>
        </div>
        {edges.length === 0 && <p className="text-[12px] text-slate-400">No arrows yet — drag in 3D or add above.</p>}
        <div className="flex flex-wrap gap-1.5">
          {edges.map((e) => (
            <button
              key={e.id}
              onClick={() => removeMappingEdge(e.id)}
              title="Click to delete"
              className={`rounded-full border px-2.5 py-1 font-mono text-[12px] font-bold transition ${
                report.multiMapped.includes(e.from)
                  ? 'border-red-400 bg-red-50 text-red-700 hover:bg-red-100'
                  : 'border-orange-300 bg-orange-50 text-orange-700 hover:bg-orange-100'
              }`}
            >
              {e.from} → {e.to} ✕
            </button>
          ))}
        </div>
      </div>

      <div
        className={`rounded-2xl border-2 p-3 ${
          report.verdict === 'not-function' ? 'border-red-400 bg-red-50' : report.verdict === 'bijective' ? 'border-green-500 bg-green-50' : 'border-orange-400 bg-orange-50'
        }`}
      >
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">FunctionValidator · live</p>
        <Katex display tex={report.tex} />
        {report.reasons.map((r, i) => (
          <p key={i} className="mt-1 text-[12px] leading-snug text-slate-700">• {r}</p>
        ))}
        <div className="mt-2 border-t border-slate-200 pt-2">
          <Katex display tex={`\\text{Range} = \\{${range.join(',\\;') || '\\text{—}'}\\} \\subseteq B`} />
          <p className="mt-1 text-[11.5px] leading-snug text-slate-500">
            Range = outputs actually hit{range.length < codomain.length ? ` — ${codomain.filter((v) => !range.includes(v)).join(', ')} in B is never touched` : ' — every dot in B is hit (onto!)'}.
          </p>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Right panel — Concept Intro (Aadhaar / database mapping)
// ---------------------------------------------------------------------------

export function ArrowMappingLabIntro() {
  const domain = useCanvasStore((s) => s.domainValues);
  const codomain = useCanvasStore((s) => s.codomainValues);
  const edges = useCanvasStore((s) => s.mappingEdges);
  const report = useMemo(() => validateMapping(domain, codomain, edges), [domain, codomain, edges]);

  return (
    <div className="p-5">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-2.5 py-1 text-[11px] font-extrabold text-orange-700">
        <Lightbulb size={13} /> CONCEPT INTRO · CH 1.7
      </p>
      <h1 className="mt-2 text-[22px] font-extrabold leading-tight tracking-tight text-slate-900">
        One input, exactly one output
      </h1>
      <p className="mt-1 font-mono text-[12px] text-slate-500">Relations &amp; functions · Samacheer Kalvi Class 10, Ch 1</p>

      <div className="mt-4 space-y-3 text-[13.5px] leading-relaxed text-slate-700">
        <p>
          <strong className="text-slate-900">The big idea.</strong> A <em>relation</em> is any bundle of arrows from one
          set to another. A <em>function</em> is a disciplined relation: <strong className="text-slate-900">every dot
          in Set A (domain) must send out exactly one arrow</strong> into Set B (co-domain). No dot left behind, no dot
          firing twice.
        </p>
        <Katex display tex="f: A \to B \quad \text{every } a \in A \text{ has exactly one image}" />
        <p>
          Then we ask two sharper questions. <strong className="text-slate-900">Injective (one-to-one)?</strong> — no
          two arrows land on the same target. <strong className="text-slate-900">Surjective (onto)?</strong> — every dot
          in B gets hit. Pass both, and the function is <strong className="text-slate-900">bijective</strong>: a perfect
          pairing.
        </p>
      </div>

      <div className="mt-4 grid gap-2.5">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="flex items-center gap-1.5 text-[13px] font-extrabold text-slate-900">
            <Database size={16} className="text-orange-600" /> Database architecture — Aadhaar
          </p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">
            A national ID database maps each <strong>citizen → one Aadhaar number</strong>, and each Aadhaar number
            belongs to exactly one citizen. That is a <strong>bijective</strong> mapping — the gold standard that lets
            the database use the number as a primary key. If two citizens shared one number (many-to-one), lookups
            would collide; if a citizen had two numbers, records would fork.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="flex items-center gap-1.5 text-[13px] font-extrabold text-slate-900">
            <Fingerprint size={16} className="text-orange-600" /> Many-to-one is everywhere too
          </p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">
            Map <strong>students → exam marks</strong>: many students can score 95, and that is still a perfectly valid
            function — just not injective. “Function” only forbids the reverse: one student producing two different
            marks for the same paper.
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-2xl bg-slate-900 p-3.5 text-white">
        <p className="flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-wider text-orange-300">
          <MousePointerClick size={14} /> Try this in the lab
        </p>
        <ol className="mt-1.5 list-decimal space-y-1 pl-5 text-[12.5px] leading-relaxed text-slate-100">
          <li>Drag arrows in 3D from Set A dots to Set B dots. Watch the verdict badge flip live.</li>
          <li>Hit “Not a function”: give one A-dot two arrows. Red tubes mark the violation.</li>
          <li>Hit “Bijective”, then add a 4th dot to B via presets — what breaks, injective or surjective?</li>
          <li>Can you build onto-but-not-one-to-one? (Hint: fewer B-dots than arrows.)</li>
        </ol>
      </div>

      <div className="mt-4 rounded-2xl border border-orange-200 bg-orange-50 p-3.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700">Right now in your scene</p>
        <Katex display tex={report.tex} />
        {report.reasons.map((r, i) => (
          <p key={i} className="mt-1 text-[12.5px] text-slate-700">• {r}</p>
        ))}
        <Katex
          display
          tex={`\\text{Domain } A = \\{${domain.join(',\\;')}\\},\\; B = \\{${codomain.join(',\\;')}\\},\\; \\text{Range} = \\{${[...new Set(edges.map((e) => e.to))].sort((a, b) => a - b).join(',\\;') || '\\text{—}'} \\}`}
        />
      </div>
    </div>
  );
}
