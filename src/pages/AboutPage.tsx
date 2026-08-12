import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { ShieldCheck, Database, Brain, Building2, ArrowRight, GraduationCap } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";

const CONTENT = {
  uz: {
    title: "Biz haqimizda",
    intro: "antiplagiat-edu.uz — O'zbekiston ta'lim tizimi uchun yaratilgan akademik halollik platformasi. Maqsadimiz — har bir talaba, tadqiqotchi va o'qituvchiga ilmiy ishini xalqaro standartda, adolatli va tushunarli tarzda baholash imkonini berish.",
    cards: [
      { icon: Database, title: "19 tekshiruv moduli", desc: "Crossref, OpenAlex, CORE, CyberLeninka, ichki korpus va boshqa manbalar — 1 mlrd+ hujjat bo'yicha solishtirish." },
      { icon: Brain, title: "Adolatli AI tahlil", desc: "AI ehtimoli ishonch zonalari bilan beriladi: 60% dan past ballda hech qachon «AI yozgan» degan hukm chiqarilmaydi." },
      { icon: ShieldCheck, title: "QR-tasdiqli natija", desc: "Har bir sertifikat va hisobot noyob QR kod orqali saytda tekshiriladi — qalbakilashtirib bo'lmaydi." },
      { icon: Building2, title: "Universitetlar bilan hamkorlik", desc: "OTMlar uchun korporativ kabinet: umumiy kvota, xodimlar boshqaruvi va analitik hisobotlar." },
    ],
    trustH: "Nega bunga ishonish mumkin?",
    trust1: "Biz natijalarni bo'rttirmaymiz va yashirmaymiz. Plagiat foizi hisobotdagi belgilangan jumlalar bilan aynan mos keladi; to'g'ri rasmiylashtirilgan iqtiboslar plagiat sifatida jazolanmaydi; AI bahosi esa alohida, ehtimollik sifatida taqdim etiladi.",
    trust2pre: "Yuklangan ishlar hech qachon sotilmaydi yoki boshqa foydalanuvchilarga ko'rsatilmaydi — batafsil ",
    trust2link: "Maxfiylik siyosatida",
    whoH: "Kim turibdi?",
    who: "Platforma «OXUS IT ACADEMY» MChJ (Termiz shahri) tomonidan ishlab chiqilgan va rivojlantirilmoqda. Jamoamiz ta'lim texnologiyalari va sun'iy intellekt sohasida ixtisoslashgan. Rasmiy aloqa: ",
    ctaH: "Ishingizni hoziroq tekshiring",
    ctaSub: "2 daqiqada natija, QR-sertifikat va batafsil hisobot.",
    ctaBtn: "Tekshirishni boshlash",
  },
  ru: {
    title: "О нас",
    intro: "antiplagiat-edu.uz — платформа академической честности, созданная для системы образования Узбекистана. Наша цель — дать каждому студенту, исследователю и преподавателю возможность оценивать научную работу по международному стандарту, честно и понятно.",
    cards: [
      { icon: Database, title: "19 модулей проверки", desc: "Crossref, OpenAlex, CORE, CyberLeninka, внутренний корпус и другие источники — сравнение по 1+ млрд документов." },
      { icon: Brain, title: "Честный анализ ИИ", desc: "Вероятность ИИ даётся с зонами уверенности: при балле ниже 60% вердикт «написано ИИ» никогда не выносится." },
      { icon: ShieldCheck, title: "Результат с QR", desc: "Каждый сертификат и отчёт проверяется на сайте по уникальному QR-коду — подделать невозможно." },
      { icon: Building2, title: "Сотрудничество с вузами", desc: "Корпоративный кабинет для вузов: общая квота, управление сотрудниками и аналитические отчёты." },
    ],
    trustH: "Почему этому можно доверять?",
    trust1: "Мы не преувеличиваем и не скрываем результаты. Процент плагиата точно совпадает с отмеченными в отчёте предложениями; корректно оформленные цитаты не наказываются как плагиат; оценка ИИ подаётся отдельно, как вероятность.",
    trust2pre: "Загруженные работы никогда не продаются и не показываются другим пользователям — подробнее в ",
    trust2link: "Политике конфиденциальности",
    whoH: "Кто за этим стоит?",
    who: "Платформа разработана и развивается ООО «OXUS IT ACADEMY» (г. Термез). Наша команда специализируется на образовательных технологиях и искусственном интеллекте. Официальная связь: ",
    ctaH: "Проверьте свою работу прямо сейчас",
    ctaSub: "Результат за 2 минуты, QR-сертификат и подробный отчёт.",
    ctaBtn: "Начать проверку",
  },
  en: {
    title: "About us",
    intro: "antiplagiat-edu.uz is an academic-integrity platform built for education. Our goal is to give every student, researcher and teacher the ability to evaluate scholarly work by international standards — fairly and transparently.",
    cards: [
      { icon: Database, title: "19 checking modules", desc: "Crossref, OpenAlex, CORE, CyberLeninka, an internal corpus and more — comparison across 1B+ documents." },
      { icon: Brain, title: "Fair AI analysis", desc: "AI probability comes with confidence zones: below a 60% score, an 'AI-written' verdict is never issued." },
      { icon: ShieldCheck, title: "QR-verified result", desc: "Every certificate and report is verified on the site via a unique QR code — impossible to forge." },
      { icon: Building2, title: "Partnership with universities", desc: "A corporate cabinet for universities: shared quota, staff management and analytical reports." },
    ],
    trustH: "Why can you trust this?",
    trust1: "We neither inflate nor hide results. The plagiarism percentage matches exactly the sentences marked in the report; properly formatted citations are not penalized as plagiarism; and the AI score is presented separately, as a probability.",
    trust2pre: "Uploaded works are never sold or shown to other users — see the ",
    trust2link: "Privacy Policy",
    whoH: "Who is behind this?",
    who: "The platform is developed and maintained by OXUS IT ACADEMY LLC (Termez). Our team specializes in educational technology and artificial intelligence. Official contact: ",
    ctaH: "Check your work right now",
    ctaSub: "Results in 2 minutes, a QR certificate and a detailed report.",
    ctaBtn: "Start checking",
  },
} as const;

const AboutPage = () => {
  const { lang } = useI18n();
  const c = CONTENT[lang] || CONTENT.uz;
  return (
    <div className="flex min-h-screen flex-col">
      <SEO title={`${c.title} — antiplagiat-edu.uz`} description="antiplagiat-edu.uz — biz haqimizda / о нас" path="/about" />
      <Navbar />
      <main className="flex-1 py-12">
        <div className="container max-w-3xl">
          <h1 className="mb-3 text-3xl font-bold">{c.title}</h1>
          <p className="mb-10 text-lg leading-relaxed text-muted-foreground">{c.intro}</p>

          <div className="mb-10 grid gap-4 sm:grid-cols-2">
            {c.cards.map((f, i) => (
              <div key={i} className="rounded-2xl border border-border bg-card p-5">
                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                  <f.icon className="h-4.5 w-4.5 text-primary" />
                </div>
                <h2 className="mb-1 font-semibold">{f.title}</h2>
                <p className="text-sm leading-relaxed text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>

          <section className="mb-10">
            <h2 className="mb-2 text-xl font-semibold">{c.trustH}</h2>
            <p className="mb-3 text-[15px] leading-relaxed text-foreground/90">{c.trust1}</p>
            <p className="text-[15px] leading-relaxed text-foreground/90">
              {c.trust2pre}
              <Link to="/privacy" className="text-primary hover:underline">{c.trust2link}</Link>.
            </p>
          </section>

          <section className="mb-10">
            <h2 className="mb-2 text-xl font-semibold">{c.whoH}</h2>
            <p className="text-[15px] leading-relaxed text-foreground/90">
              {c.who}
              <a href="mailto:info@antiplagiat-edu.uz" className="text-primary hover:underline">info@antiplagiat-edu.uz</a>
            </p>
          </section>

          <div className="rounded-2xl border border-primary/20 bg-primary/5 p-6 text-center">
            <GraduationCap className="mx-auto mb-2 h-8 w-8 text-primary" />
            <h2 className="mb-1 text-lg font-semibold">{c.ctaH}</h2>
            <p className="mb-4 text-sm text-muted-foreground">{c.ctaSub}</p>
            <Link to="/check">
              <Button size="lg" className="gap-2">
                {c.ctaBtn}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default AboutPage;
