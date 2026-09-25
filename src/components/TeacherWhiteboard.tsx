import { useEffect, useRef } from 'react';
import { getStroke } from 'perfect-freehand';
import { Eraser, PenLine, Square, Circle, MoveUpRight, Trash2, X } from 'lucide-react';
import { useCanvasStore, uid, type WhiteboardTool } from '../store/useCanvasStore';

// ---------------------------------------------------------------------------
// Layer 3 (Top): transparent 2D teacher whiteboard over the 3D canvas.
// pointer-events-none until activated. Orange pen via perfect-freehand.
// ---------------------------------------------------------------------------

function getSvgPathFromStroke(stroke: number[][]): string {
  if (!stroke.length) return '';
  const d = stroke.reduce(
    (acc, [x0, y0], i, arr) => {
      const [x1, y1] = arr[(i + 1) % arr.length];
      acc.push(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
      return acc;
    },
    ['M', ...stroke[0], 'Q'],
  );
  d.push('Z');
  return d.join(' ');
}

const TOOL_BUTTONS: { id: WhiteboardTool; label: string; icon: typeof PenLine }[] = [
  { id: 'pen', label: 'Pen', icon: PenLine },
  { id: 'eraser', label: 'Eraser', icon: Eraser },
  { id: 'rect', label: 'Rect', icon: Square },
  { id: 'circle', label: 'Circle', icon: Circle },
  { id: 'arrow', label: 'Arrow', icon: MoveUpRight },
];

export default function TeacherWhiteboard() {
  const active = useCanvasStore((s) => s.whiteboardActive);
  const tool = useCanvasStore((s) => s.whiteboardTool);
  const color = useCanvasStore((s) => s.whiteboardColor);
  const size = useCanvasStore((s) => s.whiteboardSize);
  const strokes = useCanvasStore((s) => s.strokes);

  const setActive = useCanvasStore((s) => s.setWhiteboardActive);
  const setTool = useCanvasStore((s) => s.setWhiteboardTool);
  const setColor = useCanvasStore((s) => s.setWhiteboardColor);
  const setSize = useCanvasStore((s) => s.setWhiteboardSize);
  const addStroke = useCanvasStore((s) => s.addStroke);
  const removeStrokeAt = useCanvasStore((s) => s.removeStrokeAt);
  const clearStrokes = useCanvasStore((s) => s.clearStrokes);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const draftRef = useRef<{ points: number[][]; from: [number, number] } | null>(null);
  const liveRef = useRef({ tool, color, size });
  liveRef.current = { tool, color, size };

  // Size canvas to parent with DPR scaling
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ro = new ResizeObserver(() => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
    });
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);

  // Redraw on every strokes / draft change.
  // NOTE: always reads strokes live from the store — never from the render
  // closure. A stale closure repainted pre-clear strokes whenever a pointer
  // event from an older render (move/up/leave) fired after Clear, which is
  // why the board never looked fully clean.
  const redraw = (draftPoints: number[][] | null = null, draftShape?: { from: [number, number]; to: [number, number]; kind: WhiteboardTool } | null) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const drawFreehand = (points: number[][], strokeColor: string, strokeSize: number) => {
      if (points.length === 1) {
        const [x, y] = points[0];
        ctx.beginPath();
        ctx.fillStyle = strokeColor;
        ctx.arc(x, y, strokeSize / 2, 0, Math.PI * 2);
        ctx.fill();
        return;
      }
      const outline = getStroke(points as [number, number, number][], {
        size: strokeSize,
        thinning: 0.65,
        smoothing: 0.5,
        streamline: 0.5,
      }) as number[][];
      const path = getSvgPathFromStroke(outline);
      ctx.fillStyle = strokeColor;
      ctx.fill(new Path2D(path));
    };

    const drawShape = (
      from: [number, number],
      to: [number, number],
      kind: WhiteboardTool,
      strokeColor: string,
      strokeSize: number,
    ) => {
      ctx.strokeStyle = strokeColor;
      ctx.fillStyle = strokeColor;
      ctx.lineWidth = strokeSize;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const [x1, y1] = from;
      const [x2, y2] = to;
      if (kind === 'rect') {
        ctx.strokeRect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1));
      } else if (kind === 'circle') {
        const cx = (x1 + x2) / 2;
        const cy = (y1 + y2) / 2;
        const rx = Math.abs(x2 - x1) / 2;
        const ry = Math.abs(y2 - y1) / 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, Math.max(rx, 2), Math.max(ry, 2), 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (kind === 'arrow') {
        const angle = Math.atan2(y2 - y1, x2 - x1);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        const head = 12 + strokeSize;
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - head * Math.cos(angle - Math.PI / 7), y2 - head * Math.sin(angle - Math.PI / 7));
        ctx.lineTo(x2 - head * Math.cos(angle + Math.PI / 7), y2 - head * Math.sin(angle + Math.PI / 7));
        ctx.closePath();
        ctx.fill();
      }
    };

    for (const st of useCanvasStore.getState().strokes) {
      if (st.kind === 'pen') drawFreehand(st.points, st.color, st.size);
      else if (st.shapeFrom && st.shapeTo) drawShape(st.shapeFrom, st.shapeTo, st.kind, st.color, st.size);
    }
    if (draftPoints && draftPoints.length) {
      const { tool: t, color: c, size: sz } = liveRef.current;
      if (t === 'pen') drawFreehand(draftPoints, c, sz);
      else if (draftShape) drawShape(draftShape.from, draftShape.to, t, c, sz);
    }
  };

  useEffect(() => {
    redraw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strokes, color, size]);

  const posOf = (e: React.PointerEvent) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return [e.clientX - rect.left, e.clientY - rect.top] as [number, number];
  };

  /** Hard clear: kill any in-flight draft, empty the store, and wipe the
   * bitmap synchronously (identity transform) so no stale frame can linger. */
  const onClearAll = () => {
    draftRef.current = null;
    clearStrokes();
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (!active) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    const [x, y] = posOf(e);
    const { tool: t } = liveRef.current;
    if (t === 'eraser') {
      removeStrokeAt(x, y, 20);
      return;
    }
    draftRef.current = { points: [[x, y]], from: [x, y] };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!active || !draftRef.current) return;
    if (e.buttons === 0 && e.pointerType === 'mouse') return;
    const [x, y] = posOf(e);
    const { tool: t } = liveRef.current;
    if (t === 'eraser') {
      removeStrokeAt(x, y, 20);
      return;
    }
    const draft = draftRef.current;
    if (t === 'pen') {
      draft.points.push([x, y]);
      redraw(draft.points);
    } else {
      redraw(draft.points, { from: draft.from, to: [x, y], kind: t });
      draft.points.push([x, y]);
      draft.points = [draft.points[0]];
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (!active || !draftRef.current) return;
    const [x, y] = posOf(e);
    const { tool: t, color: c, size: sz } = liveRef.current;
    const draft = draftRef.current;
    draftRef.current = null;
    if (t === 'eraser') {
      redraw();
      return;
    }
    if (t === 'pen') {
      const pts = [...draft.points, [x, y]];
      if (pts.length < 2) return;
      addStroke({ id: uid(), points: pts, color: c, size: sz, kind: 'pen' });
    } else {
      const dist = Math.hypot(x - draft.from[0], y - draft.from[1]);
      if (dist < 6) {
        redraw();
        return;
      }
      addStroke({
        id: uid(),
        points: [draft.from, [x, y]],
        color: c,
        size: sz,
        kind: t,
        shapeFrom: draft.from,
        shapeTo: [x, y],
      });
    }
    redraw();
  };

  return (
    <div ref={wrapRef} className="pointer-events-none absolute inset-0 z-20">
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 h-full w-full touch-none ${active ? 'pointer-events-auto cursor-crosshair' : 'pointer-events-none'}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
      />

      {active && (
        <div className="pointer-events-auto absolute left-1/2 top-3 flex -translate-x-1/2 items-center gap-1 rounded-full border border-orange-200 bg-white/95 py-1.5 pl-2 pr-1.5 shadow-lg shadow-orange-100">
          {TOOL_BUTTONS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              title={label}
              onClick={() => setTool(id)}
              className={`flex h-8 w-8 items-center justify-center rounded-full transition ${
                tool === id ? 'bg-orange-500 text-white' : 'text-slate-600 hover:bg-orange-50 hover:text-orange-600'
              }`}
            >
              <Icon size={16} strokeWidth={2.2} />
            </button>
          ))}
          <div className="mx-1 h-5 w-px bg-slate-200" />
          {['#EA580C', '#2563EB', '#000000'].map((c) => (
            <button
              key={c}
              onClick={() => setColor(c)}
              className={`h-6 w-6 rounded-full border-2 ${color === c ? 'border-slate-900' : 'border-slate-200'}`}
              style={{ background: c }}
              title={c}
            />
          ))}
          <input
            type="range"
            min={2}
            max={14}
            value={size}
            onChange={(e) => setSize(Number(e.target.value))}
            className="ml-1 w-20"
            title="Pen size"
          />
          <button
            onClick={onClearAll}
            title="Clear all"
            className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 size={16} />
          </button>
          <button
            onClick={() => setActive(false)}
            title="Done"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-white hover:bg-slate-700"
          >
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
