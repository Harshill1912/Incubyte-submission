import { formatDateTime, formatPrice, paiseToRupees, rupeesToPaise, toDateTimeLocalValue } from './format';

describe('formatPrice', () => {
  it('shows paise as rupees with two decimals', () => {
    expect(formatPrice(50_000)).toBe('₹500.00');
    expect(formatPrice(49_950)).toBe('₹499.50');
  });

  it('groups large amounts the Indian way', () => {
    expect(formatPrice(12_345_600)).toBe('₹1,23,456.00');
  });

  it('shows zero as free', () => {
    expect(formatPrice(0)).toBe('Free');
  });
});

describe('rupeesToPaise', () => {
  it('converts a rupee amount typed by the user into whole paise', () => {
    expect(rupeesToPaise('500')).toBe(50_000);
    expect(rupeesToPaise('499.50')).toBe(49_950);
    expect(rupeesToPaise('19.99')).toBe(1_999);
  });

  it('returns null for text that is not a valid amount', () => {
    expect(rupeesToPaise('')).toBeNull();
    expect(rupeesToPaise('abc')).toBeNull();
    expect(rupeesToPaise('-5')).toBeNull();
  });
});

describe('paiseToRupees', () => {
  it('turns paise back into the text shown in a price field', () => {
    expect(paiseToRupees(50_000)).toBe('500');
    expect(paiseToRupees(49_950)).toBe('499.50');
  });
});

describe('formatDateTime', () => {
  it('shows the date and the time in a readable form', () => {
    const text = formatDateTime('2027-01-15T18:30:00');

    expect(text).toContain('15 Jan 2027');
    expect(text).toMatch(/6:30\s?pm/i);
  });
});

describe('toDateTimeLocalValue', () => {
  it('formats a date for a datetime-local input in local time', () => {
    expect(toDateTimeLocalValue(new Date(2027, 0, 5, 9, 7).toISOString())).toBe('2027-01-05T09:07');
  });
});
