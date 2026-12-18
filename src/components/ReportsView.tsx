import { Award, BookOpen, CalendarDays, Wallet } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SIDE_MILESTONES } from '../data/stages';
import { getTotalFundPnL } from '../engine/fundMarket';
import { computeNetWorth } from '../engine/turnEngine';
import { useGameStore } from '../store/useGameStore';
import { formatCNY, formatSignedCNY } from '../utils/format';

// Validated CVD-safe light-mode categorical palette (scripts/validate_palette.js PASS)
const CHART_COLORS = {
  netWorth: '#3B5BDB',
  funds: '#D97706',
  liquid: '#0D9488',
  debt: '#C92A2A',
};

export function ReportsView() {
  const { state } = useGameStore();
  if (!state) return null;

  const netWorth = computeNetWorth(state);
  const totalFundPnL = getTotalFundPnL(state.holdings, state.market);
  const totalChildSpent =
    state.expenses.stageGoalsPaid + state.expenses.routineChildPaid + state.expenses.eventChildPaid;

  const trendData = state.history.map((snap) => ({
    age: snap.turn === 0 ? '开局' : snap.ageLabel,
    netWorth: Math.round(snap.netWorth),
    liquid: Math.round(snap.cash + snap.stageReserve),
    funds: Math.round(snap.fundMarketValue),
    debt: Math.round(snap.debt),
  }));

  const expenseBreakdown = [
    { name: '阶段大额养娃', amount: Math.round(state.expenses.stageGoalsPaid) },
    { name: '常规日常育儿', amount: Math.round(state.expenses.routineChildPaid) },
    { name: '突发医疗/教育', amount: Math.round(state.expenses.eventChildPaid) },
    { name: '家庭自身生活', amount: Math.round(state.expenses.householdPaid) },
    {
      name: '利息与过劳医疗',
      amount: Math.round(state.expenses.debtInterestPaid + state.expenses.burnoutMedicalPaid),
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6">
      {/* Top KPI Summary Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs text-slate-500">当前家庭净资产</div>
          <div className="mt-1 text-xl font-extrabold tabular-nums text-slate-900">
            {formatCNY(netWorth)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs text-slate-500">累计养娃真实总花费</div>
          <div className="mt-1 text-xl font-extrabold tabular-nums text-indigo-700">
            {formatCNY(totalChildSpent)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs text-slate-500">公募基金累计盈亏</div>
          <div
            className={`mt-1 text-xl font-extrabold tabular-nums ${
              totalFundPnL > 0
                ? 'text-rose-600'
                : totalFundPnL < 0
                  ? 'text-emerald-600'
                  : 'text-slate-900'
            }`}
          >
            {formatSignedCNY(totalFundPnL)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="text-xs text-slate-500">已完成支线成就</div>
          <div className="mt-1 text-xl font-extrabold tabular-nums text-slate-900">
            {state.sideMilestones.filter((m) => m.completed).length} / {SIDE_MILESTONES.length}
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Net Worth & Asset Trajectory */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900">0~18 岁家庭资产与负债趋势</h2>
              <p className="text-xs text-slate-500">单位：人民币（元），随每半年结算记录快照</p>
            </div>
          </div>

          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="age"
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) =>
                    Math.abs(v) >= 10000 ? `${(v / 10000).toFixed(0)}万` : `${v}`
                  }
                />
                <Tooltip
                  formatter={(value: number) => formatCNY(value)}
                  contentStyle={{
                    borderRadius: 12,
                    borderColor: '#E2E8F0',
                    fontSize: 12,
                    color: '#0F172A',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line
                  type="monotone"
                  dataKey="netWorth"
                  name="家庭净资产"
                  stroke={CHART_COLORS.netWorth}
                  strokeWidth={2.2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="liquid"
                  name="现金+阶段备付"
                  stroke={CHART_COLORS.liquid}
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="funds"
                  name="公募基金持仓"
                  stroke={CHART_COLORS.funds}
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="debt"
                  name="消费贷负债"
                  stroke={CHART_COLORS.debt}
                  strokeWidth={2}
                  strokeDasharray="4 3"
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Cumulative Expense Breakdown */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
          <div>
            <h2 className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <Wallet className="h-4 w-4 text-indigo-600" />
              累计支出结构拆解
            </h2>
            <p className="text-xs text-slate-500">直观对比养娃专项、日常育儿与家庭生活总花费</p>
          </div>

          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={expenseBreakdown} margin={{ top: 8, right: 8, left: 4, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) =>
                    v >= 10000 ? `${(v / 10000).toFixed(0)}万` : `${v}`
                  }
                />
                <Tooltip
                  formatter={(value: number) => formatCNY(value)}
                  contentStyle={{
                    borderRadius: 12,
                    borderColor: '#E2E8F0',
                    fontSize: 12,
                    color: '#0F172A',
                  }}
                />
                <Bar
                  dataKey="amount"
                  name="累计金额"
                  fill={CHART_COLORS.netWorth}
                  radius={[4, 4, 0, 0]}
                  barSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Growth Diary & Badges */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-8">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <BookOpen className="h-4 w-4 text-indigo-600" />
            <h2 className="text-sm font-bold text-slate-900">
              「{state.config.childName}」成长与家庭财务日记（最近 {state.diary.length} 条）
            </h2>
          </div>

          <div className="mt-4 max-h-96 space-y-3 overflow-y-auto pr-1">
            {state.diary.map((entry, idx) => (
              <div
                key={`${entry.turn}_${idx}`}
                className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3"
              >
                <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 shadow-2xs">
                  <CalendarDays className="h-3 w-3 text-indigo-500" />
                  {entry.ageLabel}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900">{entry.title}</span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                        entry.kind === 'stage'
                          ? 'bg-indigo-100 text-indigo-700'
                          : entry.kind === 'milestone'
                            ? 'bg-amber-100 text-amber-800'
                            : entry.kind === 'warning'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-slate-200/80 text-slate-600'
                      }`}
                    >
                      {entry.kind === 'stage'
                        ? '阶段里程碑'
                        : entry.kind === 'milestone'
                          ? '支线成就'
                          : entry.kind === 'warning'
                            ? '风险预警'
                            : '生活记录'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{entry.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Award className="h-4 w-4 text-amber-500" />
            <h2 className="text-sm font-bold text-slate-900">支线存钱成就墙</h2>
          </div>
          <div className="mt-4 space-y-3">
            {SIDE_MILESTONES.map((def) => {
              const ms = state.sideMilestones.find((m) => m.id === def.id);
              const done = Boolean(ms?.completed);
              return (
                <div
                  key={def.id}
                  className={`rounded-xl border p-3 ${
                    done ? 'border-emerald-200 bg-emerald-50/40' : 'border-slate-200 bg-slate-50/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900">{def.title}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        done ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      {done ? '已解锁' : '未达成'}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-600">{def.description}</p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
