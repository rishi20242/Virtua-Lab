import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import LabelPin from '../components/LabelPin';
import { Dices, Lightbulb, MousePointerClick, RotateCcw, ServerCog } from 'lucide-react';
import Katex from '../components/Katex';
import { useCanvasStore } from '../store/useCanvasStore';

// ---------------------------------------------------------------------------
// CH 8.4 — Probability: two-dice sums, empirical vs theoretical.
// Roll 1000× and watch the bars settle onto the 1-2-3-4-5-6-5-4-3-2-1 curve.
// ---------------------------------------------------------------------------

/** P(sum) for two fair dice, sums 2..12 */
export const SUM_PROB = [1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1].map((v) => v / 36);
const SUMS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

const INK = '#0F172A';
const ORANGE = '#F97316';

/** Pip layouts on the die's top face (unit grid, scaled by 0.2) */
const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};

// ---------------------------------------------------------------------------
// 3D scene — tray + two bouncing dice with true pip faces
// ---------------------------------------------------------------------------

function Die({ value, impulse, position }: { value: number; impulse: number; position: [number, number, number] }) {
  const group = useRef<THREE.Group>(null);
  const progress = useRef(1);
  const spin = useRef(0);

  useEffect(() => {
    progress.current = 0;
    spin.current = (Math.random() - 0.5) * 6;
  }, [impulse]);

  useFrame((_, dt) => {
    progress.current = Math.min(1, progress.current + dt * 1.8);
    const g = group.current;
    if (!g) return;
    const k = progress.current;
    g.position.y = position[1] + Math.sin(k * Math.PI) * 1.5;
    g.rotation.y = spin.current * (1 - k);
    g.rotation.x = spin.current * 0.6 * (1 - k);
  });

  return (
    <group ref={group} position={position}>
      <mesh castShadow={false}>
        <boxGeometry args={[0.9, 0.9, 0.9]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.25} />
      </mesh>
      <lineSegments>
        <edgesGeometry args={[new THREE.BoxGeometry(0.9, 0.9, 0.9)]} />
        <lineBasicMaterial color={INK} />
      </lineSegments>
      {(PIPS[value] ?? PIPS[1]).map(([gx, gz], i) => (
        <mesh key={i} position={[gx * 0.2, 0.451, gz * 0.2]}>
          <sphereGeometry args={[0.07, 12, 12]} />
          <meshStandardMaterial color={value === 1 ? ORANGE : INK} roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

export function ProbabilitySimLabScene() {
  const dice = useCanvasStore((s) => s.prob.dice);
  const rolls = useCanvasStore((s) => s.prob.rolls);

  return (
    <group>
      {/* tray */}
      <mesh position={[0, -0.1, 0]}>
        <boxGeometry args={[5.6, 0.2, 2.4]} />
        <meshStandardMaterial color="#F1F5F9" roughness={0.9} />
      </mesh>
      <mesh position={[0, -0.1, 0]}>
        <boxGeometry args={[5.8, 0.06, 2.6]} />
        <meshStandardMaterial color={ORANGE} roughness={0.7} />
      </mesh>

      <Die value={dice[0]} impulse={rolls} position={[-1.25, 0.55, 0]} />
      <Die value={dice[1]} impulse={rolls + 0.5} position={[1.25, 0.55, 0]} />

      <LabelPin position={[0, 2.1, 0]} zIndexRange={[10, 0]}>
        <div className="whitespace-nowrap rounded-2xl border-2 border-orange-500 bg-white/95 px-4 py-2 text-center shadow-lg">
          <p className="font-mono text-[16px] font-extrabold text-slate-900">
            {dice[0]} + {dice[1]} = <span className="text-orange-600">{dice[0] + dice[1]}</span>
          </p>
          <p className="font-mono text-[10.5px] text-slate-500">{rolls} roll{rolls === 1 ? '' : 's'} so far</p>
        </div>
      </LabelPin>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Left panel — roll buttons + empirical vs theoretical chart
// ---------------------------------------------------------------------------

export function ProbabilitySimLabControls() {
  const prob = useCanvasStore((s) => s.prob);
  const rollDice = useCanvasStore((s) => s.rollDice);
  const resetProb = useCanvasStore((s) => s.resetProb);

  const stats = useMemo(() => {
    const emp = prob.counts.map((c) => (prob.rolls > 0 ? c / prob.rolls : 0));
    const dev = emp.map((e, i) => Math.abs(e - SUM_PROB[i]));
    return { emp, maxDev: Math.max(...dev) };
  }, [prob]);

  const scale = Math.max(6 / 36, ...stats.emp, 0.001);

  return (
    <div className="space-y-2.5">
      <div className="grid grid-cols-3 gap-1.5">
        {(
          [
            ['Roll 1×', 1],
            ['Roll 100×', 100],
            ['Roll 1000×', 1000],
          ] as const
        ).map(([label, n]) => (
          <button
            key={label}
            onClick={() => rollDice(n)}
            className={`flex items-center justify-center gap-1 rounded-xl py-2.5 text-[12px] font-bold transition ${
              n === 1
                ? 'bg-orange-500 text-white shadow-md shadow-orange-200 hover:bg-orange-600'
                : 'border border-slate-200 bg-white text-slate-700 hover:border-orange-400 hover:text-orange-600'
            }`}
          >
            <Dices size={15} /> {label}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-3">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Sum distribution · n = {prob.rolls}
          </p>
          <button
            onClick={resetProb}
            className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-slate-400 hover:bg-red-50 hover:text-red-600"
          >
            <RotateCcw size={12} /> Reset
          </button>
        </div>
        <div className="space-y-1.5">
          {SUMS.map((sum, i) => {
            const empPct = stats.emp[i] * 100;
            const theoPct = SUM_PROB[i] * 100;
            return (
              <div key={sum} className="flex items-center gap-2">
                <span className={`w-4 font-mono text-[11px] font-bold ${sum === 7 ? 'text-orange-600' : 'text-slate-500'}`}>
                  {sum}
                </span>
                <div className="relative h-4 flex-1 overflow-hidden rounded-md bg-slate-100">
                  <div
                    className="h-full rounded-md bg-orange-500 transition-all duration-300"
                    style={{ width: `${(stats.emp[i] / scale) * 100}%` }}
                  />
                  {/* theoretical tick — the bell curve target */}
                  <div
                    className="absolute top-0 h-full w-[2.5px] bg-slate-900"
                    style={{ left: `${(SUM_PROB[i] / scale) * 100}%` }}
                    title={`Theory ${theoPct.toFixed(1)}%`}
                  />
                </div>
                <span className="w-12 text-right font-mono text-[10.5px] text-slate-600">{empPct.toFixed(1)}%</span>
              </div>
            );
          })}
        </div>
        <div className="mt-2 flex items-center gap-3 border-t border-slate-100 pt-2 text-[10.5px] font-semibold text-slate-500">
          <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-orange-500" /> empirical</span>
          <span className="flex items-center gap-1"><span className="h-2.5 w-[3px] bg-slate-900" /> theoretical</span>
        </div>
      </div>

      <div className="rounded-2xl border border-orange-200 bg-orange-50 p-3">
        <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700">Convergence check</p>
        <Katex display tex={`P(7) = \\tfrac{6}{36} = 16.7\\% \\;\\;\\text{(you: ${(stats.emp[5] * 100).toFixed(1)}\\%})`} />
        <p className="mt-1 font-mono text-[11px] text-slate-600">
          max |empirical − theory| = {(stats.maxDev * 100).toFixed(2)}%
        </p>
        {prob.rolls >= 1000 && stats.maxDev < 0.02 && (
          <p className="mt-1 text-[12px] font-bold text-green-700">Settled — Law of Large Numbers in action ✓</p>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Right panel — Concept Intro (QC / server uptime)
// ---------------------------------------------------------------------------

export function ProbabilitySimLabIntro() {
  const prob = useCanvasStore((s) => s.prob);
  const sevenEmp = prob.rolls > 0 ? (prob.counts[5] / prob.rolls) * 100 : 0;

  return (
    <div className="p-5">
      <p className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-2.5 py-1 text-[11px] font-extrabold text-orange-700">
        <Lightbulb size={13} /> CONCEPT INTRO · CH 8.4
      </p>
      <h1 className="mt-2 text-[22px] font-extrabold leading-tight tracking-tight text-slate-900">
        Roll enough, and luck obeys the curve
      </h1>
      <p className="mt-1 font-mono text-[12px] text-slate-500">Probability · Samacheer Kalvi Class 10, Ch 8</p>

      <div className="mt-4 space-y-3 text-[13.5px] leading-relaxed text-slate-700">
        <p>
          <strong className="text-slate-900">The big idea.</strong>{' '}
          <em>Theoretical probability</em> counts perfect worlds: 6 of the 36 ordered die pairs sum to 7, so{' '}
          <Katex tex="P(7) = \tfrac{6}{36}" />. <em>Empirical probability</em> counts <em>your</em> world: sevens
          divided by rolls so far. The <strong className="text-slate-900">Law of Large Numbers</strong> promises the
          second number stalks the first — noisily at 10 rolls, relentlessly by 1000.
        </p>
        <Katex display tex="P(\text{sum}) = \tfrac{1,2,3,4,5,6,5,4,3,2,1}{36}" />
        <p>
          Why the bell? There is 1 way to make 2 (<Katex tex="1+1" />) but 6 ways to make 7 — the black ticks in your
          chart. Randomness doesn’t flatten out; it <em>piles up in the middle</em>.
        </p>
      </div>

      <div className="mt-4 grid gap-2.5">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="flex items-center gap-1.5 text-[13px] font-extrabold text-slate-900">
            <ServerCog size={16} className="text-orange-600" /> Quality control &amp; server uptime
          </p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-slate-600">
            A chip factory tests 10,000 processors: 97 failures ⇒ empirical failure rate 0.97%, and the whole batch’s
            warranty is priced off that number. Cloud teams do the same with server uptime (“four nines” = 99.99%).
            Nobody derives these from pure theory — they <strong>roll the dice at scale and trust convergence</strong>,
            exactly what your 1000× button does.
          </p>
        </div>
      </div>

      <div className="mt-4 rounded-2xl bg-slate-900 p-3.5 text-white">
        <p className="flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-wider text-orange-300">
          <MousePointerClick size={14} /> Try this in the lab
        </p>
        <ol className="mt-1.5 list-decimal space-y-1 pl-5 text-[12.5px] leading-relaxed text-slate-100">
          <li>Roll 1× ten times. Does 7 win as often as theory says? (Small-n noise!)</li>
          <li>Hit Roll 1000×. Watch orange bars swallow the black ticks — check max deviation.</li>
          <li>Reset and repeat: does 7 always end up tallest? Why can’t 2 ever beat it long-term?</li>
        </ol>
      </div>

      <div className="mt-4 rounded-2xl border border-orange-200 bg-orange-50 p-3.5">
        <p className="text-[11px] font-bold uppercase tracking-wider text-orange-700">Right now in your experiment</p>
        <Katex display tex={`n = ${prob.rolls}, \\quad \\hat{P}(7) = ${sevenEmp.toFixed(1)}\\% \\;\\;\\text{vs}\\;\\; 16.7\\%`} />
      </div>
    </div>
  );
}
