import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';

interface Props {
  position: ComponentProps<typeof Html>['position'];
  zIndexRange?: [number, number];
  /** Leader-thread colour drawn from the anchor point to a moved pill */
  thread?: string;
  defaultOffset?: [number, number];
  children: ReactNode;
}

const clampScale = (s: number) => Math.min(2.4, Math.max(0.5, s));

/**
 * Interactive 3D pill — drop-in replacement for drei <Html>.
 * - Drag the card to move it (a dashed thread tethers it to its anchor).
 * - Drag the corner dot to resize it (0.5×–2.4×).
 * - Double-click snaps back to the anchor at 1×.
 * Thread + dot only appear once the pill leaves its anchor.
 */
export default function LabelPin({
  position,
  zIndexRange = [10, 0],
  thread = '#F97316',
  defaultOffset = [0, 0],
  children,
}: Props) {
  const [offset, setOffset] = useState<[number, number]>(defaultOffset);
  const [scale, setScale] = useState(1);
  const st = useRef<{
    drag: { sx: number; sy: number; ox: number; oy: number } | null;
    rs: { sy: number; s: number } | null;
  }>({ drag: null, rs: null });

  const controls = useThree((s) => s.controls) as unknown as { enabled: boolean } | null;

  useEffect(() => {
    const move = (e: PointerEvent) => {
      const d = st.current.drag;
      if (d) setOffset([d.ox + (e.clientX - d.sx), d.oy + (e.clientY - d.sy)]);
      const r = st.current.rs;
      if (r) setScale(clampScale(r.s + (e.clientY - r.sy) * 0.006));
    };
    const up = () => {
      st.current.drag = null;
      st.current.rs = null;
      if (controls) controls.enabled = true;
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
  }, [controls]);

  useEffect(
    () => () => {
      if (controls) controls.enabled = true;
    },
    [controls],
  );

  const [dx, dy] = offset;
  const showThread = Math.hypot(dx, dy) > 6;
  const left = Math.min(0, dx);
  const top = Math.min(0, dy);
  const w = Math.max(2, Math.abs(dx));
  const h = Math.max(2, Math.abs(dy));
  const ax = -left;
  const ay = -top;
  const bx = dx - left;
  const by = dy - top;

  return (
    <Html position={position} center zIndexRange={zIndexRange} style={{ pointerEvents: 'none' }}>
      <div style={{ position: 'relative', width: 0, height: 0 }}>
        {showThread && (
          <svg
            style={{ position: 'absolute', left, top, width: w, height: h, overflow: 'visible', pointerEvents: 'none' }}
          >
            <line
              x1={ax}
              y1={ay}
              x2={bx}
              y2={by}
              stroke={thread}
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeDasharray="7 5"
            />
            <circle cx={ax} cy={ay} r={4.5} fill={thread} stroke="#FFFFFF" strokeWidth={2} />
          </svg>
        )}
        <div
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest('[data-pin-resize]')) return;
            e.stopPropagation();
            st.current.drag = { sx: e.clientX, sy: e.clientY, ox: offset[0], oy: offset[1] };
            if (controls) controls.enabled = false;
          }}
          onDoubleClick={(e) => {
            e.stopPropagation();
            setOffset(defaultOffset);
            setScale(1);
          }}
          title="Drag to move · drag the corner dot to resize · double-click to reset"
          className="group"
          style={{
            position: 'absolute',
            left: dx,
            top: dy,
            transform: `translate(-50%, -50%) scale(${scale})`,
            pointerEvents: 'auto',
            cursor: 'move',
            touchAction: 'none',
            userSelect: 'none',
          }}
        >
          {children}
          <span
            data-pin-resize
            onPointerDown={(e) => {
              e.stopPropagation();
              st.current.rs = { sy: e.clientY, s: scale };
              if (controls) controls.enabled = false;
            }}
            title="Drag to resize"
            className="absolute -bottom-2 -right-2 h-4 w-4 rounded-full border-2 border-white bg-orange-500 opacity-0 shadow transition group-hover:opacity-100"
            style={{ cursor: 'nwse-resize', touchAction: 'none' }}
          />
        </div>
      </div>
    </Html>
  );
}
