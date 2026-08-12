<div align="center">

# antiplagiat-edu.uz

**Academic integrity platform for higher education in Uzbekistan**

Plagiarism · AI-text detection · Cross-language copying · QR-verified certificates

[🇬🇧 English](README.md) · [🇺🇿 O'zbekcha](README.uz.md)

[**antiplagiat-edu.uz**](https://antiplagiat-edu.uz) · Termez, Surkhandarya · OXUS IT ACADEMY LLC

</div>

---

> **About this repository.** It contains the **source code of the web
> application** (`src/` — React + TypeScript, ~24,000 lines) together with the
> platform's technical documentation. The **detection engine**, the payment
> functions and the database schema are proprietary and are **not** published
> here. For those parts we arrange a **demo and code walkthrough under NDA** —
> see [Contact](#contact).

---

## The problem

Roughly **500,000+ theses, coursework projects and dissertations** are defended
in Uzbekistan every year. Two serious gaps exist in how they are checked:

**1. Existing tools do not cover the Uzbek context.**
Plagiarism systems available on the market check mainly the **Russian-language
segment**. Uzbek-language sources, local university archives and international
academic databases fall outside their coverage.

**2. AI-written text is invisible to classical detection.**
Text written by ChatGPT is not copied from anywhere — it is **new** text.
Classical plagiarism checking reports it as 100% original. A significant share
of student work is now produced this way.

A third problem compounds both: **translated copying**. Taking a Russian or
English text and translating it into Uzbek defeats traditional systems entirely.

## The solution

A single check runs **19 independent modules** and merges their output into one
report:

| | Module | What it does |
|---|---|---|
| 📚 | **Plagiarism detection** | 13 external databases, 1B+ documents |
| 🤖 | **AI-text detection** | Identifies ChatGPT / Gemini / Claude output |
| 🌐 | **Cross-language plagiarism** | UZ ↔ RU ↔ EN — copying via translation |
| 🔁 | **Paraphrase detection** | Reworded text with unchanged meaning |
| 🏫 | **Internal document corpus** | Student ↔ student copying (growing corpus) |
| 📝 | **Citation exemption** | Properly formatted citations are not counted as plagiarism (APA, GOST, MLA) |
| 🧾 | **QR-verified certificate** | Universities can independently verify a result |

The output is an **official PDF report** and a **QR-coded certificate**. The QR
code resolves to a public verification page, so a university can confirm a
result's authenticity without taking the student's word for it.

## Screenshots

<div align="center">

### Landing page
<img src="screenshots/06-landing-en.png" alt="Landing page" width="850">

### Core capabilities
<img src="screenshots/02-imkoniyatlar.png" alt="Capabilities" width="850">

### 19 detection modules and source coverage
<img src="screenshots/03-manbalar.png" alt="Source coverage" width="850">

### Pricing — students, teachers and institutions
<img src="screenshots/04-tariflar.png" alt="Pricing" width="850">

### Mobile
<img src="screenshots/05-mobil.png" alt="Mobile" width="300">

</div>

## What makes this different

Each of these is a separately engineered module, not a marketing claim:

**International databases plus local context.**
Crossref, OpenAlex, Semantic Scholar, CORE, PubMed and arXiv are queried
alongside CyberLeninka (the Russian academic segment) and Uzbek sources
(ziyonet.uz, natlib.uz, lex.uz, university sites).

**Translated copying is detected.**
Text is machine-translated and compared against sources in other languages.
This is the most common form of copying in Uzbekistan and is checked almost
nowhere else.

**A growing internal corpus.**
Every checked document is stored as a fingerprint and compared against future
submissions. **The document text itself is never stored** — only an
irreversible hash. This is a deliberate privacy trade-off: student work is not
retained, yet copying is still detected.

**AI detection by ensemble, not a single model.**
One model can be wrong. Several independent judges score the text, and when
they disagree the system surfaces that as an explicit **confidence level**
rather than presenting false precision.

**Failed sources are disclosed, not hidden.**
If an external database is unreachable or rate-limited, the report states
**which module did not run**. Users are never shown a partial check presented
as a complete one.

## Who it serves

| User | How they use it |
|---|---|
| **Student** | Self-checks before defense, receives a certificate |
| **Teacher** | Issues assignments, reviews all results in one panel |
| **University** | Corporate workspace: unlimited seats, shared quota, reporting |
| **Telegram bot** | Quick checks without opening the website |

## Traction

```
Users                   1,400+
Revenue                 36M UZS   (first 2 months)
Detection modules       19
Document coverage       1B+
Interface languages     3 (uz / ru / en)
Status                  Live — antiplagiat-edu.uz
```

> Figures reflect the last update. Contact us for current numbers.

## Technical documentation

| Document | Contents |
|---|---|
| [**Architecture**](docs/ARCHITECTURE.md) | System structure, data flow, diagrams |
| [**Tech stack**](docs/TECH_STACK.md) | Stack and the reasoning behind each choice |
| [**Algorithm**](docs/ALGORITHM.md) | How detection works — technical description |
| [**Security**](docs/SECURITY.md) | Data protection and privacy approach |
| [**Roadmap**](docs/ROADMAP.md) | What comes next |

## The code in this repository

This repository holds the **web application module** — the client that students,
teachers and universities actually use. It is published with its **original
commit history** (2025–2026).

```
src/pages/         18 pages — checking, reports, dashboards, admin
src/components/    64 UI components
src/lib/           report generation, PDF, scoring presentation
src/i18n/          full uz / ru / en translations
src/integrations/  typed Supabase client
public/            static assets
```

**Stack:** React 18 · TypeScript · Vite · Tailwind CSS · shadcn/ui · Recharts ·
jsPDF. See [Tech stack](docs/TECH_STACK.md) for why each was chosen.

### Running it

```bash
npm install
npm run dev
```

The app expects three environment variables — copy them into a `.env` file:

```
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
VITE_SUPABASE_PROJECT_ID=
```

Other commands: `npm run build`, `npm run test`, `npm run typecheck`,
`npm run lint`.

> **Note.** The backend — the detection engine, the 13 source integrations, the
> payment functions and the database migrations — is proprietary and lives in a
> private repository. This module therefore builds and type-checks on its own,
> but a running check requires backend credentials we do not publish.

## Team

| Name | Role | Background |
|---|---|---|
| **Anvar Rakhmadullayev** | Founder, CEO | 5 years — digital marketing and business |
| **Oybek Mavlonov** | Marketing and sales | 3 years — marketing, sales |
| **Abdulla Avazov** | Project manager | 2 years — product management |

## Contact

- **Website** — [antiplagiat-edu.uz](https://antiplagiat-edu.uz)
- **Telegram** — [@antiplagiat_supportbot](https://t.me/antiplagiat_supportbot)
- **Email** — info@antiplagiat-edu.uz
- **Company** — OXUS IT ACADEMY LLC, Termez, Surkhandarya region, Uzbekistan

**For judges and investors:** we provide a full demo, live system access and a
code walkthrough under NDA. Please reach out via the channels above.

---

<div align="center">
<sub>

© 2026 OXUS IT ACADEMY LLC. All rights reserved.<br>
Product source code is proprietary. This repository is for presentation only.

</sub>
</div>
