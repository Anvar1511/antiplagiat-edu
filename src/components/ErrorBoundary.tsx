import { Component, type ErrorInfo, type ReactNode } from "react";

// Loyihada umuman error boundary yo'q edi: React'da render paytidagi
// har qanday istisno butun daraxtni uzib tashlaydi va foydalanuvchi
// BO'SH OQ EKRAN ko'radi — ayniqsa pul to'lab tekshiruvdan o'tgandan
// keyin natijalar sahifasida bu og'ir holat.
//
// Bu komponent istisnoni ushlab, tushunarli ekran ko'rsatadi va
// foydalanuvchiga chiqish yo'lini beradi (qayta yuklash / bosh sahifa).

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: "" };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || "" };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Monitoring tizimi ulanganda (masalan Sentry) shu yerdan yuboriladi.
    console.error("UI xatosi (ErrorBoundary):", error, info?.componentStack);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleHome = () => {
    window.location.href = "/";
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-6">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-2xl">
            ⚠️
          </div>
          <h1 className="mb-2 text-xl font-semibold">Sahifada xatolik yuz berdi</h1>
          <p className="mb-1 text-sm text-muted-foreground">
            Kechirasiz, sahifani ko'rsatishda kutilmagan xato chiqdi.
            Ma'lumotlaringiz saqlanib qolgan — tekshiruv natijalari profil
            tarixingizda mavjud.
          </p>
          <p className="mb-6 text-sm text-muted-foreground">
            Извините, произошла непредвиденная ошибка. · Sorry, an unexpected error occurred.
          </p>

          {this.state.message && (
            <pre className="mb-6 max-h-24 overflow-auto rounded-lg bg-muted p-3 text-left text-[11px] text-muted-foreground">
              {this.state.message}
            </pre>
          )}

          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={this.handleReload}
              className="flex-1 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition hover:opacity-90"
            >
              Qayta yuklash
            </button>
            <button
              type="button"
              onClick={this.handleHome}
              className="flex-1 rounded-lg border border-border px-4 py-2.5 text-sm font-medium transition hover:bg-muted"
            >
              Bosh sahifa
            </button>
          </div>

          <p className="mt-5 text-xs text-muted-foreground">
            Muammo takrorlansa:{" "}
            <a
              href="https://t.me/antiplagiat_supportbot"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              @antiplagiat_supportbot
            </a>
          </p>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
