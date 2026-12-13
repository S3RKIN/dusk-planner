/**
 * Вибір теми. Тема — це атрибут <html data-theme="..."> (кольори в tokens.css)
 * плюс налаштування снігу. Зберігається в localStorage — на кожному пристрої своя,
 * бо, наприклад, сніг на слабкому телефоні можна захотіти вимкнути лише там.
 */
import { useSyncExternalStore } from 'react';

export type ThemeId = 'dusk' | 'winter' | 'sage' | 'deep' | 'pastel' | 'latte' | 'sakura' | 'mist' | 'peach' | 'amber';

export interface ThemeInfo {
  id: ThemeId;
  name: string;
  hint: string;
  /** колір смуги браузера / статус-бару телефона */
  barColor: string;
  /** кілька кольорів для прев'ю в налаштуваннях */
  swatches: string[];
}

export const THEMES: ThemeInfo[] = [
  { id: 'dusk', name: 'Захід', hint: 'Індиго, фіолетовий і тепле сонце', barColor: '#12112a', swatches: ['#12112a', '#1e1d42', '#5b4ef0', '#c0577f', '#ffc06e'] },
  { id: 'winter', name: 'Зима', hint: 'Морозна ніч, місяць і сніг', barColor: '#0d1624', swatches: ['#0d1624', '#172840', '#3f7fd6', '#9fd2ff', '#eaf3ff'] },
  { id: 'sage', name: 'Шавлія', hint: 'Приглушені сіро-зелені відтінки', barColor: '#1f2a30', swatches: ['#2f3e46', '#354f52', '#52796f', '#84a98c', '#cad2c5'] },
  { id: 'deep', name: 'Глибина', hint: 'Бірюзові глибини й фіолетова ніч', barColor: '#191d30', swatches: ['#006466', '#144552', '#212f45', '#3e1f47', '#4d194d'] },
  { id: 'pastel', name: 'Пастель', hint: 'Світла: рожевий, лаванда, блакить', barColor: '#f8f1ff', swatches: ['#ffcbf2', '#ecbcfd', '#deaaff', '#d0d1ff', '#c0fdff'] },
  { id: 'latte', name: 'Латте', hint: 'Світла: вершки, карамель, кориця', barColor: '#f4ece4', swatches: ['#ede0d4', '#e6ccb2', '#ddb892', '#b08968', '#7f5539', '#9c6644'] },
  { id: 'sakura', name: 'Сакура', hint: 'Світла: ніжні рожеві відтінки', barColor: '#fff3f6', swatches: ['#ffe5ec', '#ffc2d1', '#ffb3c6', '#ff8fab', '#fb6f92'] },
  { id: 'mist', name: 'Туман', hint: 'Світла: сіро-зелений і ліловий попіл', barColor: '#e7eeeb', swatches: ['#c2d3cd', '#afbfc0', '#9fa4a9', '#847e89', '#56494c'] },
  { id: 'peach', name: 'Персик', hint: 'Світла: корал, персик, теплий крем', barColor: '#fbf1ee', swatches: ['#fec5bb', '#fcd5ce', '#f8edeb', '#d8e2dc', '#ffd7ba', '#fec89a'] },
  { id: 'amber', name: 'Бурштин', hint: 'Контрастна: нічний синій і помаранчевий', barColor: '#05070d', swatches: ['#000000', '#14213d', '#fca311', '#e5e5e5', '#ffffff'] },
];

export interface ThemeState {
  theme: ThemeId;
  /** сніг у зимовій темі */
  snow: boolean;
}

const KEY = 'dusk-planner:theme';
const DEFAULT: ThemeState = { theme: 'dusk', snow: true };

function read(): ThemeState {
  try {
    const v = { ...DEFAULT, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
    return THEMES.some((t) => t.id === v.theme) ? v : DEFAULT;
  } catch {
    return DEFAULT;
  }
}

let state = read();
const listeners = new Set<() => void>();

/** Застосовує тему до сторінки. Викликається до першого рендеру, щоб не було "блимання" кольорів. */
export function applyTheme(s: ThemeState = state) {
  const root = document.documentElement;
  if (s.theme === 'dusk') delete root.dataset.theme;
  else root.dataset.theme = s.theme;
  const bar = THEMES.find((t) => t.id === s.theme)!.barColor;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bar);
}

export function setTheme(patch: Partial<ThemeState>) {
  state = { ...state, ...patch };
  localStorage.setItem(KEY, JSON.stringify(state));
  applyTheme();
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Поточна тема як React-стан: компонент перемальовується при зміні. */
export function useTheme(): ThemeState {
  return useSyncExternalStore(subscribe, () => state);
}
