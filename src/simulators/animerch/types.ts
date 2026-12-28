import type { CSSProperties } from 'react';

export type AnimerchTheme = 'studio' | 'noir' | 'sakura';

export type AnimerchPage =
  | 'home'
  | 'catalog'
  | 'login'
  | 'signup'
  | 'admin-portal'
  | 'admin'
  | 'support'
  | 'profile'
  | 'story'
  | 'shipping'
  | 'terms';

export type Category =
  | 'ANIME T-SHIRT'
  | 'HOODIES'
  | 'TOYS'
  | 'ACCESSORIES'
  | 'RINGS'
  | 'MUGS'
  | 'KEYCHAINS'
  | 'SHOES'
  | 'MOUSE PADS';

export const CATEGORIES: Category[] = [
  'ANIME T-SHIRT',
  'HOODIES',
  'TOYS',
  'ACCESSORIES',
  'RINGS',
  'MUGS',
  'KEYCHAINS',
  'SHOES',
  'MOUSE PADS',
];

export type CatalogFilter =
  | { kind: 'all'; title: string; eyebrow: string }
  | { kind: 'category'; category: Category; title: string; eyebrow: string }
  | { kind: 'categories'; categories: Category[]; title: string; eyebrow: string }
  | { kind: 'best-sellers'; title: string; eyebrow: string }
  | { kind: 'premium'; title: string; eyebrow: string }
  | { kind: 'search'; query: string; title: string; eyebrow: string };

export type ProductArtVariant =
  | 'tee'
  | 'hoodie'
  | 'mecha'
  | 'kitsune'
  | 'bag'
  | 'cap'
  | 'ring'
  | 'mug'
  | 'thermal'
  | 'keychain'
  | 'shoe'
  | 'deskmat'
  | 'controlpad';

export interface ProductColorway {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  name: string;
  category: Category;
  price: number; // INR
  baseScore: number; // 0.72..0.96
  tags: string[];
  sizes: string[];
  colorways: ProductColorway[];
  stock: number;
  isBestSeller: boolean;
  isPremium: boolean;
  isNewArrival: boolean;
  rating: number;
  description: string;
  artVariant: ProductArtVariant;
}

export interface CartItem {
  key: string; // `${productId}|${colorHex}|${size}`
  productId: string;
  colorName: string;
  colorHex: string;
  size: string;
  quantity: number;
}

export interface DemoUser {
  name: string;
  email: string;
  role: 'customer' | 'admin';
  provider: 'email' | 'google';
}

export interface DemoOrder {
  id: string;
  date: string;
  itemsSummary: string;
  total: number;
  status: 'Confirmed' | 'Shipped' | 'Delivered';
}

export interface SupportTicket {
  id: string;
  topic: string;
  intent: string;
  confidence: number;
  reply: string;
  timestamp: string;
}

export const THEME_LABELS: Record<AnimerchTheme, string> = {
  studio: 'Studio White',
  noir: 'Noir Dark',
  sakura: 'Sakura Paper',
};

export const THEME_ORDER: AnimerchTheme[] = ['studio', 'noir', 'sakura'];

export function getThemeCssVars(theme: AnimerchTheme): CSSProperties {
  if (theme === 'noir') {
    return {
      '--am-bg': '#0D0D0F',
      '--am-subtle': '#17171B',
      '--am-card': '#141418',
      '--am-border': '#27272E',
      '--am-nav': '#000000',
      '--am-nav-text': '#FFFFFF',
      '--am-text': '#F5F5F5',
      '--am-muted': '#9CA3AF',
      '--am-btn-bg': '#FFFFFF',
      '--am-btn-text': '#0A0A0A',
      '--am-accent': '#FFFFFF',
    } as CSSProperties;
  }
  if (theme === 'sakura') {
    return {
      '--am-bg': '#FAF7F2',
      '--am-subtle': '#F1ECE4',
      '--am-card': '#FFFFFF',
      '--am-border': '#E4DDD2',
      '--am-nav': '#141414',
      '--am-nav-text': '#FFFFFF',
      '--am-text': '#141414',
      '--am-muted': '#6B655E',
      '--am-btn-bg': '#141414',
      '--am-btn-text': '#FFFFFF',
      '--am-accent': '#E11D48',
    } as CSSProperties;
  }
  return {
    '--am-bg': '#FFFFFF',
    '--am-subtle': '#F6F6F7',
    '--am-card': '#FFFFFF',
    '--am-border': '#E5E7EB',
    '--am-nav': '#000000',
    '--am-nav-text': '#FFFFFF',
    '--am-text': '#0A0A0A',
    '--am-muted': '#6B7280',
    '--am-btn-bg': '#0A0A0A',
    '--am-btn-text': '#FFFFFF',
    '--am-accent': '#0A0A0A',
  } as CSSProperties;
}

export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}
