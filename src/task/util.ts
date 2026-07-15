export const fmt = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const parseD = (s: string): Date => new Date(s + 'T00:00:00');

export const today = (): string => fmt(new Date());

export const addDays = (d: Date | string, n: number): Date => {
  const r = new Date(typeof d === 'string' ? d + 'T00:00:00' : d.getTime());
  r.setDate(r.getDate() + n);
  return r;
};

export const diffDays = (a: string, b: string): number =>
  Math.round((parseD(b).getTime() - parseD(a).getTime()) / 86400000);

export const clamp = (v: number, a: number, b: number): number =>
  Math.max(a, Math.min(b, v));

export const uid = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : 'id-' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export const CATS = ['仕事', '個人', '学習', '健康', '買い物'];
export const PRIS = ['高', '中', '低'];
export const HORIZONS: ReadonlyArray<'年' | '四半期' | '月'> = ['年', '四半期', '月'];
export const CADENCES: ReadonlyArray<'日' | '週' | '月'> = ['日', '週', '月'];
export const PIPELINE_STAGES = ['リード', '商談中', '提案済み', '交渉中', 'クローズ'];

export const PC: Record<string, string> = {
  '高': '#f43f5e',
  '中': '#f59e0b',
  '低': '#10b981',
};

const DEPTH_COLOR = ['#6366f1', '#3b82f6', '#10b981', '#f59e0b', '#ec4899'];
const DEPTH_BG = ['#ffffff', '#eff6ff', '#f0fdf4', '#fffbeb', '#fdf2f8'];

export const depthColor = (d: number): string =>
  DEPTH_COLOR[Math.min(d, DEPTH_COLOR.length - 1)];

export const depthBg = (d: number): string =>
  DEPTH_BG[Math.min(d, DEPTH_BG.length - 1)];

export const THEMES = {
  blue: { p: '#3b82f6', s: '#1d4ed8', bg: '#eff6ff', ac: '#bfdbfe' },
  purple: { p: '#8b5cf6', s: '#6d28d9', bg: '#f5f3ff', ac: '#ddd6fe' },
  green: { p: '#10b981', s: '#059669', bg: '#ecfdf5', ac: '#a7f3d0' },
  rose: { p: '#f43f5e', s: '#be123c', bg: '#fff1f2', ac: '#fecdd3' },
} as const;

export type ThemeKey = keyof typeof THEMES;
export type Theme = (typeof THEMES)[ThemeKey];

export const getXY = (e: PointerEvent | React.PointerEvent): { x: number; y: number } => ({
  x: e.clientX,
  y: e.clientY,
});

export const LABEL_W = 220;
export const DAY_W = 40;
export const ROW_H = 50;
