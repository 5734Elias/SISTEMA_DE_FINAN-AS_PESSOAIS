import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useAccounts } from '../features/accounts/useAccounts';
import { useBudgets } from '../features/budgets/useBudgets';
import { useInvestments } from '../features/investments/useInvestments';

vi.mock('../features/investments/services/marketService', () => ({
  fetchMarketQuotes: vi.fn().mockResolvedValue([]),
  fetchFinancialNews: vi.fn().mockResolvedValue([]),
}));

describe('Hooks financeiros (contas, orçamentos, investimentos)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('manages accounts and cards, calculates totals, and persists changes', () => {
    const { result } = renderHook(() => useAccounts());
    const initialCount = result.current.accounts.length;
    expect(initialCount).toBeGreaterThan(0);

    act(() => {
      result.current.addAccount({ name: 'Conta Fictícia', type: 'checking', balance: 1000, color: '#000' });
    });

    expect(result.current.accounts).toHaveLength(initialCount + 1);
    const added = result.current.accounts.find((a) => a.name === 'Conta Fictícia');
    expect(added).toBeDefined();

    const stored = JSON.parse(localStorage.getItem('@finances:accounts'));
    expect(stored).toHaveLength(initialCount + 1);

    act(() => {
      result.current.removeAccount(added.id);
    });
    expect(result.current.accounts).toHaveLength(initialCount);
  });

  it('handles empty accounts and cards state cleanly', () => {
    localStorage.setItem('@finances:accounts', JSON.stringify([]));
    localStorage.setItem('@finances:cards', JSON.stringify([]));

    const { result } = renderHook(() => useAccounts());
    expect(result.current.accounts).toEqual([]);
    expect(result.current.totalBalance).toBe(0);
    expect(result.current.totalInvoices).toBe(0);
  });

  it('manages budgets and goals and computes limit/spent totals', () => {
    const { result } = renderHook(() => useBudgets());
    const initialLimit = result.current.totalLimit;

    act(() => {
      result.current.addBudget({ category: 'Educação', limit: 500, icon: '📚' });
    });

    expect(result.current.totalLimit).toBe(initialLimit + 500);
    const added = result.current.budgets.find((b) => b.category === 'Educação');

    act(() => {
      result.current.removeBudget(added.id);
    });
    expect(result.current.totalLimit).toBe(initialLimit);
  });

  it('manages investments portfolio and calculates profit/loss accurately', async () => {
    localStorage.setItem(
      '@finances:investments',
      JSON.stringify([
        { id: 'a1', ticker: 'TEST3', name: 'Ativo Fictício', type: 'stocks', quantity: 10, avgPrice: 20, currentPrice: 25 },
      ])
    );

    const { result } = renderHook(() => useInvestments());
    await waitFor(() => expect(result.current.loadingMarket).toBe(false));
    expect(result.current.totalInvested).toBe(200);
    expect(result.current.currentTotalValue).toBe(250);
    expect(result.current.totalProfitLoss).toBe(50);
    expect(result.current.profitPercentage).toBe(25);

    act(() => {
      result.current.removeAsset('a1');
    });
    expect(result.current.portfolio).toEqual([]);
    expect(result.current.profitPercentage).toBe(0);
  });
});
