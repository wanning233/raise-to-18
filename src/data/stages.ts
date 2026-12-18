import type {
  CityTierId,
  SideMilestoneDefinition,
  StageDefinition,
  StageId,
} from '../types/game';
import { CITIES } from './cities';
import { roundToHundred } from '../utils/format';

export const TOTAL_TURNS = 38;

/**
 * 6 个真实养娃成长阶段支出目标（1.0x 新一线城市基准）
 * 大额阶段目标合计 ¥494,000 + 38回合日常育儿费合计 ¥212,000 = ¥706,000
 * 一线 (1.45x) ≈ ¥1,023,700；二三线 (0.78x) ≈ ¥550,680
 */
export const STAGES: StageDefinition[] = [
  {
    id: 'pregnancy',
    index: 0,
    name: '备孕与生产',
    ageRangeLabel: '孕早期 ~ 出生',
    startTurn: 1,
    endTurn: 2,
    baseTargetAmount: 32000,
    baseRoutineChildCostPerTurn: 2500,
    summary: '覆盖规范产检、三甲分娩、月嫂护理及新生儿大件装备，是家庭第一道现金流考验。',
    lineItems: [
      { id: 'preg_check', label: '全套产检 / 无创 DNA / 四维彩超', baseAmount: 6500, note: '含自费筛查与营养补充' },
      { id: 'preg_birth', label: '三甲医院分娩住院自付部分', baseAmount: 8500, note: '医保报销后自付（含单间/无痛）' },
      { id: 'preg_nanny', label: '月嫂护理 / 产后康复调理', baseAmount: 13000, note: '26天住家月嫂或基础月子护理' },
      { id: 'preg_gear', label: '待产包 / 婴儿床 / 推车与安全座椅', baseAmount: 4000, note: '新生儿刚需耐用品一次配齐' },
    ],
  },
  {
    id: 'infant',
    index: 1,
    name: '婴幼儿期',
    ageRangeLabel: '0 ~ 3 岁',
    startTurn: 3,
    endTurn: 8,
    baseTargetAmount: 54000,
    baseRoutineChildCostPerTurn: 4200,
    summary: '奶粉纸尿裤高频消耗、二类疫苗密集接种，叠加双职工托育或早教启蒙支出。',
    lineItems: [
      { id: 'inf_milk', label: '3 年配方奶粉与营养辅食', baseAmount: 21600, note: '按月均约 ¥600 估算' },
      { id: 'inf_diaper', label: '纸尿裤与婴幼儿洗护消耗品', baseAmount: 10800, note: '按月均约 ¥300 估算' },
      { id: 'inf_vaccine', label: '二类自费疫苗与儿保体检', baseAmount: 6600, note: '五联、13价肺炎、轮状病毒等' },
      { id: 'inf_care', label: '阶段性托育 / 早教绘本与玩具', baseAmount: 15000, note: '衔接入园前的照护与启蒙' },
    ],
  },
  {
    id: 'kindergarten',
    index: 2,
    name: '幼儿园期',
    ageRangeLabel: '3 ~ 6 岁',
    startTurn: 9,
    endTurn: 14,
    baseTargetAmount: 66000,
    baseRoutineChildCostPerTurn: 4800,
    summary: '连续 3 年保教伙食费成为固定支出，同时开启游泳/体能/美术等学前启蒙。',
    lineItems: [
      { id: 'kg_tuition', label: '3 年幼儿园保教费与伙食费', baseAmount: 46800, note: '普惠/民办综合月均约 ¥1,300' },
      { id: 'kg_hobby', label: '学前兴趣启蒙（游泳 / 美术 / 体能）', baseAmount: 12000, note: '每年约 ¥4,000 素质启蒙' },
      { id: 'kg_health', label: '园服被褥 / 齿科涂氟与视力建档', baseAmount: 7200, note: '入园体检与口腔视力定期随访' },
    ],
  },
  {
    id: 'primary',
    index: 3,
    name: '小学阶段',
    ageRangeLabel: '6 ~ 12 岁',
    startTurn: 15,
    endTurn: 26,
    baseTargetAmount: 114000,
    baseRoutineChildCostPerTurn: 5600,
    summary: '跨越 6 年（12 回合）最长阶段：双职工课后托管、长期兴趣班、研学与视力牙齿防控集中出现。',
    lineItems: [
      { id: 'pri_afterschool', label: '6 年课后托管与午休餐饮', baseAmount: 36000, note: '按每年 ¥6,000 计算' },
      { id: 'pri_talent', label: '素质拓展与特长培养（1~2项）', baseAmount: 48000, note: '每年约 ¥8,000（体育/音乐/编程等）' },
      { id: 'pri_study', label: '研学实践 / 学习桌与电子学习设备', baseAmount: 18000, note: '寒暑假研学、护眼灯与平板词典' },
      { id: 'pri_medical', label: '近视防控与牙科早期干预预备', baseAmount: 12000, note: '视力定期复查、配镜与齿科检查' },
    ],
  },
  {
    id: 'middle',
    index: 4,
    name: '初中阶段',
    ageRangeLabel: '12 ~ 15 岁',
    startTurn: 27,
    endTurn: 32,
    baseTargetAmount: 90000,
    baseRoutineChildCostPerTurn: 6800,
    summary: '青春期发育与中考冲刺并行：学科巩固资料、体育中考专项训练与营养膳食同步攀升。',
    lineItems: [
      { id: 'mid_study', label: '3 年学科巩固与教辅资料投入', baseAmount: 48000, note: '每年约 ¥16,000 学业支持' },
      { id: 'mid_sport', label: '青春期营养膳食与体育中考训练', baseAmount: 21000, note: '长个期营养加餐与体能提升' },
      { id: 'mid_daily', label: '校服换季 / 通勤与学习工具', baseAmount: 12000, note: '每年换装、参考书与学习用品' },
      { id: 'mid_mind', label: '青春期体检与心理健康支持', baseAmount: 9000, note: '全面体检、视力更新与亲子沟通活动' },
    ],
  },
  {
    id: 'high_college',
    index: 5,
    name: '高中与大学启动',
    ageRangeLabel: '15 ~ 18 岁',
    startTurn: 33,
    endTurn: 38,
    baseTargetAmount: 138000,
    baseRoutineChildCostPerTurn: 7500,
    summary: '最后 3 年冲刺高考，并一次性备齐 18 岁大学首年学费、笔记本手机及首年生活费启动金。',
    lineItems: [
      { id: 'hi_school', label: '3 年高中学杂 / 住宿与食堂餐饮', baseAmount: 36000, note: '每年约 ¥12,000 校内刚性费用' },
      { id: 'hi_gaokao', label: '高考冲刺资料 / 模拟评估与志愿规划', baseAmount: 30000, note: '高二高三关键阶段专项投入' },
      { id: 'hi_college', label: '18 岁大学首年学费 + 电脑手机 + 首年生活费', baseAmount: 72000, note: '学费住宿 ¥12,000 + 装备 ¥12,000 + 首年生活与备用金 ¥48,000' },
    ],
  },
];

export const STAGE_MAP: Record<StageId, StageDefinition> = STAGES.reduce(
  (acc, stage) => {
    acc[stage.id] = stage;
    return acc;
  },
  {} as Record<StageId, StageDefinition>,
);

export const SIDE_MILESTONES: SideMilestoneDefinition[] = [
  {
    id: 'emergency_cushion',
    title: '家庭安全垫',
    description: '活期现金 + 余额宝总资产 ≥ 6 个月家庭刚性生活费',
    rewardText: '家长精力 +8，孩子幸福度 +4',
  },
  {
    id: 'hundred_k_saved',
    title: '第一笔十万教育储蓄',
    description: '累计完成阶段存钱任务核销总额达到 ¥100,000',
    rewardText: '解锁「稳健父母」徽章，孩子成长值 +4',
  },
  {
    id: 'aip_discipline',
    title: '坚持定投的好习惯',
    description: '开启真实公募基金自动定投并连续成功扣款满 4 回合',
    rewardText: '解锁「长期主义者」徽章，孩子幸福度 +3',
  },
  {
    id: 'zero_debt_early',
    title: '零负债养娃里程碑',
    description: '平稳走完前 3 个阶段（备孕、0~3岁、3~6岁）且全程零消费贷负债',
    rewardText: '孩子成长值 +5，孩子幸福度 +5',
  },
];

export function getStageForTurn(turn: number): StageDefinition {
  const clampedTurn = Math.max(1, Math.min(TOTAL_TURNS, turn));
  const found = STAGES.find((s) => clampedTurn >= s.startTurn && clampedTurn <= s.endTurn);
  return found ?? STAGES[STAGES.length - 1];
}

export function getScaledStageTarget(stage: StageDefinition, cityTier: CityTierId): number {
  const mult = CITIES[cityTier].costMultiplier;
  return roundToHundred(stage.baseTargetAmount * mult);
}

export function getScaledStageLineItems(stage: StageDefinition, cityTier: CityTierId) {
  const mult = CITIES[cityTier].costMultiplier;
  const scaledTarget = getScaledStageTarget(stage, cityTier);
  const rawItems = stage.lineItems.map((item) => ({
    ...item,
    amount: roundToHundred(item.baseAmount * mult),
  }));
  // Ensure line items sum cleanly to scaledTarget by adjusting the largest item for rounding diff
  const currentSum = rawItems.reduce((sum, item) => sum + item.amount, 0);
  const diff = scaledTarget - currentSum;
  if (diff !== 0 && rawItems.length > 0) {
    let maxIdx = 0;
    for (let i = 1; i < rawItems.length; i++) {
      if (rawItems[i].amount > rawItems[maxIdx].amount) maxIdx = i;
    }
    rawItems[maxIdx].amount += diff;
  }
  return rawItems;
}

export function getScaledRoutineChildCost(stage: StageDefinition, cityTier: CityTierId): number {
  const mult = CITIES[cityTier].costMultiplier;
  return roundToHundred(stage.baseRoutineChildCostPerTurn * mult);
}

export function calculateBaselineTotalChildCost(cityTier: CityTierId): {
  stageTargetsTotal: number;
  routineTotal: number;
  grandTotal: number;
} {
  let stageTargetsTotal = 0;
  let routineTotal = 0;
  for (const stage of STAGES) {
    const turns = stage.endTurn - stage.startTurn + 1;
    stageTargetsTotal += getScaledStageTarget(stage, cityTier);
    routineTotal += getScaledRoutineChildCost(stage, cityTier) * turns;
  }
  return {
    stageTargetsTotal,
    routineTotal,
    grandTotal: stageTargetsTotal + routineTotal,
  };
}
