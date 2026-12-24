import React, { useEffect } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useStudioStore } from './store/useStudioStore';
import { TopToolbar } from './components/studio/TopToolbar';
import { LeftSidebar } from './components/studio/LeftSidebar';
import { SeamlessCanvas } from './components/canvas/SeamlessCanvas';
import { RightInspector } from './components/studio/RightInspector';
import { InstagramPreviewModal } from './components/modals/InstagramPreviewModal';
import { ExportModal } from './components/modals/ExportModal';
import { OrientationModal } from './components/modals/OrientationModal';
import { ContactSheetModal } from './components/modals/ContactSheetModal';

export const App: React.FC = () => {
  const initialize = useStudioStore((s) => s.initialize);
  const toast = useStudioStore((s) => s.toast);
  const clearToast = useStudioStore((s) => s.clearToast);

  useEffect(() => {
    initialize();
  }, [initialize]);

  return (
    <div className="h-screen w-screen flex flex-col bg-[#121316] text-zinc-100 overflow-hidden">
      <TopToolbar />

      <div className="flex-1 flex min-h-0 overflow-hidden">
        <LeftSidebar />
        <SeamlessCanvas />
        <RightInspector />
      </div>

      <InstagramPreviewModal />
      <ExportModal />
      <OrientationModal />
      <ContactSheetModal />

      {/* Floating Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl border shadow-2xl flex items-center gap-2.5 text-xs font-semibold backdrop-blur-md ${
            toast.tone === 'success'
              ? 'bg-emerald-950/90 border-emerald-500/50 text-emerald-200'
              : toast.tone === 'error'
                ? 'bg-rose-950/90 border-rose-500/50 text-rose-200'
                : 'bg-zinc-900/95 border-zinc-700 text-zinc-100'
          }`}
        >
          {toast.tone === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
          {toast.tone === 'error' && <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />}
          {toast.tone === 'info' && <Info className="w-4 h-4 text-amber-300 shrink-0" />}
          <span>{toast.text}</span>
          <button type="button" onClick={clearToast} className="ml-1 opacity-70 hover:opacity-100">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};

export default App;
