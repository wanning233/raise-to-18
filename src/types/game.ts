export type CityTierId = 'tier1' | 'new_tier1' | 'tier2_3';

export type FamilyPresetId = 'dual_income' | 'high_earner' | 'young_start' | 'custom';

export type StageId =
  | 'pregnancy'
  | 'infant'
  | 'kindergarten'
  | 'primary'
  | 'middle'
  | 'high_college';

export type FundId = 'yuebao' | 'short_bond' | 'hs300';

export type MarketRegimeId = 'balanced' | 'equity_bull' | 'bond_bull' | 'correction';

export type TaskCategory = 'earn' | 'save' | 'parenting' | 'wild';

export type CardRarity = 'common' | 'rare' | 'epic' | 'legendary';

export type ChildTalentId = 'science' | 'art' | 'sport' | 'finance' | 'social';

export interface BirthTrait {
  id: string;
  emoji: string;
  name: string;
  description: string;
  startingTalent?: Partial<Record<ChildTalentId, number>>;
  startingGrowthBonus?: number;
  startingHappinessBonus?: number;
  childRoutineDiscountRate?: number; // e.g. 0.08 means 8% cheaper routine child cost
  luckyBonusRate?: number; // biases gamble/explore outcomes upward
  extraEnergyRecovery?: number;
}

export interface TurnFortune {
  id: string;
  emoji: string;
  name: string;
  description: string;
  tone: 'good' | 'wild' | 'challenge';
  earnMultiplier?: number; // scales earn cash & salary
  expenseMultiplier?: number; // scales routine household + child expenses
  energyCostDelta?: number; // e.g. -3 or +2 on positive-cost cards
  talentMultiplier?: number; // e.g. 2 for talent burst
  bonusHappinessOnTask?: number;
  bonusGrowthOnTask?: number;
  luckyBoost?: boolean; // boosts gamble odds
}

export interface GambleOutcome {
  weight: number;
  label: string;
  cashDelta: number;
  energyDelta?: number;
  growthDelta?: number;
  happinessDelta?: number;
  permanentSalaryBoostRate?: number;
  talentDelta?: Partial<Record<ChildTalentId, number>>;
}

export interface CityConfig {
  id: CityTierId;
  name: string;
  examples: string;
  costMultiplier: number;
  incomeMultiplier: number;
  difficultyLabel: string;
  description: string;
}

export interface FamilyPresetConfig {
  id: Exclude<FamilyPresetId, 'custom'>;
  name: string;
  tagline: string;
  baseInitialCash: number;
  baseMonthlyIncome: number;
  baseMonthlyHouseholdCost: number;
  baseEnergyRecovery: number;
  annualSalaryGrowthRate: number;
  careerRiskFactor: number; // multiplier on job risk events
}

export interface GameConfig {
  childName: string;
  cityTier: CityTierId;
  familyPreset: FamilyPresetId;
  initialCash: number;
  monthlyIncome: number;
  monthlyHouseholdCost: number;
  baseEnergyRecovery: number;
  annualSalaryGrowthRate: number;
}

export interface StageCostLineItem {
  id: string;
  label: string;
  baseAmount: number;
  note: string;
}

export interface StageDefinition {
  id: StageId;
  index: number;
  name: string;
  ageRangeLabel: string;
  startTurn: number;
  endTurn: number;
  baseTargetAmount: number;
  baseRoutineChildCostPerTurn: number;
  summary: string;
  lineItems: StageCostLineItem[];
}

export interface StageProgress {
  stageId: StageId;
  targetAmount: number;
  reservedAmount: number; // held in 000198 Yu'e Bao stage reserve sub-ledger
  status: 'upcoming' | 'active' | 'completed' | 'defaulted';
  earlyLockedBonus: boolean; // locked >= 100% at least 1 turn before deadline
  settledTurn?: number;
  paidFromReserve?: number;
  paidFromCash?: number;
  paidFromForcedFunds?: number;
  shortfallDebt?: number;
}

export type SideMilestoneId =
  | 'emergency_cushion'
  | 'hundred_k_saved'
  | 'aip_discipline'
  | 'zero_debt_early';

export interface SideMilestoneDefinition {
  id: SideMilestoneId;
  title: string;
  description: string;
  rewardText: string;
}

export interface SideMilestoneState {
  id: SideMilestoneId;
  completed: boolean;
  completedTurn?: number;
}

export interface FundDefinition {
  id: FundId;
  name: string;
  code: string;
  categoryLabel: string;
  riskLevel: 'R1' | 'R2' | 'R4';
  riskLabel: string;
  initialNav: number;
  buyFeeRate: number;
  annualFeeRate: number; // management + custody / sales service embedded in NAV
  description: string;
  redemptionFeeSchedule: Array<{
    maxTurnsHeldExclusive: number; // e.g. 1 means < 1 turn
    rate: number;
  }>;
  defaultRedemptionFeeRate: number;
}

export interface FundLot {
  id: string;
  purchasedTurn: number;
  shares: number;
  unitCost: number;
  netCost: number;
}

export interface FundHolding {
  fundId: FundId;
  lots: FundLot[];
  aipAmountPerTurn: number; // 0 means disabled
  realizedPnL: number;
  totalFeesPaid: number;
}

export interface FundMarketState {
  regime: MarketRegimeId;
  headline: string;
  navs: Record<FundId, number>;
  lastChangeRates: Record<FundId, number>;
  navHistory: Record<FundId, number[]>;
}

export interface TaskTemplate {
  id: string;
  title: string;
  description: string;
  category: TaskCategory;
  stages: StageId[]; // empty means available in all stages
  energyCost: number; // negative means restores energy
  baseCashDelta: number; // scaled by city/income where appropriate; positive earns, negative spends
  scaleWithCityCost?: boolean;
  scaleWithIncome?: boolean;
  expenseDiscountRate?: number; // reduces current turn's routine household + child costs
  permanentSalaryBoostRate?: number; // e.g. 0.06 permanently increases salary
  growthDelta: number;
  happinessDelta: number;
  talentDelta?: Partial<Record<ChildTalentId, number>>;
  gambleOutcomes?: GambleOutcome[];
  repeatableAcrossGame: boolean;
  badgeText?: string;
}

export interface ActiveTask {
  templateId: string;
  title: string;
  description: string;
  category: TaskCategory;
  rarity: CardRarity;
  energyCost: number;
  cashDelta: number;
  expenseDiscountRate: number;
  permanentSalaryBoostRate: number;
  growthDelta: number;
  happinessDelta: number;
  talentDelta?: Partial<Record<ChildTalentId, number>>;
  gambleOutcomes?: GambleOutcome[];
  completed: boolean;
  outcomeText?: string;
  badgeText?: string;
}

export interface EventChoice {
  id: string;
  label: string;
  description: string;
  baseCashDelta: number;
  scaleWithCityCost?: boolean;
  scaleWithIncome?: boolean;
  energyDelta: number;
  growthDelta: number;
  happinessDelta: number;
  permanentSalaryBoostRate?: number;
  talentDelta?: Partial<Record<ChildTalentId, number>>;
  resultNote: string;
}

export interface LifeEventDefinition {
  id: string;
  title: string;
  description: string;
  stages: StageId[]; // empty means any stage
  tag: '育儿' | '健康' | '教育' | '职场' | '家庭' | '奇遇';
  choices: EventChoice[];
}

export interface ResolvedEventChoice {
  choiceId: string;
  label: string;
  cashDelta: number;
  energyDelta: number;
  growthDelta: number;
  happinessDelta: number;
  permanentSalaryBoostRate: number;
  talentDelta?: Partial<Record<ChildTalentId, number>>;
  resultNote: string;
}

export interface ExplorationOutcome {
  id: string;
  emoji: string;
  title: string;
  story: string;
  cashDelta: number;
  energyDelta: number;
  growthDelta: number;
  happinessDelta: number;
  talentDelta?: Partial<Record<ChildTalentId, number>>;
}

export interface PendingEvent {
  eventId: string;
  title: string;
  description: string;
  tag: LifeEventDefinition['tag'];
  choices: ResolvedEventChoice[];
}

export interface DiaryEntry {
  turn: number;
  ageLabel: string;
  title: string;
  detail: string;
  kind: 'event' | 'milestone' | 'stage' | 'warning';
}

export interface TurnSnapshot {
  turn: number;
  ageLabel: string;
  cash: number;
  stageReserve: number;
  fundMarketValue: number;
  debt: number;
  netWorth: number;
  growth: number;
  happiness: number;
  energy: number;
}

export interface ExpenseTotals {
  stageGoalsPaid: number;
  routineChildPaid: number;
  eventChildPaid: number;
  householdPaid: number;
  debtInterestPaid: number;
  burnoutMedicalPaid: number;
}

export interface TurnSummary {
  turn: number;
  ageLabel: string;
  salaryEarned: number;
  householdExpense: number;
  routineChildExpense: number;
  expenseDiscountSaved: number;
  debtInterestCharged: number;
  burnoutPenaltyPaid: number;
  stageReserveYieldEarned: number;
  stageSettled?: {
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
  };
  aipResults: Array<{
    fundId: FundId;
    fundName: string;
    amount: number;
    executed: boolean;
    reason?: string;
  }>;
  fundValueChange: number;
  marketRegimeLabel: string;
  marketHeadline: string;
  eventSummary?: {
    title: string;
    choiceLabel: string;
    cashDelta: number;
    resultNote: string;
  };
  milestonesUnlocked: string[];
  burnoutTriggered: boolean;
  endingNetWorth: number;
}

export interface EndingResult {
  type: 'completed' | 'bankrupt';
  title: string;
  subtitle: string;
  summary: string;
  grade: 'S' | 'A' | 'B' | 'C' | 'D';
  completedStagesCount: number;
  totalChildSpending: number;
  finalNetWorth: number;
  totalFundPnL: number;
  bankruptReason?: string;
}

export interface GameState {
  version: number;
  saveId: string;
  updatedAt: number;
  config: GameConfig;
  turn: number; // 1..38 while playing, 39 after completing turn 38
  status: 'playing' | 'ended';
  cash: number;
  debt: number;
  energy: number;
  growth: number; // 0..100
  happiness: number; // 0..100
  talents: Record<ChildTalentId, number>; // 0..100 per open-world talent track
  birthTrait: BirthTrait;
  currentFortune: TurnFortune;
  freeRerollsLeft: number;
  explorationsThisTurn: number;
  salaryMultiplier: number; // starts at 1.0, grows over turns & tasks
  currentTurnExpenseDiscount: number; // capped at 0.35
  consecutiveInsolventTurns: number;
  burnoutCount: number;
  everHadDebtBeforeAge6: boolean;
  aipSuccessStreak: number;
  usedOneTimeTaskIds: string[];
  seenEventIds: string[];
  activeTasks: ActiveTask[];
  stages: StageProgress[];
  sideMilestones: SideMilestoneState[];
  market: FundMarketState;
  holdings: Record<FundId, FundHolding>;
  expenses: ExpenseTotals;
  history: TurnSnapshot[];
  diary: DiaryEntry[];
  lastTurnSummary: TurnSummary | null;
  ending: EndingResult | null;
}

export interface ActionResult<T = GameState> {
  ok: boolean;
  state: T;
  error?: string;
  message?: string;
}

export interface SaveSlotMeta {
  saveId: string;
  childName: string;
  cityName: string;
  ageLabel: string;
  turn: number;
  netWorth: number;
  status: GameState['status'];
  updatedAt: number;
}
