import { create } from 'zustand';

type ThemeMode = 'dark' | 'light';

interface ThemeState {
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
}

const getSavedTheme = (): ThemeMode => {
  if (typeof window !== 'undefined' && window.localStorage) {
    const saved = localStorage.getItem('aeropredict_theme');
    if (saved === 'light' || saved === 'dark') return saved;
  }
  return 'dark'; // Default dark mode
};

export const useThemeStore = create<ThemeState>((set) => ({
  theme: getSavedTheme(),

  toggleTheme: () => set((state) => {
    const nextTheme: ThemeMode = state.theme === 'dark' ? 'light' : 'dark';
    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      if (nextTheme === 'dark') {
        root.classList.add('dark');
        root.classList.remove('light');
      } else {
        root.classList.remove('dark');
        root.classList.add('light');
      }
      localStorage.setItem('aeropredict_theme', nextTheme);
    }
    return { theme: nextTheme };
  }),

  setTheme: (newTheme: ThemeMode) => set(() => {
    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      if (newTheme === 'dark') {
        root.classList.add('dark');
        root.classList.remove('light');
      } else {
        root.classList.remove('dark');
        root.classList.add('light');
      }
      localStorage.setItem('aeropredict_theme', newTheme);
    }
    return { theme: newTheme };
  })
}));
