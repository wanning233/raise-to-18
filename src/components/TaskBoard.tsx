import { AlertCircle, CheckCircle2, Compass, RefreshCw } from 'lucide-react';
import { getScaledRoutineChildCost, getStageForTurn } from '../data/stages';
import {
  computeHalfYearHouseholdCost,
  computeHalfYearSalary,
  EXPLORE_ENERGY_COST,
  MAX_EXPLORATIONS_PER_TURN,
} from '../engine/turnEngine';
import { useGameStore } from '../store/useGameStore';
import type { ActiveTask, CardRarity } from '../types/game';
import { formatCNY, formatSignedCNY } from '../utils/format';

const RARITY_META: Record<
  CardRarity,
  { label: string; pillClass: string; ringClass: string } | null
> = {
  common: null,
  rare: {
    label: '✨ 稀有',
    pillClass: 'bg-sky-600 text-white',
    ringClass: 'ring-1 ring-sky-300',
  },
  epic: {
    label: '💎 史诗',
    pillClass: 'bg-purple-600 text-white',
    ringClass: 'ring-2 ring-purple-300',
  },
  legendary: {
    label: '👑 传说金卡',
    pillClass: 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-xs',
    ringClass: 'ring-2 ring-amber-400 shadow-md shadow-amber-200/70',
  },
};

function getCardStyle(task: ActiveTask) {
  if (task.category === 'wild') {
    return {
      emoji: '🎲',
      tag: '随机奇遇卡',
      cardBg: 'bg-gradient-to-br from-fuchsia-50/70 via-white to-amber-50/50',
      border: 'border-fuchsia-300 hover:border-fuchsia-500',
      badge: 'bg-fuchsia-100 text-fuchsia-800',
      btn: 'bg-gradient-to-r from-fuchsia-600 to-indigo-600 hover:brightness-105 text-white',
    };
  }
  if (task.category === 'earn') {
    return {
      emoji: '💼',
      tag: '赚钱卡',
      cardBg: 'bg-white',
      border: 'border-amber-200 hover:border-amber-400',
      badge: 'bg-amber-100 text-amber-800',
      btn: 'bg-amber-500 hover:bg-amber-600 text-white',
    };
  }
  if (task.category === 'save') {
    return {
      emoji: '✂️',
      tag: '省钱卡',
      cardBg: 'bg-white',
      border: 'border-emerald-200 hover:border-emerald-400',
      badge: 'bg-emerald-100 text-emerald-800',
      btn: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    };
  }
  if (task.energyCost < 0) {
    return {
      emoji: '🛋️',
      tag: '回血卡',
      cardBg: 'bg-white',
      border: 'border-violet-200 hover:border-violet-400',
      badge: 'bg-violet-100 text-violet-800',
      btn: 'bg-violet-600 hover:bg-violet-700 text-white',
    };
  }
  return {
    emoji: '🎈',
    tag: '带娃卡',
    cardBg: 'bg-white',
    border: 'border-sky-200 hover:border-sky-400',
    badge: 'bg-sky-100 text-sky-800',
    btn: 'bg-sky-600 hover:bg-sky-700 text-white',
  };
}

export function TaskBoard() {
  const { state, executeTask, repayDebt, rerollTasks, exploreWorld } = useGameStore();
  if (!state) return null;

  const currentStage = getStageForTurn(state.turn);
  const nextSalary = computeHalfYearSalary(state.config, state.salaryMultiplier);
  const rawHousehold = computeHalfYearHouseholdCost(state.config);
  const rawChild = getScaledRoutineChildCost(currentStage, state.config.cityTier);
  const discountedBill = Math.round(
    (rawHousehold + rawChild) * (1 - state.currentTurnExpenseDiscount),
  );
  const projectedNet = nextSalary - discountedBill;

  const remainingExplores = Math.max(0, MAX_EXPLORATIONS_PER_TURN - state.explorationsThisTurn);
  const canExplore =
    state.status === 'playing' && remainingExplores > 0 && state.energy >= EXPLORE_ENERGY_COST;
  const isFreeReroll = state.freeRerollsLeft > 0;
  const canReroll = state.status === 'playing' && (isFreeReroll || state.energy >= 4);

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

      {/* Open-World Action Header + 5 Cards */}
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
          <div>
            <h2 className="text-sm font-black text-slate-900">
              🃏 本半年行动卡（含 1 张随机奇遇盲盒卡！）
            </h2>
            <p className="text-[11px] font-semibold text-slate-500">
              结算预计工资减日常花销：
              <strong
                className={`ml-1 tabular-nums ${
                  projectedNet >= 0 ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                {formatSignedCNY(projectedNet)}
              </strong>
            </p>
          </div>

          {/* Open-World Freedom Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!canExplore}
              onClick={exploreWorld}
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-extrabold text-teal-800 transition hover:bg-teal-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Compass className="h-3.5 w-3.5" />
              出门逛逛（-{EXPLORE_ENERGY_COST}体力 · 剩{remainingExplores}次）
            </button>

            <button
              type="button"
              disabled={!canReroll}
              onClick={rerollTasks}
              className="inline-flex items-center gap-1 rounded-xl border-2 border-slate-200 bg-white px-3 py-1.5 text-xs font-extrabold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              换一批卡（{isFreeReroll ? '免费' : '-4体力'}）
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {state.activeTasks.map((task) => {
            const style = getCardStyle(task);
            const rarityMeta = RARITY_META[task.rarity ?? 'common'];
            const lackEnergy = task.energyCost > 0 && state.energy < task.energyCost;
            const lackCash = task.cashDelta < 0 && state.cash < Math.abs(task.cashDelta);
            const disabled = task.completed || lackEnergy || lackCash || state.status !== 'playing';
            const isWild = task.category === 'wild';

            return (
              <div
                key={task.templateId}
                className={`flex flex-col justify-between rounded-2xl border-2 p-4 shadow-2xs transition ${
                  isWild && state.activeTasks.filter((t) => t.category === 'wild').length === 1
                    ? 'sm:col-span-2'
                    : ''
                } ${
                  task.completed
                    ? 'border-emerald-200 bg-emerald-50/40 opacity-90'
                    : `${style.cardBg} ${style.border} ${rarityMeta?.ringClass ?? ''}`
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${style.badge}`}
                      >
                        <span>{style.emoji}</span>
                        {style.tag}
                      </span>
                      {rarityMeta && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-black ${rarityMeta.pillClass}`}
                        >
                          {rarityMeta.label}
                        </span>
                      )}
                      {task.badgeText && (
                        <span className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-slate-600 shadow-2xs">
                          {task.badgeText}
                        </span>
                      )}
                    </div>
                    {task.completed && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" />
                        做完啦
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2.5 text-sm font-extrabold text-slate-900">{task.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{task.description}</p>

                  {task.outcomeText && (
                    <div className="mt-2.5 rounded-xl border border-fuchsia-200 bg-white/90 px-3 py-2 text-xs font-bold text-fuchsia-900">
                      开盒结果：{task.outcomeText}
                    </div>
                  )}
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
                      ⚡{' '}
                      {task.energyCost > 0
                        ? `-${task.energyCost}`
                        : `+${Math.abs(task.energyCost)}`}{' '}
                      体力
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

                    {task.gambleOutcomes && task.gambleOutcomes.length > 0 && (
                      <span className="rounded-lg bg-fuchsia-100 px-2 py-0.5 text-fuchsia-800">
                        🎁 随机触发惊喜收益 / 隐藏天赋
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
                          : isWild
                            ? '🎲 试试手气 / 开启奇遇！'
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
