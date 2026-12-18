import { useState } from 'react';
import {
  AlertCircle,
  Battery,
  Briefcase,
  CheckCircle2,
  Heart,
  Scissors,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { getScaledRoutineChildCost, getStageForTurn } from '../data/stages';
import { computeHalfYearHouseholdCost, computeHalfYearSalary } from '../engine/turnEngine';
import { useGameStore } from '../store/useGameStore';
import type { TaskCategory } from '../types/game';
import { formatCNY, formatSignedCNY } from '../utils/format';

type FilterTab = 'all' | TaskCategory;

const CATEGORY_META: Record<
  TaskCategory,
  { label: string; badgeCls: string; icon: React.ComponentType<{ className?: string }> }
> = {
  earn: { label: '增收', badgeCls: 'bg-amber-100 text-amber-800', icon: Briefcase },
  save: { label: '省钱', badgeCls: 'bg-emerald-100 text-emerald-800', icon: Scissors },
  parenting: { label: '育儿休整', badgeCls: 'bg-sky-100 text-sky-800', icon: Heart },
};

export function TaskBoard() {
  const { state, executeTask, repayDebt } = useGameStore();
  const [filter, setFilter] = useState<FilterTab>('all');

  if (!state) return null;

  const currentStage = getStageForTurn(state.turn);
  const nextSalary = computeHalfYearSalary(state.config, state.salaryMultiplier);
  const rawHousehold = computeHalfYearHouseholdCost(state.config);
  const rawChild = getScaledRoutineChildCost(currentStage, state.config.cityTier);
  const discountedTotalBill = Math.round((rawHousehold + rawChild) * (1 - state.currentTurnExpenseDiscount));

  const visibleTasks =
    filter === 'all'
      ? state.activeTasks
      : state.activeTasks.filter((t) => t.category === filter);

  const completedCount = state.activeTasks.filter((t) => t.completed).length;

  return (
    <section className="space-y-4">
      {/* Debt Warning Banner (only shown if in debt) */}
      {state.debt > 0 && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div>
                <h3 className="text-sm font-bold text-rose-900">
                  当前存在消费贷负债：{formatCNY(state.debt)}（年化 10.8%，每半年复利 5.4%）
                </h3>
                <p className="mt-0.5 text-xs text-rose-700">
                  建议优先用活期现金偿还，避免利滚利导致连续两回合资不抵债触发破产。
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={state.cash < 1000}
                onClick={() => repayDebt(Math.min(5000, state.debt, state.cash))}
                className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-40"
              >
                还 {formatCNY(Math.min(5000, state.debt, state.cash))}
              </button>
              <button
                type="button"
                disabled={state.cash <= 0}
                onClick={() => repayDebt(Math.min(state.debt, state.cash))}
                className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-40"
              >
                {state.cash >= state.debt ? '一键清债' : '现金全额还款'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Task Panel */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">本回合行动任务池</h2>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium tabular-nums text-slate-600">
                已完成 {completedCount} / {state.activeTasks.length}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              本半年结算预计：税后工资{' '}
              <strong className="tabular-nums text-emerald-700">+{formatCNY(nextSalary)}</strong> ·
              家庭+常规育儿刚性支出{' '}
              <strong className="tabular-nums text-slate-800">-{formatCNY(discountedTotalBill)}</strong>
              {state.currentTurnExpenseDiscount > 0 && (
                <span className="ml-1.5 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                  已省 {Math.round(state.currentTurnExpenseDiscount * 100)}%
                </span>
              )}
            </p>
          </div>

          <div className="flex rounded-xl bg-slate-100 p-0.5 text-xs font-medium">
            {(
              [
                ['all', '全部'],
                ['earn', '增收'],
                ['save', '省钱'],
                ['parenting', '育儿休整'],
              ] as Array<[FilterTab, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-lg px-2.5 py-1 transition ${
                  filter === key ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Task Grid */}
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {visibleTasks.map((task) => {
            const cat = CATEGORY_META[task.category];
            const Icon = cat.icon;
            const lackEnergy = task.energyCost > 0 && state.energy < task.energyCost;
            const lackCash = task.cashDelta < 0 && state.cash < Math.abs(task.cashDelta);
            const disabled = task.completed || lackEnergy || lackCash || state.status !== 'playing';

            return (
              <div
                key={task.templateId}
                className={`flex flex-col justify-between rounded-xl border p-4 transition ${
                  task.completed
                    ? 'border-emerald-200 bg-emerald-50/30 opacity-85'
                    : 'border-slate-200 bg-white hover:border-indigo-200 hover:shadow-xs'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${cat.badgeCls}`}
                      >
                        <Icon className="h-3 w-3" />
                        {cat.label}
                      </span>
                      {task.badgeText && (
                        <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                          {task.badgeText}
                        </span>
                      )}
                    </div>
                    {task.completed && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" />
                        已完成
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2 text-sm font-bold text-slate-900">{task.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{task.description}</p>
                </div>

                <div className="mt-3.5 border-t border-slate-100 pt-3">
                  {/* Effect chips */}
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 tabular-nums ${
                        task.energyCost > 0
                          ? lackEnergy
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-slate-100 text-slate-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      <Battery className="h-3 w-3" />
                      {task.energyCost > 0
                        ? `精力 -${task.energyCost}`
                        : `精力 +${Math.abs(task.energyCost)}`}
                    </span>

                    {task.cashDelta !== 0 && (
                      <span
                        className={`rounded-md px-2 py-0.5 tabular-nums ${
                          task.cashDelta > 0
                            ? 'bg-emerald-100 text-emerald-700'
                            : lackCash
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        现金 {formatSignedCNY(task.cashDelta)}
                      </span>
                    )}

                    {task.expenseDiscountRate > 0 && (
                      <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-emerald-700">
                        本期刚性支出 -{Math.round(task.expenseDiscountRate * 100)}%
                      </span>
                    )}

                    {task.permanentSalaryBoostRate > 0 && (
                      <span className="inline-flex items-center gap-0.5 rounded-md bg-indigo-100 px-2 py-0.5 text-indigo-700">
                        <TrendingUp className="h-3 w-3" />
                        永久涨薪 +{Math.round(task.permanentSalaryBoostRate * 100)}%
                      </span>
                    )}

                    {task.growthDelta !== 0 && (
                      <span className="inline-flex items-center gap-0.5 rounded-md bg-indigo-50 px-2 py-0.5 text-indigo-700">
                        <Sparkles className="h-3 w-3" />
                        成长 {task.growthDelta > 0 ? `+${task.growthDelta}` : task.growthDelta}
                      </span>
                    )}

                    {task.happinessDelta !== 0 && (
                      <span
                        className={`inline-flex items-center gap-0.5 rounded-md px-2 py-0.5 ${
                          task.happinessDelta > 0
                            ? 'bg-rose-50 text-rose-600'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        <Heart className="h-3 w-3" />
                        幸福{' '}
                        {task.happinessDelta > 0
                          ? `+${task.happinessDelta}`
                          : task.happinessDelta}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => executeTask(task.templateId)}
                    className={`mt-3 w-full rounded-xl py-2 text-xs font-semibold transition ${
                      task.completed
                        ? 'cursor-default bg-emerald-100 text-emerald-700'
                        : disabled
                          ? 'cursor-not-allowed bg-slate-100 text-slate-400'
                          : 'bg-slate-900 text-white hover:bg-indigo-600 active:scale-[0.99]'
                    }`}
                  >
                    {task.completed
                      ? '本回合已完成'
                      : lackEnergy
                        ? '家长精力不足'
                        : lackCash
                          ? '可用现金不足'
                          : '执行此任务'}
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
