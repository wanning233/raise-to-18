import { useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  PiggyBank,
  ReceiptText,
  Target,
} from 'lucide-react';
import {
  getScaledRoutineChildCost,
  getScaledStageLineItems,
  SIDE_MILESTONES,
  STAGES,
} from '../data/stages';
import { useGameStore } from '../store/useGameStore';
import { formatCNY } from '../utils/format';

export function StageGoalCard() {
  const { state, depositToStage } = useGameStore();
  const [subTab, setSubTab] = useState<'current' | 'all_stages' | 'milestones'>('current');
  const [showBreakdown, setShowBreakdown] = useState(true);
  const [customDeposit, setCustomDeposit] = useState('');

  if (!state) return null;

  const activeIdx = state.stages.findIndex((s) => s.status === 'active');
  const currentProgress = activeIdx >= 0 ? state.stages[activeIdx] : state.stages[state.stages.length - 1];
  const currentDef = STAGES[activeIdx >= 0 ? activeIdx : STAGES.length - 1];
  const lineItems = getScaledStageLineItems(currentDef, state.config.cityTier);
  const routinePerTurn = getScaledRoutineChildCost(currentDef, state.config.cityTier);

  const turnsRemaining = Math.max(0, currentDef.endTurn - state.turn + 1);
  const remainingNeed = Math.max(0, Math.round(currentProgress.targetAmount - currentProgress.reservedAmount));
  const pct = Math.min(100, Math.round((currentProgress.reservedAmount / currentProgress.targetAmount) * 100));
  const isUrgent = turnsRemaining <= 2 && remainingNeed > 0;
  const isFilled = remainingNeed <= 0;

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(customDeposit);
    if (!Number.isFinite(val) || val < 100) return;
    depositToStage(val);
    setCustomDeposit('');
  };

  const completedMilestonesCount = state.sideMilestones.filter((m) => m.completed).length;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      {/* Header Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Target className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">阶段存钱数额任务（真实养娃账单）</h2>
            <p className="text-[11px] text-slate-500">
              存入本阶段目标的钱自动享余额宝（000198）收益，到期自动核销阶段大额支出
            </p>
          </div>
        </div>

        <div className="flex rounded-xl bg-slate-100 p-0.5 text-xs font-medium">
          <button
            type="button"
            onClick={() => setSubTab('current')}
            className={`rounded-lg px-2.5 py-1 transition ${
              subTab === 'current' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            当前目标
          </button>
          <button
            type="button"
            onClick={() => setSubTab('all_stages')}
            className={`rounded-lg px-2.5 py-1 transition ${
              subTab === 'all_stages' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            6 阶段总览
          </button>
          <button
            type="button"
            onClick={() => setSubTab('milestones')}
            className={`rounded-lg px-2.5 py-1 transition ${
              subTab === 'milestones' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600'
            }`}
          >
            支线任务 ({completedMilestonesCount}/4)
          </button>
        </div>
      </div>

      {/* Tab 1: Current Stage Goal */}
      {subTab === 'current' && (
        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold text-slate-900">
                  第 {currentDef.index + 1} 阶段：{currentDef.name}（{currentDef.ageRangeLabel}）
                </span>
                {isFilled ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    已存满！坐等核销
                  </span>
                ) : isUrgent ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    仅剩 {turnsRemaining} 回合到期
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                    <Clock className="h-3.5 w-3.5" />
                    还剩 {turnsRemaining} 个半年到期
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-500">{currentDef.summary}</p>
            </div>

            <div className="text-right">
              <div className="text-xs text-slate-500">阶段目标总额</div>
              <div className="text-xl font-extrabold tabular-nums text-indigo-700">
                {formatCNY(currentProgress.targetAmount)}
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          <div>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700">
                已存入备付（余额宝生息中）：
                <strong className="ml-1 tabular-nums text-emerald-700">
                  {formatCNY(currentProgress.reservedAmount)}
                </strong>
              </span>
              <span className="font-semibold tabular-nums text-slate-600">
                {isFilled ? '100% 达标' : `还差 ${formatCNY(remainingNeed)}（${pct}%）`}
              </span>
            </div>
            <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isFilled ? 'bg-emerald-500' : isUrgent ? 'bg-rose-500' : 'bg-indigo-600'
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
            {currentProgress.earlyLockedBonus && (
              <p className="mt-1.5 text-[11px] font-medium text-emerald-700">
                已提前锁满本阶段目标！到期结算时将额外获得「从容备付」奖励（下回合精力 +8、幸福度 +3）。
              </p>
            )}
          </div>

          {/* Quick Deposit Bar */}
          {state.status === 'playing' && (
            <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-900">
                  <PiggyBank className="h-4 w-4 text-indigo-600" />
                  完成存钱存入（当前可用现金 {formatCNY(state.cash)}）
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {[2000, 5000, 10000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      disabled={state.cash < amt}
                      onClick={() => depositToStage(amt)}
                      className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 text-xs font-semibold tabular-nums text-indigo-700 transition hover:bg-indigo-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      +{formatCNY(amt)}
                    </button>
                  ))}
                  {!isFilled && (
                    <button
                      type="button"
                      disabled={state.cash < 100}
                      onClick={() => depositToStage(Math.min(remainingNeed, state.cash))}
                      className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {state.cash >= remainingNeed ? '一键存满' : '存入全部现金'}
                    </button>
                  )}
                </div>
              </div>

              <form onSubmit={handleCustomSubmit} className="mt-2.5 flex items-center gap-2">
                <input
                  type="number"
                  min={100}
                  step={100}
                  value={customDeposit}
                  onChange={(e) => setCustomDeposit(e.target.value)}
                  placeholder="输入自定义存入金额（≥ ¥100）"
                  className="w-full rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-xs tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none sm:w-64"
                />
                <button
                  type="submit"
                  disabled={!customDeposit || Number(customDeposit) < 100 || state.cash < Number(customDeposit)}
                  className="rounded-lg border border-indigo-600 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  自定义存入
                </button>
              </form>
            </div>
          )}

          {/* Expandable Real Cost Breakdown */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70">
            <button
              type="button"
              onClick={() => setShowBreakdown((v) => !v)}
              className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-semibold text-slate-700"
            >
              <span className="inline-flex items-center gap-1.5">
                <ReceiptText className="h-3.5 w-3.5 text-slate-500" />
                展开查看本阶段真实养娃支出明细账（另含每半年常规育儿费 {formatCNY(routinePerTurn)}）
              </span>
              {showBreakdown ? (
                <ChevronUp className="h-4 w-4 text-slate-400" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-400" />
              )}
            </button>
            {showBreakdown && (
              <div className="border-t border-slate-200/70 px-3.5 py-2.5">
                <div className="divide-y divide-slate-200/60">
                  {lineItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-3 py-2 text-xs"
                    >
                      <div>
                        <div className="font-medium text-slate-800">{item.label}</div>
                        <div className="text-[11px] text-slate-500">{item.note}</div>
                      </div>
                      <div className="shrink-0 font-semibold tabular-nums text-slate-900">
                        {formatCNY(item.amount)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: All 6 Stages Timeline */}
      {subTab === 'all_stages' && (
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {STAGES.map((def, i) => {
            const prog = state.stages[i];
            const statusMap = {
              upcoming: { label: '未开始', cls: 'bg-slate-100 text-slate-500' },
              active: { label: '进行中', cls: 'bg-indigo-100 text-indigo-700' },
              completed: { label: '已达成', cls: 'bg-emerald-100 text-emerald-700' },
              defaulted: { label: '缺口违约', cls: 'bg-rose-100 text-rose-700' },
            }[prog.status];

            return (
              <div
                key={def.id}
                className={`rounded-xl border p-3.5 ${
                  prog.status === 'active'
                    ? 'border-indigo-300 bg-indigo-50/30'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900">
                    {i + 1}. {def.name}（{def.ageRangeLabel}）
                  </span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusMap.cls}`}>
                    {statusMap.label}
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between text-xs">
                  <span className="text-slate-500">阶段目标金额</span>
                  <span className="font-bold tabular-nums text-slate-900">
                    {formatCNY(prog.targetAmount)}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                  <span>第 {def.startTurn}~{def.endTurn} 回合</span>
                  {prog.status === 'active' && (
                    <span className="font-medium text-emerald-700">
                      已备付 {formatCNY(prog.reservedAmount)}
                    </span>
                  )}
                  {prog.status === 'completed' && prog.earlyLockedBonus && (
                    <span className="font-medium text-emerald-600">提前锁满达成</span>
                  )}
                  {prog.status === 'defaulted' && (
                    <span className="font-medium text-rose-600">
                      产生消费贷 {formatCNY(prog.shortfallDebt ?? 0)}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Tab 3: Side Milestones */}
      {subTab === 'milestones' && (
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {SIDE_MILESTONES.map((def) => {
            const ms = state.sideMilestones.find((m) => m.id === def.id);
            const done = Boolean(ms?.completed);
            return (
              <div
                key={def.id}
                className={`rounded-xl border p-3.5 ${
                  done ? 'border-emerald-200 bg-emerald-50/40' : 'border-slate-200 bg-slate-50/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <Award className={`h-4 w-4 ${done ? 'text-emerald-600' : 'text-slate-400'}`} />
                    {def.title}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      done ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200/70 text-slate-500'
                    }`}
                  >
                    {done ? '已达成' : '进行中'}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-600">{def.description}</p>
                <p className="mt-1 text-[11px] font-medium text-indigo-700">奖励：{def.rewardText}</p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
