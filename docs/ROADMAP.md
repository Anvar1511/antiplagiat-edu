# Roadmap

> 🇬🇧 **English** · [🇺🇿 O'zbekcha](#uzbek)

## Live today ✅

| Capability | Status |
|---|---|
| 19 detection modules | Live |
| 13 international academic databases | Live |
| AI-text detection (ensemble) | Live |
| Cross-language copying (UZ↔RU↔EN) | Live |
| QR-verified certificates | Live |
| Trilingual interface (uz/ru/en) | Live |
| Teacher workspace and assignments | Live |
| University corporate workspace | Live |
| Telegram bot | Live |
| Payme payments | Live |

## Next — hardening

Goal: be fully ready for defense season (May–June).

| Task | Why |
|---|---|
| Check queue and caching | Stability under concurrent load |
| External API keys | Higher rate limits on source databases |
| Expanding the internal corpus | Improves student-to-student accuracy |
| Report design improvements | Aligning with university requirements |

## Mid-term — integration

| Task | What it enables |
|---|---|
| **Public API** | Universities integrate with their own systems |
| **LMS integration** (Moodle) | Submissions are checked automatically |
| **Bulk checking** | Upload and check an entire course at once |
| **Extended reporting** | Statistics by faculty and department |

**Why API and LMS matter.** Today a check is started **manually**. With LMS
integration it becomes a natural part of the academic workflow: a student
submits, the check runs automatically, and the instructor sees the result in
place. This converts one-off purchases into **recurring usage**.

## Long-term — expansion

| Direction | Description |
|---|---|
| **Regional expansion** | Neighbouring countries: Kazakh, Kyrgyz, Tajik |
| **Journal workflows** | Pre-publication checking for academic journals |
| **Image and formula checking** | Copying in diagrams and equations |
| **Dedicated infrastructure** | Self-hosted database server |

### On regional expansion

The problem is not specific to Uzbekistan. Every country in Central Asia faces
the same situation: no system covers the local language, and the available ones
target the Russian segment. The platform is already built **multilingual** —
adding a language does not require architectural change.

### On dedicated infrastructure

Formal contracts with universities may bring data-residency requirements.
Moving the database to a dedicated server is planned in preparation for that.

This will be done **when the requirement appears**, not pre-emptively. The
current infrastructure handles present and near-term load.

---

<a name="uzbek"></a>

# Yo'l xaritasi (O'zbekcha)

> [🇬🇧 English versiya yuqorida](ROADMAP.md) · 🇺🇿 **O'zbekcha**

## Hozir ishlab turibdi ✅

| Imkoniyat | Holat |
|---|---|
| 19 ta tekshiruv moduli | Ishlayapti |
| 13 ta xalqaro akademik baza | Ishlayapti |
| AI-matn aniqlash (ansambl) | Ishlayapti |
| Tarjima orqali ko'chirma (UZ↔RU↔EN) | Ishlayapti |
| QR-tasdiqli sertifikat | Ishlayapti |
| Uch tilli interfeys (uz/ru/en) | Ishlayapti |
| Ustoz kabineti va topshiriqlar | Ishlayapti |
| Universitet korporativ kabineti | Ishlayapti |
| Telegram bot | Ishlayapti |
| Payme orqali to'lov | Ishlayapti |

## Keyingi bosqich — mustahkamlash

Maqsad: himoya mavsumiga (may–iyun) to'liq tayyor bo'lish.

| Vazifa | Nima uchun |
|---|---|
| Tekshiruv navbati va kesh | Bir vaqtda ko'p yuklamada barqarorlik |
| Tashqi API kalitlari | Manbalarga kirish limitini oshirish |
| Ichki korpusni kengaytirish | Talaba↔talaba aniqlash aniqligi ortadi |
| Hisobot dizaynini yaxshilash | Universitet talablariga moslashtirish |

## O'rta muddat — integratsiya

| Vazifa | Nima beradi |
|---|---|
| **Ochiq API** | Universitetlar o'z tizimlariga ulaydi |
| **LMS integratsiyasi** (Moodle) | Topshiriq yuklanishi bilan avtomatik tekshiriladi |
| **Ommaviy tekshiruv** | Butun kurs ishlarini bir marta yuklab tekshirish |
| **Kengaytirilgan hisobotlar** | Fakultet/kafedra kesimida statistika |

**Nima uchun API va LMS muhim.** Hozir tekshiruv **qo'lda** boshlanadi.
LMS integratsiyasi bilan u o'quv jarayonining tabiiy qismiga aylanadi:
talaba ishni topshiradi — tekshiruv avtomatik ishlaydi — ustoz natijani
o'sha yerda ko'radi. Bu bir martalik sotuvni **doimiy foydalanishga**
aylantiradi.

## Uzoq muddat — kengayish

| Yo'nalish | Tavsif |
|---|---|
| **Mintaqaviy kengayish** | Qo'shni davlatlar: qozoq, qirg'iz, tojik tillari |
| **Ilmiy jurnallar uchun** | Maqolalarni nashrdan oldin tekshirish |
| **Rasm va formula tekshiruvi** | Diagramma va formulalardagi ko'chirma |
| **Mustaqil infratuzilma** | Ma'lumotlar bazasi uchun o'z serveri |

### Mintaqaviy kengayish haqida

Muammo O'zbekistonga xos emas. Markaziy Osiyoning barcha davlatlarida
bir xil holat: mahalliy tilni qamraydigan tizim yo'q, mavjudlari rus
segmentiga qaratilgan.

Platforma allaqachon **ko'p tilli** qurilgan — yangi til qo'shish
arxitektura o'zgarishini talab qilmaydi.

### Mustaqil infratuzilma haqida

Universitetlar bilan rasmiy shartnoma tuzilganda ma'lumotlar
joylashuvi bo'yicha talab paydo bo'lishi mumkin. Bunga tayyorlanish
uchun ma'lumotlar bazasini alohida serverga ko'chirish rejalashtirilgan.

Bu **talab paydo bo'lganda** amalga oshiriladi — oldindan emas. Hozirgi
infratuzilma joriy va yaqin kelajakdagi yuklamani ko'taradi.
