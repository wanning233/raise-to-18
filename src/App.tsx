import { useState } from 'react';
import { ArrowRight, CheckCircle2, HelpCircle, X } from 'lucide-react';
import { ChildStageHero } from './components/ChildStageHero';
import { EndingScreen } from './components/EndingScreen';
import { EventModal } from './components/EventModal';
import { ExplorationModal } from './components/ExplorationModal';
import { FundMarketPanel } from './components/FundMarketPanel';
import { ReportsView } from './components/ReportsView';
import { SetupScreen } from './components/SetupScreen';
import { StageGoalCard } from './components/StageGoalCard';
import { TaskBoard } from './components/TaskBoard';
import { TopStatusBar } from './components/TopStatusBar';
import { TurnSummaryModal } from './components/TurnSummaryModal';
import { GameProvider, useGameStore } from './store/useGameStore';

function GameShell() {
  const { state, summaryModal, toast, dismissToast, beginNextTurn } = useGameStore();
  const [activeView, setActiveView] = useState<'dashboard' | 'reports'>('dashboard');
  const [fundsOpen, setFundsOpen] = useState(false);
  const [hideGuide, setHideGuide] = useState(false);

  if (!state) {
    return (
      <>
        <SetupScreen />
        {toast && <ToastBanner toast={toast} onDismiss={dismissToast} />}
      </>
    );
  }

  const showEnding = state.status === 'ended' && !summaryModal && activeView !== 'reports';
  const completedTasksCount = state.activeTasks.filter((t) => t.completed).length;

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50/40 via-slate-50 to-slate-100/80 pb-28">
      <TopStatusBar
        activeView={activeView}
        onSwitchView={setActiveView}
        onOpenFunds={() => setFundsOpen(true)}
      />

      {showEnding ? (
        <EndingScreen onInspectReports={() => setActiveView('reports')} />
      ) : activeView === 'reports' ? (
        <ReportsView />
      ) : (
        <main className="mx-auto max-w-4xl space-y-5 px-4 py-5">
          {/* Ultra-clear 3-step How-To-Play Banner for new players */}
          {!hideGuide && state.turn <= 3 && (
            <div className="flex items-start justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50/80 px-4 py-3 text-xs text-indigo-900">
              <div className="flex items-start gap-2">
                <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                <div>
                  <strong className="font-extrabold">3 步秒懂怎么玩：</strong>
                  <span>
                    ① 点下方喜欢的<strong>行动卡</strong>赚/省钱或陪娃 → ② 把手里的现金存进
                    <strong>主线存钱任务</strong> → ③ 点底部大按钮
                    <strong>「进入下一半年」</strong>让宝宝长大！
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setHideGuide(true)}
                className="shrink-0 rounded-lg p-1 text-indigo-500 hover:bg-indigo-100"
                title="知道了"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* 1. Visual Kid Stage + 4 Big Stats */}
          <ChildStageHero />

          {/* 2. Clear Stage Quest + Quick Save */}
          <StageGoalCard />

          {/* 3. 4 Curated Action Cards */}
          <TaskBoard />
        </main>
      )}

      {/* Big Unmistakable Sticky Bottom Game Action Button */}
      {state.status === 'playing' && activeView === 'dashboard' && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/90 bg-white/95 px-4 py-3 backdrop-blur">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
            <div className="hidden text-xs font-semibold text-slate-500 sm:block">
              {completedTasksCount === 0
                ? '💡 可以先挑 1~2 张行动卡做完，再点右边进入下一半年'
                : `✅ 本半年已做 ${completedTasksCount} 张卡，准备好就让宝宝长大吧！`}
            </div>
            <button
              type="button"
              onClick={beginNextTurn}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3 text-sm font-extrabold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-105 active:scale-[0.99] sm:w-auto sm:min-w-[240px]"
            >
              <span>进入下一半年 · 宝宝长大</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <FundMarketPanel open={fundsOpen} onClose={() => setFundsOpen(false)} />
      <ExplorationModal />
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
    <div className="fixed right-4 top-16 z-50 max-w-sm">
      <div
        className={`flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-bold shadow-lg ${styles}`}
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
