import { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X, User, LogOut, ShieldCheck, Wand2, Gift, Building2 } from "lucide-react";
import logo from "@/assets/logo-full.png";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useTelegram } from "@/contexts/TelegramContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import ThemeToggle from "@/components/ThemeToggle";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const Navbar = () => {
  const [open, setOpen] = useState(false);
  const { user, signOut } = useAuth();
  const { isTWA } = useTelegram();
  const { isAdmin } = useIsAdmin();

  if (isTWA) {
    return (
      <nav className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl">
        <div className="container flex h-12 items-center justify-center">
          <Link to="/" className="flex items-center gap-2">
            <img src={logo} alt="antiplagiat-edu.uz" className="h-6 w-6" />
            <span className="text-sm font-bold tracking-tight">antiplagiat-edu.uz</span>
          </Link>
        </div>
      </nav>
    );
  }

  return (
    <nav className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl">
      <div className="container flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <img src={logo} alt="antiplagiat-edu.uz" className="h-8 w-8" />
          <span className="text-lg font-bold tracking-tight">antiplagiat-edu.uz</span>
        </Link>

        <div className="hidden items-center gap-6 md:flex">
          <a href="/#how-it-works" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Qanday ishlaydi</a>
          <a href="/#why-us" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Nima uchun biz</a>
          <a href="/#pricing" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Narxlar</a>
          <a href="/#faq" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Savol-javob</a>
          <Link to="/check">
            <Button size="sm">Tekshirish</Button>
          </Link>
          {/* Humanizer vaqtincha yashirilgan
          <Link to="/humanize">
            <Button size="sm" variant="outline" className="gap-1.5">
              <Wand2 className="h-3.5 w-3.5" />
              Humanizer
            </Button>
          </Link>
          */}
          {user && (
            <Link to="/invite">
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5 border-amber-400/60 bg-amber-50 text-amber-700 hover:bg-amber-100 hover:text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20"
              >
                <Gift className="h-3.5 w-3.5" />
                Taklif qil · +5,000
              </Button>
            </Link>
          )}
          <ThemeToggle />
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium">
                  <User className="h-4 w-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem asChild>
                  <Link to="/history" className="flex items-center gap-2">
                    <User className="h-4 w-4" />
                    Profil va tarix
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/invite" className="flex items-center gap-2">
                    <Gift className="h-4 w-4 text-amber-600" />
                    Taklif qilish (+5,000)
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to="/university" className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-primary" />
                    Universitet kabineti
                  </Link>
                </DropdownMenuItem>
                {isAdmin && (
                  <DropdownMenuItem asChild>
                    <Link to="/admin" className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4" />
                      Admin panel
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={signOut} className="flex items-center gap-2">
                  <LogOut className="h-4 w-4" />
                  Chiqish
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Link to="/login">
              <Button variant="outline" size="sm">Kirish</Button>
            </Link>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button onClick={() => setOpen(!open)}>
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-border bg-background p-4 md:hidden">
          <div className="flex flex-col gap-3">
            <a href="/#how-it-works" onClick={() => setOpen(false)} className="text-sm py-2">Qanday ishlaydi</a>
            <a href="/#why-us" onClick={() => setOpen(false)} className="text-sm py-2">Nima uchun biz</a>
            <a href="/#pricing" onClick={() => setOpen(false)} className="text-sm py-2">Narxlar</a>
            <a href="/#faq" onClick={() => setOpen(false)} className="text-sm py-2">Savol-javob</a>
            <Link to="/check" onClick={() => setOpen(false)}>
              <Button className="w-full" size="sm">Tekshirish</Button>
            </Link>
            {/* Humanizer vaqtincha yashirilgan
            <Link to="/humanize" onClick={() => setOpen(false)}>
              <Button variant="outline" className="w-full gap-1.5" size="sm">
                <Wand2 className="h-3.5 w-3.5" />
                Humanizer
              </Button>
            </Link>
            */}
            {user ? (
              <>
                <Link to="/invite" onClick={() => setOpen(false)}>
                  <Button
                    variant="outline"
                    className="w-full gap-1.5 border-amber-400/60 bg-amber-50 text-amber-700 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-300"
                    size="sm"
                  >
                    <Gift className="h-3.5 w-3.5" />
                    Taklif qil · +5,000 so'm
                  </Button>
                </Link>
                <Link to="/history" onClick={() => setOpen(false)} className="text-sm py-2 font-medium">Profil va tarix</Link>
                {isAdmin && (
                  <Link to="/admin" onClick={() => setOpen(false)} className="text-sm py-2 font-medium text-primary">Admin panel</Link>
                )}
                <button onClick={() => { signOut(); setOpen(false); }} className="text-sm py-2 text-left text-destructive">Chiqish</button>
              </>
            ) : (
              <Link to="/login" onClick={() => setOpen(false)}>
                <Button variant="outline" className="w-full" size="sm">Kirish</Button>
              </Link>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
