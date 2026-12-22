import { describe, expect, it } from 'vitest';

import {
  formatCurrencyIDR,
  formatDate,
  formatDateRange,
  formatFullName,
  formatRelativeDays,
} from './format';

describe('formatCurrencyIDR', () => {
  it('formats whole rupiah values with thousand separators', () => {
    expect(formatCurrencyIDR(12500000)).toBe('Rp 12.500.000');
    expect(formatCurrencyIDR(1250)).toBe('Rp 1.250');
    expect(formatCurrencyIDR(0)).toBe('Rp 0');
  });
});

describe('formatDate', () => {
  it('formats dates as "12 Mar 2025"', () => {
    expect(formatDate('2025-03-12')).toBe('12 Mar 2025');
    expect(formatDate(new Date('2025-12-01'))).toBe('1 Dec 2025');
  });
});

describe('formatDateRange', () => {
  it('collapses ranges that share a day or month', () => {
    expect(formatDateRange('2025-03-12', '2025-03-15')).toBe('12–15 Mar 2025');
    expect(formatDateRange('2025-03-12', '2025-03-12')).toBe('12 Mar 2025');
    expect(formatDateRange('2025-03-12', '2025-04-15')).toBe('12 Mar – 15 Apr 2025');
  });
});

describe('formatRelativeDays', () => {
  it('labels today, yesterday and other offsets', () => {
    expect(formatRelativeDays(0)).toBe('today');
    expect(formatRelativeDays(1)).toBe('yesterday');
    expect(formatRelativeDays(7)).toBe('7 days ago');
  });
});

describe('formatFullName', () => {
  it('joins and trims the name parts', () => {
    expect(formatFullName('Budi', 'Santoso')).toBe('Budi Santoso');
    expect(formatFullName(' Jane ', 'Doe ')).toBe('Jane Doe');
  });
});
