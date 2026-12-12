import { describe, expect, it } from 'vitest';
import { matchScore, phonetic } from '@/lib/search';
import { deliveryInfo, isValidPincode, stateForPincode } from '@/lib/pincode';

describe('search', () => {
  const text = 'Teal Chanderi 3-Piece Set Chanderi Festive festive chanderi zari Teal Maroon';
  it('matches spelling variants', () => {
    expect(phonetic('chandheri')).toBe(phonetic('chanderi'));
    expect(matchScore('chandheri', text)).toBeGreaterThan(0);
    expect(matchScore('chandery', text)).toBeGreaterThan(0);
  });
  it('tolerates one typo in longer words', () => {
    expect(matchScore('festvie', text)).toBeGreaterThan(0);
  });
  it('needs every word to match', () => {
    expect(matchScore('chanderi banarasi', text)).toBe(0);
  });
  it('matches prefixes', () => {
    expect(matchScore('chand', text)).toBeGreaterThan(0);
  });
});

describe('pincode', () => {
  it('validates format', () => {
    expect(isValidPincode('641002')).toBe(true);
    expect(isValidPincode('041002')).toBe(false);
    expect(isValidPincode('64100')).toBe(false);
  });
  it('maps prefixes to states, longest first', () => {
    expect(stateForPincode('641002')).toBe('Tamil Nadu');
    expect(stateForPincode('605001')).toBe('Puducherry');
    expect(stateForPincode('403001')).toBe('Goa');
    expect(stateForPincode('560001')).toBe('Karnataka');
  });
  it('estimates delivery and COD', () => {
    const tn = deliveryInfo('641002');
    expect(tn.serviceable).toBe(true);
    expect([tn.minDays, tn.maxDays]).toEqual([2, 3]);
    expect(tn.codAvailable).toBe(true);
    expect(deliveryInfo('190001').codAvailable).toBe(false); // J&K
    expect(deliveryInfo('110001').maxDays).toBe(7);
  });
});
