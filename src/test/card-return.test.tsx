import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Route } from '@/routes/card.$id';

const { capture, restore, rpc } = vi.hoisted(() => ({ capture: vi.fn(), restore: vi.fn(), rpc: vi.fn() }));
vi.mock('@tanstack/react-start', () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock('@/lib/crm.functions', () => ({ captureBloomSignup: capture, restoreBloomSignup: restore }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc } }));
vi.mock('@tanstack/react-query', async importOriginal => ({
  ...await importOriginal<typeof import('@tanstack/react-query')>(),
  useSuspenseQuery: () => ({ data: { target_url: 'https://example.com/card.mind' } }),
}));
const batch = '916b6d32-5d56-48b5-842a-56e4a2aa0195';
const receipt = '31797ba6-7e6a-4a33-a732-0f158a9b010b';
vi.mock('@tanstack/react-router', async importOriginal => ({
  ...await importOriginal<typeof import('@tanstack/react-router')>(),
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));
beforeEach(() => {
  sessionStorage.clear(); localStorage.clear(); vi.resetAllMocks();
  vi.spyOn(Route, 'useParams').mockReturnValue({ id: batch });
  capture.mockResolvedValue({ saved: true, receipt });
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
function openCard() {
  const Component = Route.options.component;
  if (!Component) throw new Error('Card component missing');
  render(<QueryClientProvider client={new QueryClient()}><Component /></QueryClientProvider>);
}
describe('Printed card return journey', () => {
  it('restores the matching verified card without another signup', async () => {
    localStorage.setItem(`bloom:return:${batch}`, receipt);
    restore.mockResolvedValue({ answers: [0, 1, 2, 0] });
    openCard();
    expect(await screen.findByRole('button', { name: 'Open My Camera' })).toBeInTheDocument();
    expect(restore).toHaveBeenCalledWith({ data: { receipt, journey: batch } });
    expect(capture).not.toHaveBeenCalled();
  });
  it.each([true, false])('remembers a card only when internal signup succeeds: %s', async verified => {
    sessionStorage.setItem(`quiz:v3:${batch}`, '[0,1,2,0]');
    if (verified) capture.mockResolvedValue({ saved: true, receipt });
    else capture.mockRejectedValue(new Error('Save failed'));
    openCard();
    fireEvent.change(screen.getByLabelText('Your Name'), { target: { value: 'Card Test' } });
    fireEvent.change(screen.getByLabelText('Phone Number'), { target: { value: '+251 911 123 456' } });
    fireEvent.click(screen.getByRole('button', { name: 'Sign Up & Bloom' }));
    if (verified) {
      expect(await screen.findByRole('button', { name: 'Open My Camera' })).toBeInTheDocument();
      expect(localStorage.getItem(`bloom:return:${batch}`)).toBe(receipt);
    } else {
      expect(await screen.findByRole('alert')).toHaveTextContent('could not save');
      expect(localStorage.getItem(`bloom:return:${batch}`)).toBeNull();
      expect(screen.queryByRole('button', { name: 'Open My Camera' })).not.toBeInTheDocument();
    }
  });
});