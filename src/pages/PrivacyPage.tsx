import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";

const PrivacyPage = () => (
  <div className="flex min-h-screen flex-col">
    <SEO
      title="Maxfiylik siyosati — antiplagiat-edu.uz"
      description="antiplagiat-edu.uz platformasida shaxsiy ma'lumotlar va yuklangan hujjatlar qanday himoyalanishi haqida."
      path="/privacy"
    />
    <Navbar />
    <main className="flex-1 py-12">
      <div className="container max-w-3xl">
        <h1 className="mb-2 text-3xl font-bold">Maxfiylik siyosati</h1>
        <p className="mb-8 text-sm text-muted-foreground">Oxirgi yangilanish: 2026-yil iyul</p>

        <div className="space-y-8 text-[15px] leading-relaxed text-foreground/90">
          <section>
            <h2 className="mb-2 text-xl font-semibold">1. Umumiy qoidalar</h2>
            <p>
              Ushbu Maxfiylik siyosati «OXUS IT ACADEMY» MChJ (keyingi o'rinlarda —
              «Platforma») tomonidan antiplagiat-edu.uz xizmatidan foydalanuvchilarning
              shaxsiy ma'lumotlarini to'plash, saqlash va himoya qilish tartibini belgilaydi.
              Platformadan foydalanish orqali siz ushbu siyosat shartlariga rozilik bildirasiz.
            </p>
          </section>

          <section>
            <h2 className="mb-2 text-xl font-semibold">2. Qanday ma'lumotlar to'planadi</h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>Telefon raqami — ro'yxatdan o'tish va hisobga kirish uchun;</li>
              <li>Tekshiruvga yuklangan hujjatlar matni — faqat tekshiruv o'tkazish uchun;</li>
              <li>Tekshiruv natijalari (foizlar, hisobotlar, sertifikatlar) — profil tarixida ko'rsatish uchun;</li>
              <li>To'lov ma'lumotlari — to'lov Payme tizimi orqali amalga oshiriladi, karta rekvizitlari Platformada saqlanmaydi.</li>
            </ul>
          </section>

          <section>
            <h2 className="mb-2 text-xl font-semibold">3. Hujjatlaringiz himoyasi</h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>Yuklangan ishlaringiz uchinchi shaxslarga <strong>sotilmaydi va oshkor qilinmaydi</strong>;</li>
              <li>Ichki solishtirish bazasida hujjat matni emas, faqat matematik izlar (fingerprint) saqlanadi — hujjatni tiklab bo'lmaydi;</li>
              <li>Boshqa foydalanuvchi tekshiruvida sizning ismingiz yoki fayl nomingiz hech qachon ko'rsatilmaydi;</li>
              <li>Barcha ma'lumotlar shifrlangan aloqa (HTTPS) orqali uzatiladi.</li>
            </ul>
          </section>

          <section>
            <h2 className="mb-2 text-xl font-semibold">4. Ma'lumotlarni uchinchi tomonlarga berish</h2>
            <p>
              Ma'lumotlar faqat quyidagi hollarda uzatiladi: to'lovni qayta ishlash uchun
              to'lov tizimiga (Payme); qonunda belgilangan hollarda vakolatli davlat
              organlarining rasmiy so'roviga asosan. Boshqa hech qanday holatda
              ma'lumotlaringiz uchinchi shaxslarga berilmaydi.
            </p>
          </section>

          <section>
            <h2 className="mb-2 text-xl font-semibold">5. Ma'lumotlarni o'chirish</h2>
            <p>
              Hisobingiz va unga bog'liq ma'lumotlarni o'chirishni so'rash uchun
              qo'llab-quvvatlash xizmatiga murojaat qiling:{" "}
              <a href="https://t.me/antiplagiat_supportbot" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                @antiplagiat_supportbot
              </a>. So'rov 30 kun ichida ko'rib chiqiladi.
            </p>
          </section>

          <section>
            <h2 className="mb-2 text-xl font-semibold">6. Bog'lanish</h2>
            <p>
              «OXUS IT ACADEMY» MChJ · Surxondaryo viloyati, Termiz shahri ·{" "}
              <a href="mailto:info@antiplagiat-edu.uz" className="text-primary hover:underline">info@antiplagiat-edu.uz</a> ·{" "}
              <a href="https://t.me/antiplagiat_supportbot" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                @antiplagiat_supportbot
              </a>
            </p>
          </section>
        </div>
      </div>
    </main>
    <Footer />
  </div>
);

export default PrivacyPage;
