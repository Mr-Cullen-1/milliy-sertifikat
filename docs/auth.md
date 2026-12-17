# Kirish va autentifikatsiya

## Ishtirokchi (o'quvchi): telefon + ixtiyoriy parol
Platforma ichki platforma ichida ishlaydi, shuning uchun majburiy login yo'q. O'quvchi `/start` sahifasida bir marta yoziladi:
ism va familiya (bitta maydon), telefon, sinf va shaxsiy ma'lumotlarga rozilik (hammasi majburiy). Parol **ixtiyoriy** (o'rnatilganda ikki marta kiritiladi: biri tasdiqlash uchun): qo'yilsa, o'quvchi boshqa qurilma yoki brauzerdan telefon + parol bilan kirib, eski natijalarini ko'ra oladi.

Texnik tomoni ([app/start/actions.ts](../app/start/actions.ts), [lib/auth/guest.ts](../lib/auth/guest.ts), [lib/auth/participant-auth.ts](../lib/auth/participant-auth.ts)):
1. Yangi ishtirokchi: forma to'g'ri to'ldirilganda server **mehmon hisob** yaratadi (Supabase Auth'da tasodifiy `g-<uuid>@guest.invalid` email va tasodifiy parol), so'ng shu bilan serverda sessiya ochiladi. `profiles` ga ism, telefon, sinf, `consent_at` va til yoziladi.
2. Parol qo'yilsa (ro'yxatdan o'tishda yoki keyin) hisob doimiyga aylanadi: email `p-<uuid>@participant.invalid` bo'ladi (`cleanup_guest_users` faqat `@guest.invalid` ni tozalaydi) va `app_metadata.participant_password = true` qo'yiladi.
3. **Qayta kirganda yangi ishtirokchi bo'lmaydi.** Sessiyasiz odam shu **telefon + ism** (harf registri va so'zlar tartibi ahamiyatsiz) bilan ro'yxatdan o'tmoqchi bo'lsa, yangi hisob yaratilmaydi: parol bo'lsa kirish, bo'lmasa parol o'rnatish oynasiga o'tadi. Telefon bir, ism boshqa bo'lsa (aka-uka, opa-singil) alohida ishtirokchi bo'ladi.
4. **Kirish** ("Men avval kirganman"): telefon + parol. Bir telefonda bir nechta parolli hisob bo'lib, parol bir nechtasiga mos kelsa, ism ham so'raladi. Xato xabari sababni oshkor qilmaydi.
5. **Parol o'rnatish** ("Parol qo'ymaganmisiz?"): parolsiz hisobni telefon + to'liq ism bilan egallash, yangi parol va uning takrori. Parol allaqachon bor hisobga tegilmaydi.
6. **Parolni unutdim**: ism va telefon yoziladi, `password_requests` jadvaliga so'rov tushadi (bir odamga bitta ochiq so'rov). Administrator va superadmin `/admin/password-requests` sahifasida ko'radi (yon panelda nishon bor), ishtirokchiga telefon qilib tekshiradi va tasdiqlaydi: eski parol bekor bo'ladi va hisob "parolsiz" holatga qaytadi; ishtirokchi "Parol o'rnatish" orqali yangi parol qo'yadi. Hisob topilmasa ham so'rov yoziladi (administrator rad etadi), javob hisob bor-yo'qligini oshkor qilmaydi. Metodist ko'rmaydi.
7. `start_attempt` profil to'liq bo'lmasa `profile_incomplete` xatosini beradi; RLS va RPC `auth.uid()` ga tayanadi.

Dashboard'da "Allow anonymous sign-ins" yoqish **shart emas**.

### Himoya
- Mehmon hisob yaratish IP bo'yicha soatiga 120 ta; profilni yangilash 10 daqiqada 30 ta.
- Kirish: IP bo'yicha 10 daqiqada 30, telefon bo'yicha 10 daqiqada 10 urinish. Parol o'rnatish: IP bo'yicha soatiga 10, telefon bo'yicha soatiga 5. Baza ishlamasa rad etiladi. Limit bazada (`rate_limit_hit`), IP xeshlanib saqlanadi.
- Tashlab ketilgan mehmon hisoblar (attempt'siz, 7 kundan eski) `cleanup_guest_users()` bilan o'chiriladi (har kuni 03:30, `pg_cron` yoqilgan bo'lsa).
- Takror ishtirokchilarni birlashtirish: `pnpm participants:audit` (faqat o'qiydi) va `pnpm participants:merge` (reja; `--apply` bilan bajaradi, `--log fayl.json`). Faqat bir xil telefon + bir xil ism birlashtiriladi.
- Maxfiylik siyosati: `/privacy`.

### Cheklovlar
- **Parolsiz hisobni egallash telefon + ism bilan tasdiqlanadi, SMS/OTP yo'q.** Kimdir sinfdoshining telefon raqami va ismini bilsa, u o'quvchidan oldin parol o'rnatib, uning natijalarini ko'ra oladi. Qisman limitlar bilan cheklangan; to'liq himoya uchun SMS tasdiqlash kerak (keyinchalik).
- Parolni tiklash administrator orqali (yuqoriga qarang). Tasdiqlangandan ishtirokchi yangi parol qo'yguncha hisob parolsiz turadi: bu oraliqda telefon + ismni bilgan kishi egallab olishi mumkin, shuning uchun tasdiqlashdan oldin telefon orqali tekshiring va ishtirokchiga darrov yangi parol qo'yishini ayting.
- Parolni tiklash so'rovlari: IP bo'yicha soatiga 10, telefon bo'yicha soatiga 3.
- Parol qo'ymagan o'quvchining natijalari **shu brauzerga bog'liq**: cookie tozalansa yoki boshqa qurilmadan kirilsa yangi ishtirokchi bo'ladi (keyin parol o'rnatib, eski hisobni egallash mumkin).
- Iframe ichida (boshqa domenda) ishlatilsa, brauzerlar uchinchi tomon cookie'larini bloklaydi: bunday holda ichki platformaga SSO yoki bir domen (subdomen) ishlatish kerak (quyiga qarang).

## Admin: haqiqiy email + parol
Admin paneli `/admin` (kirish: `/admin/login`). Bu yagona haqiqiy login. Rollar `profiles.role`:
- `admin`: hamma narsa, jumladan mockni ochish/yopish (nashr), audit jurnali.
- `editor` (muharrir): statistikani, savollarni ko'radi va JSON yuklaydi; nashr qila olmaydi.

Hisob yaratish (bir marta, o'zingiz):

    pnpm admin:create sizning@email.uz "KuchliParol123"          # admin
    pnpm admin:create muharrir@email.uz "KuchliParol123" editor   # muharrir

Parol kamida 10 belgi; buyruq satrida beriladi va saqlanmaydi. Mavjud email bo'lsa parol yangilanadi va rol qo'yiladi.

Himoya: IP va email bo'yicha urinishlar limiti (15 daqiqada 20 / 6, baza ishlamasa rad etiladi), xato xabari sababni oshkor qilmaydi, har sahifa va har server amali rolni qayta tekshiradi (proxy faqat sessiya borligini tekshiradi), amallar `audit_log` ga yoziladi.
Bir brauzerda admin bo'lib kirgan odam o'sha sessiya bilan imtihon ham topshira oladi (sinash uchun); alohida sinash uchun boshqa brauzer yoki inkognito oynadan foydalaning.

## Keyinchalik: ichki platformaga ulash
Quyidagilar kodda tayyor va olib tashlanmagan:
- `profiles` jadvali (rol, ism, telefon, sinf, til, rozilik); `auth.users` bilan bog'liq `attempts.user_id`.
- `lib/supabase/{client,server,admin,proxy}.ts`, `proxy.ts`, RLS siyosatlari.
- [lib/participant.server.ts](../lib/participant.server.ts) `getParticipant()`: identifikatsiya usuli almashganda asosan shu va `app/start` o'zgaradi.

Variantlar:
1. **Mehmon hisobni haqiqiy hisobga ulash (natijalar saqlanadi):** `auth.admin.updateUserById(id, { email })` yoki OAuth identity'ni ulash; `user.id` o'zgarmaydi, shuning uchun attempt va javoblar yo'qolmaydi.
2. **Ichki platforma bilan SSO:** ichki platforma o'quvchini imzolangan token bilan yuboradi; Supabase'da shu token orqali sessiya beriladi (third-party auth yoki custom JWT). Shunda `/start` formasi kerak bo'lmasligi mumkin: ism/sinf/telefon ichki platformadan olinadi.
3. **Iframe:** ichki platforma sayti bu platformani `<iframe>` ichida ochsa, `.env` da `ALLOWED_FRAME_ANCESTORS="https://ichki.platforma.uz"` ni bering (CSP `frame-ancestors`). Cookie'lar uchun bir registrable-domen (masalan `mock.platforma.uz`) ishlatilsa, ular birinchi tomon bo'lib qoladi; boshqa domen bo'lsa 2-variant (SSO) kerak.

## Admin va ishtirokchi sessiyalari ajratilgan (2026-10-28)
Bitta brauzerda ham admin, ham ishtirokchi bo'lib ishlash mumkin: sessiya cookie'lari hududga qarab ajratiladi (`lib/supabase/area.ts`).
- `/admin...` — Supabase'ning standart cookie nomi; qolgan sahifalar — `sb-participant`.
- `proxy.ts` so'rovga `x-area` sarlavhasini qo'yadi; `lib/supabase/server.ts` va `lib/supabase/proxy.ts` shundan cookie nomini tanlaydi.
- Sabab: ilgari admin kirganda ishtirokchi sessiyasi almashib ketardi, natijada ishtirokchi sahifalarida qoralama variantlar ko'rinardi (admin RLS bilan hammasini ko'radi) va o'z natija sahifasi 404 berardi.
- Sinov: `npm run smoke` ikkala cookie bilan so'rov yuborib tekshiradi.
