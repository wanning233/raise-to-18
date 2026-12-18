import { useState } from 'react';
import { BarChart3, CheckCircle2, ClipboardList, TrendingUp, X } from 'lucide-react';
import { EndingScreen } from './components/EndingScreen';
import { EventModal } from './components/EventModal';
import { FundMarketPanel } from './components/FundMarketPanel';
import { ReportsView } from './components/ReportsView';
import { SetupScreen } from './components/SetupScreen';
import { StageGoalCard } from './components/StageGoalCard';
import { TaskBoard } from './components/TaskBoard';
import { TopStatusBar } from './components/TopStatusBar';
import { TurnSummaryModal } from './components/TurnSummaryModal';
import { GameProvider, useGameStore } from './store/useGameStore';

function GameShell() {
  const { state, summaryModal, toast, dismissToast } = useGameStore();
  const [activeView, setActiveView] = useState<'dashboard' | 'reports'>('dashboard');
  const [mobileTab, setMobileTab] = useState<'tasks' | 'funds' | 'reports'>('tasks');

  if (!state) {
    return (
      <>
        <SetupScreen />
        {toast && <ToastBanner toast={toast} onDismiss={dismissToast} />}
      </>
    );
  }

  const showEnding = state.status === 'ended' && !summaryModal && activeView !== 'reports';

  return (
    <div className="min-h-screen bg-slate-50 pb-20 lg:pb-10">
      <TopStatusBar activeView={activeView} onSwitchView={setActiveView} />

      {showEnding ? (
        <EndingScreen onInspectReports={() => setActiveView('reports')} />
      ) : activeView === 'reports' ? (
        <ReportsView />
      ) : (
        <main className="mx-auto max-w-7xl px-4 py-5">
          {/* Desktop 70/30 layout, Mobile tab switched */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div
              className={`space-y-5 lg:col-span-8 ${
                mobileTab === 'tasks' ? 'block' : 'hidden lg:block'
              }`}
            >
              <StageGoalCard />
              <TaskBoard />
            </div>

            <div
              className={`lg:col-span-4 ${mobileTab === 'funds' ? 'block' : 'hidden lg:block'}`}
            >
              <FundMarketPanel />
            </div>
          </div>

          {mobileTab === 'reports' && (
            <div className="lg:hidden">
              <ReportsView />
            </div>
          )}
        </main>
      )}

      {/* Mobile Bottom Tab Bar */}
      {state.status === 'playing' && (
        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur lg:hidden">
          <div className="grid grid-cols-3">
            <button
              type="button"
              onClick={() => {
                setActiveView('dashboard');
                setMobileTab('tasks');
              }}
              className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold ${
                activeView === 'dashboard' && mobileTab === 'tasks'
                  ? 'text-indigo-600'
                  : 'text-slate-500'
              }`}
            >
              <ClipboardList className="h-4 w-4" />
              存钱与任务
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveView('dashboard');
                setMobileTab('funds');
              }}
              className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold ${
                activeView === 'dashboard' && mobileTab === 'funds'
                  ? 'text-indigo-600'
                  : 'text-slate-500'
              }`}
            >
              <TrendingUp className="h-4 w-4" />
              闲钱理财
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveView('reports');
                setMobileTab('reports');
              }}
              className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold ${
                activeView === 'reports' ? 'text-indigo-600' : 'text-slate-500'
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              账单与日记
            </button>
          </div>
        </nav>
      )}

      <EventModal />
      <TurnSummaryModal />
      {toast && <ToastBanner toast={toast} onDismiss={dismissToast} />}
    </div>
  );
}

function ToastBanner({
  toast,
  onDismiss,
}: {
  toast: { type: 'success' | 'error' | 'info'; text: string };
  onDismiss: () => void;
}) {
  const styles = {
    success: 'border-emerald-200 bg-emerald-50 text-emerald-900',
    error: 'border-rose-200 bg-rose-50 text-rose-900',
    info: 'border-indigo-200 bg-indigo-50 text-indigo-900',
  }[toast.type];

  return (
    <div className="fixed bottom-16 right-4 z-50 max-w-sm lg:bottom-5">
      <div
        className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold shadow-lg ${styles}`}
      >
        <CheckCircle2 className="h-4 w-4 shrink-0" />
        <span>{toast.text}</span>
        <button type="button" onClick={onDismiss} className="ml-1 opacity-60 hover:opacity-100">
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <GameProvider>
      <GameShell />
    </GameProvider>
  );
}
