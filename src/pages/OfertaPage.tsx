import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import { useI18n } from "@/i18n/I18nProvider";

type Section = { h: string; p?: string; list?: string[] };
type Content = { title: string; updated: string; contact: string; sections: Section[] };

const CONTENT: Record<"uz" | "ru" | "en", Content> = {
  uz: {
    title: "Ommaviy oferta",
    updated: "Oxirgi yangilanish: 2026-yil iyul",
    contact: "«OXUS IT ACADEMY» MChJ · Surxondaryo viloyati, Termiz shahri",
    sections: [
      { h: "1. Shartnoma predmeti", p: "Ushbu hujjat «OXUS IT ACADEMY» MChJ (keyingi o'rinlarda — «Ijrochi») tomonidan antiplagiat-edu.uz platformasi orqali ko'rsatiladigan xizmatlardan foydalanish bo'yicha ommaviy oferta hisoblanadi. Xizmat uchun to'lovni amalga oshirish ofertani qabul qilish (aksept) hisoblanadi." },
      { h: "2. Xizmatlar tarkibi", list: [
        "Yuklangan matn/hujjatni ochiq manbalar, xalqaro ilmiy bazalar va ichki korpus bo'yicha o'xshashlikka tekshirish;",
        "Matnning sun'iy intellekt (AI) tomonidan yozilganlik ehtimolini baholash;",
        "Natijalar bo'yicha batafsil PDF hisobot va QR kod orqali tasdiqlanadigan sertifikat taqdim etish;",
        "Universitetlar uchun korporativ kabinet va kvota asosidagi xizmat (alohida shartnoma bo'yicha).",
      ] },
      { h: "3. Narxlar va to'lov", list: [
        "Yakka tartibdagi tekshiruv narxi va tariflar saytning «Narxlar» bo'limida ko'rsatiladi;",
        "To'lov Payme to'lov tizimi orqali yoki bank kartasiga o'tkazma bilan amalga oshiriladi;",
        "To'lov tasdiqlangach, tekshiruv krediti darhol faollashtiriladi.",
      ] },
      { h: "4. Natijalarning maqomi", p: "Tekshiruv natijasi — matn o'xshashligi va AI ehtimolini texnik baholash bo'lib, u yakuniy akademik qaror emas. Ishni qabul qilish yoki rad etish bo'yicha qaror ta'lim muassasasi vakolatiga kiradi. AI ehtimoli 60% dan past bo'lganda platforma «AI yozgan» degan hukm chiqarmaydi." },
      { h: "5. Qaytarish shartlari", list: [
        "Texnik nosozlik tufayli tekshiruv yakunlanmagan bo'lsa, kredit avtomatik qaytariladi yoki qayta tekshiruv imkoni beriladi;",
        "Xizmat to'liq ko'rsatilgan (hisobot shakllangan) bo'lsa, to'lov qaytarilmaydi;",
        "Munozarali holatlar qo'llab-quvvatlash xizmati orqali 3 ish kuni ichida ko'rib chiqiladi.",
      ] },
      { h: "6. Tomonlarning javobgarligi", list: [
        "Foydalanuvchi yuklayotgan materialga nisbatan qonuniy huquqqa ega ekanligini kafolatlaydi;",
        "Soxta to'lov cheki taqdim etish yoki tizimni aldashga urinish hisobni bloklashga olib keladi;",
        "Ijrochi xizmatning uzluksiz ishlashi uchun barcha oqilona choralarni ko'radi, ammo uchinchi tomon manbalarining vaqtincha ishlamasligi uchun javobgar emas.",
      ] },
    ],
  },
  ru: {
    title: "Публичная оферта",
    updated: "Последнее обновление: июль 2026 г.",
    contact: "ООО «OXUS IT ACADEMY» · Сурхандарьинская область, г. Термез",
    sections: [
      { h: "1. Предмет договора", p: "Настоящий документ является публичной офертой ООО «OXUS IT ACADEMY» (далее — «Исполнитель») об использовании услуг, предоставляемых через платформу antiplagiat-edu.uz. Оплата услуги считается акцептом (принятием) оферты." },
      { h: "2. Состав услуг", list: [
        "Проверка загруженного текста/документа на схожесть по открытым источникам, международным научным базам и внутреннему корпусу;",
        "Оценка вероятности написания текста искусственным интеллектом (ИИ);",
        "Предоставление подробного PDF-отчёта и сертификата с подтверждением по QR-коду;",
        "Корпоративный кабинет и услуга на основе квоты для университетов (по отдельному договору).",
      ] },
      { h: "3. Цены и оплата", list: [
        "Стоимость разовой проверки и тарифы указаны в разделе «Цены» на сайте;",
        "Оплата производится через платёжную систему Payme или переводом на банковскую карту;",
        "После подтверждения оплаты кредит на проверку активируется сразу.",
      ] },
      { h: "4. Статус результатов", p: "Результат проверки — это техническая оценка схожести текста и вероятности ИИ, а не окончательное академическое решение. Решение о принятии или отклонении работы относится к компетенции учебного заведения. При вероятности ИИ ниже 60% платформа не выносит вердикт «написано ИИ»." },
      { h: "5. Условия возврата", list: [
        "Если проверка не завершена из-за технической неисправности, кредит возвращается автоматически или предоставляется повторная проверка;",
        "Если услуга оказана полностью (отчёт сформирован), оплата не возвращается;",
        "Спорные случаи рассматриваются через поддержку в течение 3 рабочих дней.",
      ] },
      { h: "6. Ответственность сторон", list: [
        "Пользователь гарантирует наличие законных прав на загружаемый материал;",
        "Предоставление поддельного чека или попытка обмана системы ведёт к блокировке аккаунта;",
        "Исполнитель принимает все разумные меры для бесперебойной работы, но не отвечает за временную недоступность сторонних источников.",
      ] },
    ],
  },
  en: {
    title: "Public Offer",
    updated: "Last updated: July 2026",
    contact: "OXUS IT ACADEMY LLC · Surkhandarya region, Termez",
    sections: [
      { h: "1. Subject of the agreement", p: "This document is a public offer by OXUS IT ACADEMY LLC (the 'Provider') regarding the use of services provided through the antiplagiat-edu.uz platform. Payment for a service constitutes acceptance of the offer." },
      { h: "2. Scope of services", list: [
        "Checking uploaded text/documents for similarity against open sources, international academic databases and the internal corpus;",
        "Estimating the probability that the text was written by artificial intelligence (AI);",
        "Providing a detailed PDF report and a certificate verifiable via QR code;",
        "A corporate cabinet and quota-based service for universities (under a separate agreement).",
      ] },
      { h: "3. Prices and payment", list: [
        "The cost of a single check and the plans are shown in the 'Pricing' section of the site;",
        "Payment is made via the Payme payment system or by transfer to a bank card;",
        "Once payment is confirmed, the check credit is activated immediately.",
      ] },
      { h: "4. Status of results", p: "A check result is a technical assessment of text similarity and AI probability, not a final academic decision. The decision to accept or reject a work rests with the educational institution. When the AI probability is below 60%, the platform does not issue an 'AI-written' verdict." },
      { h: "5. Refund terms", list: [
        "If a check is not completed due to a technical fault, the credit is refunded automatically or a re-check is provided;",
        "If the service was fully rendered (a report was generated), payment is not refunded;",
        "Disputed cases are reviewed via support within 3 business days.",
      ] },
      { h: "6. Liability of the parties", list: [
        "The user warrants that they hold lawful rights to the material being uploaded;",
        "Submitting a forged receipt or attempting to deceive the system leads to account suspension;",
        "The Provider takes all reasonable measures for uninterrupted operation but is not liable for the temporary unavailability of third-party sources.",
      ] },
    ],
  },
};

const OfertaPage = () => {
  const { lang } = useI18n();
  const c = CONTENT[lang] || CONTENT.uz;
  return (
    <div className="flex min-h-screen flex-col">
      <SEO title={`${c.title} — antiplagiat-edu.uz`} description="antiplagiat-edu.uz — ommaviy oferta / публичная оферта" path="/oferta" />
      <Navbar />
      <main className="flex-1 py-12">
        <div className="container max-w-3xl">
          <h1 className="mb-2 text-3xl font-bold">{c.title}</h1>
          <p className="mb-8 text-sm text-muted-foreground">{c.updated}</p>
          <div className="space-y-8 text-[15px] leading-relaxed text-foreground/90">
            {c.sections.map((sec) => (
              <section key={sec.h}>
                <h2 className="mb-2 text-xl font-semibold">{sec.h}</h2>
                {sec.p && <p>{sec.p}</p>}
                {sec.list && (
                  <ul className="list-disc space-y-1.5 pl-5">
                    {sec.list.map((li) => <li key={li}>{li}</li>)}
                  </ul>
                )}
              </section>
            ))}
            <section>
              <h2 className="mb-2 text-xl font-semibold">{lang === "ru" ? "7. Реквизиты" : lang === "en" ? "7. Details" : "7. Rekvizitlar"}</h2>
              <p>
                {c.contact} · E-mail:{" "}
                <a href="mailto:info@antiplagiat-edu.uz" className="text-primary hover:underline">info@antiplagiat-edu.uz</a> ·{" "}
                <a href="https://t.me/antiplagiat_supportbot" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">@antiplagiat_supportbot</a>
              </p>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default OfertaPage;
