import { CITIES } from '../data/cities';
import { LIFE_EVENTS } from '../data/events';
import { MARKET_REGIMES } from '../data/funds';
import {
  getScaledRoutineChildCost,
  getStageForTurn,
  SIDE_MILESTONES,
  TOTAL_TURNS,
} from '../data/stages';
import { TASK_TEMPLATES } from '../data/tasks';
import type {
  ActionResult,
  ActiveTask,
  DiaryEntry,
  EndingResult,
  FundId,
  GameConfig,
  GameState,
  PendingEvent,
  TaskCategory,
  TaskTemplate,
  TurnSnapshot,
  TurnSummary,
} from '../types/game';
import { clamp, formatTurnAge, roundMoney, roundToHundred } from '../utils/format';
import {
  advanceFundMarket,
  buyFund,
  createInitialHoldings,
  createInitialMarketState,
  executeAipInvestments,
  getHoldingMetrics,
  getTotalFundMarketValue,
  getTotalFundPnL,
  sellFundByFraction,
} from './fundMarket';
import { defaultRng, type Rng } from './rng';
import {
  accrueStageReserveYield,
  createInitialStageProgress,
  depositToActiveStage,
  getTotalStageReserve,
  settleStageDeadline,
} from './stageSettlement';

export const SAVE_SCHEMA_VERSION = 1;
export const DEBT_HALF_YEAR_RATE = 0.054; // 10.8% APR

export function computeNetWorth(state: GameState): number {
  const fundValue = getTotalFundMarketValue(state.holdings, state.market);
  const reserve = getTotalStageReserve(state.stages);
  return roundMoney(state.cash + reserve + fundValue - state.debt);
}

export function computeHalfYearSalary(config: GameConfig, salaryMultiplier: number): number {
  return roundMoney(config.monthlyIncome * 6 * salaryMultiplier);
}

export function computeHalfYearHouseholdCost(config: GameConfig): number {
  return roundMoney(config.monthlyHouseholdCost * 6);
}

function makeSnapshot(state: GameState, turnOverride?: number): TurnSnapshot {
  const turn = turnOverride ?? state.turn;
  const fundMarketValue = getTotalFundMarketValue(state.holdings, state.market);
  const stageReserve = getTotalStageReserve(state.stages);
  const netWorth = roundMoney(state.cash + stageReserve + fundMarketValue - state.debt);
  return {
    turn,
    ageLabel: formatTurnAge(turn),
    cash: roundMoney(state.cash),
    stageReserve,
    fundMarketValue,
    debt: roundMoney(state.debt),
    netWorth,
    growth: state.growth,
    happiness: state.happiness,
    energy: state.energy,
  };
}

function scaleAmount(
  base: number,
  config: GameConfig,
  scaleWithCityCost?: boolean,
  scaleWithIncome?: boolean,
): number {
  if (base === 0) return 0;
  const city = CITIES[config.cityTier];
  if (scaleWithIncome) {
    const incomeScale = Math.max(0.5, config.monthlyIncome / 16000);
    return roundToHundred(base * incomeScale);
  }
  if (scaleWithCityCost) {
    return roundToHundred(base * city.costMultiplier);
  }
  return base;
}

function instantiateTask(template: TaskTemplate, config: GameConfig): ActiveTask {
  return {
    templateId: template.id,
    title: template.title,
    description: template.description,
    category: template.category,
    energyCost: template.energyCost,
    cashDelta: scaleAmount(
      template.baseCashDelta,
      config,
      template.scaleWithCityCost,
      template.scaleWithIncome,
    ),
    expenseDiscountRate: template.expenseDiscountRate ?? 0,
    permanentSalaryBoostRate: template.permanentSalaryBoostRate ?? 0,
    growthDelta: template.growthDelta,
    happinessDelta: template.happinessDelta,
    completed: false,
    badgeText: template.badgeText,
  };
}

function pickRandomSubset<T>(items: T[], count: number, rng: Rng): T[] {
  const pool = [...items];
  const picked: T[] = [];
  while (pool.length > 0 && picked.length < count) {
    const idx = Math.floor(rng.next() * pool.length);
    picked.push(pool.splice(idx, 1)[0]);
  }
  return picked;
}

export function generateTurnTasks(
  turn: number,
  config: GameConfig,
  usedOneTimeTaskIds: string[],
  rng: Rng = defaultRng,
): ActiveTask[] {
  const stage = getStageForTurn(turn);
  const eligible = TASK_TEMPLATES.filter((t) => {
    if (!t.repeatableAcrossGame && usedOneTimeTaskIds.includes(t.id)) return false;
    return t.stages.length === 0 || t.stages.includes(stage.id);
  });

  const byCat = (cat: TaskCategory) => eligible.filter((t) => t.category === cat);
  const earnPicked = pickRandomSubset(byCat('earn'), 1, rng);
  const savePicked = pickRandomSubset(byCat('save'), 1, rng);
  const restCandidates = byCat('parenting').filter((t) => t.energyCost < 0);
  const childCandidates = byCat('parenting').filter((t) => t.energyCost >= 0);
  const childPicked = pickRandomSubset(childCandidates, 1, rng);
  const restPicked = pickRandomSubset(restCandidates, 1, rng);

  return [...earnPicked, ...savePicked, ...childPicked, ...restPicked].map((t) =>
    instantiateTask(t, config),
  );
}

export function createGameState(config: GameConfig, rng: Rng = defaultRng): GameState {
  const sanitizedConfig: GameConfig = {
    childName: config.childName.trim() || '小核桃',
    cityTier: config.cityTier,
    familyPreset: config.familyPreset,
    initialCash: roundMoney(clamp(config.initialCash, 0, 5000000)),
    monthlyIncome: roundMoney(clamp(config.monthlyIncome, 4000, 300000)),
    monthlyHouseholdCost: roundMoney(clamp(config.monthlyHouseholdCost, 1500, 200000)),
    baseEnergyRecovery: Math.round(clamp(config.baseEnergyRecovery, 45, 75)),
    annualSalaryGrowthRate: clamp(config.annualSalaryGrowthRate, 0, 0.1),
  };

  const market = createInitialMarketState();
  const holdings = createInitialHoldings();
  const stages = createInitialStageProgress(sanitizedConfig.cityTier);
  const activeTasks = generateTurnTasks(1, sanitizedConfig, [], rng);

  const baseState: GameState = {
    version: SAVE_SCHEMA_VERSION,
    saveId: `save_${Date.now()}_${Math.floor(rng.next() * 100000)}`,
    updatedAt: Date.now(),
    config: sanitizedConfig,
    turn: 1,
    status: 'playing',
    cash: sanitizedConfig.initialCash,
    debt: 0,
    energy: sanitizedConfig.baseEnergyRecovery,
    growth: 55,
    happiness: 65,
    salaryMultiplier: 1.0,
    currentTurnExpenseDiscount: 0,
    consecutiveInsolventTurns: 0,
    burnoutCount: 0,
    everHadDebtBeforeAge6: false,
    aipSuccessStreak: 0,
    usedOneTimeTaskIds: [],
    seenEventIds: [],
    activeTasks,
    stages,
    sideMilestones: SIDE_MILESTONES.map((m) => ({ id: m.id, completed: false })),
    market,
    holdings,
    expenses: {
      stageGoalsPaid: 0,
      routineChildPaid: 0,
      eventChildPaid: 0,
      householdPaid: 0,
      debtInterestPaid: 0,
      burnoutMedicalPaid: 0,
    },
    history: [],
    diary: [
      {
        turn: 1,
        ageLabel: '孕早期',
        title: `迎接「${sanitizedConfig.childName}」的新旅程开始`,
        detail: `安家${CITIES[sanitizedConfig.cityTier].name}，带着 ¥${Math.round(
          sanitizedConfig.initialCash,
        ).toLocaleString('zh-CN')} 初始存款，开启 18 年养育与存钱挑战。`,
        kind: 'stage',
      },
    ],
    lastTurnSummary: null,
    ending: null,
  };

  baseState.history = [makeSnapshot(baseState, 0)];
  return baseState;
}

export function executeTaskAction(state: GameState, templateId: string): ActionResult {
  if (state.status !== 'playing') {
    return { ok: false, state, error: '当前对局已结束。' };
  }
  const idx = state.activeTasks.findIndex((t) => t.templateId === templateId);
  if (idx === -1) {
    return { ok: false, state, error: '未找到该任务。' };
  }
  const task = state.activeTasks[idx];
  if (task.completed) {
    return { ok: false, state, error: '该任务本回合已完成，不可重复执行。' };
  }
  if (task.energyCost > 0 && state.energy < task.energyCost) {
    return {
      ok: false,
      state,
      error: `家长精力不足（需要 ${task.energyCost} 点，当前仅剩 ${state.energy} 点）。`,
    };
  }
  if (task.cashDelta < 0 && state.cash < Math.abs(task.cashDelta)) {
    return { ok: false, state, error: '可用活期现金不足，无法执行该投入任务。' };
  }

  const nextTasks = state.activeTasks.map((t, i) => (i === idx ? { ...t, completed: true } : t));
  const template = TASK_TEMPLATES.find((t) => t.id === templateId);
  const usedOneTimeTaskIds =
    template && !template.repeatableAcrossGame
      ? [...state.usedOneTimeTaskIds, templateId]
      : state.usedOneTimeTaskIds;

  const nextEnergy = clamp(state.energy - task.energyCost, 0, 100);
  const nextCash = roundMoney(state.cash + task.cashDelta);
  const nextGrowth = clamp(state.growth + task.growthDelta, 0, 100);
  const nextHappiness = clamp(state.happiness + task.happinessDelta, 0, 100);
  const nextDiscount = clamp(state.currentTurnExpenseDiscount + task.expenseDiscountRate, 0, 0.35);
  const nextSalaryMult = Number(
    (state.salaryMultiplier * (1 + task.permanentSalaryBoostRate)).toFixed(4),
  );

  const nextExpenses = { ...state.expenses };
  if (task.category === 'parenting' && task.cashDelta < 0) {
    nextExpenses.eventChildPaid = roundMoney(nextExpenses.eventChildPaid + Math.abs(task.cashDelta));
  }

  return {
    ok: true,
    state: {
      ...state,
      updatedAt: Date.now(),
      cash: nextCash,
      energy: nextEnergy,
      growth: nextGrowth,
      happiness: nextHappiness,
      salaryMultiplier: nextSalaryMult,
      currentTurnExpenseDiscount: nextDiscount,
      usedOneTimeTaskIds,
      activeTasks: nextTasks,
      expenses: nextExpenses,
    },
    message: `已完成任务「${task.title}」`,
  };
}

export function depositToStageAction(state: GameState, amount: number): ActionResult {
  if (state.status !== 'playing') {
    return { ok: false, state, error: '当前对局已结束。' };
  }
  const res = depositToActiveStage({
    stages: state.stages,
    turn: state.turn,
    amount,
    cash: state.cash,
  });
  if (!res.ok) {
    return { ok: false, state, error: res.error };
  }
  return {
    ok: true,
    state: {
      ...state,
      updatedAt: Date.now(),
      cash: res.cash,
      stages: res.stages,
    },
    message: `已向本阶段目标存入 ¥${Math.round(res.deposited).toLocaleString('zh-CN')}（自动享余额宝收益）`,
  };
}

export function repayDebtAction(state: GameState, amount: number): ActionResult {
  if (state.status !== 'playing') {
    return { ok: false, state, error: '当前对局已结束。' };
  }
  if (state.debt <= 0) {
    return { ok: false, state, error: '当前没有消费贷负债。' };
  }
  const pay = roundMoney(Math.min(amount, state.debt, state.cash));
  if (pay <= 0) {
    return { ok: false, state, error: '可用活期现金不足，无法还款。' };
  }
  return {
    ok: true,
    state: {
      ...state,
      updatedAt: Date.now(),
      cash: roundMoney(state.cash - pay),
      debt: roundMoney(state.debt - pay),
    },
    message: `已偿还消费贷 ¥${Math.round(pay).toLocaleString('zh-CN')}`,
  };
}

export function buyFundAction(state: GameState, fundId: FundId, amount: number): ActionResult {
  if (state.status !== 'playing') {
    return { ok: false, state, error: '当前对局已结束。' };
  }
  const res = buyFund({
    holdings: state.holdings,
    market: state.market,
    fundId,
    amount,
    cash: state.cash,
    turn: state.turn,
  });
  if (!res.ok) {
    return { ok: false, state, error: res.error };
  }
  return {
    ok: true,
    state: {
      ...state,
      updatedAt: Date.now(),
      cash: res.cash,
      holdings: res.holdings,
    },
    message: `申购成功（扣除申购费 ¥${res.fee.toFixed(2)}）`,
  };
}

export function sellFundAction(state: GameState, fundId: FundId, fraction: number): ActionResult {
  if (state.status !== 'playing') {
    return { ok: false, state, error: '当前对局已结束。' };
  }
  const res = sellFundByFraction({
    holdings: state.holdings,
    market: state.market,
    fundId,
    fraction,
    cash: state.cash,
    turn: state.turn,
  });
  if (!res.ok) {
    return { ok: false, state, error: res.error };
  }
  return {
    ok: true,
    state: {
      ...state,
      updatedAt: Date.now(),
      cash: res.cash,
      holdings: res.holdings,
    },
    message: `赎回到账 ¥${res.proceeds.toFixed(2)}（赎回费 ¥${res.fee.toFixed(2)}）`,
  };
}

export function setFundAipAction(
  state: GameState,
  fundId: FundId,
  aipAmountPerTurn: number,
): ActionResult {
  if (state.status !== 'playing') {
    return { ok: false, state, error: '当前对局已结束。' };
  }
  const safeAmount = roundMoney(Math.max(0, aipAmountPerTurn));
  const nextHoldings = {
    ...state.holdings,
    [fundId]: {
      ...state.holdings[fundId],
      aipAmountPerTurn: safeAmount,
    },
  };
  return {
    ok: true,
    state: {
      ...state,
      updatedAt: Date.now(),
      holdings: nextHoldings,
    },
    message: safeAmount > 0 ? `已开启每半年自动定投 ¥${safeAmount}` : '已关闭该基金自动定投',
  };
}

export function pickTurnEvent(state: GameState, rng: Rng = defaultRng): PendingEvent {
  const stage = getStageForTurn(state.turn);
  const stageMatched = LIFE_EVENTS.filter(
    (e) => (e.stages.length === 0 || e.stages.includes(stage.id)) && !state.seenEventIds.includes(e.id),
  );
  const fallbackMatched = LIFE_EVENTS.filter(
    (e) => e.stages.length === 0 || e.stages.includes(stage.id),
  );
  const pool = stageMatched.length > 0 ? stageMatched : fallbackMatched;
  const chosenDef = pool[Math.floor(rng.next() * pool.length)];

  return {
    eventId: chosenDef.id,
    title: chosenDef.title,
    description: chosenDef.description,
    tag: chosenDef.tag,
    choices: chosenDef.choices.map((c) => ({
      choiceId: c.id,
      label: c.label,
      cashDelta: scaleAmount(c.baseCashDelta, state.config, c.scaleWithCityCost, c.scaleWithIncome),
      energyDelta: c.energyDelta,
      growthDelta: c.growthDelta,
      happinessDelta: c.happinessDelta,
      permanentSalaryBoostRate: c.permanentSalaryBoostRate ?? 0,
      resultNote: c.resultNote,
    })),
  };
}

function evaluateCompletedEnding(state: GameState): EndingResult {
  const completedStagesCount = state.stages.filter((s) => s.status === 'completed').length;
  const finalNetWorth = computeNetWorth(state);
  const totalFundPnL = getTotalFundPnL(state.holdings, state.market);
  const totalChildSpending = roundMoney(
    state.expenses.stageGoalsPaid + state.expenses.routineChildPaid + state.expenses.eventChildPaid,
  );
  const cityCost = CITIES[state.config.cityTier].costMultiplier;

  let title = '平凡踏实的十八年';
  let subtitle = '一步一个脚印，平稳把孩子培养成人';
  let summary = `在 ${CITIES[state.config.cityTier].name} 走过 18 年风雨，你们稳住了收支大盘，顺利把「${state.config.childName}」送进人生新阶段。`;
  let grade: EndingResult['grade'] = 'B';

  if (
    completedStagesCount === 6 &&
    state.growth >= 80 &&
    state.happiness >= 80 &&
    finalNetWorth >= 200000 * cityCost
  ) {
    title = '松弛感精英家庭';
    subtitle = '财务从容、亲子温暖、成长拉满的教科书级养育';
    summary = `6 大阶段存钱目标全部按期达成，资产稳健增长，孩子既保有高成长力又拥有满满的安全感与幸福度。`;
    grade = 'S';
  } else if (totalFundPnL >= 100000 && finalNetWorth >= 400000 * cityCost && completedStagesCount >= 5) {
    title = '长期主义财务自由家';
    subtitle = '善用资产配置与定投复利，从容覆盖 18 年养育账单';
    summary = `你们不仅稳稳托举了孩子的成长，更用理性理财和基金复利为家庭攒下了丰厚底气。`;
    grade = 'S';
  } else if (state.growth >= 82 && (state.happiness < 58 || state.burnoutCount >= 4)) {
    title = '鸡娃内卷突围者';
    subtitle = '孩子履历耀眼，但一路走来全家绷得太紧';
    summary = `在教育与技能投入上毫不手软，孩子成长值极高，但高强度透支也留下了值得反思的疲惫。`;
    grade = 'A';
  } else if (state.happiness >= 82 && completedStagesCount >= 5) {
    title = '温暖陪伴守望者';
    subtitle = '钱够花、心不慌，把最好的童年留给了孩子';
    summary = `没有盲目内卷，用克制的预算和高质量陪伴让「${state.config.childName}」在爱与松弛中长大。`;
    grade = 'A';
  } else if (completedStagesCount <= 4 || state.debt > 0 || finalNetWorth < 50000) {
    title = '惊险上岸幸存者';
    subtitle = '几度现金流告警，但凭韧性扛完了 18 年';
    summary = `经历过账单缺口或负债拉扯，虽然走得惊心动魄，但你们始终没有放弃，成功将孩子拉扯至 18 岁。`;
    grade = 'C';
  }

  return {
    type: 'completed',
    title,
    subtitle,
    summary,
    grade,
    completedStagesCount,
    totalChildSpending,
    finalNetWorth,
    totalFundPnL,
  };
}

export function resolveTurnAction(
  state: GameState,
  event: PendingEvent,
  choiceId: string,
  rng: Rng = defaultRng,
): ActionResult {
  if (state.status !== 'playing') {
    return { ok: false, state, error: '当前对局已结束。' };
  }
  const choice = event.choices.find((c) => c.choiceId === choiceId) ?? event.choices[0];

  const turn = state.turn;
  const ageLabel = formatTurnAge(turn);
  const currentStageDef = getStageForTurn(turn);
  const stageIdx = currentStageDef.index;
  const city = CITIES[state.config.cityTier];

  let cash = roundMoney(state.cash);
  let debt = roundMoney(state.debt);
  let energy = state.energy;
  let growth = state.growth;
  let happiness = state.happiness;
  let salaryMultiplier = state.salaryMultiplier;
  let stages = state.stages.map((s) => ({ ...s }));
  let holdings = state.holdings;
  let expenses = { ...state.expenses };
  const diary: DiaryEntry[] = [...state.diary];

  // 1. Apply chosen event outcome
  cash = roundMoney(cash + choice.cashDelta);
  energy = clamp(energy + choice.energyDelta, 0, 100);
  growth = clamp(growth + choice.growthDelta, 0, 100);
  happiness = clamp(happiness + choice.happinessDelta, 0, 100);
  if (choice.permanentSalaryBoostRate > 0) {
    salaryMultiplier = Number((salaryMultiplier * (1 + choice.permanentSalaryBoostRate)).toFixed(4));
  }
  if (choice.cashDelta < 0 && (event.tag === '育儿' || event.tag === '健康' || event.tag === '教育')) {
    expenses.eventChildPaid = roundMoney(expenses.eventChildPaid + Math.abs(choice.cashDelta));
  }
  diary.unshift({
    turn,
    ageLabel,
    title: event.title,
    detail: `${choice.label}：${choice.resultNote}`,
    kind: 'event',
  });

  // 2. Half-year salary & routine household + child expenses
  const salaryEarned = computeHalfYearSalary(state.config, salaryMultiplier);
  const rawHousehold = computeHalfYearHouseholdCost(state.config);
  const rawChildRoutine = getScaledRoutineChildCost(currentStageDef, state.config.cityTier);
  const discountRate = state.currentTurnExpenseDiscount;
  const householdExpense = roundMoney(rawHousehold * (1 - discountRate));
  const routineChildExpense = roundMoney(rawChildRoutine * (1 - discountRate));
  const expenseDiscountSaved = roundMoney(
    rawHousehold + rawChildRoutine - (householdExpense + routineChildExpense),
  );

  // Debt interest (5.4% per half-year = 10.8% APR)
  const debtInterestCharged = debt > 0 ? roundMoney(debt * DEBT_HALF_YEAR_RATE) : 0;
  debt = roundMoney(debt + debtInterestCharged);

  cash = roundMoney(cash + salaryEarned - householdExpense - routineChildExpense);
  expenses.householdPaid = roundMoney(expenses.householdPaid + householdExpense);
  expenses.routineChildPaid = roundMoney(expenses.routineChildPaid + routineChildExpense);
  expenses.debtInterestPaid = roundMoney(expenses.debtInterestPaid + debtInterestCharged);

  // Burnout check (energy < 20 at end of turn)
  let burnoutTriggered = false;
  let burnoutPenaltyPaid = 0;
  let burnoutCount = state.burnoutCount;
  if (energy < 20) {
    burnoutTriggered = true;
    burnoutCount += 1;
    burnoutPenaltyPaid = roundToHundred(2500 * city.costMultiplier);
    cash = roundMoney(cash - burnoutPenaltyPaid);
    expenses.burnoutMedicalPaid = roundMoney(expenses.burnoutMedicalPaid + burnoutPenaltyPaid);
    happiness = clamp(happiness - 3, 0, 100);
    diary.unshift({
      turn,
      ageLabel,
      title: '家长过劳预警',
      detail: `精力透支至 ${energy} 点，产生体检调理与医疗支出 ¥${burnoutPenaltyPaid.toLocaleString('zh-CN')}，下回合精力恢复受影响。`,
      kind: 'warning',
    });
  }

  // If cash dipped negative from routine bills/event, convert negative cash directly to consumer loan debt
  if (cash < 0) {
    debt = roundMoney(debt + Math.abs(cash));
    cash = 0;
  }

  // 3. Advance fund market & accrue Yu'e Bao yield on active stage reserve
  const fundValueBefore = getTotalFundMarketValue(holdings, state.market);
  const nextMarket = advanceFundMarket(state.market, rng);
  const reserveYieldRes = accrueStageReserveYield(stages, nextMarket.lastChangeRates.yuebao);
  stages = reserveYieldRes.stages;
  const stageReserveYieldEarned = reserveYieldRes.yieldEarned;

  // 4. Settle stage deadline if this turn is endTurn of current stage
  let stageSettledSummary: TurnSummary['stageSettled'];
  if (turn === currentStageDef.endTurn) {
    const settled = settleStageDeadline({
      stages,
      stageIndex: stageIdx,
      turn,
      cash,
      debt,
      holdings,
      market: nextMarket,
    });
    stages = settled.stages;
    cash = settled.cash;
    debt = settled.debt;
    holdings = settled.holdings;
    expenses.stageGoalsPaid = roundMoney(expenses.stageGoalsPaid + settled.targetAmount);

    if (settled.achieved) {
      growth = clamp(growth + 5, 0, 100);
      happiness = clamp(happiness + 4 + (settled.earlyBonus ? 3 : 0), 0, 100);
      diary.unshift({
        turn,
        ageLabel,
        title: `阶段达成：${settled.stageName}`,
        detail: `成功核销真实阶段账单 ¥${settled.targetAmount.toLocaleString('zh-CN')}${
          settled.earlyBonus ? '（提前锁满备付，额外获得从容奖励！）' : '。'
        }`,
        kind: 'stage',
      });
    } else {
      growth = clamp(growth - 6, 0, 100);
      happiness = clamp(happiness - 6, 0, 100);
      diary.unshift({
        turn,
        ageLabel,
        title: `阶段缺口违约：${settled.stageName}`,
        detail: `流动资金不足，缺口 ¥${Math.round(settled.shortfallDebt).toLocaleString(
          'zh-CN',
        )} 已自动转为年化 10.8% 消费贷。`,
        kind: 'warning',
      });
    }

    stageSettledSummary = {
      stageName: settled.stageName,
      targetAmount: settled.targetAmount,
      paidFromReserve: settled.paidFromReserve,
      paidFromCash: settled.paidFromCash,
      paidFromForcedFunds: settled.paidFromForcedFunds,
      forcedFundFees: settled.forcedFundFees,
      shortfallDebt: settled.shortfallDebt,
      surplusReturned: settled.surplusReturned,
      achieved: settled.achieved,
      earlyBonus: settled.earlyBonus,
    };
  }

  // 5. Execute configured AIP auto-investments after bills & stage settlement
  const fundValueBeforeAip = getTotalFundMarketValue(holdings, nextMarket);
  const fundValueChange = roundMoney(fundValueBeforeAip - fundValueBefore);

  const aipRun = executeAipInvestments({
    holdings,
    market: nextMarket,
    cash,
    turn,
  });
  holdings = aipRun.holdings;
  cash = aipRun.cash;
  const aipSuccessStreak = aipRun.anyExecuted ? state.aipSuccessStreak + 1 : 0;

  // 6. Track early debt & check 4 side milestones
  const everHadDebtBeforeAge6 = state.everHadDebtBeforeAge6 || (turn <= 14 && debt > 0);
  const sideMilestones = state.sideMilestones.map((m) => ({ ...m }));
  const milestonesUnlocked: string[] = [];

  const unlockMilestone = (id: GameState['sideMilestones'][number]['id'], onReward: () => void) => {
    const item = sideMilestones.find((m) => m.id === id);
    if (item && !item.completed) {
      item.completed = true;
      item.completedTurn = turn;
      onReward();
      const def = SIDE_MILESTONES.find((d) => d.id === id);
      if (def) {
        milestonesUnlocked.push(def.title);
        diary.unshift({
          turn,
          ageLabel,
          title: `支线成就达成：${def.title}`,
          detail: `${def.description}（奖励：${def.rewardText}）`,
          kind: 'milestone',
        });
      }
    }
  };

  const yuebaoTotal =
    getHoldingMetrics(holdings.yuebao, nextMarket.navs.yuebao).marketValue +
    getTotalStageReserve(stages);
  if (cash + yuebaoTotal >= state.config.monthlyHouseholdCost * 6) {
    unlockMilestone('emergency_cushion', () => {
      energy = clamp(energy + 8, 0, 100);
      happiness = clamp(happiness + 4, 0, 100);
    });
  }
  if (expenses.stageGoalsPaid >= 100000) {
    unlockMilestone('hundred_k_saved', () => {
      growth = clamp(growth + 4, 0, 100);
    });
  }
  if (aipSuccessStreak >= 4) {
    unlockMilestone('aip_discipline', () => {
      happiness = clamp(happiness + 3, 0, 100);
    });
  }
  if (turn >= 14 && !everHadDebtBeforeAge6) {
    unlockMilestone('zero_debt_early', () => {
      growth = clamp(growth + 5, 0, 100);
      happiness = clamp(happiness + 5, 0, 100);
    });
  }

  // 7. Apply half-year natural salary growth & recover energy for next turn
  const halfYearGrowthRate = Math.pow(1 + state.config.annualSalaryGrowthRate, 0.5) - 1;
  salaryMultiplier = Number((salaryMultiplier * (1 + halfYearGrowthRate)).toFixed(4));

  const earlyEnergyBonus = stageSettledSummary?.earlyBonus ? 8 : 0;
  const burnoutEnergyPenalty = burnoutTriggered ? 8 : 0;
  const nextEnergy = clamp(
    state.config.baseEnergyRecovery + earlyEnergyBonus - burnoutEnergyPenalty,
    30,
    100,
  );

  // 8. Check bankruptcy or age-18 completion
  const nextTurn = turn + 1;
  const seenEventIds = [...state.seenEventIds, event.eventId];
  const provisionalState: GameState = {
    ...state,
    updatedAt: Date.now(),
    turn: nextTurn,
    cash,
    debt,
    energy: nextEnergy,
    growth,
    happiness,
    salaryMultiplier,
    currentTurnExpenseDiscount: 0,
    burnoutCount,
    everHadDebtBeforeAge6,
    aipSuccessStreak,
    seenEventIds,
    stages,
    sideMilestones,
    market: nextMarket,
    holdings,
    expenses,
    diary: diary.slice(0, 80),
  };

  const endingNetWorth = computeNetWorth(provisionalState);
  const insolvencyThreshold = -50000 * city.costMultiplier;
  const extremeDebtThreshold = 180000 * city.costMultiplier;
  const isInsolventThisTurn = endingNetWorth < insolvencyThreshold;
  const consecutiveInsolventTurns = isInsolventThisTurn ? state.consecutiveInsolventTurns + 1 : 0;
  provisionalState.consecutiveInsolventTurns = consecutiveInsolventTurns;

  const snapshot = makeSnapshot(provisionalState, turn);
  provisionalState.history = [...state.history, snapshot];

  const turnSummary: TurnSummary = {
    turn,
    ageLabel,
    salaryEarned,
    householdExpense,
    routineChildExpense,
    expenseDiscountSaved,
    debtInterestCharged,
    burnoutPenaltyPaid,
    stageReserveYieldEarned,
    stageSettled: stageSettledSummary,
    aipResults: aipRun.results,
    fundValueChange,
    marketRegimeLabel: MARKET_REGIMES[nextMarket.regime].label,
    marketHeadline: nextMarket.headline,
    eventSummary: {
      title: event.title,
      choiceLabel: choice.label,
      cashDelta: choice.cashDelta,
      resultNote: choice.resultNote,
    },
    milestonesUnlocked,
    burnoutTriggered,
    endingNetWorth,
  };
  provisionalState.lastTurnSummary = turnSummary;

  const totalChildSpending = roundMoney(
    expenses.stageGoalsPaid + expenses.routineChildPaid + expenses.eventChildPaid,
  );
  const totalFundPnL = getTotalFundPnL(holdings, nextMarket);
  const completedStagesCount = stages.filter((s) => s.status === 'completed').length;

  if (
    consecutiveInsolventTurns >= 2 ||
    (debt > extremeDebtThreshold && cash + getTotalFundMarketValue(holdings, nextMarket) < 1000)
  ) {
    provisionalState.status = 'ended';
    provisionalState.ending = {
      type: 'bankrupt',
      title: '家庭财务崩盘',
      subtitle: `止步于「${ageLabel}」，现金流与负债失控`,
      summary: `消费贷高息滚动叠加连续现金流赤字，家庭净资产跌穿安全底线。建议下局优先预留 6 个月应急金、善用省钱/考证任务并提前锁定阶段备付。`,
      grade: 'D',
      completedStagesCount,
      totalChildSpending,
      finalNetWorth: endingNetWorth,
      totalFundPnL,
      bankruptReason:
        debt > extremeDebtThreshold
          ? `消费贷负债突破 ¥${Math.round(extremeDebtThreshold).toLocaleString('zh-CN')} 且流动性枯竭`
          : `连续 2 个回合家庭净资产低于警戒线（${Math.round(insolvencyThreshold).toLocaleString('zh-CN')} 元）`,
    };
    provisionalState.activeTasks = [];
  } else if (turn >= TOTAL_TURNS) {
    provisionalState.status = 'ended';
    provisionalState.ending = evaluateCompletedEnding(provisionalState);
    provisionalState.activeTasks = [];
  } else {
    provisionalState.activeTasks = generateTurnTasks(
      nextTurn,
      provisionalState.config,
      provisionalState.usedOneTimeTaskIds,
      rng,
    );
  }

  return {
    ok: true,
    state: provisionalState,
  };
}
