import { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { Line } from '@react-three/drei';
import LabelPin from '../components/LabelPin';
import { Map, Lightbulb, MousePointerClick, RotateCcw } from 'lucide-react';
import Katex from '../components/Katex';
import { useCanvasStore } from '../store/useCanvasStore';

// ---------------------------------------------------------------------------
// CH 5.2 — Shoelace formula: area of a polygon from its coordinates.
// Drag 4 vertices on a Cartesian grid; watch Σ₁ − Σ₂ live.
// ---------------------------------------------------------------------------

const ORANGE = '#F97316';
const BLUE = '#2563EB';
const INK = '#0F172A';
const GRID = 5;

const fmt = (n: number) => {
  const r = Number(n.toFixed(2));
  return Object.is(r, -0) ? '0' : r.toString();
};

export interface ShoelaceResult {
  sum1: number;
  sum2: number;
  area: number;
}

/** Pure engine — shoelace sum over a closed vertex loop. */
export function shoelaceArea(pts: [number, number][]): ShoelaceResult {
  const n = pts.length;
  let sum1 = 0;
  let sum2 = 0;
  for (let i = 0; i < n; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % n];
    sum1 += x1 * y2;
    sum2 += x2 * y1;
  }
  return { sum1, sum2, area: Math.abs(sum1 - sum2) / 2 };
}

// ---------------------------------------------------------------------------
// 3D scene content (rendered INSIDE <Canvas>)
// ---------------------------------------------------------------------------

export function ShoelaceAreaLabScene() {
  const points = useCanvasStore((s) => s.shoelace.points);
  const setShoelacePoint = useCanvasStore((s) => s.setShoelacePoint);
  const [dragging, setDragging] = useState<number | null>(null);

  const controls = useThree((s) => s.controls) as unknown as { enabled: boolean } | null;
  useEffect(() => {
    if (controls) controls.enabled = dragging === null;
  }, [controls, dragging]);
  useEffect(() => () => {
    if (controls) controls.enabled = true;
  }, [controls]);
  useEffect(() => {
    const up = () => setDragging(null);
    window.addEventListener('pointerup', up);
    return () => window.removeEventListener('pointerup', up);
  }, []);

  const result = useMemo(() => shoelaceArea(points), [points]);

  const gridPairs = useMemo(() => {
    const pairs: [[number, number, number], [number, number, number]][] = [];
    for (let i = -GRID; i <= GRID; i++) {
      pairs.push([[i, -GRID, -0.02], [i, GRID, -0.02]]);
      pairs.push([[-GRID, i, -0.02], [GRID, i, -0.02]]);
    }
    return pairs;
  }, []);

  const shape = useMemo(() => {
    const sh = new THREE.Shape();
    points.forEach(([x, y], i) => {
      if (i === 0) sh.moveTo(x, y);
      else sh.lineTo(x, y);
    });
    sh.closePath();
    return sh;
  }, [points]);

  const loop: [number, number, number][] = useMemo(
    () => [...points.map(([x, y]) => [x, y, 0] as [number, number, number]), [points[0][0], points[0][1], 0]],
    [points],
  );

  const centroid = useMemo<[number, number, number]>(() => {
    const cx = points.reduce((s, p) => s + p[0], 0) / points.length;
    const cy = points.reduce((s, p) => s + p[1], 0) / points.length;
    return [cx, cy, 0.1];
  }, [points]);

  const snap = (v: number) => THREE.MathUtils.clamp(Math.round(v * 2) / 2, -GRID, GRID);

  return (
    <group>
      {/* Cartesian grid backdrop */}
      {gridPairs.map(([a, b], i) => (
        <Line key={i} points={[a, b]} color="#E2E8F0" lineWidth={1} />
      ))}
      {/* axes */}
      <Line points={[[-GRID - 0.6, 0, 0], [GRID + 0.6, 0, 0]]} color={INK} lineWidth={2.5} />
      <Line points={[[0, -GRID - 0.6, 0], [0, GRID + 0.6, 0]]} color={INK} lineWidth={2.5} />
      <mesh position={[GRID + 0.85, 0, 0]} rotation-z={-Math.PI / 2}>
        <coneGeometry args={[0.12, 0.3, 12]} />
        <meshStandardMaterial color={INK} />
      </mesh>
      <mesh position={[0, GRID + 0.85, 0]}>
        <coneGeometry args={[0.12, 0.3, 12]} />
        <meshStandardMaterial color={INK} />
      </mesh>
      <LabelPin position={[GRID + 0.85, -0.45, 0]} zIndexRange={[10, 0]}>
        <div className="pointer-events-none font-mono text-[13px] font-extrabold text-slate-800">x</div>
      </LabelPin>
      <LabelPin position={[0.4, GRID + 0.85, 0]} zIndexRange={[10, 0]}>
        <div className="pointer-events-none font-mono text-[13px] font-extrabold text-slate-800">y</div>
      </LabelPin>

      {/* invisible drag-catch plane */}
      <mesh
        position={[0, 0, -0.3]}
        onPointerMove={(e) => {
          if (dragging !== null) setShoelacePoint(dragging, snap(e.point.x), snap(e.point.y));
        }}
      >
        <planeGeometry args={[30, 30]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>

      {/* polygon fill + lace */}
      <mesh position={[0, 0, -0.01]}>
        <shapeGeometry args={[shape]} />
        <meshStandardMaterial color={ORANGE} transparent opacity={0.22} side={THREE.DoubleSide} roughness={0.9} />
      </mesh>
      <Line points={loop} color={INK} lineWidth={3} />

      {/* draggable vertices */}
      {points.map(([x, y], i) => (
        <group key={i} position={[x, y, 0]}>
          <mesh
            onPointerDown={(e) => {
              e.stopPropagation();
              setDragging(i);
            }}
          >
            <sphereGeometry args={[0.2, 24, 24]} />
            <meshStandardMaterial
              color={ORANGE}
              emissive={ORANGE}
              emissiveIntensity={dragging === i ? 0.8 : 0.3}
              roughness={0.3}
            />
          </mesh>
          <LabelPin position={[0, 0.5, 0]} zIndexRange={[10, 0]}>
            <div className="pointer-events-none whitespace-nowrap rounded-lg border border-orange-400 bg-white/95 px-1.5 py-0.5 text-center shadow-md">
              <p className="text-[11px] font-extrabold text-orange-700">P{i + 1}</p>
              <p className="font-mono text-[10px] text-slate-600">
                ({fmt(x)}, {fmt(y)})
              </p>
            </div>
          </LabelPin>
        </group>
      ))}

      {/* live area badge at centroid */}
      <LabelPin position={centroid} zIndexRange={[10, 0]}>
        <div className="pointer-events-none whitespace-nowrap rounded-2xl border-2 border-orange-500 bg-white/95 px-3.5 py-1.5 text-center shadow-lg">
          <Katex tex={`A = ${fmt(result.area)}`} className="text-[15px] font-bold" />
          <p className="font-mono text-[10px] text-slate-500">sq units</p>
        </div>
      </LabelPin>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Left panel — live cross-multiplication matrix + formula
// ---------------------------------------------------------------------------

export function ShoelaceAreaLabControls() {
  const points = useCanvasStore((s) => s.shoelace.points);
  const resetShoelace = useCanvasStore((s) => s.resetShoelace);

  const result = useMemo(() => shoelaceArea(points), [points]);
  const n = points.length;

  return (
    <div className="space-y-2.5">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <table className="w-full font-mono text-[12px]">
          <thead>
            <tr className="bg-slate-50 text-[10.5px] uppercase tracking-wide text-slate-500">
              <th className="px-2 py-1.5 text-left">i</th>
              <th className="px-2 py-1.5 text-right">xᵢ·yᵢ₊₁</th>
              <th className="px-2 py-1.5 text-right">xᵢ₊₁·yᵢ</th>
            </tr>
          </thead>
          <tbody>
            {points.map(([x1, y1], i) => {
              const [x2, y2] = points[(i + 1) % n];
              return (
                <tr key={i} className="border-t border-slate-100">
                  <td className="px-2 py-1 font-bold text-slate-700">
                    P{i + 1} <span className="font-normal text-slate-400">({fmt(x1)},{fmt(y1)})</span>
                  </td>
                  <td className="px-2 py-1 text-right font-bold text-orange-600">{fmt(x1 * y2)}</td>
                  <td className="px-2 py-1 text-right font-bold text-blue-600">{fmt(x2 * y1)}</td>
                </tr>
              );
            })}
            <tr className="border-t-2 border-slate-200 bg-slate-50 font-bold">
              <td className="px-2 py-1.5">Σ</td>
              <td className="px-2 py-1.5 text-right text-orange-700">{fmt(result.sum1)}</td>
              <td className="px-2 py-1.5 text-right text-blue-700">{fmt(result.sum2)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="rounded-2xl border-2 border-orange-400 bg-orange-50 p-3">
        <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700">Live shoelace</p>
        <Katex
          display
          tex={`A = \\tfrac{1}{2}\\lvert ${fmt(result.sum1)} - ${fmt(result.sum2)} \\rvert = ${fmt(result.area)}`}
        />
      </div>

      <button
        onClick={resetShoelace}
        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-[12px] font-bold text-slate-600 hover:border-orange-400 hover:text-orange-600"
      >
        <RotateCcw size={14} /> Reset polygon
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Right panel — Concept Intro (drone surveying)
// ---------------------------------------------------------------------------

export function ShoelaceAreaLabIntro() {
  const points = useCanvasStore((s) => s.shoelace.points);
  const result = useMemo(() => shoelaceArea(points), [points]);

  return (
    <div className="p-5">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-2.5 py-1 text-[11px] font-extrabold text-orange-700">
        <Lightbulb size={13} /> CONCEPT INTRO · CH 5.2
      </p>
      <h1 className="mt-2 text-[22px] font-extrabold leading-tight tracking-tight text-slate-900">
        Lace the corners, read off the acres
      </h1>
      <p className="mt-1 font-mono text-[12px] text-slate-500">Coordinate geometry · Samacheer Kalvi Class 10, Ch 5</p>

      <div className="mt-4 space-y-3 text-[13.5px] leading-relaxed text-slate-700">
        <p>
          <strong className="text-slate-900">The big idea.</strong> List a polygon’s corners in order — clockwise or
          anticlockwise — then cross-multiply neighbours <em>down one diagonal</em>, then <em>up the other</em>. Half
          the absolute difference is the exact area, no matter how crooked the plot:
        </p>
        <Katex display tex="A = \tfrac{1}{2}\lvert \Sigma_{\searrow} - \Sigma_{\nearrow} \rvert" />
        <p>
          The name comes from the criss-cross pattern the multiplications make — like lacing a shoe. Each{' '}
          <Katex tex="x_i y_{i+1}" /> term is secretly the signed area of a trapezoid under that edge; adding them with
          alternating signs cancels everything outside the polygon and keeps everything inside.
        </p>
      </div>

      <div className="mt-4 grid gap-2.5">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="flex items-center gap-1.5 text-[13px] font-extrabold text-slate-900">
            <Map size={16} className="text-orange-600" /> Surveying — drones over farmland
          </p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">
            A survey drone GPS-tags the corners of an irregular field, then the mapping software runs this exact
            formula to report acreage for land records and crop insurance. Your draggable orange dots <em>are</em> the
            drone’s waypoints — every drag re-runs the surveyor’s computation live.
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-2xl bg-slate-900 p-3.5 text-white">
        <p className="flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-wider text-orange-300">
          <MousePointerClick size={14} /> Try this in the lab
        </p>
        <ol className="mt-1.5 list-decimal space-y-1 pl-5 text-[12.5px] leading-relaxed text-slate-100">
          <li>Drag one vertex across an edge so the polygon self-intersects (a bow-tie). What happens to the area?</li>
          <li>Arrange the dots as a perfect rectangle. Verify against length × breadth.</li>
          <li>Why must the vertices stay in order? Swap two rows of the matrix mentally.</li>
        </ol>
      </div>

      <div className="mt-4 rounded-2xl border border-orange-200 bg-orange-50 p-3.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700">Right now in your survey</p>
        <Katex
          display
          tex={`A = \\tfrac{1}{2}\\lvert ${fmt(result.sum1)} - ${fmt(result.sum2)} \\rvert = ${fmt(result.area)}`}
        />
      </div>
    </div>
  );
}
