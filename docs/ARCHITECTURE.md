# Architecture

> 🇬🇧 **English** · [🇺🇿 O'zbekcha](#uzbek)

This document describes the platform's technical structure. The source code
is proprietary — what follows are the architectural decisions and the
reasoning behind them.

## Overview

The platform is built on a **serverless** architecture: there is no
continuously running server, and compute starts only when a request arrives.
This was a deliberate choice for an education product, where load is highly
uneven — during defense season (May–June) daily checks rise by an order of
magnitude, and stay low the rest of the year.

```mermaid
flowchart LR
    subgraph M["CLIENT"]
        direction TB
        web["Web app<br/>React + TypeScript"]
        tg["Telegram bot"]
    end

    subgraph E["SERVERLESS LAYER"]
        direction TB
        check["Check<br/>engine"]
        biz["Payments · Auth<br/>Certificates"]
    end

    subgraph D["DATA — PostgreSQL"]
        direction TB
        ctrl[("Queue · Cache<br/>API budget")]
        fp[("Fingerprints<br/>no text, hashes only")]
        rls[("User data<br/>row level security")]
    end

    subgraph X["EXTERNAL SOURCES"]
        direction TB
        acad["13 academic databases<br/>Crossref · OpenAlex · PubMed…"]
        llm["LLM ensemble<br/>AI-text judges"]
    end

    web --> check
    tg --> check
    web --> biz
    biz --> rls

    check --> ctrl
    check --> fp
    check --> llm
    ctrl --> acad
```

## The path of a single check

1. The user uploads a document (PDF / DOCX / text).
2. Text is extracted and sanitized.
3. The engine requests a slot in the **queue**.
4. Quota is consumed **atomically** — this happens after the queue admission,
   so a busy system never charges a user for a check it did not run.
5. In parallel: source databases are searched (through cache and rate budget),
   and the text is scored by an **ensemble of AI judges**.
6. Properly formatted citations are excluded.
7. Scores are combined into a single report.
8. A fingerprint is stored — **without the document text**.

```mermaid
sequenceDiagram
    autonumber
    participant U as User
    participant E as Check engine
    participant Q as Queue
    participant C as Cache + budget
    participant S as External sources
    participant A as AI judges

    U->>E: Document (PDF / DOCX / text)
    E->>E: Extract and sanitize text
    E->>Q: Request a slot
    Q-->>E: Admitted (or "please wait")
    E->>E: Consume quota atomically

    par Source search
        C-->>E: Cached result
        E->>C: Query (per source)
        C->>S: On cache miss — request
        S-->>C: Result (written to cache)
    and AI analysis
        E->>A: Text chunks
        A-->>E: Several independent scores
    end

    E->>E: Exempt citations
    E->>E: Fuse scores
    E-->>U: Report + certificate
    E->>E: Store fingerprint (no text)
```

### Why there is a queue

Each check issues roughly **79 external HTTP requests**. If 20 students check
at once, 1,580 requests fire simultaneously and hit external rate limits — so
**everyone** gets a degraded result.

The queue prevents this: only a bounded number of checks run at a time; the
rest wait a few seconds and then receive a **complete** check. The limit lives
in the database and can be changed without redeploying.

### Why there is a cache

Fifty students at one university write on similar topics, producing largely
identical search queries. The cache has two layers: search results per source,
and the fetched page text.

### API budget

Each serverless invocation runs in isolation and cannot see the others, so a
"N requests per second" limit cannot be enforced in application code. Instead
the counter lives **in the database** and is updated atomically, so all
parallel checks draw from one shared budget. When a budget is exhausted, that
source is skipped for that check — and this is **disclosed to the user**.

## Layers

**Client** — a single-page application, no server-side rendering; heavy parts
(PDF generation, charts) load on demand. Three languages are fully supported:
Uzbek, Russian, English — not only in the interface, but in results, reports
and certificates.

**Serverless** — 16 separate functions (check engine, payments, auth,
certificate signing, Telegram bot, email queue, and others). The separation is
a **security boundary**: payment logic runs apart from checking logic, so a
fault in one does not affect the other.

**Data** — PostgreSQL with **Row Level Security**. Access control lives in the
database itself rather than in application code, so even an application bug
cannot expose another user's data. The schema is versioned through **75
migrations**. See [Security](SECURITY.md).

## Scale

| Load | Approach |
|---|---|
| Many concurrent checks | Queue with bounded parallelism |
| Repeated searches | Two-layer cache |
| External API limits | Shared budget counter in the database |
| Uneven seasonal load | Serverless — scales automatically |
| Large documents (80 pages) | Chunked processing, inverted index |

## Project size

```
Serverless functions      16
Application pages         18
Database                  37 tables, 75 migrations
Codebase                  ~39,500 lines (TypeScript + SQL)
Detection modules         19
Interface languages       3
```

---

<a name="uzbek"></a>

# Arxitektura (O'zbekcha)

> [🇬🇧 English versiya yuqorida](ARCHITECTURE.md) · 🇺🇿 **O'zbekcha**

Bu hujjat platformaning texnik tuzilishini tavsiflaydi. Manba kodi
yopiq — bu yerda arxitektura qarorlari va ularning sabablari yoritilgan.

---

## Umumiy ko'rinish

Platforma **serversiz (serverless)** arxitekturada qurilgan: doimiy
ishlab turadigan server yo'q, hisoblash faqat so'rov kelganda ishga
tushadi. Bu ta'lim mahsuloti uchun ataylab tanlangan — yuklama yil
davomida notekis: himoya mavsumida (may–iyun) kunlik tekshiruvlar soni
o'nlab barobar oshadi, qolgan oylarda past bo'ladi.

```mermaid
flowchart LR
    subgraph M["MIJOZ"]
        direction TB
        web["Veb-ilova<br/>React + TypeScript"]
        tg["Telegram bot"]
    end

    subgraph E["SERVERSIZ QATLAM"]
        direction TB
        check["Tekshiruv<br/>dvigateli"]
        biz["To'lov · Auth<br/>Sertifikat"]
    end

    subgraph D["MA'LUMOTLAR — PostgreSQL"]
        direction TB
        ctrl[("Navbat · Kesh<br/>API budjeti")]
        fp[("Barmoq izlari<br/>matnsiz, faqat xesh")]
        rls[("Foydalanuvchi ma'lumotlari<br/>satr darajasida himoya")]
    end

    subgraph X["TASHQI MANBALAR"]
        direction TB
        acad["13 ta akademik baza<br/>Crossref · OpenAlex · PubMed…"]
        llm["LLM ansambli<br/>AI-matn hakamlar"]
    end

    web --> check
    tg --> check
    web --> biz
    biz --> rls

    check --> ctrl
    check --> fp
    check --> llm
    ctrl --> acad
```

## Bir tekshiruvning yo'li

Foydalanuvchi «Tekshirish» tugmasini bosganda quyidagilar ketma-ket sodir
bo'ladi:

```mermaid
sequenceDiagram
    autonumber
    participant F as Foydalanuvchi
    participant E as Tekshiruv dvigateli
    participant N as Navbat
    participant K as Kesh + budjet
    participant B as Tashqi bazalar
    participant A as AI hakamlar

    F->>E: Hujjat (PDF / DOCX / matn)
    E->>E: Matnni ajratish va tozalash
    E->>N: Navbatda joy so'rash
    N-->>E: Ruxsat (yoki «biroz kuting»)
    E->>E: Kvotani atomar yechish

    par Manbalarni qidirish
        E->>K: Qidiruv (manba bo'yicha)
        K-->>E: Keshdagi natija
        K->>B: Keshda yo'q bo'lsa — so'rov
        B-->>K: Natija (keshga yoziladi)
    and AI tahlili
        E->>A: Matn bo'laklari
        A-->>E: Bir nechta mustaqil baho
    end

    E->>E: Iqtiboslarni ajratish
    E->>E: Ballarni birlashtirish
    E-->>F: Hisobot + sertifikat
    E->>E: Barmoq izini saqlash (matnsiz)
```

### Nima uchun navbat bor

Har bir tekshiruv **~79 ta tashqi HTTP so'rov** yuboradi. Agar 20 talaba
bir vaqtda tekshirsa, 20 × 79 = 1580 ta so'rov bir zumda ketadi va tashqi
bazalar limitiga uriladi — natijada **hammasi** yomon natija oladi.

Navbat buni oldini oladi: bir vaqtda faqat belgilangan sondagi tekshiruv
ishlaydi. Qolganlari bir necha soniya kutadi va **to'liq** xizmat oladi.
Chegara ma'lumotlar bazasida saqlanadi, shuning uchun uni tizimni qayta
ishga tushirmasdan o'zgartirish mumkin.

### Nima uchun kesh bor

Universitetda 50 talaba bir mavzuda ish yozadi. Ularning qidiruv
so'rovlari ko'p jihatdan bir xil bo'ladi. Kesh bo'lmasa har biri uchun
bir xil so'rov qayta-qayta yuboriladi.

Kesh ikki bosqichli:
- **Qidiruv keshi** — «bu bazada shu so'rov bo'yicha nima topilgan»
- **Veb-sahifa keshi** — topilgan sahifaning matni

### API budjeti

Serversiz funksiyalarning har bir chaqiruvi alohida izolyatsiyada
ishlaydi — ular bir-birining holatini ko'rmaydi. Shuning uchun
«sekundiga N ta so'rov» cheklovini kod ichida ushlab bo'lmaydi.

Yechim: hisoblagich **ma'lumotlar bazasida** turadi va atomar
yangilanadi. Shunda barcha parallel tekshiruvlar bitta umumiy budjetdan
foydalanadi. Budjet tugasa, o'sha manba shu tekshiruvda o'tkazib
yuboriladi va bu **foydalanuvchiga ochiq aytiladi**.

## Qatlamlar

### Mijoz qatlami

Bir sahifali ilova (SPA). Server tomonda render qilinmaydi — barcha
sahifalar brauzerda yig'iladi, og'ir qismlar (PDF generatori,
diagrammalar) faqat kerak bo'lganda yuklanadi.

Uch til to'liq qo'llab-quvvatlanadi: **o'zbek, rus, ingliz**. Tarjima
faqat interfeysda emas — tekshiruv natijalari, hisobot va sertifikat
ham foydalanuvchi tilida chiqadi.

### Serversiz qatlam

Har bir vazifa alohida funksiya sifatida ajratilgan (jami 16 ta):
tekshiruv dvigateli, to'lov, autentifikatsiya, sertifikat imzolash,
Telegram bot, elektron pochta navbati va boshqalar.

Bu ajratishning sababi — **xavfsizlik chegarasi**. To'lov mantiqi
tekshiruv mantiqidan alohida ishlaydi; birida xatolik bo'lsa ikkinchisi
ta'sirlanmaydi.

### Ma'lumotlar qatlami

PostgreSQL, **satr darajasidagi xavfsizlik** (Row Level Security) bilan.
Bu shuni anglatadiki, kirish nazorati ilova kodida emas, **ma'lumotlar
bazasining o'zida** amalga oshiriladi.

Farqi muhim: agar ilovada xatolik bo'lsa ham, foydalanuvchi boshqa
birovning ma'lumotini ko'ra olmaydi — chunki bazaning o'zi ruxsat
bermaydi. Batafsil: [Xavfsizlik](SECURITY.md).

Ma'lumotlar bazasi **75 ta migratsiya** orqali versiyalangan — sxemadagi
har bir o'zgarish yozib boriladi va qaytarib olinishi mumkin.

## Miqyoslash

| Yuklama | Yechim |
|---|---|
| Bir vaqtda ko'p tekshiruv | Navbat — chegaralangan parallellik |
| Takroriy qidiruvlar | Ikki bosqichli kesh |
| Tashqi API limitlari | Bazadagi umumiy budjet hisoblagichi |
| Notekis mavsumiy yuklama | Serversiz — avtomatik miqyoslanadi |
| Katta hujjatlar (80 bet) | Bo'laklab ishlash, teskari indeks |

## Loyiha hajmi

```
Serversiz funksiyalar     16 ta
Ilova sahifalari          18 ta
Ma'lumotlar bazasi        37 ta jadval, 75 ta migratsiya
Kod hajmi                 ~39 500 satr (TypeScript + SQL)
Tekshiruv modullari       19 ta
Interfeys tillari         3 ta
```
