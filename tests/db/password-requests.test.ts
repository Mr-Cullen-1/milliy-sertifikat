import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { as, createDb, newUser } from './helpers';

let db: PGlite;
let alice: string;

beforeAll(async () => {
  db = await createDb();
  alice = await newUser(db);
}, 60_000);

const insert = (user: string | null, phone = '+998901234567', name = 'Ali Valiyev') =>
  db.query(`insert into public.password_requests (user_id, phone, full_name) values ($1, $2, $3)`, [user, phone, name]);

describe('password_requests', () => {
  it("jadvalga ishtirokchi (authenticated/anon) kira olmaydi: faqat service_role", async () => {
    await expect(as(db, 'authenticated', alice, () => db.query('select * from public.password_requests'))).rejects.toThrow();
    await expect(as(db, 'anon', null, () => db.query('select * from public.password_requests'))).rejects.toThrow();
    await as(db, 'service_role', null, () => insert(alice));
    const r = await as(db, 'service_role', null, () => db.query('select status from public.password_requests'));
    expect(r.rows).toHaveLength(1);
  });

  it("bir odam uchun bitta ochiq so'rov (telefon + ism, harf registri ahamiyatsiz)", async () => {
    await expect(as(db, 'service_role', null, () => insert(alice, '+998901234567', 'ALI valiyev'))).rejects.toThrow(/duplicate|unique/i);
    // hal qilingach yangi so'rov mumkin
    await db.query(`update public.password_requests set status = 'done' where phone = '+998901234567'`);
    await as(db, 'service_role', null, () => insert(alice));
  });

  it("telefon formati tekshiriladi, hisob o'chsa so'rov ham o'chadi", async () => {
    await expect(as(db, 'service_role', null, () => insert(null, '901234567'))).rejects.toThrow();
    await db.query('delete from auth.users where id = $1', [alice]);
    const r = await db.query(`select count(*)::int as c from public.password_requests where user_id = $1`, [alice]);
    expect((r.rows[0] as { c: number }).c).toBe(0);
  });
});
