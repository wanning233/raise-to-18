import {
  ArrowRight,
  BarChart3,
  Battery,
  Download,
  Heart,
  Home,
  LayoutDashboard,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { CITIES } from '../data/cities';
import { getStageForTurn, TOTAL_TURNS } from '../data/stages';
import { computeNetWorth } from '../engine/turnEngine';
import { useGameStore } from '../store/useGameStore';
import { formatCNY, formatTurnAge } from '../utils/format';

interface TopStatusBarProps {
  activeView: 'dashboard' | 'reports';
  onSwitchView: (view: 'dashboard' | 'reports') => void;
}

export function TopStatusBar({ activeView, onSwitchView }: TopStatusBarProps) {
  const { state, beginNextTurn, returnToSetup, exportCurrentSave } = useGameStore();
  if (!state) return null;

  const netWorth = computeNetWorth(state);
  const currentStage = getStageForTurn(state.turn);
  const progressPct = Math.min(100, Math.round(((state.turn - 1) / TOTAL_TURNS) * 100));
  const isLowEnergy = state.energy < 20;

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
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto max-w-7xl px-4 py-3">
        {/* Top Row: Identity + Navigation + Primary Next Turn Button */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={returnToSetup}
              title="返回开局与存档页"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-100"
            >
              <Home className="h-4 w-4" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-slate-900">
                  {state.config.childName} · {formatTurnAge(state.turn)}
                </h1>
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                  {currentStage.name}
                </span>
                <span className="hidden rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 sm:inline">
                  {CITIES[state.config.cityTier].name}
                </span>
              </div>
              <div className="mt-1 flex items-center gap-2">
                <div className="h-1.5 w-32 overflow-hidden rounded-full bg-slate-200 sm:w-44">
                  <div
                    className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <span className="text-[11px] tabular-nums text-slate-500">
                  第 {Math.min(state.turn, TOTAL_TURNS)} / {TOTAL_TURNS} 回合（距 18 岁还有{' '}
                  {Math.max(0, TOTAL_TURNS - state.turn + 1)} 个半年）
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-xl border border-slate-200 bg-slate-100/80 p-0.5 text-xs font-medium">
              <button
                type="button"
                onClick={() => onSwitchView('dashboard')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 transition ${
                  activeView === 'dashboard'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                工作台
              </button>
              <button
                type="button"
                onClick={() => onSwitchView('reports')}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 transition ${
                  activeView === 'reports'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5" />
                账单与档案
              </button>
            </div>

            <button
              type="button"
              onClick={handleExport}
              title="导出当前存档 JSON 备份"
              className="hidden h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-100 sm:inline-flex"
            >
              <Download className="h-4 w-4" />
            </button>

            {state.status === 'playing' && (
              <button
                type="button"
                onClick={beginNextTurn}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 active:scale-[0.98] sm:text-sm"
              >
                结束本半年
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Bottom Metrics Strip */}
        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2">
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Wallet className="h-3.5 w-3.5 text-emerald-600" />
                可用活期现金
              </span>
              {state.debt > 0 && (
                <span className="font-semibold text-rose-600">负债 {formatCNY(state.debt)}</span>
              )}
            </div>
            <div className="mt-0.5 text-base font-bold tabular-nums text-slate-900">
              {formatCNY(state.cash)}
            </div>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2">
            <div className="text-[11px] text-slate-500">家庭总净资产</div>
            <div
              className={`mt-0.5 text-base font-bold tabular-nums ${
                netWorth < 0 ? 'text-rose-600' : 'text-slate-900'
              }`}
            >
              {formatCNY(netWorth)}
            </div>
          </div>

          <div
            className={`rounded-xl border px-3 py-2 ${
              isLowEnergy
                ? 'border-rose-200 bg-rose-50/80'
                : 'border-slate-100 bg-slate-50/80'
            }`}
          >
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1 text-slate-600">
                <Battery className={`h-3.5 w-3.5 ${isLowEnergy ? 'text-rose-600' : 'text-amber-500'}`} />
                家长精力
              </span>
              <span
                className={`font-semibold tabular-nums ${
                  isLowEnergy ? 'text-rose-600' : 'text-slate-700'
                }`}
              >
                {state.energy} / 100
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full rounded-full transition-all ${
                  isLowEnergy ? 'bg-rose-500' : state.energy < 40 ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${state.energy}%` }}
              />
            </div>
            {isLowEnergy && (
              <div className="mt-0.5 text-[10px] font-medium text-rose-600">
                低于 20 将触发过劳医疗支出！
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2">
            <div className="flex items-center justify-between text-[11px] text-slate-600">
              <span className="inline-flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                成长 {state.growth}
              </span>
              <span className="inline-flex items-center gap-1">
                <Heart className="h-3.5 w-3.5 text-rose-500" />
                幸福 {state.happiness}
              </span>
            </div>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5">
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-indigo-500 transition-all"
                  style={{ width: `${state.growth}%` }}
                />
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-rose-400 transition-all"
                  style={{ width: `${state.happiness}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
