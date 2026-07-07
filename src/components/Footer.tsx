import { Link } from "react-router-dom";
import logo from "@/assets/logo-full.png";
import { MessageCircle, ShieldCheck, MapPin, Building2, Mail } from "lucide-react";

const Footer = () => {
  return (
    <footer className="border-t border-border bg-secondary/30">
      <div className="container py-12">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-5">
          {/* Brend + qisqa tavsif */}
          <div className="lg:col-span-2">
            <div className="mb-3 flex items-center gap-2">
              <img src={logo} alt="antiplagiat-edu.uz" className="h-8 w-8" />
              <span className="text-lg font-bold tracking-tight">antiplagiat-edu.uz</span>
            </div>
            <p className="mb-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
              O'zbekistonning akademik antiplagiat platformasi. Ilmiy ishlar
              xalqaro bazalar bo'yicha tekshiriladi, natija QR-tasdiqli
              sertifikat va batafsil hisobot bilan rasmiylashtiriladi.
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                href="https://t.me/antiplagiat_supportbot"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-secondary"
              >
                <MessageCircle className="h-4 w-4 text-primary" />
                @antiplagiat_supportbot
              </a>
              <a
                href="mailto:info@antiplagiat-edu.uz"
                className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-secondary"
              >
                <Mail className="h-4 w-4 text-primary" />
                info@antiplagiat-edu.uz
              </a>
            </div>
          </div>

          {/* Platforma */}
          <div>
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Platforma</h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/check" className="text-muted-foreground transition-colors hover:text-foreground">Ishni tekshirish</Link></li>
              <li><a href="/#pricing" className="text-muted-foreground transition-colors hover:text-foreground">Narxlar</a></li>
              <li><Link to="/university" className="text-muted-foreground transition-colors hover:text-foreground">Universitetlar uchun</Link></li>
              <li><Link to="/invite" className="text-muted-foreground transition-colors hover:text-foreground">Taklif dasturi</Link></li>
              <li><Link to="/history" className="text-muted-foreground transition-colors hover:text-foreground">Shaxsiy kabinet</Link></li>
            </ul>
          </div>

          {/* Yordam */}
          <div>
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Yordam</h3>
            <ul className="space-y-2 text-sm">
              <li><a href="/#how-it-works" className="text-muted-foreground transition-colors hover:text-foreground">Qanday ishlaydi</a></li>
              <li><a href="/#faq" className="text-muted-foreground transition-colors hover:text-foreground">Savol-javob</a></li>
              <li><a href="https://t.me/antiplagiat_supportbot" target="_blank" rel="noopener noreferrer" className="text-muted-foreground transition-colors hover:text-foreground">Qo'llab-quvvatlash</a></li>
              <li><Link to="/about" className="text-muted-foreground transition-colors hover:text-foreground">Biz haqimizda</Link></li>
            </ul>
          </div>

          {/* Huquqiy */}
          <div>
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Huquqiy</h3>
            <ul className="space-y-2 text-sm">
              <li><Link to="/oferta" className="text-muted-foreground transition-colors hover:text-foreground">Ommaviy oferta</Link></li>
              <li><Link to="/privacy" className="text-muted-foreground transition-colors hover:text-foreground">Maxfiylik siyosati</Link></li>
            </ul>
            <div className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              To'lovlar: Payme orqali xavfsiz
            </div>
          </div>
        </div>

        {/* Rekvizitlar qatori */}
        <div className="mt-10 flex flex-col gap-3 border-t border-border pt-6 text-xs text-muted-foreground md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5" />
              «OXUS IT ACADEMY» MChJ
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" />
              Surxondaryo viloyati, Termiz shahri
            </span>
          </div>
          <p>© {new Date().getFullYear()} antiplagiat-edu.uz — Barcha huquqlar himoyalangan</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
