import { useState } from 'react';
import { CITIES } from '../data/cities';
import { getStageForTurn, TOTAL_TURNS } from '../data/stages';
import { TALENT_LIST, TALENT_MASTER_THRESHOLD, TALENT_UNLOCK_THRESHOLD } from '../data/talents';
import { useGameStore } from '../store/useGameStore';
import type { StageId } from '../types/game';
import { formatCNY, formatTurnAge } from '../utils/format';
import { type ChildMood, CuteChildAvatar } from './CuteChildAvatar';

const STAGE_VISUALS: Record<
  StageId,
  {
    bgClass: string;
    badgeClass: string;
    happyQuote: string;
    normalQuote: string;
    tiredQuote: string;
    patQuote: string;
  }
> = {
  pregnancy: {
    bgClass: 'from-rose-50 via-amber-50/70 to-orange-50/50 border-rose-200/70',
    badgeClass: 'bg-rose-100 text-rose-700',
    happyQuote: '咚咚咚～我在肚子里轻轻踢了你一下！期待和爸爸妈妈见面！',
    normalQuote: '爸爸妈妈记得按时产检，帮我攒好待产包和月嫂钱呀～',
    tiredQuote: '别太熬夜啦，妈妈休息好我才能长得更结实！',
    patQuote: '隔着肚皮感受到摸摸啦！咕噜咕噜好暖和～',
  },
  infant: {
    bgClass: 'from-amber-50 via-yellow-50/70 to-emerald-50/40 border-amber-200/70',
    badgeClass: 'bg-amber-100 text-amber-800',
    happyQuote: '咿呀呀～今天学会翻身啦！喝完奶要抱抱举高高！',
    normalQuote: '奶粉和纸尿裤消耗得好快呀，辛苦爸爸妈妈啦！',
    tiredQuote: '呜呜有点想爸爸妈妈陪我玩，不要一直加班嘛…',
    patQuote: '咯咯咯～最喜欢爸爸妈妈摸摸头和举高高啦！',
  },
  kindergarten: {
    bgClass: 'from-sky-50 via-cyan-50/70 to-emerald-50/50 border-sky-200/70',
    badgeClass: 'bg-sky-100 text-sky-700',
    happyQuote: '今天在幼儿园得了小红花！周末能去公园吹泡泡吗？',
    normalQuote: '老师说我画画有进步！每天背小书包上学好开心～',
    tiredQuote: '最近好久没一起讲绘本故事了，晚上陪陪我好不好？',
    patQuote: '嘿嘿！戴上我的小黄帽，今天也要元气满满！',
  },
  primary: {
    bgClass: 'from-indigo-50 via-sky-50/70 to-violet-50/50 border-indigo-200/70',
    badgeClass: 'bg-indigo-100 text-indigo-700',
    happyQuote: '戴上红领巾啦！这学期想学游泳，还想和你们一起去科技馆！',
    normalQuote: '作业写完咯～听说小学这 6 年很长，我们一起加油存钱！',
    tiredQuote: '感觉家里最近气氛好紧张，大家都要注意休息呀。',
    patQuote: '我已经是小学生啦！摸摸头会长得更高哦～',
  },
  middle: {
    bgClass: 'from-violet-50 via-indigo-50/60 to-sky-50/50 border-violet-200/70',
    badgeClass: 'bg-violet-100 text-violet-700',
    happyQuote: '个子一下子蹿高了！期中考试进步了十名，谢谢你们一直支持我！',
    normalQuote: '初中功课变难了，不过我有信心稳住节奏，冲刺中考！',
    tiredQuote: '压力有点大…周末别光聊成绩，一起吃顿好吃的放松下吧。',
    patQuote: '哎呀发型都摸乱啦…不过谢谢爸妈一直给我打气！',
  },
  high_college: {
    bgClass: 'from-emerald-50 via-teal-50/60 to-indigo-50/50 border-emerald-200/70',
    badgeClass: 'bg-emerald-100 text-emerald-700',
    happyQuote: '离 18 岁和理想大学越来越近了！谢谢你们这十几年来的托举！',
    normalQuote: '高中最后冲刺阶段！攒够大学启动金，我就能安心迈向新世界啦！',
    tiredQuote: '这几年你们太辛苦了，等我上大学一定自己勤工俭学分担！',
    patQuote: '马上就满 18 岁啦，我会带着你们的爱勇敢去闯！',
  },
};

export function ChildStageHero() {
  const { state } = useGameStore();
  const [patKey, setPatKey] = useState(0);
  const [patted, setPatted] = useState(false);

  if (!state) return null;

  const stage = getStageForTurn(state.turn);
  const visual = STAGE_VISUALS[stage.id];
  const progressPct = Math.min(100, Math.round(((state.turn - 1) / TOTAL_TURNS) * 100));
  const isLowEnergy = state.energy < 20;

  const mood: ChildMood = patted
    ? 'happy'
    : isLowEnergy || state.happiness < 45
      ? 'sad'
      : state.happiness >= 72
        ? 'happy'
        : 'normal';

  const quote = patted
    ? visual.patQuote
    : mood === 'sad'
      ? visual.tiredQuote
      : mood === 'happy'
        ? visual.happyQuote
        : visual.normalQuote;

  const handlePat = () => {
    setPatKey((k) => k + 1);
    setPatted(true);
    window.setTimeout(() => setPatted(false), 1800);
  };

  return (
    <section
      className={`rounded-3xl border-2 bg-gradient-to-br p-5 shadow-xs transition-colors ${visual.bgClass}`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {/* Interactive Cute Growing Child Avatar + Speech Bubble */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={handlePat}
            title="点一点摸摸头互动～"
            className="group relative shrink-0 rounded-full transition-transform hover:scale-105 active:scale-95 focus:outline-none"
          >
            <CuteChildAvatar
              stage={state.turn > TOTAL_TURNS ? 'graduate' : stage.id}
              mood={mood}
              size={98}
              className="drop-shadow-sm"
            />
            {patKey > 0 && patted && (
              <span
                key={patKey}
                className="animate-heart-pop pointer-events-none absolute -top-2 right-1 text-xl"
              >
                💖
              </span>
            )}
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-bold text-slate-500 shadow-2xs transition group-hover:text-indigo-600">
              点我摸摸头
            </span>
          </button>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-black text-slate-900">
                {state.config.childName} · {formatTurnAge(state.turn)}
              </h1>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${visual.badgeClass}`}>
                第 {stage.index + 1}/6 关 · {stage.name}
              </span>
              <span className="rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                {CITIES[state.config.cityTier].name}
              </span>
              <span
                title={state.birthTrait.description}
                className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-800"
              >
                {state.birthTrait.emoji} {state.birthTrait.name}
              </span>
            </div>

            {/* Speech Bubble */}
            <div className="mt-2 inline-block rounded-2xl rounded-tl-sm bg-white/90 px-3.5 py-2 text-xs font-medium text-slate-700 shadow-2xs">
              “{quote}”
            </div>
          </div>
        </div>

        {/* Turn Progress Pill */}
        <div className="shrink-0 rounded-2xl bg-white/80 px-3.5 py-2.5 text-right sm:min-w-[144px]">
          <div className="text-[11px] font-bold text-slate-500">18 岁成长进度</div>
          <div className="mt-0.5 text-sm font-black tabular-nums text-indigo-700">
            {Math.min(state.turn, TOTAL_TURNS)} / {TOTAL_TURNS} 半年
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Turn Fortune / Random World Weather Banner */}
      <div
        className={`mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-3.5 py-2 text-xs ${
          state.currentFortune.tone === 'challenge'
            ? 'border-amber-300 bg-amber-50/90 text-amber-900'
            : state.currentFortune.tone === 'wild'
              ? 'border-fuchsia-200 bg-fuchsia-50/80 text-fuchsia-900'
              : 'border-emerald-200 bg-emerald-50/80 text-emerald-900'
        }`}
      >
        <div className="flex items-center gap-1.5">
          <span className="text-sm">{state.currentFortune.emoji}</span>
          <strong className="font-extrabold">
            本半年运势 · {state.currentFortune.name}：
          </strong>
          <span>{state.currentFortune.description}</span>
        </div>
      </div>

      {/* 4 Big Intuitive Game Stats */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-2xl bg-white/90 px-3.5 py-2.5 shadow-2xs">
          <div className="text-[11px] font-bold text-slate-500">🪙 手里现金</div>
          <div className="mt-0.5 text-lg font-black tabular-nums text-slate-900">
            {formatCNY(state.cash)}
          </div>
          {state.debt > 0 && (
            <div className="text-[10px] font-bold text-rose-600">
              ⚠️ 欠债 {formatCNY(state.debt)}
            </div>
          )}
        </div>

        <div
          className={`rounded-2xl px-3.5 py-2.5 shadow-2xs ${
            isLowEnergy ? 'border border-rose-300 bg-rose-50' : 'bg-white/90'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
            <span>⚡ 体力值</span>
            <span className={isLowEnergy ? 'text-rose-600' : 'text-slate-700'}>
              {state.energy}/100
            </span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className={`h-full rounded-full transition-all ${
                isLowEnergy ? 'bg-rose-500' : state.energy < 35 ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
              style={{ width: `${state.energy}%` }}
            />
          </div>
          {isLowEnergy && (
            <div className="mt-1 text-[10px] font-bold text-rose-600">太累啦！快点回血卡</div>
          )}
        </div>

        <div className="rounded-2xl bg-white/90 px-3.5 py-2.5 shadow-2xs">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
            <span>🌟 孩子成长</span>
            <span className="text-indigo-700">{state.growth}</span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-indigo-500 transition-all"
              style={{ width: `${state.growth}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl bg-white/90 px-3.5 py-2.5 shadow-2xs">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
            <span>💖 孩子快乐</span>
            <span className="text-rose-600">{state.happiness}</span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-rose-400 transition-all"
              style={{ width: `${state.happiness}%` }}
            />
          </div>
        </div>
      </div>

      {/* Awakened Open-World Child Talents */}
      {(() => {
        const activeTalents = TALENT_LIST.filter((t) => (state.talents[t.id] ?? 0) >= 8).sort(
          (a, b) => (state.talents[b.id] ?? 0) - (state.talents[a.id] ?? 0),
        );
        if (activeTalents.length === 0) return null;
        return (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-500">✨ 已萌芽天赋：</span>
            {activeTalents.map((t) => {
              const score = state.talents[t.id] ?? 0;
              const isMaster = score >= TALENT_MASTER_THRESHOLD;
              const isUnlocked = score >= TALENT_UNLOCK_THRESHOLD;
              return (
                <span
                  key={t.id}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold shadow-2xs ${t.colorClass}`}
                >
                  <span>{t.emoji}</span>
                  <span>{isMaster ? `${t.masterTitle} 👑` : isUnlocked ? t.name : `${t.name}萌芽`}</span>
                  <span className="opacity-75 tabular-nums">{score}</span>
                </span>
              );
            })}
          </div>
        );
      })()}
    </section>
  );
}
