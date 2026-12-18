import { describe, expect, it } from 'vitest';
import { buildPresetGameConfig } from '../src/data/cities';
import { calculateBaselineTotalChildCost, TOTAL_TURNS } from '../src/data/stages';
import { createSeededRng } from '../src/engine/rng';
import {
  buyFundAction,
  computeNetWorth,
  createGameState,
  depositToStageAction,
  executeTaskAction,
  exploreWorldAction,
  pickTurnEvent,
  repayDebtAction,
  rerollTasksAction,
  resolveTurnAction,
  setFundAipAction,
} from '../src/engine/turnEngine';

describe('turnEngine', () => {
  it('aligns 0-18 baseline child-raising costs with real China city benchmarks', () => {
    const newTier1 = calculateBaselineTotalChildCost('new_tier1');
    const tier1 = calculateBaselineTotalChildCost('tier1');
    const tier23 = calculateBaselineTotalChildCost('tier2_3');

    expect(newTier1.grandTotal).toBe(706000);
    expect(tier1.grandTotal).toBeGreaterThanOrEqual(1000000);
    expect(tier1.grandTotal).toBeLessThanOrEqual(1050000);
    expect(tier23.grandTotal).toBeGreaterThanOrEqual(530000);
    expect(tier23.grandTotal).toBeLessThanOrEqual(570000);
  });

  it('honors fully customizable family starting parameters', () => {
    const rng = createSeededRng(101);
    const state = createGameState(
      {
        childName: '汤圆',
        cityTier: 'tier1',
        familyPreset: 'custom',
        initialCash: 250000,
        monthlyIncome: 35000,
        monthlyHouseholdCost: 15000,
        baseEnergyRecovery: 64,
        annualSalaryGrowthRate: 0.05,
      },
      rng,
    );

    expect(state.config.childName).toBe('汤圆');
    expect(state.config.familyPreset).toBe('custom');
    expect(state.cash).toBe(250000);
    expect(state.config.monthlyIncome).toBe(35000);
    expect(state.energy).toBeGreaterThanOrEqual(64);
    expect(state.activeTasks.length).toBeGreaterThanOrEqual(5);
    expect(state.activeTasks.length).toBeLessThanOrEqual(6);
    expect(state.activeTasks.some((t) => t.category === 'wild')).toBe(true);
    expect(state.birthTrait.id).toBeTruthy();
    expect(state.currentFortune.id).toBeTruthy();
    expect(['common', 'rare', 'epic', 'legendary']).toContain(state.activeTasks[0].rarity);
  });

  it('supports free reroll, paid reroll, open-world exploration, and wild gamble cards', () => {
    const rng = createSeededRng(77);
    const config = buildPresetGameConfig('new_tier1', 'dual_income', '小满');
    let state = createGameState(config, rng);

    // 1. Free reroll should not cost energy
    const energyBefore = state.energy;
    const rr1 = rerollTasksAction(state, rng);
    expect(rr1.ok).toBe(true);
    state = rr1.state;
    expect(state.energy).toBe(energyBefore);
    expect(state.freeRerollsLeft).toBe(0);

    // 2. Second reroll costs 4 energy
    const rr2 = rerollTasksAction(state, rng);
    expect(rr2.ok).toBe(true);
    state = rr2.state;
    expect(state.energy).toBe(energyBefore - 4);

    // 3. Open-world exploration works up to 2 times per turn
    const exp1 = exploreWorldAction(state, rng);
    expect(exp1.ok).toBe(true);
    expect(exp1.exploration).toBeDefined();
    state = exp1.state;
    const exp2 = exploreWorldAction(state, rng);
    expect(exp2.ok).toBe(true);
    state = exp2.state;
    const exp3 = exploreWorldAction(state, rng);
    expect(exp3.ok).toBe(false);

    // 4. Executing a wild gamble card produces outcomeText and marks it completed
    const wildCard = state.activeTasks.find((t) => t.category === 'wild');
    expect(wildCard).toBeDefined();
    if (wildCard) {
      const execWild = executeTaskAction(state, wildCard.templateId, rng);
      expect(execWild.ok).toBe(true);
      const updatedWild = execWild.state.activeTasks.find(
        (t) => t.templateId === wildCard.templateId,
      );
      expect(updatedWild?.completed).toBe(true);
      expect(updatedWild?.outcomeText).toBeTruthy();
    }
  });

  it('executes tasks once per turn and rejects insufficient energy or duplicate runs', () => {
    const rng = createSeededRng(7);
    const config = buildPresetGameConfig('new_tier1', 'dual_income', '小核桃');
    let state = createGameState(config, rng);
    const firstTask = state.activeTasks[0];

    const res1 = executeTaskAction(state, firstTask.templateId);
    expect(res1.ok).toBe(true);
    state = res1.state;
    expect(state.activeTasks.find((t) => t.templateId === firstTask.templateId)?.completed).toBe(
      true,
    );

    const resDup = executeTaskAction(state, firstTask.templateId);
    expect(resDup.ok).toBe(false);
  });

  it('simulates a complete deterministic 38-turn run to age 18 with fund AIP and stage deposits', () => {
    const rng = createSeededRng(2026);
    const config = buildPresetGameConfig('new_tier1', 'dual_income', '乐乐');
    let state = createGameState(config, rng);

    // Enable modest AIP on short_bond
    const aipRes = setFundAipAction(state, 'short_bond', 2000);
    expect(aipRes.ok).toBe(true);
    state = aipRes.state;

    // Also buy a bit of hs300
    const buyRes = buyFundAction(state, 'hs300', 10000);
    expect(buyRes.ok).toBe(true);
    state = buyRes.state;

    let guard = 0;
    while (state.status === 'playing' && guard < TOTAL_TURNS + 2) {
      guard++;
      // Deposit part of spare cash into current stage goal
      const activeStage = state.stages.find((s) => s.status === 'active');
      if (activeStage && activeStage.reservedAmount < activeStage.targetAmount && state.cash > 15000) {
        const needed = activeStage.targetAmount - activeStage.reservedAmount;
        const toDeposit = Math.min(needed, state.cash - 10000);
        if (toDeposit >= 100) {
          state = depositToStageAction(state, toDeposit).state;
        }
      }

      // Do 1 affordable parenting/save task each turn if energy allows
      const task = state.activeTasks.find(
        (t) => !t.completed && t.energyCost <= state.energy - 20 && state.cash + t.cashDelta >= 5000,
      );
      if (task) {
        state = executeTaskAction(state, task.templateId).state;
      }

      const event = pickTurnEvent(state, rng);
      const chosen = event.choices[0];
      state = resolveTurnAction(state, event, chosen.choiceId, rng).state;
    }

    expect(state.status).toBe('ended');
    expect(state.ending).not.toBeNull();
    expect(state.ending?.type).toBe('completed');
    expect(state.turn).toBe(39);
    expect(state.history.length).toBe(39); // initial snapshot + 38 settled turns
    expect(state.ending?.completedStagesCount).toBeGreaterThanOrEqual(5);
  });

  it('triggers bankruptcy after 2 consecutive insolvent turns under severe deficit', () => {
    const rng = createSeededRng(99);
    let state = createGameState(
      {
        childName: '测试娃',
        cityTier: 'tier1',
        familyPreset: 'custom',
        initialCash: 0,
        monthlyIncome: 4000,
        monthlyHouseholdCost: 18000,
        baseEnergyRecovery: 60,
        annualSalaryGrowthRate: 0,
      },
      rng,
    );

    let turnsRun = 0;
    while (state.status === 'playing' && turnsRun < 10) {
      turnsRun++;
      const event = pickTurnEvent(state, rng);
      state = resolveTurnAction(state, event, event.choices[0].choiceId, rng).state;
    }

    expect(state.status).toBe('ended');
    expect(state.ending?.type).toBe('bankrupt');
    expect(computeNetWorth(state)).toBeLessThan(0);
  });

  it('repays debt properly without overpaying', () => {
    const rng = createSeededRng(5);
    const config = buildPresetGameConfig('new_tier1', 'dual_income', '米粒');
    let state = createGameState(config, rng);
    state = { ...state, debt: 5000, cash: 12000 };

    const repay = repayDebtAction(state, 8000);
    expect(repay.ok).toBe(true);
    expect(repay.state.debt).toBe(0);
    expect(repay.state.cash).toBe(7000);
  });
});
