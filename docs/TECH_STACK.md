# Tech Stack

> 🇬🇧 **English** · [🇺🇿 O'zbekcha](#uzbek)

Each choice is listed with its reason — the list itself matters less than
**why this and not something else**.

## Frontend

| Technology | Role | Why this one |
|---|---|---|
| **React 18** | UI library | Large ecosystem, component reuse |
| **TypeScript** | Language | Catches a large class of errors **before** runtime — essential in a system handling payments and quotas |
| **Vite** | Build | Fast builds, automatic code splitting |
| **Tailwind CSS** | Styling | One design system; mobile and desktop from one codebase |
| **shadcn/ui** | Components | Accessibility built in, full design control retained |
| **Framer Motion** | Animation | Page transitions and non-janky loading |
| **Recharts** | Charts | Report visualisations |
| **jsPDF** | PDF | Report and certificate generation in the browser |

**Code splitting** is worth calling out: the PDF generator and charting
libraries are heavy. They load on the report page, not the landing page — so a
mobile user on a slow connection opens the site quickly.

## Backend

| Technology | Role | Why this one |
|---|---|---|
| **Supabase Edge Functions** | Serverless compute | No always-on server needed; load is seasonal |
| **Deno** | Runtime | Secure by default — no file or network access without explicit permission |
| **PostgreSQL** | Database | Transactions, RLS and full-text search in one system |
| **Row Level Security** | Access control | Permission checks live in the **database**, not the application |
| **pgmq + pg_cron** | Queue and scheduling | Email queue, automated cleanup |

### Why serverless

Load for an education product is highly uneven across the year: low from
January to April, an order of magnitude higher in May–June (defense season),
moderate for the rest. An always-on server is wrong in both directions — too
small in season, wasted spend outside it. Serverless bills actual usage and
expands automatically when the season hits.

### Why PostgreSQL

The project simultaneously required **transactions** (payments and quota),
**row-level security**, **array indexing** (fingerprint comparison), **JSON
storage** (cache) and **scheduled jobs**. PostgreSQL provides all of these, so
no additional systems needed to be introduced.

## Detection coverage

| Source | Coverage | Segment |
|---|---|---|
| Crossref | 130M+ | International scholarly metadata |
| OpenAlex | 250M+ | Open academic graph |
| Semantic Scholar | 200M+ | AI-powered research database |
| CORE | 250M+ | Open access — **full text** |
| PubMed | 37M+ | Medicine and biology |
| Europe PMC | 40M+ | European biomedical literature |
| arXiv | 2.4M+ | Physics, mathematics, CS preprints |
| DOAJ | 20K+ journals | Open access journals |
| CyberLeninka | 3M+ | **Russian academic segment** — full text |
| Wikipedia | 60M+ | EN / RU / UZ |
| Google Books | 40M+ | Books and publications |
| Internet Archive | 35M+ | Historical and archived documents |
| Uzbek sources | — | ziyonet.uz, natlib.uz, lex.uz, university sites |

**CyberLeninka and the Uzbek sources** are the two decisive entries for the
local market. International systems do not cover them.

### AI and analysis

| Module | Purpose |
|---|---|
| **LLM ensemble** | Several independent models score AI-written text |
| **Statistical analysis** | Burstiness, TTR, sentence rhythm — measurable traits of AI text |
| **Translation module** | UZ ↔ RU ↔ EN — detects copying through translation |
| **Internal corpus** | Student ↔ student comparison via fingerprints |

## Integrations

| Service | Purpose |
|---|---|
| **Payme** | Payments (Uzbekistan's national payment system) |
| **Telegram Bot API** | Checking via bot, OTP delivery |
| **QR codes** | Independent certificate verification |

## Quality controls

| Control | Why |
|---|---|
| **TypeScript strict** | Type errors block the build |
| **Migrations** | Every schema change is versioned and reversible |
| **Error boundaries** | One failing component does not white-screen the page |
| **Specific error messages** | Users see **what happened**, not "an error occurred" |

---

<a name="uzbek"></a>

# Texnologiyalar (O'zbekcha)

> [🇬🇧 English versiya yuqorida](TECH_STACK.md) · 🇺🇿 **O'zbekcha**

Har bir tanlov sababi bilan yozilgan — ro'yxatning o'zi emas, **nima uchun
aynan shu** degan savolga javob muhim.

---

## Frontend

| Texnologiya | Rol | Nima uchun aynan bu |
|---|---|---|
| **React 18** | UI kutubxonasi | Katta ekotizim, komponentlarni qayta ishlatish |
| **TypeScript** | Til | Xatolarning katta qismi ishga tushirishdan **oldin** topiladi — to'lov va kvota bilan ishlaydigan tizimda bu shart |
| **Vite** | Build tizimi | Tez yig'ish, avtomatik kod bo'lish (code splitting) |
| **Tailwind CSS** | Uslublar | Dizayn tizimi bir joyda; mobil va desktop bitta koddan |
| **shadcn/ui** | Komponentlar | Kirish imkoniyati (accessibility) tayyor, dizayn to'liq nazoratda |
| **Framer Motion** | Animatsiya | Sahifa o'tishlari va sakrashsiz yuklanish |
| **Recharts** | Diagrammalar | Hisobotdagi grafiklar |
| **jsPDF** | PDF | Hisobot va sertifikatni brauzerda yaratish |

**Kod bo'lish (code splitting)** alohida ta'kidlanadi: PDF generatori va
diagramma kutubxonalari og'ir. Ular bosh sahifada emas, faqat hisobot
sahifasida yuklanadi. Natijada sekin internetli mobil foydalanuvchi bosh
sahifani tez ochadi.

## Backend

| Texnologiya | Rol | Nima uchun aynan bu |
|---|---|---|
| **Supabase Edge Functions** | Serversiz hisoblash | Doimiy server saqlash shart emas; yuklama mavsumiy |
| **Deno** | Runtime | Xavfsizlik sukut bo'yicha: ruxsatsiz fayl/tarmoqqa kira olmaydi |
| **PostgreSQL** | Ma'lumotlar bazasi | Tranzaksiyalar, RLS, to'liq matnli qidiruv — hammasi bitta tizimda |
| **Row Level Security** | Kirish nazorati | Ruxsat tekshiruvi ilovada emas, **bazada** |
| **pgmq + pg_cron** | Navbat va rejalashtirish | Elektron pochta navbati, avtomatik tozalash |

### Nima uchun serversiz

Ta'lim mahsulotining yuklamasi yil davomida notekis:

```
Yanvar–aprel     past
May–iyun         o'nlab barobar yuqori   ← himoya mavsumi
Iyul–dekabr      o'rtacha
```

Doimiy ishlab turadigan server bu holatda ikki tomonlama noqulay: mavsumda
yetmaydi, qolgan vaqtda bekorga pul ketadi. Serversiz model faqat haqiqiy
foydalanishga to'laydi va mavsumda avtomatik kengayadi.

### Nima uchun PostgreSQL

Loyihada bir vaqtning o'zida kerak bo'ldi: **tranzaksiyalar** (to'lov va
kvota), **satr darajasidagi xavfsizlik**, **massivlar bo'yicha indeks**
(barmoq izlarini solishtirish), **JSON saqlash** (kesh) va **rejalashtirilgan
vazifalar**. Bularning hammasi PostgreSQL'da bor — alohida tizimlar
ulash shart emas.

## Tekshiruv modullari

### Akademik bazalar

| Manba | Qamrov | Segment |
|---|---|---|
| Crossref | 130M+ | Xalqaro ilmiy metadata |
| OpenAlex | 250M+ | Ochiq akademik graf |
| Semantic Scholar | 200M+ | AI-asoslangan ilmiy baza |
| CORE | 250M+ | Ochiq kirish — **to'liq matn** |
| PubMed | 37M+ | Tibbiyot va biologiya |
| Europe PMC | 40M+ | Yevropa biotibbiyot |
| arXiv | 2.4M+ | Fizika, matematika, IT preprintlari |
| DOAJ | 20K+ jurnal | Ochiq kirishli jurnallar |
| CyberLeninka | 3M+ | **Rus ilmiy segmenti** — to'liq matn |
| Wikipedia | 60M+ | EN / RU / UZ |
| Google Books | 40M+ | Kitoblar va nashrlar |
| Internet Archive | 35M+ | Tarixiy va arxiv hujjatlar |
| O'zbek manbalari | — | ziyonet.uz, natlib.uz, lex.uz, OTM saytlari |

**CyberLeninka va o'zbek manbalari** — bu ikkitasi mahalliy bozor uchun hal
qiluvchi. Xalqaro tizimlar ularni qamramaydi.

### AI va tahlil

| Modul | Vazifa |
|---|---|
| **LLM ansambli** | AI yozgan matnni bir nechta mustaqil model baholaydi |
| **Statistik tahlil** | Burstiness, TTR, gap ritmi — AI matnining o'lchanadigan belgilari |
| **Tarjima moduli** | UZ ↔ RU ↔ EN — tarjima orqali ko'chirmani topish |
| **Ichki korpus** | Talaba ↔ talaba solishtirish, barmoq izlari orqali |

## Integratsiyalar

| Xizmat | Vazifa |
|---|---|
| **Payme** | To'lov (O'zbekiston milliy to'lov tizimi) |
| **Telegram Bot API** | Bot orqali tekshiruv, OTP yuborish |
| **QR kod** | Sertifikat haqiqiyligini mustaqil tekshirish |

## Sifat nazorati

| Vosita | Nima uchun |
|---|---|
| **TypeScript strict** | Tiplar bo'yicha xatolar build bosqichida bloklanadi |
| **Migratsiyalar** | Bazadagi har bir o'zgarish versiyalangan va qaytariladigan |
| **Xatolik chegarasi (Error Boundary)** | Bitta komponent qulasa ham butun sahifa oq bo'lib qolmaydi |
| **Aniq xato xabarlari** | Foydalanuvchi «Xatolik yuz berdi» emas, **nima bo'lganini** ko'radi |
