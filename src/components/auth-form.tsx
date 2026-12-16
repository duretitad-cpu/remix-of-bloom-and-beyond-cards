import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';

export function AuthForm({ onSuccess }: { onSuccess?: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(event => {
      if (event === 'PASSWORD_RECOVERY') setRecoveryMode(true);
    });
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const query = new URLSearchParams(window.location.search);
    if (hash.get('type') === 'recovery' || query.get('mode') === 'recovery') {
      setRecoveryMode(true);
    }
    return () => subscription.unsubscribe();
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      if (recoveryMode) {
        const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
        if (updateError) throw updateError;
        setNewPassword('');
        setRecoveryMode(false);
        setNotice('Password updated.');
        onSuccess?.();
        return;
      }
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
    } finally {
      setBusy(false);
    }
  }

  async function sendPasswordReset() {
    setError('');
    setNotice('');
    if (!email.trim()) {
      setError('Enter your email address first.');
      return;
    }
    setBusy(true);
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth?mode=recovery`,
      });
      if (resetError) throw resetError;
      setNotice('If an account exists for that email, a password reset link has been sent.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Please try again.');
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
          onChange={event => setEmail(event.target.value)}
          placeholder="operator@ingida.com"
        />
      </label>
      <label className="field">
        {recoveryMode ? 'New password' : 'Password'}
        <input
          type="password"
          autoComplete={creating || recoveryMode ? 'new-password' : 'current-password'}
          minLength={6}
          maxLength={128}
          required
          value={recoveryMode ? newPassword : password}
          onChange={event => recoveryMode ? setNewPassword(event.target.value) : setPassword(event.target.value)}
        />
      </label>
      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="text-sm" role="status">{notice}</p>}
      {!creating && !recoveryMode && (
        <div className="flex flex-wrap gap-3 text-xs">
          <button type="button" className="underline" disabled={busy} onClick={() => void sendPasswordReset()}>Forgot password?</button>
          <button type="button" className="underline" disabled={busy} onClick={() => void resendConfirmation()}>Resend confirmation email</button>
        </div>
      )}
      <Button type="submit" disabled={busy}>{busy ? 'Please wait…' : recoveryMode ? 'Update password' : creating ? 'Create operator account' : 'Sign in to workspace'}</Button>
      {!recoveryMode && <button type="button" className="text-xs underline" onClick={() => { setCreating(!creating); setError(''); setNotice(''); }}>{creating ? 'I already have an account' : 'First time? Create your account'}</button>}
      <p className="text-center text-xs text-muted-foreground">Private operator access only. Card recipients never need an account.</p>
    </form>
  );
}
