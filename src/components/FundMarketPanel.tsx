import { Repeat, ShieldCheck, X } from 'lucide-react';
import { FUND_ORDER, FUNDS, MARKET_REGIMES } from '../data/funds';
import { getHoldingMetrics, getTotalFundMarketValue, getTotalFundPnL } from '../engine/fundMarket';
import { useGameStore } from '../store/useGameStore';
import { formatCNY, formatPercent, formatSignedCNY } from '../utils/format';

interface FundMarketPanelProps {
  open: boolean;
  onClose: () => void;
}

export function FundMarketPanel({ open, onClose }: FundMarketPanelProps) {
  const { state, buyFund, sellFund, setFundAip } = useGameStore();
  if (!open || !state) return null;

  const totalValue = getTotalFundMarketValue(state.holdings, state.market);
  const totalPnL = getTotalFundPnL(state.holdings, state.market);
  const regime = MARKET_REGIMES[state.market.regime];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div>
            <h2 className="text-base font-black text-slate-900">📈 闲钱理财（3 只真实公募基金）</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              当前可用现金 <strong className="text-slate-900">{formatCNY(state.cash)}</strong> ·
              持仓 <strong className="text-slate-900">{formatCNY(totalValue)}</strong>（累计盈亏{' '}
              <span
                className={
                  totalPnL > 0
                    ? 'font-bold text-rose-600'
                    : totalPnL < 0
                      ? 'font-bold text-emerald-600'
                      : 'text-slate-500'
                }
              >
                {formatSignedCNY(totalPnL)}
              </span>
              ）
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
          <span className="font-bold text-slate-800">市场风向（{regime.label}）：</span>
          {state.market.headline}
        </div>

        <div className="mt-3.5 space-y-3">
          {FUND_ORDER.map((fundId) => {
            const def = FUNDS[fundId];
            const holding = state.holdings[fundId];
            const nav = state.market.navs[fundId];
            const change = state.market.lastChangeRates[fundId];
            const metrics = getHoldingMetrics(holding, nav);

            return (
              <div
                key={fundId}
                className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-extrabold text-slate-900">{def.name}</span>
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
                        {def.code}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">{def.riskLabel}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-extrabold tabular-nums text-slate-900">
                      净值 {nav.toFixed(4)}
                    </div>
                    <div
                      className={`text-[11px] font-bold tabular-nums ${
                        change > 0
                          ? 'text-rose-600'
                          : change < 0
                            ? 'text-emerald-600'
                            : 'text-slate-400'
                      }`}
                    >
                      {change === 0 ? '期初基准' : `上期 ${formatPercent(change)}`}
                    </div>
                  </div>
                </div>

                <div className="mt-2.5 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-1.5 text-xs">
                  <span className="text-slate-600">
                    持仓 <strong className="tabular-nums text-slate-900">{formatCNY(metrics.marketValue)}</strong>
                  </span>
                  <span
                    className={`font-bold tabular-nums ${
                      metrics.unrealizedPnL > 0
                        ? 'text-rose-600'
                        : metrics.unrealizedPnL < 0
                          ? 'text-emerald-600'
                          : 'text-slate-400'
                    }`}
                  >
                    {metrics.marketValue > 0 ? `浮盈 ${formatSignedCNY(metrics.unrealizedPnL)}` : '未持有'}
                  </span>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {[2000, 5000, 10000].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        disabled={state.cash < amt}
                        onClick={() => buyFund(fundId, amt)}
                        className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700 hover:bg-indigo-600 hover:text-white disabled:opacity-40"
                      >
                        买{amt === 10000 ? '1万' : `${amt / 1000}千`}
                      </button>
                    ))}
                    {metrics.shares > 0 && (
                      <button
                        type="button"
                        onClick={() => sellFund(fundId, 1)}
                        className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 hover:bg-rose-100"
                      >
                        全卖
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setFundAip(fundId, holding.aipAmountPerTurn > 0 ? 0 : 2000)
                    }
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                      holding.aipAmountPerTurn > 0
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <Repeat className="h-3 w-3" />
                    {holding.aipAmountPerTurn > 0 ? '定投中 ¥2k/半年' : '开启定投'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex items-center gap-1.5 text-[10px] text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
          基金名称与费率参考公开公募市场，净值为模拟推演，仅用于财务规划练习。
        </div>
      </div>
    </div>
  );
}
