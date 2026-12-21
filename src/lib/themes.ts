import { ThemeType } from '@/types/database';

export interface ThemeStyle {
  label: string;
  badge: string;
  pageBg: string;
  cardBg: string;
  textPrimary: string;
  textSecondary: string;
  accentBg: string;
  accentText: string;
  borderClass: string;
  buttonPrimary: string;
  fontClass: string;
  progressBarBg: string;
  progressBarFill: string;
}

export const THEMES: Record<ThemeType, ThemeStyle> = {
  snoopy_peanuts: {
    label: 'Snoopy & Peanuts',
    badge: '🐾 Modo Tirinha',
    pageBg: 'bg-[#FDF6E3] text-[#1A1A1A]',
    cardBg: 'bg-[#FFFDF7] border-2 border-[#1A1A1A] shadow-[4px_4px_0px_#1A1A1A]',
    textPrimary: 'text-[#1A1A1A]',
    textSecondary: 'text-[#4B4B4B]',
    accentBg: 'bg-[#F2C94C]',
    accentText: 'text-[#1A1A1A]',
    borderClass: 'border-2 border-[#1A1A1A]',
    buttonPrimary: 'bg-[#D93829] hover:bg-[#B82B1E] text-white border-2 border-[#1A1A1A] shadow-[2px_2px_0px_#1A1A1A]',
    fontClass: 'font-comic',
    progressBarBg: 'bg-[#E5DEC9] border-2 border-[#1A1A1A]',
    progressBarFill: 'bg-[#D93829]',
  },
  minimalist: {
    label: 'Minimalista Conforto',
    badge: '🌿 Bem-Estar & Leveza',
    pageBg: 'bg-[#FAFAFA] text-[#1F2937]',
    cardBg: 'bg-white border border-gray-200 shadow-sm',
    textPrimary: 'text-[#111827] text-lg',
    textSecondary: 'text-[#4B5563] text-base',
    accentBg: 'bg-gray-100',
    accentText: 'text-gray-800',
    borderClass: 'border border-gray-200',
    buttonPrimary: 'bg-gray-900 hover:bg-gray-800 text-white text-base py-3 px-5',
    fontClass: 'font-sans leading-relaxed',
    progressBarBg: 'bg-gray-200',
    progressBarFill: 'bg-gray-800',
  },
  black_panther: {
    label: 'Pantera Negra',
    badge: '⚡ Wakanda Forever',
    pageBg: 'bg-[#0F0F13] text-[#F9FAFB]',
    cardBg: 'bg-[#181820] border border-[#7C3AED]/50 shadow-[0_0_15px_rgba(124,58,237,0.18)]',
    textPrimary: 'text-[#F9FAFB]',
    textSecondary: 'text-[#C0C0C0]',
    accentBg: 'bg-[#7C3AED]/20 border border-[#7C3AED]',
    accentText: 'text-[#C4B5FD]',
    borderClass: 'border border-[#7C3AED]/40',
    buttonPrimary: 'bg-[#7C3AED] hover:bg-[#6D28D9] text-white border border-[#C0C0C0]/40',
    fontClass: 'font-sans tracking-wide',
    progressBarBg: 'bg-[#272733]',
    progressBarFill: 'bg-gradient-to-r from-[#7C3AED] to-[#C0C0C0]',
  },
  cherries: {
    label: 'Cerejas Fofas',
    badge: '🍒 Modo Cereja',
    pageBg: 'bg-[#FFF0F3] text-[#4C0519]',
    cardBg: 'bg-white border-2 border-[#FBCFE8] shadow-md rounded-2xl',
    textPrimary: 'text-[#4C0519]',
    textSecondary: 'text-[#9F1239]',
    accentBg: 'bg-[#FBCFE8]',
    accentText: 'text-[#881337]',
    borderClass: 'border-2 border-[#FBCFE8]',
    buttonPrimary: 'bg-[#E11D48] hover:bg-[#BE123C] text-white rounded-xl',
    fontClass: 'font-sans',
    progressBarBg: 'bg-[#FCE7F3]',
    progressBarFill: 'bg-[#E11D48]',
  },
};
