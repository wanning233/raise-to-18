import React, { useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, FolderOpen, Play, Shuffle, Trash2, Upload } from 'lucide-react';
import {
  buildPresetGameConfig,
  CITY_LIST,
  FAMILY_PRESET_LIST,
  RANDOM_CHILD_NAMES,
} from '../data/cities';
import { calculateBaselineTotalChildCost } from '../data/stages';
import { useGameStore } from '../store/useGameStore';
import type { CityTierId, FamilyPresetId, GameConfig } from '../types/game';
import { formatCNY } from '../utils/format';
import { CuteChildAvatar, type AvatarStage } from './CuteChildAvatar';

const GROWTH_PREVIEW: Array<{ stage: AvatarStage; label: string }> = [
  { stage: 'pregnancy', label: '孕期' },
  { stage: 'infant', label: '0~3岁' },
  { stage: 'kindergarten', label: '3~6岁' },
  { stage: 'primary', label: '小学' },
  { stage: 'middle', label: '初中' },
  { stage: 'high_college', label: '高中' },
  { stage: 'graduate', label: '18岁' },
];

export function SetupScreen() {
  const { saves, startNewGame, loadSave, removeSave, importSaveFromJson } = useGameStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [cityTier, setCityTier] = useState<CityTierId>('new_tier1');
  const [familyPreset, setFamilyPreset] = useState<FamilyPresetId>('dual_income');
  const [childName, setChildName] = useState('小核桃');
  const [showAdvanced, setShowAdvanced] = useState(false);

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

  const handleCustom = <T,>(setter: React.Dispatch<React.SetStateAction<T>>, value: T) => {
    setFamilyPreset('custom');
    setter(value);
  };

  const randomizeName = () => {
    const candidates = RANDOM_CHILD_NAMES.filter((n) => n !== childName);
    setChildName(candidates[Math.floor(Math.random() * candidates.length)] ?? '乐乐');
  };

  const cityBaseline = useMemo(() => calculateBaselineTotalChildCost(cityTier), [cityTier]);
  const monthlySurplus = monthlyIncome - monthlyHouseholdCost;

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
      if (typeof reader.result === 'string') importSaveFromJson(reader.result);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50/70 via-white to-indigo-50/50 px-4 py-8">
      <div className="mx-auto max-w-3xl space-y-6">
        {/* Playful Hero Banner with Cute Growing Kid Lineup */}
        <header className="text-center">
          <div className="mx-auto inline-flex flex-wrap items-center justify-center gap-2 rounded-3xl border border-amber-200/80 bg-white/95 px-4 py-3 shadow-xs">
            {GROWTH_PREVIEW.map((item, idx) => (
              <div key={item.stage} className="flex items-center gap-1.5">
                <div className="flex flex-col items-center">
                  <CuteChildAvatar stage={item.stage} mood="happy" size={44} />
                  <span className="mt-1 text-[10px] font-bold text-slate-500">{item.label}</span>
                </div>
                {idx < GROWTH_PREVIEW.length - 1 && (
                  <span className="mb-3 text-xs font-bold text-slate-300">→</span>
                )}
              </div>
            ))}
          </div>
          <h1 className="mt-4 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
            养娃到 18 岁 · 存钱大冒险
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            从备孕到 18 岁成年，闯过 6 大真实花钱关卡！做任务赚/省钱、存满阶段目标，把娃顺顺利利拉扯大～
          </p>
        </header>

        {/* Main Game Setup Card */}
        <form
          onSubmit={handleStart}
          className="space-y-6 rounded-3xl border-2 border-slate-200/80 bg-white p-6 shadow-md sm:p-7"
        >
          {/* 1. Baby Name */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                STEP 1 · 宝宝昵称
              </div>
              <div className="text-sm text-slate-500">给即将到来的小生命起个可爱的名字</div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                maxLength={10}
                value={childName}
                onChange={(e) => setChildName(e.target.value)}
                placeholder="输入宝宝小名"
                className="w-40 rounded-2xl border-2 border-slate-200 px-3.5 py-2 text-base font-bold text-slate-900 focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={randomizeName}
                className="inline-flex items-center gap-1 rounded-2xl border-2 border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                <Shuffle className="h-3.5 w-3.5" />
                换一个
              </button>
            </div>
          </div>

          {/* 2. City Tier */}
          <div className="border-t border-slate-100 pt-5">
            <div className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              STEP 2 · 选择安家城市（决定真实养娃账单难度）
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {CITY_LIST.map((city) => {
                const selected = city.id === cityTier;
                const totals = calculateBaselineTotalChildCost(city.id);
                return (
                  <button
                    key={city.id}
                    type="button"
                    onClick={() => handleSelectCity(city.id)}
                    className={`rounded-2xl border-2 p-4 text-left transition ${
                      selected
                        ? 'border-indigo-500 bg-indigo-50/60 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-base font-extrabold text-slate-900">{city.name}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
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
                    <div className="mt-1 text-xs text-slate-500">{city.examples}</div>
                    <div className="mt-3 text-xs font-semibold text-slate-600">
                      18 年预计花费{' '}
                      <span className="text-sm font-black tabular-nums text-indigo-700">
                        约 {Math.round(totals.grandTotal / 10000)} 万
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Family Start (Simple Presets + 3 Editable Numbers) */}
          <div className="border-t border-slate-100 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                STEP 3 · 家庭起手条件（可直接改下面 3 个数字自定义）
              </div>
              <span className="text-xs font-semibold text-slate-500">
                每月自然结余：
                <strong
                  className={`ml-1 tabular-nums ${
                    monthlySurplus >= 0 ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {monthlySurplus >= 0 ? '+' : ''}
                  {formatCNY(monthlySurplus)}/月
                </strong>
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {FAMILY_PRESET_LIST.map((preset) => {
                const active = familyPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(cityTier, preset.id)}
                    className={`rounded-full border-2 px-3.5 py-1.5 text-xs font-bold transition ${
                      active
                        ? 'border-indigo-500 bg-indigo-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {preset.name}
                  </button>
                );
              })}
              {familyPreset === 'custom' && (
                <span className="rounded-full bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-800">
                  已自定义
                </span>
              )}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="block rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
                <span className="text-xs font-bold text-slate-600">🪙 初始存款（元）</span>
                <input
                  type="number"
                  min={0}
                  max={5000000}
                  step={1}
                  value={initialCash}
                  onChange={(e) => handleCustom(setInitialCash, Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-base font-extrabold tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </label>

              <label className="block rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
                <span className="text-xs font-bold text-slate-600">💰 家庭税后月收入</span>
                <input
                  type="number"
                  min={4000}
                  max={300000}
                  step={1}
                  value={monthlyIncome}
                  onChange={(e) => handleCustom(setMonthlyIncome, Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-base font-extrabold tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </label>

              <label className="block rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
                <span className="text-xs font-bold text-slate-600">🏠 每月固定花销（不含娃）</span>
                <input
                  type="number"
                  min={1500}
                  max={200000}
                  step={1}
                  value={monthlyHouseholdCost}
                  onChange={(e) => handleCustom(setMonthlyHouseholdCost, Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-base font-extrabold tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </label>
            </div>

            {/* Optional Advanced Toggle */}
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-indigo-600"
            >
              {showAdvanced ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              更多细节设置（忙碌度 / 年涨薪幅度）
            </button>

            {showAdvanced && (
              <div className="mt-3 grid grid-cols-1 gap-4 rounded-2xl bg-slate-50 p-4 sm:grid-cols-2">
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-700">
                    <span>⚡ 每半年体力值</span>
                    <span className="text-indigo-700">{baseEnergyRecovery} 点</span>
                  </div>
                  <input
                    type="range"
                    min={45}
                    max={75}
                    value={baseEnergyRecovery}
                    onChange={(e) => handleCustom(setBaseEnergyRecovery, Number(e.target.value))}
                    className="mt-1.5 w-full accent-indigo-600"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-700">
                    <span>📈 每年自然涨薪</span>
                    <span className="text-indigo-700">
                      {(annualSalaryGrowthRate * 100).toFixed(1)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={0.1}
                    step={0.005}
                    value={annualSalaryGrowthRate}
                    onChange={(e) => handleCustom(setAnnualSalaryGrowthRate, Number(e.target.value))}
                    className="mt-1.5 w-full accent-indigo-600"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Launch Button */}
          <div className="pt-1">
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 py-4 text-base font-extrabold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-105 active:scale-[0.99]"
            >
              <Play className="h-5 w-5 fill-current" />
              出发！把「{childName.trim() || '小核桃'}」养到 18 岁（目标约{' '}
              {Math.round(cityBaseline.grandTotal / 10000)} 万）
            </button>
          </div>
        </form>

        {/* Saved Games Compact Strip */}
        <div className="rounded-2xl border border-slate-200 bg-white/90 p-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <FolderOpen className="h-4 w-4 text-slate-400" />
              继续上次进度（{saves.length} 个本地存档）
            </span>
            <div>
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
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                <Upload className="h-3.5 w-3.5" />
                导入存档
              </button>
            </div>
          </div>

          {saves.length > 0 && (
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {saves.slice(0, 4).map((slot) => (
                <div
                  key={slot.saveId}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-slate-900">
                      {slot.childName} · {slot.ageLabel}
                    </div>
                    <div className="text-[11px] tabular-nums text-slate-500">
                      {slot.cityName} · 净资产 {formatCNY(slot.netWorth)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => loadSave(slot.saveId)}
                      className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700"
                    >
                      继续玩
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
    </div>
  );
}
