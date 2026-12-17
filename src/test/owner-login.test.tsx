import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthForm } from '@/components/auth-form';
const { signIn } = vi.hoisted(() => ({ signIn: vi.fn() }));
vi.mock('@tanstack/react-start', () => ({ useServerFn: () => signIn }));
vi.mock('@/lib/crm-access.functions', () => ({ loginCrm: vi.fn() }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });
describe('Owner-only CRM login', () => {
  it('rejects an incomplete PIN without attempting login', async () => {
    render(<AuthForm />);
    fireEvent.change(screen.getByLabelText('4-Digit PIN'), { target: { value: '12' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in to CRM' }));
    expect(screen.getByLabelText('4-Digit PIN')).toBeInvalid();
    expect(signIn).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: /create/i })).not.toBeInTheDocument();
  });
  it('opens CRM only after the server accepts the PIN', async () => {
    signIn.mockResolvedValue({ ok: true });
    const onSuccess = vi.fn();
    render(<AuthForm onSuccess={onSuccess} />);
    fireEvent.change(screen.getByLabelText('4-Digit PIN'), { target: { value: '1234' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in to CRM' }));
    await vi.waitFor(() => expect(onSuccess).toHaveBeenCalledOnce());
    expect(screen.queryByLabelText('Operator email')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Password')).not.toBeInTheDocument();
  });
  it('does not open CRM after an incorrect PIN', async () => {
    signIn.mockResolvedValue({ ok: false });
    const onSuccess = vi.fn();
    render(<AuthForm onSuccess={onSuccess} />);
    fireEvent.change(screen.getByLabelText('4-Digit PIN'), { target: { value: '1234' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in to CRM' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect PIN');
    expect(onSuccess).not.toHaveBeenCalled();
  });
});
