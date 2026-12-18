import { describe, expect, it } from 'vitest';
import {
  advanceFundMarket,
  buyFund,
  createInitialHoldings,
  createInitialMarketState,
  executeAipInvestments,
  getHoldingMetrics,
  getRedemptionFeeRate,
  sellFundByFraction,
} from '../src/engine/fundMarket';
import { createSeededRng } from '../src/engine/rng';

describe('fundMarket engine', () => {
  it('applies 0% buy fee for yuebao/short_bond and 0.12% buy fee for hs300', () => {
    const market = createInitialMarketState();
    const holdings = createInitialHoldings();

    const ybBuy = buyFund({
      holdings,
      market,
      fundId: 'yuebao',
      amount: 10000,
      cash: 20000,
      turn: 1,
    });
    expect(ybBuy.ok).toBe(true);
    expect(ybBuy.fee).toBe(0);
    expect(ybBuy.cash).toBe(10000);
    expect(getHoldingMetrics(ybBuy.holdings.yuebao, market.navs.yuebao).marketValue).toBe(10000);

    const hsBuy = buyFund({
      holdings: ybBuy.holdings,
      market,
      fundId: 'hs300',
      amount: 10000,
      cash: ybBuy.cash,
      turn: 1,
    });
    expect(hsBuy.ok).toBe(true);
    expect(hsBuy.fee).toBe(12); // 10000 * 0.0012
    expect(hsBuy.cash).toBe(0);
    expect(getHoldingMetrics(hsBuy.holdings.hs300, market.navs.hs300).costBasis).toBe(9988);
  });

  it('computes FIFO redemption fees accurately across different holding periods', () => {
    expect(getRedemptionFeeRate('yuebao', 0)).toBe(0);
    expect(getRedemptionFeeRate('short_bond', 0)).toBe(0.015);
    expect(getRedemptionFeeRate('short_bond', 1)).toBe(0);
    expect(getRedemptionFeeRate('hs300', 0)).toBe(0.015);
    expect(getRedemptionFeeRate('hs300', 2)).toBe(0.005);
    expect(getRedemptionFeeRate('hs300', 4)).toBe(0);

    const market = createInitialMarketState();
    let holdings = createInitialHoldings();
    let cash = 30000;

    // Lot 1 bought at turn 1 (at turn 5 => held 4 turns => 0% fee)
    const buy1 = buyFund({ holdings, market, fundId: 'hs300', amount: 10000, cash, turn: 1 });
    holdings = buy1.holdings;
    cash = buy1.cash;

    // Lot 2 bought at turn 5 (at turn 5 => held 0 turns => 1.5% fee)
    const buy2 = buyFund({ holdings, market, fundId: 'hs300', amount: 10000, cash, turn: 5 });
    holdings = buy2.holdings;
    cash = buy2.cash;

    // Sell 50% at turn 5: FIFO consumes Lot 1 first (0% redemption fee!)
    const sellHalf = sellFundByFraction({
      holdings,
      market,
      fundId: 'hs300',
      fraction: 0.5,
      cash,
      turn: 5,
    });
    expect(sellHalf.ok).toBe(true);
    expect(sellHalf.fee).toBe(0);
    expect(sellHalf.proceeds).toBeCloseTo(9988, 1);

    // Sell remaining 100% at turn 5: consumes Lot 2 (1.5% redemption fee)
    const sellRest = sellFundByFraction({
      holdings: sellHalf.holdings,
      market,
      fundId: 'hs300',
      fraction: 1,
      cash: sellHalf.cash,
      turn: 5,
    });
    expect(sellRest.ok).toBe(true);
    expect(sellRest.fee).toBeCloseTo(9988 * 0.015, 1);
    expect(sellRest.holdings.hs300.lots.length).toBe(0);
  });

  it('advances market NAV deterministically and keeps yuebao non-negative', () => {
    const rng = createSeededRng(42);
    let market = createInitialMarketState();
    for (let i = 0; i < 12; i++) {
      market = advanceFundMarket(market, rng);
      expect(market.lastChangeRates.yuebao).toBeGreaterThan(0);
      expect(market.navs.yuebao).toBeGreaterThan(1);
      expect(market.navs.short_bond).toBeGreaterThan(0.5);
      expect(market.navs.hs300).toBeGreaterThan(0.2);
    }
    expect(market.navHistory.yuebao.length).toBe(13);
  });

  it('executes AIP auto-invest when cash is sufficient and skips gracefully when insufficient', () => {
    const market = createInitialMarketState();
    const holdings = createInitialHoldings();
    holdings.short_bond.aipAmountPerTurn = 3000;
    holdings.hs300.aipAmountPerTurn = 5000;

    const run1 = executeAipInvestments({ holdings, market, cash: 4000, turn: 2 });
    expect(run1.results.length).toBe(2);
    expect(run1.results[0].executed).toBe(true);
    expect(run1.results[1].executed).toBe(false);
    expect(run1.cash).toBe(1000);
    expect(run1.anyExecuted).toBe(true);
  });
});
