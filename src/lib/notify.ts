/**
 * Найпростіші сповіщення без бібліотек: модуль тримає список і повідомляє підписників.
 * Викликати можна звідки завгодно (навіть не з React), напр. з глобального обробника помилок.
 */
export interface Toast {
  id: number;
  text: string;
}

let toasts: Toast[] = [];
let nextId = 1;
const listeners = new Set<(t: Toast[]) => void>();
const emit = () => listeners.forEach((l) => l(toasts));

export function notify(text: string, ms = 6000) {
  // однакові повідомлення не дублюємо (напр. кілька невдалих запитів поспіль)
  if (toasts.some((t) => t.text === text)) return;
  const t = { id: nextId++, text };
  toasts = [...toasts, t];
  emit();
  setTimeout(() => dismiss(t.id), ms);
}

export function dismiss(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

export function subscribe(l: (t: Toast[]) => void): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}
