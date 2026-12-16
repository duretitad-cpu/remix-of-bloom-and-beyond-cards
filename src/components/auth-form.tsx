import { useState, type FormEvent } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';

export function AuthForm({ onSuccess }: { onSuccess?: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState('');
  const [verificationRequired, setVerificationRequired] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setNotice('');
    setVerificationRequired(false);
    setBusy(true);
    try {
      if (creating) {
        const { data, error: signUpError } = await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: window.location.origin } });
        if (signUpError) throw signUpError;
        if (!data.session) { setNotice('Check your inbox to confirm your email, then sign in.'); setCreating(false); return; }
        onSuccess?.();
        return;
      }
      const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (signInError) throw signInError;
      onSuccess?.();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Please try again.');
      setVerificationRequired(
        typeof cause === 'object' && cause !== null && 'code' in cause && cause.code === 'email_not_confirmed',
      );
    } finally {
      setBusy(false);
    }
  }

  async function resendConfirmation() {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
        options: { emailRedirectTo: window.location.origin },
      });
      if (resendError) throw resendError;
      setNotice('If this account needs confirmation, a verification email has been sent.');
      setVerificationRequired(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="form-stack">
      <label className="field">
        Operator email
        <input
          type="email"
          autoComplete="username"
          maxLength={255}
          required
          value={email}
          onChange={event => { setEmail(event.target.value); setVerificationRequired(false); }}
          placeholder="operator@ingida.com"
        />
      </label>
      <label className="field">
        Password
        <input
          type="password"
          autoComplete={creating ? 'new-password' : 'current-password'}
          minLength={6}
          maxLength={128}
          required
          value={password}
          onChange={event => setPassword(event.target.value)}
        />
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="text-sm" role="status">{notice}</p>}
      {verificationRequired && <button type="button" className="text-xs underline" disabled={busy} onClick={() => void resendConfirmation()}>Resend confirmation email</button>}
      <Button type="submit" disabled={busy}>{busy ? 'Please wait…' : creating ? 'Create operator account' : 'Sign in to workspace'}</Button>
      <button type="button" className="text-xs underline" onClick={() => { setCreating(!creating); setError(''); }}>{creating ? 'I already have an account' : 'First time? Create your account'}</button>
      <p className="text-center text-xs text-muted-foreground">Private operator access only. Card recipients never need an account.</p>
    </form>
  );
}
