import { Component, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  /** Lab label shown in the fallback card, e.g. "Ch 7.2 · Mensuration: Nets" */
  labName: string;
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/**
 * Isolates lab-module crashes so one bad render shows a fallback card
 * instead of white-screening the whole application shell.
 * Remount (via key change or Retry) clears the error state.
 */
export default class LabErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: { componentStack: string }) {
    // Client-only app: log locally for teacher/dev diagnosis.
    console.error(`[Virtual Math Lab] Crash in ${this.props.labName}:`, error, info.componentStack);
  }

  componentDidUpdate(prev: Props) {
    if (prev.labName !== this.props.labName && this.state.error) {
      this.setState({ error: null });
    }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex h-full min-h-[240px] items-center justify-center bg-white p-6">
          <div className="max-w-sm rounded-2xl border-2 border-red-200 bg-red-50 p-5 text-center">
            <AlertTriangle size={28} className="mx-auto text-red-500" />
            <p className="mt-2 text-[14px] font-extrabold text-slate-900">This lab ran into a problem</p>
            <p className="mt-1 font-mono text-[11px] text-slate-500">{this.props.labName}</p>
            <p className="mt-2 text-[12px] leading-snug text-slate-600">
              The rest of the app is fine. Retry the lab, or switch chapters — your whiteboard is untouched.
            </p>
            <button
              onClick={() => this.setState({ error: null })}
              className="mx-auto mt-3 flex items-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2 text-[12px] font-bold text-white hover:bg-orange-600"
            >
              <RotateCcw size={14} /> Retry lab
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
