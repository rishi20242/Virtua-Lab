import { Boxes, ArrowRight, Share2, PenLine, MonitorSmartphone, GraduationCap, FlaskConical } from 'lucide-react';
import { SYLLABUS, type LabId } from '../data/syllabus.data';

interface Props {
  onStart: () => void;
  onSelectLab: (id: LabId) => void;
}

/**
 * Public landing page — light classroom aesthetic.
 * Routes into the workspace via `#lab/:id` (see App routing).
 */
export default function LandingPage({ onStart, onSelectLab }: Props) {
  return (
    <div className="min-h-[100dvh] overflow-y-auto bg-white font-sans text-slate-900">
      {/* Top bar */}
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-24 max-w-6xl items-center gap-3.5 px-4 sm:px-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500 text-white shadow-sm">
            <Boxes size={26} strokeWidth={2.2} />
          </div>
          <p className="truncate text-[17px] font-extrabold tracking-tight sm:text-[19px]">
            Virtual <span className="text-orange-600">Math Lab</span>
          </p>
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden rounded-full bg-orange-100 px-3.5 py-2 text-[13px] font-bold text-orange-700 sm:inline">
              8 labs · No login
            </span>
            <button
              onClick={onStart}
              className="rounded-xl bg-orange-500 px-5 py-3 text-[14.5px] font-bold text-white transition hover:bg-orange-600"
            >
              Start Exploring
            </button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: 'radial-gradient(#FED7AA 1.2px, transparent 1.2px)',
            backgroundSize: '26px 26px',
            maskImage: 'radial-gradient(ellipse 90% 80% at 50% 20%, black 30%, transparent 75%)',
            WebkitMaskImage: 'radial-gradient(ellipse 90% 80% at 50% 20%, black 30%, transparent 75%)',
          }}
        />
        <div aria-hidden className="pointer-events-none absolute -top-24 left-1/2 h-72 w-[42rem] -translate-x-1/2 rounded-full bg-orange-100 blur-3xl" />
        <div className="relative mx-auto max-w-4xl px-4 pb-12 pt-12 text-center sm:pt-20">
          <p className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-[11.5px] font-bold text-orange-700">
            <GraduationCap size={14} /> Samacheer Kalvi · Class 10 Mathematics
          </p>
          <h1 className="mt-4 text-[34px] font-extrabold leading-[1.05] tracking-tight sm:text-[56px]">
            Virtual <span className="text-orange-600">Math Lab</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-[15px] leading-relaxed text-slate-600 sm:text-[18px]">
            Interactive 3D manipulatives for Samacheer Kalvi Mathematics. Orbit planes, unroll cans,
            drag triangle vertices — then share your exact scene with a link.
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-2.5 sm:flex-row">
            <button
              onClick={onStart}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-orange-500 px-7 py-3.5 text-[15px] font-bold text-white shadow-lg shadow-orange-200 transition hover:bg-orange-600 sm:w-auto"
            >
              Start Exploring <ArrowRight size={18} />
            </button>
            <a
              href="#chapters"
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-7 py-3.5 text-[15px] font-bold text-slate-800 transition hover:border-orange-400 hover:text-orange-600 sm:w-auto"
            >
              <FlaskConical size={18} /> Browse 8 chapters
            </a>
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[12.5px] font-semibold text-slate-500">
            <span className="flex items-center gap-1.5"><MonitorSmartphone size={15} className="text-orange-500" /> Works on phones &amp; desktops</span>
            <span className="flex items-center gap-1.5"><Share2 size={15} className="text-orange-500" /> 100% client-side share links</span>
            <span className="flex items-center gap-1.5"><PenLine size={15} className="text-orange-500" /> Teacher whiteboard overlay</span>
          </div>
        </div>
      </section>

      {/* Curriculum grid */}
      <section id="chapters" className="mx-auto max-w-6xl scroll-mt-16 px-4 pb-16">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-[22px] font-extrabold tracking-tight sm:text-[26px]">Choose your chapter</h2>
            <p className="mt-1 text-[13.5px] text-slate-500">Each card opens a live 3D lab with pedagogy, controls and whiteboard.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {SYLLABUS.map((entry, i) => (
            <button
              key={entry.id}
              onClick={() => onSelectLab(entry.id)}
              className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:-translate-y-0.5 hover:border-orange-500 hover:shadow-lg hover:shadow-orange-100"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[12px] font-bold text-slate-400">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-orange-700">
                  {entry.status}
                </span>
              </div>
              <p className="mt-2 text-[12px] font-bold uppercase tracking-wide text-orange-600">{entry.label}</p>
              <p className="mt-1 text-[14.5px] font-extrabold leading-snug text-slate-900">{entry.title}</p>
              <p className="mt-1 line-clamp-2 text-[12.5px] leading-relaxed text-slate-500">{entry.tagline}</p>
              <span className="mt-3 inline-flex items-center gap-1 text-[12.5px] font-bold text-slate-700 transition group-hover:text-orange-600">
                Open lab <ArrowRight size={15} className="transition group-hover:translate-x-0.5" />
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Steps strip */}
      <section className="border-t border-slate-200 bg-slate-50">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-3 px-4 py-10 sm:grid-cols-3">
          {[
            ['1 · Pick a chapter', 'Every lab opens with a concept intro and a real-world engineering story.'],
            ['2 · Play with the maths', 'Drag sliders, orbit the 3D scene, sketch over it with the whiteboard.'],
            ['3 · Share the moment', 'One click copies a link that restores your exact scene — no account.'],
          ].map(([title, body]) => (
            <div key={title} className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-[13.5px] font-extrabold text-slate-900">{title}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-slate-600">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-slate-200">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-1 px-4 py-5 text-[12px] text-slate-500 sm:flex-row">
          <p className="font-semibold">Virtual Math Lab · Built for Samacheer Kalvi Class 10</p>
          <p>Runs entirely in your browser. Nothing is uploaded, ever.</p>
        </div>
      </footer>
    </div>
  );
}
