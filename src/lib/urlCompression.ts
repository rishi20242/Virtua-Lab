import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import type { CanvasState } from '../store/useCanvasStore';

// ---------------------------------------------------------------------------
// Share-URL compression (100% client-side persistence, zero-login)
// State -> #share=<lz-string>
// ---------------------------------------------------------------------------

export interface SharePayload {
  v: 1;
  /** Active lab id (see syllabus.data.ts) */
  lab?: string;
  planes: CanvasState['planes'];
  strokes: CanvasState['strokes'];
  cameraPosition: CanvasState['cameraPosition'];
  cylinder?: CanvasState['cylinder'];
  domainValues?: number[];
  codomainValues?: number[];
  mappingEdges?: CanvasState['mappingEdges'];
  trig?: CanvasState['trig'];
  thales?: CanvasState['thales'];
  euclid?: CanvasState['euclid'];
  shoelace?: CanvasState['shoelace'];
  prob?: CanvasState['prob'];
  orderedPair?: CanvasState['orderedPair'];
  cartesian?: CanvasState['cartesian'];
  verticalLine?: CanvasState['verticalLine'];
  graphId?: CanvasState['graphId'];
  machine?: CanvasState['machine'];
  composition?: CanvasState['composition'];
  special?: CanvasState['special'];
}

type ShareableState = Pick<
  CanvasState,
  | 'planes'
  | 'strokes'
  | 'cameraPosition'
  | 'cylinder'
  | 'domainValues'
  | 'codomainValues'
  | 'mappingEdges'
  | 'trig'
  | 'thales'
  | 'euclid'
  | 'shoelace'
  | 'prob'
  | 'orderedPair'
  | 'cartesian'
  | 'verticalLine'
  | 'graphId'
  | 'machine'
  | 'composition'
  | 'special'
>;

export function buildSharePayload(s: ShareableState): SharePayload {
  return {
    v: 1,
    planes: s.planes,
    strokes: s.strokes.slice(-80), // cap to keep URL short
    cameraPosition: s.cameraPosition,
    cylinder: s.cylinder,
    domainValues: s.domainValues,
    codomainValues: s.codomainValues,
    mappingEdges: s.mappingEdges,
    trig: s.trig,
    thales: s.thales,
    euclid: s.euclid,
    shoelace: s.shoelace,
    prob: s.prob,
    orderedPair: s.orderedPair,
    cartesian: s.cartesian,
    verticalLine: s.verticalLine,
    graphId: s.graphId,
    machine: s.machine,
    composition: s.composition,
    special: s.special,
  };
}

export function encodeShareHash(payload: SharePayload): string {
  const json = JSON.stringify(payload);
  return compressToEncodedURIComponent(json);
}

export function decodeShareHash(hash: string): SharePayload | null {
  try {
    const clean = extractEncodedShare(hash);
    if (!clean) return null;
    const json = decompressFromEncodedURIComponent(clean);
    if (!json) return null;
    const parsed = JSON.parse(json) as SharePayload;
    if (parsed.v !== 1 || !Array.isArray(parsed.planes)) return null;
    return parsed;
  } catch {
    return null;
  }
}

/** Pulls the lz-string payload out of any hash shape: `#share=…` or `#lab/<id>&share=…`. */
export function extractEncodedShare(hash: string): string | null {
  const m = /share=([^&]*)/.exec(hash);
  return m ? m[1] : null;
}

export function readShareFromLocation(): SharePayload | null {
  if (typeof window === 'undefined') return null;
  return decodeShareHash(window.location.hash);
}

/** Share link that routes straight into a lab: `#lab/<id>&share=…`. */
export function writeLabShareUrl(lab: string, payload: SharePayload): string {
  const encoded = encodeShareHash(payload);
  const h = `#lab/${lab}&share=${encoded}`;
  window.history.replaceState(null, '', h);
  return `${window.location.origin}${window.location.pathname}${h}`;
}
