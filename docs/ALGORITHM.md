# Detection Algorithm

> 🇬🇧 **English** · [🇺🇿 O'zbekcha](#uzbek)

This document explains **how detection works**. Exact parameters, weights and
thresholds are not disclosed — they are trade secrets.

## Core principle

A single metric is not enough. Different kinds of copying require
**different methods**:

| Kind of copying | How it is found |
|---|---|
| Direct copy | Comparing text fragments |
| Reworded (paraphrase) | Semantic similarity |
| Translated from another language | Translate first, then compare |
| AI-written text | Statistical signals + model judgement |
| Student ↔ student | Internal fingerprint corpus |

## Stage 1: Text preparation

### Removing evasion characters

A known way to defeat detection is substituting a Cyrillic «а» for a Latin
«a». They look **identical** on screen but are different characters, so the
text matches nothing. The same is done with **zero-width characters** and
**exotic space characters**.

The platform normalises all of these and **reports how many were found**. A
high count is itself a signal of deliberate evasion.

### Language detection

Language (Uzbek / Russian / English) is detected automatically, and every
later stage adapts to it — query construction, source selection and
translation direction.

## Stage 2: Finding sources

A whole document cannot be sent to every database, so **representative
queries** are extracted. Critically, they are drawn evenly from the
**beginning, middle and end** of the document. Sampling only the opening would
clear a paper whose introduction is original but whose body is copied.

## Stage 3: Comparison

### Shingling (n-grams)

Text is split into overlapping word groups, and similarity is derived from how
many groups two documents share.

### Length-independent sampling

There is a **serious mathematical trap** here, which we addressed specifically.

Storing every group is expensive, so a subset is sampled. The naive approach —
"take every n-th" — makes `n` depend on document length:

```
100-page thesis  → every 125th
10-page excerpt  → every 13th
```

The two documents then sample **non-overlapping** regions of the hash space.
Even when the smaller document is contained **entirely** within the larger one,
the measured intersection is near zero.

The fix is **threshold-based (mod-p) sampling**: every document samples from
the same small hash space, so intersection no longer depends on length.

> Student-to-student comparison — the single most valuable capability for a
> university — works or fails entirely on this detail.

### Containment and Jaccard

Both measures are used. **Containment matters more** for copy detection: a
10-page excerpt inside a 200-page book yields a low Jaccard score (the
documents differ hugely in size) but a high containment score — and
containment is the correct answer here.

## Stage 4: AI text detection

### Why this is a separate problem

Text written by ChatGPT is **not copied from anywhere**. Comparing it against
sources yields nothing, because it genuinely is new text. A completely
different method is required.

### Statistical signals

Human writing is **uneven** — a long sentence follows a short one, rhythm
shifts, some words repeat. AI output is **smooth**. Measurable signals include
**burstiness** (variance in sentence length), **type-token ratio** (lexical
richness) and characteristic AI phrasing.

### Ensemble judgement

A single model can be wrong — especially in Uzbek, since models are trained
predominantly on English. Several **independent judges** therefore score the
text separately.

```mermaid
flowchart LR
    M["Text"] --> H1["Judge 1"]
    M --> H2["Judge 2"]
    M --> H3["Statistical analysis"]
    H1 --> B{"Level of<br/>agreement"}
    H2 --> B
    H3 --> B
    B -->|"all agree"| Y["High confidence"]
    B -->|"they disagree"| P["Low confidence —<br/>disclosed to the user"]
```

When the judges disagree, the system **does not hide it**: the report shows
reduced confidence. Presenting false precision in a decision that affects a
student's academic standing would be wrong.

## Stage 5: Citation exemption

A properly formatted citation is **not plagiarism** — it is a normal part of
scholarly work. The platform detects quoted, attributed passages (APA, GOST,
MLA) and excludes them.

This creates an **abuse risk**: quoting the entire paper and claiming it is all
citation. The exemption is therefore **capped at a bounded share**; anything
beyond that still counts.

## Stage 6: Score fusion

Module results are combined under two strict rules:

**1. A clean document must read as clean.** A paper with no copying must score
near zero. Adding a defensive margin "just in case" destroys user trust.

**2. More evidence must not lower the score.** Finding additional copying must
never decrease the total. This monotonicity property is verified separately.

## Integrity principles

These are product decisions rather than technical ones — and they matter more
to us:

**A failed module is never hidden.** If an external source does not respond,
the report names **which module did not run**. Otherwise users mistake a
partial check for a complete one.

**Truncation is disclosed.** If a document exceeds the limit, part of it is
checked — and the user is told. The percentage is calculated against the
**whole** document, not just the checked portion.

**Document text is never stored.** Only an irreversible fingerprint is
retained for comparison. Student work does not remain on the platform.

---

<a name="uzbek"></a>

# Tekshiruv algoritmi (O'zbekcha)

> [🇬🇧 English versiya yuqorida](ALGORITHM.md) · 🇺🇿 **O'zbekcha**

Bu hujjat tekshiruv **qanday ishlashini** tushuntiradi. Aniq parametrlar,
og'irlik koeffitsientlari va sozlamalar — savdo siri sifatida ochilmaydi.

---

## Umumiy tamoyil

Bitta ko'rsatkich yetarli emas. Turli ko'chirma turlari **turli usul**
bilan topiladi:

| Ko'chirma turi | Qanday topiladi |
|---|---|
| To'g'ridan-to'g'ri nusxa | Matn bo'laklarini qiyoslash |
| So'zlar o'zgartirilgan (parafraz) | Ma'no darajasidagi o'xshashlik |
| Boshqa tildan tarjima | Tarjima qilib, keyin qiyoslash |
| AI yozgan matn | Statistik belgilar + model bahosi |
| Talaba ↔ talaba | Ichki barmoq izlari bazasi |

Har bir modul mustaqil ball beradi, so'ng ular birlashtiriladi.

## 1-bosqich: Matnni tayyorlash

### Yashirin belgilarni tozalash

Tekshiruvni chetlab o'tishning ma'lum usuli bor: lotin «a» harfi o'rniga
kirill «а» harfini qo'yish. Ular ekranda **bir xil ko'rinadi**, lekin
kompyuter uchun boshqa belgilar — natijada matn hech qayerga mos kelmaydi.

Shu bilan birga ishlatiladi:
- **ko'rinmas belgilar** (zero-width) — so'zlar orasiga qo'yiladi
- **maxsus bo'shliqlar** — oddiy probel o'rniga

Platforma bularning barchasini normal holatga qaytaradi va **nechta
shunday belgi topilganini hisobotda ko'rsatadi**. Ko'p miqdordagi bunday
belgi — ataylab chetlab o'tishga urinish belgisi.

### Tilni aniqlash

Matn tili avtomatik aniqlanadi (o'zbek / rus / ingliz). Bundan keyingi
barcha bosqichlar shu tilga moslashadi — qidiruv so'rovlari, manbalar
tanlovi va tarjima yo'nalishi.

## 2-bosqich: Manbalarni topish

Butun hujjatni har bir bazaga yuborib bo'lmaydi. Shuning uchun hujjatdan
**vakillik qiluvchi so'rovlar** ajratiladi.

Muhim tafsilot: so'rovlar hujjatning **boshi, o'rtasi va oxiridan** teng
taqsimlangan holda olinadi. Faqat boshidan olinsa, kirish qismi
ko'chirilmagan, lekin asosiy qismi ko'chirilgan ish toza deb chiqardi.

So'ng bu so'rovlar 13 ta bazaga **parallel** yuboriladi.

## 3-bosqich: Solishtirish

### Shingling (n-gram)

Matn ketma-ket so'z guruhlariga bo'linadi. Masalan «akademik halollik
tamoyillari muhim ahamiyatga ega» jumlasidan:

```
akademik halollik tamoyillari
halollik tamoyillari muhim
tamoyillari muhim ahamiyatga
muhim ahamiyatga ega
```

Ikki hujjatning bunday guruhlari qanchalik ustma-ust tushishiga qarab
o'xshashlik hisoblanadi.

### Uzunlikdan mustaqil namuna olish

Bu yerda **jiddiy matematik tuzoq** bor va biz uni maxsus hal qildik.

Barcha guruhlarni saqlash qimmat, shuning uchun ularning bir qismi
tanlanadi. Sodda yo'l — «har n-chisini olish». Lekin bunda `n` hujjat
uzunligiga bog'liq bo'ladi:

```
100 betlik ish   → har 125-chisi olinadi
10 betlik ko'chirma → har 13-chisi olinadi
```

Natijada ikki hujjat hash fazosining **bir-biriga tegmaydigan**
qismlaridan namuna oladi. Kichik hujjat katta hujjat ichida **to'liq**
bo'lsa ham, kesishma deyarli nol chiqadi.

Yechim — **qat'iy chegara bo'yicha namuna olish**: barcha hujjatlar bir
xil kichik hash-fazosidan tanlaydi. Shunda kesishma hujjat uzunligiga
bog'liq bo'lmaydi.

> Bu universitet uchun eng qimmatli imkoniyat — **talaba ↔ talaba**
> solishtirishning ishlashi aynan shu tafsilotga bog'liq.

### Containment va Jaccard

Ikki o'lchov ishlatiladi:

- **Jaccard** — ikki hujjat qanchalik o'xshash (simmetrik)
- **Containment** — kichik hujjat kattasining ichida qanchalik bor

Ko'chirma aniqlashda **containment muhimroq**: 10 betlik ko'chirma 200
betlik kitob ichida bo'lsa, Jaccard past chiqadi (hujjatlar hajmi juda
farq qiladi), lekin containment yuqori — va bu to'g'ri javob.

## 4-bosqich: AI matnini aniqlash

### Nima uchun bu alohida muammo

ChatGPT yozgan matn **hech qayerdan ko'chirilmagan**. Uni manbalar bilan
solishtirish natija bermaydi — u chindan ham yangi matn. Shuning uchun
butunlay boshqa usul kerak.

### Statistik belgilar

Odam yozgan matn **notekis**: uzun jumladan keyin qisqasi keladi, ba'zi
so'zlar takrorlanadi, ritm o'zgaradi. AI matni esa **bir tekis** bo'ladi.

O'lchanadigan belgilar:
- **Burstiness** — jumla uzunliklarining tarqoqligi
- **TTR** (Type-Token Ratio) — lug'at boyligi
- **AI iboralari** — modellar takrorlaydigan xarakterli konstruksiyalar

### Ansambl bahosi

Bitta model xato qilishi mumkin — ayniqsa o'zbek tilida, chunki modellar
asosan ingliz tilida o'qitilgan.

Shuning uchun bir nechta **mustaqil hakam** matnni alohida baholaydi:

```mermaid
flowchart LR
    M["Matn"] --> H1["Hakam 1"]
    M --> H2["Hakam 2"]
    M --> H3["Statistik tahlil"]
    H1 --> B{"Kelishuv<br/>darajasi"}
    H2 --> B
    H3 --> B
    B -->|"hammasi rozi"| Y["Yuqori ishonch"]
    B -->|"fikr ayri"| P["Past ishonch —<br/>foydalanuvchiga ochiq aytiladi"]
```

Hakamlar kelishmasa, tizim buni **yashirmaydi**: hisobotda ishonch
darajasi past ekani ko'rsatiladi. Talabaning taqdiriga ta'sir qiladigan
qarorda soxta aniqlik ko'rsatish — noto'g'ri.

## 5-bosqich: Iqtiboslarni ajratish

To'g'ri rasmiylashtirilgan iqtibos — **plagiat emas**, bu ilmiy ishning
normal qismi.

Platforma qo'shtirnoq ichiga olingan va manbasi ko'rsatilgan
parchalarni (APA, GOST, MLA) aniqlaydi va ularni plagiat foizidan
chiqaradi.

Lekin bu yerda **suiiste'mol xavfi** bor: butun ishni qo'shtirnoq ichiga
olib, «hammasi iqtibos» deb ko'rsatish mumkin. Shuning uchun iqtibos
imtiyozi **cheklangan ulushdan oshmaydi** — undan yuqorisi baribir
hisobga olinadi.

## 6-bosqich: Ballarni birlashtirish

Modullar natijalari o'lchangan holda birlashtiriladi. Ikkita qoida
qat'iy:

**1. Toza hujjat toza deb ko'rsatilishi shart.**
Hech qanday ko'chirma topilmagan ishda foiz nolga yaqin bo'lishi kerak.
Har ehtimolga qarshi «biroz» qo'shib qo'yish — foydalanuvchi ishonchini
yo'qotadi.

**2. Ko'proq dalil — ko'proq ball.**
Qo'shimcha ko'chirma topilganda umumiy ball **kamaymasligi** kerak.
Bu monotonlik xususiyati alohida tekshiriladi.

## Halollik tamoyillari

Bular mahsulot qarorlari, texnik emas — lekin biz uchun muhimroq:

**Ishlamagan modul yashirilmaydi.**
Tashqi baza javob bermasa, hisobotda **qaysi modul ishlamagani** yoziladi.
Aks holda foydalanuvchi to'liq bo'lmagan tekshiruvni to'liq deb o'ylaydi.

**Qisqartirish oshkor qilinadi.**
Hujjat chegaradan uzun bo'lsa, uning bir qismi tekshiriladi — va **buni
foydalanuvchi ko'radi**. Foiz esa tekshirilgan qismga emas, butun
hujjatga nisbatan hisoblanadi.

**Hujjat matni saqlanmaydi.**
Solishtirish uchun faqat qaytarib bo'lmaydigan barmoq izi saqlanadi.
Talabaning ishi platformada qolmaydi.
