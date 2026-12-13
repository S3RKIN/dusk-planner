import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/tiny5/400.css';
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';
import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import { repo } from './data';
import { notify } from './lib/notify';
import { applyTheme } from './lib/theme';
import './styles/global.css';

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

const queryClient = new QueryClient({
  // Глобальні обробники помилок: замість тихого відкату — зрозуміле повідомлення.
  mutationCache: new MutationCache({
    onError: (e) => notify(`Не вдалося зберегти зміну (${message(e)}). Її скасовано — спробуй ще раз.`),
  }),
  queryCache: new QueryCache({
    // Якщо дані вже є (з кешу), помилку оновлення показуємо м'яко; без даних екран сам покаже помилку.
    onError: (e, q) => q.state.data !== undefined && notify(`Не вдалося оновити дані: ${message(e)}`),
  }),
  defaultOptions: {
    queries: {
      staleTime: 30_000, // 30 с вважаємо дані свіжими — менше зайвих запитів
      refetchOnWindowFocus: true, // повернувся в застосунок на телефоні — підтягнули зміни з ПК
      gcTime: 7 * 24 * 3600_000, // кеш живе тиждень — щоб його можна було зберегти й відкрити офлайн
    },
  },
});

/**
 * У режимі Supabase кеш запитів зберігається в localStorage: застосунок відкривається
 * миттєво й без інтернету з останніми даними, а потім тихо оновлює їх.
 * Зміни без мережі стоять у черзі (TanStack Query ставить мутації на паузу) і відправляються,
 * щойно мережа з'явиться. У локальному режимі все й так у localStorage — кеш не потрібен.
 */
function DataProvider({ children }: { children: ReactNode }) {
  if (repo.mode !== 'supabase') return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  const persister = createSyncStoragePersister({ storage: window.localStorage, key: 'dusk-planner:cache' });
  return (
    <PersistQueryClientProvider
      client={queryClient}
      // buster: при зміні формату даних старий кеш відкидається
      persistOptions={{ persister, maxAge: 7 * 24 * 3600_000, buster: 'v1' }}
    >
      {children}
    </PersistQueryClientProvider>
  );
}

applyTheme(); // до першого рендеру — щоб не блимали кольори теми за замовчуванням

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DataProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </DataProvider>
  </StrictMode>,
);
