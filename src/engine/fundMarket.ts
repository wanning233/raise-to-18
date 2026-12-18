import { FUND_ORDER, FUNDS, MARKET_REGIMES } from '../data/funds';
import type {
  FundHolding,
  FundId,
  FundLot,
  FundMarketState,
  MarketRegimeId,
} from '../types/game';
import { clamp, round4, roundMoney } from '../utils/format';
import { defaultRng, type Rng } from './rng';

export function createInitialMarketState(): FundMarketState {
  const navs: Record<FundId, number> = {
    yuebao: FUNDS.yuebao.initialNav,
    short_bond: FUNDS.short_bond.initialNav,
    hs300: FUNDS.hs300.initialNav,
  };
  return {
    regime: 'balanced',
    headline: MARKET_REGIMES.balanced.headline,
    navs,
    lastChangeRates: { yuebao: 0, short_bond: 0, hs300: 0 },
    navHistory: {
      yuebao: [navs.yuebao],
      short_bond: [navs.short_bond],
      hs300: [navs.hs300],
    },
  };
}

export function createInitialHoldings(): Record<FundId, FundHolding> {
  return {
    yuebao: { fundId: 'yuebao', lots: [], aipAmountPerTurn: 0, realizedPnL: 0, totalFeesPaid: 0 },
    short_bond: {
      fundId: 'short_bond',
      lots: [],
      aipAmountPerTurn: 0,
      realizedPnL: 0,
      totalFeesPaid: 0,
    },
    hs300: { fundId: 'hs300', lots: [], aipAmountPerTurn: 0, realizedPnL: 0, totalFeesPaid: 0 },
  };
}

export function getRedemptionFeeRate(fundId: FundId, turnsHeld: number): number {
  const def = FUNDS[fundId];
  for (const tier of def.redemptionFeeSchedule) {
    if (turnsHeld < tier.maxTurnsHeldExclusive) {
      return tier.rate;
    }
  }
  return def.defaultRedemptionFeeRate;
}

export interface HoldingMetrics {
  shares: number;
  costBasis: number;
  marketValue: number;
  unrealizedPnL: number;
  unrealizedReturnRate: number;
  avgCostNav: number;
}

export function getHoldingMetrics(holding: FundHolding, currentNav: number): HoldingMetrics {
  const shares = round4(holding.lots.reduce((sum, lot) => sum + lot.shares, 0));
  const costBasis = roundMoney(holding.lots.reduce((sum, lot) => sum + lot.netCost, 0));
  const marketValue = roundMoney(shares * currentNav);
  const unrealizedPnL = roundMoney(marketValue - costBasis);
  const unrealizedReturnRate = costBasis > 0 ? unrealizedPnL / costBasis : 0;
  const avgCostNav = shares > 0 ? round4(costBasis / shares) : 0;
  return {
    shares,
    costBasis,
    marketValue,
    unrealizedPnL,
    unrealizedReturnRate,
    avgCostNav,
  };
}

export function getTotalFundMarketValue(
  holdings: Record<FundId, FundHolding>,
  market: FundMarketState,
): number {
  return roundMoney(
    FUND_ORDER.reduce(
      (sum, fundId) => sum + getHoldingMetrics(holdings[fundId], market.navs[fundId]).marketValue,
      0,
    ),
  );
}

export function getTotalFundPnL(
  holdings: Record<FundId, FundHolding>,
  market: FundMarketState,
): number {
  return roundMoney(
    FUND_ORDER.reduce((sum, fundId) => {
      const h = holdings[fundId];
      const metrics = getHoldingMetrics(h, market.navs[fundId]);
      return sum + metrics.unrealizedPnL + h.realizedPnL;
    }, 0),
  );
}

function cloneHoldings(holdings: Record<FundId, FundHolding>): Record<FundId, FundHolding> {
  return {
    yuebao: { ...holdings.yuebao, lots: holdings.yuebao.lots.map((l) => ({ ...l })) },
    short_bond: { ...holdings.short_bond, lots: holdings.short_bond.lots.map((l) => ({ ...l })) },
    hs300: { ...holdings.hs300, lots: holdings.hs300.lots.map((l) => ({ ...l })) },
  };
}

export interface BuyFundResult {
  ok: boolean;
  error?: string;
  holdings: Record<FundId, FundHolding>;
  cash: number;
  fee: number;
  sharesBought: number;
}

export function buyFund(params: {
  holdings: Record<FundId, FundHolding>;
  market: FundMarketState;
  fundId: FundId;
  amount: number;
  cash: number;
  turn: number;
}): BuyFundResult {
  const { holdings, market, fundId, turn } = params;
  const amount = roundMoney(params.amount);
  const cash = roundMoney(params.cash);

  if (!Number.isFinite(amount) || amount < 100) {
    return { ok: false, error: '单笔申购金额需不少于 ¥100。', holdings, cash, fee: 0, sharesBought: 0 };
  }
  if (amount > cash + 0.001) {
    return { ok: false, error: '可用活期现金不足，无法完成申购。', holdings, cash, fee: 0, sharesBought: 0 };
  }

  const def = FUNDS[fundId];
  const nav = market.navs[fundId];
  const fee = roundMoney(amount * def.buyFeeRate);
  const netAmount = roundMoney(amount - fee);
  const shares = round4(netAmount / nav);

  const nextHoldings = cloneHoldings(holdings);
  const lot: FundLot = {
    id: `${fundId}_t${turn}_${nextHoldings[fundId].lots.length + 1}`,
    purchasedTurn: turn,
    shares,
    unitCost: nav,
    netCost: netAmount,
  };
  nextHoldings[fundId].lots.push(lot);
  nextHoldings[fundId].totalFeesPaid = roundMoney(nextHoldings[fundId].totalFeesPaid + fee);

  return {
    ok: true,
    holdings: nextHoldings,
    cash: roundMoney(cash - amount),
    fee,
    sharesBought: shares,
  };
}

export interface SellFundResult {
  ok: boolean;
  error?: string;
  holdings: Record<FundId, FundHolding>;
  cash: number;
  grossAmount: number;
  fee: number;
  proceeds: number;
  realizedPnL: number;
}

export function sellFundShares(params: {
  holdings: Record<FundId, FundHolding>;
  market: FundMarketState;
  fundId: FundId;
  sharesToSell: number;
  cash: number;
  turn: number;
}): SellFundResult {
  const { holdings, market, fundId, turn } = params;
  const cash = roundMoney(params.cash);
  const currentHolding = holdings[fundId];
  const totalShares = round4(currentHolding.lots.reduce((sum, l) => sum + l.shares, 0));

  if (totalShares <= 0) {
    return {
      ok: false,
      error: '当前没有该基金持仓可供卖出。',
      holdings,
      cash,
      grossAmount: 0,
      fee: 0,
      proceeds: 0,
      realizedPnL: 0,
    };
  }

  let remainingToSell = round4(Math.min(totalShares, params.sharesToSell));
  if (!Number.isFinite(remainingToSell) || remainingToSell <= 0) {
    return {
      ok: false,
      error: '卖出份额必须大于 0。',
      holdings,
      cash,
      grossAmount: 0,
      fee: 0,
      proceeds: 0,
      realizedPnL: 0,
    };
  }

  const nav = market.navs[fundId];
  const nextHoldings = cloneHoldings(holdings);
  const nextLots: FundLot[] = [];

  let grossAmount = 0;
  let totalFee = 0;
  let consumedCost = 0;

  for (const lot of nextHoldings[fundId].lots) {
    if (remainingToSell <= 0.00005) {
      nextLots.push(lot);
      continue;
    }

    const sellFromLot = Math.min(lot.shares, remainingToSell);
    const ratio = lot.shares > 0 ? sellFromLot / lot.shares : 1;
    const lotGross = sellFromLot * nav;
    const turnsHeld = Math.max(0, turn - lot.purchasedTurn);
    const feeRate = getRedemptionFeeRate(fundId, turnsHeld);
    const lotFee = lotGross * feeRate;
    const lotCostPortion = lot.netCost * ratio;

    grossAmount += lotGross;
    totalFee += lotFee;
    consumedCost += lotCostPortion;

    const leftoverShares = round4(lot.shares - sellFromLot);
    if (leftoverShares >= 0.0001) {
      nextLots.push({
        ...lot,
        shares: leftoverShares,
        netCost: roundMoney(lot.netCost - lotCostPortion),
      });
    }

    remainingToSell = round4(remainingToSell - sellFromLot);
  }

  const finalGross = roundMoney(grossAmount);
  const finalFee = roundMoney(totalFee);
  const proceeds = roundMoney(finalGross - finalFee);
  const realizedPnL = roundMoney(proceeds - consumedCost);

  nextHoldings[fundId].lots = nextLots;
  nextHoldings[fundId].realizedPnL = roundMoney(nextHoldings[fundId].realizedPnL + realizedPnL);
  nextHoldings[fundId].totalFeesPaid = roundMoney(nextHoldings[fundId].totalFeesPaid + finalFee);

  return {
    ok: true,
    holdings: nextHoldings,
    cash: roundMoney(cash + proceeds),
    grossAmount: finalGross,
    fee: finalFee,
    proceeds,
    realizedPnL,
  };
}

export function sellFundByFraction(params: {
  holdings: Record<FundId, FundHolding>;
  market: FundMarketState;
  fundId: FundId;
  fraction: number; // 0 < fraction <= 1
  cash: number;
  turn: number;
}): SellFundResult {
  const metrics = getHoldingMetrics(params.holdings[params.fundId], params.market.navs[params.fundId]);
  const sharesToSell = params.fraction >= 0.999 ? metrics.shares : round4(metrics.shares * params.fraction);
  return sellFundShares({
    holdings: params.holdings,
    market: params.market,
    fundId: params.fundId,
    sharesToSell,
    cash: params.cash,
    turn: params.turn,
  });
}

export function sellFundForTargetProceeds(params: {
  holdings: Record<FundId, FundHolding>;
  market: FundMarketState;
  fundId: FundId;
  targetCashNeeded: number;
  cash: number;
  turn: number;
}): SellFundResult {
  const { holdings, market, fundId, targetCashNeeded, cash, turn } = params;
  const metrics = getHoldingMetrics(holdings[fundId], market.navs[fundId]);
  if (metrics.shares <= 0 || targetCashNeeded <= 0) {
    return {
      ok: true,
      holdings,
      cash,
      grossAmount: 0,
      fee: 0,
      proceeds: 0,
      realizedPnL: 0,
    };
  }

  // Estimate conservatively with worst-case fee buffer so proceeds cover targetCashNeeded if possible
  const nav = market.navs[fundId];
  const rawShares = (targetCashNeeded / nav) * 1.02;
  const sharesToSell = rawShares >= metrics.shares ? metrics.shares : round4(rawShares);
  return sellFundShares({
    holdings,
    market,
    fundId,
    sharesToSell,
    cash,
    turn,
  });
}

export function advanceFundMarket(market: FundMarketState, rng: Rng = defaultRng): FundMarketState {
  const currentRegimeConfig = MARKET_REGIMES[market.regime];
  const roll = rng.next();
  let cumulative = 0;
  let nextRegime: MarketRegimeId = market.regime;

  for (const [regimeKey, prob] of Object.entries(currentRegimeConfig.transitions) as Array<
    [MarketRegimeId, number]
  >) {
    cumulative += prob;
    if (roll <= cumulative) {
      nextRegime = regimeKey;
      break;
    }
  }

  const nextConfig = MARKET_REGIMES[nextRegime];
  const nextNavs = { ...market.navs };
  const lastChangeRates = { ...market.lastChangeRates };
  const navHistory: Record<FundId, number[]> = {
    yuebao: [...market.navHistory.yuebao],
    short_bond: [...market.navHistory.short_bond],
    hs300: [...market.navHistory.hs300],
  };

  for (const fundId of FUND_ORDER) {
    const dist = nextConfig.returns[fundId];
    const rawRate = dist.mean + rng.gaussian() * dist.std;
    const clampedRate = clamp(rawRate, dist.min, dist.max);
    // Deduct half-year embedded annual management/sales fee (already minimal for yuebao)
    const halfYearFee = fundId === 'yuebao' ? 0 : FUNDS[fundId].annualFeeRate / 2;
    const netRate = clampedRate - halfYearFee;
    const nextNav = round4(Math.max(0.1, market.navs[fundId] * (1 + netRate)));
    nextNavs[fundId] = nextNav;
    lastChangeRates[fundId] = round4((nextNav - market.navs[fundId]) / market.navs[fundId]);
    navHistory[fundId].push(nextNav);
  }

  return {
    regime: nextRegime,
    headline: nextConfig.headline,
    navs: nextNavs,
    lastChangeRates,
    navHistory,
  };
}

export function executeAipInvestments(params: {
  holdings: Record<FundId, FundHolding>;
  market: FundMarketState;
  cash: number;
  turn: number;
}): {
  holdings: Record<FundId, FundHolding>;
  cash: number;
  results: Array<{
    fundId: FundId;
    fundName: string;
    amount: number;
    executed: boolean;
    reason?: string;
  }>;
  anyExecuted: boolean;
} {
  let holdings = cloneHoldings(params.holdings);
  let cash = roundMoney(params.cash);
  const results: Array<{
    fundId: FundId;
    fundName: string;
    amount: number;
    executed: boolean;
    reason?: string;
  }> = [];
  let anyExecuted = false;

  for (const fundId of FUND_ORDER) {
    const amount = roundMoney(holdings[fundId].aipAmountPerTurn);
    if (amount <= 0) continue;

    if (cash < amount) {
      results.push({
        fundId,
        fundName: FUNDS[fundId].name,
        amount,
        executed: false,
        reason: '活期现金不足，本期跳过定投',
      });
      continue;
    }

    const buyRes = buyFund({
      holdings,
      market: params.market,
      fundId,
      amount,
      cash,
      turn: params.turn,
    });
    if (buyRes.ok) {
      holdings = buyRes.holdings;
      cash = buyRes.cash;
      anyExecuted = true;
      results.push({
        fundId,
        fundName: FUNDS[fundId].name,
        amount,
        executed: true,
      });
    } else {
      results.push({
        fundId,
        fundName: FUNDS[fundId].name,
        amount,
        executed: false,
        reason: buyRes.error,
      });
    }
  }

  return { holdings, cash, results, anyExecuted };
}
