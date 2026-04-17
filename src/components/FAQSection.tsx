import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faqs = [
  {
    q: "Antiplagiat-edu.uz nima va qanday ishlaydi?",
    a: "Antiplagiat-edu.uz — O'zbekistondagi onlayn plagiat tekshirish va AI matn aniqlash xizmati. Faylingiz 1+ milliard hujjat — xalqaro ilmiy bazalar, jurnallar va O'zbek manbalari bilan solishtiriladi. Natijada plagiat foizi, AI foizi va rasmiy sertifikat olasiz.",
  },
  {
    q: "Plagiat tekshirishni onlayn qanday qilish mumkin?",
    a: "Sayt orqali PDF yoki DOCX faylni yuklang, 'Tekshirish' tugmasini bosing. 2 daqiqada natija tayyor — plagiat foizi, manbalar ro'yxati va PDF sertifikat.",
  },
  {
    q: "AI (ChatGPT, Gemini) matn aniqlash nima?",
    a: "Bu — matnning sun'iy intellekt (ChatGPT, Gemini, Claude va boshqalar) tomonidan yozilganligini aniqlash. Tizim burstiness, perplexity, takroriy AI iboralar va matn ritmini tahlil qilib aniq foiz beradi. Bu xizmat O'zbekistonda kam uchraydi — bizda esa har bir tekshiruv bilan birga keladi.",
  },
  {
    q: "Birinchi AI tekshiruv chindan bepulmi?",
    a: "Ha. Har bir yangi foydalanuvchi uchun birinchi AI matn tekshiruvi mutlaqo bepul. Keyingi tekshiruvlar 10 000 so'mdan.",
  },
  {
    q: "Kurs ishi, diplom va dissertatsiyani tekshirish mumkinmi?",
    a: "Ha. Tizim kurs ishi, BMI, diplom, magistrlik dissertatsiyasi, PhD ishi va ilmiy maqolalar uchun moslashtirilgan. Universitetlarning iqtibos shablonlari avtomatik ajratiladi.",
  },
  {
    q: "Sertifikat rasmiymi va universitetga topshirsa bo'ladimi?",
    a: "Ha, har bir tekshiruvga noyob ID, QR kod va imzo bilan rasmiy PDF sertifikat beriladi. Universitetlar va ilmiy kengashlarga ilova qilinadi.",
  },
  {
    q: "Qanday fayl formatlari qo'llab-quvvatlanadi?",
    a: "PDF va DOCX. Fayl hajmi 50 MB gacha. Hujjat tili (uzbek, rus, ingliz) avtomatik aniqlanadi.",
  },
  {
    q: "To'lov qanday amalga oshiriladi?",
    a: "Payme va Click orqali. To'lovdan keyin natija va sertifikat darhol shaxsiy kabinetingizda paydo bo'ladi.",
  },
  {
    q: "Fayllarim xavfsizmi va boshqalar ko'rmaydimi?",
    a: "Ha, barcha fayllar shifrlangan holda saqlanadi, faqat siz kira olasiz. Uchinchi shaxslarga, qidiruv tizimlariga yoki AI modellariga hech qachon uzatilmaydi.",
  },
];

const FAQSection = () => {
  return (
    <section id="faq" className="py-20">
      <div className="container">
        <div className="mb-14 text-center">
          <h2 className="mb-3 text-3xl font-bold md:text-4xl">Ko'p so'raladigan savollar</h2>
          <p className="text-muted-foreground">Eng ko'p beriladigan savollarga javoblar</p>
        </div>

        <div className="mx-auto max-w-2xl">
          <Accordion type="single" collapsible className="space-y-3">
            {faqs.map((faq, i) => (
              <AccordionItem key={i} value={`faq-${i}`} className="rounded-lg border border-border px-4">
                <AccordionTrigger className="text-left text-sm font-medium hover:no-underline">
                  {faq.q}
                </AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground">
                  {faq.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  );
};

export default FAQSection;
