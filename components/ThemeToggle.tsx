'use client';

import { Moon, Sun } from 'lucide-react';

function toggleTheme() {
  const root = document.documentElement;
  const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  root.dataset.theme = theme;
  try {
    localStorage.setItem('school-theme', theme);
  } catch {
    // Saqlash cheklangan bo‘lsa, tanlov joriy sahifada amal qiladi.
  }
}

export default function ThemeToggle() {
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Kunduzgi va tungi rejimni almashtirish"
      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-ink/20 hover:bg-slate-100"
    >
      <Moon className="theme-to-dark" size={18} aria-hidden="true" />
      <Sun className="theme-to-light text-amber-500" size={18} aria-hidden="true" />
    </button>
  );
}
