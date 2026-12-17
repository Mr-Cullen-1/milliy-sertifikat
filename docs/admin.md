# Admin paneli

Manzil: `/admin` (kirish: `/admin/login`; hisob yaratish: [docs/auth.md](auth.md)). Panel faqat o'zbek tilida.

## Bo'limlar (yon menyu)
| Guruh | Bo'lim | Nima ko'rinadi / qilinadi |
|---|---|---|
| Boshqaruv | **Boshqaruv** | e'tibor talab qiladigan narsalar (ochiq xabarlar, qotib qolgan urinishlar), 8 ta bosiladigan ko'rsatkich, variantlar qisqacha, darajalar, oxirgi urinishlar |
| Boshqaruv | **Statistika** | davr (7/30/90/180 kun yoki sana oralig'i), Veb/Android filtri, kunlik faol/yangi/urinish, voronka, haftalik kohortlar (D1/D7/D30), variantlar, ball gistogrammasi, darajalar, bo'limlar aniqligi, eng zaif elementlar |
| Kontent | **Imtihonlar** | holat bo'yicha tablar; admin: nashr/arxiv/qayta ochish (tasdiqlash oynasi bilan) |
| Kontent | Imtihon tafsiloti | tayyorlik tekshiruvi (qoralama), har savol bo'yicha haqiqiy "to'g'ri %" va shubhali savol belgisi, **Talaba ko'rinishi** (45 savol + kalit) |
| Kontent | **Savollar** | bank (imtihon/mashq zaxirasi tablari), filtrlar, matn qidiruvi, saralash, "Mockda" ustuni |
| Kontent | Savol ko'rinishi | talaba ko'rinishi (4 til), o'qiladigan kalit, tahlil (nechta javob, to'g'ri %), xabarlar, holat o'tishlari (qoralama → ko'rib chiqish → arxiv) |
| Kontent | **Mashq** | mashq zaxirasi: bo'lim x qiyinlik matritsasi, sessiyalar, eng qiyin va hech ishlatilmagan savollar |
| Kontent | **Xabarlar** | ishtirokchilar yuborgan "Savolda xato bor" xabarlari (savol bo'yicha guruhlangan); yopish uchun izoh kerak |
| Kontent | **Yuklash** | JSON import: **Tekshirish** (yangi/mavjud soni, kod bandligi), **Tekshirib yuklash** |
| Odamlar | **Ishtirokchilar** | filtrlar (sinf, til, Pro, test, platforma), saralash, CSV; profil sahifasi (tahrirlash, bo'limlar aniqligi, mashq, urinishlar, o'chirish) |
| Odamlar | **Natijalar** | filtrlar (variant, holat, sana, qidiruv), CSV; urinish tafsiloti (savol-baravar javoblar), qotib qolganini majburan yakunlash |
| Odamlar | **Parol so'rovlari** (administrator, superadmin) | ishtirokchining "parolni unutdim" so'rovlari: telefon orqali tekshirib tasdiqlash (eski parol bekor, ishtirokchi o'zi yangisini qo'yadi) yoki rad etish; yon panelda ochiq so'rovlar nishoni |
| Tizim | **Xodimlar** (faqat superadmin) | admin/muharrir qo'shish, rolni almashtirish, parolni tiklash, olib tashlash |
| Tizim | **Audit** (administrator, superadmin) | amal, kim va sana bo'yicha filtr; yozuvlar o'zgarmaydi |
| — | **Mening hisobim** | o'z parolini almashtirish |

Test akkauntlar (`@tester.invalid`) va xodimlar statistika/ko'rsatkichlarga kirmaydi; ro'yxatlarda "test" belgisi bilan ko'rinadi. Vaqtlar Asia/Tashkent bo'yicha.

## Interfeys tuzilishi (A+ Mock maketlari, 2026-12-17)
Maket: `Aplus-Admin-UX/`. Hamma ro'yxat bir ekranga sig'adi: bitta karta ichida tablar (sonli belgilar bilan) + filtr paneli + 8 qatorli jadval + sahifalash (`PAGE_SIZE = 8`).
- **Ro'yxat + yon panel** (Natijalar, Ishtirokchilar, Audit, Xabarlar, Xodimlar): qator bosilsa o'ngda panel ochiladi (`?sel=<id>`; bo'lmasa birinchi qator, `?sel=none` yopadi). URL filtr va tanlangan qatorni saqlaydi, shuning uchun ro'yxatga qaytganda o'sha holat tiklanadi.
- **Filtr paneli** (`FilterForm`): tanlov o'zgarishi darrov qo'llanadi, qidiruvda Enter; qo'shimcha filtrlar «Filtrlar» oynasida; «Filtrlarni tozalash».
- **Yo'l ko'rsatkichi** yuqori satrda (`PageHeader` portal orqali `#admin-crumbs` ga chizadi).
- **Imtihonlar**: qoralamani nashr qilish oynasi tayyorlik tekshiruvini ko'rsatadi (45 topshiriq, 7 bo'lim, 45 kalit); bo'lmasa «Nashr qilish» yopiq. Serverdagi `publish_exam` baribir o'zi tekshiradi.
- **Yuklash**: 3 qadamli usta (Fayl tanlash → Tekshirish → Tasdiqlash); xatolar savol raqami va maydon yo'li bilan; fayl qadamlar orasida saqlanadi.
- **Savollar banki** faqat imtihon zaxirasi; **mashq savollari** `/admin/questions?pool=practice` (bo'lim → mavzu → savollar), **Mashqlar tahlili** `/admin/practice`.
- **Xabarlar**: ro'yxat `/admin/reports`, batafsil `/admin/reports/[savol]` (xabarlar, savol va yechim, qarorlar tarixi). Qaror formasida «Tuzatilgan nusxa kodi» (yangi variant/savol kodi) qaror izohiga bog'lanadi va tarixda ko'rinadi.
- **Variant ko'rigi** `/admin/exams/[id]/preview`: bitta savol, kalit yashirin (tugma bilan), 1–45 tezkor o'tish, ko'rilgan/belgilangan savollar (faqat brauzerda).
- Telefon muharrirga maskalangan (`showPhone`); to'liq raqam faqat administratorga.

## Rollar
Panelda uch rol bor. Bazada faqat `admin` va `editor` saqlanadi (migratsiya kerak emas): **superadmin** = bazada `admin` + email `config/staff.ts` ro'yxatida (yoki `SUPERADMIN_EMAILS` muhit o'zgaruvchisi, vergul bilan); **administrator** = bazada `admin`; **metodist** = bazada `editor`. Kod: `lib/auth/roles.ts`, `lib/auth/admin.ts`.

| Imkoniyat | Superadmin | Administrator | Metodist |
|---|:-:|:-:|:-:|
| Ko'rish: boshqaruv, statistika, imtihonlar, savollar, mashqlar, natijalar, ishtirokchilar, xabarlar | ✅ | ✅ | ✅ |
| JSON import | ✅ | ✅ | ✅ |
| Savol holati: qoralama ↔ ko'rib chiqish, arxivlash, tiklash | ✅ | ✅ | ✅ |
| Xabarlarni yopish / rad etish | ✅ | ✅ | ✅ |
| Variantni nashr / arxiv / qayta ochish | ✅ | ✅ | ❌ |
| Ishtirokchi: Pro, tahrir, o'chirish; to'liq telefon | ✅ | ✅ | ❌ (telefon maskalangan) |
| Majburan yakunlash, CSV eksport, Audit | ✅ | ✅ | ❌ |
| Parol so'rovlarini ko'rish va tasdiqlash | ✅ | ✅ | ❌ |
| **Test akkaunt** yaratish va kirish havolasi | ✅ | ❌ | ❌ |
| **Xodimlar**: qo'shish, rol, boshqa xodim paroli, kirish huquqini bekor qilish | ✅ | ❌ | ❌ |
| O'z parolini almashtirish | ✅ | ✅ | ✅ |

- Superadmin hisobini o'zgartirib, olib tashlab bo'lmaydi; boshqa xodim uning parolini tiklay olmaydi. O'zingizni ham o'zgartirib/olib tashlab bo'lmaydi. Oxirgi adminni pasaytirib/olib tashlab bo'lmaydi.
- **Xodim qo'shish:** *Xodimlar* → «Xodim qo'shish» (ism, email, rol: administrator yoki metodist, parol generatori bor). Superadmin roli UI orqali berilmaydi: faqat `config/staff.ts` / muhit o'zgaruvchisi. Konsol orqali: `pnpm admin:create`.
- Hamma amal auditga yoziladi.

## Ishtirokchi xabarlari («Savolda xato bor»)
Ishtirokchi tahlil oynasida (natija va xatolar daftari) bayroq tugmasi orqali sabab (noto'g'ri kalit / matn / tarjima / chizma / boshqa) va izoh yuboradi. Faqat o'zi ko'rgan savol, kuniga 30 tagacha, bir xil ochiq xabar takrorlanmaydi. Admin panelda *Xabarlar* bo'limi savol bo'yicha guruhlaydi; **Hal qilindi** (izoh majburiy) yoki **Rad etish**. Nashr etilgan savol o'zgarmaydi: xato tasdiqlansa to'g'rilangan yangi variant yuklab, eskisini arxivlang.

## Veb / Android platforma belgisi
`profiles.platform` (`web` | `android` | bo'sh = noma'lum). Veb `/start` da `web` qo'yadi. **Android ilovasi** ro'yxatdan o'tgach o'z profilida belgilashi kerak: `update profiles set platform = 'android' where id = auth.uid()` (ustun bo'yicha UPDATE huquqi berilgan). Xabarni Android'dan yuborishda `report_question` RPC ga `p_source = 'android'` bering. Belgilanmaguncha Statistikadagi Android filtri bo'sh chiqadi.

## Joylash tartibi
Migratsiya `supabase/migrations/20261217100000_admin_v2.sql` (platform ustuni, `question_reports`, yangi/yangilangan `admin_*` RPC lar) kodni deploy qilishdan **oldin** qo'llanadi: `npx supabase@latest db push --db-url "$SUPABASE_DB_URL"` (yoki SQL editor). Eski RPC imzolari (`admin_attempts`, `admin_participants`) o'zgargan.

## Variantlar (A–F) va ochish tartibi
- Hozir **A–F** hammasi nashr etilgan (talabalar ko'radi, variantlar uchun Pro talab qilinmaydi). Pro faqat tahlilni to'liq ochadi: natija va xatolar daftarida dastlabki 5 ta tahlil hamma uchun ochiq, qolganlari Pro bilan.
- Ochish: *Imtihonlar* → variant yonidagi **Ochish (nashr)**. Tizim avval tekshiradi: 45 topshiriq, bo'limlar 1–32 Y-1 / 33–35 Y-2 / 36–45 O, bo'limlar bo'yicha sonlar (2/11/8/3/4/14/3), kalitlar bor, arxivlangan savol yo'q. Muammo bo'lsa sababi ko'rsatiladi.
- **Nashrdan keyin savollar o'zgarmas** (natijalar buzilmasligi uchun). Savolda xato topilsa: mockni **Yopish (arxiv)**, to'g'rilangan variantni yangi `external_id` yoki yangi kod bilan yuklash.
- Yopilgan (arxiv) mock: yangi urinish boshlanmaydi, mavjud natijalar saqlanadi; **Qayta ochish** mumkin.

## Pro huquqi va test akkaunt (ishtirokchilar sahifasi)
- **Pro huquqi** (`profiles.is_pro`, faqat admin beradi) ishtirokchiga hamma variantni (qoralama va arxivdagilarni ham, nashr qilinmasdan) ochib topshirish va natijada/xatolar daftarida tahlilni to'liq ko'rish imkonini beradi. Boshqa ishtirokchilarga ta'sir qilmaydi. Foydalanuvchi bu ustunni o'zi o'zgartira olmaydi (UPDATE huquqi yo'q).
- **Test akkaunt:** *Ishtirokchilar* → **Test akkaunt yaratish** (Pro bilan yaratiladi, `t-<uuid>@tester.invalid`; telefon va sinf formal to'ldiriladi). Kirish: qatordagi **Kirish havolasi** bir martalik havola beradi (`/enter?t=…`, taxminan 1 soat amal qiladi); havola ochilgan brauzerda ishtirokchi sessiyasi ochiladi (admin sessiyasi alohida qoladi). Havola faqat `@tester.invalid` akkauntlar uchun beriladi, hamma amallar audit jurnaliga yoziladi.

## JSON yuklash formati
Namuna: *Yuklash* sahifasidagi "Namunaviy JSON" (yoki `content/variants/variant-A.json`).
Ikki shakl: **savollar massivi** (faqat bankka) yoki `{ "exam": { "title", "code" }, "questions": [45 ta] }` (savollar + mock qoralamasi).

Savol maydonlari: `type` (y1|y2|o), `block`, `topic` (1–103, blokka tegishli), `difficulty` (L1|L2|L3), `stem_md`, `payload`, `key`, `solution_md`, `mistake_note_md`, `est_seconds`, `external_id`, `i18n` (`ru`/`kaa`/`en`: `stem_md`, `payload`, `solution_md`, `mistake_note_md`), `payload.figure` (`{svg, alt}`).
Tekshiruvlar: payload shakli, kalit shakli, kalit va payload mosligi, tarjima tuzilishi bir xilligi, SVG xavfsizligi, mock uchun blueprint.
`external_id` bo'yicha qayta yuklash dublikat yaratmaydi.

## Kontent qayta generatsiya
`pnpm content:dump` generatorlardan 6 ta variantni `content/variants/*.json` ga yozadi; `pnpm content:seed` ularni bazaga yuklaydi va A ni ochadi (idempotent). Batafsil: [docs/content.md](content.md).
