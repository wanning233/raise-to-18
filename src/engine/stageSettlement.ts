import { FUND_ORDER } from '../data/funds';
import { getScaledStageTarget, STAGES } from '../data/stages';
import type {
  CityTierId,
  FundHolding,
  FundId,
  FundMarketState,
  StageProgress,
} from '../types/game';
import { roundMoney } from '../utils/format';
import { getHoldingMetrics, sellFundForTargetProceeds } from './fundMarket';

export function createInitialStageProgress(cityTier: CityTierId): StageProgress[] {
  return STAGES.map((stage, index) => ({
    stageId: stage.id,
    targetAmount: getScaledStageTarget(stage, cityTier),
    reservedAmount: 0,
    status: index === 0 ? 'active' : 'upcoming',
    earlyLockedBonus: false,
  }));
}

export function getTotalStageReserve(stages: StageProgress[]): number {
  return roundMoney(stages.reduce((sum, s) => sum + s.reservedAmount, 0));
}

export function depositToActiveStage(params: {
  stages: StageProgress[];
  turn: number;
  amount: number;
  cash: number;
}): {
  ok: boolean;
  error?: string;
  stages: StageProgress[];
  cash: number;
  deposited: number;
} {
  const { stages, turn } = params;
  const amount = roundMoney(params.amount);
  const cash = roundMoney(params.cash);
  const activeIdx = stages.findIndex((s) => s.status === 'active');

  if (activeIdx === -1) {
    return { ok: false, error: '当前没有进行中的阶段存钱目标。', stages, cash, deposited: 0 };
  }
  if (!Number.isFinite(amount) || amount < 100) {
    return { ok: false, error: '单次存入阶段备付金额需不少于 ¥100。', stages, cash, deposited: 0 };
  }
  if (amount > cash + 0.001) {
    return { ok: false, error: '可用活期现金不足，无法存入该金额。', stages, cash, deposited: 0 };
  }

  const nextStages = stages.map((s) => ({ ...s }));
  const targetStage = nextStages[activeIdx];
  const stageDef = STAGES[activeIdx];

  targetStage.reservedAmount = roundMoney(targetStage.reservedAmount + amount);
  if (targetStage.reservedAmount >= targetStage.targetAmount && turn < stageDef.endTurn) {
    targetStage.earlyLockedBonus = true;
  }

  return {
    ok: true,
    stages: nextStages,
    cash: roundMoney(cash - amount),
    deposited: amount,
  };
}

export function accrueStageReserveYield(
  stages: StageProgress[],
  yuebaoReturnRate: number,
): {
  stages: StageProgress[];
  yieldEarned: number;
} {
  let yieldEarned = 0;
  const nextStages = stages.map((s) => {
    if (s.status !== 'active' || s.reservedAmount <= 0 || yuebaoReturnRate <= 0) {
      return { ...s };
    }
    const gain = roundMoney(s.reservedAmount * yuebaoReturnRate);
    yieldEarned = roundMoney(yieldEarned + gain);
    return {
      ...s,
      reservedAmount: roundMoney(s.reservedAmount + gain),
    };
  });
  return { stages: nextStages, yieldEarned };
}

export interface StageSettlementOutcome {
  stages: StageProgress[];
  cash: number;
  debt: number;
  holdings: Record<FundId, FundHolding>;
  stageName: string;
  targetAmount: number;
  paidFromReserve: number;
  paidFromCash: number;
  paidFromForcedFunds: number;
  forcedFundFees: number;
  shortfallDebt: number;
  surplusReturned: number;
  achieved: boolean;
  earlyBonus: boolean;
}

export function settleStageDeadline(params: {
  stages: StageProgress[];
  stageIndex: number;
  turn: number;
  cash: number;
  debt: number;
  holdings: Record<FundId, FundHolding>;
  market: FundMarketState;
}): StageSettlementOutcome {
  const { stageIndex, turn, market } = params;
  const nextStages = params.stages.map((s) => ({ ...s }));
  const stage = nextStages[stageIndex];
  const stageDef = STAGES[stageIndex];

  let cash = roundMoney(params.cash);
  let debt = roundMoney(params.debt);
  let holdings = params.holdings;

  const target = stage.targetAmount;
  let remaining = target;

  // 1. Pay from stage Yu'e Bao reserve (0% fee); return any surplus back to cash
  let paidFromReserve = 0;
  let surplusReturned = 0;
  if (stage.reservedAmount >= remaining) {
    paidFromReserve = remaining;
    surplusReturned = roundMoney(stage.reservedAmount - remaining);
    cash = roundMoney(cash + surplusReturned);
    remaining = 0;
  } else {
    paidFromReserve = stage.reservedAmount;
    remaining = roundMoney(remaining - stage.reservedAmount);
  }
  stage.reservedAmount = 0;

  // 2. Pay from available cash
  let paidFromCash = 0;
  if (remaining > 0 && cash > 0) {
    const take = Math.min(cash, remaining);
    paidFromCash = roundMoney(take);
    cash = roundMoney(cash - paidFromCash);
    remaining = roundMoney(remaining - paidFromCash);
  }

  // 3. Force-redeem funds in low-risk-first order: yuebao -> short_bond -> hs300
  let paidFromForcedFunds = 0;
  let forcedFundFees = 0;
  if (remaining > 0) {
    for (const fundId of FUND_ORDER) {
      if (remaining <= 0.005) break;
      const metrics = getHoldingMetrics(holdings[fundId], market.navs[fundId]);
      if (metrics.shares <= 0) continue;

      const sellRes = sellFundForTargetProceeds({
        holdings,
        market,
        fundId,
        targetCashNeeded: remaining,
        cash,
        turn,
      });
      if (sellRes.ok && sellRes.proceeds > 0) {
        holdings = sellRes.holdings;
        cash = sellRes.cash;
        forcedFundFees = roundMoney(forcedFundFees + sellRes.fee);

        const applyFromSale = roundMoney(Math.min(cash, remaining));
        paidFromForcedFunds = roundMoney(paidFromForcedFunds + applyFromSale);
        cash = roundMoney(cash - applyFromSale);
        remaining = roundMoney(remaining - applyFromSale);
      }
    }
  }

  // 4. Any remaining shortfall becomes 10.8% APR consumer loan debt
  const shortfallDebt = remaining > 0.01 ? roundMoney(remaining) : 0;
  if (shortfallDebt > 0) {
    debt = roundMoney(debt + shortfallDebt);
  }

  const achieved = shortfallDebt === 0;
  stage.status = achieved ? 'completed' : 'defaulted';
  stage.settledTurn = turn;
  stage.paidFromReserve = paidFromReserve;
  stage.paidFromCash = paidFromCash;
  stage.paidFromForcedFunds = paidFromForcedFunds;
  stage.shortfallDebt = shortfallDebt;

  // Activate next stage if exists
  if (stageIndex + 1 < nextStages.length) {
    nextStages[stageIndex + 1].status = 'active';
  }

  return {
    stages: nextStages,
    cash,
    debt,
    holdings,
    stageName: stageDef.name,
    targetAmount: target,
    paidFromReserve,
    paidFromCash,
    paidFromForcedFunds,
    forcedFundFees,
    shortfallDebt,
    surplusReturned,
    achieved,
    earlyBonus: achieved && stage.earlyLockedBonus,
  };
}
