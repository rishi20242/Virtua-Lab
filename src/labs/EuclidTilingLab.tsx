import { useMemo } from 'react';
import { Line } from '@react-three/drei';
import LabelPin from '../components/LabelPin';
import { LayoutGrid, Lightbulb, MousePointerClick, RotateCcw, StepForward, Play, History } from 'lucide-react';
import Katex from '../components/Katex';
import ValidatedNumberField from '../components/ValidatedNumberField';
import { useCanvasStore } from '../store/useCanvasStore';

// ---------------------------------------------------------------------------
// CH 2.2 — Euclid's Division Lemma as square packing.
// a×b room → cut largest squares repeatedly; smallest square = HCF(a, b).
// ---------------------------------------------------------------------------

const INK = '#0F172A';
const ORANGE = '#F97316';
const PALETTE = ['#F97316', '#2563EB', '#16A34A', '#9333A6', '#CA8A04', '#0D9488'];

export interface EuclidStep {
  /** dividend × divisor equation dims: w = h × q + r (horizontal) or h = w × q + r */
  w: number;
  h: number;
  q: number;
  r: number;
  /** region origin (bottom-left, room units) */
  x: number;
  y: number;
  horizontal: boolean;
}

export interface TilingSquare {
  x: number;
  y: number;
  size: number;
  depth: number;
}

export interface EuclidResult {
  steps: EuclidStep[];
  squares: TilingSquare[];
  hcf: number;
}

/** Pure engine — greedy largest-square packing = Euclid's algorithm. Integer inputs. */
export function euclidTiling(a: number, b: number): EuclidResult {
  const steps: EuclidStep[] = [];
  const squares: TilingSquare[] = [];
  // Sanitize: bad payloads / typed garbage can never crash the packer
  const clean = (v: number, fallback: number) =>
    Number.isFinite(v) ? Math.max(1, Math.round(v)) : fallback;
  let x = 0;
  let y = 0;
  let w = clean(a, 16);
  let h = clean(b, 6);
  let guard = 0;
  while (guard++ < 32 && w > 0 && h > 0) {
    if (w >= h) {
      const q = Math.floor(w / h);
      const r = w - q * h;
      steps.push({ w, h, q, r, x, y, horizontal: true });
      for (let i = 0; i < q; i++) squares.push({ x: x + i * h, y, size: h, depth: steps.length - 1 });
      x += q * h;
      w = r;
      if (r === 0) break;
    } else {
      const q = Math.floor(h / w);
      const r = h - q * w;
      steps.push({ w, h, q, r, x, y, horizontal: false });
      for (let i = 0; i < q; i++) squares.push({ x, y: y + i * w, size: w, depth: steps.length - 1 });
      y += q * w;
      h = r;
      if (r === 0) break;
    }
  }
  const last = steps[steps.length - 1];
  const hcf = last ? (last.horizontal ? last.h : last.w) : Math.min(a, b);
  return { steps, squares, hcf };
}

const stepTex = (s: EuclidStep) =>
  s.horizontal ? `${s.w} = ${s.h} \\times ${s.q} + ${s.r}` : `${s.h} = ${s.w} \\times ${s.q} + ${s.r}`;

// ---------------------------------------------------------------------------
// 3D scene content (rendered INSIDE <Canvas>)
// ---------------------------------------------------------------------------

export function EuclidTilingLabScene() {
  const { a, b, step } = useCanvasStore((s) => s.euclid);

  const result = useMemo(() => euclidTiling(a, b), [a, b]);
  const revealed = Math.min(Math.max(0, step), result.steps.length);
  const done = revealed >= result.steps.length;

  const s = 7 / Math.max(a, b); // fit longest side into ~7 units
  const toX = (rx: number) => (rx - a / 2) * s;
  const toY = (ry: number) => ry * s;
  const W = a * s;
  const H = b * s;

  const outer: [number, number, number][] = [
    [-W / 2, 0, 0],
    [W / 2, 0, 0],
    [W / 2, H, 0],
    [-W / 2, H, 0],
    [-W / 2, 0, 0],
  ];

  const current = revealed < result.steps.length ? result.steps[revealed] : null;

  return (
    <group>
      {/* room floor */}
      <mesh position={[0, H / 2, -0.08]}>
        <planeGeometry args={[W, H]} />
        <meshStandardMaterial color="#F8FAFC" roughness={0.95} />
      </mesh>
      <Line points={outer} color={INK} lineWidth={3} />

      {/* packed squares (extruded tiles) */}
      {result.squares
        .filter((sq) => sq.depth < revealed)
        .map((sq, i) => {
          const color = PALETTE[sq.depth % PALETTE.length];
          return (
            <group key={i}>
              <mesh position={[toX(sq.x + sq.size / 2), toY(sq.y + sq.size / 2), 0.07]}>
                <boxGeometry args={[sq.size * s - 0.035, sq.size * s - 0.035, 0.14]} />
                <meshStandardMaterial color={color} transparent opacity={0.82} roughness={0.65} />
              </mesh>
              <Line
                points={[
                  [toX(sq.x), toY(sq.y), 0.15],
                  [toX(sq.x + sq.size), toY(sq.y), 0.15],
                  [toX(sq.x + sq.size), toY(sq.y + sq.size), 0.15],
                  [toX(sq.x), toY(sq.y + sq.size), 0.15],
                  [toX(sq.x), toY(sq.y), 0.15],
                ]}
                color="#FFFFFF"
                lineWidth={1.5}
              />
            </group>
          );
        })}

      {/* current untiled remainder */}
      {current && (
        <mesh position={[toX(current.x + current.w / 2), toY(current.y + current.h / 2), 0.02]}>
          <planeGeometry args={[current.w * s, current.h * s]} />
          <meshStandardMaterial color="#CBD5E1" transparent opacity={0.5} roughness={0.9} />
        </mesh>
      )}

      {/* per-step chips */}
      {result.steps.slice(0, revealed).map((st, k) => {
        const size = st.horizontal ? st.h : st.w;
        return (
          <LabelPin
            key={k}
            position={[toX(st.x + st.w / 2), toY(st.y + st.h / 2), 0.2]}
           
            zIndexRange={[10, 0]}
          >
            <div className="pointer-events-none whitespace-nowrap rounded-lg bg-white/95 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-800 shadow-md ring-1 ring-slate-200">
              {st.q} × {size}²
            </div>
          </LabelPin>
        );
      })}

      {/* room tag + HCF banner */}
      <LabelPin position={[0, H + 0.7, 0]} zIndexRange={[10, 0]}>
        <div className="whitespace-nowrap rounded-xl border border-slate-300 bg-white/95 px-3 py-1.5 text-center shadow-md">
          <p className="font-mono text-[12px] font-bold text-slate-800">
            Room {a} × {b}
          </p>
          <p className="font-mono text-[10.5px] text-slate-500">
            Step {revealed} of {result.steps.length}
          </p>
        </div>
      </LabelPin>
      {done && (
        <LabelPin position={[0, -0.85, 0]} zIndexRange={[10, 0]}>
          <div className="whitespace-nowrap rounded-2xl border-2 border-orange-500 bg-orange-50 px-4 py-2 text-center shadow-lg">
            <Katex tex={`\\mathrm{HCF}(${a}, ${b}) = ${result.hcf}`} className="text-[15px] font-bold" />
            <p className="font-mono text-[10.5px] font-semibold text-orange-700">
              largest tile: {result.hcf} × {result.hcf}
            </p>
          </div>
        </LabelPin>
      )}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Left panel — a/b sliders + stepper + live lemma chain
// ---------------------------------------------------------------------------

function IntSlider({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  // Value box is typeable (whole numbers 1–200); slider pins at its range ends
  return (
    <label className="block rounded-2xl border border-slate-200 bg-white p-3">
      <span className="mb-0.5 flex items-center justify-between text-[11px] font-bold text-slate-600">
        <span className="font-mono">{label}</span>
        <ValidatedNumberField
          value={value}
          integer
          min={1}
          max={200}
          ariaLabel={`${label} value — type a custom whole number`}
          outOfRangeMessage="Keep it between 1 and 200 — bigger rooms freeze the 3D view"
          inputClassName="w-16 rounded-md border border-orange-300 bg-white px-1.5 py-0.5 text-right font-mono text-[12px] font-bold text-slate-900 shadow-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
          onCommit={onChange}
        />
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={1}
        value={Math.min(max, Math.max(min, Math.round(value)))}
        onChange={(ev) => onChange(Number(ev.target.value))}
        className="w-full"
      />
    </label>
  );
}

export function EuclidTilingLabControls() {
  const euclid = useCanvasStore((s) => s.euclid);
  const setEuclid = useCanvasStore((s) => s.setEuclid);
  const resetEuclid = useCanvasStore((s) => s.resetEuclid);

  const result = useMemo(() => euclidTiling(euclid.a, euclid.b), [euclid.a, euclid.b]);
  const revealed = Math.min(Math.max(0, euclid.step), result.steps.length);
  const done = revealed >= result.steps.length;

  return (
    <div className="space-y-2.5">
      <p className="-mb-1 rounded-xl bg-slate-100 px-2.5 py-1.5 text-[11px] font-semibold leading-snug text-slate-500">
        Tap a value box to type any room size (e.g. 40 × 25). Sliders span their marked ranges.
      </p>
      <IntSlider label="a (length)" value={euclid.a} min={4} max={24} onChange={(v) => setEuclid({ a: v, step: 999 })} />
      <IntSlider label="b (width)" value={euclid.b} min={2} max={16} onChange={(v) => setEuclid({ b: v, step: 999 })} />

      <div className="grid grid-cols-3 gap-1.5">
        <button
          onClick={() => setEuclid({ step: 0 })}
          title="Replay from scratch"
          className="flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white py-2 text-[11.5px] font-bold text-slate-600 hover:border-orange-400 hover:text-orange-600"
        >
          <History size={14} /> Replay
        </button>
        <button
          onClick={() => setEuclid({ step: revealed + 1 })}
          disabled={done}
          className="flex items-center justify-center gap-1 rounded-xl bg-orange-500 py-2 text-[11.5px] font-bold text-white hover:bg-orange-600 disabled:opacity-40"
        >
          <StepForward size={14} /> Step
        </button>
        <button
          onClick={() => setEuclid({ step: 999 })}
          className="flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white py-2 text-[11.5px] font-bold text-slate-600 hover:border-orange-400 hover:text-orange-600"
        >
          <Play size={14} /> All
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-3">
        <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
          Lemma chain · a = bq + r
        </p>
        {result.steps.slice(0, revealed).map((st, k) => (
          <Katex
            key={k}
            display
            tex={stepTex(st)}
            className={k === revealed - 1 ? 'rounded-lg bg-orange-50 px-2' : ''}
          />
        ))}
        {revealed === 0 && <p className="text-[12px] text-slate-400">Press Step to cut the first squares.</p>}
        {revealed < result.steps.length && revealed > 0 && (
          <p className="mt-1 font-mono text-[11px] text-slate-500">
            Remainder {result.steps[revealed - 1].r} becomes the next divisor…
          </p>
        )}
      </div>

      {done && (
        <div className="rounded-2xl border-2 border-orange-500 bg-orange-50 p-3 text-center">
          <Katex display tex={`\\mathrm{HCF}(${euclid.a}, ${euclid.b}) = ${result.hcf}`} />
        </div>
      )}

      <button
        onClick={resetEuclid}
        className="w-full rounded-xl border border-slate-200 bg-white py-2 text-[12px] font-bold text-slate-600 hover:border-orange-400 hover:text-orange-600"
      >
        Reset room to 16 × 6
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Right panel — Concept Intro (tiling / architecture)
// ---------------------------------------------------------------------------

export function EuclidTilingLabIntro() {
  const { a, b, step } = useCanvasStore((s) => s.euclid);
  const result = useMemo(() => euclidTiling(a, b), [a, b]);

  return (
    <div className="p-5">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-2.5 py-1 text-[11px] font-extrabold text-orange-700">
        <Lightbulb size={13} /> CONCEPT INTRO · CH 2.2
      </p>
      <h1 className="mt-2 text-[22px] font-extrabold leading-tight tracking-tight text-slate-900">
        Keep cutting the biggest square
      </h1>
      <p className="mt-1 font-mono text-[12px] text-slate-500">Euclid’s division lemma · Samacheer Kalvi Class 10, Ch 2</p>

      <div className="mt-4 space-y-3 text-[13.5px] leading-relaxed text-slate-700">
        <p>
          <strong className="text-slate-900">The big idea.</strong> For any whole numbers{' '}
          <Katex tex="a > b > 0" /> there is exactly one way to write
        </p>
        <Katex display tex="a = bq + r, \qquad 0 \le r < b" />
        <p>
          Now repeat on <Katex tex="(b, r)" />, then on the new remainder pair, until the remainder hits zero. The last
          divisor standing is the <strong className="text-slate-900">HCF</strong> — and geometrically you just tiled a{' '}
          <Katex tex="a \times b" /> rectangle with the biggest squares possible at every cut. The tiniest square in
          the finished packing <em>is</em> the HCF.
        </p>
      </div>

      <div className="mt-4 grid gap-2.5">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="flex items-center gap-1.5 text-[13px] font-extrabold text-slate-900">
            <LayoutGrid size={16} className="text-orange-600" /> Architecture — marble tiling
          </p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">
            A lobby floor is 16 ft × 6 ft. What is the largest square marble tile that covers it{' '}
            <strong>with zero cutting</strong>? Run the packing: two 6×6 slabs, one 4×4, two 2×2 — remainder zero. So{' '}
            <Katex tex="\mathrm{HCF}(16,6)=2" />: order 2×2 tiles and every one of them lays whole. Cut tile = wasted
            money, which is why tilers do Euclid before they order stone.
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-2xl bg-slate-900 p-3.5 text-white">
        <p className="flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-wider text-orange-300">
          <MousePointerClick size={14} /> Try this in the lab
        </p>
        <ol className="mt-1.5 list-decimal space-y-1 pl-5 text-[12.5px] leading-relaxed text-slate-100">
          <li>Press Replay, then Step through 16 × 6 slowly. Read each lemma line as the tiles land.</li>
          <li>Try 15 × 6 vs 16 × 6. Which room wastes less, and why does the chain end sooner?</li>
          <li>Pick two primes (e.g. 17 × 5). What must the smallest tile be?</li>
        </ol>
      </div>

      <div className="mt-4 rounded-2xl border border-orange-200 bg-orange-50 p-3.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700">Right now in your scene</p>
        {result.steps.slice(0, Math.min(step, result.steps.length)).map((st, k) => (
          <Katex key={k} display tex={stepTex(st)} />
        ))}
        <Katex display tex={`\\mathrm{HCF}(${a}, ${b}) = ${result.hcf}`} />
      </div>
    </div>
  );
}
