import type { FundDefinition, FundId, MarketRegimeId } from '../types/game';

export const FUNDS: Record<FundId, FundDefinition> = {
  yuebao: {
    id: 'yuebao',
    name: '天弘余额宝货币A',
    code: '000198',
    categoryLabel: '货币基金',
    riskLevel: 'R1',
    riskLabel: '极低风险 · 活钱理财',
    initialNav: 1.0,
    buyFeeRate: 0,
    annualFeeRate: 0.0033,
    description: '0 申赎费、随时可用，适合放家庭应急金与即将要花的育儿阶段备付金。',
    redemptionFeeSchedule: [],
    defaultRedemptionFeeRate: 0,
  },
  short_bond: {
    id: 'short_bond',
    name: '易方达中短债债券C',
    code: '006320',
    categoryLabel: '中短纯债',
    riskLevel: 'R2',
    riskLabel: '中低风险 · 稳健增值',
    initialNav: 1.085,
    buyFeeRate: 0,
    annualFeeRate: 0.002,
    description: 'C 类免申购费，持有满半年（1 回合）免赎回费，适合 1~3 年内的稳健储蓄。',
    redemptionFeeSchedule: [{ maxTurnsHeldExclusive: 1, rate: 0.015 }],
    defaultRedemptionFeeRate: 0,
  },
  hs300: {
    id: 'hs300',
    name: '华泰柏瑞沪深300ETF联接A',
    code: '460300',
    categoryLabel: 'A股宽基指数',
    riskLevel: 'R4',
    riskLabel: '中高风险 · 长期定投',
    initialNav: 1.042,
    buyFeeRate: 0.0012,
    annualFeeRate: 0.002,
    description: '跟踪沪深300，短期波动大但长期弹性高，持有满 2 年（4 回合）免赎回费，适合闲钱定投。',
    redemptionFeeSchedule: [
      { maxTurnsHeldExclusive: 1, rate: 0.015 },
      { maxTurnsHeldExclusive: 4, rate: 0.005 },
    ],
    defaultRedemptionFeeRate: 0,
  },
};

export const FUND_ORDER: FundId[] = ['yuebao', 'short_bond', 'hs300'];

export interface MarketRegimeConfig {
  id: MarketRegimeId;
  label: string;
  headline: string;
  transitions: Record<MarketRegimeId, number>;
  returns: Record<FundId, { mean: number; std: number; min: number; max: number }>;
}

export const MARKET_REGIMES: Record<MarketRegimeId, MarketRegimeConfig> = {
  balanced: {
    id: 'balanced',
    label: '稳健震荡',
    headline: '宏观经济温和复苏，货币与短债稳步生息，A 股宽基窄幅震荡。',
    transitions: { balanced: 0.42, equity_bull: 0.24, bond_bull: 0.2, correction: 0.14 },
    returns: {
      yuebao: { mean: 0.008, std: 0.0008, min: 0.0065, max: 0.0095 },
      short_bond: { mean: 0.015, std: 0.004, min: 0.005, max: 0.023 },
      hs300: { mean: 0.032, std: 0.045, min: -0.06, max: 0.12 },
    },
  },
  equity_bull: {
    id: 'equity_bull',
    label: 'A股走强',
    headline: '市场情绪回暖，大盘蓝筹盈利预期改善，沪深300表现亮眼，债市小幅承压。',
    transitions: { balanced: 0.35, equity_bull: 0.35, bond_bull: 0.1, correction: 0.2 },
    returns: {
      yuebao: { mean: 0.0084, std: 0.0008, min: 0.0068, max: 0.0098 },
      short_bond: { mean: 0.007, std: 0.006, min: -0.005, max: 0.016 },
      hs300: { mean: 0.125, std: 0.065, min: 0.02, max: 0.24 },
    },
  },
  bond_bull: {
    id: 'bond_bull',
    label: '债牛股弱',
    headline: '无风险利率下行带来资产荒，短债基金走强，权益市场偏弱整理。',
    transitions: { balanced: 0.36, equity_bull: 0.18, bond_bull: 0.3, correction: 0.16 },
    returns: {
      yuebao: { mean: 0.0072, std: 0.0006, min: 0.0065, max: 0.0085 },
      short_bond: { mean: 0.02, std: 0.0035, min: 0.012, max: 0.026 },
      hs300: { mean: -0.035, std: 0.045, min: -0.11, max: 0.05 },
    },
  },
  correction: {
    id: 'correction',
    label: '市场回调',
    headline: '风险偏好阶段性降温，权益资产承压回撤，现金与短债成为重要避风港。',
    transitions: { balanced: 0.4, equity_bull: 0.22, bond_bull: 0.23, correction: 0.15 },
    returns: {
      yuebao: { mean: 0.0076, std: 0.0006, min: 0.0065, max: 0.009 },
      short_bond: { mean: 0.016, std: 0.005, min: 0.004, max: 0.025 },
      hs300: { mean: -0.095, std: 0.05, min: -0.16, max: -0.01 },
    },
  },
};
