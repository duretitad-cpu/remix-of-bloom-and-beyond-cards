import { useState, type FormEvent } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { loginCrm } from '@/lib/crm-access.functions';
import { Button } from '@/components/ui/button';

export function AuthForm({ onSuccess }: { onSuccess?: () => void }) {
  const [pin, setPin] = useState('');
  const login = useServerFn(loginCrm);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault(); setError(''); setBusy(true);
    try {
      if (!/^\d{4}$/.test(pin)) throw new Error('Invalid PIN');
      const result = await login({ data: { pin } });
      if (!result.ok) { setError('Incorrect PIN. Please try again.'); return; }
      setPin(''); onSuccess?.();
    } catch {
      setError('Unable to sign in. Please try again.');
    } finally { setBusy(false); }
  }

  return <form onSubmit={submit} className="form-stack quiz-contact">
    <label className="field">4-Digit PIN<input name="pin" type="password" inputMode="numeric" autoComplete="off" required pattern="[0-9]{4}" minLength={4} maxLength={4} value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))} /></label>
    {error && <p className="form-error" role="alert">{error}</p>}
    <Button type="submit" disabled={busy}>{busy ? 'Please wait…' : 'Sign in to CRM'}</Button>
    <p className="text-center text-xs text-muted-foreground">Private CRM access. Enter your four-digit PIN.</p>
  </form>;
}
