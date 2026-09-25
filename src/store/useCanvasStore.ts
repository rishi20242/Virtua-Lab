import { create } from 'zustand';
import { temporal, type TemporalState } from 'zundo';
import type { StateCreator } from 'zustand';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type Vec3 = [number, number, number];

export interface PlaneEquation {
  id: string;
  /** ax + by + cz + d = 0 */
  a: number;
  b: number;
  c: number;
  d: number;
  color: string;
  opacity: number;
  visible: boolean;
}

export interface WhiteboardStroke {
  id: string;
  /** raw pointer points for perfect-freehand */
  points: number[][];
  color: string;
  size: number;
  kind: 'pen' | 'rect' | 'circle' | 'arrow';
  /** bounding info for shape stamps (start + end in canvas px) */
  shapeFrom?: [number, number];
  shapeTo?: [number, number];
}

export type WhiteboardTool = 'pen' | 'eraser' | 'rect' | 'circle' | 'arrow';

/** Ch 7.2 Mensuration — right circular cylinder + unfold state (0 = solid, 1 = flat net) */
export interface CylinderLabState {
  r: number;
  h: number;
  unfold: number;
  showLabels: boolean;
  showCaps: boolean;
}

/** Ch 1.7 Relations — one arrow from a Set A value to a Set B value */
export interface MappingEdge {
  id: string;
  from: number;
  to: number;
}

/** Ch 6.3 Heights & Distances — ground observer sighting the top of a tower */
export interface TrigLabState {
  /** Adjacent side: observer distance from the tower base */
  distance: number;
  /** Angle of elevation in degrees */
  thetaDeg: number;
  showLabels: boolean;
}

/** Ch 4.3 Thales (BPT) — D on AB at fraction t from A; E on AC at the same fraction (DE ∥ BC) */
export interface ThalesLabState {
  t: number;
  base: number;
  height: number;
}

/** Ch 2.2 Euclid — a×b room tiled by largest squares; step = revealed division steps */
export interface EuclidLabState {
  a: number;
  b: number;
  step: number;
}

/** Ch 5.2 Shoelace — draggable polygon vertices in grid units */
export interface ShoelaceLabState {
  points: [number, number][];
}

/** Ch 8.4 Probability — two-dice sums; counts[i] tallies sum i+2 */
export interface ProbLabState {
  dice: [number, number];
  counts: number[];
  rolls: number;
}

/** Ch 1.2 Ordered pairs — theater seat (row x, seat y), 1-based */
export interface OrderedPairLabState {
  x: number;
  y: number;
}

/** Ch 1.3 Cartesian product — |A|=p on X, |B|=q on Y, optional |C|=r on Z */
export interface CartesianLabState {
  p: number;
  q: number;
  r: number;
  show3D: boolean;
}

/** Ch 1.6 Vertical line test — sweeper position + axis (vertical: function? horizontal: one-one?) */
export interface VerticalLineLabState {
  sweep: number;
  mode: 'vertical' | 'horizontal';
}

export type GraphCurve = 'linear' | 'quadratic' | 'cubic' | 'reciprocal';

/** Ch 1.10 Graph identifier — which key curve is displayed */
export interface GraphIdLabState {
  curve: GraphCurve;
}

/** Ch 1.5 Function machine — rule preset or custom f(x) = mx + c, tested at x */
export interface MachineLabState {
  rule: 'double-plus' | 'square' | 'halve' | 'custom';
  m: number;
  c: number;
  x: number;
}

/** Ch 1.9 Composition — chained rules f then g, evaluated at x */
export type CompRule = 'double' | 'square' | 'plus3';
export interface CompositionLabState {
  f: CompRule;
  g: CompRule;
  x: number;
}

/** Ch 1.8 Special cases — identity / constant / square showcase */
export interface SpecialLabState {
  fn: 'identity' | 'constant' | 'square';
  c: number;
}

export interface CanvasState {
  // 3D camera
  cameraPosition: Vec3;
  autoRotate: boolean;

  // Lab planes (Ch 3.2 flagship)
  planes: PlaneEquation[];
  selectedPlaneId: string | null;

  // Cylinder net lab (Ch 7.2)
  cylinder: CylinderLabState;

  // Arrow-mapping lab (Ch 1.7)
  domainValues: number[];
  codomainValues: number[];
  mappingEdges: MappingEdge[];

  // Trigonometry observer lab (Ch 6.3)
  trig: TrigLabState;

  // Thales BPT lab (Ch 4.3)
  thales: ThalesLabState;

  // Euclid tiling lab (Ch 2.2)
  euclid: EuclidLabState;

  // Shoelace polygon lab (Ch 5.2)
  shoelace: ShoelaceLabState;

  // Dice probability lab (Ch 8.4)
  prob: ProbLabState;

  // Ordered-pair theater lab (Ch 1.2)
  orderedPair: OrderedPairLabState;

  // Cartesian product lattice lab (Ch 1.3)
  cartesian: CartesianLabState;

  // Vertical line test lab (Ch 1.6)
  verticalLine: VerticalLineLabState;

  // Graph identifier lab (Ch 1.10)
  graphId: GraphIdLabState;

  // Function machine lab (Ch 1.5)
  machine: MachineLabState;

  // Composition lab (Ch 1.9)
  composition: CompositionLabState;

  // Special-cases lab (Ch 1.8)
  special: SpecialLabState;

  // Whiteboard (Layer 3)
  whiteboardActive: boolean;
  whiteboardTool: WhiteboardTool;
  whiteboardColor: string;
  whiteboardSize: number;
  strokes: WhiteboardStroke[];

  // Actions
  setCameraPosition: (p: Vec3) => void;
  setAutoRotate: (v: boolean) => void;
  updatePlane: (id: string, patch: Partial<PlaneEquation>) => void;
  selectPlane: (id: string | null) => void;
  resetPlanes: () => void;

  setCylinder: (patch: Partial<CylinderLabState>) => void;
  resetCylinder: () => void;

  setMappingSets: (domain: number[], codomain: number[]) => void;
  setMappingEdges: (edges: MappingEdge[]) => void;
  /** Adds an arrow; toggles it off if the exact pair already exists (for drag UX). */
  addMappingEdge: (from: number, to: number) => void;
  removeMappingEdge: (id: string) => void;
  clearMappingEdges: () => void;

  setTrig: (patch: Partial<TrigLabState>) => void;
  resetTrig: () => void;

  setThales: (patch: Partial<ThalesLabState>) => void;
  resetThales: () => void;

  setEuclid: (patch: Partial<EuclidLabState>) => void;
  resetEuclid: () => void;

  setOrderedPair: (patch: Partial<OrderedPairLabState>) => void;
  resetOrderedPair: () => void;

  setCartesian: (patch: Partial<CartesianLabState>) => void;
  resetCartesian: () => void;

  setVerticalLine: (patch: Partial<VerticalLineLabState>) => void;
  resetVerticalLine: () => void;

  setGraphId: (patch: Partial<GraphIdLabState>) => void;
  resetGraphId: () => void;

  setMachine: (patch: Partial<MachineLabState>) => void;
  resetMachine: () => void;

  setComposition: (patch: Partial<CompositionLabState>) => void;
  resetComposition: () => void;

  setSpecial: (patch: Partial<SpecialLabState>) => void;
  resetSpecial: () => void;

  setShoelacePoint: (i: number, x: number, y: number) => void;
  resetShoelace: () => void;

  /** Simulates n two-dice rolls, appending to the frequency table. */
  rollDice: (n: number) => void;
  resetProb: () => void;

  setWhiteboardActive: (v: boolean) => void;
  setWhiteboardTool: (t: WhiteboardTool) => void;
  setWhiteboardColor: (c: string) => void;
  setWhiteboardSize: (n: number) => void;
  addStroke: (s: WhiteboardStroke) => void;
  removeStrokeAt: (x: number, y: number, radius?: number) => void;
  clearStrokes: () => void;
  hydrate: (s: Partial<CanvasState>) => void;
}

// ---------------------------------------------------------------------------
// Defaults
// ---------------------------------------------------------------------------

const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.floor(Math.random() * 1e9)}`;

export { uid };

export const DEFAULT_PLANES: PlaneEquation[] = [
  { id: 'p1', a: 1, b: 1, c: 1, d: -3, color: '#F97316', opacity: 0.55, visible: true },
  { id: 'p2', a: 1, b: -1, c: 2, d: -2, color: '#2563EB', opacity: 0.45, visible: true },
  { id: 'p3', a: 2, b: 1, c: -1, d: -1, color: '#16A34A', opacity: 0.45, visible: true },
];

export const DEFAULT_CYLINDER: CylinderLabState = {
  r: 1.2,
  h: 2.6,
  unfold: 0,
  showLabels: true,
  showCaps: true,
};

export const DEFAULT_DOMAIN = [1, 2, 3];
export const DEFAULT_CODOMAIN = [10, 20, 30];

/** Default demo: a many-one "into" function (1 and 2 share image 10; 20 unhit). */
const defaultMappingEdges = (): MappingEdge[] => [
  { id: uid(), from: 1, to: 10 },
  { id: uid(), from: 2, to: 10 },
  { id: uid(), from: 3, to: 30 },
];

export const DEFAULT_TRIG: TrigLabState = {
  distance: 5,
  thetaDeg: 30,
  showLabels: true,
};

export const DEFAULT_THALES: ThalesLabState = {
  t: 0.45,
  base: 7,
  height: 5,
};

export const DEFAULT_EUCLID: EuclidLabState = { a: 16, b: 6, step: 999 };

export const DEFAULT_ORDERED_PAIR: OrderedPairLabState = { x: 3, y: 6 };
export const DEFAULT_CARTESIAN: CartesianLabState = { p: 3, q: 2, r: 2, show3D: false };
export const DEFAULT_VERTICAL_LINE: VerticalLineLabState = { sweep: 0, mode: 'vertical' };
export const DEFAULT_GRAPH_ID: GraphIdLabState = { curve: 'linear' };
export const DEFAULT_MACHINE: MachineLabState = { rule: 'double-plus', m: 2, c: 3, x: 4 };
export const DEFAULT_COMPOSITION: CompositionLabState = { f: 'square', g: 'double', x: 3 };
export const DEFAULT_SPECIAL: SpecialLabState = { fn: 'identity', c: 2 };

export const DEFAULT_POLYGON: [number, number][] = [
  [-2.5, -1.5],
  [2.5, -2],
  [3, 2],
  [-2, 2.5],
];

const emptyCounts = () => Array<number>(11).fill(0);

export const DEFAULT_PROB: ProbLabState = { dice: [3, 4], counts: emptyCounts(), rolls: 0 };

// ---------------------------------------------------------------------------
// Store with temporal (undo/redo) — track lab maths + drawings, not camera/tools
// ---------------------------------------------------------------------------

const creator: StateCreator<CanvasState, [], []> = (set) => ({
  cameraPosition: [7, 6, 7],
  autoRotate: false,

  planes: DEFAULT_PLANES,
  selectedPlaneId: 'p1',

  cylinder: { ...DEFAULT_CYLINDER },
  domainValues: [...DEFAULT_DOMAIN],
  codomainValues: [...DEFAULT_CODOMAIN],
  mappingEdges: defaultMappingEdges(),

  trig: { ...DEFAULT_TRIG },
  thales: { ...DEFAULT_THALES },
  euclid: { ...DEFAULT_EUCLID },
  orderedPair: { ...DEFAULT_ORDERED_PAIR },
  cartesian: { ...DEFAULT_CARTESIAN },
  verticalLine: { ...DEFAULT_VERTICAL_LINE },
  graphId: { ...DEFAULT_GRAPH_ID },
  machine: { ...DEFAULT_MACHINE },
  composition: { ...DEFAULT_COMPOSITION },
  special: { ...DEFAULT_SPECIAL },
  shoelace: { points: DEFAULT_POLYGON.map((p) => [...p] as [number, number]) },
  prob: { dice: [...DEFAULT_PROB.dice] as [number, number], counts: emptyCounts(), rolls: 0 },

  whiteboardActive: false,
  whiteboardTool: 'pen',
  whiteboardColor: '#EA580C',
  whiteboardSize: 5,
  strokes: [],

  setCameraPosition: (p) => set({ cameraPosition: p }),
  setAutoRotate: (v) => set({ autoRotate: v }),

  updatePlane: (id, patch) =>
    set((s) => ({
      planes: s.planes.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    })),

  selectPlane: (id) => set({ selectedPlaneId: id }),

  resetPlanes: () => set({ planes: DEFAULT_PLANES, selectedPlaneId: 'p1' }),

  setCylinder: (patch) => set((s) => ({ cylinder: { ...s.cylinder, ...patch } })),
  resetCylinder: () => set({ cylinder: { ...DEFAULT_CYLINDER } }),

  setMappingSets: (domain, codomain) =>
    set({ domainValues: domain, codomainValues: codomain, mappingEdges: [] }),

  setMappingEdges: (edges) => set({ mappingEdges: edges }),

  addMappingEdge: (from, to) =>
    set((s) => {
      const dup = s.mappingEdges.find((e) => e.from === from && e.to === to);
      if (dup) return { mappingEdges: s.mappingEdges.filter((e) => e.id !== dup.id) };
      return { mappingEdges: [...s.mappingEdges, { id: uid(), from, to }] };
    }),

  removeMappingEdge: (id) => set((s) => ({ mappingEdges: s.mappingEdges.filter((e) => e.id !== id) })),
  clearMappingEdges: () => set({ mappingEdges: [] }),

  setTrig: (patch) => set((s) => ({ trig: { ...s.trig, ...patch } })),
  resetTrig: () => set({ trig: { ...DEFAULT_TRIG } }),

  setThales: (patch) => set((s) => ({ thales: { ...s.thales, ...patch } })),
  resetThales: () => set({ thales: { ...DEFAULT_THALES } }),

  setEuclid: (patch) => set((s) => ({ euclid: { ...s.euclid, ...patch } })),
  resetEuclid: () => set({ euclid: { ...DEFAULT_EUCLID } }),

  setOrderedPair: (patch) =>
    set((s) => ({
      orderedPair: {
        x: Math.min(8, Math.max(1, Math.round(patch.x ?? s.orderedPair.x))),
        y: Math.min(8, Math.max(1, Math.round(patch.y ?? s.orderedPair.y))),
      },
    })),
  resetOrderedPair: () => set({ orderedPair: { ...DEFAULT_ORDERED_PAIR } }),

  setCartesian: (patch) =>
    set((s) => ({
      cartesian: {
        p: Math.min(6, Math.max(1, Math.round(patch.p ?? s.cartesian.p))),
        q: Math.min(6, Math.max(1, Math.round(patch.q ?? s.cartesian.q))),
        r: Math.min(3, Math.max(1, Math.round(patch.r ?? s.cartesian.r))),
        show3D: patch.show3D ?? s.cartesian.show3D,
      },
    })),
  resetCartesian: () => set({ cartesian: { ...DEFAULT_CARTESIAN } }),

  setVerticalLine: (patch) => set((s) => ({ verticalLine: { ...s.verticalLine, ...patch } })),
  resetVerticalLine: () => set({ verticalLine: { ...DEFAULT_VERTICAL_LINE } }),

  setGraphId: (patch) => set((s) => ({ graphId: { ...s.graphId, ...patch } })),
  resetGraphId: () => set({ graphId: { ...DEFAULT_GRAPH_ID } }),

  setMachine: (patch) =>
    set((s) => ({
      machine: {
        rule: patch.rule ?? s.machine.rule,
        m: Number.isFinite(patch.m ?? NaN) ? Math.min(10, Math.max(-10, patch.m as number)) : s.machine.m,
        c: Number.isFinite(patch.c ?? NaN) ? Math.min(20, Math.max(-20, patch.c as number)) : s.machine.c,
        x: Number.isFinite(patch.x ?? NaN) ? Math.min(20, Math.max(-20, patch.x as number)) : s.machine.x,
      },
    })),
  resetMachine: () => set({ machine: { ...DEFAULT_MACHINE } }),

  setComposition: (patch) =>
    set((s) => ({
      composition: {
        f: patch.f ?? s.composition.f,
        g: patch.g ?? s.composition.g,
        x: Number.isFinite(patch.x ?? NaN) ? Math.min(10, Math.max(-10, patch.x as number)) : s.composition.x,
      },
    })),
  resetComposition: () => set({ composition: { ...DEFAULT_COMPOSITION } }),

  setSpecial: (patch) =>
    set((s) => ({
      special: {
        fn: patch.fn ?? s.special.fn,
        c: Number.isFinite(patch.c ?? NaN) ? Math.min(5, Math.max(-5, patch.c as number)) : s.special.c,
      },
    })),
  resetSpecial: () => set({ special: { ...DEFAULT_SPECIAL } }),

  setShoelacePoint: (i, x, y) =>
    set((s) => ({
      shoelace: { points: s.shoelace.points.map((p, j) => (j === i ? [x, y] : p)) as [number, number][] },
    })),
  resetShoelace: () => set({ shoelace: { points: DEFAULT_POLYGON.map((p) => [...p] as [number, number]) } }),

  rollDice: (n) =>
    set((s) => {
      const counts = [...s.prob.counts];
      let d1 = s.prob.dice[0];
      let d2 = s.prob.dice[1];
      for (let k = 0; k < n; k++) {
        d1 = 1 + Math.floor(Math.random() * 6);
        d2 = 1 + Math.floor(Math.random() * 6);
        counts[d1 + d2 - 2] += 1;
      }
      return { prob: { dice: [d1, d2], counts, rolls: s.prob.rolls + n } };
    }),
  resetProb: () => set({ prob: { dice: [3, 4], counts: emptyCounts(), rolls: 0 } }),

  setWhiteboardActive: (v) => set({ whiteboardActive: v }),
  setWhiteboardTool: (t) => set({ whiteboardTool: t }),
  setWhiteboardColor: (c) => set({ whiteboardColor: c }),
  setWhiteboardSize: (n) => set({ whiteboardSize: n }),

  addStroke: (stroke) => set((s) => ({ strokes: [...s.strokes, stroke] })),

  removeStrokeAt: (x, y, radius = 18) =>
    set((s) => ({
      strokes: s.strokes.filter((st) => {
        // erase if any raw point OR shape bbox is within radius
        if (st.points.some(([px, py]) => Math.hypot(px - x, py - y) < radius)) return false;
        if (st.shapeFrom && st.shapeTo) {
          const [x1, y1] = st.shapeFrom;
          const [x2, y2] = st.shapeTo;
          const cx = (x1 + x2) / 2;
          const cy = (y1 + y2) / 2;
          if (Math.hypot(cx - x, cy - y) < radius + 40) return false;
        }
        return true;
      }),
    })),

  clearStrokes: () => set({ strokes: [] }),

  hydrate: (partial) => set(partial),
});

export const useCanvasStore = create<CanvasState>()(
  temporal(creator, {
    // Only undo lab maths + drawings — not camera or tool selection
    partialize: (s) => ({
      planes: s.planes,
      cylinder: s.cylinder,
      domainValues: s.domainValues,
      codomainValues: s.codomainValues,
      mappingEdges: s.mappingEdges,
      trig: s.trig,
      thales: s.thales,
      euclid: s.euclid,
      orderedPair: s.orderedPair,
      cartesian: s.cartesian,
      verticalLine: s.verticalLine,
      graphId: s.graphId,
      machine: s.machine,
      composition: s.composition,
      special: s.special,
      shoelace: s.shoelace,
      prob: s.prob,
      strokes: s.strokes,
    }) as CanvasState,
    limit: 60,
  }),
);

// Typed temporal hook (zundo v2 exposes .temporal)
export const useTemporalStore = () =>
  (useCanvasStore as unknown as { temporal: { getState: () => TemporalState<CanvasState> } }).temporal.getState();
