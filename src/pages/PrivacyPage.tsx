import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import { useI18n } from "@/i18n/I18nProvider";

type Section = { h: string; p?: string; list?: string[] };
type Content = { title: string; updated: string; contact: string; sections: Section[] };

const CONTENT: Record<"uz" | "ru", Content> = {
  uz: {
    title: "Maxfiylik siyosati",
    updated: "Oxirgi yangilanish: 2026-yil iyul",
    contact: "«OXUS IT ACADEMY» MChJ · Surxondaryo viloyati, Termiz shahri",
    sections: [
      { h: "1. Umumiy qoidalar", p: "Ushbu Maxfiylik siyosati «OXUS IT ACADEMY» MChJ (keyingi o'rinlarda — «Platforma») tomonidan antiplagiat-edu.uz xizmatidan foydalanuvchilarning shaxsiy ma'lumotlarini to'plash, saqlash va himoya qilish tartibini belgilaydi. Platformadan foydalanish orqali siz ushbu siyosat shartlariga rozilik bildirasiz." },
      { h: "2. Qanday ma'lumotlar to'planadi", list: [
        "Telefon raqami — ro'yxatdan o'tish va hisobga kirish uchun;",
        "Tekshiruvga yuklangan hujjatlar matni — faqat tekshiruv o'tkazish uchun;",
        "Tekshiruv natijalari (foizlar, hisobotlar, sertifikatlar) — profil tarixida ko'rsatish uchun;",
        "To'lov ma'lumotlari — to'lov Payme tizimi orqali amalga oshiriladi, karta rekvizitlari Platformada saqlanmaydi.",
      ] },
      { h: "3. Hujjatlaringiz himoyasi", list: [
        "Yuklangan ishlaringiz uchinchi shaxslarga sotilmaydi va oshkor qilinmaydi;",
        "Ichki solishtirish bazasida hujjat matni emas, faqat matematik izlar (fingerprint) saqlanadi — hujjatni tiklab bo'lmaydi;",
        "Boshqa foydalanuvchi tekshiruvida sizning ismingiz yoki fayl nomingiz hech qachon ko'rsatilmaydi;",
        "Barcha ma'lumotlar shifrlangan aloqa (HTTPS) orqali uzatiladi.",
      ] },
      { h: "4. Ma'lumotlarni uchinchi tomonlarga berish", p: "Ma'lumotlar faqat quyidagi hollarda uzatiladi: to'lovni qayta ishlash uchun to'lov tizimiga (Payme); qonunda belgilangan hollarda vakolatli davlat organlarining rasmiy so'roviga asosan. Boshqa hech qanday holatda ma'lumotlaringiz uchinchi shaxslarga berilmaydi." },
      { h: "5. Ma'lumotlarni o'chirish", p: "Hisobingiz va unga bog'liq ma'lumotlarni o'chirishni so'rash uchun qo'llab-quvvatlash xizmatiga murojaat qiling: @antiplagiat_supportbot. So'rov 30 kun ichida ko'rib chiqiladi." },
    ],
  },
  ru: {
    title: "Политика конфиденциальности",
    updated: "Последнее обновление: июль 2026 г.",
    contact: "ООО «OXUS IT ACADEMY» · Сурхандарьинская область, г. Термез",
    sections: [
      { h: "1. Общие положения", p: "Настоящая Политика конфиденциальности определяет порядок сбора, хранения и защиты персональных данных пользователей сервиса antiplagiat-edu.uz, осуществляемых ООО «OXUS IT ACADEMY» (далее — «Платформа»). Используя Платформу, вы соглашаетесь с условиями данной политики." },
      { h: "2. Какие данные собираются", list: [
        "Номер телефона — для регистрации и входа в аккаунт;",
        "Текст загруженных на проверку документов — только для проведения проверки;",
        "Результаты проверок (проценты, отчёты, сертификаты) — для отображения в истории профиля;",
        "Платёжные данные — оплата проходит через систему Payme, реквизиты карты на Платформе не хранятся.",
      ] },
      { h: "3. Защита ваших документов", list: [
        "Загруженные работы не продаются и не раскрываются третьим лицам;",
        "Во внутренней базе сравнения хранится не текст документа, а только математические отпечатки (fingerprint) — восстановить документ невозможно;",
        "При проверке другого пользователя ваше имя или название файла никогда не показывается;",
        "Все данные передаются по шифрованному соединению (HTTPS).",
      ] },
      { h: "4. Передача данных третьим сторонам", p: "Данные передаются только в следующих случаях: платёжной системе (Payme) для обработки оплаты; уполномоченным госорганам по официальному запросу в предусмотренных законом случаях. Ни в каких иных случаях ваши данные третьим лицам не передаются." },
      { h: "5. Удаление данных", p: "Чтобы запросить удаление аккаунта и связанных данных, обратитесь в поддержку: @antiplagiat_supportbot. Запрос рассматривается в течение 30 дней." },
    ],
  },
};

const PrivacyPage = () => {
  const { lang } = useI18n();
  const c = CONTENT[lang] || CONTENT.uz;
  return (
    <div className="flex min-h-screen flex-col">
      <SEO
        title={`${c.title} — antiplagiat-edu.uz`}
        description="antiplagiat-edu.uz — maxfiylik siyosati / политика конфиденциальности"
        path="/privacy"
      />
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
              <h2 className="mb-2 text-xl font-semibold">{lang === "ru" ? "6. Контакты" : "6. Bog'lanish"}</h2>
              <p>
                {c.contact} ·{" "}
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

export default PrivacyPage;
