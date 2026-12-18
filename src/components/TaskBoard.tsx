import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { getScaledRoutineChildCost, getStageForTurn } from '../data/stages';
import { computeHalfYearHouseholdCost, computeHalfYearSalary } from '../engine/turnEngine';
import { useGameStore } from '../store/useGameStore';
import type { ActiveTask } from '../types/game';
import { formatCNY, formatSignedCNY } from '../utils/format';

function getCardStyle(task: ActiveTask) {
  if (task.category === 'earn') {
    return {
      emoji: '💼',
      tag: '赚钱卡',
      border: 'border-amber-200 hover:border-amber-400',
      badge: 'bg-amber-100 text-amber-800',
      btn: 'bg-amber-500 hover:bg-amber-600 text-white',
    };
  }
  if (task.category === 'save') {
    return {
      emoji: '✂️',
      tag: '省钱卡',
      border: 'border-emerald-200 hover:border-emerald-400',
      badge: 'bg-emerald-100 text-emerald-800',
      btn: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    };
  }
  if (task.energyCost < 0) {
    return {
      emoji: '🛋️',
      tag: '回血卡',
      border: 'border-violet-200 hover:border-violet-400',
      badge: 'bg-violet-100 text-violet-800',
      btn: 'bg-violet-600 hover:bg-violet-700 text-white',
    };
  }
  return {
    emoji: '🎈',
    tag: '带娃卡',
    border: 'border-sky-200 hover:border-sky-400',
    badge: 'bg-sky-100 text-sky-800',
    btn: 'bg-sky-600 hover:bg-sky-700 text-white',
  };
}

export function TaskBoard() {
  const { state, executeTask, repayDebt } = useGameStore();
  if (!state) return null;

  const currentStage = getStageForTurn(state.turn);
  const nextSalary = computeHalfYearSalary(state.config, state.salaryMultiplier);
  const rawHousehold = computeHalfYearHouseholdCost(state.config);
  const rawChild = getScaledRoutineChildCost(currentStage, state.config.cityTier);
  const discountedBill = Math.round(
    (rawHousehold + rawChild) * (1 - state.currentTurnExpenseDiscount),
  );
  const projectedNet = nextSalary - discountedBill;

  return (
    <section className="space-y-4">
      {/* Debt Warning Banner */}
      {state.debt > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-rose-200 bg-rose-50 p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-rose-800">
            <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
            <span>
              当前欠消费贷 {formatCNY(state.debt)}（每半年利息 5.4%，建议尽早还清）
            </span>
          </div>
          <button
            type="button"
            disabled={state.cash <= 0}
            onClick={() => repayDebt(Math.min(state.debt, state.cash))}
            className="rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-rose-700 disabled:opacity-40"
          >
            {state.cash >= state.debt ? '一键还清' : '先还部分现金'}
          </button>
        </div>
      )}

      {/* 4 Curated Action Cards */}
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
          <h2 className="text-sm font-black text-slate-900">
            🃏 本半年行动卡（选几张想做的，点完就进入下一半年）
          </h2>
          <span className="text-xs font-semibold text-slate-500">
            结算预计工资减花销：
            <strong
              className={`ml-1 tabular-nums ${
                projectedNet >= 0 ? 'text-emerald-600' : 'text-rose-600'
              }`}
            >
              {formatSignedCNY(projectedNet)}
            </strong>
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {state.activeTasks.map((task) => {
            const style = getCardStyle(task);
            const lackEnergy = task.energyCost > 0 && state.energy < task.energyCost;
            const lackCash = task.cashDelta < 0 && state.cash < Math.abs(task.cashDelta);
            const disabled = task.completed || lackEnergy || lackCash || state.status !== 'playing';

            return (
              <div
                key={task.templateId}
                className={`flex flex-col justify-between rounded-2xl border-2 bg-white p-4 shadow-2xs transition ${
                  task.completed ? 'border-emerald-200 bg-emerald-50/40 opacity-80' : style.border
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${style.badge}`}
                    >
                      <span>{style.emoji}</span>
                      {style.tag}
                    </span>
                    {task.completed && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" />
                        做完啦
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2.5 text-sm font-extrabold text-slate-900">{task.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">{task.description}</p>
                </div>

                <div className="mt-3.5 space-y-3 border-t border-slate-100 pt-3">
                  {/* Clear human-readable badges */}
                  <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                    <span
                      className={`rounded-lg px-2 py-0.5 tabular-nums ${
                        task.energyCost > 0
                          ? lackEnergy
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-slate-100 text-slate-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      ⚡ {task.energyCost > 0 ? `-${task.energyCost}` : `+${Math.abs(task.energyCost)}`} 体力
                    </span>

                    {task.cashDelta !== 0 && (
                      <span
                        className={`rounded-lg px-2 py-0.5 tabular-nums ${
                          task.cashDelta > 0
                            ? 'bg-emerald-100 text-emerald-700'
                            : lackCash
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        🪙 {formatSignedCNY(task.cashDelta)}
                      </span>
                    )}

                    {task.expenseDiscountRate > 0 && (
                      <span className="rounded-lg bg-emerald-100 px-2 py-0.5 text-emerald-700">
                        🏷️ 本期花销省 {Math.round(task.expenseDiscountRate * 100)}%
                      </span>
                    )}

                    {task.permanentSalaryBoostRate > 0 && (
                      <span className="rounded-lg bg-indigo-100 px-2 py-0.5 text-indigo-700">
                        🚀 永久涨薪 +{Math.round(task.permanentSalaryBoostRate * 100)}%
                      </span>
                    )}

                    {task.growthDelta !== 0 && (
                      <span className="rounded-lg bg-indigo-50 px-2 py-0.5 text-indigo-700">
                        🌟 成长 {task.growthDelta > 0 ? `+${task.growthDelta}` : task.growthDelta}
                      </span>
                    )}

                    {task.happinessDelta !== 0 && (
                      <span className="rounded-lg bg-rose-50 px-2 py-0.5 text-rose-600">
                        💖 快乐{' '}
                        {task.happinessDelta > 0 ? `+${task.happinessDelta}` : task.happinessDelta}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => executeTask(task.templateId)}
                    className={`w-full rounded-xl py-2.5 text-xs font-extrabold transition ${
                      task.completed
                        ? 'cursor-default bg-emerald-100 text-emerald-700'
                        : disabled
                          ? 'cursor-not-allowed bg-slate-100 text-slate-400'
                          : `${style.btn} active:scale-[0.98]`
                    }`}
                  >
                    {task.completed
                      ? '已完成'
                      : lackEnergy
                        ? '体力不够啦'
                        : lackCash
                          ? '手里现金不够'
                          : '就做这个！'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
