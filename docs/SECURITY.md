# Security and Privacy

> 🇬🇧 **English** · [🇺🇿 O'zbekcha](#uzbek)

The platform handles students' academic work and payment data. This document
describes the **approach**; specific configuration and internal details are not
disclosed.

## Core principle: protection in the database, not the application

In many applications, access control is written in application code. The
weakness is that a **single** forgotten check opens the whole system.

Here access control is enforced **inside PostgreSQL** through Row Level
Security. The database applies the rules to every query itself. Even if the
application has a bug, a user **cannot** retrieve someone else's data —
because the database will not return it.

## Privacy: document text is never stored

This is the most important decision.

After a check, the document's **text is not retained**. Only an
**irreversible fingerprint** remains for comparison; the original text cannot
be reconstructed from it.

This means:
- Student work does not remain on the platform
- Even a database compromise would not expose documents
- Copying is still detected, via fingerprints

This commitment is stated in our Privacy Policy.

## Payment integrity

The classic flaw in payment systems is letting the **client** send the price —
allowing a request to be modified to pay a token amount for an annual plan.

Here the price is computed **server-side only**, derived from the plan name.
The client sends **only the plan name**, never an amount. A single source of
truth for pricing lives in the database.

An additional layer: a database constraint rejects any record whose amount does
not match its plan.

## Quota and checks

Check credits are consumed **atomically**: two simultaneous requests cannot
spend the same credit twice.

If an error occurs, the **credit is refunded**. A user must never pay and
receive nothing due to a technical fault.

When the queue is full, **no credit is taken at all** — the system reserves a
queue slot before consuming credit. A "please wait" response can therefore
never cost money.

## Certificates

Certificates are stored **privately** and are reachable only through
**time-limited signed links** that stop working once they expire.

The QR code resolves to a **public verification page**, so a university can
independently confirm a certificate's authenticity — without gaining access to
anyone else's document.

## Engineering practices

| Practice | What it provides |
|---|---|
| **Versioned migrations** | Every schema change is recorded and reversible |
| **Least privilege** | Each role receives only the permissions it needs |
| **No secrets in code** | Keys and passwords live only in environment configuration |
| **Migrations tested first** | Changes are verified against a separate database before release |
| **Security auditing** | Vulnerabilities are searched for systematically and closed |

### On testing migrations

Before reaching production, a database change is applied to a **separate
PostgreSQL instance** and verified in both directions:

1. **Is the attack blocked** — was the vulnerability actually closed
2. **Do legitimate flows still work** — was normal usage broken

The second is no less important than the first: "securing" a system by locking
out its users is a failure, not a fix.

## Reporting a vulnerability

If you find a security issue, please report it **privately**:

- **Email** — info@antiplagiat-edu.uz
- **Telegram** — [@antiplagiat_supportbot](https://t.me/antiplagiat_supportbot)

We aim to respond promptly and will credit you after the issue is resolved, if
you would like us to.

---

<a name="uzbek"></a>

# Xavfsizlik va maxfiylik (O'zbekcha)

> [🇬🇧 English versiya yuqorida](SECURITY.md) · 🇺🇿 **O'zbekcha**

Platforma talabalarning akademik ishlari va to'lov ma'lumotlari bilan
ishlaydi. Bu hujjat **yondashuvni** tavsiflaydi; aniq sozlamalar va
ichki tafsilotlar ochilmaydi.

---

## Asosiy tamoyil: himoya bazada, ilovada emas

Ko'p ilovalarda kirish nazorati dastur kodida yoziladi:

```
agar (foydalanuvchi.id == hujjat.egasi) → ko'rsatish
```

Bu yondashuvning zaifligi shundaki, kodda **bitta** unutilgan tekshiruv
butun himoyani ochib yuboradi.

Bizda kirish nazorati **PostgreSQL'ning o'zida**, satr darajasida (Row
Level Security) amalga oshiriladi. Baza har bir so'rovga o'zi qoida
qo'llaydi. Ilovada xatolik bo'lsa ham, foydalanuvchi boshqa birovning
ma'lumotini **ololmaydi** — chunki baza bermaydi.

## Maxfiylik: hujjat matni saqlanmaydi

Bu eng muhim qaror.

Tekshiruvdan keyin hujjatning **matni saqlanmaydi**. Solishtirish uchun
faqat **qaytarib bo'lmaydigan barmoq izi** (xesh) qoladi — undan asl
matnni tiklab bo'lmaydi.

Bu shuni anglatadi:
- Talabaning ishi platformada qolmaydi
- Ma'lumot bazasi buzilsa ham, hujjatlar oshkor bo'lmaydi
- Ko'chirma esa baribir topiladi (barmoq izlari orqali)

Bu Maxfiylik siyosatida ham qayd etilgan va biz uchun majburiyat.

## To'lov butunligi

To'lov tizimidagi klassik zaiflik — narxni **mijoz** yuborishi. Bunda
brauzerdan yuborilgan so'rovni o'zgartirib, 1 so'm to'lab yillik tarifni
olish mumkin bo'ladi.

Bizda narx **faqat server tomonda**, tarif nomidan hisoblanadi. Mijoz
faqat **tarif nomini** yuboradi, summani emas. Narx uchun yagona
ishonchli manba ma'lumotlar bazasida turadi.

Qo'shimcha himoya qatlami: bazaning o'zida cheklov (constraint) bor —
summa tarifga mos kelmasa, yozuv **qabul qilinmaydi**.

## Kvota va tekshiruvlar

Tekshiruv hisobi **atomar** yechiladi: bir vaqtda yuborilgan ikkita
so'rov bitta kreditni ikki marta ishlata olmaydi.

Xatolik yuz bersa — **kredit qaytariladi**. Foydalanuvchi to'lagan, lekin
texnik sabab bilan natija olmagan holat bo'lmasligi kerak.

Navbat to'la bo'lganda ham kredit **umuman olinmaydi**: tizim avval
navbatdan joy oladi, keyin kreditni yechadi. Shuning uchun «biroz kuting»
javobi hech qachon pul yo'qotishga olib kelmaydi.

## Sertifikatlar

Sertifikatlar **yopiq saqlanadi** va ularga faqat **muddatli imzolangan
havola** orqali kirish mumkin. Havolaning muddati tugagach, u ishlamaydi.

QR kod esa **ochiq tekshiruv sahifasiga** olib boradi — universitet
sertifikat haqiqiyligini mustaqil tasdiqlay oladi, lekin bu boshqa
birovning hujjatiga kirish huquqini bermaydi.

## Ishlab chiqish jarayoni

| Amaliyot | Nima beradi |
|---|---|
| **Versiyalangan migratsiyalar** | Bazadagi har bir o'zgarish yozib boriladi va qaytariladi |
| **Eng kam huquq tamoyili** | Har bir rol faqat o'ziga kerak bo'lgan huquqni oladi |
| **Sirlar kodda emas** | Kalitlar va parollar faqat muhit sozlamalarida |
| **Migratsiyalarni oldindan sinash** | O'zgarishlar avval alohida bazada tekshiriladi |
| **Xavfsizlik auditi** | Zaifliklar tizimli qidiriladi va yopiladi |

### Migratsiyani sinash haqida

Bazadagi o'zgarish ishlab chiqarishga chiqishidan oldin **alohida
PostgreSQL nusxasida** bajariladi va ikki tomondan tekshiriladi:

1. **Hujum bloklanganmi** — zaiflik chindan yopildimi
2. **Qonuniy oqim ishlayaptimi** — oddiy foydalanuvchi ishi buzilmadimi

Ikkinchisi birinchisidan kam ahamiyatli emas: xavfsizlikni «yopib»
qo'yib, foydalanuvchini ham to'sib qo'yish — nosozlik.

## Zaiflik haqida xabar berish

Agar xavfsizlik muammosini topsangiz, iltimos **ommaga e'lon qilmasdan**
xabar bering:

- **Email** — info@antiplagiat-edu.uz
- **Telegram** — [@antiplagiat_supportbot](https://t.me/antiplagiat_supportbot)

Javob berishga harakat qilamiz va muammoni yopganimizdan keyin, agar
xohlasangiz, minnatdorchilik bildiramiz.
