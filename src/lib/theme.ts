/**
 * Вибір теми. Тема — це атрибут <html data-theme="..."> (кольори в tokens.css)
 * плюс налаштування снігу. Зберігається в localStorage — на кожному пристрої своя,
 * бо, наприклад, сніг на слабкому телефоні можна захотіти вимкнути лише там.
 */
import { useSyncExternalStore } from 'react';
import type { ParticleKind } from '../components/Particles';

export type ThemeId = 'dusk' | 'dusk-sea' | 'dusk-road' | 'dusk-field' | 'dusk-roofs' | 'dusk-lake' | 'summer2' | 'summerNight' | 'japan' | 'autumn' | 'autumn-forest' | 'autumn-pumpkins' | 'autumn-lake' | 'autumn-mill' | 'rain' | 'rain-street' | 'rain-forest' | 'rain-tram' | 'rain-pond' | 'rain-garden' | 'winter' | 'winter-park' | 'winter-cabin' | 'winter-rink' | 'winter-village' | 'winter-lift' | 'winter-fox' | 'sage' | 'sage-forest' | 'sage-garden' | 'sage-lake' | 'sage-falls' | 'deep' | 'pastel' | 'pastel-islands' | 'pastel-town' | 'pastel-night' | 'pastel-whale' | 'latte' | 'latte-cafe' | 'latte-dunes' | 'latte-wheat' | 'latte-room' | 'sakura' | 'sakura-pagoda' | 'sakura-river' | 'sakura-train' | 'mist' | 'mist-moor' | 'mist-bridge' | 'mist-harbor' | 'mist-windmill' | 'peach' | 'peach-orchard' | 'peach-beach' | 'peach-balloons' | 'peach-lagoon' | 'deep-fungi' | 'deep-sea' | 'deep-aurora' | 'deep-waves' | 'deep-crystal' | 'amber' | 'amber-city' | 'amber-fire' | 'amber-lighthouse' | 'amber-meteor';

export interface ThemeInfo {
  id: ThemeId;
  name: string;
  hint: string;
  /** колір смуги браузера / статус-бару телефона */
  barColor: string;
  /** кілька кольорів для прев'ю в налаштуваннях */
  swatches: string[];
  /** анімовані частинки цієї теми (якщо є) */
  particles?: ParticleKind;
}

export const THEMES: ThemeInfo[] = [
  { id: 'dusk', name: 'Захід', hint: 'Індиго, фіолетовий і тепле сонце', barColor: '#12112a', swatches: ['#12112a', '#1e1d42', '#5b4ef0', '#c0577f', '#ffc06e'] },
  { id: 'dusk-sea', name: 'Захід: море', hint: 'Ретро-сонце над морем і вітрильник', barColor: '#12112a', swatches: ['#14123a', '#8c3f78', '#f38a5a', '#ffd890', '#1a0f2e'] },
  { id: 'dusk-road', name: 'Захід: дорога', hint: 'Шосе, пальми й машина в ретро-заході', barColor: '#12112a', swatches: ['#3a2463', '#c0577f', '#ffc97a', '#e2556b', '#22142e'] },
  { id: 'dusk-field', name: 'Захід: поле', hint: 'Висока трава, самотнє дерево й світлячки', barColor: '#12112a', swatches: ['#3a2463', '#8c3f78', '#f8935a', '#4a2350', '#1a0f2e'], particles: 'fireflies' },
  { id: 'dusk-roofs', name: 'Захід: дахи', hint: 'Дахи міста, білизна на мотузці й кіт', barColor: '#12112a', swatches: ['#14123a', '#c0577f', '#ffc97a', '#5b4ef0', '#1a0f2e'] },
  { id: 'dusk-lake', name: 'Захід: озеро', hint: 'Гори в озері, очерет і ключ птахів', barColor: '#12112a', swatches: ['#3a2463', '#5a2a62', '#f38a5a', '#ffd890', '#1a0f2e'] },
  { id: 'winter', name: 'Зима', hint: 'Морозна ніч, місяць і сніг', barColor: '#0d1624', swatches: ['#0d1624', '#172840', '#3f7fd6', '#9fd2ff', '#eaf3ff'], particles: 'snow' },
  { id: 'winter-park', name: 'Зима: парк', hint: 'Засніжене дерево, лавочка й теплий ліхтар', barColor: '#0d1624', swatches: ['#0d1624', '#1c3a66', '#e6f0ff', '#b9cdea', '#ffd24d'], particles: 'snow' },
  { id: 'winter-cabin', name: 'Зима: хатинка', hint: 'Хатинка в засніженому лісі, дим з димаря', barColor: '#0d1624', swatches: ['#0f1f3a', '#16303f', '#5a3a2e', '#ffd27a', '#e6f0ff'], particles: 'snow' },
  { id: 'winter-rink', name: 'Зима: ковзанка', hint: 'Замерзле озеро, гірлянда й ковзанярі', barColor: '#0d1624', swatches: ['#0f1f3a', '#9cc3ea', '#ff8a8a', '#ffd27a', '#8ae0ff'], particles: 'snow' },
  { id: 'winter-village', name: 'Зима: містечко', hint: 'Святкова площа з ялинкою, вогники у вікнах', barColor: '#0d1624', swatches: ['#0f1f3a', '#6b4a5e', '#1f5a46', '#ffd27a', '#ff6f7a'], particles: 'snow' },
  { id: 'winter-lift', name: 'Зима: підйомник', hint: 'Нічні гори й кабінки підйомника', barColor: '#0d1624', swatches: ['#0f1f3a', '#3d5a85', '#e6f0ff', '#c8324a', '#ffd27a'], particles: 'snow' },
  { id: 'winter-fox', name: 'Зима: лисиця', hint: 'Місячна галявина, берізки й лисиця', barColor: '#0d1624', swatches: ['#0f1f3a', '#4d6c99', '#e6f0ff', '#e9742f', '#e8e4dc'], particles: 'snow' },
  { id: 'summer2', name: 'Літо', hint: 'Світла: захід над озером і пікнік', barColor: '#fbf0f3', swatches: ['#a993d2', '#ee9fc2', '#ffbc8e', '#9aa062', '#3d5037', '#fbeef4'] },
  { id: 'summerNight', name: 'Літо: ніч', hint: 'Сутінки над озером, місяць, ліхтарик і світлячки', barColor: '#14163a', swatches: ['#14163a', '#3d2d6a', '#b4637c', '#ffc95c', '#e8e36a'], particles: 'fireflies' },
  { id: 'japan', name: 'Японія', hint: 'Гора на рожевому заході й пелюстки сакури', barColor: '#1f2530', swatches: ['#e9c6b8', '#f09b98', '#e57f8e', '#929bab', '#4d5867', '#2a313d'], particles: 'petals' },
  { id: 'autumn', name: 'Осінь', hint: 'Захід, ліхтар і жовте листя', barColor: '#1a100c', swatches: ['#ff4800', '#ff6d00', '#ff9100', '#ffaa00', '#ffb600'], particles: 'leaves' },
  { id: 'autumn-forest', name: 'Осінь: ліс', hint: 'Лісова стежка, гриби й їжачок', barColor: '#1a100c', swatches: ['#2a0f2e', '#ff6d00', '#ffb600', '#6a3a20', '#d93a1a'], particles: 'leaves' },
  { id: 'autumn-pumpkins', name: 'Осінь: гарбузи', hint: 'Гарбузове поле, ліхтарі-гарбузи й опудало', barColor: '#1a100c', swatches: ['#2a0f2e', '#ff8a1a', '#ffd24d', '#8a2a1a', '#4a5a20'], particles: 'leaves' },
  { id: 'autumn-lake', name: 'Осінь: озеро', hint: 'Клени над озером, пристань і човен', barColor: '#1a100c', swatches: ['#2a0f2e', '#a8322a', '#ff9100', '#8a3a1a', '#ffb600'], particles: 'leaves' },
  { id: 'autumn-mill', name: 'Осінь: млин', hint: 'Водяний млин з колесом над річкою', barColor: '#1a100c', swatches: ['#2a0f2e', '#7a3a1a', '#7a6a60', '#ffd24d', '#ff6d00'], particles: 'leaves' },
  { id: 'rain', name: 'Дощ', hint: 'Злива, калюжі й теплий ліхтар', barColor: '#011f38', swatches: ['#012a4a', '#01497c', '#2c7da0', '#61a5c2', '#a9d6e5'], particles: 'rain' },
  { id: 'rain-street', name: 'Дощ: вулиця', hint: 'Нічна вулиця, неонова вивіска й парасольки', barColor: '#011f38', swatches: ['#011f38', '#13293f', '#ffd27a', '#ff6fa8', '#e2556b'], particles: 'rain' },
  { id: 'rain-forest', name: 'Дощ: ліс', hint: 'Ялини в тумані й струмок', barColor: '#011f38', swatches: ['#12283f', '#2a4a66', '#173450', '#0b1f33', '#a9d6e5'], particles: 'rain' },
  { id: 'rain-tram', name: 'Дощ: трамвай', hint: 'Трамвай їде мокрою вулицею', barColor: '#011f38', swatches: ['#011f38', '#102438', '#f2c14e', '#c8324a', '#ffd27a'], particles: 'rain' },
  { id: 'rain-pond', name: 'Дощ: ставок', hint: 'Кола від крапель, латаття й жабка', barColor: '#011f38', swatches: ['#12283f', '#2a5070', '#3a8a5a', '#ffb3cc', '#a9d6e5'], particles: 'rain' },
  { id: 'rain-garden', name: 'Дощ: сад', hint: 'Гортензії, світле вікно й равлик', barColor: '#011f38', swatches: ['#011f38', '#1f3e5c', '#7a8ae8', '#c07ad8', '#ffd27a'], particles: 'rain' },
  { id: 'sage', name: 'Шавлія', hint: 'Приглушені сіро-зелені відтінки', barColor: '#1f2a30', swatches: ['#2f3e46', '#354f52', '#52796f', '#84a98c', '#cad2c5'] },
  { id: 'sage-forest', name: 'Шавлія: туманний ліс', hint: 'Ряди ялин, туман і бліде сонце', barColor: '#1f2a30', swatches: ['#354f52', '#52796f', '#86a394', '#a9bdb0', '#e6ebe2'] },
  { id: 'sage-garden', name: 'Шавлія: дзен-сад', hint: 'Гравій, камені, кам\'яний ліхтар і бамбук', barColor: '#1f2a30', swatches: ['#2f3e46', '#52796f', '#84a98c', '#d9e0d4', '#ffd98a'], particles: 'sageLeaves' },
  { id: 'sage-lake', name: 'Шавлія: озеро', hint: 'Гори в серпанку, човен і очерет', barColor: '#1f2a30', swatches: ['#2f3e46', '#52796f', '#7f9c8e', '#a3b8aa', '#c3cfc1'] },
  { id: 'sage-falls', name: 'Шавлія: водоспад', hint: 'Скелі, ялини й вода, що спадає в чашу', barColor: '#1f2a30', swatches: ['#354f52', '#52796f', '#84a98c', '#cfded6', '#ffffff'] },
  { id: 'deep', name: 'Глибина', hint: 'Бірюзові глибини й фіолетова ніч', barColor: '#191d30', swatches: ['#006466', '#144552', '#212f45', '#3e1f47', '#4d194d'] },
  // варіанти "Глибини" з живими пейзажами — щоб обрати, які лишити
  { id: 'deep-fungi', name: 'Глибина: грибний ліс', hint: 'Гігантські світні гриби й спори в повітрі', barColor: '#191d30', swatches: ['#12081f', '#3e1f47', '#0b6e70', '#17c3b2', '#7ff5e6'], particles: 'spores' },
  { id: 'deep-sea', name: 'Глибина: глибоке море', hint: 'Промені крізь воду, медузи й бульбашки', barColor: '#191d30', swatches: ['#1f8a8f', '#0a2d47', '#16a37f', '#9b4dca', '#c18ef0'], particles: 'bubbles' },
  { id: 'deep-aurora', name: 'Глибина: північне сяйво', hint: 'Сяйво над фіордом і будиночок з вогником', barColor: '#191d30', swatches: ['#03050f', '#0a1430', '#3ff5c8', '#aa6ee6', '#ffc46b'] },
  { id: 'deep-waves', name: 'Глибина: світні хвилі', hint: 'Нічний пляж, хвилі спалахують бірюзовим', barColor: '#191d30', swatches: ['#03050f', '#23194a', '#101a3a', '#3ff5e0', '#e8f4ff'] },
  { id: 'deep-crystal', name: 'Глибина: кришталева печера', hint: 'Кристали, підземне озеро й краплі', barColor: '#191d30', swatches: ['#05030c', '#1d1236', '#7ff5e6', '#9b4dca', '#e3a6ff'] },
  { id: 'pastel', name: 'Пастель', hint: 'Світла: рожевий, лаванда, блакить', barColor: '#f8f1ff', swatches: ['#ffcbf2', '#ecbcfd', '#deaaff', '#d0d1ff', '#c0fdff'] },
  { id: 'pastel-islands', name: 'Пастель: хмарні острови', hint: 'Острови в небі, замок, водоспад і веселка', barColor: '#f8f1ff', swatches: ['#c0fdff', '#d0d1ff', '#ffcbf2', '#c2a9e0', '#9be3b5'] },
  { id: 'pastel-town', name: 'Пастель: містечко', hint: 'Кольорові будиночки над каналом і човники', barColor: '#f8f1ff', swatches: ['#ffcbf2', '#d0d1ff', '#b8f2d8', '#ffe1b8', '#bfe3ff'] },
  { id: 'pastel-night', name: 'Пастель: зоряна ніч', hint: 'Лавандова ніч, місяць, падаючі зорі й світлячки', barColor: '#f8f1ff', swatches: ['#7e78c2', '#a796dc', '#e3b8ea', '#9d7fc9', '#ffe08a'], particles: 'fireflies' },
  { id: 'pastel-whale', name: 'Пастель: кит у хмарах', hint: 'Лавандовий кит пливе крізь хмари', barColor: '#f8f1ff', swatches: ['#c0fdff', '#d0d1ff', '#b3a6ef', '#fff0fb', '#ffcbf2'] },
  { id: 'latte', name: 'Латте', hint: 'Світла: вершки, карамель, кориця', barColor: '#f4ece4', swatches: ['#ede0d4', '#e6ccb2', '#ddb892', '#b08968', '#7f5539', '#9c6644'] },
  { id: 'latte-cafe', name: 'Латте: кав\'ярня', hint: 'Вітрина, маркіза, гірлянда й пара над чашками', barColor: '#f4ece4', swatches: ['#f1dcc4', '#ffe3b0', '#b57d58', '#9c6644', '#3b2a1e'] },
  { id: 'latte-dunes', name: 'Латте: дюни', hint: 'Карамельні дюни, низьке сонце й караван', barColor: '#f4ece4', swatches: ['#fbe6c8', '#e9c497', '#ddb085', '#b88a5f', '#3b2a1e'] },
  { id: 'latte-wheat', name: 'Латте: пшениця', hint: 'Пшеничне поле, комора й копиці', barColor: '#f4ece4', swatches: ['#f8ecdc', '#e3bf73', '#c99744', '#a65a3d', '#7f5539'] },
  { id: 'latte-room', name: 'Латте: затишна кімната', hint: 'Книжки, крісло з котом, торшер і сніг за вікном', barColor: '#f4ece4', swatches: ['#efe2d5', '#d9a07a', '#a85d43', '#2c3350', '#ffd58a'] },
  { id: 'sakura', name: 'Сакура', hint: 'Світла: ніжні рожеві відтінки й пелюстки', barColor: '#fff3f6', swatches: ['#ffe5ec', '#ffc2d1', '#ffb3c6', '#ff8fab', '#fb6f92'], particles: 'petals' },
  { id: 'sakura-pagoda', name: 'Сакура: пагода', hint: 'Пагода в квітучому саду, кам’яні ліхтарі', barColor: '#fff3f6', swatches: ['#ffe5ec', '#ffb3c6', '#c84a5e', '#cfe8c9', '#ffd98a'], particles: 'petals' },
  { id: 'sakura-river', name: 'Сакура: річка', hint: 'Червоний місток, пелюстки пливуть за течією', barColor: '#fff3f6', swatches: ['#ffe5ec', '#ff8fab', '#c8324a', '#b6d3f5', '#cfe8c9'], particles: 'petals' },
  { id: 'sakura-train', name: 'Сакура: поїзд', hint: 'Поїзд їде віадуком серед квітучих пагорбів', barColor: '#fff3f6', swatches: ['#ffd6e2', '#ffc2d6', '#e8d3dd', '#fb6f92', '#d7e8cf'], particles: 'petals' },
  { id: 'mist', name: 'Туман', hint: 'Світла: сіро-зелений і ліловий попіл', barColor: '#e7eeeb', swatches: ['#c2d3cd', '#afbfc0', '#9fa4a9', '#847e89', '#56494c'] },
  { id: 'mist-moor', name: 'Туман: вересова пустка', hint: 'Верес, стоячі камені й самотнє дерево', barColor: '#e7eeeb', swatches: ['#e7eeeb', '#c2d3cd', '#988fa0', '#6f6677', '#56494c'] },
  { id: 'mist-bridge', name: 'Туман: старий міст', hint: 'Кам\'яний міст над річкою і ліхтар', barColor: '#e7eeeb', swatches: ['#e7eeeb', '#c2d3cd', '#847e89', '#56494c', '#ffd27a'] },
  { id: 'mist-harbor', name: 'Туман: гавань', hint: 'Пірс, вітрильник, маяк і чайки', barColor: '#e7eeeb', swatches: ['#e7eeeb', '#c9d5d2', '#8f9da0', '#56494c', '#fff4c2'] },
  { id: 'mist-windmill', name: 'Туман: вітряк', hint: 'Лавандове поле і вітряк, що крутиться', barColor: '#e7eeeb', swatches: ['#e7eeeb', '#a3ad9f', '#a99bbf', '#7b6a96', '#56494c'] },
  { id: 'peach', name: 'Персик', hint: 'Світла: корал, персик, теплий крем', barColor: '#fbf1ee', swatches: ['#fec5bb', '#fcd5ce', '#f8edeb', '#d8e2dc', '#ffd7ba', '#fec89a'] },
  { id: 'peach-orchard', name: 'Персик: сад', hint: 'Персикові дерева, гойдалка, метелики й пелюстки', barColor: '#fbf1ee', swatches: ['#fcd5ce', '#d8e2dc', '#9cbf8f', '#f7a58f', '#c0603f'], particles: 'petals' },
  { id: 'peach-beach', name: 'Персик: пляж', hint: 'Кораловий захід, пальми, хвилі й чайки', barColor: '#fbf1ee', swatches: ['#f9c6b5', '#ffeedd', '#e9a593', '#fbe1c8', '#6f9e6b'] },
  { id: 'peach-balloons', name: 'Персик: повітряні кулі', hint: 'Кулі над клаптиковими полями й хмари', barColor: '#fbf1ee', swatches: ['#fbd3c8', '#f8edeb', '#e07a5f', '#fec89a', '#d8e2dc'] },
  { id: 'peach-lagoon', name: 'Персик: коралова лагуна', hint: 'Корали, рибки, промені крізь воду й бульбашки', barColor: '#fbf1ee', swatches: ['#d7efe9', '#93cbc6', '#e07a5f', '#fec5bb', '#fbe4cc'], particles: 'bubbles' },
  { id: 'amber', name: 'Бурштин', hint: 'Контрастна: нічний синій і помаранчевий', barColor: '#05070d', swatches: ['#000000', '#14213d', '#fca311', '#e5e5e5', '#ffffff'] },
  // варіанти "Бурштину" з живими пейзажами — щоб обрати, який лишити
  { id: 'amber-city', name: 'Бурштин: місто', hint: 'Нічне місто: вікна вмикаються, відблиски на воді', barColor: '#05070d', swatches: ['#05070d', '#0f1a33', '#fca311', '#ffe8b8', '#ff4f3a'] },
  { id: 'amber-fire', name: 'Бурштин: багаття', hint: 'Гори, намет і багаття з іскрами', barColor: '#05070d', swatches: ['#05070d', '#16223f', '#ff7b00', '#fca311', '#fff1c1'], particles: 'embers' },
  { id: 'amber-lighthouse', name: 'Бурштин: маяк', hint: 'Маяк на скелі, промінь над нічним морем', barColor: '#05070d', swatches: ['#05070d', '#0e1c3a', '#d97f0f', '#e5e5e5', '#ffe8b8'] },
  { id: 'amber-meteor', name: 'Бурштин: метеори', hint: 'Пустеля, Чумацький шлях і метеори', barColor: '#05070d', swatches: ['#05070d', '#1d2b4f', '#6f7fae', '#fca311', '#ffffff'] },
];

/** Сім'я тем: базова тема і її живі варіанти ("Зима", "Зима: парк", ...). */
export interface ThemeFamily {
  key: string;
  name: string;
  themes: ThemeInfo[];
}

/** До якої сім'ї належить тема: частина id до дефіса; обидва "Літа" — одна сім'я. */
const familyKey = (id: ThemeId) => (id === 'summer2' || id === 'summerNight' ? 'summer' : id.split('-')[0]);

/** Теми, згруповані в сім'ї, у порядку списку THEMES. Назва сім'ї — назва її першої (базової) теми. */
export const THEME_FAMILIES: ThemeFamily[] = (() => {
  const map = new Map<string, ThemeFamily>();
  for (const t of THEMES) {
    const key = familyKey(t.id);
    if (!map.has(key)) map.set(key, { key, name: t.name.split(':')[0], themes: [] });
    map.get(key)!.themes.push(t);
  }
  return [...map.values()];
})();

export const familyOf = (id: ThemeId) => THEME_FAMILIES.find((f) => f.themes.some((t) => t.id === id))!;

export interface ThemeState {
  theme: ThemeId;
  /** анімація частинок (сніг, листя, пелюстки) у темах, де вона є */
  particles: boolean;
  /** частинки лише на фоні: за картками, панелями й шапкою дня, а не поверх них */
  particlesBehind: boolean;
  /** ефект скла: пейзаж теми — розмитим фоном на весь екран, картки напівпрозорі */
  glass: boolean;
}

const KEY = 'dusk-planner:theme';
const DEFAULT: ThemeState = { theme: 'dusk', particles: true, particlesBehind: false, glass: false };

function read(): ThemeState {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    // раніше перемикач називався snow — переносимо старе значення
    if (saved.particles === undefined && saved.snow !== undefined) saved.particles = saved.snow;
    // першу літню тему прибрано — хто її обрав, отримує нову (id лишився summer2)
    if (saved.theme === 'summer') saved.theme = 'summer2';
    if (saved.theme === 'amber-synth') saved.theme = 'amber'; // варіант синтвейву прибрано
    if ((saved.theme as string) === 'autumn-hills') saved.theme = 'autumn'; // варіант з пагорбами прибрано
    if ((saved.theme as string) === 'sakura-lanterns') saved.theme = 'sakura'; // варіант ханамі прибрано
    if ((saved.theme as string) === 'pastel-unicorn') saved.theme = 'pastel'; // варіант з єдинорогом прибрано
    const v: ThemeState = {
      theme: saved.theme ?? DEFAULT.theme,
      particles: saved.particles ?? DEFAULT.particles,
      particlesBehind: saved.particlesBehind ?? DEFAULT.particlesBehind,
      glass: saved.glass ?? DEFAULT.glass,
    };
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
  // режим "частинки на фоні" вмикається CSS-правилами за цим атрибутом (global.css)
  if (s.particlesBehind) root.dataset.particles = 'behind';
  else delete root.dataset.particles;
  if (s.glass) root.dataset.glass = 'on';
  else delete root.dataset.glass;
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
