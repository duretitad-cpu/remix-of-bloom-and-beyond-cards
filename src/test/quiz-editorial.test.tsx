import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Route } from '@/routes/index';

vi.mock('@tanstack/react-start', () => ({ useServerFn: () => vi.fn() }));
vi.mock('@/lib/crm.functions', () => ({ captureBloomSignup: vi.fn() }));

beforeEach(() => sessionStorage.clear());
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
    fireEvent.click(screen.getByRole('button', { name: '10,000 ETB' }));
    expect(screen.getByText('Question 3 of 4')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Dining out' }));
    expect(screen.getByText('Question 4 of 4')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Fuel' }));
    expect(screen.getByLabelText('Your Name')).toBeInTheDocument();
    expect(JSON.parse(sessionStorage.getItem('quiz:v2:home') ?? 'null')).toEqual([0, 1, 2, 0]);
  });
  it('allows correcting a previous answer without keeping stale later answers', () => {
    openQuiz();
    fireEvent.click(screen.getByRole('button', { name: 'Dine' }));
    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByText('Question 1 of 4')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Travel' }));
    fireEvent.click(screen.getByRole('button', { name: '5,000 ETB' }));
    fireEvent.click(screen.getByRole('button', { name: 'Daily commute' }));
    fireEvent.click(screen.getByRole('button', { name: 'Fuel' }));
    expect(JSON.parse(sessionStorage.getItem('quiz:v2:home') ?? 'null')).toEqual([1, 0, 0, 0]);
  });
});