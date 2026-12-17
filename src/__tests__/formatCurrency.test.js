import { describe, it, expect } from 'vitest';
import { formatCurrency } from '../utils/formatCurrency';

const normalizeSpaces = (str) => str.replace(/\u00A0/g, ' ');

describe('formatCurrency', () => {
  it('formats positive numbers in BRL', () => {
    expect(normalizeSpaces(formatCurrency(1500.5))).toBe('R$ 1.500,50');
    expect(normalizeSpaces(formatCurrency(0))).toBe('R$ 0,00');
  });

  it('formats negative numbers in BRL', () => {
    expect(normalizeSpaces(formatCurrency(-250.75))).toBe('-R$ 250,75');
  });

  it('falls back safely to R$ 0,00 for invalid, NaN, or non-finite inputs', () => {
    expect(formatCurrency(null)).toBe('R$ 0,00');
    expect(formatCurrency(undefined)).toBe('R$ 0,00');
    expect(formatCurrency('100')).toBe('R$ 0,00');
    expect(formatCurrency(Number.NaN)).toBe('R$ 0,00');
    expect(formatCurrency(Number.POSITIVE_INFINITY)).toBe('R$ 0,00');
  });
});
