import { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';

type ResolvedTheme = 'light' | 'dark';

const STORAGE_KEY = 'pingme.theme';
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

const subscribeToSystem = (listener: () => void) => {
  darkQuery.addEventListener('change', listener);
  return () => darkQuery.removeEventListener('change', listener);
};

const readStored = (): ResolvedTheme | null => {
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored === 'light' || stored === 'dark' ? stored : null;
};

const ThemeContext = createContext<{ theme: ResolvedTheme; toggleTheme: () => void } | null>(null);

const ThemeProvider = ({ children }: { children: ReactNode }) => {
  // Follows the system until the user picks one.
  const [chosen, setChosen] = useState(readStored);
  const systemDark = useSyncExternalStore(subscribeToSystem, () => darkQuery.matches);
  const theme = chosen ?? (systemDark ? 'dark' : 'light');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem(STORAGE_KEY, next);
    setChosen(next);
  };

  return <ThemeContext value={{ theme, toggleTheme }}>{children}</ThemeContext>;
};

const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme needs ThemeProvider');
  return context;
};

export { ThemeProvider, useTheme };
