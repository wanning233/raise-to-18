import { TALENTS } from '../data/talents';
import { useGameStore } from '../store/useGameStore';
import type { ChildTalentId } from '../types/game';
import { formatSignedCNY } from '../utils/format';

export function ExplorationModal() {
  const { explorationModal, closeExplorationModal } = useGameStore();
  if (!explorationModal) return null;

  const talentEntries = explorationModal.talentDelta
    ? (Object.entries(explorationModal.talentDelta) as Array<[ChildTalentId, number]>)
    : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-3xl border-2 border-indigo-200 bg-white p-6 text-center shadow-2xl">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-50 to-amber-50 text-4xl shadow-xs">
          {explorationModal.emoji}
        </div>
        <div className="mt-3 inline-block rounded-full bg-indigo-100 px-3 py-0.5 text-[11px] font-extrabold text-indigo-700">
          🧭 出门偶遇奇遇
        </div>
        <h2 className="mt-2 text-lg font-black text-slate-900">{explorationModal.title}</h2>
        <p className="mt-2 text-xs leading-relaxed text-slate-600">{explorationModal.story}</p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 text-xs font-bold">
          {explorationModal.cashDelta !== 0 && (
            <span
              className={`rounded-lg px-2.5 py-1 tabular-nums ${
                explorationModal.cashDelta > 0
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              🪙 现金 {formatSignedCNY(explorationModal.cashDelta)}
            </span>
          )}
          {explorationModal.energyDelta !== 0 && (
            <span className="rounded-lg bg-violet-100 px-2.5 py-1 text-violet-700">
              ⚡ 额外体力 {explorationModal.energyDelta > 0 ? `+${explorationModal.energyDelta}` : explorationModal.energyDelta}
            </span>
          )}
          {explorationModal.growthDelta !== 0 && (
            <span className="rounded-lg bg-indigo-100 px-2.5 py-1 text-indigo-700">
              🌟 成长 +{explorationModal.growthDelta}
            </span>
          )}
          {explorationModal.happinessDelta !== 0 && (
            <span className="rounded-lg bg-rose-100 px-2.5 py-1 text-rose-700">
              💖 快乐 +{explorationModal.happinessDelta}
            </span>
          )}
          {talentEntries.map(([tid, val]) => {
            const meta = TALENTS[tid];
            return (
              <span key={tid} className={`rounded-lg px-2.5 py-1 ${meta.colorClass}`}>
                {meta.emoji} {meta.name} +{val}
              </span>
            );
          })}
        </div>

        <button
          type="button"
          onClick={closeExplorationModal}
          className="mt-5 w-full rounded-2xl bg-indigo-600 py-2.5 text-sm font-extrabold text-white transition hover:bg-indigo-700"
        >
          收下这份小奇遇！
        </button>
      </div>
    </div>
  );
}
