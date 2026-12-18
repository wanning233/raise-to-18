import { useState } from 'react';
import { Repeat, ShieldCheck, TrendingUp } from 'lucide-react';
import { FUND_ORDER, FUNDS, MARKET_REGIMES } from '../data/funds';
import { getHoldingMetrics, getTotalFundMarketValue, getTotalFundPnL } from '../engine/fundMarket';
import { getTotalStageReserve } from '../engine/stageSettlement';
import { useGameStore } from '../store/useGameStore';
import type { FundId } from '../types/game';
import { formatCNY, formatPercent, formatSignedCNY } from '../utils/format';

export function FundMarketPanel() {
  const { state, buyFund, sellFund, setFundAip } = useGameStore();
  const [expandedFund, setExpandedFund] = useState<FundId | null>(null);
  const [customBuyAmt, setCustomBuyAmt] = useState<Record<FundId, string>>({
    yuebao: '',
    short_bond: '',
    hs300: '',
  });

  if (!state) return null;

  const totalFundValue = getTotalFundMarketValue(state.holdings, state.market);
  const totalFundPnL = getTotalFundPnL(state.holdings, state.market);
  const stageReserve = getTotalStageReserve(state.stages);
  const grossAssets = Math.max(1, state.cash + stageReserve + totalFundValue);
  const regimeConfig = MARKET_REGIMES[state.market.regime];

  const cashPct = Math.round((state.cash / grossAssets) * 100);
  const reservePct = Math.round((stageReserve / grossAssets) * 100);
  const fundPct = Math.max(0, 100 - cashPct - reservePct);

  return (
    <aside className="space-y-4">
      {/* Compact Asset Allocation Overview */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">家庭资产分布</h2>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
            {regimeConfig.label}
          </span>
        </div>

        {/* Stacked Allocation Bar */}
        <div className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div className="bg-emerald-500" style={{ width: `${cashPct}%` }} title="活期现金" />
          <div className="bg-indigo-500" style={{ width: `${reservePct}%` }} title="阶段备付" />
          <div className="bg-amber-400" style={{ width: `${fundPct}%` }} title="公募基金" />
        </div>

        <div className="mt-2.5 grid grid-cols-3 gap-2 text-[11px]">
          <div>
            <div className="flex items-center gap-1 text-slate-500">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              活期现金
            </div>
            <div className="mt-0.5 font-semibold tabular-nums text-slate-900">
              {formatCNY(state.cash)}
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1 text-slate-500">
              <span className="h-2 w-2 rounded-full bg-indigo-500" />
              阶段备付
            </div>
            <div className="mt-0.5 font-semibold tabular-nums text-slate-900">
              {formatCNY(stageReserve)}
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1 text-slate-500">
              <span className="h-2 w-2 rounded-full bg-amber-400" />
              基金持仓
            </div>
            <div className="mt-0.5 font-semibold tabular-nums text-slate-900">
              {formatCNY(totalFundValue)}
            </div>
          </div>
        </div>

        <p className="mt-3 rounded-xl bg-slate-50 p-2.5 text-[11px] leading-relaxed text-slate-600">
          市场简讯：{state.market.headline}
        </p>
      </div>

      {/* Simple 3-Fund Real Mutual Fund Panel */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <TrendingUp className="h-4 w-4 text-indigo-600" />
              闲钱理财（真实公募基金）
            </h2>
            <p className="mt-0.5 text-[11px] text-slate-500">
              精选 3 只代表基金，按真实费率简单买卖或定投
            </p>
          </div>
          <div className="text-right">
            <div className="text-[10px] text-slate-400">累计基金盈亏</div>
            <div
              className={`text-xs font-bold tabular-nums ${
                totalFundPnL > 0
                  ? 'text-rose-600'
                  : totalFundPnL < 0
                    ? 'text-emerald-600'
                    : 'text-slate-600'
              }`}
            >
              {formatSignedCNY(totalFundPnL)}
            </div>
          </div>
        </div>

        <div className="mt-3 space-y-3">
          {FUND_ORDER.map((fundId) => {
            const def = FUNDS[fundId];
            const holding = state.holdings[fundId];
            const nav = state.market.navs[fundId];
            const change = state.market.lastChangeRates[fundId];
            const metrics = getHoldingMetrics(holding, nav);
            const isOpen = expandedFund === fundId;

            return (
              <div
                key={fundId}
                className="rounded-xl border border-slate-200/90 bg-slate-50/40 p-3 transition hover:border-indigo-200"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-slate-900">{def.name}</span>
                      <span className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
                        {def.code}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-500">
                      <span
                        className={`rounded px-1.5 py-0.5 font-semibold ${
                          def.riskLevel === 'R1'
                            ? 'bg-emerald-100 text-emerald-700'
                            : def.riskLevel === 'R2'
                              ? 'bg-sky-100 text-sky-700'
                              : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {def.riskLevel} · {def.categoryLabel}
                      </span>
                      {holding.aipAmountPerTurn > 0 && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-indigo-100 px-1.5 py-0.5 font-semibold text-indigo-700">
                          <Repeat className="h-2.5 w-2.5" />
                          定投 {formatCNY(holding.aipAmountPerTurn)}/半年
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-xs font-bold tabular-nums text-slate-900">
                      净值 {nav.toFixed(4)}
                    </div>
                    <div
                      className={`text-[11px] font-semibold tabular-nums ${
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

                {/* Holding summary */}
                <div className="mt-2 flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5 text-[11px]">
                  <span className="text-slate-500">
                    持仓{' '}
                    <strong className="tabular-nums text-slate-900">
                      {formatCNY(metrics.marketValue)}
                    </strong>
                  </span>
                  <span
                    className={`font-semibold tabular-nums ${
                      metrics.unrealizedPnL > 0
                        ? 'text-rose-600'
                        : metrics.unrealizedPnL < 0
                          ? 'text-emerald-600'
                          : 'text-slate-400'
                    }`}
                  >
                    {metrics.marketValue > 0
                      ? `浮盈 ${formatSignedCNY(metrics.unrealizedPnL)} (${formatPercent(metrics.unrealizedReturnRate)})`
                      : '暂未持有'}
                  </span>
                </div>

                {/* Action toggle */}
                <div className="mt-2 flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1">
                    {[2000, 5000].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        disabled={state.cash < amt || state.status !== 'playing'}
                        onClick={() => buyFund(fundId, amt)}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold tabular-nums text-slate-700 hover:border-indigo-300 hover:text-indigo-700 disabled:opacity-40"
                      >
                        买{amt / 1000}千
                      </button>
                    ))}
                    {metrics.shares > 0 && (
                      <button
                        type="button"
                        disabled={state.status !== 'playing'}
                        onClick={() => sellFund(fundId, 1)}
                        className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-40"
                      >
                        全卖
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setExpandedFund(isOpen ? null : fundId)}
                    className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800"
                  >
                    {isOpen ? '收起' : '更多/定投'}
                  </button>
                </div>

                {/* Expanded Inline Controls */}
                {isOpen && (
                  <div className="mt-2.5 space-y-2.5 border-t border-slate-200/80 pt-2.5 text-[11px]">
                    <p className="leading-relaxed text-slate-500">{def.description}</p>

                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={100}
                        step={500}
                        value={customBuyAmt[fundId]}
                        onChange={(e) =>
                          setCustomBuyAmt((prev) => ({ ...prev, [fundId]: e.target.value }))
                        }
                        placeholder="自定义买入金额"
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs tabular-nums focus:border-indigo-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={
                          !customBuyAmt[fundId] ||
                          Number(customBuyAmt[fundId]) < 100 ||
                          state.cash < Number(customBuyAmt[fundId])
                        }
                        onClick={() => {
                          buyFund(fundId, Number(customBuyAmt[fundId]));
                          setCustomBuyAmt((prev) => ({ ...prev, [fundId]: '' }));
                        }}
                        className="shrink-0 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-40"
                      >
                        买入
                      </button>
                      {metrics.shares > 0 && (
                        <button
                          type="button"
                          onClick={() => sellFund(fundId, 0.5)}
                          className="shrink-0 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          卖一半
                        </button>
                      )}
                    </div>

                    {/* Simple AIP selector */}
                    <div className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5">
                      <span className="font-medium text-slate-600">每半年自动定投</span>
                      <div className="flex items-center gap-1">
                        {[0, 2000, 5000, 10000].map((aip) => (
                          <button
                            key={aip}
                            type="button"
                            onClick={() => setFundAip(fundId, aip)}
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold tabular-nums transition ${
                              holding.aipAmountPerTurn === aip
                                ? 'bg-indigo-600 text-white'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {aip === 0 ? '关闭' : `${aip / 1000}k`}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-3 flex items-start gap-1.5 rounded-xl bg-slate-50 p-2.5 text-[10px] leading-relaxed text-slate-400">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
          基金名称与费率参考中国公募市场公开信息，净值由统计模型模拟推演，仅用于养娃财务规划练习，不构成投资建议。
        </div>
      </div>
    </aside>
  );
}
