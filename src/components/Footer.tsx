import { Shield } from "lucide-react";

const Footer = () => {
  return (
    <footer className="border-t border-border bg-secondary/30 py-10">
      <div className="container">
        <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            <span className="font-semibold">antiplagiat-edu.uz</span>
          </div>
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} antiplagiat-edu.uz — Barcha huquqlar himoyalangan
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
