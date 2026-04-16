import { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";

const Navbar = () => {
  const [open, setOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl">
      <div className="container flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <Shield className="h-7 w-7 text-primary" />
          <span className="text-lg font-bold tracking-tight">antiplagiat-edu.uz</span>
        </Link>

        <div className="hidden items-center gap-8 md:flex">
          <a href="#features" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Imkoniyatlar</a>
          <a href="#pricing" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Narxlar</a>
          <a href="#faq" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Savol-javob</a>
          <Link to="/check">
            <Button size="sm">Tekshirish</Button>
          </Link>
        </div>

        <button className="md:hidden" onClick={() => setOpen(!open)}>
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-border bg-background p-4 md:hidden">
          <div className="flex flex-col gap-3">
            <a href="#features" onClick={() => setOpen(false)} className="text-sm py-2">Imkoniyatlar</a>
            <a href="#pricing" onClick={() => setOpen(false)} className="text-sm py-2">Narxlar</a>
            <a href="#faq" onClick={() => setOpen(false)} className="text-sm py-2">Savol-javob</a>
            <Link to="/check" onClick={() => setOpen(false)}>
              <Button className="w-full" size="sm">Tekshirish</Button>
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
