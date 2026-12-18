import { BarChart3, Download, Home, LayoutDashboard, TrendingUp } from 'lucide-react';
import { getTotalFundMarketValue } from '../engine/fundMarket';
import { useGameStore } from '../store/useGameStore';
import { formatCNY } from '../utils/format';

interface TopStatusBarProps {
  activeView: 'dashboard' | 'reports';
  onSwitchView: (view: 'dashboard' | 'reports') => void;
  onOpenFunds: () => void;
}

export function TopStatusBar({ activeView, onSwitchView, onOpenFunds }: TopStatusBarProps) {
  const { state, returnToSetup, exportCurrentSave } = useGameStore();
  if (!state) return null;

  const fundTotal = getTotalFundMarketValue(state.holdings, state.market);

  const handleExport = () => {
    const json = exportCurrentSave();
    if (!json) return;
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `raise-to-18-${state.config.childName}-T${state.turn}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-2 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={returnToSetup}
            title="返回首页/换存档"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-100"
          >
            <Home className="h-4 w-4" />
          </button>
          <span className="text-sm font-black tracking-tight text-slate-900">
            养娃到 18 岁
          </span>
        </div>

        <div className="flex items-center gap-2">
          {state.status === 'playing' && (
            <button
              type="button"
              onClick={onOpenFunds}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 transition hover:bg-amber-100"
            >
              <TrendingUp className="h-3.5 w-3.5" />
              <span>闲钱买基金</span>
              {fundTotal > 0 && (
                <span className="hidden rounded bg-white/80 px-1.5 py-0.5 text-[10px] tabular-nums sm:inline">
                  {formatCNY(fundTotal)}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => onSwitchView(activeView === 'reports' ? 'dashboard' : 'reports')}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
              activeView === 'reports'
                ? 'border-indigo-500 bg-indigo-600 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            {activeView === 'reports' ? (
              <>
                <LayoutDashboard className="h-3.5 w-3.5" />
                回到游戏
              </>
            ) : (
              <>
                <BarChart3 className="h-3.5 w-3.5" />
                账单与日记
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleExport}
            title="导出存档备份"
            className="hidden h-8 w-8 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-100 sm:inline-flex"
          >
            <Download className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
}
