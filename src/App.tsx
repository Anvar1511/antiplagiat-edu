import { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { TelegramProvider } from "@/contexts/TelegramContext";
import { I18nProvider } from "@/i18n/I18nProvider";

import ErrorBoundary from "@/components/ErrorBoundary";

// Marshrutlar bo'yicha kod bo'lish: avval 19 ta sahifa BITTA ~2.5MB
// chunk'da yuklanardi, ya'ni bosh sahifaga kirgan odam admin panel,
// recharts, jspdf va docx kodini ham yuklab olardi.
import Index from "./pages/Index.tsx";
const CheckPage = lazy(() => import("./pages/CheckPage.tsx"));
const ResultsPage = lazy(() => import("./pages/ResultsPage.tsx"));
const LoginPage = lazy(() => import("./pages/LoginPage.tsx"));
const HistoryPage = lazy(() => import("./pages/HistoryPage.tsx"));
const AdminPage = lazy(() => import("./pages/AdminPage.tsx"));
const VerifyPage = lazy(() => import("./pages/VerifyPage.tsx"));
const OrganizationPage = lazy(() => import("./pages/OrganizationPage.tsx"));
const InvitePage = lazy(() => import("./pages/InvitePage.tsx"));
const UstozPage = lazy(() => import("./pages/UstozPage.tsx"));
const CommercialOfferPage = lazy(() => import("./pages/CommercialOfferPage.tsx"));
const UniversityPage = lazy(() => import("./pages/UniversityPage.tsx"));
const TeacherPage = lazy(() => import("./pages/TeacherPage.tsx"));
const AssignmentSubmitPage = lazy(() => import("./pages/AssignmentSubmitPage.tsx"));
const PrivacyPage = lazy(() => import("./pages/PrivacyPage.tsx"));
const OfertaPage = lazy(() => import("./pages/OfertaPage.tsx"));
const AboutPage = lazy(() => import("./pages/AboutPage.tsx"));
const NotFound = lazy(() => import("./pages/NotFound.tsx"));

const App = () => (
  <ErrorBoundary>
  <HelmetProvider>
   <I18nProvider>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <TelegramProvider>
          <AuthProvider>
            <Suspense fallback={<div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">Yuklanmoqda…</div>}>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/check" element={<CheckPage />} />
              <Route path="/results" element={<ResultsPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/history" element={<HistoryPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/verify/:reportId" element={<VerifyPage />} />
              <Route path="/organization" element={<OrganizationPage />} />
              {/* Obro' tozalash: humanizer va professional xizmatlar olib tashlandi.
                  Eski havolalar tekshiruvga yo'naltiriladi. */}
              <Route path="/humanize" element={<Navigate to="/check" replace />} />
              <Route path="/professional" element={<Navigate to="/check" replace />} />
              <Route path="/university" element={<UniversityPage />} />
              <Route path="/kabinet" element={<TeacherPage />} />
              <Route path="/t/:code" element={<AssignmentSubmitPage />} />
              <Route path="/topshiriq/:code" element={<AssignmentSubmitPage />} />
              <Route path="/invite" element={<InvitePage />} />
              <Route path="/ustoz" element={<UstozPage />} />
              <Route path="/tijorat-taklifi" element={<CommercialOfferPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/oferta" element={<OfertaPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
            </Suspense>
          </AuthProvider>
        </TelegramProvider>
      </BrowserRouter>
    </TooltipProvider>
   </I18nProvider>
  </HelmetProvider>
  </ErrorBoundary>
);

export default App;
