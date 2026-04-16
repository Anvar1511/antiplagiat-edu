import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Phone, ArrowRight, Shield, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

const LoginPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [phone, setPhone] = useState("+998");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [loading, setLoading] = useState(false);

  const handleSendOTP = async () => {
    if (phone.length < 13) {
      toast({ title: "Xato", description: "Telefon raqamni to'liq kiriting", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("send-otp", {
        body: { phone },
      });

      if (error) {
        toast({ title: "Xato", description: "SMS yuborishda xatolik yuz berdi", variant: "destructive" });
        setLoading(false);
        return;
      }

      if (data?.error) {
        toast({ title: "Xato", description: data.error, variant: "destructive" });
        setLoading(false);
        return;
      }

      toast({ title: "Kod yuborildi", description: "SMS kodni kiriting" });
      setStep("otp");
    } catch {
      toast({ title: "Xato", description: "Tarmoq xatosi", variant: "destructive" });
    }
    setLoading(false);
  };

  const handleVerifyOTP = async () => {
    if (otp.length < 6) {
      toast({ title: "Xato", description: "6 raqamli kodni kiriting", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("verify-otp", {
        body: { phone, code: otp },
      });

      if (error || data?.error) {
        toast({ title: "Xato", description: data?.error || "Tasdiqlashda xatolik", variant: "destructive" });
        setLoading(false);
        return;
      }

      if (data?.session) {
        // Set session from the returned tokens
        await supabase.auth.setSession({
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token,
        });

        toast({ title: "Muvaffaqiyat!", description: "Tizimga kirdingiz" });
        navigate("/");
      }
    } catch {
      toast({ title: "Xato", description: "Tarmoq xatosi", variant: "destructive" });
    }
    setLoading(false);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-secondary/30 px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm"
      >
        <div className="mb-8 text-center">
          <div className="mb-4 inline-flex rounded-full bg-primary/10 p-3">
            <Shield className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-2xl font-bold">Kirish</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Telefon raqamingiz orqali tizimga kiring
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          {step === "phone" ? (
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium">Telefon raqam</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+998 90 123 45 67"
                    className="pl-10"
                    maxLength={13}
                  />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">Masalan: +998901234567</p>
              </div>
              <Button className="w-full gap-2" onClick={handleSendOTP} disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                Kodni yuborish
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium">SMS kod</label>
                <Input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  placeholder="123456"
                  className="text-center text-lg tracking-widest"
                  maxLength={6}
                />
                <p className="mt-1 text-xs text-muted-foreground">{phone} raqamiga yuborilgan kodni kiriting</p>
              </div>
              <Button className="w-full gap-2" onClick={handleVerifyOTP} disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Tasdiqlash
              </Button>
              <button
                onClick={() => { setStep("phone"); setOtp(""); }}
                className="w-full text-center text-sm text-muted-foreground hover:text-foreground"
              >
                ← Raqamni o'zgartirish
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

export default LoginPage;
