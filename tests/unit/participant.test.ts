import { describe, expect, it } from 'vitest';
import { isValidPassword, nameKey, normalizePhone } from '@/lib/participant';

describe('nameKey', () => {
  it("so'zlar tartibi va harf katta-kichikligi ahamiyatsiz", () => {
    expect(nameKey('Karimqulova Dilfuza')).toBe(nameKey('dilfuza  KARIMQULOVA'));
  });
  it("apostrof turlari bir xil", () => {
    expect(nameKey("Mo'minov Ali")).toBe(nameKey('Moʻminov Ali'));
    expect(nameKey("Mo'minov Ali")).toBe(nameKey('Mo’minov Ali'));
  });
  it('turli odamlar farqlanadi', () => {
    expect(nameKey('Laylo Ibragimova')).not.toBe(nameKey('Shahzoda Isakulova'));
  });
});

describe('normalizePhone', () => {
  it("turli yozuvlar bitta ko'rinishga keladi", () => {
    for (const p of ['90 123 45 67', '+998 (90) 123-45-67', '998901234567']) expect(normalizePhone(p)).toBe('+998901234567');
  });
});

describe('isValidPassword', () => {
  it('6..72 belgi', () => {
    expect(isValidPassword('12345')).toBe(false);
    expect(isValidPassword('123456')).toBe(true);
    expect(isValidPassword('x'.repeat(72))).toBe(true);
    expect(isValidPassword('x'.repeat(73))).toBe(false);
  });
});
