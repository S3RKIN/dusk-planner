/**
 * Вхід через Supabase (email + пароль).
 * Чому не magic link: на iPhone посилання з листа відкривається в Safari,
 * а не у встановленій PWA, і вхід "губиться". Пароль працює всюди однаково.
 * У локальному режимі (без Supabase) екран входу не показується.
 */
import type { Session } from '@supabase/supabase-js';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { supabase } from '../data';
import { Logo } from './AppShell';
import { PixelSunset } from './PixelSunset';

export function AuthGate({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(supabase ? undefined : null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    // Підписка на вхід/вихід/оновлення токена
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  if (!supabase) return <>{children}</>;
  if (session === undefined) return null; // ще перевіряємо збережену сесію
  if (!session) return <LoginScreen />;
  return <>{children}</>;
}

function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const res =
      mode === 'in'
        ? await supabase!.auth.signInWithPassword({ email, password })
        : await supabase!.auth.signUp({ email, password });
    setBusy(false);
    if (res.error) setMsg(res.error.message);
    else if (mode === 'up' && !res.data.session) setMsg('Перевір пошту й підтверди адресу, потім увійди.');
  };

  return (
    <div style={{ minHeight: '100%', display: 'grid', placeItems: 'center', position: 'relative', padding: 16 }}>
      <PixelSunset className="login-bg" />
      <form className="card stack" onSubmit={submit} style={{ width: 'min(380px, 100%)', position: 'relative' }}>
        <div className="row" style={{ gap: 10 }}>
          <Logo />
          <h2>Dusk Planner</h2>
        </div>
        <input className="input" type="email" placeholder="Email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input
          className="input"
          type="password"
          placeholder="Пароль (від 6 символів)"
          autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={6}
        />
        {msg && <div className="hint">{msg}</div>}
        <button className="btn btn-primary" disabled={busy}>{mode === 'in' ? 'Увійти' : 'Створити акаунт'}</button>
        <button type="button" className="btn btn-ghost" onClick={() => setMode(mode === 'in' ? 'up' : 'in')}>
          {mode === 'in' ? 'Ще немає акаунта? Зареєструватися' : 'Вже є акаунт? Увійти'}
        </button>
      </form>
    </div>
  );
}
