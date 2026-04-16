import { createContext, useContext, useEffect, useState, ReactNode } from "react";

interface TelegramUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
}

interface TelegramContextType {
  isTWA: boolean;
  tgUser: TelegramUser | null;
  ready: () => void;
  close: () => void;
  expand: () => void;
  showBackButton: (show: boolean) => void;
  mainButton: {
    show: (text: string, onClick: () => void) => void;
    hide: () => void;
  };
}

const TelegramContext = createContext<TelegramContextType>({
  isTWA: false,
  tgUser: null,
  ready: () => {},
  close: () => {},
  expand: () => {},
  showBackButton: () => {},
  mainButton: { show: () => {}, hide: () => {} },
});

export const useTelegram = () => useContext(TelegramContext);

export const TelegramProvider = ({ children }: { children: ReactNode }) => {
  const [isTWA, setIsTWA] = useState(false);
  const [tgUser, setTgUser] = useState<TelegramUser | null>(null);

  useEffect(() => {
    const tg = (window as any).Telegram?.WebApp;
    if (tg && tg.initData) {
      setIsTWA(true);
      tg.ready();
      tg.expand();

      // Apply Telegram theme
      document.documentElement.style.setProperty('--tg-theme-bg', tg.themeParams?.bg_color || '#ffffff');
      document.documentElement.style.setProperty('--tg-theme-text', tg.themeParams?.text_color || '#000000');

      if (tg.initDataUnsafe?.user) {
        setTgUser(tg.initDataUnsafe.user);
      }
    }
  }, []);

  const ready = () => (window as any).Telegram?.WebApp?.ready();
  const close = () => (window as any).Telegram?.WebApp?.close();
  const expand = () => (window as any).Telegram?.WebApp?.expand();

  const showBackButton = (show: boolean) => {
    const tg = (window as any).Telegram?.WebApp;
    if (tg?.BackButton) {
      show ? tg.BackButton.show() : tg.BackButton.hide();
    }
  };

  const mainButton = {
    show: (text: string, onClick: () => void) => {
      const tg = (window as any).Telegram?.WebApp;
      if (tg?.MainButton) {
        tg.MainButton.text = text;
        tg.MainButton.onClick(onClick);
        tg.MainButton.show();
      }
    },
    hide: () => {
      const tg = (window as any).Telegram?.WebApp;
      if (tg?.MainButton) {
        tg.MainButton.hide();
      }
    },
  };

  return (
    <TelegramContext.Provider value={{ isTWA, tgUser, ready, close, expand, showBackButton, mainButton }}>
      {children}
    </TelegramContext.Provider>
  );
};
