import { useState } from 'react';
import {
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { ProductArt } from './ProductArt';
import {
  CATEGORIES,
  formatInr,
  type CartItem,
  type CatalogFilter,
  type Category,
  type Product,
} from './types';

function SectionHeading({
  eyebrow,
  title,
  right,
}: {
  eyebrow: string;
  title: string;
  right?: React.ReactNode;
}) {
  return (
    <div
      className="flex flex-wrap items-end justify-between gap-2 border-b pb-3"
      style={{ borderColor: 'var(--am-border)' }}
    >
      <div>
        <div
          className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em]"
          style={{ color: 'var(--am-muted)' }}
        >
          <span
            className="inline-block h-[1.5px] w-4"
            style={{ backgroundColor: 'var(--am-muted)' }}
            aria-hidden="true"
          />
          {eyebrow}
        </div>
        <h2 className="mt-1 font-display text-2xl font-black uppercase tracking-[-0.03em] sm:text-3xl lg:text-4xl">
          {title}
        </h2>
      </div>
      {right}
    </div>
  );
}

function ProductCard({
  product,
  lrsScore,
  showLrsBadge,
  onOpen,
  onQuickAdd,
}: {
  product: Product;
  lrsScore?: number;
  showLrsBadge?: boolean;
  onOpen: () => void;
  onQuickAdd: () => void;
}) {
  const defaultColor = product.colorways[0]?.hex ?? '#141418';
  const outOfStock = product.stock <= 0;

  return (
    <div
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpen();
        }
      }}
      className="group flex cursor-pointer flex-col overflow-hidden rounded-lg border transition-all hover:-translate-y-0.5 hover:shadow-md"
      style={{
        backgroundColor: 'var(--am-card)',
        borderColor: 'var(--am-border)',
      }}
    >
      <div className="relative aspect-square overflow-hidden">
        <ProductArt
          variant={product.artVariant}
          colorHex={defaultColor}
          className="h-full w-full transition-transform duration-300 group-hover:scale-105"
        />

        {showLrsBadge && lrsScore !== undefined && (
          <span
            className="absolute left-2 top-2 rounded px-1.5 py-0.5 font-mono text-[9px] font-bold"
            style={{
              backgroundColor: 'var(--am-card)',
              color: 'var(--am-text)',
              border: '1px solid var(--am-border)',
            }}
          >
            LRS {Math.round(lrsScore * 100)}%
          </span>
        )}

        {outOfStock ? (
          <span className="absolute right-2 top-2 rounded bg-red-600 px-1.5 py-0.5 font-mono text-[8.5px] font-bold uppercase text-white">
            Sold out
          </span>
        ) : product.stock <= 4 ? (
          <span className="absolute right-2 top-2 rounded bg-amber-500 px-1.5 py-0.5 font-mono text-[8.5px] font-bold uppercase text-black">
            Low stock
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-1 p-3">
        <p
          className="font-mono text-[9px] font-semibold uppercase tracking-wider"
          style={{ color: 'var(--am-muted)' }}
        >
          {product.category}
        </p>
        <p className="line-clamp-1 text-[12.5px] font-bold leading-snug">
          {product.name}
        </p>

        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <span className="font-mono text-[12px] font-bold">
            {formatInr(product.price)}
          </span>
          <button
            type="button"
            disabled={outOfStock}
            onClick={(e) => {
              e.stopPropagation();
              onQuickAdd();
            }}
            className="cursor-pointer rounded px-2.5 py-1 font-mono text-[10px] font-bold uppercase transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-40"
            style={{
              backgroundColor: 'var(--am-btn-bg)',
              color: 'var(--am-btn-text)',
            }}
          >
            Add
          </button>
        </div>
      </div>
    </div>
  );
}

export function HomeView({
  recommended,
  newArrivals,
  hasAffinity,
  onResetRanking,
  onOpenProduct,
  onQuickAdd,
  onDismissNotice,
  showNotice,
}: {
  recommended: Array<{ product: Product; score: number }>;
  newArrivals: Product[];
  hasAffinity: boolean;
  onResetRanking: () => void;
  onOpenProduct: (p: Product) => void;
  onQuickAdd: (p: Product) => void;
  onDismissNotice: () => void;
  showNotice: boolean;
}) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-9 px-4 pt-5 sm:px-8 sm:pt-7">
      {showNotice && (
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-1.5 font-mono text-[10px]"
          style={{
            backgroundColor: 'var(--am-subtle)',
            borderColor: 'var(--am-border)',
            color: 'var(--am-muted)',
          }}
        >
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3 w-3" style={{ color: 'var(--am-accent)' }} />
            Offline backend demo · Mock catalog &amp; live client-side LRS ranking
          </span>
          <button
            type="button"
            onClick={onDismissNotice}
            className="cursor-pointer font-bold uppercase underline hover:opacity-75"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Section 1: RECOMMENDED (LRS Ranked) */}
      <section>
        <SectionHeading
          eyebrow="FOR YOU · LRS RANKED"
          title="RECOMMENDED"
          right={
            hasAffinity ? (
              <button
                type="button"
                onClick={onResetRanking}
                className="cursor-pointer font-mono text-[10px] font-semibold uppercase underline underline-offset-4 hover:opacity-70"
                style={{ color: 'var(--am-muted)' }}
              >
                Reset ranking
              </button>
            ) : undefined
          }
        />

        <div className="mt-5 grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
          {recommended.slice(0, 4).map(({ product, score }) => (
            <ProductCard
              key={product.id}
              product={product}
              lrsScore={score}
              showLrsBadge
              onOpen={() => onOpenProduct(product)}
              onQuickAdd={() => onQuickAdd(product)}
            />
          ))}
        </div>
      </section>

      {/* Section 2: NEW ARRIVALS */}
      <section>
        <SectionHeading eyebrow="JUST DROPPED" title="NEW ARRIVALS" />
        <div className="mt-5 grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
          {newArrivals.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onOpen={() => onOpenProduct(product)}
              onQuickAdd={() => onQuickAdd(product)}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

export function CatalogView({
  filter,
  items,
  sortMode,
  onSortChange,
  onSelectCategory,
  onClearSearch,
  onOpenProduct,
  onQuickAdd,
}: {
  filter: CatalogFilter;
  items: Array<{ product: Product; score: number }>;
  sortMode: 'lrs' | 'price-asc' | 'price-desc';
  onSortChange: (mode: 'lrs' | 'price-asc' | 'price-desc') => void;
  onSelectCategory: (cat: Category | 'ALL') => void;
  onClearSearch: () => void;
  onOpenProduct: (p: Product) => void;
  onQuickAdd: (p: Product) => void;
}) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 pt-6 sm:px-8 sm:pt-8">
      <SectionHeading
        eyebrow={filter.eyebrow}
        title={filter.title}
        right={
          <div className="flex items-center gap-2.5">
            <span
              className="font-mono text-[10px] font-semibold"
              style={{ color: 'var(--am-muted)' }}
            >
              {items.length} {items.length === 1 ? 'item' : 'items'}
            </span>
            <select
              value={sortMode}
              onChange={(e) => onSortChange(e.target.value as 'lrs' | 'price-asc' | 'price-desc')}
              aria-label="Sort products"
              className="cursor-pointer rounded border px-2 py-1 font-mono text-[10px] font-semibold outline-none"
              style={{
                backgroundColor: 'var(--am-card)',
                borderColor: 'var(--am-border)',
                color: 'var(--am-text)',
              }}
            >
              <option value="lrs">Relevance (LRS)</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        }
      />

      {/* Quick category filter pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => onSelectCategory('ALL')}
          className="shrink-0 cursor-pointer rounded-full border px-3 py-1 font-mono text-[9.5px] font-bold uppercase transition-colors"
          style={
            filter.kind === 'all'
              ? {
                  backgroundColor: 'var(--am-btn-bg)',
                  borderColor: 'var(--am-btn-bg)',
                  color: 'var(--am-btn-text)',
                }
              : {
                  backgroundColor: 'var(--am-card)',
                  borderColor: 'var(--am-border)',
                  color: 'var(--am-muted)',
                }
          }
        >
          ALL
        </button>
        {CATEGORIES.map((cat) => {
          const active = filter.kind === 'category' && filter.category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => onSelectCategory(cat)}
              className="shrink-0 cursor-pointer rounded-full border px-3 py-1 font-mono text-[9.5px] font-bold uppercase transition-colors"
              style={
                active
                  ? {
                      backgroundColor: 'var(--am-btn-bg)',
                      borderColor: 'var(--am-btn-bg)',
                      color: 'var(--am-btn-text)',
                    }
                  : {
                      backgroundColor: 'var(--am-card)',
                      borderColor: 'var(--am-border)',
                      color: 'var(--am-muted)',
                    }
              }
            >
              {cat}
            </button>
          );
        })}
      </div>

      {items.length === 0 ? (
        <div
          className="flex flex-col items-center justify-center rounded-xl border py-14 text-center"
          style={{
            backgroundColor: 'var(--am-subtle)',
            borderColor: 'var(--am-border)',
          }}
        >
          <p className="font-display text-lg font-bold">No matching merch found</p>
          <p className="mt-1 text-xs" style={{ color: 'var(--am-muted)' }}>
            Try another keyword or clear your search filter.
          </p>
          <button
            type="button"
            onClick={onClearSearch}
            className="mt-4 cursor-pointer rounded-full px-5 py-2 text-[11px] font-bold uppercase tracking-wider"
            style={{
              backgroundColor: 'var(--am-btn-bg)',
              color: 'var(--am-btn-text)',
            }}
          >
            Clear search
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
          {items.map(({ product, score }) => (
            <ProductCard
              key={product.id}
              product={product}
              lrsScore={score}
              showLrsBadge={sortMode === 'lrs'}
              onOpen={() => onOpenProduct(product)}
              onQuickAdd={() => onQuickAdd(product)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function ProductDetailModal({
  product,
  onClose,
  onAddToCart,
}: {
  product: Product;
  onClose: () => void;
  onAddToCart: (p: Product, colorName: string, colorHex: string, size: string) => void;
}) {
  const [colorIdx, setColorIdx] = useState(0);
  const [sizeIdx, setSizeIdx] = useState(0);
  const color = product.colorways[colorIdx] ?? product.colorways[0];
  const size = product.sizes[sizeIdx] ?? product.sizes[0];
  const outOfStock = product.stock <= 0;

  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-black/55 p-3 backdrop-blur-[2px] sm:p-5"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={product.name}
        onClick={(e) => e.stopPropagation()}
        className="relative grid max-h-full w-full max-w-[680px] grid-cols-1 overflow-y-auto rounded-xl border shadow-2xl sm:grid-cols-2"
        data-lenis-prevent
        style={{
          backgroundColor: 'var(--am-card)',
          borderColor: 'var(--am-border)',
          color: 'var(--am-text)',
        }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute right-3 top-3 z-10 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border transition-opacity hover:opacity-80"
          style={{
            backgroundColor: 'var(--am-card)',
            borderColor: 'var(--am-border)',
            color: 'var(--am-text)',
          }}
        >
          <X className="h-4 w-4" />
        </button>

        <div className="aspect-square w-full overflow-hidden">
          <ProductArt variant={product.artVariant} colorHex={color.hex} />
        </div>

        <div className="flex flex-col gap-3 p-5">
          <div>
            <p
              className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
              style={{ color: 'var(--am-muted)' }}
            >
              {product.category}
            </p>
            <h3 className="mt-1 font-display text-xl font-black leading-tight">
              {product.name}
            </h3>
            <div className="mt-1.5 flex items-center gap-3">
              <span className="font-mono text-lg font-bold">
                {formatInr(product.price)}
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[11px]" style={{ color: 'var(--am-muted)' }}>
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {product.rating.toFixed(1)}
              </span>
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                  outOfStock
                    ? 'bg-red-600 text-white'
                    : product.stock <= 4
                      ? 'bg-amber-500 text-black'
                      : 'bg-emerald-600/15 text-emerald-700'
                }`}
              >
                {outOfStock
                  ? 'Out of stock'
                  : product.stock <= 4
                    ? `Only ${product.stock} left`
                    : 'In stock'}
              </span>
            </div>
          </div>

          <p className="text-xs leading-relaxed" style={{ color: 'var(--am-muted)' }}>
            {product.description}
          </p>

          {/* Colorway swatches */}
          <div>
            <p className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--am-muted)' }}>
              Colorway: <span style={{ color: 'var(--am-text)' }}>{color.name}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {product.colorways.map((cw, idx) => (
                <button
                  key={cw.name}
                  type="button"
                  onClick={() => setColorIdx(idx)}
                  aria-label={cw.name}
                  className={`h-7 w-7 cursor-pointer rounded-full border-2 transition-transform ${
                    idx === colorIdx ? 'scale-110 ring-2 ring-offset-1' : 'opacity-85 hover:opacity-100'
                  }`}
                  style={{
                    backgroundColor: cw.hex,
                    borderColor: 'var(--am-border)',
                  }}
                />
              ))}
            </div>
          </div>

          {/* Size pills */}
          <div>
            <p className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--am-muted)' }}>
              Size
            </p>
            <div className="flex flex-wrap gap-1.5">
              {product.sizes.map((sz, idx) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSizeIdx(idx)}
                  className="cursor-pointer rounded-md border px-3 py-1.5 font-mono text-[10.5px] font-bold transition-colors"
                  style={
                    idx === sizeIdx
                      ? {
                          backgroundColor: 'var(--am-btn-bg)',
                          borderColor: 'var(--am-btn-bg)',
                          color: 'var(--am-btn-text)',
                        }
                      : {
                          backgroundColor: 'var(--am-card)',
                          borderColor: 'var(--am-border)',
                          color: 'var(--am-text)',
                        }
                  }
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => {
              onAddToCart(product, color.name, color.hex, size);
              onClose();
            }}
            className="mt-auto w-full cursor-pointer rounded-md py-3 font-display text-xs font-bold uppercase tracking-[0.1em] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            style={{
              backgroundColor: 'var(--am-btn-bg)',
              color: 'var(--am-btn-text)',
            }}
          >
            {outOfStock ? 'Out of Stock' : 'ADD TO CART'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function CartDrawer({
  open,
  items,
  products,
  lastOrderId,
  onClose,
  onUpdateQty,
  onRemove,
  onCheckout,
}: {
  open: boolean;
  items: CartItem[];
  products: Product[];
  lastOrderId: string | null;
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemove: (key: string) => void;
  onCheckout: () => void;
}) {
  if (!open) return null;

  const subtotal = items.reduce((sum, item) => {
    const prod = products.find((p) => p.id === item.productId);
    return sum + (prod ? prod.price * item.quantity : 0);
  }, 0);

  return (
    <div className="absolute inset-0 z-40 flex justify-end bg-black/45" onClick={onClose}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[340px] flex-col border-l shadow-2xl"
        style={{
          backgroundColor: 'var(--am-card)',
          borderColor: 'var(--am-border)',
          color: 'var(--am-text)',
        }}
      >
        <div
          className="flex items-center justify-between border-b px-4 py-3"
          style={{ borderColor: 'var(--am-border)' }}
        >
          <span className="inline-flex items-center gap-2 font-display text-sm font-black uppercase tracking-wider">
            <ShoppingBag className="h-4 w-4" />
            Your Cart ({items.reduce((s, i) => s + i.quantity, 0)})
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="cursor-pointer rounded p-1 hover:opacity-70"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4" data-lenis-prevent>
          {lastOrderId && items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
              <CheckCircle2 className="h-10 w-10 text-emerald-500" />
              <p className="font-display text-lg font-bold">Order Confirmed (Demo)</p>
              <p className="font-mono text-xs font-bold">{lastOrderId}</p>
              <p className="max-w-[230px] text-xs" style={{ color: 'var(--am-muted)' }}>
                Stock has been decremented and revenue synced to the Admin Analytics Dashboard.
              </p>
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
              <ShoppingBag className="h-8 w-8 opacity-30" />
              <p className="text-sm font-semibold">Your bag is empty</p>
              <p className="text-xs" style={{ color: 'var(--am-muted)' }}>
                Add apparel, figures, or accessories to test the checkout flow.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {items.map((item) => {
                const prod = products.find((p) => p.id === item.productId);
                if (!prod) return null;
                return (
                  <div
                    key={item.key}
                    className="flex gap-3 rounded-lg border p-2.5"
                    style={{ borderColor: 'var(--am-border)' }}
                  >
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded">
                      <ProductArt variant={prod.artVariant} colorHex={item.colorHex} />
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-1">
                        <p className="truncate text-xs font-bold">{prod.name}</p>
                        <button
                          type="button"
                          onClick={() => onRemove(item.key)}
                          aria-label="Remove item"
                          className="cursor-pointer opacity-60 hover:opacity-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="font-mono text-[9.5px]" style={{ color: 'var(--am-muted)' }}>
                        {item.colorName} · {item.size}
                      </p>
                      <div className="mt-auto flex items-center justify-between pt-1.5">
                        <div className="inline-flex items-center rounded border" style={{ borderColor: 'var(--am-border)' }}>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.key, -1)}
                            aria-label="Decrease quantity"
                            className="cursor-pointer px-1.5 py-0.5 hover:opacity-70"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="px-2 font-mono text-[10px] font-bold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={item.quantity >= prod.stock}
                            onClick={() => onUpdateQty(item.key, 1)}
                            aria-label="Increase quantity"
                            className="cursor-pointer px-1.5 py-0.5 hover:opacity-70 disabled:opacity-35"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <span className="font-mono text-xs font-bold">
                          {formatInr(prod.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t p-4" style={{ borderColor: 'var(--am-border)' }}>
            <div className="mb-3 flex items-center justify-between text-sm font-bold">
              <span>Subtotal</span>
              <span className="font-mono">{formatInr(subtotal)}</span>
            </div>
            <button
              type="button"
              onClick={onCheckout}
              className="w-full cursor-pointer rounded-md py-3 font-display text-xs font-bold uppercase tracking-[0.1em] transition-opacity hover:opacity-90"
              style={{
                backgroundColor: 'var(--am-btn-bg)',
                color: 'var(--am-btn-text)',
              }}
            >
              CHECKOUT (DEMO)
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
