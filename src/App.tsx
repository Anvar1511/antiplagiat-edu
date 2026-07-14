import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { TelegramProvider } from "@/contexts/TelegramContext";
import { I18nProvider } from "@/i18n/I18nProvider";
import Index from "./pages/Index.tsx";
import CheckPage from "./pages/CheckPage.tsx";
import ResultsPage from "./pages/ResultsPage.tsx";
import LoginPage from "./pages/LoginPage.tsx";
import HistoryPage from "./pages/HistoryPage.tsx";
import AdminPage from "./pages/AdminPage.tsx";
import VerifyPage from "./pages/VerifyPage.tsx";
import OrganizationPage from "./pages/OrganizationPage.tsx";
import InvitePage from "./pages/InvitePage.tsx";
import UstozPage from "./pages/UstozPage.tsx";
import CommercialOfferPage from "./pages/CommercialOfferPage.tsx";
import UniversityPage from "./pages/UniversityPage.tsx";
import TeacherPage from "./pages/TeacherPage.tsx";
import AssignmentSubmitPage from "./pages/AssignmentSubmitPage.tsx";
import PrivacyPage from "./pages/PrivacyPage.tsx";
import OfertaPage from "./pages/OfertaPage.tsx";
import AboutPage from "./pages/AboutPage.tsx";
import NotFound from "./pages/NotFound.tsx";

const queryClient = new QueryClient();

const App = () => (
  <HelmetProvider>
   <I18nProvider>
   <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <TelegramProvider>
          <AuthProvider>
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
          </AuthProvider>
        </TelegramProvider>
      </BrowserRouter>
    </TooltipProvider>
   </QueryClientProvider>
   </I18nProvider>
  </HelmetProvider>
);

export default App;
