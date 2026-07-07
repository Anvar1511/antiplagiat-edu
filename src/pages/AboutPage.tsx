import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { ShieldCheck, Database, Brain, Building2, ArrowRight, GraduationCap } from "lucide-react";

const AboutPage = () => (
  <div className="flex min-h-screen flex-col">
    <SEO
      title="Biz haqimizda — antiplagiat-edu.uz"
      description="antiplagiat-edu.uz — O'zbekistonning akademik antiplagiat platformasi. Missiyamiz, texnologiyamiz va jamoamiz haqida."
      path="/about"
    />
    <Navbar />
    <main className="flex-1 py-12">
      <div className="container max-w-3xl">
        <h1 className="mb-3 text-3xl font-bold">Biz haqimizda</h1>
        <p className="mb-10 text-lg leading-relaxed text-muted-foreground">
          antiplagiat-edu.uz — O'zbekiston ta'lim tizimi uchun yaratilgan akademik
          halollik platformasi. Maqsadimiz — har bir talaba, tadqiqotchi va
          o'qituvchiga ilmiy ishini xalqaro standartda, adolatli va tushunarli
          tarzda baholash imkonini berish.
        </p>

        <div className="mb-10 grid gap-4 sm:grid-cols-2">
          {[
            {
              icon: Database,
              title: "19 tekshiruv moduli",
              desc: "Crossref, OpenAlex, CORE, CyberLeninka, ichki korpus va boshqa manbalar — 1 mlrd+ hujjat bo'yicha solishtirish.",
            },
            {
              icon: Brain,
              title: "Adolatli AI tahlil",
              desc: "AI ehtimoli ishonch zonalari bilan beriladi: 60% dan past ballda hech qachon «AI yozgan» degan hukm chiqarilmaydi.",
            },
            {
              icon: ShieldCheck,
              title: "QR-tasdiqli natija",
              desc: "Har bir sertifikat va hisobot noyob QR kod orqali saytda tekshiriladi — qalbakilashtirib bo'lmaydi.",
            },
            {
              icon: Building2,
              title: "Universitetlar bilan hamkorlik",
              desc: "OTMlar uchun korporativ kabinet: umumiy kvota, xodimlar boshqaruvi va analitik hisobotlar.",
            },
          ].map((f, i) => (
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
          <h2 className="mb-2 text-xl font-semibold">Nega bunga ishonish mumkin?</h2>
          <p className="mb-3 text-[15px] leading-relaxed text-foreground/90">
            Biz natijalarni bo'rttirmaymiz va yashirmaymiz. Plagiat foizi hisobotdagi
            belgilangan jumlalar bilan aynan mos keladi; to'g'ri rasmiylashtirilgan
            iqtiboslar plagiat sifatida jazolanmaydi; AI bahosi esa alohida,
            ehtimollik sifatida taqdim etiladi. Metodologiya har bir hisobotning
            o'zida ochiq yozib boriladi.
          </p>
          <p className="text-[15px] leading-relaxed text-foreground/90">
            Yuklangan ishlar hech qachon sotilmaydi yoki boshqa foydalanuvchilarga
            ko'rsatilmaydi — batafsil{" "}
            <Link to="/privacy" className="text-primary hover:underline">Maxfiylik siyosatida</Link>.
          </p>
        </section>

        <section className="mb-10">
          <h2 className="mb-2 text-xl font-semibold">Kim turibdi?</h2>
          <p className="text-[15px] leading-relaxed text-foreground/90">
            Platforma «OXUS IT ACADEMY» MChJ (Termiz shahri) tomonidan ishlab
            chiqilgan va rivojlantirilmoqda. Jamoamiz ta'lim texnologiyalari va
            sun'iy intellekt sohasida ixtisoslashgan. Rasmiy aloqa:{" "}
            <a href="mailto:info@antiplagiat-edu.uz" className="text-primary hover:underline">info@antiplagiat-edu.uz</a>
          </p>
        </section>

        <div className="rounded-2xl border border-primary/20 bg-primary/5 p-6 text-center">
          <GraduationCap className="mx-auto mb-2 h-8 w-8 text-primary" />
          <h2 className="mb-1 text-lg font-semibold">Ishingizni hoziroq tekshiring</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            2 daqiqada natija, QR-sertifikat va batafsil hisobot.
          </p>
          <Link to="/check">
            <Button size="lg" className="gap-2">
              Tekshirishni boshlash
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>
    </main>
    <Footer />
  </div>
);

export default AboutPage;
