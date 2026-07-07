import Navbar from "@/components/Navbar";
import SEO from "@/components/SEO";
import HeroSection from "@/components/HeroSection";
import HowItWorksSection from "@/components/HowItWorksSection";
import FeaturesSection from "@/components/FeaturesSection";
import WhyUsSection from "@/components/WhyUsSection";
import SourcesSection from "@/components/SourcesSection";
import PricingSection from "@/components/PricingSection";
import TestimonialsSection from "@/components/TestimonialsSection";
import FAQSection from "@/components/FAQSection";
import Footer from "@/components/Footer";

const Index = () => {
  return (
    <div className="min-h-screen">
      <SEO
        title="Antiplagiat va AI tekshirish onlayn — antiplagiat-edu.uz"
        description="O'zbekistonning akademik antiplagiat platformasi: plagiat va AI (ChatGPT, Gemini) matn tekshirish. Kurs ishi, diplom uchun rasmiy sertifikat."
        path="/"
      />
      <Navbar />
      <HeroSection />
      <HowItWorksSection />
      <FeaturesSection />
      <WhyUsSection />
      <SourcesSection />
      <PricingSection />
      <TestimonialsSection />
      <FAQSection />
      <Footer />
    </div>
  );
};

export default Index;
