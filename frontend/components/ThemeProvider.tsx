'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, Settings } from '@/lib/api';

interface ThemeContextValue {
  settings: Settings | null;
  loading: boolean;
  refresh: () => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue>({
  settings: null,
  loading: true,
  refresh: async () => {},
});

function applyCssVariables(settings: Settings) {
  const root = document.documentElement;
  root.style.setProperty('--g1-primary', settings.primaryColor);
  root.style.setProperty('--g1-primary-deep', settings.primaryDeepColor);
  root.style.setProperty('--g1-primary-container', settings.primaryContainerColor);
  root.style.setProperty('--g1-surface-low', settings.surfaceLowColor);
  root.style.setProperty('--g1-surface-container', settings.surfaceContainerColor);
  root.style.setProperty('--g1-danger', settings.dangerColor);
  root.style.setProperty('--g1-ink', settings.inkColor);
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const data = await api.get<Settings>('/settings');
      setSettings(data);
      applyCssVariables(data);
    } catch {
      // Keep the built-in defaults from globals.css if the API is down.
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <ThemeContext.Provider value={{ settings, loading, refresh }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
