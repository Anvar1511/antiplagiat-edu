import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, FileText, CreditCard, ArrowRight, X, CheckCircle, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import paynetQr from "@/assets/paynet-qr.jpeg";

const docTypes = [
  { id: "course", label: "Kurs ishi", price: "30,000", priceNum: 30000 },
  { id: "diploma_graduate", label: "Bitiruv malakaviy ish", price: "45,000", priceNum: 45000 },
  { id: "diploma_master", label: "Magistrlik dissertatsiyasi", price: "45,000", priceNum: 45000 },
  { id: "essay", label: "Esse", price: "20,000", priceNum: 20000 },
  { id: "article", label: "Ilmiy maqola", price: "20,000", priceNum: 20000 },
  { id: "slides", label: "Taqdimot (slayd)", price: "20,000", priceNum: 20000 },
  { id: "thesis", label: "Tezis", price: "20,000", priceNum: 20000 },
];

const steps = [
  { icon: Upload, label: "Fayl yuklash" },
  { icon: FileText, label: "Tur tanlash" },
  { icon: CreditCard, label: "To'lov" },
];

const CheckPage = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [docType, setDocType] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped && (dropped.name.endsWith(".pdf") || dropped.name.endsWith(".docx"))) {
      setFile(dropped);
      setStep(1);
    }
  }, []);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) {
      setFile(selected);
      setStep(1);
    }
  };

  const handlePayment = () => {
    // Simulate payment → navigate to results
    navigate("/results", {
      state: { fileName: file?.name, docType, price: docTypes.find((d) => d.id === docType)?.price },
    });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 py-12">
        <div className="container max-w-2xl">
          {/* Steps indicator */}
          <div className="mb-10 flex items-center justify-center gap-2">
            {steps.map((s, i) => (
              <div key={i} className="flex items-center gap-2">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-medium transition-colors ${
                    i <= step
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-muted-foreground"
                  }`}
                >
                  {i < step ? <CheckCircle className="h-5 w-5" /> : <s.icon className="h-4 w-4" />}
                </div>
                <span className={`hidden text-sm sm:block ${i <= step ? "font-medium" : "text-muted-foreground"}`}>
                  {s.label}
                </span>
                {i < steps.length - 1 && <div className="mx-2 h-px w-8 bg-border" />}
              </div>
            ))}
          </div>

          <AnimatePresence mode="wait">
            {/* Step 0: Upload */}
            {step === 0 && (
              <motion.div
                key="upload"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
              >
                <div
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  className={`rounded-2xl border-2 border-dashed p-16 text-center transition-colors ${
                    dragOver ? "border-primary bg-primary/5" : "border-border"
                  }`}
                >
                  <Upload className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
                  <p className="mb-2 text-lg font-medium">Faylni bu yerga tashlang</p>
                  <p className="mb-6 text-sm text-muted-foreground">PDF yoki DOCX formatida, 50MB gacha</p>
                  <label>
                    <input
                      type="file"
                      accept=".pdf,.docx"
                      onChange={handleFileInput}
                      className="hidden"
                    />
                    <Button variant="outline" className="cursor-pointer" asChild>
                      <span>Faylni tanlash</span>
                    </Button>
                  </label>
                </div>
              </motion.div>
            )}

            {/* Step 1: Doc type */}
            {step === 1 && (
              <motion.div
                key="doctype"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
              >
                {file && (
                  <div className="mb-6 flex items-center gap-3 rounded-lg border border-border bg-secondary/50 p-3">
                    <FileText className="h-5 w-5 text-primary" />
                    <span className="flex-1 text-sm font-medium truncate">{file.name}</span>
                    <button onClick={() => { setFile(null); setStep(0); }}>
                      <X className="h-4 w-4 text-muted-foreground" />
                    </button>
                  </div>
                )}

                <h2 className="mb-6 text-xl font-semibold text-center">Hujjat turini tanlang</h2>

                <div className="space-y-3">
                  {docTypes.map((dt) => (
                    <button
                      key={dt.id}
                      onClick={() => setDocType(dt.id)}
                      className={`flex w-full items-center justify-between rounded-xl border p-4 text-left transition-all ${
                        docType === dt.id
                          ? "border-primary bg-primary/5 shadow-sm"
                          : "border-border hover:border-primary/30"
                      }`}
                    >
                      <span className="font-medium">{dt.label}</span>
                      <span className="text-sm font-semibold text-primary">{dt.price} UZS</span>
                    </button>
                  ))}
                </div>

                <Button
                  className="mt-8 w-full gap-2"
                  size="lg"
                  disabled={!docType}
                  onClick={() => setStep(2)}
                >
                  Davom etish
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </motion.div>
            )}

            {/* Step 2: Payment */}
            {step === 2 && (
              <motion.div
                key="payment"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
              >
                <div className="rounded-2xl border border-border p-8">
                  <h2 className="mb-6 text-xl font-semibold text-center">To'lov</h2>

                  <div className="mb-6 space-y-2 rounded-lg bg-secondary/50 p-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Fayl:</span>
                      <span className="font-medium truncate max-w-[200px]">{file?.name}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Turi:</span>
                      <span className="font-medium">{docTypes.find((d) => d.id === docType)?.label}</span>
                    </div>
                    <div className="border-t border-border pt-2 flex justify-between">
                      <span className="font-medium">Jami:</span>
                      <span className="text-lg font-bold text-primary">
                        {docTypes.find((d) => d.id === docType)?.price} UZS
                      </span>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {/* Paynet QR */}
                    <div className="rounded-xl border-2 border-primary/30 bg-primary/5 p-5">
                      <div className="flex items-center gap-2 mb-3 justify-center">
                        <QrCode className="h-5 w-5 text-primary" />
                        <span className="font-semibold text-primary">Paynet orqali to'lash</span>
                      </div>
                      <div className="flex justify-center mb-3">
                        <img src={paynetQr} alt="Paynet QR code" className="w-48 h-48 rounded-lg" />
                      </div>
                      <p className="text-xs text-muted-foreground text-center mb-3">
                        QR kodni skanerlang yoki quyidagi tugmani bosing
                      </p>
                      <Button
                        className="w-full gap-2"
                        size="lg"
                        onClick={() => window.open("https://app.paynet.uz/qr-online/00020101021140440012qr-online.uz01186r0G4EJLzSudwbfNKr0202115204531153038605802UZ5910AO'PAYNET'6008Tashkent610610002164280002uz0106PAYNET0208Toshkent80520012qr-online.uz03097120207070419marketing@paynet.uz6304D1DC", "_blank")}
                      >
                        <CreditCard className="h-5 w-5" />
                        Paynet ilovasida ochish
                      </Button>
                    </div>

                    <div className="relative my-4">
                      <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div>
                      <div className="relative flex justify-center"><span className="bg-background px-3 text-xs text-muted-foreground">To'lovdan keyin</span></div>
                    </div>

                    <Button variant="outline" className="w-full gap-2" size="lg" onClick={handlePayment}>
                      <CheckCircle className="h-5 w-5" />
                      To'lov qildim — Tekshirishni boshlash
                    </Button>
                  </div>

                  <button
                    onClick={() => setStep(1)}
                    className="mt-4 w-full text-center text-sm text-muted-foreground hover:text-foreground"
                  >
                    ← Ortga qaytish
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default CheckPage;
