import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import LabelPin from '../components/LabelPin';
import { Package, Factory, Lightbulb, MousePointerClick, RotateCcw } from 'lucide-react';
import Katex from '../components/Katex';
import { useCanvasStore } from '../store/useCanvasStore';

// ---------------------------------------------------------------------------
// CH 7.2 — Mensuration: surface area via 2D nets.
// A right circular cylinder unrolls into a rectangle (CSA) + two circles.
// ---------------------------------------------------------------------------

const ORANGE = '#F97316';
const BLUE = '#2563EB';
const GREEN = '#16A34A';

const smooth = (t: number) => t * t * (3 - 2 * t);
const fmt = (n: number) => Number(n.toFixed(2)).toString();

/**
 * Lateral surface morphed between two honest states:
 *  t=0 → closed tube:  (r·sinθ, y, r·cosθ)
 *  t=1 → flat sheet on the tangent plane z=r: (r·(θ−π), y, r),
 *        width exactly 2πr, height h. No stretching — pure unroll feel.
 */
function buildLateralGeometry(r: number, h: number, t: number, segments = 72): THREE.BufferGeometry {
  const e = smooth(THREE.MathUtils.clamp(t, 0, 1));
  const positions = new Float32Array((segments + 1) * 2 * 3);
  const index: number[] = [];
  for (let i = 0; i <= segments; i++) {
    const th = (i / segments) * Math.PI * 2;
    const cx = r * Math.sin(th);
    const cz = r * Math.cos(th);
    const fx = r * (th - Math.PI);
    const fz = r;
    const x = cx + (fx - cx) * e;
    const z = cz + (fz - cz) * e;
    positions[(i * 2) * 3] = x;
    positions[(i * 2) * 3 + 1] = h / 2;
    positions[(i * 2) * 3 + 2] = z;
    positions[(i * 2 + 1) * 3] = x;
    positions[(i * 2 + 1) * 3 + 1] = -h / 2;
    positions[(i * 2 + 1) * 3 + 2] = z;
    if (i < segments) {
      const a = i * 2;
      index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------------------
// 3D scene content (rendered INSIDE <Canvas>)
// ---------------------------------------------------------------------------

export function SolidUnfolderLabScene() {
  const { r, h, unfold, showLabels, showCaps } = useCanvasStore((s) => s.cylinder);
  const e = smooth(unfold);

  const lateral = useMemo(() => buildLateralGeometry(r, h, unfold), [r, h, unfold]);
  useEffect(() => () => lateral.dispose(), [lateral]);

  const spread = Math.PI * r + r + 0.7;
  const topPos = useMemo(
    () => new THREE.Vector3(0, h / 2, 0).lerp(new THREE.Vector3(spread, h / 2, 0), e),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [r, h, unfold],
  );
  const bottomPos = useMemo(
    () => new THREE.Vector3(0, -h / 2, 0).lerp(new THREE.Vector3(-spread, -h / 2, 0), e),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [r, h, unfold],
  );

  const csa = 2 * Math.PI * r * h;
  const ba = Math.PI * r * r;

  return (
    <group>
      {/* Curved surface — orange sheet */}
      <mesh geometry={lateral}>
        <meshStandardMaterial
          color={ORANGE}
          transparent
          opacity={0.88}
          side={THREE.DoubleSide}
          roughness={0.7}
          metalness={0}
        />
      </mesh>

      {showCaps && (
        <>
          <mesh position={topPos} rotation-x={-Math.PI / 2}>
            <circleGeometry args={[r, 56]} />
            <meshStandardMaterial color={BLUE} transparent opacity={0.85} side={THREE.DoubleSide} roughness={0.7} />
          </mesh>
          <mesh position={bottomPos} rotation-x={Math.PI / 2}>
            <circleGeometry args={[r, 56]} />
            <meshStandardMaterial color={GREEN} transparent opacity={0.85} side={THREE.DoubleSide} roughness={0.7} />
          </mesh>
        </>
      )}

      {/* HUD labels floating over their parts */}
      {showLabels && (
        <>
          <LabelPin position={[0, 0, r + 0.3]} zIndexRange={[10, 0]}>
            <div className="whitespace-nowrap rounded-xl border border-orange-300 bg-white/95 px-2.5 py-1.5 text-center shadow-md">
              <Katex tex="2\pi r h" className="text-[13px] font-bold" />
              <p className="font-mono text-[10px] font-semibold text-orange-700">
                CSA = {fmt(csa)}
              </p>
            </div>
          </LabelPin>
          {showCaps && (
            <>
              <LabelPin position={[topPos.x, topPos.y + 0.45, topPos.z]} zIndexRange={[10, 0]}>
                <div className="whitespace-nowrap rounded-xl border border-blue-300 bg-white/95 px-2.5 py-1 text-center shadow-md">
                  <Katex tex="\pi r^2" className="text-[12px] font-bold" />
                  <p className="font-mono text-[10px] font-semibold text-blue-700">top = {fmt(ba)}</p>
                </div>
              </LabelPin>
              <LabelPin position={[bottomPos.x, bottomPos.y - 0.45, bottomPos.z]} zIndexRange={[10, 0]}>
                <div className="whitespace-nowrap rounded-xl border border-green-300 bg-white/95 px-2.5 py-1 text-center shadow-md">
                  <Katex tex="\pi r^2" className="text-[12px] font-bold" />
                  <p className="font-mono text-[10px] font-semibold text-green-700">base = {fmt(ba)}</p>
                </div>
              </LabelPin>
            </>
          )}
        </>
      )}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Left panel — radius / height / unfold + live area readout
// ---------------------------------------------------------------------------

function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  accent = false,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  accent?: boolean;
}) {
  return (
    <label className={`block rounded-2xl border bg-white p-3 ${accent ? 'border-orange-500 shadow-md shadow-orange-100' : 'border-slate-200'}`}>
      <span className="mb-0.5 flex items-center justify-between text-[11px] font-bold text-slate-600">
        <span className={accent ? 'text-[12.5px] text-orange-700' : ''}>{label}</span>
        <span className="rounded bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] text-slate-900 ring-1 ring-slate-200">
          {accent ? `${Math.round(value * 100)}%` : fmt(value)}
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

export function SolidUnfolderLabControls() {
  const cylinder = useCanvasStore((s) => s.cylinder);
  const setCylinder = useCanvasStore((s) => s.setCylinder);
  const resetCylinder = useCanvasStore((s) => s.resetCylinder);

  const { r, h } = cylinder;
  const csa = 2 * Math.PI * r * h;
  const ba = Math.PI * r * r;
  const tsa = csa + 2 * ba;

  return (
    <div className="space-y-2.5">
      <Slider label="Unfold to 2D Net" value={cylinder.unfold} min={0} max={1} step={0.01} onChange={(v) => setCylinder({ unfold: v })} accent />
      <Slider label="Radius  (r)" value={r} min={0.5} max={2.2} step={0.05} onChange={(v) => setCylinder({ r: v })} />
      <Slider label="Height  (h)" value={h} min={1} max={4} step={0.05} onChange={(v) => setCylinder({ h: v })} />

      <div className="flex gap-2">
        {(
          [
            ['showLabels', 'Formula labels'],
            ['showCaps', 'Top + base'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setCylinder({ [key]: !cylinder[key] })}
            className={`flex-1 rounded-xl border py-2 text-[12px] font-bold transition ${
              cylinder[key]
                ? 'border-orange-500 bg-orange-50 text-orange-700'
                : 'border-slate-200 bg-white text-slate-500 hover:border-orange-300'
            }`}
          >
            {label}: {cylinder[key] ? 'ON' : 'OFF'}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-orange-200 bg-orange-50 p-3">
        <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700">Live surface area</p>
        <Katex display tex={`\\text{CSA} = 2\\pi r h = ${fmt(csa)}`} />
        <Katex display tex={`\\text{Base} = \\pi r^2 = ${fmt(ba)}`} />
        <Katex display tex={`\\text{TSA} = 2\\pi r(h+r) = ${fmt(tsa)}`} />
      </div>

      <button
        onClick={resetCylinder}
        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-[12px] font-bold text-slate-600 hover:border-orange-400 hover:text-orange-600"
      >
        <RotateCcw size={14} /> Reset cylinder
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Right panel — Concept Intro (packaging engineering)
// ---------------------------------------------------------------------------

export function SolidUnfolderLabIntro() {
  const { r, h } = useCanvasStore((s) => s.cylinder);
  const csa = 2 * Math.PI * r * h;
  const tsa = 2 * Math.PI * r * (h + r);

  return (
    <div className="p-5">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-2.5 py-1 text-[11px] font-extrabold text-orange-700">
        <Lightbulb size={13} /> CONCEPT INTRO · CH 7.2
      </p>
      <h1 className="mt-2 text-[22px] font-extrabold leading-tight tracking-tight text-slate-900">
        Cans are rectangles in disguise
      </h1>
      <p className="mt-1 font-mono text-[12px] text-slate-500">Surface area &amp; nets · Samacheer Kalvi Class 10, Ch 7</p>

      <div className="mt-4 space-y-3 text-[13.5px] leading-relaxed text-slate-700">
        <p>
          <strong className="text-slate-900">The big idea.</strong> <em>Surface area</em> is just the answer to: “how
          much flat material would I need to wrap this solid?” Peel the label off a soup can and it becomes a plain{' '}
          <strong className="text-slate-900">rectangle</strong>. That flattened shape is called a <em>net</em> — and the
          area of the net <em>is</em> the surface area.
        </p>
        <Katex display tex="\text{CSA of cylinder} = 2\pi r h" />
        <p>
          Why? The rectangle’s height is the can’s height <Katex tex="h" />, and its width is the distance once around
          the can — the circumference <Katex tex="2\pi r" />. Add the two circular lids (<Katex tex="\pi r^2" /> each)
          and you get the total:
        </p>
        <Katex display tex="\text{TSA} = 2\pi r h + 2\pi r^2 = 2\pi r(h+r)" />
      </div>

      <div className="mt-4 grid gap-2.5">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="flex items-center gap-1.5 text-[13px] font-extrabold text-slate-900">
            <Factory size={16} className="text-orange-600" /> Packaging engineering — soup cans
          </p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">
            A factory never builds a can in 3D. It stamps a <strong>flat rectangle</strong> out of tin sheet, rolls it
            into a tube, then crimps on <strong>two flat circles</strong>. Knowing the net means knowing exactly how
            much metal each can costs. Drag the Unfold slider: at 100% you are looking at the factory’s cutting sheet.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="flex items-center gap-1.5 text-[13px] font-extrabold text-slate-900">
            <Package size={16} className="text-orange-600" /> Sheet metal &amp; paper cups
          </p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">
            The same trick runs the whole industry: conical paper cups are cut from a flat circular <em>sector</em>,
            ducts and pipes from rectangles. Change r and h in the controls and watch the cutting sheet grow — that
            growth, in square units, is the price tag.
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-2xl bg-slate-900 p-3.5 text-white">
        <p className="flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-wider text-orange-300">
          <MousePointerClick size={14} /> Try this in the lab
        </p>
        <ol className="mt-1.5 list-decimal space-y-1 pl-5 text-[12.5px] leading-relaxed text-slate-100">
          <li>Drag Unfold from 0% to 100% slowly. Which part is the rectangle? Which are the circles?</li>
          <li>Double the radius r. Does the sheet get twice as wide — or twice as costly? (Check the CSA readout.)</li>
          <li>Hide the caps. What single formula now covers everything you see?</li>
        </ol>
      </div>

      <div className="mt-4 rounded-2xl border border-orange-200 bg-orange-50 p-3.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700">Right now in your scene</p>
        <Katex display tex={`\\text{CSA} = 2\\pi(${fmt(r)})(${fmt(h)}) = ${fmt(csa)}`} />
        <Katex display tex={`\\text{TSA} = ${fmt(tsa)}`} />
      </div>
    </div>
  );
}
