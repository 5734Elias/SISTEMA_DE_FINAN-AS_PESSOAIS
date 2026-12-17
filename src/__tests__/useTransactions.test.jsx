import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useTransactions } from '../features/transactions/useTransactions';

describe('useTransactions', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('loads initial fictitious transactions and calculates balance accurately', () => {
    const { result } = renderHook(() => useTransactions());

    expect(result.current.transactions.length).toBeGreaterThan(0);

    const balance = result.current.transactions.reduce(
      (acc, tx) => (tx.type === 'income' ? acc + tx.amount : acc - tx.amount),
      0
    );
    expect(balance).toBe(4270);
  });

  it('adds income and expense transactions and persists them to localStorage', () => {
    const { result } = renderHook(() => useTransactions());
    const initialCount = result.current.transactions.length;

    act(() => {
      result.current.addTransaction({
        description: 'Projeto Fictício',
        amount: 1200,
        type: 'income',
        category: 'Serviços',
        date: '2026-12-17',
      });
    });

    expect(result.current.transactions).toHaveLength(initialCount + 1);
    expect(result.current.transactions[0].description).toBe('Projeto Fictício');

    const stored = JSON.parse(localStorage.getItem('@finances:transactions'));
    expect(stored).toHaveLength(initialCount + 1);
  });

  it('removes a transaction by id', () => {
    const { result } = renderHook(() => useTransactions());
    const targetId = result.current.transactions[0].id;
    const initialCount = result.current.transactions.length;

    act(() => {
      result.current.removeTransaction(targetId);
    });

    expect(result.current.transactions).toHaveLength(initialCount - 1);
    expect(result.current.transactions.find((t) => t.id === targetId)).toBeUndefined();
  });

  it('recovers gracefully when localStorage contains corrupted JSON', () => {
    localStorage.setItem('@finances:transactions', '{corrupted');
    const { result } = renderHook(() => useTransactions());

    expect(result.current.transactions.length).toBe(5);
  });
});
