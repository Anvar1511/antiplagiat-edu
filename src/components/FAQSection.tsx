import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faqs = [
  {
    q: "Plagiat tekshiruvi qanday ishlaydi?",
    a: "Faylingiz milliardlab onlayn manbalar, ilmiy jurnallar va ma'lumotlar bazalari bilan solishtiriladi. Nusxa ko'chirilgan qismlar aniq belgilanadi.",
  },
  {
    q: "AI aniqlash nima?",
    a: "Sun'iy intellekt (ChatGPT, Gemini va boshqalar) tomonidan yozilgan matnni aniqlaydi va foiz ko'rsatadi.",
  },
  {
    q: "Birinchi AI tekshiruv bepulmi?",
    a: "Ha! Har bir foydalanuvchi uchun birinchi AI tekshiruv mutlaqo bepul. Keyingi tekshiruvlar 10,000 UZS.",
  },
  {
    q: "Qanday fayl formatlari qo'llab-quvvatlanadi?",
    a: "PDF va DOCX formatidagi fayllarni yuklashingiz mumkin.",
  },
  {
    q: "To'lov qanday amalga oshiriladi?",
    a: "Payme va Click orqali to'lov qilishingiz mumkin. To'lovdan keyin natijalar darhol ko'rsatiladi.",
  },
  {
    q: "Fayllarim xavfsizmi?",
    a: "Ha, barcha fayllar shifrlangan holda saqlanadi va uchinchi shaxslarga hech qachon uzatilmaydi.",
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
