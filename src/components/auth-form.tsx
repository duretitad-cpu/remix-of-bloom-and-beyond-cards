import { useState, type FormEvent } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';

export function AuthForm({ onSuccess }: { onSuccess?: () => void }) {
  const [email, setEmail] = useState('home@ingida.com');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault(); setError(''); setBusy(true);
    try {
      if (email.trim().toLowerCase() !== 'home@ingida.com') throw new Error('This CRM is private to the approved owner.');
      const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
      if (signInError) throw signInError;
      setPassword(''); onSuccess?.();
    } catch {
      setError('Unable to sign in. Check the owner email and password, and make sure the owner account has been created.');
    } finally { setBusy(false); }
  }

  return <form onSubmit={submit} className="form-stack quiz-contact">
    <label className="field">Operator email<input type="email" autoComplete="username" required maxLength={255} value={email} onChange={e => setEmail(e.target.value)} /></label>
    <label className="field">Password<input type="password" autoComplete="current-password" required minLength={6} maxLength={128} value={password} onChange={e => setPassword(e.target.value)} /></label>
    {error && <p className="form-error" role="alert">{error}</p>}
    <Button type="submit" disabled={busy}>{busy ? 'Please wait…' : 'Sign in to CRM'}</Button>
    <p className="text-center text-xs text-muted-foreground">Private owner access only. Account registration is closed.</p>
  </form>;
}
