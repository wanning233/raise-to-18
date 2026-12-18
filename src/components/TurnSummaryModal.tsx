import { AlertTriangle, Award, CheckCircle2, Sparkles } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { formatCNY, formatSignedCNY } from '../utils/format';

export function TurnSummaryModal() {
  const { summaryModal, closeSummaryModal, state } = useGameStore();
  if (!summaryModal) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between">
          <div>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
              第 {summaryModal.turn} 回合结算简报
            </span>
            <h2 className="mt-1.5 text-lg font-bold text-slate-900">
              {summaryModal.ageLabel} · 半年度财务与成长账单
            </h2>
          </div>
          <div className="text-right">
            <div className="text-[11px] text-slate-500">期末净资产</div>
            <div className="text-base font-extrabold tabular-nums text-indigo-700">
              {formatCNY(summaryModal.endingNetWorth)}
            </div>
          </div>
        </div>

        {/* Event Result */}
        {summaryModal.eventSummary && (
          <div className="mt-4 rounded-xl border border-indigo-100 bg-indigo-50/40 p-3.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-indigo-900">{summaryModal.eventSummary.title}</span>
              <span className="font-semibold tabular-nums text-indigo-700">
                {formatSignedCNY(summaryModal.eventSummary.cashDelta)}
              </span>
            </div>
            <p className="mt-1 text-slate-700">{summaryModal.eventSummary.resultNote}</p>
          </div>
        )}

        {/* Stage Deadline Settlement */}
        {summaryModal.stageSettled && (
          <div
            className={`mt-3 rounded-xl border p-3.5 text-xs ${
              summaryModal.stageSettled.achieved
                ? 'border-emerald-200 bg-emerald-50/60'
                : 'border-rose-200 bg-rose-50/70'
            }`}
          >
            <div className="flex items-center gap-1.5 font-bold">
              {summaryModal.stageSettled.achieved ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span className="text-emerald-900">
                    阶段存钱任务达成：{summaryModal.stageSettled.stageName}（
                    {formatCNY(summaryModal.stageSettled.targetAmount)}）
                  </span>
                </>
              ) : (
                <>
                  <AlertTriangle className="h-4 w-4 text-rose-600" />
                  <span className="text-rose-900">
                    阶段账单出现缺口：{summaryModal.stageSettled.stageName}
                  </span>
                </>
              )}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11px] text-slate-700">
              <div>备付金兑付：{formatCNY(summaryModal.stageSettled.paidFromReserve)}</div>
              <div>活期现金补足：{formatCNY(summaryModal.stageSettled.paidFromCash)}</div>
              {summaryModal.stageSettled.paidFromForcedFunds > 0 && (
                <div className="text-amber-800">
                  强制赎回基金：{formatCNY(summaryModal.stageSettled.paidFromForcedFunds)}（费{' '}
                  {formatCNY(summaryModal.stageSettled.forcedFundFees, true)}）
                </div>
              )}
              {summaryModal.stageSettled.surplusReturned > 0 && (
                <div className="text-emerald-700">
                  超额备付退回现金：+{formatCNY(summaryModal.stageSettled.surplusReturned)}
                </div>
              )}
              {summaryModal.stageSettled.shortfallDebt > 0 && (
                <div className="font-semibold text-rose-700">
                  新增消费贷负债：{formatCNY(summaryModal.stageSettled.shortfallDebt)}
                </div>
              )}
            </div>
            {summaryModal.stageSettled.earlyBonus && (
              <div className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                <Sparkles className="h-3.5 w-3.5" />
                提前锁满奖励生效：下回合精力 +8、孩子幸福度 +3！
              </div>
            )}
          </div>
        )}

        {/* Burnout warning */}
        {summaryModal.burnoutTriggered && (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
            <strong>过劳预警：</strong>本回合精力低于 20，触发医疗调理支出{' '}
            <strong className="tabular-nums">{formatCNY(summaryModal.burnoutPenaltyPaid)}</strong>
            ，下回合基础精力恢复 -8。
          </div>
        )}

        {/* Milestones Unlocked */}
        {summaryModal.milestonesUnlocked.length > 0 && (
          <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <div className="flex items-center gap-1.5 font-bold">
              <Award className="h-4 w-4 text-amber-600" />
              新解锁支线成就：{summaryModal.milestonesUnlocked.join('、')}
            </div>
          </div>
        )}

        {/* Core Cashflow Table */}
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs">
          <div className="font-bold text-slate-800">本半年常规收支与基金变化</div>
          <div className="mt-2 space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-600">家庭税后工资收入</span>
              <span className="font-semibold tabular-nums text-emerald-700">
                +{formatCNY(summaryModal.salaryEarned)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">家庭自身刚性生活费</span>
              <span className="font-semibold tabular-nums text-slate-800">
                -{formatCNY(summaryModal.householdExpense)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">孩子常规日常育儿费</span>
              <span className="font-semibold tabular-nums text-slate-800">
                -{formatCNY(summaryModal.routineChildExpense)}
              </span>
            </div>
            {summaryModal.expenseDiscountSaved > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>省钱任务已减免开支</span>
                <span className="font-semibold tabular-nums">
                  省 {formatCNY(summaryModal.expenseDiscountSaved)}
                </span>
              </div>
            )}
            {summaryModal.stageReserveYieldEarned > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>阶段备付余额宝收益</span>
                <span className="font-semibold tabular-nums">
                  +{formatCNY(summaryModal.stageReserveYieldEarned, true)}
                </span>
              </div>
            )}
            {summaryModal.debtInterestCharged > 0 && (
              <div className="flex justify-between text-rose-700">
                <span>消费贷半年度利息（5.4%）</span>
                <span className="font-semibold tabular-nums">
                  -{formatCNY(summaryModal.debtInterestCharged)}
                </span>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-200 pt-1.5">
              <span className="text-slate-600">
                公募基金市值波动（{summaryModal.marketRegimeLabel}）
              </span>
              <span
                className={`font-semibold tabular-nums ${
                  summaryModal.fundValueChange > 0
                    ? 'text-rose-600'
                    : summaryModal.fundValueChange < 0
                      ? 'text-emerald-600'
                      : 'text-slate-500'
                }`}
              >
                {formatSignedCNY(summaryModal.fundValueChange)}
              </span>
            </div>
          </div>

          {summaryModal.aipResults.length > 0 && (
            <div className="mt-2.5 border-t border-slate-200 pt-2">
              <div className="text-[11px] font-semibold text-slate-600">自动定投执行记录</div>
              <div className="mt-1 space-y-1">
                {summaryModal.aipResults.map((r) => (
                  <div key={r.fundId} className="flex justify-between text-[11px]">
                    <span className="text-slate-600">{r.fundName}</span>
                    {r.executed ? (
                      <span className="font-medium text-indigo-700">
                        定投扣款 {formatCNY(r.amount)}
                      </span>
                    ) : (
                      <span className="text-amber-700">{r.reason}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={closeSummaryModal}
          className="mt-5 w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          {state?.status === 'ended' ? '查看最终 18 岁结算报告' : '进入下一半年'}
        </button>
      </div>
    </div>
  );
}
