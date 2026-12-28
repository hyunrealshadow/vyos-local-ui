import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type ThemeMode = 'system' | 'light' | 'dark';
export type Theme = 'light' | 'dark';

interface ThemeContextValue {
  mode: ThemeMode;
  theme: Theme;
  autoDarkEnabled: boolean;
  autoDarkTime: string;
  setMode: (mode: ThemeMode) => void;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  setAutoDark: (enabled: boolean, time: string) => void;
}

const STORAGE_KEY = 'vyos-ui-theme';
const AUTO_STORAGE_KEY = 'vyos-ui-theme-auto';

const ThemeContext = createContext<ThemeContextValue | null>(null);

function getInitialMode(): ThemeMode {
  if (typeof window === 'undefined') return 'system';
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (saved === 'light' || saved === 'dark' || saved === 'system') {
    return saved;
  }
  return 'system';
}

function getInitialAutoDark(): { enabled: boolean; time: string } {
  if (typeof window === 'undefined') return { enabled: false, time: '20:00' };
  try {
    const raw = window.localStorage.getItem(AUTO_STORAGE_KEY);
    if (!raw) return { enabled: false, time: '20:00' };
    const parsed = JSON.parse(raw) as { enabled?: boolean; time?: string };
    return {
      enabled: Boolean(parsed.enabled),
      time: typeof parsed.time === 'string' && /^\d{2}:\d{2}$/.test(parsed.time)
        ? parsed.time
        : '20:00',
    };
  } catch {
    return { enabled: false, time: '20:00' };
  }
}

function isAfterAutoDarkTime(timeStr: string): boolean {
  const [hStr, mStr] = timeStr.split(':');
  const targetMinutes = Number(hStr) * 60 + Number(mStr);
  if (!Number.isFinite(targetMinutes)) return false;
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  return currentMinutes >= targetMinutes || currentMinutes < 6 * 60;
}

function getSystemTheme(): Theme {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(getInitialMode);
  const [systemTheme, setSystemTheme] = useState<Theme>(getSystemTheme);
  const [autoDark, setAutoDarkState] = useState(getInitialAutoDark);
  const [autoDarkActive, setAutoDarkActive] = useState(() =>
    autoDark.enabled ? isAfterAutoDarkTime(autoDark.time) : false,
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemTheme(e.matches ? 'dark' : 'light');
    setSystemTheme(mq.matches ? 'dark' : 'light');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (mode !== 'light' || !autoDark.enabled) {
      setAutoDarkActive(false);
      return;
    }
    const update = () => setAutoDarkActive(isAfterAutoDarkTime(autoDark.time));
    update();
    const id = window.setInterval(update, 60_000);
    return () => window.clearInterval(id);
  }, [mode, autoDark.enabled, autoDark.time]);

  const theme: Theme =
    mode === 'dark'
      ? 'dark'
      : mode === 'system'
        ? systemTheme
        : autoDark.enabled && autoDarkActive
          ? 'dark'
          : 'light';

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.style.colorScheme = theme;
    window.localStorage.setItem(STORAGE_KEY, mode);
  }, [mode, theme]);

  useEffect(() => {
    window.localStorage.setItem(AUTO_STORAGE_KEY, JSON.stringify(autoDark));
  }, [autoDark]);

  const setMode = (next: ThemeMode) => setModeState(next);
  const toggleTheme = () => setModeState(theme === 'light' ? 'dark' : 'light');
  const setAutoDark = (enabled: boolean, time: string) => {
    setAutoDarkState({ enabled, time });
  };

  return (
    <ThemeContext.Provider
      value={{
        mode,
        theme,
        autoDarkEnabled: autoDark.enabled,
        autoDarkTime: autoDark.time,
        setMode,
        setTheme: setMode,
        toggleTheme,
        setAutoDark,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
