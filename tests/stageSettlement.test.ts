import { describe, expect, it } from 'vitest';
import { createInitialHoldings, createInitialMarketState, buyFund } from '../src/engine/fundMarket';
import {
  accrueStageReserveYield,
  createInitialStageProgress,
  depositToActiveStage,
  settleStageDeadline,
} from '../src/engine/stageSettlement';

describe('stageSettlement engine', () => {
  it('initializes all 6 stages with city-scaled targets and first stage active', () => {
    const stages = createInitialStageProgress('new_tier1');
    expect(stages.length).toBe(6);
    expect(stages[0].stageId).toBe('pregnancy');
    expect(stages[0].status).toBe('active');
    expect(stages[0].targetAmount).toBe(32000);
    expect(stages[1].status).toBe('upcoming');
    expect(stages[5].targetAmount).toBe(138000);
  });

  it('deposits cash into active stage reserve and marks earlyLockedBonus when filled before deadline', () => {
    const stages = createInitialStageProgress('new_tier1');
    // Pregnancy deadline is turn 2; filling on turn 1 triggers earlyLockedBonus
    const res = depositToActiveStage({
      stages,
      turn: 1,
      amount: 32000,
      cash: 50000,
    });
    expect(res.ok).toBe(true);
    expect(res.cash).toBe(18000);
    expect(res.stages[0].reservedAmount).toBe(32000);
    expect(res.stages[0].earlyLockedBonus).toBe(true);
  });

  it('accrues Yu-e-Bao money market yield on active stage reserve', () => {
    let stages = createInitialStageProgress('new_tier1');
    stages[0].reservedAmount = 20000;
    const accrued = accrueStageReserveYield(stages, 0.008);
    expect(accrued.yieldEarned).toBe(160);
    expect(accrued.stages[0].reservedAmount).toBe(20160);
  });

  it('settles stage bill from reserve, returns surplus to cash, and activates next stage', () => {
    const stages = createInitialStageProgress('new_tier1');
    stages[0].reservedAmount = 33000; // 1000 surplus over 32000 target
    const market = createInitialMarketState();
    const holdings = createInitialHoldings();

    const settled = settleStageDeadline({
      stages,
      stageIndex: 0,
      turn: 2,
      cash: 5000,
      debt: 0,
      holdings,
      market,
    });
    expect(settled.achieved).toBe(true);
    expect(settled.surplusReturned).toBe(1000);
    expect(settled.cash).toBe(6000);
    expect(settled.debt).toBe(0);
    expect(settled.stages[0].status).toBe('completed');
    expect(settled.stages[1].status).toBe('active');
  });

  it('liquidates funds in low-risk order (yuebao -> short_bond -> hs300) before taking debt', () => {
    const stages = createInitialStageProgress('new_tier1');
    stages[0].reservedAmount = 10000; // need 22000 more
    const market = createInitialMarketState();
    let holdings = createInitialHoldings();
    let cash = 30000;

    // Put 10000 into yuebao, 10000 into short_bond, 10000 into hs300
    const b1 = buyFund({ holdings, market, fundId: 'yuebao', amount: 10000, cash, turn: 1 });
    holdings = b1.holdings;
    cash = b1.cash;
    const b2 = buyFund({ holdings, market, fundId: 'short_bond', amount: 10000, cash, turn: 1 });
    holdings = b2.holdings;
    cash = b2.cash;
    const b3 = buyFund({ holdings, market, fundId: 'hs300', amount: 10000, cash, turn: 1 });
    holdings = b3.holdings;
    cash = b3.cash;

    // Cash is now 0, need 22000 at turn 2:
    // Should sell all yuebao (10000, 0 fee), all short_bond (10000, 0 fee at turn 2 since held 1 turn),
    // and only a slice of hs300 (~2000)!
    const settled = settleStageDeadline({
      stages,
      stageIndex: 0,
      turn: 2,
      cash: 0,
      debt: 0,
      holdings,
      market,
    });

    expect(settled.achieved).toBe(true);
    expect(settled.shortfallDebt).toBe(0);
    expect(settled.holdings.yuebao.lots.length).toBe(0);
    expect(settled.holdings.short_bond.lots.length).toBe(0);
    expect(settled.holdings.hs300.lots.length).toBeGreaterThan(0);
  });

  it('creates consumer loan debt and marks stage defaulted when all liquidity is exhausted', () => {
    const stages = createInitialStageProgress('new_tier1');
    stages[0].reservedAmount = 5000;
    const market = createInitialMarketState();
    const holdings = createInitialHoldings();

    const settled = settleStageDeadline({
      stages,
      stageIndex: 0,
      turn: 2,
      cash: 7000,
      debt: 0,
      holdings,
      market,
    });

    expect(settled.achieved).toBe(false);
    expect(settled.shortfallDebt).toBe(20000);
    expect(settled.debt).toBe(20000);
    expect(settled.cash).toBe(0);
    expect(settled.stages[0].status).toBe('defaulted');
  });
});
