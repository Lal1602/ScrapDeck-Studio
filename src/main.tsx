import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

interface ErrorBoundaryState {
  error: Error | null;
}

class StudioErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[ScrapDeck Studio ErrorBoundary]', error, info.componentStack);
  }

  handleResetDraft = async () => {
    try {
      await new Promise<void>((resolve) => {
        const req = indexedDB.deleteDatabase('scrapdeck-studio-db');
        req.onsuccess = () => resolve();
        req.onerror = () => resolve();
        req.onblocked = () => resolve();
      });
    } catch {
      // ignore
    }
    window.location.reload();
  };

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen w-screen bg-[#121316] text-zinc-100 flex items-center justify-center p-6">
          <div className="max-w-xl w-full bg-[#1a1c24] border border-rose-500/40 rounded-2xl p-6 space-y-4 shadow-2xl">
            <h1 className="text-base font-extrabold text-rose-300">
              Terjadi kendala saat merender ScrapDeck Studio
            </h1>
            <pre className="text-xs font-mono bg-zinc-950 border border-zinc-800 rounded-xl p-3.5 text-rose-200 overflow-auto max-h-64 whitespace-pre-wrap">
              {this.state.error.message}
              {'\n\n'}
              {this.state.error.stack}
            </pre>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-lg bg-amber-400 text-zinc-950 text-xs font-extrabold hover:bg-amber-300"
              >
                Muat Ulang Halaman
              </button>
              <button
                type="button"
                onClick={this.handleResetDraft}
                className="px-4 py-2 rounded-lg bg-zinc-800 text-zinc-200 text-xs font-semibold hover:bg-zinc-700"
              >
                Reset Draft Lokal & Muat Ulang
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Surface any fatal boot error visibly instead of leaving a silent dark page
window.addEventListener('error', (event) => {
  const root = document.getElementById('root');
  if (root && root.childElementCount === 0) {
    root.innerHTML = `<div style="padding:24px;color:#fecdd3;font-family:monospace;background:#121316;min-height:100vh">
      <h2 style="margin:0 0 12px;font-size:16px">Runtime Error saat memuat ScrapDeck Studio</h2>
      <pre style="white-space:pre-wrap;background:#09090b;padding:12px;border-radius:8px;border:1px solid #3f3f46">${String(
        event.error?.stack || event.message
      )}</pre>
    </div>`;
  }
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <StudioErrorBoundary>
      <App />
    </StudioErrorBoundary>
  </React.StrictMode>
);
