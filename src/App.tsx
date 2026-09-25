import { useCallback, useEffect, useState, type ReactNode } from 'react';
import MainLayout from './components/MainLayout';
import ThreeScene from './components/ThreeScene';
import TeacherWhiteboard from './components/TeacherWhiteboard';
import LabErrorBoundary from './components/LabErrorBoundary';
import LandingPage from './components/LandingPage';
import { ThreePlanesLabScene, ThreePlanesLabControls, ThreePlanesLabIntro } from './labs/ThreePlanesLab';
import { SolidUnfolderLabScene, SolidUnfolderLabControls, SolidUnfolderLabIntro } from './labs/SolidUnfolderLab';
import { ArrowMappingLabScene, ArrowMappingLabControls, ArrowMappingLabIntro } from './labs/ArrowMappingLab';
import { HeightsDistance3DLabScene, HeightsDistance3DLabControls, HeightsDistance3DLabIntro } from './labs/HeightsDistance3DLab';
import { ThalesTheoremLabScene, ThalesTheoremLabControls, ThalesTheoremLabIntro } from './labs/ThalesTheoremLab';
import { EuclidTilingLabScene, EuclidTilingLabControls, EuclidTilingLabIntro } from './labs/EuclidTilingLab';
import { ShoelaceAreaLabScene, ShoelaceAreaLabControls, ShoelaceAreaLabIntro } from './labs/ShoelaceAreaLab';
import { ProbabilitySimLabScene, ProbabilitySimLabControls, ProbabilitySimLabIntro } from './labs/ProbabilitySimLab';
import { OrderedPairLabScene, OrderedPairLabControls, OrderedPairLabIntro } from './labs/OrderedPairLab';
import { CartesianProductLabScene, CartesianProductLabControls, CartesianProductLabIntro } from './labs/CartesianProductLab';
import { VerticalLineTestLabScene, VerticalLineTestLabControls, VerticalLineTestLabIntro } from './labs/VerticalLineTestLab';
import { GraphIdentifierLabScene, GraphIdentifierLabControls, GraphIdentifierLabIntro } from './labs/GraphIdentifierLab';
import { FunctionMachineLabScene, FunctionMachineLabControls, FunctionMachineLabIntro } from './labs/FunctionMachineLab';
import { CompositionLabScene, CompositionLabControls, CompositionLabIntro } from './labs/CompositionLab';
import { SpecialCasesLabScene, SpecialCasesLabControls, SpecialCasesLabIntro } from './labs/SpecialCasesLab';
import { SYLLABUS, getSyllabusEntry, type LabId } from './data/syllabus.data';
import { readShareFromLocation } from './lib/urlCompression';
import { useCanvasStore } from './store/useCanvasStore';

// ---------------------------------------------------------------------------
// Client-side routing (hash-based, zero dependencies).
//   "" or "#"            → landing page
//   "#lab/<id>"          → workspace with that lab (may carry &share=... state)
//   "#share=..." (legacy)→ workspace, lab taken from payload (or flagship)
// ---------------------------------------------------------------------------

export type Route = { name: 'landing' } | { name: 'lab'; labId: LabId };

export function parseRoute(hash: string): Route {
  if (hash.startsWith('#lab/')) {
    const id = hash.slice(5).split(/[&#?]/)[0];
    const entry = SYLLABUS.find((s) => s.id === id);
    // Stub chapters have no lab yet — send them back to the landing grid
    if (entry && entry.status === 'Live lab') return { name: 'lab', labId: entry.id };
    return { name: 'landing' };
  }
  if (hash.includes('share=')) {
    const lab = readShareFromLocation()?.lab;
    const entry = SYLLABUS.find((s) => s.id === lab);
    return { name: 'lab', labId: entry ? entry.id : 'ch3.2' };
  }
  return { name: 'landing' };
}

// ---------------------------------------------------------------------------
// Lab router — mounts scene + controls + intro per selected sub-concept.
// ---------------------------------------------------------------------------

interface LabSlots {
  scene: ReactNode;
  controls: ReactNode;
  intro: ReactNode;
  footer?: ReactNode;
}

function PlanesResetButton() {
  const resetPlanes = useCanvasStore((s) => s.resetPlanes);
  return (
    <button
      onClick={resetPlanes}
      className="mt-3 w-full rounded-lg border border-slate-200 bg-white py-2 text-[12px] font-bold text-slate-600 hover:border-orange-400 hover:text-orange-600"
    >
      Reset planes to defaults
    </button>
  );
}

const LABS: Partial<Record<LabId, LabSlots>> = {
  'ch1.2': {
    scene: <OrderedPairLabScene />,
    controls: <OrderedPairLabControls />,
    intro: <OrderedPairLabIntro />,
  },
  'ch1.3': {
    scene: <CartesianProductLabScene />,
    controls: <CartesianProductLabControls />,
    intro: <CartesianProductLabIntro />,
  },
  'ch1.6': {
    scene: <VerticalLineTestLabScene />,
    controls: <VerticalLineTestLabControls />,
    intro: <VerticalLineTestLabIntro />,
  },
  'ch1.10': {
    scene: <GraphIdentifierLabScene />,
    controls: <GraphIdentifierLabControls />,
    intro: <GraphIdentifierLabIntro />,
  },
  'ch1.5': {
    scene: <FunctionMachineLabScene />,
    controls: <FunctionMachineLabControls />,
    intro: <FunctionMachineLabIntro />,
  },
  'ch1.8': {
    scene: <SpecialCasesLabScene />,
    controls: <SpecialCasesLabControls />,
    intro: <SpecialCasesLabIntro />,
  },
  'ch1.9': {
    scene: <CompositionLabScene />,
    controls: <CompositionLabControls />,
    intro: <CompositionLabIntro />,
  },
  'ch1.7': {
    scene: <ArrowMappingLabScene />,
    controls: <ArrowMappingLabControls />,
    intro: <ArrowMappingLabIntro />,
  },
  'ch2.2': {
    scene: <EuclidTilingLabScene />,
    controls: <EuclidTilingLabControls />,
    intro: <EuclidTilingLabIntro />,
  },
  'ch3.2': {
    scene: <ThreePlanesLabScene />,
    controls: <ThreePlanesLabControls />,
    intro: <ThreePlanesLabIntro />,
    footer: <PlanesResetButton />,
  },
  'ch4.3': {
    scene: <ThalesTheoremLabScene />,
    controls: <ThalesTheoremLabControls />,
    intro: <ThalesTheoremLabIntro />,
  },
  'ch5.2': {
    scene: <ShoelaceAreaLabScene />,
    controls: <ShoelaceAreaLabControls />,
    intro: <ShoelaceAreaLabIntro />,
  },
  'ch6.3': {
    scene: <HeightsDistance3DLabScene />,
    controls: <HeightsDistance3DLabControls />,
    intro: <HeightsDistance3DLabIntro />,
  },
  'ch7.2': {
    scene: <SolidUnfolderLabScene />,
    controls: <SolidUnfolderLabControls />,
    intro: <SolidUnfolderLabIntro />,
  },
  'ch8.4': {
    scene: <ProbabilitySimLabScene />,
    controls: <ProbabilitySimLabControls />,
    intro: <ProbabilitySimLabIntro />,
  },
};

export default function App() {
  const [route, setRoute] = useState<Route>(() =>
    typeof window === 'undefined' ? { name: 'landing' } : parseRoute(window.location.hash),
  );

  useEffect(() => {
    const onHashChange = () => setRoute(parseRoute(window.location.hash));
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const openLab = useCallback((id: string) => {
    window.location.hash = `lab/${id}`;
  }, []);

  if (route.name === 'landing') {
    return <LandingPage onStart={() => openLab('ch3.2')} onSelectLab={openLab} />;
  }

  const labId = route.labId;
  const entry = getSyllabusEntry(labId);
  const lab = LABS[labId];
  if (!lab) {
    return <LandingPage onStart={() => openLab('ch3.2')} onSelectLab={openLab} />;
  }

  return (
    <MainLayout
      activeChapter={labId}
      onSelectChapter={openLab}
      chapters={SYLLABUS}
      hint={entry.hint}
      leftPanel={<LabErrorBoundary labName={`${entry.label} · controls`}><>{lab.controls}</></LabErrorBoundary>}
      rightPanel={<LabErrorBoundary labName={`${entry.label} · intro`}><>{lab.intro}</></LabErrorBoundary>}
      leftFooter={lab.footer}
    >
      <div className="absolute inset-0">
        {/* key remounts the Canvas per lab for a clean 3D state */}
        <ThreeScene key={labId}>
          <LabErrorBoundary labName={`${entry.label} · 3D scene`}><>{lab.scene}</></LabErrorBoundary>
        </ThreeScene>
        <TeacherWhiteboard />
      </div>
    </MainLayout>
  );
}
