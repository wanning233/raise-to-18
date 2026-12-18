import { useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ReceiptText,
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
  const [drawer, setDrawer] = useState<'none' | 'breakdown' | 'roadmap'>('none');
  const [showCustom, setShowCustom] = useState(false);
  const [customDeposit, setCustomDeposit] = useState('');

  if (!state) return null;

  const activeIdx = state.stages.findIndex((s) => s.status === 'active');
  const currentProgress =
    activeIdx >= 0 ? state.stages[activeIdx] : state.stages[state.stages.length - 1];
  const currentDef = STAGES[activeIdx >= 0 ? activeIdx : STAGES.length - 1];
  const lineItems = getScaledStageLineItems(currentDef, state.config.cityTier);
  const routinePerTurn = getScaledRoutineChildCost(currentDef, state.config.cityTier);

  const turnsRemaining = Math.max(0, currentDef.endTurn - state.turn + 1);
  const remainingNeed = Math.max(
    0,
    Math.round(currentProgress.targetAmount - currentProgress.reservedAmount),
  );
  const pct = Math.min(
    100,
    Math.round((currentProgress.reservedAmount / currentProgress.targetAmount) * 100),
  );
  const isUrgent = turnsRemaining <= 2 && remainingNeed > 0;
  const isFilled = remainingNeed <= 0;

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(customDeposit);
    if (!Number.isFinite(val) || val < 100) return;
    depositToStage(val);
    setCustomDeposit('');
    setShowCustom(false);
  };

  return (
    <section className="rounded-3xl border-2 border-slate-200/80 bg-white p-5 shadow-xs">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-base font-black text-slate-900">
              🎯 主线存钱任务：{currentDef.name}
            </span>
            {isFilled ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                已存满！坐等通关
              </span>
            ) : isUrgent ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                <AlertTriangle className="h-3.5 w-3.5" />
                只剩 {turnsRemaining} 个半年到期！
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                <Clock className="h-3.5 w-3.5" />
                还剩 {turnsRemaining} 个半年
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            在 {currentDef.ageRangeLabel} 结束前凑齐这笔真实育儿费用（存入的钱会自动享余额宝利息）
          </p>
        </div>

        <div className="text-right">
          <div className="text-xs font-semibold text-slate-400">目标金额</div>
          <div className="text-2xl font-black tabular-nums text-indigo-700">
            {formatCNY(currentProgress.targetAmount)}
          </div>
        </div>
      </div>

      {/* Chunky Game Progress Bar */}
      <div className="mt-4">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="text-emerald-700">
            已存进罐子：{formatCNY(currentProgress.reservedAmount)}
          </span>
          <span className="tabular-nums text-slate-600">
            {isFilled ? '100% 搞定！' : `还差 ${formatCNY(remainingNeed)}（${pct}%）`}
          </span>
        </div>
        <div className="mt-2 h-4 w-full overflow-hidden rounded-full bg-slate-100 p-0.5">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              isFilled
                ? 'bg-gradient-to-r from-emerald-400 to-emerald-500'
                : isUrgent
                  ? 'bg-gradient-to-r from-rose-400 to-rose-500'
                  : 'bg-gradient-to-r from-indigo-500 to-violet-500'
            }`}
            style={{ width: `${Math.max(pct, pct > 0 ? 4 : 0)}%` }}
          />
        </div>
      </div>

      {/* Clean 1-Row Quick Deposit Buttons */}
      {state.status === 'playing' && !isFilled && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {[2000, 5000, 10000].map((amt) => (
            <button
              key={amt}
              type="button"
              disabled={state.cash < amt}
              onClick={() => depositToStage(amt)}
              className="rounded-xl border-2 border-indigo-200 bg-indigo-50/70 px-3.5 py-2 text-xs font-extrabold tabular-nums text-indigo-700 transition hover:bg-indigo-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              存 +{formatCNY(amt)}
            </button>
          ))}
          <button
            type="button"
            disabled={state.cash < 100}
            onClick={() => depositToStage(Math.min(remainingNeed, state.cash))}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {state.cash >= remainingNeed ? '✨ 一键存满' : '把现金全存进去'}
          </button>
          <button
            type="button"
            onClick={() => setShowCustom((v) => !v)}
            className="rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-100"
          >
            自定义
          </button>
        </div>
      )}

      {showCustom && !isFilled && (
        <form onSubmit={handleCustomSubmit} className="mt-2.5 flex items-center gap-2">
          <input
            type="number"
            min={100}
            step={100}
            value={customDeposit}
            onChange={(e) => setCustomDeposit(e.target.value)}
            placeholder="输入想存的金额（≥ 100）"
            className="w-52 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-bold tabular-nums focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={
              !customDeposit || Number(customDeposit) < 100 || state.cash < Number(customDeposit)
            }
            className="rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white disabled:opacity-40"
          >
            确认存入
          </button>
        </form>
      )}

      {/* Subtle Bottom Links to Optional Details (collapsed by default!) */}
      <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-3 text-xs font-semibold text-slate-500">
        <button
          type="button"
          onClick={() => setDrawer((d) => (d === 'breakdown' ? 'none' : 'breakdown'))}
          className="inline-flex items-center gap-1 hover:text-indigo-600"
        >
          <ReceiptText className="h-3.5 w-3.5" />
          查看这 {formatCNY(currentProgress.targetAmount)} 的真实账单明细
          {drawer === 'breakdown' ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setDrawer((d) => (d === 'roadmap' ? 'none' : 'roadmap'))}
          className="inline-flex items-center gap-1 hover:text-indigo-600"
        >
          <Award className="h-3.5 w-3.5" />
          全部 6 关进度与支线成就（{state.sideMilestones.filter((m) => m.completed).length}/4）
          {drawer === 'roadmap' ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {/* Optional Drawer 1: Real Cost Breakdown */}
      {drawer === 'breakdown' && (
        <div className="mt-3 rounded-2xl bg-slate-50 p-3.5 text-xs">
          <div className="mb-2 text-[11px] font-semibold text-slate-500">
            本阶段大额明细（另含每半年常规育儿生活费 {formatCNY(routinePerTurn)}）：
          </div>
          <div className="divide-y divide-slate-200/70">
            {lineItems.map((item) => (
              <div key={item.id} className="flex items-start justify-between gap-3 py-2">
                <div>
                  <div className="font-bold text-slate-800">{item.label}</div>
                  <div className="text-[11px] text-slate-500">{item.note}</div>
                </div>
                <span className="shrink-0 font-extrabold tabular-nums text-slate-900">
                  {formatCNY(item.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Optional Drawer 2: 6 Stages + 4 Side Milestones */}
      {drawer === 'roadmap' && (
        <div className="mt-3 space-y-3 rounded-2xl bg-slate-50 p-3.5 text-xs">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {STAGES.map((def, i) => {
              const prog = state.stages[i];
              return (
                <div
                  key={def.id}
                  className={`rounded-xl border p-2.5 ${
                    prog.status === 'active'
                      ? 'border-indigo-400 bg-white'
                      : prog.status === 'completed'
                        ? 'border-emerald-200 bg-emerald-50/50'
                        : 'border-slate-200 bg-white/70'
                  }`}
                >
                  <div className="font-bold text-slate-900">
                    {i + 1}. {def.name}
                  </div>
                  <div className="mt-0.5 font-extrabold tabular-nums text-indigo-700">
                    {formatCNY(prog.targetAmount)}
                  </div>
                  <div className="mt-0.5 text-[10px] text-slate-500">
                    {prog.status === 'completed'
                      ? '✅ 已通关'
                      : prog.status === 'active'
                        ? '🔥 当前关卡'
                        : prog.status === 'defaulted'
                          ? '⚠️ 曾缺口'
                          : def.ageRangeLabel}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="border-t border-slate-200/70 pt-2.5">
            <div className="mb-1.5 font-bold text-slate-700">支线成就任务</div>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {SIDE_MILESTONES.map((def) => {
                const done = Boolean(state.sideMilestones.find((m) => m.id === def.id)?.completed);
                return (
                  <div key={def.id} className="flex items-start gap-1.5 text-[11px]">
                    <span>{done ? '🏆' : '⬜'}</span>
                    <div>
                      <span className="font-bold text-slate-800">{def.title}：</span>
                      <span className="text-slate-500">{def.description}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
