import type { ChildTalentId } from '../types/game';

export interface TalentMeta {
  id: ChildTalentId;
  emoji: string;
  name: string;
  masterTitle: string;
  colorClass: string;
}

export const TALENTS: Record<ChildTalentId, TalentMeta> = {
  science: {
    id: 'science',
    emoji: '🧠',
    name: '科学小脑瓜',
    masterTitle: '少年科学家',
    colorClass: 'bg-indigo-100 text-indigo-700',
  },
  art: {
    id: 'art',
    emoji: '🎨',
    name: '艺术灵感',
    masterTitle: '青年艺术家',
    colorClass: 'bg-pink-100 text-pink-700',
  },
  sport: {
    id: 'sport',
    emoji: '🏅',
    name: '元气健将',
    masterTitle: '运动健将',
    colorClass: 'bg-emerald-100 text-emerald-700',
  },
  finance: {
    id: 'finance',
    emoji: '💼',
    name: '小小财商',
    masterTitle: '少年理财家',
    colorClass: 'bg-amber-100 text-amber-800',
  },
  social: {
    id: 'social',
    emoji: '☀️',
    name: '社牛小太阳',
    masterTitle: '人气小太阳',
    colorClass: 'bg-orange-100 text-orange-700',
  },
};

export const TALENT_LIST: TalentMeta[] = [
  TALENTS.science,
  TALENTS.art,
  TALENTS.sport,
  TALENTS.finance,
  TALENTS.social,
];

export const TALENT_UNLOCK_THRESHOLD = 18;
export const TALENT_MASTER_THRESHOLD = 42;

export function createInitialTalents(): Record<ChildTalentId, number> {
  return {
    science: 0,
    art: 0,
    sport: 0,
    finance: 0,
    social: 0,
  };
}
