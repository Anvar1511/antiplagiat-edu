<div align="center">

# antiplagiat-edu.uz

**O'zbekiston oliy ta'lim muassasalari uchun akademik halollik platformasi**

Plagiat · AI-matn aniqlash · Tarjima orqali ko'chirma · QR-tasdiqli sertifikat

[🇬🇧 English](README.md) · [🇺🇿 O'zbekcha](README.uz.md)

[**antiplagiat-edu.uz**](https://antiplagiat-edu.uz) · Termiz, Surxondaryo · «OXUS IT ACADEMY» MChJ

</div>

---

> **Bu repozitoriy haqida.** Bu yerda **veb-ilovaning manba kodi**
> (`src/` — React + TypeScript, ~24 000 satr) va platformaning texnik
> hujjatlari joylashgan. **Tekshiruv dvigateli**, to'lov funksiyalari va
> ma'lumotlar bazasi sxemasi yopiq (proprietary) — ular bu yerda **yo'q**.
> O'sha qismlar uchun **NDA asosida demo va kod ko'rigi** tashkil qilinadi —
> pastdagi «Aloqa» bo'limiga qarang.

---

## Muammo

O'zbekistonda har yili **500 000+ bitiruv malakaviy ishi, kurs ishi va
dissertatsiya** himoya qilinadi. Ularni tekshirish bo'yicha ikkita jiddiy
bo'shliq bor:

**1. Mavjud yechimlar O'zbekiston kontekstini qamramaydi.**
Bozordagi antiplagiat tizimlari asosan **rus segmentini** tekshiradi.
O'zbek tilidagi manbalar, mahalliy OTM ishlari va xalqaro ilmiy bazalar
tekshiruvdan tashqarida qoladi.

**2. AI yozgan matn eski usullar bilan topilmaydi.**
ChatGPT yozgan matn hech qayerdan ko'chirilmagan — u **yangi** matn.
Klassik plagiat tekshiruvi uni 100% original deb ko'rsatadi. Bugungi kunda
talabalar ishlarining sezilarli qismi shu yo'l bilan yozilmoqda.

Bunga uchinchi muammo qo'shiladi: **tarjima orqali ko'chirma**. Rus yoki
ingliz tilidagi matnni o'zbekchaga o'girib topshirish — an'anaviy tizimlar
uchun ko'rinmas.

## Yechim

Bir tekshiruvda **19 ta mustaqil modul** ishlaydi va natijalar bitta
hisobotga birlashtiriladi:

| | Modul | Nima qiladi |
|---|---|---|
| 📚 | **Plagiat tekshiruvi** | 1+ milliard hujjatdan iborat 13 ta tashqi baza |
| 🤖 | **AI-matn aniqlash** | ChatGPT / Gemini / Claude yozgan matnni aniqlaydi |
| 🌐 | **Tarjima plagiati** | UZ ↔ RU ↔ EN — tarjima orqali ko'chirilgan matn |
| 🔁 | **Parafraz aniqlash** | So'zlari o'zgartirilgan, ma'nosi bir xil matn |
| 🏫 | **Ichki hujjat bazasi** | Talaba ↔ talaba ko'chirma (o'sib boruvchi korpus) |
| 📝 | **Iqtibos ajratish** | To'g'ri rasmiylashtirilgan iqtibos plagiat deb hisoblanmaydi (APA, GOST, MLA) |
| 🧾 | **QR-tasdiqli sertifikat** | Universitet natijani mustaqil tekshira oladi |

Natija — **rasmiy PDF hisobot** va **QR kodli sertifikat**. Sertifikatdagi
QR kodi platformaning ochiq tekshiruv sahifasiga olib boradi, ya'ni
universitet natijaning haqiqiyligini talabaning so'ziga ishonmasdan
tasdiqlay oladi.

## Ekran ko'rinishlari

<div align="center">

### Bosh sahifa
<img src="screenshots/01-bosh-sahifa.png" alt="Bosh sahifa" width="850">

### Asosiy imkoniyatlar
<img src="screenshots/02-imkoniyatlar.png" alt="Imkoniyatlar" width="850">

### 19 ta tekshiruv moduli va manbalar bazasi
<img src="screenshots/03-manbalar.png" alt="Manbalar bazasi" width="850">

### Tariflar — talaba, ustoz va tashkilot uchun
<img src="screenshots/04-tariflar.png" alt="Tariflar" width="850">

### Uch tilda: o'zbek, rus, ingliz
<img src="screenshots/06-landing-en.png" alt="Inglizcha interfeys" width="850">

### Mobil ko'rinish
<img src="screenshots/05-mobil.png" alt="Mobil" width="300">

</div>

## Nima uchun bizniki boshqacha

Bu farqlar marketing gapi emas — ularning har biri alohida ishlab chiqilgan
texnik modul:

**Xalqaro bazalar + mahalliy kontekst birga.**
Crossref, OpenAlex, Semantic Scholar, CORE, PubMed, arXiv kabi xalqaro
bazalar bilan bir qatorda CyberLeninka (rus ilmiy segmenti) va o'zbek
manbalari (ziyonet.uz, natlib.uz, lex.uz, OTM saytlari) ham tekshiriladi.

**Tarjima orqali ko'chirma aniqlanadi.**
Matn avtomatik tarjima qilinib, boshqa tillardagi manbalarga qarshi ham
solishtiriladi. Bu O'zbekistonda eng ko'p uchraydigan, lekin deyarli hech
qayerda tekshirilmaydigan ko'chirma turi.

**O'sib boruvchi ichki korpus.**
Har bir tekshirilgan ish barmoq izi (fingerprint) ko'rinishida saqlanadi va
keyingi tekshiruvlarda solishtiriladi. **Hujjat matni saqlanmaydi** — faqat
qaytarib bo'lmaydigan xesh. Bu maxfiylik talabi bilan tanlangan yechim:
platformada talabaning ishi saqlanmaydi, lekin ko'chirma baribir topiladi.

**AI aniqlash — bitta modeldan emas, ansambldan.**
Bitta model xato qilishi mumkin. Bir nechta mustaqil «hakam» baho beradi va
ular kelishmasa, tizim buni **ishonch darajasi** sifatida ochiq ko'rsatadi —
foydalanuvchiga soxta aniqlik ko'rsatilmaydi.

**Manba ishlamasa — yashirilmaydi.**
Tashqi baza javob bermasa yoki limitga urilsa, hisobotda **qaysi modul
ishlamagani ochiq yoziladi**. Foydalanuvchi to'liq bo'lmagan tekshiruvni
to'liq deb o'ylab qolmaydi.

## Kimlar uchun

| Foydalanuvchi | Qanday ishlatadi |
|---|---|
| **Talaba** | Ishini himoyagacha o'zi tekshiradi, sertifikat oladi |
| **Ustoz** | O'quvchilariga topshiriq beradi, natijalarni bir panelda ko'radi |
| **Universitet** | Korporativ kabinet: cheksiz hisoblar, umumiy kvota, hisobotlar |
| **Telegram bot** | Saytga kirmasdan, bot orqali tez tekshiruv |

## Holat va natijalar

```
Foydalanuvchilar        1 400+
Daromad                 36 mln so'm  (birinchi 2 oyda)
Tekshiruv modullari     19 ta
Hujjatlar bazasi        1+ milliard
Interfeys tillari       3 (uz / ru / en)
Holat                   Ishlab turibdi — antiplagiat-edu.uz
```

> Ko'rsatkichlar oxirgi yangilanish sanasiga oid. Joriy raqamlar uchun
> [aloqa](#aloqa) bo'limiga qarang.

## Texnik hujjatlar

| Hujjat | Mazmuni |
|---|---|
| [**Arxitektura**](docs/ARCHITECTURE.md#uzbek) | Tizim tuzilishi, ma'lumot oqimi, diagrammalar |
| [**Texnologiyalar**](docs/TECH_STACK.md#uzbek) | Stack va har bir tanlovning sababi |
| [**Algoritm**](docs/ALGORITHM.md#uzbek) | Tekshiruv qanday ishlaydi — texnik tavsif |
| [**Xavfsizlik**](docs/SECURITY.md#uzbek) | Ma'lumot himoyasi va maxfiylik yondashuvi |
| [**Yo'l xaritasi**](docs/ROADMAP.md#uzbek) | Keyingi bosqichlar |

## Repozitoriydagi kod

Bu yerda **veb-ilova moduli** joylashgan — talaba, ustoz va universitetlar
foydalanadigan mijoz qismi. **Asl kommit tarixi** bilan chop etilgan (2025–2026).

```
src/pages/         18 sahifa — tekshiruv, hisobot, kabinet, admin
src/components/    64 ta UI komponent
src/lib/           hisobot yaratish, PDF, natijani ko'rsatish
src/i18n/          to'liq uz / ru / en tarjimalar
src/integrations/  tiplashtirilgan Supabase mijozi
public/            statik fayllar
```

**Stack:** React 18 · TypeScript · Vite · Tailwind CSS · shadcn/ui · Recharts ·
jsPDF. Har bir tanlovning sababi — [Texnologiyalar](docs/TECH_STACK.md#uzbek).

### Ishga tushirish

```bash
npm install
npm run dev
```

Ilova uchta muhit o'zgaruvchisini kutadi — ularni `.env` fayliga yozing:

```
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
VITE_SUPABASE_PROJECT_ID=
```

Boshqa buyruqlar: `npm run build`, `npm run test`, `npm run typecheck`,
`npm run lint`.

> **Eslatma.** Backend — tekshiruv dvigateli, 13 ta manba integratsiyasi,
> to'lov funksiyalari va bazasi migratsiyalari — yopiq va alohida
> repozitoriyda turadi. Shuning uchun bu modul mustaqil yig'iladi va
> type-check'dan o'tadi, lekin haqiqiy tekshiruv uchun biz chop etmaydigan
> backend kalitlari kerak.

## Jamoa

| Ism | Rol | Tajriba |
|---|---|---|
| **Anvar Raxmadullayev** | Asoschi, CEO | 5 yil — raqamli marketing va biznes |
| **Oybek Mavlonov** | Marketing va sotuv | 3 yil — marketing, sotuv |
| **Abdulla Avazov** | Loyiha menejeri | 2 yil — mahsulot boshqaruvi |

## Aloqa

- **Sayt** — [antiplagiat-edu.uz](https://antiplagiat-edu.uz)
- **Telegram** — [@antiplagiat_supportbot](https://t.me/antiplagiat_supportbot)
- **Email** — info@antiplagiat-edu.uz
- **Tashkilot** — «OXUS IT ACADEMY» MChJ, Termiz shahri, Surxondaryo viloyati

**Hakamlar va investorlar uchun:** to'liq demo, jonli tizimni ko'rish va
NDA asosida kod ko'rigi tashkil qilinadi. Yuqoridagi manzillarga murojaat qiling.

---

<div align="center">
<sub>

© 2026 «OXUS IT ACADEMY» MChJ. Barcha huquqlar himoyalangan.<br>
Mahsulot kodi yopiq. Bu repozitoriy faqat tanishtiruv uchun.

</sub>
</div>
