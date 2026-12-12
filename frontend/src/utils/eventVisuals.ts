import { Drama, Mic2, Music2, Sparkles, Trophy, type LucideIcon } from 'lucide-react';

export interface CategoryVisual {
  label: string;
  gradient: string;
  accentColor: string;
  imageUrl: string;
  icon: LucideIcon;
}

const CATEGORY_MAP: Record<string, CategoryVisual> = {
  concert: {
    label: 'Concert',
    gradient: 'linear-gradient(135deg, #4A154B 0%, #9D174D 50%, #FF4D3D 100%)',
    accentColor: '#FF4D3D',
    imageUrl:
      'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1200&q=80',
    icon: Music2,
  },
  conference: {
    label: 'Conference',
    gradient: 'linear-gradient(135deg, #1E1B4B 0%, #6D28D9 55%, #E94057 100%)',
    accentColor: '#A855F7',
    imageUrl:
      'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
    icon: Mic2,
  },
  sports: {
    label: 'Sports',
    gradient: 'linear-gradient(135deg, #0F172A 0%, #B91C1C 55%, #FF4D3D 100%)',
    accentColor: '#F97316',
    imageUrl:
      'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?auto=format&fit=crop&w=1200&q=80',
    icon: Trophy,
  },
  theatre: {
    label: 'Theatre',
    gradient: 'linear-gradient(135deg, #3B0764 0%, #8A2387 50%, #E94057 100%)',
    accentColor: '#E94057',
    imageUrl:
      'https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=1200&q=80',
    icon: Drama,
  },
};

const FALLBACK_VISUAL: CategoryVisual = {
  label: 'Live Event',
  gradient: 'linear-gradient(135deg, #8A2387 0%, #E94057 52%, #FF4D3D 100%)',
  accentColor: '#FF4D3D',
  imageUrl:
    'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80',
  icon: Sparkles,
};

export const getCategoryVisual = (category: string): CategoryVisual => {
  const key = category.trim().toLowerCase();
  return CATEGORY_MAP[key] ?? FALLBACK_VISUAL;
};

export interface CurrencyFormatConfig {
  currency: string;
  locale: string;
  rate: number;
  decimals: number;
}

let activeCurrencyConfig: CurrencyFormatConfig = {
  currency: 'USD',
  locale: 'en-US',
  rate: 1,
  decimals: 0,
};

export const setActiveCurrencyConfig = (config: CurrencyFormatConfig): void => {
  activeCurrencyConfig = config;
};

export const formatPrice = (amount: number): string => {
  const converted = amount * activeCurrencyConfig.rate;
  return new Intl.NumberFormat(activeCurrencyConfig.locale, {
    style: 'currency',
    currency: activeCurrencyConfig.currency,
    maximumFractionDigits: activeCurrencyConfig.decimals,
  }).format(converted);
};

export const formatDate = (isoDate: string): string =>
  new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(isoDate));

export const formatTime = (isoDate: string): string =>
  new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(isoDate));

export const formatDateTime = (isoDate: string): string =>
  `${formatDate(isoDate)} • ${formatTime(isoDate)}`;

export const formatDateBadgeParts = (
  isoDate: string
): { day: string; month: string; year: string } => {
  const date = new Date(isoDate);
  return {
    day: new Intl.DateTimeFormat('en-US', { day: '2-digit' }).format(date),
    month: new Intl.DateTimeFormat('en-US', { month: 'long' }).format(date),
    year: new Intl.DateTimeFormat('en-US', { year: 'numeric' }).format(date),
  };
};

export const isEventPast = (isoDate: string): boolean =>
  new Date(isoDate).getTime() <= Date.now();
