import { AlertTriangle, Award, CheckCircle2, Sparkles } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { formatCNY, formatSignedCNY } from '../utils/format';

export function TurnSummaryModal() {
  const { summaryModal, closeSummaryModal, state } = useGameStore();
  if (!summaryModal) return null;

  const netRoutineCashflow =
    summaryModal.salaryEarned -
    summaryModal.householdExpense -
    summaryModal.routineChildExpense -
    summaryModal.burnoutPenaltyPaid;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border-2 border-slate-200 bg-white p-6 shadow-2xl">
        <div className="text-center">
          <div className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-extrabold text-indigo-700">
            ✨ {summaryModal.ageLabel} 半年小结
          </div>
          <h2 className="mt-2 text-xl font-black text-slate-900">
            时间向前走了半年！
          </h2>
        </div>

        {/* Event Result */}
        {summaryModal.eventSummary && (
          <div className="mt-4 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-3.5 text-xs">
            <div className="flex items-center justify-between gap-2 font-bold text-indigo-900">
              <span>📖 {summaryModal.eventSummary.title}</span>
              {summaryModal.eventSummary.cashDelta !== 0 && (
                <span className="tabular-nums">
                  {formatSignedCNY(summaryModal.eventSummary.cashDelta)}
                </span>
              )}
            </div>
            <p className="mt-1 leading-relaxed text-slate-700">
              {summaryModal.eventSummary.resultNote}
            </p>
          </div>
        )}

        {/* Stage Deadline Settlement */}
        {summaryModal.stageSettled && (
          <div
            className={`mt-3 rounded-2xl border-2 p-3.5 text-xs ${
              summaryModal.stageSettled.achieved
                ? 'border-emerald-200 bg-emerald-50'
                : 'border-rose-200 bg-rose-50'
            }`}
          >
            <div className="flex items-center gap-1.5 font-extrabold">
              {summaryModal.stageSettled.achieved ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span className="text-emerald-900">
                    🎉 关卡通关：{summaryModal.stageSettled.stageName}（已缴{' '}
                    {formatCNY(summaryModal.stageSettled.targetAmount)}）
                  </span>
                </>
              ) : (
                <>
                  <AlertTriangle className="h-4 w-4 text-rose-600" />
                  <span className="text-rose-900">
                    ⚠️ 账单缺口：{summaryModal.stageSettled.stageName}（新增消费贷{' '}
                    {formatCNY(summaryModal.stageSettled.shortfallDebt)}）
                  </span>
                </>
              )}
            </div>
            {summaryModal.stageSettled.earlyBonus && (
              <div className="mt-1.5 inline-flex items-center gap-1 font-bold text-emerald-700">
                <Sparkles className="h-3.5 w-3.5" />
                提前存满额外奖励：下回合体力 +8、孩子快乐 +3！
              </div>
            )}
          </div>
        )}

        {/* Burnout / Milestone Alerts */}
        {summaryModal.burnoutTriggered && (
          <div className="mt-3 rounded-2xl bg-rose-50 p-3 text-xs font-semibold text-rose-800">
            🥵 体力太低过劳啦！看病调理花了 {formatCNY(summaryModal.burnoutPenaltyPaid)}，记得点回血卡～
          </div>
        )}

        {summaryModal.milestonesUnlocked.length > 0 && (
          <div className="mt-3 rounded-2xl bg-amber-50 p-3 text-xs font-bold text-amber-900">
            <Award className="mr-1 inline h-4 w-4 text-amber-600" />
            解锁新成就：{summaryModal.milestonesUnlocked.join('、')}
          </div>
        )}

        {/* Punchy 4-Row Financial Recap */}
        <div className="mt-4 space-y-2 rounded-2xl bg-slate-50 p-4 text-xs">
          <div className="flex justify-between">
            <span className="text-slate-600">💰 半年工资入账</span>
            <span className="font-extrabold tabular-nums text-emerald-700">
              +{formatCNY(summaryModal.salaryEarned)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">🏠 家庭 + 娃日常花销</span>
            <span className="font-bold tabular-nums text-slate-800">
              -{formatCNY(summaryModal.householdExpense + summaryModal.routineChildExpense)}
              {summaryModal.expenseDiscountSaved > 0 && (
                <span className="ml-1 text-emerald-600">
                  (已省 {formatCNY(summaryModal.expenseDiscountSaved)})
                </span>
              )}
            </span>
          </div>
          {summaryModal.fundValueChange !== 0 && (
            <div className="flex justify-between">
              <span className="text-slate-600">
                📈 基金浮动（{summaryModal.marketRegimeLabel}）
              </span>
              <span
                className={`font-bold tabular-nums ${
                  summaryModal.fundValueChange > 0 ? 'text-rose-600' : 'text-emerald-600'
                }`}
              >
                {formatSignedCNY(summaryModal.fundValueChange)}
              </span>
            </div>
          )}
          <div className="flex justify-between border-t border-slate-200 pt-2 text-sm">
            <span className="font-bold text-slate-800">本半年收支净变化</span>
            <span
              className={`font-black tabular-nums ${
                netRoutineCashflow >= 0 ? 'text-emerald-700' : 'text-rose-600'
              }`}
            >
              {formatSignedCNY(netRoutineCashflow)}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={closeSummaryModal}
          className="mt-5 w-full rounded-2xl bg-indigo-600 py-3 text-sm font-extrabold text-white shadow-md transition hover:bg-indigo-700"
        >
          {state?.status === 'ended' ? '🎉 查看 18 岁最终结局' : '继续下一半年 →'}
        </button>
      </div>
    </div>
  );
}
