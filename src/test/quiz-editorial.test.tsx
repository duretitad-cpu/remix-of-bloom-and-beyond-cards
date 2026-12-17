import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Route } from '@/routes/index';

const { capture, restore } = vi.hoisted(() => ({ capture: vi.fn(), restore: vi.fn() }));
vi.mock('@tanstack/react-start', () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock('@/lib/crm.functions', () => ({ captureBloomSignup: capture, restoreBloomSignup: restore }));

vi.mock('@tanstack/react-router', async importOriginal => ({
  ...await importOriginal<typeof import('@tanstack/react-router')>(),
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));
beforeEach(() => {
  sessionStorage.clear(); localStorage.clear(); vi.resetAllMocks();
  capture.mockResolvedValue({ saved: true, receipt: '31797ba6-7e6a-4a33-a732-0f158a9b010b' });
});
afterEach(cleanup);

function openQuiz() {
  const Component = Route.options.component;
  if (!Component) throw new Error('Quiz component missing');
  render(<QueryClientProvider client={new QueryClient()}><Component /></QueryClientProvider>);
}

describe('Quiz answer navigation', () => {
  it('advances on every answer and opens contact details after the fourth', () => {
    openQuiz();
    fireEvent.click(screen.getByRole('button', { name: 'Dine' }));
    expect(screen.getByText('Question 2 of 4')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '5,000–14,999 ETB' }));
    expect(screen.getByText('Question 3 of 4')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Dining & cafés' }));
    expect(screen.getByText('Question 4 of 4')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Fuel & transport' }));
    expect(screen.getByLabelText('Your Name')).toBeInTheDocument();
    expect(JSON.parse(sessionStorage.getItem('quiz:v3:home') ?? 'null')).toEqual([0, 1, 2, 0]);
  });
  it('allows correcting a previous answer without keeping stale later answers', () => {
    openQuiz();
    fireEvent.click(screen.getByRole('button', { name: 'Dine' }));
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByText('Question 1 of 4')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Travel' }));
    fireEvent.click(screen.getByRole('button', { name: 'Under 5,000 ETB' }));
    fireEvent.click(screen.getByRole('button', { name: 'Transport & fuel' }));
    fireEvent.click(screen.getByRole('button', { name: 'Fuel & transport' }));
    expect(JSON.parse(sessionStorage.getItem('quiz:v3:home') ?? 'null')).toEqual([1, 0, 0, 0]);
  });
  it('does not apply unfinished answers saved before the question meanings changed', () => {
    sessionStorage.setItem('quiz:v2:home', '[0,1,2,0]');
    openQuiz();
    expect(screen.getByText('Question 1 of 4')).toBeInTheDocument();
    expect(screen.queryByLabelText('Your Name')).not.toBeInTheDocument();
  });
  it('opens the camera landing page for a database-verified returning signup', async () => {
    localStorage.setItem('bloom:return:home', '31797ba6-7e6a-4a33-a732-0f158a9b010b');
    restore.mockResolvedValue({ answers: [0, 1, 2, 0] });
    openQuiz();
    expect(await screen.findByRole('button', { name: 'Open My Camera' })).toBeInTheDocument();
    expect(restore).toHaveBeenCalledWith({ data: { receipt: '31797ba6-7e6a-4a33-a732-0f158a9b010b', journey: 'home' } });
    expect(capture).not.toHaveBeenCalled();
    expect(screen.queryByLabelText('Your Name')).not.toBeInTheDocument();
  });
  it('does not unlock a nonexistent return pass', async () => {
    localStorage.setItem('bloom:return:home', '31797ba6-7e6a-4a33-a732-0f158a9b010b');
    restore.mockResolvedValue(null);
    openQuiz();
    expect(await screen.findByRole('button', { name: 'Dine' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Open My Camera' })).not.toBeInTheDocument();
  });
  it('ignores damaged browser receipts instead of trapping visitors in a retry loop', () => {
    localStorage.setItem('bloom:return:home', 'damaged');
    openQuiz();
    expect(screen.getByRole('button', { name: 'Dine' })).toBeInTheDocument();
    expect(restore).not.toHaveBeenCalled();
    expect(localStorage.getItem('bloom:return:home')).toBeNull();
  });
  it('keeps a return pass and offers retry if verification is temporarily offline', async () => {
    localStorage.setItem('bloom:return:home', '31797ba6-7e6a-4a33-a732-0f158a9b010b');
    restore.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ answers: [0, 1, 2, 0] });
    openQuiz();
    fireEvent.click(await screen.findByRole('button', { name: 'Try Again' }));
    expect(await screen.findByRole('button', { name: 'Open My Camera' })).toBeInTheDocument();
    expect(localStorage.getItem('bloom:return:home')).not.toBeNull();
  });
  it('submits browser-filled contact values even without change events and remembers only the receipt', async () => {
    sessionStorage.setItem('quiz:v3:home', '[0,1,2,0]');
    openQuiz();
    const name = screen.getByLabelText('Your Name') as HTMLInputElement;
    const phone = screen.getByLabelText('Phone Number') as HTMLInputElement;
    name.value = 'Autofill Test'; phone.value = '+251 911 123 456';
    if (!name.form) throw new Error('Form missing');
    fireEvent.submit(name.form);
    await waitFor(() => expect(capture.mock.calls[0]?.[0]).toEqual({ data: { name: 'Autofill Test', phone: '+251 911 123 456', answers: [0, 1, 2, 0], journey: 'home' } }));
    expect(await screen.findByRole('button', { name: 'Open My Camera' })).toBeInTheDocument();
    expect(localStorage.getItem('bloom:return:home')).toBe('31797ba6-7e6a-4a33-a732-0f158a9b010b');
    expect(localStorage.length).toBe(1);
  });
});