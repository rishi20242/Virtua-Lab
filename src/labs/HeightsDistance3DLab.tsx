import { useMemo } from 'react';
import { Line } from '@react-three/drei';
import LabelPin from '../components/LabelPin';
import { Plane, Eye, Lightbulb, MousePointerClick, RotateCcw } from 'lucide-react';
import Katex from '../components/Katex';
import { useCanvasStore } from '../store/useCanvasStore';

// ---------------------------------------------------------------------------
// CH 6.3 — Heights & Distances: angle of elevation.
// Observer at origin sights the tower top; h = d · tan(θ).
// ---------------------------------------------------------------------------

const ORANGE = '#F97316';
const ORANGE_DARK = '#EA580C';
const BLUE = '#2563EB';
const INK = '#0F172A';

const rad = (deg: number) => (deg * Math.PI) / 180;
const fmt = (n: number) => Number(n.toFixed(2)).toString();

// ---------------------------------------------------------------------------
// 3D scene content (rendered INSIDE <Canvas>)
// ---------------------------------------------------------------------------

export function HeightsDistance3DLabScene() {
  const { distance: d, thetaDeg, showLabels } = useCanvasStore((s) => s.trig);

  const h = d * Math.tan(rad(thetaDeg));
  const hyp = d / Math.cos(rad(thetaDeg));

  const O: [number, number, number] = [0, 0.02, 0];
  const B: [number, number, number] = [d, 0.02, 0];
  const T: [number, number, number] = [d, h, 0];

  // Angle arc at the observer (radius 1.0, in the z=0 plane)
  const arc = useMemo(() => {
    const pts: [number, number, number][] = [];
    const N = 24;
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * rad(thetaDeg);
      pts.push([Math.cos(a) * 1.0, 0.02 + Math.sin(a) * 1.0, 0]);
    }
    return pts;
  }, [thetaDeg]);

  const arcLabel = useMemo<[number, number, number]>(() => {
    const mid = rad(thetaDeg) / 2;
    return [Math.cos(mid) * 1.45, 0.02 + Math.sin(mid) * 1.45, 0];
  }, [thetaDeg]);

  return (
    <group>
      {/* Runway strip under the observer */}
      <mesh position={[-1.6, 0.0, 0]}>
        <boxGeometry args={[3.4, 0.08, 1.4]} />
        <meshStandardMaterial color="#CBD5E1" roughness={0.9} />
      </mesh>

      {/* Observer — dark marker with eye dot */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, 0.35, 0]}>
          <sphereGeometry args={[0.22, 24, 24]} />
          <meshStandardMaterial color={INK} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.08, 0]}>
          <cylinderGeometry args={[0.1, 0.14, 0.16, 16]} />
          <meshStandardMaterial color={INK} roughness={0.6} />
        </mesh>
      </group>

      {/* Tower — slate shaft + orange roof + beacon at sight point T */}
      <group position={[d, 0, 0]}>
        <mesh position={[0, h / 2, 0]}>
          <boxGeometry args={[1.7, Math.max(h, 0.01), 1.7]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.85} />
        </mesh>
        {/* floor lines for scale */}
        {Array.from({ length: Math.max(0, Math.floor(h)) }, (_, i) => (
          <mesh key={i} position={[0, i + 1, 0]}>
            <boxGeometry args={[1.74, 0.03, 1.74]} />
            <meshStandardMaterial color="#94A3B8" roughness={0.8} />
          </mesh>
        ))}
        <mesh position={[0, h + 0.08, 0]}>
          <boxGeometry args={[1.95, 0.16, 1.95]} />
          <meshStandardMaterial color={ORANGE} roughness={0.6} />
        </mesh>
        <mesh position={[0, h, 0]}>
          <sphereGeometry args={[0.13, 20, 20]} />
          <meshStandardMaterial color={ORANGE_DARK} emissive={ORANGE} emissiveIntensity={0.9} roughness={0.3} />
        </mesh>
      </group>

      {/* Right triangle: adjacent (blue), opposite (orange), hypotenuse (ink) */}
      <Line points={[O, B]} color={BLUE} lineWidth={3} />
      <Line points={[B, T]} color={ORANGE} lineWidth={4} />
      <Line points={[O, T]} color={INK} lineWidth={3} />
      {/* right-angle marker at base */}
      <Line
        points={[
          [d - 0.35, 0.02, 0],
          [d - 0.35, 0.37, 0],
          [d, 0.37, 0],
        ]}
        color={INK}
        lineWidth={2}
      />
      {/* angle arc at observer */}
      <Line points={arc} color={ORANGE} lineWidth={3} />

      {showLabels && (
        <>
          <LabelPin position={arcLabel} zIndexRange={[10, 0]}>
            <div className="whitespace-nowrap rounded-lg border border-orange-300 bg-white/95 px-2 py-0.5 shadow-md">
              <Katex tex={`\\theta = ${fmt(thetaDeg)}^{\\circ}`} className="text-[12px] font-bold" />
            </div>
          </LabelPin>
          <LabelPin position={[d / 2, -0.35, 0]} zIndexRange={[10, 0]}>
            <div className="whitespace-nowrap rounded-lg border border-blue-300 bg-white/95 px-2 py-0.5 shadow-md">
              <p className="font-mono text-[11px] font-bold text-blue-700">adjacent d = {fmt(d)}</p>
            </div>
          </LabelPin>
          <LabelPin position={[d + 1.35, h / 2, 0]} zIndexRange={[10, 0]}>
            <div className="whitespace-nowrap rounded-lg border border-orange-300 bg-white/95 px-2 py-0.5 text-center shadow-md">
              <p className="font-mono text-[11px] font-bold text-orange-700">opposite h = {fmt(h)}</p>
            </div>
          </LabelPin>
          <LabelPin position={[0, 1.05, 0]} zIndexRange={[10, 0]}>
            <div className="whitespace-nowrap rounded-lg border border-slate-300 bg-white/95 px-2 py-0.5 shadow-md">
              <p className="text-[11px] font-bold text-slate-700">You · observer</p>
            </div>
          </LabelPin>
          {/* Floating formula card near the line of sight */}
          <LabelPin position={[d * 0.42, h * 0.42 + 0.9, 0]} zIndexRange={[10, 0]}>
            <div className="whitespace-nowrap rounded-2xl border-2 border-orange-400 bg-white/95 px-3.5 py-2 text-center shadow-lg">
              <Katex tex="\tan(\theta) = \frac{\text{Opposite}}{\text{Adjacent}}" className="text-[13px] font-bold" />
              <Katex
                tex={`h = ${fmt(d)} \times \tan(${fmt(thetaDeg)}^{\circ}) = ${fmt(h)}`}
                className="mt-0.5 block font-mono text-[12px] font-bold text-orange-700"
              />
              <p className="font-mono text-[10px] text-slate-500">sight length = {fmt(hyp)}</p>
            </div>
          </LabelPin>
        </>
      )}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Left panel — distance / angle + live trig readout
// ---------------------------------------------------------------------------

function Slider({
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block rounded-2xl border border-slate-200 bg-white p-3">
      <span className="mb-0.5 flex items-center justify-between text-[11px] font-bold text-slate-600">
        <span>{label}</span>
        <span className="rounded bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] text-slate-900 ring-1 ring-slate-200">
          {fmt(value)}{unit}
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

export function HeightsDistance3DLabControls() {
  const trig = useCanvasStore((s) => s.trig);
  const setTrig = useCanvasStore((s) => s.setTrig);
  const resetTrig = useCanvasStore((s) => s.resetTrig);

  const h = trig.distance * Math.tan(rad(trig.thetaDeg));
  const hyp = trig.distance / Math.cos(rad(trig.thetaDeg));

  return (
    <div className="space-y-2.5">
      <Slider label="Distance from base (adjacent)" value={trig.distance} min={2} max={8} step={0.1} unit=" m" onChange={(v) => setTrig({ distance: v })} />
      <Slider label="Angle of Elevation (θ)" value={trig.thetaDeg} min={5} max={60} step={0.5} unit="°" onChange={(v) => setTrig({ thetaDeg: v })} />

      <button
        onClick={() => setTrig({ showLabels: !trig.showLabels })}
        className={`w-full rounded-xl border py-2 text-[12px] font-bold transition ${
          trig.showLabels
            ? 'border-orange-500 bg-orange-50 text-orange-700'
            : 'border-slate-200 bg-white text-slate-500 hover:border-orange-300'
        }`}
      >
        Formula labels: {trig.showLabels ? 'ON' : 'OFF'}
      </button>

      <div className="rounded-2xl border border-orange-200 bg-orange-50 p-3">
        <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700">Live solution</p>
        <Katex display tex={`\\tan(${fmt(trig.thetaDeg)}^{\\circ}) = ${fmt(Math.tan(rad(trig.thetaDeg)))}`} />
        <Katex display tex={`h = ${fmt(trig.distance)} \\times ${fmt(Math.tan(rad(trig.thetaDeg)))} = ${fmt(h)}\\text{ m}`} />
        <Katex display tex={`\\text{sight} = \\frac{${fmt(trig.distance)}}{\\cos(${fmt(trig.thetaDeg)}^{\\circ})} = ${fmt(hyp)}\\text{ m}`} />
      </div>

      <button
        onClick={resetTrig}
        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-[12px] font-bold text-slate-600 hover:border-orange-400 hover:text-orange-600"
      >
        <RotateCcw size={14} /> Reset observer
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Right panel — Concept Intro (aviation glide slope)
// ---------------------------------------------------------------------------

export function HeightsDistance3DLabIntro() {
  const { distance: d, thetaDeg } = useCanvasStore((s) => s.trig);
  const h = d * Math.tan(rad(thetaDeg));

  return (
    <div className="p-5">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-2.5 py-1 text-[11px] font-extrabold text-orange-700">
        <Lightbulb size={13} /> CONCEPT INTRO · CH 6.3
      </p>
      <h1 className="mt-2 text-[22px] font-extrabold leading-tight tracking-tight text-slate-900">
        Look up at an angle, read off the height
      </h1>
      <p className="mt-1 font-mono text-[12px] text-slate-500">Heights &amp; distances · Samacheer Kalvi Class 10, Ch 6</p>

      <div className="mt-4 space-y-3 text-[13.5px] leading-relaxed text-slate-700">
        <p>
          <strong className="text-slate-900">The big idea.</strong> Stand back from a tower and sight its top. Your
          eye, the tower base, and the tower top form a <strong className="text-slate-900">right triangle</strong> you
          can never climb — but you can solve it. The angle between the flat ground and your line of sight is the{' '}
          <em>angle of elevation</em> <Katex tex="\theta" />; look down from the top instead and you get the{' '}
          <em>angle of depression</em> (same size, alternate interior angles).
        </p>
        <Katex display tex="\tan(\theta) = \frac{\text{Opposite}}{\text{Adjacent}} \;\Rightarrow\; h = d \cdot \tan(\theta)" />
        <p>
          Tangent is the hero here: it converts an easy ground measurement (<Katex tex="d" />, a tape) plus an easy
          angle (<Katex tex="\theta" />, a clinometer) into an impossible vertical measurement (<Katex tex="h" />).
        </p>
      </div>

      <div className="mt-4 grid gap-2.5">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="flex items-center gap-1.5 text-[13px] font-extrabold text-slate-900">
            <Plane size={16} className="text-orange-600" /> Aviation — the 3° glide slope
          </p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">
            Airliners land on a fixed <strong>3° glide slope</strong>: the angle of depression from the aircraft to the
            runway threshold. Since <Katex tex="\tan(3^{\circ}) \approx 0.052" />, every nautical mile of distance
            (~6000 ft) must shed ~320 ft of altitude. Controllers and autopilots solve <Katex tex="h = d\tan\theta" />{' '}
            continuously — the orange hypotenuse in your scene <em>is</em> the glide path.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="flex items-center gap-1.5 text-[13px] font-extrabold text-slate-900">
            <Eye size={16} className="text-orange-600" /> Depression = elevation, flipped
          </p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">
            A lifeguard atop the tower looking down at you measures a depression angle — draw the horizontal from her
            eyes and you’ll see it equals your elevation angle. One triangle, two stories.
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-2xl bg-slate-900 p-3.5 text-white">
        <p className="flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-wider text-orange-300">
          <MousePointerClick size={14} /> Try this in the lab
        </p>
        <ol className="mt-1.5 list-decimal space-y-1 pl-5 text-[12.5px] leading-relaxed text-slate-100">
          <li>Fix θ = 45°. What is h compared to d? (Why must that be so?)</li>
          <li>Fix d, sweep θ from 5° to 60°. Does the tower grow linearly? Check the readout.</li>
          <li>Set a 3° glide slope (θ = 3° is below the slider — imagine it): how far out must a plane be at h = 1000 m?</li>
        </ol>
      </div>

      <div className="mt-4 rounded-2xl border border-orange-200 bg-orange-50 p-3.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700">Right now in your scene</p>
        <Katex display tex={`h = ${fmt(d)} \\times \\tan(${fmt(thetaDeg)}^{\\circ}) = ${fmt(h)}\\text{ m}`} />
      </div>
    </div>
  );
}
