/**
 * Local UI state store (Zustand).
 * Security invariant: NEVER store access tokens, refresh tokens, or session secrets in localStorage.
 */
import { create } from "zustand";

export type ThemeMode = "light" | "dark";

interface UiState {
  theme: ThemeMode;
  sidebarOpen: boolean;
  dateWindowDays: number;
  selectedCurrency: string;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  setDateWindowDays: (days: number) => void;
  setSelectedCurrency: (currency: string) => void;
}

function getInitialTheme(): ThemeMode {
  if (typeof window === "undefined") return "light";
  const stored = window.localStorage.getItem("finguard_ui_theme");
  return stored === "dark" ? "dark" : "light";
}

function applyThemeClass(theme: ThemeMode) {
  if (typeof document !== "undefined") {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }
}

const initialTheme = getInitialTheme();
applyThemeClass(initialTheme);

export const useUiStore = create<UiState>((set) => ({
  theme: initialTheme,
  sidebarOpen: true,
  dateWindowDays: 30,
  selectedCurrency: "",
  toggleTheme: () =>
    set((state) => {
      const next: ThemeMode = state.theme === "dark" ? "light" : "dark";
      applyThemeClass(next);
      if (typeof window !== "undefined") {
        window.localStorage.setItem("finguard_ui_theme", next);
      }
      return { theme: next };
    }),
  setTheme: (theme) => {
    applyThemeClass(theme);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("finguard_ui_theme", theme);
    }
    set({ theme });
  },
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setDateWindowDays: (days) => set({ dateWindowDays: days }),
  setSelectedCurrency: (currency) => set({ selectedCurrency: currency }),
}));
