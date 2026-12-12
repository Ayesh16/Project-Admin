import { describe, expect, it } from 'vitest';
import { formatPriceShort, isOverdue, waitingTime } from './format.js';

describe('formatPriceShort', () => {
  it.each([
    [8_500_000, '₹85 Lakh'],
    [12_500_000, '₹1.25 Cr'],
    [100_000, '₹1 Lakh'],
    [null, '—'],
  ])('%s → %s', (amount, text) => expect(formatPriceShort(amount)).toBe(text));
});

describe('waitingTime', () => {
  const now = Date.parse('2026-12-12T12:00:00Z');
  const ago = (minutes) => new Date(now - minutes * 60_000).toISOString();

  it.each([
    [0, '0 min'],
    [45, '45 min'],
    [60, '1 h'],
    [23 * 60 + 59, '23 h'],
    [24 * 60, '1 day'],
    [51 * 60, '2 days 3 h'],
  ])('%i minutes → %s', (minutes, text) => expect(waitingTime(ago(minutes), now)).toBe(text));

  it('treats a future time (clock skew) as zero', () => {
    expect(waitingTime(ago(-5), now)).toBe('0 min');
  });

  it('is overdue after one day', () => {
    expect(isOverdue(ago(24 * 60 - 1), now)).toBe(false);
    expect(isOverdue(ago(24 * 60 + 1), now)).toBe(true);
    expect(isOverdue(null, now)).toBe(false);
  });
});
