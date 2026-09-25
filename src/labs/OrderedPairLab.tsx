import { useMemo } from 'react';
import LabelPin from '../components/LabelPin';
import { Armchair, Lightbulb, MousePointerClick, RotateCcw, ArrowLeftRight } from 'lucide-react';
import Katex from '../components/Katex';
import ValidatedNumberField from '../components/ValidatedNumberField';
import { useCanvasStore } from '../store/useCanvasStore';

// ---------------------------------------------------------------------------
// CH 1.2 — Ordered pairs: (x, y) as a theater seat. Order matters.
// Orange sphere = (x, y); blue ghost = (y, x) whenever they differ.
// ---------------------------------------------------------------------------

const INK = '#0F172A';
const ORANGE = '#F97316';
const BLUE = '#2563EB';
const N = 8;

const seatPos = (row: number, seat: number): [number, number, number] => [
  (seat - (N + 1) / 2) * 0.95,
  0,
  (row - (N + 1) / 2) * 0.95,
];

// ---------------------------------------------------------------------------
// 3D scene content (rendered INSIDE <Canvas>)
// ---------------------------------------------------------------------------

export function OrderedPairLabScene() {
  const { x, y } = useCanvasStore((s) => s.orderedPair);
  const swapped = x !== y;

  const seats = useMemo(() => {
    const arr: { row: number; seat: number }[] = [];
    for (let r = 1; r <= N; r++) for (let s = 1; s <= N; s++) arr.push({ row: r, seat: s });
    return arr;
  }, []);

  const [sx, , sz] = seatPos(x, y);
  const [gx, , gz] = seatPos(y, x);

  return (
    <group>
      {/* floor slab */}
      <mesh position={[0, -0.16, 0]}>
        <boxGeometry args={[N * 0.95 + 0.9, 0.12, N * 0.95 + 0.9]} />
        <meshStandardMaterial color="#F1F5F9" roughness={0.95} />
      </mesh>

      {/* seats */}
      {seats.map(({ row, seat }) => {
        const [px, , pz] = seatPos(row, seat);
        const isTarget = row === x && seat === y;
        const isGhost = swapped && row === y && seat === x;
        const inRow = row === x;
        const inCol = seat === y;
        return (
          <mesh key={`${row}-${seat}`} position={[px, 0.02, pz]}>
            <boxGeometry args={[0.72, 0.22, 0.72]} />
            <meshStandardMaterial
              color={isTarget ? ORANGE : isGhost ? BLUE : inRow || inCol ? '#FED7AA' : '#E2E8F0'}
              emissive={isTarget ? ORANGE : isGhost ? BLUE : '#000000'}
              emissiveIntensity={isTarget || isGhost ? 0.45 : 0}
              roughness={0.7}
            />
          </mesh>
        );
      })}

      {/* the ordered pair — glowing orange sphere */}
      <mesh position={[sx, 0.62, sz]}>
        <sphereGeometry args={[0.3, 28, 28]} />
        <meshStandardMaterial color={ORANGE} emissive={ORANGE} emissiveIntensity={0.85} roughness={0.25} />
      </mesh>
      <mesh position={[sx, 0.62, sz]}>
        <sphereGeometry args={[0.42, 20, 20]} />
        <meshBasicMaterial color={ORANGE} transparent opacity={0.2} depthWrite={false} />
      </mesh>

      {/* the swapped impostor */}
      {swapped && (
        <mesh position={[gx, 0.5, gz]}>
          <sphereGeometry args={[0.24, 24, 24]} />
          <meshStandardMaterial color={BLUE} emissive={BLUE} emissiveIntensity={0.6} roughness={0.3} />
        </mesh>
      )}

      {/* axis tags */}
      <LabelPin position={[0, 0.1, (N / 2) * 0.95 + 0.85]} zIndexRange={[10, 0]}>
        <div className="pointer-events-none whitespace-nowrap rounded-lg bg-white/95 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-600 shadow">
          seats (y) →
        </div>
      </LabelPin>
      <LabelPin position={[-(N / 2) * 0.95 - 0.9, 0.1, 0]} zIndexRange={[10, 0]}>
        <div className="pointer-events-none whitespace-nowrap rounded-lg bg-white/95 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-600 shadow">
          rows (x) ↓
        </div>
      </LabelPin>

      {/* HUD: the pair + the proof */}
      <LabelPin position={[0, 2.35, 0]} zIndexRange={[10, 0]}>
        <div className="whitespace-nowrap rounded-2xl border-2 border-orange-500 bg-white/95 px-4 py-2 text-center shadow-lg">
          <Katex tex={`(${x},\\; ${y})`} className="text-[17px] font-bold" />
          {swapped ? (
            <Katex tex={`(${x},\\; ${y}) \\ne (${y},\\; ${x}) \\;\\; \\text{different seats!}`} className="mt-0.5 block text-[12.5px] font-bold text-blue-700" />
          ) : (
            <p className="mt-0.5 text-[12px] font-bold text-slate-500">on the diagonal — swap changes nothing… yet</p>
          )}
        </div>
      </LabelPin>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Left panel — row/seat sliders + typeable fields + swap
// ---------------------------------------------------------------------------

function RowSlider({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block rounded-2xl border border-slate-200 bg-white p-3">
      <span className="mb-0.5 flex items-center justify-between text-[11px] font-bold text-slate-600">
        <span className="font-mono">{label}</span>
        <ValidatedNumberField
          value={value}
          integer
          min={1}
          max={N}
          ariaLabel={`${label} — type 1 to ${N}`}
          outOfRangeMessage={`Pick a seat between 1 and ${N}`}
          inputClassName="w-14 rounded-md border border-orange-300 bg-white px-1.5 py-0.5 text-right font-mono text-[12px] font-bold text-slate-900 shadow-sm outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
          onCommit={onChange}
        />
      </span>
      <input
        type="range"
        min={1}
        max={N}
        step={1}
        value={Math.min(N, Math.max(1, Math.round(value)))}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
      />
    </label>
  );
}

export function OrderedPairLabControls() {
  const { x, y } = useCanvasStore((s) => s.orderedPair);
  const setOrderedPair = useCanvasStore((s) => s.setOrderedPair);
  const resetOrderedPair = useCanvasStore((s) => s.resetOrderedPair);

  return (
    <div className="space-y-2.5">
      <p className="-mb-1 rounded-xl bg-slate-100 px-2.5 py-1.5 text-[11px] font-semibold leading-snug text-slate-500">
        Tap a value box to type a seat 1–{N}, or drag the sliders.
      </p>
      <RowSlider label="x (Row)" value={x} onChange={(v) => setOrderedPair({ x: v })} />
      <RowSlider label="y (Seat)" value={y} onChange={(v) => setOrderedPair({ y: v })} />

      <button
        onClick={() => setOrderedPair({ x: y, y: x })}
        className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-orange-500 py-2.5 text-[12.5px] font-bold text-white hover:bg-orange-600"
      >
        <ArrowLeftRight size={15} /> Swap → ({y}, {x})
      </button>

      <div className="rounded-2xl border border-orange-200 bg-orange-50 p-3 text-center">
        <Katex display tex={`(x,\\; y) = (${x},\\; ${y})`} />
        {x !== y && <Katex display tex={`(y,\\; x) = (${y},\\; ${x}) \\ne (${x},\\; ${y})`} />}
      </div>

      <button
        onClick={resetOrderedPair}
        className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-[12px] font-bold text-slate-600 hover:border-orange-400 hover:text-orange-600"
      >
        <RotateCcw size={14} /> Reset to (3, 6)
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Right panel — Concept Intro (theater + GPS)
// ---------------------------------------------------------------------------

export function OrderedPairLabIntro() {
  const { x, y } = useCanvasStore((s) => s.orderedPair);

  return (
    <div className="p-5">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-2.5 py-1 text-[11px] font-extrabold text-orange-700">
        <Lightbulb size={13} /> CONCEPT INTRO · CH 1.2
      </p>
      <h1 className="mt-2 text-[22px] font-extrabold leading-tight tracking-tight text-slate-900">
        Order matters — (3, 6) is not (6, 3)
      </h1>
      <p className="mt-1 font-mono text-[12px] text-slate-500">Ordered pairs · Samacheer Kalvi Class 10, Ch 1</p>

      <div className="mt-4 space-y-3 text-[13.5px] leading-relaxed text-slate-700">
        <p>
          <strong className="text-slate-900">The big idea.</strong> An <em>ordered pair</em>{' '}
          <Katex tex="(x, y)" /> is two numbers with assigned jobs: first entry first, second entry second. Equality
          is strict — <Katex tex="(x, y) = (a, b)" /> means <Katex tex="x = a" /> AND <Katex tex="y = b" />. Swap the
          entries and, unless <Katex tex="x = y" />, you are talking about something else entirely.
        </p>
        <Katex display tex="(x,\; y) = (a,\; b) \iff x = a \text{ and } y = b" />
      </div>

      <div className="mt-4 grid gap-2.5">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="flex items-center gap-1.5 text-[13px] font-extrabold text-slate-900">
            <Armchair size={16} className="text-orange-600" /> Theater seating
          </p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">
            Your ticket says <strong>Row 4, Seat 10</strong>. Stroll to Row 10, Seat 4 and you are in a stranger’s lap —
            that is <Katex tex="(4,10) \ne (10,4)" /> with real consequences. The orange sphere is your seat; the blue
            ghost is where swapping would dump you.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="flex items-center gap-1.5 text-[13px] font-extrabold text-slate-900">
            <span className="font-mono text-[13px] font-bold text-orange-600">(lat, long)</span> GPS tracking
          </p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">
            Every map pin is an ordered pair: latitude first, longitude second. Flip Chennai’s (13.08, 80.27) and your
            navigation app plots a point in the ocean. Databases, spreadsheets and game engines all inherit this
            discipline from ordered pairs.
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-2xl bg-slate-900 p-3.5 text-white">
        <p className="flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-wider text-orange-300">
          <MousePointerClick size={14} /> Try this in the lab
        </p>
        <ol className="mt-1.5 list-decimal space-y-1 pl-5 text-[12.5px] leading-relaxed text-slate-100">
          <li>Set x = y (e.g. 5, 5). Where did the blue ghost go — and why?</li>
          <li>Hit Swap. The spheres trade places but the pair changes meaning.</li>
          <li>Count how many seats share your row vs your column. (That’s next chapter’s p × q!)</li>
        </ol>
      </div>

      <div className="mt-4 rounded-2xl border border-orange-200 bg-orange-50 p-3.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700">Right now in your theater</p>
        <Katex display tex={`(x,\\; y) = (${x},\\; ${y})${x !== y ? ` \\ne (${y},\\; ${x})` : ''}`} />
      </div>
    </div>
  );
}
