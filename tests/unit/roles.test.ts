import { describe, expect, it } from 'vitest';
import { dbRoleOf, isAdminLevel, isSuper, resolveRole } from '@/lib/auth/roles';

const SUPER = ['boss@example.com'];

describe('admin rollari', () => {
  it("bazadagi 'editor' metodist bo'ladi (email ahamiyatsiz)", () => {
    expect(resolveRole('editor', 'boss@example.com', SUPER)).toBe('metodist');
  });
  it("bazadagi 'admin' faqat ro'yxatdagi email bilan superadmin, aks holda oddiy admin", () => {
    expect(resolveRole('admin', 'boss@example.com', SUPER)).toBe('superadmin');
    expect(resolveRole('admin', ' Boss@Example.com ', SUPER)).toBe('superadmin');
    expect(resolveRole('admin', 'other@example.com', SUPER)).toBe('admin');
    expect(resolveRole('admin', null, SUPER)).toBe('admin');
    expect(resolveRole('admin', 'boss@example.com', [])).toBe('admin');
  });
  it('huquq darajalari', () => {
    expect(isSuper('superadmin')).toBe(true);
    expect(isSuper('admin')).toBe(false);
    expect(isAdminLevel('admin')).toBe(true);
    expect(isAdminLevel('superadmin')).toBe(true);
    expect(isAdminLevel('metodist')).toBe(false);
  });
  it('panel roli bazadagi rolga qaytadi', () => {
    expect(dbRoleOf('metodist')).toBe('editor');
    expect(dbRoleOf('admin')).toBe('admin');
    expect(dbRoleOf('superadmin')).toBe('admin');
  });
});
