import logo from "@/assets/logo-full.png";
import { MessageCircle } from "lucide-react";

const Footer = () => {
  return (
    <footer className="border-t border-border bg-secondary/30 py-10">
      <div className="container">
        <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
          <div className="flex items-center gap-2">
            <img src={logo} alt="antiplagiat-edu.uz" className="h-6 w-6" />
            <span className="font-semibold">antiplagiat-edu.uz</span>
          </div>
          <a
            href="https://t.me/antiplagiat_supportbot"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-sm font-medium hover:bg-secondary transition-colors"
          >
            <MessageCircle className="h-4 w-4 text-primary" />
            Support: @antiplagiat_supportbot
          </a>
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} antiplagiat-edu.uz
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
