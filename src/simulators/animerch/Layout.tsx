import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  LogOut,
  Palette,
  Search,
  Shield,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import {
  CATEGORIES,
  THEME_LABELS,
  type AnimerchPage,
  type AnimerchTheme,
  type Category,
  type DemoUser,
} from './types';

export interface AnimerchHeaderProps {
  activePage: AnimerchPage;
  searchQuery: string;
  theme: AnimerchTheme;
  cartCount: number;
  user: DemoUser | null;
  onNavigateHome: () => void;
  onSelectCategory: (cat: Category) => void;
  onSelectBestSellers: () => void;
  onSelectPremium: () => void;
  onSelectSupport: () => void;
  onSearchChange: (q: string) => void;
  onSearchSubmit: (q: string) => void;
  onCycleTheme: () => void;
  onOpenCart: () => void;
  onOpenLogin: () => void;
  onOpenProfile: () => void;
  onOpenAdmin: () => void;
  onLogout: () => void;
}

export function AnimerchHeader(props: AnimerchHeaderProps) {
  const [catOpen, setCatOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const catRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!catOpen && !userMenuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (catRef.current && !catRef.current.contains(e.target as Node)) {
        setCatOpen(false);
      }
      if (userRef.current && !userRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCatOpen(false);
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [catOpen, userMenuOpen]);

  return (
    <>
      {/* Huge Centered Brand Wordmark Strip */}
      <div
        className="flex shrink-0 items-center justify-center border-b px-4 py-3.5 sm:py-5"
        style={{
          backgroundColor: 'var(--am-bg)',
          borderColor: 'var(--am-border)',
          color: 'var(--am-text)',
        }}
      >
        <button
          type="button"
          onClick={props.onNavigateHome}
          className="cursor-pointer font-display text-3xl font-black uppercase tracking-[-0.04em] transition-opacity hover:opacity-80 sm:text-4xl lg:text-[42px]"
        >
          ANIMERCH
        </button>
      </div>

      {/* Sticky Full-Width Black Navbar */}
      <nav
        aria-label="Animerch navigation"
        className="sticky top-0 z-20 flex h-11 shrink-0 items-center justify-between gap-2 px-3 sm:h-12 sm:px-5"
        style={{
          backgroundColor: 'var(--am-nav)',
          color: 'var(--am-nav-text)',
        }}
      >
        {/* Left Nav Links */}
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-4">
          <button
            type="button"
            onClick={props.onNavigateHome}
            className={`shrink-0 cursor-pointer whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.06em] transition-opacity hover:opacity-100 sm:text-[11px] ${
              props.activePage === 'home' ? 'opacity-100 underline underline-offset-4' : 'opacity-80'
            }`}
          >
            HOME
          </button>

          {/* Categories Dropdown */}
          <div ref={catRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setCatOpen((o) => !o)}
              aria-expanded={catOpen}
              className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.06em] opacity-85 transition-opacity hover:opacity-100 sm:text-[11px]"
            >
              Categories
              <ChevronDown className={`h-3 w-3 transition-transform ${catOpen ? 'rotate-180' : ''}`} />
            </button>

            {catOpen && (
              <div
                role="menu"
                className="absolute left-0 top-full z-30 mt-2 w-44 rounded-md border border-white/15 bg-black py-1.5 shadow-xl"
              >
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setCatOpen(false);
                      props.onSelectCategory(cat);
                    }}
                    className="block w-full cursor-pointer px-3.5 py-1.5 text-left text-[10.5px] font-semibold uppercase tracking-[0.06em] text-neutral-200 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={props.onSelectBestSellers}
            className="hidden shrink-0 cursor-pointer whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.06em] opacity-80 transition-opacity hover:opacity-100 md:inline sm:text-[11px]"
          >
            BEST SELLERS
          </button>

          <button
            type="button"
            onClick={props.onSelectPremium}
            className="hidden shrink-0 cursor-pointer whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.06em] opacity-80 transition-opacity hover:opacity-100 md:inline sm:text-[11px]"
          >
            PREMIUM
          </button>

          <button
            type="button"
            onClick={props.onSelectSupport}
            className={`hidden shrink-0 cursor-pointer whitespace-nowrap text-[10px] font-semibold uppercase tracking-[0.06em] transition-opacity hover:opacity-100 sm:inline sm:text-[11px] ${
              props.activePage === 'support' ? 'opacity-100 underline underline-offset-4' : 'opacity-80'
            }`}
          >
            SUPPORT
          </button>
        </div>

        {/* Center Search Pill */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            props.onSearchSubmit(props.searchQuery);
          }}
          className="relative flex items-center"
        >
          <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-neutral-400" />
          <input
            type="text"
            value={props.searchQuery}
            onChange={(e) => props.onSearchChange(e.target.value)}
            placeholder="Search merch..."
            aria-label="Search merch"
            className="w-28 rounded-full border border-white/10 bg-[#242424] py-1 pl-7 pr-6 text-[11px] text-white outline-none placeholder:text-neutral-400 focus:border-white/35 sm:w-44 lg:w-56"
          />
          {props.searchQuery && (
            <button
              type="button"
              onClick={() => props.onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2 cursor-pointer text-neutral-400 hover:text-white"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </form>

        {/* Right Actions */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={props.onCycleTheme}
            title={`Theme: ${THEME_LABELS[props.theme]} (click to cycle)`}
            aria-label="Cycle theme"
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-white transition-colors hover:bg-white/15"
          >
            <Palette className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={props.onOpenCart}
            aria-label={`Open cart (${props.cartCount} items)`}
            className="relative inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-white transition-colors hover:bg-white/15"
          >
            <ShoppingBag className="h-4 w-4" />
            {props.cartCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-white px-1 font-mono text-[9px] font-black text-black">
                {props.cartCount}
              </span>
            )}
          </button>

          {props.user ? (
            <div ref={userRef} className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((o) => !o)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white px-3 py-1 text-[10px] font-bold uppercase tracking-[0.06em] text-black transition-colors hover:bg-neutral-200 sm:text-[11px]"
              >
                {props.user.role === 'admin' ? (
                  <Shield className="h-3 w-3" />
                ) : (
                  <User className="h-3 w-3" />
                )}
                <span className="max-w-[68px] truncate">
                  {props.user.role === 'admin' ? 'ADMIN' : props.user.name.split(' ')[0]}
                </span>
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 top-full z-30 mt-2 w-40 rounded-md border border-white/15 bg-black py-1 text-white shadow-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      props.onOpenProfile();
                    }}
                    className="block w-full cursor-pointer px-3 py-1.5 text-left text-[11px] font-medium hover:bg-white/10"
                  >
                    Profile
                  </button>
                  {props.user.role === 'admin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        props.onOpenAdmin();
                      }}
                      className="block w-full cursor-pointer px-3 py-1.5 text-left text-[11px] font-medium hover:bg-white/10"
                    >
                      Admin Dashboard
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      props.onLogout();
                    }}
                    className="flex w-full cursor-pointer items-center gap-1.5 border-t border-white/10 px-3 py-1.5 text-left text-[11px] font-medium text-neutral-300 hover:bg-white/10 hover:text-white"
                  >
                    <LogOut className="h-3 w-3" />
                    Log out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={props.onOpenLogin}
              className="cursor-pointer rounded-full bg-white px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.06em] text-black transition-colors hover:bg-neutral-200 sm:px-4 sm:py-1.5 sm:text-[11px]"
            >
              LOGIN
            </button>
          )}
        </div>
      </nav>
    </>
  );
}

export interface AnimerchFooterProps {
  onFilterCategories: (cats: Category[], title: string) => void;
  onSelectBestSellers: () => void;
  onNavigate: (page: AnimerchPage) => void;
  onOpenCart: () => void;
}

export function AnimerchFooter({
  onFilterCategories,
  onSelectBestSellers,
  onNavigate,
  onOpenCart,
}: AnimerchFooterProps) {
  return (
    <footer
      className="mt-10 border-t px-5 py-8 sm:px-10 sm:py-10"
      style={{
        backgroundColor: 'var(--am-bg)',
        borderColor: 'var(--am-border)',
        color: 'var(--am-text)',
      }}
    >
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 sm:grid-cols-4">
        {/* 1. Brand */}
        <div className="col-span-2 sm:col-span-1">
          <p className="font-display text-lg font-black uppercase tracking-[-0.04em]">
            ANIMERCH
          </p>
          <p
            className="mt-2.5 text-[11.5px] leading-relaxed"
            style={{ color: 'var(--am-muted)' }}
          >
            Premium anime merchandise for the modern fan. Curated collection of apparel, figures, and accessories.
          </p>
        </div>

        {/* 2. SHOP */}
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.08em]">SHOP</p>
          <ul
            className="mt-2.5 flex flex-col gap-1.5 text-[11.5px]"
            style={{ color: 'var(--am-muted)' }}
          >
            <li>
              <button
                type="button"
                onClick={() => onFilterCategories(['ANIME T-SHIRT', 'HOODIES'], 'APPAREL')}
                className="cursor-pointer hover:opacity-75"
              >
                Apparel
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onFilterCategories(['TOYS'], 'FIGURES')}
                className="cursor-pointer hover:opacity-75"
              >
                Figures
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() =>
                  onFilterCategories(['ACCESSORIES', 'RINGS', 'KEYCHAINS'], 'ACCESSORIES')
                }
                className="cursor-pointer hover:opacity-75"
              >
                Accessories
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={onSelectBestSellers}
                className="cursor-pointer hover:opacity-75"
              >
                Best Sellers
              </button>
            </li>
          </ul>
        </div>

        {/* 3. ACCOUNT */}
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.08em]">ACCOUNT</p>
          <ul
            className="mt-2.5 flex flex-col gap-1.5 text-[11.5px]"
            style={{ color: 'var(--am-muted)' }}
          >
            <li>
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="cursor-pointer hover:opacity-75"
              >
                Profile
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={onOpenCart}
                className="cursor-pointer hover:opacity-75"
              >
                Cart
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="cursor-pointer hover:opacity-75"
              >
                Login
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('signup')}
                className="cursor-pointer hover:opacity-75"
              >
                Sign Up
              </button>
            </li>
          </ul>
        </div>

        {/* 4. ABOUT */}
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.08em]">ABOUT</p>
          <ul
            className="mt-2.5 flex flex-col gap-1.5 text-[11.5px]"
            style={{ color: 'var(--am-muted)' }}
          >
            <li>
              <button
                type="button"
                onClick={() => onNavigate('story')}
                className="cursor-pointer hover:opacity-75"
              >
                Our Story
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('support')}
                className="cursor-pointer hover:opacity-75"
              >
                Contact
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('shipping')}
                className="cursor-pointer hover:opacity-75"
              >
                Shipping Policy
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('terms')}
                className="cursor-pointer hover:opacity-75"
              >
                Terms of Service
              </button>
            </li>
          </ul>
        </div>
      </div>

      <div
        className="mx-auto mt-8 max-w-6xl border-t pt-5 text-center text-[10.5px]"
        style={{ borderColor: 'var(--am-border)', color: 'var(--am-muted)' }}
      >
        © 2026 ANIMERCH. All rights reserved.
      </div>
    </footer>
  );
}
