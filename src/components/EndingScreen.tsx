import { AlertOctagon, Award, CheckCircle2, RotateCcw, Sparkles, XCircle } from 'lucide-react';
import { CITIES } from '../data/cities';
import { getStageForTurn, STAGES } from '../data/stages';
import { TALENT_LIST, TALENT_MASTER_THRESHOLD } from '../data/talents';
import { useGameStore } from '../store/useGameStore';
import { formatCNY, formatSignedCNY } from '../utils/format';
import { CuteChildAvatar } from './CuteChildAvatar';

export function EndingScreen({ onInspectReports }: { onInspectReports: () => void }) {
  const { state, returnToSetup } = useGameStore();
  if (!state || !state.ending) return null;

  const { ending } = state;
  const isBankrupt = ending.type === 'bankrupt';

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
        <div className="flex flex-col items-start justify-between gap-4 border-b border-slate-100 pb-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <CuteChildAvatar
              stage={isBankrupt ? getStageForTurn(state.turn).id : 'graduate'}
              mood={isBankrupt ? 'sad' : 'happy'}
              size={96}
              className="shrink-0 drop-shadow-sm"
            />
            <div>
              <div
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                  isBankrupt ? 'bg-rose-100 text-rose-700' : 'bg-indigo-100 text-indigo-700'
                }`}
              >
                {isBankrupt ? (
                  <>
                    <AlertOctagon className="h-3.5 w-3.5" />
                    财务崩盘复盘
                  </>
                ) : (
                  <>
                    <Award className="h-3.5 w-3.5" />
                    18 岁成年礼 · 最终结算
                  </>
                )}
              </div>
              <h1 className="mt-2.5 text-2xl font-extrabold text-slate-900 md:text-3xl">
                {ending.title}
              </h1>
              <p className="mt-1 text-sm font-medium text-slate-600">{ending.subtitle}</p>
            </div>
          </div>

          <div
            className={`flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-2xl border-2 ${
              isBankrupt
                ? 'border-rose-200 bg-rose-50 text-rose-700'
                : 'border-indigo-200 bg-indigo-50 text-indigo-700'
            }`}
          >
            <span className="text-[10px] font-semibold uppercase tracking-wider">综合评级</span>
            <span className="text-3xl font-black">{ending.grade}</span>
          </div>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-slate-700">{ending.summary}</p>
        {ending.bankruptReason && (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-800">
            崩盘触发原因：{ending.bankruptReason}
          </div>
        )}

        {/* Headline Numbers */}
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          <div className="rounded-2xl bg-slate-50 p-4">
            <div className="text-xs text-slate-500">0~18 岁真实养娃总花费</div>
            <div className="mt-1 text-lg font-extrabold tabular-nums text-indigo-700">
              {formatCNY(ending.totalChildSpending)}
            </div>
          </div>
          <div className="rounded-2xl bg-slate-50 p-4">
            <div className="text-xs text-slate-500">期末家庭净资产</div>
            <div
              className={`mt-1 text-lg font-extrabold tabular-nums ${
                ending.finalNetWorth < 0 ? 'text-rose-600' : 'text-slate-900'
              }`}
            >
              {formatCNY(ending.finalNetWorth)}
            </div>
          </div>
          <div className="rounded-2xl bg-slate-50 p-4">
            <div className="text-xs text-slate-500">6 阶段任务达成</div>
            <div className="mt-1 text-lg font-extrabold tabular-nums text-emerald-700">
              {ending.completedStagesCount} / 6
            </div>
          </div>
          <div className="rounded-2xl bg-slate-50 p-4">
            <div className="text-xs text-slate-500">公募基金累计盈亏</div>
            <div
              className={`mt-1 text-lg font-extrabold tabular-nums ${
                ending.totalFundPnL > 0
                  ? 'text-rose-600'
                  : ending.totalFundPnL < 0
                    ? 'text-emerald-600'
                    : 'text-slate-900'
              }`}
            >
              {formatSignedCNY(ending.totalFundPnL)}
            </div>
          </div>
        </div>

        {/* Child & Family Stats */}
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 p-4">
            <h2 className="text-xs font-bold text-slate-800">
              「{state.config.childName}」最终成长画像（{CITIES[state.config.cityTier].name}）
            </h2>
            <div className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600">孩子成长值</span>
                <span className="font-bold tabular-nums text-indigo-700">{state.growth} / 100</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">孩子幸福度</span>
                <span className="font-bold tabular-nums text-rose-600">{state.happiness} / 100</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">家长过劳预警次数</span>
                <span className="font-bold tabular-nums text-slate-800">{state.burnoutCount} 次</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">累计消费贷利息支出</span>
                <span className="font-bold tabular-nums text-slate-800">
                  {formatCNY(state.expenses.debtInterestPaid)}
                </span>
              </div>
              {TALENT_LIST.some((t) => (state.talents[t.id] ?? 0) >= 10) && (
                <div className="border-t border-slate-100 pt-2">
                  <div className="mb-1.5 text-[11px] font-semibold text-slate-500">
                    觉醒成长天赋：
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {TALENT_LIST.filter((t) => (state.talents[t.id] ?? 0) >= 10).map((t) => {
                      const score = state.talents[t.id] ?? 0;
                      return (
                        <span
                          key={t.id}
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${t.colorClass}`}
                        >
                          {t.emoji} {score >= TALENT_MASTER_THRESHOLD ? t.masterTitle : t.name} ({score})
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 p-4">
            <h2 className="text-xs font-bold text-slate-800">6 阶段存钱任务复盘</h2>
            <div className="mt-3 space-y-1.5 text-xs">
              {STAGES.map((def, idx) => {
                const prog = state.stages[idx];
                const ok = prog.status === 'completed';
                return (
                  <div key={def.id} className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-slate-700">
                      {ok ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 text-rose-500" />
                      )}
                      {def.name}
                    </span>
                    <span className="tabular-nums text-slate-900">
                      {formatCNY(prog.targetAmount)}
                      {prog.earlyLockedBonus && (
                        <span className="ml-1 text-[10px] font-semibold text-emerald-600">
                          (提前锁满)
                        </span>
                      )}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={onInspectReports}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <Sparkles className="h-4 w-4 text-indigo-600" />
            查看 18 年完整财务曲线与日记
          </button>
          <button
            type="button"
            onClick={returnToSetup}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <RotateCcw className="h-4 w-4" />
            再开一局（换城市 / 调收支）
          </button>
        </div>
      </div>
    </div>
  );
}
