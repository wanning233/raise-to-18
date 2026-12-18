import React, { useMemo, useRef, useState } from 'react';
import {
  Baby,
  Building2,
  FolderOpen,
  Play,
  Shuffle,
  SlidersHorizontal,
  Trash2,
  Upload,
  Wallet,
} from 'lucide-react';
import {
  buildPresetGameConfig,
  CITIES,
  CITY_LIST,
  FAMILY_PRESET_LIST,
  RANDOM_CHILD_NAMES,
} from '../data/cities';
import { calculateBaselineTotalChildCost } from '../data/stages';
import { useGameStore } from '../store/useGameStore';
import type { CityTierId, FamilyPresetId, GameConfig } from '../types/game';
import { formatCNY } from '../utils/format';

export function SetupScreen() {
  const { saves, startNewGame, loadSave, removeSave, importSaveFromJson } = useGameStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [cityTier, setCityTier] = useState<CityTierId>('new_tier1');
  const [familyPreset, setFamilyPreset] = useState<FamilyPresetId>('dual_income');
  const [childName, setChildName] = useState('小核桃');

  const initialPreset = useMemo(
    () => buildPresetGameConfig('new_tier1', 'dual_income', '小核桃'),
    [],
  );

  const [initialCash, setInitialCash] = useState<number>(initialPreset.initialCash);
  const [monthlyIncome, setMonthlyIncome] = useState<number>(initialPreset.monthlyIncome);
  const [monthlyHouseholdCost, setMonthlyHouseholdCost] = useState<number>(
    initialPreset.monthlyHouseholdCost,
  );
  const [baseEnergyRecovery, setBaseEnergyRecovery] = useState<number>(
    initialPreset.baseEnergyRecovery,
  );
  const [annualSalaryGrowthRate, setAnnualSalaryGrowthRate] = useState<number>(
    initialPreset.annualSalaryGrowthRate,
  );

  const applyPreset = (nextCity: CityTierId, preset: Exclude<FamilyPresetId, 'custom'>) => {
    const cfg = buildPresetGameConfig(nextCity, preset, childName);
    setCityTier(nextCity);
    setFamilyPreset(preset);
    setInitialCash(cfg.initialCash);
    setMonthlyIncome(cfg.monthlyIncome);
    setMonthlyHouseholdCost(cfg.monthlyHouseholdCost);
    setBaseEnergyRecovery(cfg.baseEnergyRecovery);
    setAnnualSalaryGrowthRate(cfg.annualSalaryGrowthRate);
  };

  const handleSelectCity = (nextCity: CityTierId) => {
    setCityTier(nextCity);
    if (familyPreset !== 'custom') {
      const cfg = buildPresetGameConfig(nextCity, familyPreset, childName);
      setInitialCash(cfg.initialCash);
      setMonthlyIncome(cfg.monthlyIncome);
      setMonthlyHouseholdCost(cfg.monthlyHouseholdCost);
      setBaseEnergyRecovery(cfg.baseEnergyRecovery);
      setAnnualSalaryGrowthRate(cfg.annualSalaryGrowthRate);
    }
  };

  const handleCustomFieldChange = <T,>(setter: React.Dispatch<React.SetStateAction<T>>, value: T) => {
    setFamilyPreset('custom');
    setter(value);
  };

  const randomizeName = () => {
    const candidates = RANDOM_CHILD_NAMES.filter((n) => n !== childName);
    setChildName(candidates[Math.floor(Math.random() * candidates.length)] ?? '乐乐');
  };

  const cityBaseline = useMemo(() => calculateBaselineTotalChildCost(cityTier), [cityTier]);
  const monthlySurplus = monthlyIncome - monthlyHouseholdCost;
  const halfYearSurplus = monthlySurplus * 6;
  const avgChildCostPerMonth = Math.round(cityBaseline.grandTotal / (18 * 12));

  const pressureInfo = useMemo(() => {
    const ratio = monthlySurplus / Math.max(1, avgChildCostPerMonth);
    if (monthlySurplus <= 0) {
      return {
        label: '极限红线（月度赤字）',
        badgeClass: 'bg-rose-100 text-rose-700 border-rose-200',
        note: '当前家庭月支出已高于月收入，需要高强度增收与省钱任务才可能撑过前期。',
      };
    }
    if (ratio < 1.15) {
      return {
        label: '硬核挑战',
        badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
        note: '自然月结余略紧，必须积极完成阶段存钱任务、控开销并善用考证涨薪。',
      };
    }
    if (ratio < 2.2) {
      return {
        label: '稳健平衡',
        badgeClass: 'bg-emerald-100 text-emerald-700 border-emerald-200',
        note: '贴近真实城市双职工节奏，合理安排精力与储蓄即可从容跨越 6 大成长阶段。',
      };
    }
    return {
      label: '资金宽裕',
      badgeClass: 'bg-sky-100 text-sky-700 border-sky-200',
      note: '起步安全垫充足，可以把更多预算投入到孩子高质量陪伴、特长培养与长期理财。',
    };
  }, [monthlySurplus, avgChildCostPerMonth]);

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    const config: GameConfig = {
      childName: childName.trim() || '小核桃',
      cityTier,
      familyPreset,
      initialCash: Math.max(0, Math.min(5000000, Number(initialCash) || 0)),
      monthlyIncome: Math.max(4000, Math.min(300000, Number(monthlyIncome) || 4000)),
      monthlyHouseholdCost: Math.max(1500, Math.min(200000, Number(monthlyHouseholdCost) || 1500)),
      baseEnergyRecovery,
      annualSalaryGrowthRate,
    };
    startNewGame(config);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        importSaveFromJson(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-100 px-4 py-8 md:py-10">
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Header */}
        <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
              <Baby className="h-3.5 w-3.5" />
              备孕 → 0~18 岁 · 38 回合真实养娃成本与存钱沙盘
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
              养娃到 18 岁 · 家庭存钱任务模拟器
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-600">
              以真实中国城市养娃明细账为蓝本，自定义你们的家庭收支起点，通过完成阶段存钱数额任务、增收省钱与育儿行动，平衡资金、精力与孩子成长。
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-xs transition hover:bg-slate-50"
            >
              <Upload className="h-3.5 w-3.5" />
              导入存档 JSON
            </button>
          </div>
        </header>

        <form onSubmit={handleStart} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left 8 cols: Config steps */}
          <div className="space-y-6 lg:col-span-8">
            {/* Step 1: Child Name + City */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Building2 className="h-4 w-4 text-indigo-600" />
                  第一步：给宝宝起个昵称 & 选择安家城市
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={12}
                    value={childName}
                    onChange={(e) => setChildName(e.target.value)}
                    placeholder="宝宝昵称"
                    className="w-36 rounded-xl border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={randomizeName}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                    随机
                  </button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
                {CITY_LIST.map((city) => {
                  const selected = city.id === cityTier;
                  const totals = calculateBaselineTotalChildCost(city.id);
                  return (
                    <button
                      key={city.id}
                      type="button"
                      onClick={() => handleSelectCity(city.id)}
                      className={`flex flex-col justify-between rounded-xl border p-4 text-left transition ${
                        selected
                          ? 'border-indigo-500 bg-indigo-50/50 ring-2 ring-indigo-500/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900">{city.name}</span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                              city.id === 'tier1'
                                ? 'bg-rose-100 text-rose-700'
                                : city.id === 'new_tier1'
                                  ? 'bg-indigo-100 text-indigo-700'
                                  : 'bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {city.difficultyLabel}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">{city.examples}</p>
                        <p className="mt-2 text-xs leading-relaxed text-slate-600">
                          {city.description}
                        </p>
                      </div>
                      <div className="mt-3 border-t border-slate-100 pt-2.5 text-xs">
                        <div className="flex items-center justify-between text-slate-500">
                          <span>0~18 岁基准总养娃成本</span>
                          <span className="font-semibold tabular-nums text-slate-900">
                            {formatCNY(totals.grandTotal)}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center justify-between text-[11px] text-slate-400">
                          <span>其中 6 阶段大额任务合计</span>
                          <span className="tabular-nums">{formatCNY(totals.stageTargetsTotal)}</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Step 2: Family Presets + Customizable inputs */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <SlidersHorizontal className="h-4 w-4 text-indigo-600" />
                  第二步：选择推荐家庭起点，或直接自定义你们的真实收支
                </div>
                {familyPreset === 'custom' && (
                  <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                    当前为自定义家庭参数
                  </span>
                )}
              </div>

              {/* Quick preset pills */}
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-4">
                {FAMILY_PRESET_LIST.map((preset) => {
                  const active = familyPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(cityTier, preset.id)}
                      className={`rounded-xl border p-3 text-left transition ${
                        active
                          ? 'border-indigo-500 bg-indigo-50/60 ring-2 ring-indigo-500/20'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="text-sm font-semibold text-slate-900">{preset.name}</div>
                      <div className="mt-1 text-[11px] leading-snug text-slate-500">
                        {preset.tagline}
                      </div>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setFamilyPreset('custom')}
                  className={`rounded-xl border p-3 text-left transition ${
                    familyPreset === 'custom'
                      ? 'border-indigo-500 bg-indigo-50/60 ring-2 ring-indigo-500/20'
                      : 'border-dashed border-slate-300 hover:border-indigo-300'
                  }`}
                >
                  <div className="text-sm font-semibold text-indigo-700">完全自定义</div>
                  <div className="mt-1 text-[11px] leading-snug text-slate-500">
                    自由填入自家存款、月薪与房贷生活费
                  </div>
                </button>
              </div>

              {/* Editable numerical fields */}
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    初始活期存款（元）
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={5000000}
                    step={1000}
                    value={initialCash}
                    onChange={(e) => handleCustomFieldChange(setInitialCash, Number(e.target.value))}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-slate-400">备孕开始时手头可自由支配的存款</p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    家庭月均税后总收入（元/月）
                  </label>
                  <input
                    type="number"
                    min={4000}
                    max={300000}
                    step={500}
                    value={monthlyIncome}
                    onChange={(e) =>
                      handleCustomFieldChange(setMonthlyIncome, Number(e.target.value))
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-slate-400">
                    折合半年度入账：{formatCNY(monthlyIncome * 6)}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    家庭自身月均刚性支出（不含娃）
                  </label>
                  <input
                    type="number"
                    min={1500}
                    max={200000}
                    step={500}
                    value={monthlyHouseholdCost}
                    onChange={(e) =>
                      handleCustomFieldChange(setMonthlyHouseholdCost, Number(e.target.value))
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-slate-400">
                    含房贷/房租与夫妻日常，半年 {formatCNY(monthlyHouseholdCost * 6)}
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">工作忙碌度（每半年精力恢复）</span>
                    <span className="font-semibold tabular-nums text-indigo-700">
                      {baseEnergyRecovery} 点（
                      {baseEnergyRecovery <= 53
                        ? '高压忙碌'
                        : baseEnergyRecovery <= 63
                          ? '正常双职工'
                          : '时间充裕'}
                      ）
                    </span>
                  </div>
                  <input
                    type="range"
                    min={45}
                    max={75}
                    step={1}
                    value={baseEnergyRecovery}
                    onChange={(e) =>
                      handleCustomFieldChange(setBaseEnergyRecovery, Number(e.target.value))
                    }
                    className="mt-2 w-full accent-indigo-600"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">预期年均薪资自然涨幅</span>
                    <span className="font-semibold tabular-nums text-indigo-700">
                      {(annualSalaryGrowthRate * 100).toFixed(1)}% / 年
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={0.1}
                    step={0.005}
                    value={annualSalaryGrowthRate}
                    onChange={(e) =>
                      handleCustomFieldChange(setAnnualSalaryGrowthRate, Number(e.target.value))
                    }
                    className="mt-2 w-full accent-indigo-600"
                  />
                </div>
              </div>
            </section>
          </div>

          {/* Right 4 cols: Live Preview + Launch CTA */}
          <div className="space-y-5 lg:col-span-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Wallet className="h-4 w-4 text-indigo-600" />
                  开局收支与压力测算
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${pressureInfo.badgeClass}`}
                >
                  {pressureInfo.label}
                </span>
              </div>

              <div className="mt-4 space-y-2.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">安家城市</span>
                  <span className="font-medium text-slate-900">{CITIES[cityTier].name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">初始存款</span>
                  <span className="font-semibold tabular-nums text-slate-900">
                    {formatCNY(initialCash)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">月均自然结余（未扣养娃）</span>
                  <span
                    className={`font-semibold tabular-nums ${
                      monthlySurplus >= 0 ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {monthlySurplus >= 0 ? '+' : ''}
                    {formatCNY(monthlySurplus)}/月
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">半年度自然结余</span>
                  <span
                    className={`font-semibold tabular-nums ${
                      halfYearSurplus >= 0 ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {halfYearSurplus >= 0 ? '+' : ''}
                    {formatCNY(halfYearSurplus)}/半年
                  </span>
                </div>
                <div className="border-t border-slate-100 pt-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">0~18 岁基准养娃总成本</span>
                    <span className="font-bold tabular-nums text-indigo-700">
                      {formatCNY(cityBaseline.grandTotal)}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs text-slate-400">
                    <span>折合月均养娃开销</span>
                    <span className="tabular-nums">约 {formatCNY(avgChildCostPerMonth)}/月</span>
                  </div>
                </div>
              </div>

              <p className="mt-4 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-600">
                {pressureInfo.note}
              </p>

              <button
                type="submit"
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 active:scale-[0.99]"
              >
                <Play className="h-4 w-4 fill-current" />
                开始「{childName.trim() || '小核桃'}」的 18 年养育模拟
              </button>
            </div>

            {/* Local saves */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <FolderOpen className="h-4 w-4 text-slate-500" />
                  本地存档（{saves.length}）
                </div>
              </div>
              {saves.length === 0 ? (
                <p className="mt-3 text-xs text-slate-400">
                  暂无历史存档。开启游戏后，每一步操作都会自动保存在当前浏览器本地。
                </p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {saves.map((slot) => (
                    <div
                      key={slot.saveId}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-semibold text-slate-900">
                            {slot.childName}
                          </span>
                          <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                            {slot.cityName}
                          </span>
                          {slot.status === 'ended' && (
                            <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700">
                              已完结
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-[11px] tabular-nums text-slate-500">
                          {slot.ageLabel} · 净资产 {formatCNY(slot.netWorth)}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => loadSave(slot.saveId)}
                          className="rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
                        >
                          继续
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSave(slot.saveId)}
                          title="删除存档"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
