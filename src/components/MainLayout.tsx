import { useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import {
  Boxes,
  Undo2,
  Redo2,
  Share2,
  PenLine,
  RotateCw,
  Check,
  BookOpen,
  FlaskConical,
  Menu,
  X,
  GripVertical,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { useCanvasStore } from '../store/useCanvasStore';
import { buildSharePayload, readShareFromLocation, writeLabShareUrl } from '../lib/urlCompression';

export interface ChapterItem {
  id: string;
  label: string;
  status: 'Live lab' | 'Stub';
}

const CHAPTER_NAMES: Record<string, string> = {
  '1': 'Chapter 1 · Relations & Functions',
};

interface Props {
  leftPanel: ReactNode;
  rightPanel: ReactNode;
  children: ReactNode;
  activeChapter: string;
  onSelectChapter: (id: string) => void;
  /** Chapter list driven by the syllabus registry (see syllabus.data.ts) */
  chapters: ChapterItem[];
  /** Helper pill under the 3D viewport, per active lab */
  hint: string;
  /** Lab-specific footer under Lab controls (e.g. planes reset) */
  leftFooter?: ReactNode;
}

function useTemporalControls() {
  const [, force] = useReducer((x: number) => x + 1, 0);
  useEffect(() => {
    const temporal = (useCanvasStore as unknown as { temporal: { subscribe: (fn: () => void) => () => void } }).temporal;
    if (!temporal?.subscribe) return;
    return temporal.subscribe(() => force());
  }, []);
  const temporal = (useCanvasStore as unknown as {
    temporal: { getState: () => { undo: () => void; redo: () => void; pastStates: unknown[]; futureStates: unknown[] } };
  }).temporal.getState();
  return {
    undo: temporal.undo,
    redo: temporal.redo,
    canUndo: temporal.pastStates.length > 0,
    canRedo: temporal.futureStates.length > 0,
  };
}

/** Chapter picker shared by the desktop sidebar and the mobile drawer.
 * Chapters with several sub-labs collapse under a toggle header. */
function ChapterList({
  chapters,
  activeChapter,
  onSelectChapter,
  onNavigate,
}: {
  chapters: ChapterItem[];
  activeChapter: string;
  onSelectChapter: (id: string) => void;
  onNavigate?: () => void;
}) {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const isOpen = (name: string) => open[name] ?? true;

  const renderItem = (c: ChapterItem) => {
    const isActive = c.id === activeChapter;
    const isLive = c.status === 'Live lab';
    return (
      <button
        key={c.id}
        onClick={() => {
          if (isLive) onSelectChapter(c.id);
          onNavigate?.();
        }}
        disabled={!isLive}
        className={`w-full rounded-xl border p-2.5 text-left transition ${
          isActive
            ? 'border-orange-500 bg-white shadow-sm shadow-orange-100'
            : 'border-transparent hover:border-slate-200 hover:bg-white disabled:cursor-not-allowed disabled:opacity-55'
        }`}
      >
        <span className="flex items-center justify-between gap-2">
          <span className={`text-[12.5px] font-bold ${isActive ? 'text-orange-700' : 'text-slate-800'}`}>
            {c.label}
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
              isLive ? 'bg-orange-100 text-orange-700' : 'bg-slate-200/70 text-slate-500'
            }`}
          >
            {c.status}
          </span>
        </span>
      </button>
    );
  };

  // Group sub-labs by chapter number; single-lab chapters stay flat
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const c of chapters) {
      const match = /^ch(\d+)\./.exec(c.id);
      const key = match ? match[1] : c.id;
      m.set(key, (m.get(key) ?? 0) + 1);
    }
    return m;
  }, [chapters]);

  const blocks: { key: string; group: string | null; items: ChapterItem[] }[] = [];
  for (const c of chapters) {
    const match = /^ch(\d+)\./.exec(c.id);
    const key = match ? match[1] : c.id;
    const grouped = (counts.get(key) ?? 0) > 1;
    const last = blocks[blocks.length - 1];
    if (grouped && last && last.key === key) last.items.push(c);
    else blocks.push({ key, group: grouped ? (CHAPTER_NAMES[key] ?? `Chapter ${key}`) : null, items: [c] });
  }

  return (
    <div className="space-y-1.5">
      {blocks.map((b) =>
        b.group === null ? (
          renderItem(b.items[0])
        ) : (
          <div
            key={b.key}
            className={`overflow-hidden rounded-xl border bg-white transition ${
              b.items.some((c) => c.id === activeChapter) ? 'border-orange-500 shadow-sm shadow-orange-100' : 'border-slate-200'
            }`}
          >
            <button
              onClick={() => setOpen((o) => ({ ...o, [b.key]: !isOpen(b.key) }))}
              aria-expanded={isOpen(b.key)}
              className="flex w-full items-center gap-1.5 p-2.5 text-left hover:bg-orange-50/50"
            >
              {isOpen(b.key) ? (
                <ChevronDown size={16} className="shrink-0 text-orange-600" />
              ) : (
                <ChevronRight size={16} className="shrink-0 text-slate-400" />
              )}
              <span className="text-[13px] font-extrabold text-slate-900">{b.group}</span>
              <span className="ml-auto shrink-0 rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-orange-700">
                {b.items.length} labs
              </span>
            </button>
            {isOpen(b.key) && (
              <div className="space-y-1.5 border-t border-slate-100 bg-slate-50/60 p-2">{b.items.map(renderItem)}</div>
            )}
          </div>
        ),
      )}
    </div>
  );
}

/**
 * Hover-revealed drag handle for horizontal panel resizing.
 * `side: 'left'` grows the panel rightward; `'right'` grows it leftward.
 * Double-click resets to the default width.
 */
function PanelHandle({
  side,
  onResize,
  onReset,
  label,
}: {
  side: 'left' | 'right';
  onResize: (dx: number) => void;
  onReset: () => void;
  label: string;
}) {
  const drag = useRef<{ x: number } | null>(null);
  const [hot, setHot] = useState(false);
  return (
    <div
      title={label}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onReset();
      }}
      onPointerDown={(e) => {
        (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
        drag.current = { x: e.clientX };
        setHot(true);
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        const dx = e.clientX - drag.current.x;
        drag.current.x = e.clientX;
        onResize(side === 'left' ? dx : -dx);
      }}
      onPointerUp={() => {
        drag.current = null;
        setHot(false);
      }}
      onPointerEnter={() => setHot(true)}
      onPointerLeave={() => {
        if (!drag.current) setHot(false);
      }}
      className={`absolute top-0 z-30 flex h-full w-4 touch-none cursor-ew-resize select-none items-center justify-center ${
        side === 'left' ? '-right-2' : '-left-2'
      }`}
    >
      <div
        className={`flex h-16 w-5 items-center justify-center rounded-full border shadow-sm transition ${
          hot ? 'border-orange-500 bg-orange-500 text-white' : 'border-slate-200 bg-white text-slate-300'
        }`}
      >
        <GripVertical size={14} />
      </div>
    </div>
  );
}

/**
 * Layer 2 shell (DOM overlay chrome) + layout grid.
 * Strict light theme: white / slate-50 surfaces, black text, orange accents.
 * Desktop: 3-pane layout. Mobile: canvas-first with drawer + bottom sheet.
 */
export default function MainLayout({
  leftPanel,
  rightPanel,
  children,
  activeChapter,
  onSelectChapter,
  chapters,
  hint,
  leftFooter,
}: Props) {
  const { undo, redo, canUndo, canRedo } = useTemporalControls();
  const whiteboardActive = useCanvasStore((s) => s.whiteboardActive);
  const setWhiteboardActive = useCanvasStore((s) => s.setWhiteboardActive);
  const autoRotate = useCanvasStore((s) => s.autoRotate);
  const setAutoRotate = useCanvasStore((s) => s.setAutoRotate);
  const [copied, setCopied] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [sheet, setSheet] = useState(false);

  // Resizable side panels (persisted locally, desktop only)
  const clampW = (v: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(v)));
  const loadW = (key: string, fallback: number, min: number, max: number) => {
    try {
      const raw = window.localStorage.getItem(key);
      const n = raw === null ? NaN : Number(raw);
      return Number.isFinite(n) ? clampW(n, min, max) : fallback;
    } catch {
      return fallback;
    }
  };
  const [leftW, setLeftW] = useState(() => loadW('vml:leftW', 320, 248, 460));
  const [rightW, setRightW] = useState(() => loadW('vml:rightW', 420, 320, 620));
  useEffect(() => {
    try {
      window.localStorage.setItem('vml:leftW', String(leftW));
      window.localStorage.setItem('vml:rightW', String(rightW));
    } catch {
      /* private mode — widths just won't persist */
    }
  }, [leftW, rightW]);

  // Hydrate from share state on first load (zero-login persistence).
  // Only runs when the URL actually carries state — plain `#lab/<id>` links skip it.
  useEffect(() => {
    if (!window.location.hash.includes('share=')) return;
    const payload = readShareFromLocation();
    if (!payload) return;
    useCanvasStore.getState().hydrate({
      planes: payload.planes,
      strokes: payload.strokes ?? [],
      cameraPosition: payload.cameraPosition ?? [7, 6, 7],
      ...(payload.cylinder ? { cylinder: payload.cylinder } : {}),
      ...(payload.domainValues ? { domainValues: payload.domainValues } : {}),
      ...(payload.codomainValues ? { codomainValues: payload.codomainValues } : {}),
      ...(payload.mappingEdges ? { mappingEdges: payload.mappingEdges } : {}),
      ...(payload.trig ? { trig: payload.trig } : {}),
      ...(payload.thales ? { thales: payload.thales } : {}),
      ...(payload.euclid ? { euclid: payload.euclid } : {}),
      ...(payload.shoelace ? { shoelace: payload.shoelace } : {}),
      ...(payload.prob ? { prob: payload.prob } : {}),
      ...(payload.orderedPair ? { orderedPair: payload.orderedPair } : {}),
      ...(payload.cartesian ? { cartesian: payload.cartesian } : {}),
      ...(payload.verticalLine ? { verticalLine: payload.verticalLine } : {}),
      ...(payload.graphId ? { graphId: payload.graphId } : {}),
      ...(payload.machine ? { machine: payload.machine } : {}),
      ...(payload.composition ? { composition: payload.composition } : {}),
      ...(payload.special ? { special: payload.special } : {}),
    });
  }, []);

  const onShare = async () => {
    const s = useCanvasStore.getState();
    const url = writeLabShareUrl(activeChapter, { ...buildSharePayload(s), lab: activeChapter });
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex h-[100dvh] flex-col bg-white font-sans text-slate-900">
      {/* Header */}
      <header className="panel-boost flex h-14 shrink-0 items-center gap-1.5 border-b border-slate-200 bg-white px-2 sm:gap-3 sm:px-4">
        <button
          onClick={() => setDrawer(true)}
          title="Chapters & controls"
          aria-label="Open chapters and controls"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:border-orange-300 hover:text-orange-600 md:hidden"
        >
          <Menu size={19} />
        </button>
        <button
          onClick={() => {
            window.location.hash = '';
          }}
          title="Back to home"
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left sm:flex-none"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-500 text-white shadow-sm">
            <Boxes size={20} strokeWidth={2.2} />
          </div>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-[12px] font-extrabold tracking-tight text-slate-900 hover:text-orange-700 sm:text-[13px]">
              3D VIRTUAL MATH LAB
            </p>
            <p className="hidden truncate text-[11px] font-medium text-slate-500 sm:block">Zero-login · 100% client-side · Bright classroom edition</p>
          </div>
        </button>

        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-1.5">
          <button
            onClick={undo}
            disabled={!canUndo}
            title="Undo (lab + drawings)"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:border-orange-300 hover:text-orange-600 disabled:opacity-35"
          >
            <Undo2 size={17} />
          </button>
          <button
            onClick={redo}
            disabled={!canRedo}
            title="Redo"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:border-orange-300 hover:text-orange-600 disabled:opacity-35"
          >
            <Redo2 size={17} />
          </button>
          <button
            onClick={() => setAutoRotate(!autoRotate)}
            title="Auto-rotate camera"
            className={`flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-[12px] font-semibold ${
              autoRotate ? 'border-orange-500 bg-orange-50 text-orange-700' : 'border-slate-200 text-slate-600 hover:text-orange-600'
            }`}
          >
            <RotateCw size={15} /> <span className="hidden sm:inline">Spin</span>
          </button>
          <button
            onClick={() => setWhiteboardActive(!whiteboardActive)}
            title="Teacher whiteboard overlay"
            className={`flex h-9 items-center gap-1.5 rounded-lg px-3 text-[12px] font-bold transition ${
              whiteboardActive ? 'bg-slate-900 text-white' : 'bg-orange-500 text-white hover:bg-orange-600'
            }`}
          >
            <PenLine size={15} />
            <span className="hidden min-[480px]:inline">{whiteboardActive ? 'Drawing…' : 'Whiteboard'}</span>
          </button>
          <button
            onClick={onShare}
            title="Copy share link (compressed state in URL hash)"
            className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-[12px] font-bold text-slate-700 hover:border-orange-400 hover:text-orange-600 sm:px-3"
          >
            {copied ? <Check size={15} className="text-green-600" /> : <Share2 size={15} />}
            <span className="hidden min-[480px]:inline">{copied ? 'Copied!' : 'Share'}</span>
          </button>
        </div>
      </header>

      {/* Body */}
      <div className="flex min-h-0 flex-1">
        {/* Left sidebar — chapters + lab controls (drag right edge to resize) */}
        <aside
          style={{ width: leftW }}
          className="nice-scroll panel-boost relative hidden shrink-0 flex-col overflow-y-auto border-r border-slate-200 bg-slate-50 md:flex"
        >
          <PanelHandle
            side="left"
            label="Drag to resize panel · double-click to reset"
            onResize={(dx) => setLeftW((w) => clampW(w + dx, 248, 460))}
            onReset={() => setLeftW(320)}
          />
          <div className="border-b border-slate-200 p-3">
            <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <BookOpen size={13} /> Chapters
            </p>
            <ChapterList chapters={chapters} activeChapter={activeChapter} onSelectChapter={onSelectChapter} />
          </div>
          <div className="p-3">
            <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <FlaskConical size={13} /> Lab controls
            </p>
            {leftPanel}
            {leftFooter}
          </div>
        </aside>

        {/* Center — hybrid 3D/2D workspace (full-bleed canvas on mobile) */}
        <main className="relative min-h-0 min-w-0 flex-1 bg-white">
          {children}
          {/* Mobile Concept Intro trigger */}
          <button
            onClick={() => setSheet(true)}
            className="absolute bottom-14 right-3 z-20 flex items-center gap-1.5 rounded-full bg-slate-900 px-3.5 py-2.5 text-[12px] font-bold text-white shadow-lg transition active:scale-95 lg:hidden"
          >
            <BookOpen size={15} /> Concept Intro
          </button>
          <div className="pointer-events-none absolute bottom-4 left-1/2 z-10 w-max max-w-[92vw] -translate-x-1/2">
            <div className="flex max-w-[90vw] items-center gap-2.5 overflow-hidden text-ellipsis whitespace-nowrap rounded-full border border-slate-200 bg-white/90 px-5 py-2.5 text-[14px] font-semibold text-slate-500 shadow-sm backdrop-blur">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-orange-500" />
              {hint}
            </div>
          </div>
        </main>

        {/* Right panel — Concept Intro + live math, desktop (drag left edge to resize) */}
        <aside
          style={{ width: rightW }}
          className="nice-scroll panel-boost relative hidden shrink-0 overflow-y-auto border-l border-slate-200 bg-white lg:block"
        >
          <PanelHandle
            side="right"
            label="Drag to resize panel · double-click to reset"
            onResize={(dx) => setRightW((w) => clampW(w + dx, 320, 620))}
            onReset={() => setRightW(420)}
          />
          {rightPanel}
        </aside>
      </div>

      {/* Mobile drawer — chapters + lab controls */}
      {drawer && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Chapters and controls">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setDrawer(false)} />
          <div className="nice-scroll panel-boost absolute inset-y-0 left-0 flex w-80 max-w-[86vw] flex-col overflow-y-auto bg-slate-50 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 bg-white p-3">
              <p className="text-[12px] font-extrabold uppercase tracking-wider text-slate-700">Chapters & controls</p>
              <button
                onClick={() => setDrawer(false)}
                aria-label="Close controls"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600"
              >
                <X size={17} />
              </button>
            </div>
            <div className="border-b border-slate-200 p-3">
              <ChapterList
                chapters={chapters}
                activeChapter={activeChapter}
                onSelectChapter={onSelectChapter}
                onNavigate={() => setDrawer(false)}
              />
            </div>
            <div className="p-3">
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <FlaskConical size={13} /> Lab controls
              </p>
              {leftPanel}
              {leftFooter}
            </div>
          </div>
        </div>
      )}

      {/* Mobile bottom sheet — Concept Intro */}
      {sheet && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Concept introduction">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setSheet(false)} />
          <div className="panel-boost absolute inset-x-0 bottom-0 max-h-[78dvh] overflow-y-auto rounded-t-3xl bg-white shadow-2xl">
            <div className="sticky top-0 border-b border-slate-100 bg-white/95 px-4 pb-2 pt-2.5 backdrop-blur">
              <div className="mx-auto h-1.5 w-12 rounded-full bg-slate-200" />
              <div className="mt-1.5 flex items-center justify-between">
                <p className="text-[12px] font-extrabold uppercase tracking-wider text-slate-700">Concept Intro</p>
                <button
                  onClick={() => setSheet(false)}
                  aria-label="Close concept intro"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600"
                >
                  <X size={17} />
                </button>
              </div>
            </div>
            {rightPanel}
          </div>
        </div>
      )}
    </div>
  );
}
