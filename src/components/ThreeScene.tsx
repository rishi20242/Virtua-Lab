import { Suspense, type ReactNode } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid } from '@react-three/drei';
import { useCanvasStore } from '../store/useCanvasStore';

interface Props {
  children: ReactNode;
}

/**
 * Layer 1 (Bottom): R3F Canvas.
 * Bright classroom look — white background, soft shadows, slate grid.
 */
export default function ThreeScene({ children }: Props) {
  const cameraPosition = useCanvasStore((s) => s.cameraPosition);
  const autoRotate = useCanvasStore((s) => s.autoRotate);
  const setCameraPosition = useCanvasStore((s) => s.setCameraPosition);

  return (
    <Canvas
      dpr={[1, 2]}
      shadows={false}
      camera={{ position: cameraPosition, fov: 45, near: 0.1, far: 200 }}
      style={{ background: '#FFFFFF' }}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => gl.setClearColor('#FFFFFF', 1)}
    >
      <fog attach="fog" args={['#F1F5F9', 22, 46]} />
      <color attach="background" args={['#FFFFFF']} />

      {/* Bright classroom lighting */}
      <hemisphereLight args={['#FFFFFF', '#E2E8F0', 0.95]} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[6, 10, 4]} intensity={1.15} color="#FFFFFF" />
      <directionalLight position={[-6, 4, -6]} intensity={0.3} color="#FFF7ED" />

      <Suspense fallback={null}>
        {children}

        {/* 3D Cartesian grid helper — crisp slate on white */}
        <Grid
          position={[0, -0.01, 0]}
          args={[24, 24]}
          cellSize={1}
          cellThickness={0.8}
          cellColor="#CBD5E1"
          sectionSize={4}
          sectionThickness={1.2}
          sectionColor="#94A3B8"
          fadeDistance={42}
          fadeStrength={2.5}
          infiniteGrid={false}
        />
        <axesHelper args={[5.5]} />
      </Suspense>

      <OrbitControls
        makeDefault
        autoRotate={autoRotate}
        autoRotateSpeed={0.9}
        enableDamping
        dampingFactor={0.08}
        maxDistance={30}
        minDistance={2.5}
        maxPolarAngle={Math.PI * 0.495}
        target={[0, 0, 0]}
        onEnd={(e) => {
          // OrbitControls 'end' target is the controls object; .object is its camera
          const cam = (e?.target as unknown as { object?: THREE.Camera })?.object;
          if (cam) {
            const p = cam.position;
            setCameraPosition([Number(p.x.toFixed(2)), Number(p.y.toFixed(2)), Number(p.z.toFixed(2))]);
          }
        }}
      />
    </Canvas>
  );
}
