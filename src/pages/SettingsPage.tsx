import { useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { useRef, useState } from 'react';
import { Page } from '../components/AppShell';
import { IconDownload, IconLogout } from '../components/icons';
import { ProgressBar } from '../components/ProgressBar';
import { repo, supabase } from '../data';
import { localRepo } from '../data/localRepo';
import { countItems, exportAll, importAll, parseBackup, type Backup } from '../lib/backup';
import { notify } from '../lib/notify';
import { setTheme, THEMES, useTheme } from '../lib/theme';
import './SettingsPage.css';

/** Віддає браузеру файл на збереження без сервера: Blob → тимчасове посилання → клік. */
function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  URL.revokeObjectURL(url);
}

export function SettingsPage() {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ backup: Backup; source: string } | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);

  const user = useQuery({ queryKey: ['user'], queryFn: async () => (await supabase?.auth.getUser())?.data.user ?? null, enabled: !!supabase });
  // У режиму Supabase перевіряємо, чи не лишилися в цьому браузері дані з локального режиму.
  const local = useQuery({ queryKey: ['local-leftover'], queryFn: () => exportAll(localRepo), enabled: repo.mode === 'supabase' });
  const localCount = local.data ? countItems(local.data) : 0;

  async function doExport() {
    setExporting(true);
    try {
      const b = await exportAll(repo);
      download(`dusk-backup-${format(new Date(), 'yyyy-MM-dd')}.json`, JSON.stringify(b, null, 2));
    } catch (e) {
      notify(`Не вдалося зробити копію: ${e instanceof Error ? e.message : e}`);
    }
    setExporting(false);
  }

  async function pickFile(file: File | undefined) {
    if (!file) return;
    try {
      setPending({ backup: parseBackup(await file.text()), source: file.name });
    } catch (e) {
      notify(e instanceof Error ? e.message : String(e));
    }
    if (fileRef.current) fileRef.current.value = ''; // щоб той самий файл можна було обрати ще раз
  }

  async function doImport(b: Backup) {
    setProgress(0);
    try {
      await importAll(repo, b, (done, total) => setProgress(total ? done / total : 1));
      notify(`Готово: імпортовано ${countItems(b)} записів.`, 4000);
      setPending(null);
    } catch (e) {
      notify(`Імпорт зупинився: ${e instanceof Error ? e.message : e}. Те, що встигло записатися, лишилось — можна запустити ще раз.`, 10000);
    }
    setProgress(null);
    await qc.invalidateQueries(); // перечитати всі екрани
  }

  const busy = progress !== null;
  const theme = useTheme();

  return (
    <Page>
      <div className="settings">
        <h1 className="pixel">Налаштування</h1>

        <section className="card">
          <div className="card-head"><h3>Тема</h3></div>
          <div className="theme-grid" role="radiogroup" aria-label="Тема">
            {THEMES.map((t) => (
              <button
                key={t.id}
                role="radio"
                aria-checked={theme.theme === t.id}
                className="theme-card"
                onClick={() => setTheme({ theme: t.id })}
              >
                <span className="theme-card__swatches">
                  {t.swatches.map((c) => (
                    <i key={c} style={{ background: c }} />
                  ))}
                </span>
                <b>{t.name}</b>
                <span className="muted">{t.hint}</span>
              </button>
            ))}
          </div>
          <label className="row settings__toggle">
            <input type="checkbox" checked={theme.particles} onChange={(e) => setTheme({ particles: e.target.checked })} />
            Анімація частинок
            <span className="muted">(світлячки в «Літо: ніч» і «Пастель: зоряна ніч», зоряний пил в «Пастель: єдиноріг», листя в «Осені», дощ у «Дощі», сніг у «Зимі», пелюстки в «Сакурі» і «Японії», іскри в «Бурштин: багаття», спори й бульбашки в «Глибині», листя в «Шавлія: дзен-сад»)</span>
          </label>
          <label className="row settings__toggle settings__toggle--sub">
            <input
              type="checkbox"
              checked={theme.particlesBehind}
              disabled={!theme.particles}
              onChange={(e) => setTheme({ particlesBehind: e.target.checked })}
            />
            Тільки на фоні
            <span className="muted">(падають за картками й панелями, не поверх них)</span>
          </label>
          <label className="row settings__toggle">
            <input type="checkbox" checked={theme.glass} onChange={(e) => setTheme({ glass: e.target.checked })} />
            Ефект скла
            <span className="muted">(пейзаж теми — розмитим фоном на весь екран, картки й панелі напівпрозорі)</span>
          </label>
          <p className="muted settings__note">Тема зберігається окремо на кожному пристрої.</p>
        </section>

        <section className="card">
          <div className="card-head"><h3>Сховище</h3></div>
          {repo.mode === 'supabase' ? (
            <p className="muted">
              Дані синхронізуються через Supabase{user.data?.email && <> · акаунт <b>{user.data.email}</b></>}. Однакові на всіх пристроях, де ти увійшов.
            </p>
          ) : (
            <p className="muted">
              <b>Локальний режим:</b> дані живуть лише в цьому браузері. Щоб мати їх на телефоні й ПК, підключи Supabase (інструкція в README), увійди — і тут з'явиться кнопка перенесення.
            </p>
          )}
          {supabase && (
            <button className="btn" onClick={() => supabase!.auth.signOut()}>
              <IconLogout /> Вийти з акаунта
            </button>
          )}
        </section>

        {repo.mode === 'supabase' && localCount > 0 && (
          <section className="card settings__migrate">
            <div className="card-head"><h3>Дані з локального режиму</h3></div>
            <p className="muted">
              У цьому браузері лишилось {localCount} записів з локального режиму. Перенести їх у твій акаунт? Наявні дані в акаунті не зникнуть.
            </p>
            <button className="btn btn-primary" disabled={busy} onClick={() => doImport(local.data!)}>
              Перенести в акаунт
            </button>
          </section>
        )}

        <section className="card">
          <div className="card-head"><h3>Резервна копія</h3></div>
          <p className="muted">Усі шаблони, задачі, проєкти, цілі й історія виконань в одному JSON-файлі.</p>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <button className="btn" disabled={exporting || busy} onClick={doExport}>
              <IconDownload /> {exporting ? 'Збираю…' : 'Завантажити копію'}
            </button>
            <button className="btn" disabled={busy} onClick={() => fileRef.current?.click()}>
              Відновити з файлу…
            </button>
            <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => pickFile(e.target.files?.[0])} />
          </div>

          {pending && (
            <div className="settings__confirm">
              <p>
                <b>{pending.source}</b>: {countItems(pending.backup)} записів
                {pending.backup.exportedAt && <>, копія від {format(new Date(pending.backup.exportedAt), 'dd.MM.yyyy HH:mm')}</>}.
              </p>
              <p className="muted">
                Записи з тими самими id буде перезаписано версією з файлу, інші дані лишаться як є.
              </p>
              <div className="row">
                <button className="btn btn-primary" disabled={busy} onClick={() => doImport(pending.backup)}>
                  Імпортувати
                </button>
                <button className="btn btn-ghost" disabled={busy} onClick={() => setPending(null)}>
                  Скасувати
                </button>
              </div>
            </div>
          )}

          {busy && (
            <div className="settings__progress">
              <span className="label">Імпорт… {Math.round(progress * 100)}%</span>
              <ProgressBar value={progress} label="Імпорт" />
            </div>
          )}
        </section>
      </div>
    </Page>
  );
}
