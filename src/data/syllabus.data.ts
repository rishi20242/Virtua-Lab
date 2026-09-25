// ---------------------------------------------------------------------------
// Syllabus registry — the single source of truth for chapter routing.
// Each entry maps one sub-concept to its lab (scene + controls + intro).
// 'Stub' entries are shown disabled until their lab is built.
// ---------------------------------------------------------------------------

export type LabId =
  | 'ch1.2'
  | 'ch1.3'
  | 'ch1.5'
  | 'ch1.6'
  | 'ch1.7'
  | 'ch1.8'
  | 'ch1.9'
  | 'ch1.10'
  | 'ch2.2'
  | 'ch3.2'
  | 'ch4.3'
  | 'ch5.2'
  | 'ch6.3'
  | 'ch7.2'
  | 'ch8.4';

export interface SyllabusEntry {
  id: LabId;
  /** Short label shown in the chapter list, e.g. "Ch 7.2 · Mensuration Nets" */
  label: string;
  chapterLine: string;
  title: string;
  tagline: string;
  status: 'Live lab' | 'Stub';
  /** Helper pill shown under the 3D viewport for the active lab */
  hint: string;
}

export const SYLLABUS: SyllabusEntry[] = [
  {
    id: 'ch1.2',
    label: 'Ch 1.2 · Ordered Pairs',
    chapterLine: 'Samacheer Kalvi Class 10, Ch 1 · Relations and Functions',
    title: 'Order matters — (3, 6) is not (6, 3)',
    tagline: 'Coordinates as theater seats.',
    status: 'Live lab',
    hint: 'Move Row / Seat sliders — orange is (x, y), blue is (y, x) · Drag to orbit',
  },
  {
    id: 'ch1.3',
    label: 'Ch 1.3 · Cartesian Product',
    chapterLine: 'Samacheer Kalvi Class 10, Ch 1 · Relations and Functions',
    title: 'Every pairing, all at once — A × B',
    tagline: 'Outfits, menus and dot lattices.',
    status: 'Live lab',
    hint: 'Set p and q, toggle the 3D cube · Drag to orbit · Scroll to zoom',
  },
  {
    id: 'ch1.5',
    label: 'Ch 1.5 · Function Machine',
    chapterLine: 'Samacheer Kalvi Class 10, Ch 1 · Relations and Functions',
    title: 'Feed a number in, get a number out',
    tagline: 'Rules, tables and the machine that runs them.',
    status: 'Live lab',
    hint: 'Pick a rule, slide x, watch the parcel travel · Drag to orbit',
  },
  {
    id: 'ch1.6',
    label: 'Ch 1.6 · Vertical Line Test',
    chapterLine: 'Samacheer Kalvi Class 10, Ch 1 · Relations and Functions',
    title: 'One vertical line decides: function or not?',
    tagline: 'Sweep the line, count the hits.',
    status: 'Live lab',
    hint: 'Drag the Sweep slider across all three graphs · Red dots mean trouble',
  },
  {
    id: 'ch1.7',
    label: 'Ch 1.7 · Relations & Functions',
    chapterLine: 'Samacheer Kalvi Class 10, Ch 1 · Relations and Functions',
    title: 'Arrow diagrams — when is a relation a function?',
    tagline: 'Domain, co-domain and mappings, drawn as arrows.',
    status: 'Live lab',
    hint: 'Drag an arrow from a number in Set A to a number in Set B · Drag to orbit · Scroll to zoom',
  },
  {
    id: 'ch1.8',
    label: 'Ch 1.8 · Special Functions',
    chapterLine: 'Samacheer Kalvi Class 10, Ch 1 · Relations and Functions',
    title: 'Three celebrities: identity, constant, square',
    tagline: 'One gallery, three verdicts.',
    status: 'Live lab',
    hint: 'Switch functions, slide the constant · Drag to orbit · Scroll to zoom',
  },
  {
    id: 'ch1.9',
    label: 'Ch 1.9 · Composition',
    chapterLine: 'Samacheer Kalvi Class 10, Ch 1 · Relations and Functions',
    title: 'Chain two machines: g ∘ f',
    tagline: 'Outputs becoming inputs, live.',
    status: 'Live lab',
    hint: 'Pick f and g, slide x through both machines · Drag to orbit',
  },
  {
    id: 'ch1.10',
    label: 'Ch 1.10 · Key Graphs',
    chapterLine: 'Samacheer Kalvi Class 10, Ch 1 · Relations and Functions',
    title: 'Four shapes that run the world',
    tagline: 'Linear, quadratic, cubic, reciprocal — morphing live.',
    status: 'Live lab',
    hint: 'Tap a curve button and watch the tube morph · Drag to orbit · Scroll to zoom',
  },
  {
    id: 'ch2.2',
    label: 'Ch 2.2 · Euclid Division Lemma',
    chapterLine: 'Samacheer Kalvi Class 10, Ch 2 · Numbers and Sequences',
    title: 'Tile the room, find the HCF',
    tagline: 'Euclid’s algorithm as square packing.',
    status: 'Live lab',
    hint: 'Set room size a × b, then Step Forward through the packing · Drag to orbit · Scroll to zoom',
  },
  {
    id: 'ch3.2',
    label: 'Ch 3.2 · Linear Eq. (3 Vars)',
    chapterLine: 'Samacheer Kalvi Class 10, Ch 3 · Algebra',
    title: 'Three planes, one meeting point — solving 3 unknowns',
    tagline: 'Systems of linear equations in three variables.',
    status: 'Live lab',
    hint: 'Drag to orbit · Scroll to zoom · Right-drag to pan · Click a plane to select it',
  },
  {
    id: 'ch4.3',
    label: 'Ch 4.3 · Thales Theorem (BPT)',
    chapterLine: 'Samacheer Kalvi Class 10, Ch 4 · Geometry',
    title: 'A parallel cut divides sides proportionally',
    tagline: 'Basic Proportionality Theorem, verified live.',
    status: 'Live lab',
    hint: 'Drag point D up/down along AB (or use the slider) · Drag to orbit · Scroll to zoom',
  },
  {
    id: 'ch5.2',
    label: 'Ch 5.2 · Polygon Area (Shoelace)',
    chapterLine: 'Samacheer Kalvi Class 10, Ch 5 · Coordinate Geometry',
    title: 'Lace the coordinates, read off the area',
    tagline: 'The shoelace formula on a draggable plot.',
    status: 'Live lab',
    hint: 'Drag the orange vertices around the grid · Drag to orbit · Scroll to zoom',
  },
  {
    id: 'ch6.3',
    label: 'Ch 6.3 · Heights & Distances',
    chapterLine: 'Samacheer Kalvi Class 10, Ch 6 · Trigonometry',
    title: 'How tall is that tower? — tan(θ) in the wild',
    tagline: 'Angles of elevation, sighted and solved live.',
    status: 'Live lab',
    hint: 'Drag Distance and Angle sliders — watch the tower grow · Drag to orbit · Scroll to zoom',
  },
  {
    id: 'ch7.2',
    label: 'Ch 7.2 · Mensuration: Nets',
    chapterLine: 'Samacheer Kalvi Class 10, Ch 7 · Mensuration',
    title: 'Unfolding a cylinder — surface area from flat nets',
    tagline: 'Curved surface area and total surface area, unrolled live.',
    status: 'Live lab',
    hint: 'Drag the Unfold slider to unroll the can · Drag to orbit · Scroll to zoom',
  },
  {
    id: 'ch8.4',
    label: 'Ch 8.4 · Probability (Dice Lab)',
    chapterLine: 'Samacheer Kalvi Class 10, Ch 8 · Statistics and Probability',
    title: 'Roll a thousand times — watch luck become law',
    tagline: 'Empirical frequencies converge to theory.',
    status: 'Live lab',
    hint: 'Roll 1×, 100× or 1000× and watch the bars settle onto the theory ticks · Drag to orbit',
  },
];

export const LAB_IDS = SYLLABUS.map((s) => s.id);

export function getSyllabusEntry(id: LabId): SyllabusEntry {
  return SYLLABUS.find((s) => s.id === id) ?? SYLLABUS.find((s) => s.id === 'ch3.2')!;
}
