import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";

const OfertaPage = () => (
  <div className="flex min-h-screen flex-col">
    <SEO
      title="Ommaviy oferta — antiplagiat-edu.uz"
      description="antiplagiat-edu.uz xizmatlaridan foydalanish bo'yicha ommaviy oferta shartlari."
      path="/oferta"
    />
    <Navbar />
    <main className="flex-1 py-12">
      <div className="container max-w-3xl">
        <h1 className="mb-2 text-3xl font-bold">Ommaviy oferta</h1>
        <p className="mb-8 text-sm text-muted-foreground">Oxirgi yangilanish: 2026-yil iyul</p>

        <div className="space-y-8 text-[15px] leading-relaxed text-foreground/90">
          <section>
            <h2 className="mb-2 text-xl font-semibold">1. Shartnoma predmeti</h2>
            <p>
              Ushbu hujjat «OXUS IT ACADEMY» MChJ (keyingi o'rinlarda — «Ijrochi»)
              tomonidan antiplagiat-edu.uz platformasi orqali ko'rsatiladigan
              xizmatlardan foydalanish bo'yicha ommaviy oferta hisoblanadi.
              Xizmat uchun to'lovni amalga oshirish ofertani qabul qilish (aksept)
              hisoblanadi.
            </p>
          </section>

          <section>
            <h2 className="mb-2 text-xl font-semibold">2. Xizmatlar tarkibi</h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>Yuklangan matn/hujjatni ochiq manbalar, xalqaro ilmiy bazalar va ichki korpus bo'yicha o'xshashlikka tekshirish;</li>
              <li>Matnning sun'iy intellekt (AI) tomonidan yozilganlik ehtimolini baholash;</li>
              <li>Natijalar bo'yicha batafsil PDF hisobot va QR kod orqali tasdiqlanadigan sertifikat taqdim etish;</li>
              <li>Universitetlar uchun korporativ kabinet va kvota asosidagi xizmat (alohida shartnoma bo'yicha).</li>
            </ul>
          </section>

          <section>
            <h2 className="mb-2 text-xl font-semibold">3. Narxlar va to'lov</h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>Yakka tartibdagi tekshiruv narxi va tariflar saytning «Narxlar» bo'limida ko'rsatiladi;</li>
              <li>To'lov Payme to'lov tizimi orqali yoki bank kartasiga o'tkazma bilan amalga oshiriladi;</li>
              <li>To'lov tasdiqlangach, tekshiruv krediti darhol faollashtiriladi.</li>
            </ul>
          </section>

          <section>
            <h2 className="mb-2 text-xl font-semibold">4. Natijalarning maqomi</h2>
            <p>
              Tekshiruv natijasi — matn o'xshashligi va AI ehtimolini texnik baholash
              bo'lib, u yakuniy akademik qaror emas. Ishni qabul qilish yoki rad etish
              bo'yicha qaror ta'lim muassasasi vakolatiga kiradi. AI ehtimoli 60% dan
              past bo'lganda platforma «AI yozgan» degan hukm chiqarmaydi.
            </p>
          </section>

          <section>
            <h2 className="mb-2 text-xl font-semibold">5. Qaytarish shartlari</h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>Texnik nosozlik tufayli tekshiruv yakunlanmagan bo'lsa, kredit avtomatik qaytariladi yoki qayta tekshiruv imkoni beriladi;</li>
              <li>Xizmat to'liq ko'rsatilgan (hisobot shakllangan) bo'lsa, to'lov qaytarilmaydi;</li>
              <li>Munozarali holatlar qo'llab-quvvatlash xizmati orqali 3 ish kuni ichida ko'rib chiqiladi.</li>
            </ul>
          </section>

          <section>
            <h2 className="mb-2 text-xl font-semibold">6. Tomonlarning javobgarligi</h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>Foydalanuvchi yuklayotgan materialga nisbatan qonuniy huquqqa ega ekanligini kafolatlaydi;</li>
              <li>Soxta to'lov cheki taqdim etish yoki tizimni aldashga urinish hisobni bloklashga olib keladi;</li>
              <li>Ijrochi xizmatning uzluksiz ishlashi uchun barcha oqilona choralarni ko'radi, ammo uchinchi tomon manbalarining vaqtincha ishlamasligi uchun javobgar emas.</li>
            </ul>
          </section>

          <section>
            <h2 className="mb-2 text-xl font-semibold">7. Rekvizitlar</h2>
            <p>
              «OXUS IT ACADEMY» MChJ · Surxondaryo viloyati, Termiz shahri ·
              E-mail:{" "}
              <a href="mailto:info@antiplagiat-edu.uz" className="text-primary hover:underline">info@antiplagiat-edu.uz</a> ·
              Qo'llab-quvvatlash:{" "}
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

export default OfertaPage;
