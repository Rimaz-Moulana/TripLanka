import { describe, expect, it } from 'vitest';
import { calculateQuotationTotals } from '../../src/modules/quotations/quotations.service.js';
import { hasDateOverlap } from '../../src/modules/vehicles/vehicles.service.js';
import { decryptSensitiveText, encryptSensitiveText, hashToken, maskSensitiveText } from '../../src/common/crypto.js';
import { metadataCache } from '../../src/common/cache.js';
import { normalizeDomainHost } from '../../src/modules/domains/domains.validation.js';
import { evaluateDnsLookup } from '../../src/modules/domains/domains.service.js';

describe('Domain & Utility Unit Tests', () => {
  it('calculates itemized quotation totals and LKR conversion accurately', () => {
    const result = calculateQuotationTotals({
      items: [
        { quantity: 5, unitPrice: 100 },
        { quantity: 4, unitPrice: 150.5 },
      ],
      discountAmount: 52,
      taxAmount: 20,
      exchangeRateToLkr: 300,
    });

    expect(result.subtotalAmount).toBe(1102);
    expect(result.totalAmount).toBe(1070);
    expect(result.totalAmountLkr).toBe(321000);
  });

  it('detects overlapping date intervals for vehicle/driver double-booking prevention', () => {
    const aStart = new Date('2027-02-01');
    const aEnd = new Date('2027-02-05');

    expect(hasDateOverlap(aStart, aEnd, new Date('2027-02-03'), new Date('2027-02-08'))).toBe(true);
    expect(hasDateOverlap(aStart, aEnd, new Date('2027-02-05'), new Date('2027-02-07'))).toBe(true);
    expect(hasDateOverlap(aStart, aEnd, new Date('2027-02-06'), new Date('2027-02-10'))).toBe(false);
  });

  it('encrypts, decrypts, and masks sensitive passport strings', () => {
    const encrypted = encryptSensitiveText('N99887766');
    expect(encrypted).not.toContain('N99887766');
    expect(decryptSensitiveText(encrypted)).toBe('N99887766');
    expect(maskSensitiveText(encrypted)).toBe('*****7766');
  });

  it('hashes tokens deterministically and invalidates metadata cache by prefix', () => {
    expect(hashToken('abc')).toBe(hashToken('abc'));
    expect(hashToken('abc')).not.toBe(hashToken('abcd'));

    metadataCache.set('form:test', { ok: true }, 10000);
    metadataCache.set('module:test', { ok: true }, 10000);
    metadataCache.invalidate('form:');
    expect(metadataCache.get('form:test')).toBeNull();
    expect(metadataCache.get('module:test')).toEqual({ ok: true });
  });

  it('normalizes domain hostnames and evaluates TXT + CNAME/A DNS verification accurately', () => {
    expect(normalizeDomainHost('HTTPS://Tours.SriLankaTrips.com/path')).toBe('tours.srilankatrips.com');

    const ok = evaluateDnsLookup({
      txtRecords: ['triplanka-verify=tok123'],
      cnameRecords: ['app.triplanka.com'],
      aRecords: [],
      verificationToken: 'tok123',
      expectedTarget: 'app.triplanka.com',
    });
    expect(ok.txtRecordValid).toBe(true);
    expect(ok.routingRecordValid).toBe(true);
    expect(ok.dnsVerified).toBe(true);

    const ipCheck = evaluateDnsLookup({
      txtRecords: ['triplanka-verify=tok123'],
      cnameRecords: [],
      aRecords: ['203.0.113.50'],
      verificationToken: 'tok123',
      expectedTarget: '203.0.113.99',
    });
    expect(ipCheck.txtRecordValid).toBe(true);
    expect(ipCheck.routingRecordValid).toBe(false);
    expect(ipCheck.dnsVerified).toBe(false);
  });
});
