export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function round4(value: number): number {
  return Math.round((value + Number.EPSILON) * 10000) / 10000;
}

export function roundToHundred(value: number): number {
  return Math.round(value / 100) * 100;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function formatCNY(amount: number, showDecimals = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('zh-CN', {
    style: 'currency',
    currency: 'CNY',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(safe);
}

export function formatSignedCNY(amount: number): string {
  const rounded = Math.round(amount);
  if (rounded > 0) return `+${formatCNY(rounded)}`;
  if (rounded < 0) return `-${formatCNY(Math.abs(rounded))}`;
  return formatCNY(0);
}

export function formatPercent(rate: number, showSign = true): string {
  const pct = (rate * 100).toFixed(2);
  if (showSign && rate > 0) return `+${pct}%`;
  return `${pct}%`;
}

export function formatTurnAge(turn: number): string {
  if (turn <= 1) return '孕早期';
  if (turn === 2) return '孕晚期';
  if (turn > 38) return '18岁成年';
  const offset = turn - 3; // 0 => 0岁上半, 1 => 0岁下半, ..., 35 => 17岁下半
  const years = Math.floor(offset / 2);
  const half = offset % 2 === 0 ? '上半' : '下半';
  return `${years}岁${half}`;
}
