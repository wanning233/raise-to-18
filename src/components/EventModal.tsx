import { Battery, Heart, Sparkles, TrendingUp } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { formatSignedCNY } from '../utils/format';

export function EventModal() {
  const { pendingEvent, chooseEventOption } = useGameStore();
  if (!pendingEvent) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
            本半年现实事件 · {pendingEvent.tag}
          </span>
        </div>

        <h2 className="mt-3 text-lg font-bold text-slate-900">{pendingEvent.title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">{pendingEvent.description}</p>

        <div className="mt-5 space-y-3">
          {pendingEvent.choices.map((choice) => (
            <button
              key={choice.choiceId}
              type="button"
              onClick={() => chooseEventOption(choice.choiceId)}
              className="group w-full rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-indigo-500 hover:bg-indigo-50/40"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm font-bold text-slate-900 group-hover:text-indigo-700">
                  {choice.label}
                </span>
                {choice.cashDelta !== 0 && (
                  <span
                    className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-bold tabular-nums ${
                      choice.cashDelta > 0
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {formatSignedCNY(choice.cashDelta)}
                  </span>
                )}
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
                {choice.energyDelta !== 0 && (
                  <span
                    className={`inline-flex items-center gap-0.5 rounded px-2 py-0.5 ${
                      choice.energyDelta > 0
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    <Battery className="h-3 w-3" />
                    精力 {choice.energyDelta > 0 ? `+${choice.energyDelta}` : choice.energyDelta}
                  </span>
                )}
                {choice.growthDelta !== 0 && (
                  <span className="inline-flex items-center gap-0.5 rounded bg-indigo-50 px-2 py-0.5 text-indigo-700">
                    <Sparkles className="h-3 w-3" />
                    成长 {choice.growthDelta > 0 ? `+${choice.growthDelta}` : choice.growthDelta}
                  </span>
                )}
                {choice.happinessDelta !== 0 && (
                  <span
                    className={`inline-flex items-center gap-0.5 rounded px-2 py-0.5 ${
                      choice.happinessDelta > 0
                        ? 'bg-rose-50 text-rose-600'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <Heart className="h-3 w-3" />
                    幸福{' '}
                    {choice.happinessDelta > 0
                      ? `+${choice.happinessDelta}`
                      : choice.happinessDelta}
                  </span>
                )}
                {choice.permanentSalaryBoostRate > 0 && (
                  <span className="inline-flex items-center gap-0.5 rounded bg-indigo-100 px-2 py-0.5 text-indigo-800">
                    <TrendingUp className="h-3 w-3" />
                    后续收入永久 +{Math.round(choice.permanentSalaryBoostRate * 100)}%
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
