import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthForm } from '@/components/auth-form';
const { signIn } = vi.hoisted(() => ({ signIn: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { auth: { signInWithPassword: signIn } } }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });
describe('Owner-only CRM login', () => {
  it('does not attempt login for another account or offer account creation', async () => {
    render(<AuthForm />);
    fireEvent.change(screen.getByLabelText('Operator email'), { target: { value: 'other@example.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'test-password' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in to CRM' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(signIn).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: /create/i })).not.toBeInTheDocument();
  });
});
