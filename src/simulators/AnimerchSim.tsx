import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSimActive } from '../hooks/useSimActive';
import type { SimulatorProps } from './index';
import {
  INITIAL_PRODUCTS,
  SEEDED_ORDERS,
  computeLrsScore,
} from './animerch/catalog';
import { AnimerchFooter, AnimerchHeader } from './animerch/Layout';
import {
  AdminDashboardView,
  AdminPortalView,
  LoginView,
  ProfileView,
  SignUpView,
  StaticEditorialView,
  SupportView,
} from './animerch/AccountViews';
import {
  CartDrawer,
  CatalogView,
  HomeView,
  ProductDetailModal,
} from './animerch/StoreViews';
import {
  THEME_LABELS,
  THEME_ORDER,
  getThemeCssVars,
  type AnimerchPage,
  type AnimerchTheme,
  type CartItem,
  type CatalogFilter,
  type Category,
  type DemoOrder,
  type DemoUser,
  type Product,
  type SupportTicket,
} from './animerch/types';

export default function AnimerchSim({ isActive }: SimulatorProps) {
  const simActive = useSimActive(isActive);
  const scrollRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<number | null>(null);
  const aiTimersRef = useRef<number[]>([]);

  const [theme, setTheme] = useState<AnimerchTheme>('studio');
  const [page, setPage] = useState<AnimerchPage>('home');
  const [catalogFilter, setCatalogFilter] = useState<CatalogFilter>({
    kind: 'all',
    title: 'ALL MERCH',
    eyebrow: 'FULL DROP',
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<'lrs' | 'price-asc' | 'price-desc'>('lrs');
  const [showNotice, setShowNotice] = useState(true);

  const [products, setProducts] = useState<Product[]>(() =>
    INITIAL_PRODUCTS.map((p) => ({ ...p })),
  );
  const [catAffinity, setCatAffinity] = useState<Partial<Record<Category, number>>>({});
  const [tagAffinity, setTagAffinity] = useState<Record<string, number>>({});

  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [lastOrderId, setLastOrderId] = useState<string | null>(null);

  const [user, setUser] = useState<DemoUser | null>(null);
  const [orders, setOrders] = useState<DemoOrder[]>(SEEDED_ORDERS);
  const [totalRevenue, setTotalRevenue] = useState(184650);
  const [totalOrders, setTotalOrders] = useState(142);

  const [pipelineStage, setPipelineStage] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [ticket, setTicket] = useState<SupportTicket | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const clearAiTimers = useCallback(() => {
    aiTimersRef.current.forEach((id) => window.clearTimeout(id));
    aiTimersRef.current = [];
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2200);
  }, []);

  // Clear timers cleanly on !simActive or unmount
  useEffect(() => {
    if (!simActive) {
      clearAiTimers();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
      setToast(null);
    }
  }, [simActive, clearAiTimers]);

  useEffect(() => {
    return () => {
      clearAiTimers();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [clearAiTimers]);

  // Navigate & scroll inner viewport cleanly to top
  const navigateTo = useCallback((nextPage: AnimerchPage) => {
    setPage(nextPage);
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const boostAffinity = useCallback((product: Product) => {
    setCatAffinity((prev) => ({
      ...prev,
      [product.category]: (prev[product.category] ?? 0) + 1,
    }));
    setTagAffinity((prev) => {
      const next = { ...prev };
      product.tags.forEach((t) => {
        next[t] = (next[t] ?? 0) + 1;
      });
      return next;
    });
  }, []);

  const rankedAll = useMemo(() => {
    return products
      .map((product) => ({
        product,
        score: computeLrsScore(product, catAffinity, tagAffinity),
      }))
      .sort((a, b) => b.score - a.score);
  }, [products, catAffinity, tagAffinity]);

  const newArrivals = useMemo(
    () => products.filter((p) => p.isNewArrival).slice(0, 4),
    [products],
  );

  const catalogItems = useMemo(() => {
    let base = rankedAll;
    if (catalogFilter.kind === 'category') {
      base = base.filter((e) => e.product.category === catalogFilter.category);
    } else if (catalogFilter.kind === 'categories') {
      base = base.filter((e) => catalogFilter.categories.includes(e.product.category));
    } else if (catalogFilter.kind === 'best-sellers') {
      base = base.filter((e) => e.product.isBestSeller);
    } else if (catalogFilter.kind === 'premium') {
      base = base.filter((e) => e.product.isPremium);
    } else if (catalogFilter.kind === 'search') {
      const q = catalogFilter.query.trim().toLowerCase();
      if (q) {
        base = base.filter(
          (e) =>
            e.product.name.toLowerCase().includes(q) ||
            e.product.category.toLowerCase().includes(q) ||
            e.product.tags.some((t) => t.toLowerCase().includes(q)),
        );
      }
    }

    if (sortMode === 'price-asc') {
      return [...base].sort((a, b) => a.product.price - b.product.price);
    }
    if (sortMode === 'price-desc') {
      return [...base].sort((a, b) => b.product.price - a.product.price);
    }
    return base;
  }, [rankedAll, catalogFilter, sortMode]);

  const hasAffinity =
    Object.keys(catAffinity).length > 0 || Object.keys(tagAffinity).length > 0;

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) ?? null,
    [products, selectedProductId],
  );

  const cartCount = useMemo(
    () => cart.reduce((sum, i) => sum + i.quantity, 0),
    [cart],
  );

  const handleAddToCart = useCallback(
    (product: Product, colorName: string, colorHex: string, size: string) => {
      if (product.stock <= 0) {
        showToast('Out of stock');
        return;
      }
      const key = `${product.id}|${colorHex}|${size}`;
      setLastOrderId(null);
      setCart((prev) => {
        const existing = prev.find((i) => i.key === key);
        if (existing) {
          if (existing.quantity >= product.stock) return prev;
          return prev.map((i) =>
            i.key === key ? { ...i, quantity: i.quantity + 1 } : i,
          );
        }
        return [
          ...prev,
          { key, productId: product.id, colorName, colorHex, size, quantity: 1 },
        ];
      });
      boostAffinity(product);
      showToast(`Added ${product.name}`);
    },
    [boostAffinity, showToast],
  );

  const handleQuickAdd = useCallback(
    (product: Product) => {
      const cw = product.colorways[0];
      const sz = product.sizes[0] ?? 'One Size';
      handleAddToCart(product, cw.name, cw.hex, sz);
    },
    [handleAddToCart],
  );

  const handleCheckout = useCallback(() => {
    if (cart.length === 0) return;
    const subtotal = cart.reduce((sum, item) => {
      const prod = products.find((p) => p.id === item.productId);
      return sum + (prod ? prod.price * item.quantity : 0);
    }, 0);
    const summary = cart
      .map((item) => {
        const prod = products.find((p) => p.id === item.productId);
        return prod ? `${prod.name} (${item.size}) ×${item.quantity}` : '';
      })
      .filter(Boolean)
      .join(' · ');
    const orderId = `ANM-${2042 + orders.length}`;

    // Decrement product stock
    setProducts((prev) =>
      prev.map((p) => {
        const sold = cart
          .filter((c) => c.productId === p.id)
          .reduce((s, c) => s + c.quantity, 0);
        return sold > 0 ? { ...p, stock: Math.max(0, p.stock - sold) } : p;
      }),
    );

    setOrders((prev) => [
      {
        id: orderId,
        date: new Date().toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }),
        itemsSummary: summary,
        total: subtotal,
        status: 'Confirmed',
      },
      ...prev,
    ]);
    setTotalRevenue((r) => r + subtotal);
    setTotalOrders((o) => o + 1);
    setCart([]);
    setLastOrderId(orderId);
    showToast(`Order ${orderId} confirmed`);
  }, [cart, orders.length, products, showToast]);

  const handleSubmitSupport = useCallback(
    (payload: { name: string; email: string; topic: string; orderId: string; message: string }) => {
      clearAiTimers();
      setTicket(null);
      setPipelineStage(1);

      const t1 = window.setTimeout(() => setPipelineStage(2), 550);
      const t2 = window.setTimeout(() => setPipelineStage(3), 1150);
      const t3 = window.setTimeout(() => {
        const intentMap: Record<string, string> = {
          'Order Status': 'order_tracking',
          'Shipping & Delivery': 'shipping_info',
          'Returns & Exchange': 'returns_policy',
          'Sizing Help': 'sizing_guidance',
          'Damaged Item': 'replacement_claim',
        };
        const replyMap: Record<string, string> = {
          'Order Status': `Hi ${payload.name},\n\nThanks for reaching out about ${payload.orderId || 'your order'}. Your package has cleared studio QC and is queued for express courier pickup. You'll receive live tracking updates at ${payload.email} shortly.\n\n— Animerch Support Bot`,
          'Sizing Help': `Hi ${payload.name},\n\nOur tees and hoodies use a relaxed drop-shoulder cut. For an oversized look, stick true to size; size down one for a cleaner boxy fit. Exchanges are free within 14 days!\n\n— Animerch Support Bot`,
          'Returns & Exchange': `Hi ${payload.name},\n\nWe've pre-approved a 14-day return window for ${payload.orderId || 'your order'}. Keep original tags attached and reply with your pickup slot.\n\n— Animerch Support Bot`,
        };
        const reply =
          replyMap[payload.topic] ??
          `Hi ${payload.name},\n\nWe received your ${payload.topic.toLowerCase()} request regarding ${payload.orderId || 'your store account'}. A specialist will confirm the next steps at ${payload.email} within 24 hours.\n\n— Animerch Support Bot`;

        setTicket({
          id: `SUP-${8421 + Math.floor(Math.random() * 90)}`,
          topic: payload.topic,
          intent: intentMap[payload.topic] ?? 'general_support',
          confidence: 94 + Math.floor(Math.random() * 5),
          reply,
          timestamp: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
        });
        setPipelineStage(4);
      }, 1750);

      aiTimersRef.current = [t1, t2, t3];
    },
    [clearAiTimers],
  );

  const handleSelectCategory = (cat: Category) => {
    setCatalogFilter({
      kind: 'category',
      category: cat,
      title: cat,
      eyebrow: 'CATEGORY',
    });
    navigateTo('catalog');
  };

  const handleSearchChange = (q: string) => {
    setSearchQuery(q);
    if (q.trim()) {
      setCatalogFilter({
        kind: 'search',
        query: q,
        title: `SEARCH: "${q.trim().toUpperCase()}"`,
        eyebrow: 'RESULTS',
      });
      if (page !== 'catalog') {
        navigateTo('catalog');
      }
    }
  };

  const handleCycleTheme = () => {
    const next = THEME_ORDER[(THEME_ORDER.indexOf(theme) + 1) % THEME_ORDER.length];
    setTheme(next);
    showToast(`Theme: ${THEME_LABELS[next]}`);
  };

  return (
    <div
      style={{
        ...getThemeCssVars(theme),
        backgroundColor: 'var(--am-bg)',
        color: 'var(--am-text)',
      }}
      className="relative flex h-[540px] min-h-0 min-w-0 flex-1 flex-col overflow-hidden lg:h-full"
    >
      {/* Single inner scrollable storefront pane */}
      <div
        ref={scrollRef}
        className="flex min-h-0 flex-1 flex-col overflow-y-auto"
        data-lenis-prevent
      >
        <AnimerchHeader
          activePage={page}
          searchQuery={searchQuery}
          theme={theme}
          cartCount={cartCount}
          user={user}
          onNavigateHome={() => {
            setSearchQuery('');
            navigateTo('home');
          }}
          onSelectCategory={handleSelectCategory}
          onSelectBestSellers={() => {
            setCatalogFilter({
              kind: 'best-sellers',
              title: 'BEST SELLERS',
              eyebrow: 'TOP RATED',
            });
            navigateTo('catalog');
          }}
          onSelectPremium={() => {
            setCatalogFilter({
              kind: 'premium',
              title: 'PREMIUM',
              eyebrow: 'ARCHIVE EDITION',
            });
            navigateTo('catalog');
          }}
          onSelectSupport={() => navigateTo('support')}
          onSearchChange={handleSearchChange}
          onSearchSubmit={(q) => {
            setCatalogFilter({
              kind: 'search',
              query: q,
              title: q.trim() ? `SEARCH: "${q.trim().toUpperCase()}"` : 'ALL MERCH',
              eyebrow: q.trim() ? 'RESULTS' : 'FULL DROP',
            });
            navigateTo('catalog');
          }}
          onCycleTheme={handleCycleTheme}
          onOpenCart={() => setCartOpen(true)}
          onOpenLogin={() => navigateTo('login')}
          onOpenProfile={() => navigateTo('profile')}
          onOpenAdmin={() => navigateTo('admin')}
          onLogout={() => {
            setUser(null);
            showToast('Signed out');
            navigateTo('home');
          }}
        />

        <main className="flex-1">
          {page === 'home' && (
            <HomeView
              recommended={rankedAll}
              newArrivals={newArrivals}
              hasAffinity={hasAffinity}
              onResetRanking={() => {
                setCatAffinity({});
                setTagAffinity({});
                showToast('LRS ranking reset');
              }}
              onOpenProduct={(p) => {
                boostAffinity(p);
                setSelectedProductId(p.id);
              }}
              onQuickAdd={handleQuickAdd}
              showNotice={showNotice}
              onDismissNotice={() => setShowNotice(false)}
            />
          )}

          {page === 'catalog' && (
            <CatalogView
              filter={catalogFilter}
              items={catalogItems}
              sortMode={sortMode}
              onSortChange={setSortMode}
              onSelectCategory={(cat) => {
                if (cat === 'ALL') {
                  setCatalogFilter({ kind: 'all', title: 'ALL MERCH', eyebrow: 'FULL DROP' });
                } else {
                  handleSelectCategory(cat);
                }
              }}
              onClearSearch={() => {
                setSearchQuery('');
                setCatalogFilter({ kind: 'all', title: 'ALL MERCH', eyebrow: 'FULL DROP' });
              }}
              onOpenProduct={(p) => {
                boostAffinity(p);
                setSelectedProductId(p.id);
              }}
              onQuickAdd={handleQuickAdd}
            />
          )}

          {page === 'login' && (
            <LoginView
              onLoginEmail={(email) => {
                const isAdmin = email.toLowerCase() === 'admin@animerch.com';
                setUser({
                  name: isAdmin ? 'Store Admin' : email.split('@')[0],
                  email,
                  role: isAdmin ? 'admin' : 'customer',
                  provider: 'email',
                });
                showToast(isAdmin ? 'Welcome back, Admin' : 'Signed in');
                navigateTo(isAdmin ? 'admin' : 'home');
              }}
              onGoogleLogin={() => {
                setUser({
                  name: 'Abhishek · Google Demo',
                  email: 'abhishek.demo@gmail.com',
                  role: 'customer',
                  provider: 'google',
                });
                showToast('Signed in with Google (demo)');
                navigateTo('home');
              }}
              onNavigate={navigateTo}
            />
          )}

          {page === 'signup' && (
            <SignUpView
              onSignUp={(name, email) => {
                setUser({ name, email, role: 'customer', provider: 'email' });
                showToast(`Welcome, ${name}`);
                navigateTo('home');
              }}
              onNavigate={navigateTo}
            />
          )}

          {page === 'admin-portal' && (
            <AdminPortalView
              onEnterAdmin={() => {
                setUser({
                  name: 'Store Admin',
                  email: 'admin@animerch.com',
                  role: 'admin',
                  provider: 'email',
                });
                showToast('Entered Admin Dashboard');
                navigateTo('admin');
              }}
              onNavigate={navigateTo}
            />
          )}

          {page === 'admin' && (
            <AdminDashboardView
              user={user}
              products={products}
              totalRevenue={totalRevenue}
              totalOrders={totalOrders}
              rankedProducts={rankedAll}
              onUpdateStock={(id, delta) => {
                setProducts((prev) =>
                  prev.map((p) =>
                    p.id === id ? { ...p, stock: Math.max(0, p.stock + delta) } : p,
                  ),
                );
              }}
              onExit={() => navigateTo('home')}
              onGoPortal={() => navigateTo('admin-portal')}
            />
          )}

          {page === 'support' && (
            <SupportView
              pipelineStage={pipelineStage}
              ticket={ticket}
              onSubmit={handleSubmitSupport}
            />
          )}

          {page === 'profile' && (
            <ProfileView
              user={user}
              orders={orders}
              onNavigate={navigateTo}
              onLogout={() => {
                setUser(null);
                showToast('Signed out');
                navigateTo('home');
              }}
            />
          )}

          {(page === 'story' || page === 'shipping' || page === 'terms') && (
            <StaticEditorialView page={page} />
          )}
        </main>

        <AnimerchFooter
          onFilterCategories={(cats, title) => {
            setCatalogFilter({
              kind: 'categories',
              categories: cats,
              title,
              eyebrow: 'COLLECTION',
            });
            navigateTo('catalog');
          }}
          onSelectBestSellers={() => {
            setCatalogFilter({
              kind: 'best-sellers',
              title: 'BEST SELLERS',
              eyebrow: 'TOP RATED',
            });
            navigateTo('catalog');
          }}
          onNavigate={navigateTo}
          onOpenCart={() => setCartOpen(true)}
        />
      </div>

      {/* Scoped Product Detail Modal */}
      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          onClose={() => setSelectedProductId(null)}
          onAddToCart={handleAddToCart}
        />
      )}

      {/* Scoped Slide-Over Cart Drawer */}
      <CartDrawer
        open={cartOpen}
        items={cart}
        products={products}
        lastOrderId={lastOrderId}
        onClose={() => setCartOpen(false)}
        onUpdateQty={(key, delta) => {
          setCart((prev) =>
            prev
              .map((item) => {
                if (item.key !== key) return item;
                const prod = products.find((p) => p.id === item.productId);
                const maxQty = prod ? prod.stock : 99;
                const nextQty = Math.min(maxQty, item.quantity + delta);
                return nextQty > 0 ? { ...item, quantity: nextQty } : null;
              })
              .filter((x): x is CartItem => x !== null),
          );
        }}
        onRemove={(key) => setCart((prev) => prev.filter((i) => i.key !== key))}
        onCheckout={handleCheckout}
      />

      {/* Scoped Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none absolute bottom-3 right-3 z-50 rounded-md bg-black px-3 py-1.5 font-mono text-[10px] font-bold text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
