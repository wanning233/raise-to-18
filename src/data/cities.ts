import type { CityConfig, CityTierId, FamilyPresetConfig, GameConfig } from '../types/game';
import { roundToHundred } from '../utils/format';

export const CITIES: Record<CityTierId, CityConfig> = {
  tier1: {
    id: 'tier1',
    name: '一线城市',
    examples: '北京 · 上海 · 深圳 · 广州',
    costMultiplier: 1.45,
    incomeMultiplier: 1.38,
    difficultyLabel: '硬核挑战',
    description: '薪资起点高，但月嫂、托育、幼儿园与学业投入显著攀升，现金流管理容错率最低。',
  },
  new_tier1: {
    id: 'new_tier1',
    name: '新一线城市',
    examples: '杭州 · 成都 · 南京 · 武汉 · 苏州',
    costMultiplier: 1.0,
    incomeMultiplier: 1.0,
    difficultyLabel: '标准平衡',
    description: '对照《中国生育成本报告》城镇养娃成本中位数，收支与育儿压力最具代表性。',
  },
  tier2_3: {
    id: 'tier2_3',
    name: '二三线城市',
    examples: '省会周边 · 地级宜居城市',
    costMultiplier: 0.78,
    incomeMultiplier: 0.82,
    difficultyLabel: '稳健舒适',
    description: '居住与托育刚性压力更温和，更容易兼顾家庭存款、稳健理财与高质量陪伴。',
  },
};

export const CITY_LIST: CityConfig[] = [CITIES.new_tier1, CITIES.tier1, CITIES.tier2_3];

export const FAMILY_PRESETS: Record<FamilyPresetConfig['id'], FamilyPresetConfig> = {
  dual_income: {
    id: 'dual_income',
    name: '普通双职工',
    tagline: '收支均衡，稳扎稳打的典型城市家庭',
    baseInitialCash: 90000,
    baseMonthlyIncome: 16000,
    baseMonthlyHouseholdCost: 10333,
    baseEnergyRecovery: 60,
    annualSalaryGrowthRate: 0.03,
    careerRiskFactor: 1.0,
  },
  high_earner: {
    id: 'high_earner',
    name: '高薪高压家庭',
    tagline: '收入与存款高，但工作忙碌、精力吃紧',
    baseInitialCash: 135000,
    baseMonthlyIncome: 21600,
    baseMonthlyHouseholdCost: 12917,
    baseEnergyRecovery: 52,
    annualSalaryGrowthRate: 0.04,
    careerRiskFactor: 1.25,
  },
  young_start: {
    id: 'young_start',
    name: '年轻起步家庭',
    tagline: '初始存款薄、前期硬核，但精力充沛成长快',
    baseInitialCash: 40500,
    baseMonthlyIncome: 12480,
    baseMonthlyHouseholdCost: 8783,
    baseEnergyRecovery: 68,
    annualSalaryGrowthRate: 0.06,
    careerRiskFactor: 0.9,
  },
};

export const FAMILY_PRESET_LIST: FamilyPresetConfig[] = [
  FAMILY_PRESETS.dual_income,
  FAMILY_PRESETS.high_earner,
  FAMILY_PRESETS.young_start,
];

export const RANDOM_CHILD_NAMES = [
  '小核桃',
  '乐乐',
  '米粒',
  '小满',
  '安安',
  '糯米',
  '星辰',
  '一一',
  '沐沐',
  '糖豆',
];

export function buildPresetGameConfig(
  cityTier: CityTierId,
  presetId: FamilyPresetConfig['id'],
  childName: string,
): GameConfig {
  const city = CITIES[cityTier];
  const preset = FAMILY_PRESETS[presetId];
  return {
    childName: childName.trim() || '小核桃',
    cityTier,
    familyPreset: presetId,
    initialCash: roundToHundred(preset.baseInitialCash * city.incomeMultiplier),
    monthlyIncome: roundToHundred(preset.baseMonthlyIncome * city.incomeMultiplier),
    monthlyHouseholdCost: roundToHundred(preset.baseMonthlyHouseholdCost * city.costMultiplier),
    baseEnergyRecovery: preset.baseEnergyRecovery,
    annualSalaryGrowthRate: preset.annualSalaryGrowthRate,
  };
}
