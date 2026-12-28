import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { WebsitePreviewFrame } from '../components/WebsitePreviewFrame';
import { projects } from '../data/projects';
import { useSimActive } from '../hooks/useSimActive';
import type { SimulatorProps } from './index';

interface Colorway {
  id: string;
  name: string;
  hex: string;
  accent: string;
}

interface Product {
  id: 'mug' | 'tee' | 'deskmat';
  name: string;
  category: string;
  tag: string;
  basePrice: number;
  sizes: Array<{ label: string; priceDelta: number }>;
  colorways: Colorway[];
  description: string;
}

interface CartItem {
  key: string;
  productId: Product['id'];
  name: string;
  colorName: string;
  colorHex: string;
  size: string;
  price: number;
  qty: number;
}

const PRODUCTS: Product[] = [
  {
    id: 'mug',
    name: 'Shinigami Ceramic Mug',
    category: 'Drinkware',
    tag: 'DROP 01',
    basePrice: 499,
    sizes: [
      { label: '350ml', priceDelta: 0 },
      { label: '450ml', priceDelta: 100 },
    ],
    colorways: [
      { id: 'obsidian', name: 'Obsidian Black', hex: '#14141F', accent: '#FF3358' },
      { id: 'crimson', name: 'Crimson Ink', hex: '#C81E3B', accent: '#FFD426' },
      { id: 'bone', name: 'Bone White', hex: '#F4F1EA', accent: '#11111F' },
    ],
    description: 'Matte-glazed stoneware featuring crisp monochrome linework and kiln-fired rim detailing.',
  },
  {
    id: 'tee',
    name: 'Tokyo Noir Oversized Tee',
    category: 'Apparel',
    tag: 'BESTSELLER',
    basePrice: 1199,
    sizes: [
      { label: 'S', priceDelta: 0 },
      { label: 'M', priceDelta: 0 },
      { label: 'L', priceDelta: 0 },
      { label: 'XL', priceDelta: 0 },
    ],
    colorways: [
      { id: 'ink', name: 'Pitch Ink', hex: '#161622', accent: '#38BDF8' },
      { id: 'ember', name: 'Sunset Orange', hex: '#FF6B2B', accent: '#11111F' },
      { id: 'paper', name: 'Studio Cream', hex: '#EAE5DA', accent: '#FF3358' },
    ],
    description: '240 GSM heavyweight drop-shoulder cotton with high-density back screenprint.',
  },
  {
    id: 'deskmat',
    name: 'Cyber Mecha Deskmat',
    category: 'Desk Setup',
    tag: 'LIMITED',
    basePrice: 899,
    sizes: [
      { label: 'M', priceDelta: 0 },
      { label: 'XL', priceDelta: 400 },
    ],
    colorways: [
      { id: 'slate', name: 'Stealth Slate', hex: '#1C2230', accent: '#00E676' },
      { id: 'violet', name: 'Neon Violet', hex: '#4B2FD4', accent: '#FFD426' },
      { id: 'coral', name: 'Hazard Coral', hex: '#E02E50', accent: '#F4F1EA' },
    ],
    description: 'Stitched micro-weave speed surface tuned for crisp mouse glide and minimal desk setups.',
  },
];

function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

function ProductIllustration({
  productId,
  colorway,
}: {
  productId: Product['id'];
  colorway: Colorway;
}) {
  return (
    <svg
      viewBox="0 0 260 220"
      className="h-full max-h-[210px] w-full max-w-[260px]"
      aria-hidden="true"
    >
      {/* Subtle geometric backdrop badge */}
      <circle cx="130" cy="110" r="82" fill="#EAE5DA" stroke="#11111F" strokeWidth="3" />
      <path d="M58 64 L78 64 M68 54 L68 74" stroke="#11111F" strokeWidth="3" strokeLinecap="round" />
      <circle cx="198" cy="164" r="7" fill={colorway.accent} stroke="#11111F" strokeWidth="2.5" />

      {productId === 'mug' && (
        <g>
          {/* Handle */}
          <path
            d="M172 86 C204 86, 204 148, 172 148"
            fill="none"
            stroke={colorway.hex}
            strokeWidth="16"
            strokeLinecap="round"
          />
          <path
            d="M172 86 C204 86, 204 148, 172 148"
            fill="none"
            stroke="#11111F"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          {/* Body */}
          <rect
            x="76"
            y="62"
            width="102"
            height="112"
            rx="12"
            fill={colorway.hex}
            stroke="#11111F"
            strokeWidth="4"
          />
          {/* Printed decal */}
          <circle cx="127" cy="114" r="24" fill={colorway.accent} stroke="#11111F" strokeWidth="3" />
          <path d="M115 114 L127 98 L139 114 L127 130 Z" fill="#FFFFFF" stroke="#11111F" strokeWidth="2" />
          {/* Rim */}
          <rect x="74" y="58" width="106" height="12" rx="6" fill="#FFFFFF" stroke="#11111F" strokeWidth="3.5" />
          {/* Steam lines */}
          <path d="M108 42 Q114 32 108 22" fill="none" stroke="#11111F" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M132 40 Q138 28 132 18" fill="none" stroke="#11111F" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}

      {productId === 'tee' && (
        <g>
          {/* Oversized shirt silhouette */}
          <path
            d="M84 44 L106 36 C116 48 144 48 154 36 L176 44 L214 78 L192 104 L176 92 L176 184 L84 184 L84 92 L68 104 L46 78 Z"
            fill={colorway.hex}
            stroke="#11111F"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          {/* Collar */}
          <path
            d="M104 38 C116 58 144 58 156 38"
            fill="none"
            stroke="#11111F"
            strokeWidth="3.5"
          />
          {/* Chest graphic */}
          <rect x="104" y="88" width="52" height="58" rx="6" fill={colorway.accent} stroke="#11111F" strokeWidth="3" />
          <line x1="112" y1="104" x2="148" y2="104" stroke="#11111F" strokeWidth="3" />
          <circle cx="130" cy="124" r="10" fill="#FFFFFF" stroke="#11111F" strokeWidth="2.5" />
        </g>
      )}

      {productId === 'deskmat' && (
        <g>
          {/* Skewed perspective deskmat */}
          <polygon
            points="36,142 74,76 226,76 196,142"
            fill={colorway.hex}
            stroke="#11111F"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          {/* Mecha graphic stripe */}
          <polygon
            points="66,132 94,86 130,86 102,132"
            fill={colorway.accent}
            stroke="#11111F"
            strokeWidth="2.5"
          />
          <circle cx="164" cy="110" r="18" fill="none" stroke={colorway.accent} strokeWidth="4" />
          <line x1="142" y1="110" x2="186" y2="110" stroke="#FFFFFF" strokeWidth="2.5" />
          <line x1="48" y1="150" x2="188" y2="150" stroke="#11111F" strokeWidth="3" strokeLinecap="round" opacity="0.25" />
        </g>
      )}
    </svg>
  );
}

export default function AnimerchSim({ isActive }: SimulatorProps) {
  const simActive = useSimActive(isActive);
  const animerchProject = useMemo(
    () => projects.find((p) => p.simKey === 'animerch'),
    [],
  );

  const [selectedId, setSelectedId] = useState<Product['id']>('mug');
  const [colorIdx, setColorIdx] = useState(0);
  const [sizeIdx, setSizeIdx] = useState(0);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [checkoutDone, setCheckoutDone] = useState(false);

  const addedTimerRef = useRef<number | null>(null);
  const checkoutTimerRef = useRef<number | null>(null);

  const product = useMemo(
    () => PRODUCTS.find((p) => p.id === selectedId) ?? PRODUCTS[0],
    [selectedId],
  );
  const colorway = product.colorways[colorIdx] ?? product.colorways[0];
  const sizeOpt = product.sizes[sizeIdx] ?? product.sizes[0];
  const unitPrice = product.basePrice + sizeOpt.priceDelta;

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart],
  );
  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.qty, 0),
    [cart],
  );

  const clearTimers = () => {
    if (addedTimerRef.current !== null) {
      window.clearTimeout(addedTimerRef.current);
      addedTimerRef.current = null;
    }
    if (checkoutTimerRef.current !== null) {
      window.clearTimeout(checkoutTimerRef.current);
      checkoutTimerRef.current = null;
    }
  };

  useEffect(() => {
    if (!simActive) {
      clearTimers();
    }
    return () => clearTimers();
  }, [simActive]);

  const handleSelectProduct = (id: Product['id']) => {
    setSelectedId(id);
    setColorIdx(0);
    setSizeIdx(0);
    setAddedFeedback(false);
  };

  const handleAddToCart = () => {
    const key = `${product.id}-${colorway.id}-${sizeOpt.label}`;
    setCart((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key ? { ...item, qty: item.qty + 1 } : item,
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          name: product.name,
          colorName: colorway.name,
          colorHex: colorway.hex,
          size: sizeOpt.label,
          price: unitPrice,
          qty: 1,
        },
      ];
    });

    setAddedFeedback(true);
    if (addedTimerRef.current !== null) window.clearTimeout(addedTimerRef.current);
    addedTimerRef.current = window.setTimeout(() => {
      setAddedFeedback(false);
      addedTimerRef.current = null;
    }, 1400);
  };

  const updateQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, qty: item.qty + delta } : item,
        )
        .filter((item) => item.qty > 0),
    );
  };

  const removeItem = (key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  };

  const handleDemoCheckout = () => {
    if (cart.length === 0) return;
    setCheckoutDone(true);
    setCart([]);
    if (checkoutTimerRef.current !== null) window.clearTimeout(checkoutTimerRef.current);
    checkoutTimerRef.current = window.setTimeout(() => {
      setCheckoutDone(false);
      checkoutTimerRef.current = null;
    }, 3200);
  };

  return (
    <WebsitePreviewFrame
      title="Animerch Storefront"
      displayUrl="owem11.github.io/animerch"
      embedUrl={animerchProject?.demoUrl}
    >
      <div className="relative flex min-h-[380px] flex-1 flex-col bg-[#F4F1EA] text-[#11111F]">
        {/* Mini Storefront Header */}
        <div className="flex items-center justify-between gap-2 border-b-2 border-[#11111F] bg-white px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span className="rounded-[5px] border-2 border-[#11111F] bg-[#FF6B2B] px-2 py-0.5 font-display text-xs font-bold tracking-wider text-[#11111F]">
              ANIMERCH
            </span>
            <span className="hidden font-mono text-[10px] font-semibold uppercase text-[#4A4A5E] sm:inline">
              Streetwear Drop · {product.category}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-[7px] border-2 border-[#11111F] bg-[#11111F] px-3 py-1 font-mono text-[11px] font-bold text-[#F4F1EA] hover:bg-[#FF6B2B] hover:text-[#11111F] transition-colors cursor-pointer"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Cart</span>
            <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FFD426] px-1 text-[10px] text-[#11111F]">
              {cartCount}
            </span>
          </button>
        </div>

        {/* Product Switcher Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-[#11111F]/15 bg-[#EAE5DA] px-4 py-2">
          {PRODUCTS.map((item) => {
            const active = item.id === selectedId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectProduct(item.id)}
                className={`rounded-[6px] border-2 px-2.5 py-1 font-mono text-[10px] font-bold transition-colors cursor-pointer ${
                  active
                    ? 'border-[#11111F] bg-[#FF6B2B] text-[#11111F]'
                    : 'border-[#11111F]/25 bg-white text-[#4A4A5E] hover:border-[#11111F]'
                }`}
              >
                {item.name}
              </button>
            );
          })}
        </div>

        {/* Product Spotlight Grid */}
        <div className="grid flex-1 grid-cols-1 items-center gap-4 p-4 sm:grid-cols-[1fr_1.1fr] sm:p-5">
          {/* Pure SVG Artwork Panel */}
          <div className="flex h-full min-h-[190px] items-center justify-center rounded-[12px] border-2 border-[#11111F] bg-white p-3 brutal-shadow-sm">
            <ProductIllustration productId={product.id} colorway={colorway} />
          </div>

          {/* Controls */}
          <div className="flex flex-col justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1 rounded-[5px] border border-[#11111F] bg-[#FFD426] px-2 py-0.5 font-mono text-[10px] font-bold uppercase">
                <Sparkles className="h-3 w-3" />
                {product.tag}
              </span>
              <h3 className="mt-2 font-display text-xl font-bold leading-tight text-[#11111F]">
                {product.name}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#4A4A5E]">
                {product.description}
              </p>
            </div>

            {/* Colorway dots */}
            <div>
              <div className="mb-1.5 font-mono text-[10px] font-bold uppercase text-[#4A4A5E]">
                Color: <span className="text-[#11111F]">{colorway.name}</span>
              </div>
              <div className="flex items-center gap-2">
                {product.colorways.map((c, idx) => {
                  const selected = idx === colorIdx;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setColorIdx(idx)}
                      aria-label={`Colorway ${c.name}`}
                      aria-pressed={selected}
                      className={`h-6 w-6 rounded-full border-2 border-[#11111F] transition-transform cursor-pointer ${
                        selected ? 'scale-110 ring-2 ring-[#FF6B2B] ring-offset-2' : 'opacity-80 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Size pills */}
            <div>
              <div className="mb-1.5 font-mono text-[10px] font-bold uppercase text-[#4A4A5E]">
                Size / Edition
              </div>
              <div className="flex flex-wrap gap-1.5">
                {product.sizes.map((s, idx) => {
                  const selected = idx === sizeIdx;
                  return (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => setSizeIdx(idx)}
                      aria-pressed={selected}
                      className={`rounded-[6px] border-2 px-3 py-1 font-mono text-[11px] font-bold transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#11111F] bg-[#11111F] text-[#F4F1EA]'
                          : 'border-[#11111F]/35 bg-white text-[#11111F] hover:border-[#11111F]'
                      }`}
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Price + Add to Cart */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="font-display text-2xl font-bold text-[#11111F]">
                {formatINR(unitPrice)}
              </div>

              <button
                type="button"
                onClick={handleAddToCart}
                className={`inline-flex items-center gap-1.5 rounded-[8px] border-2 border-[#11111F] px-4 py-2 font-mono text-xs font-bold brutal-shadow-sm transition-transform hover:-translate-y-0.5 cursor-pointer ${
                  addedFeedback
                    ? 'bg-[#00B86B] text-[#11111F]'
                    : 'bg-[#FF6B2B] text-[#11111F]'
                }`}
              >
                {addedFeedback ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Added!
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-3.5 w-3.5" />
                    Add to Cart
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Scoped Cart Drawer Backdrop (inside WebsitePreviewFrame only) */}
        {drawerOpen && (
          <div
            className="absolute inset-0 z-20 bg-[#11111F]/45"
            onClick={() => setDrawerOpen(false)}
          />
        )}

        {/* Scoped Slide-Over Cart Drawer */}
        <aside
          aria-label="Shopping cart drawer"
          className={`absolute inset-y-0 right-0 z-30 flex w-[280px] max-w-[90%] flex-col border-l-2 border-[#11111F] bg-white transition-transform duration-200 ease-out ${
            drawerOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="flex items-center justify-between border-b-2 border-[#11111F] bg-[#11111F] px-3.5 py-2.5 text-[#F4F1EA]">
            <span className="font-mono text-xs font-bold uppercase">
              Cart ({cartCount})
            </span>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close cart"
              className="rounded p-0.5 text-white/80 hover:text-[#FFD426] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div
            data-lenis-prevent
            className="flex-1 space-y-2.5 overflow-y-auto p-3"
          >
            {checkoutDone && (
              <div className="rounded-[8px] border-2 border-[#11111F] bg-[#00B86B] p-2.5 font-mono text-[11px] font-bold text-[#11111F]">
                Demo order placed! Zero charge processed.
              </div>
            )}

            {cart.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center text-[#4A4A5E]">
                <ShoppingBag className="h-7 w-7 opacity-40" />
                <p className="mt-2 font-mono text-xs font-semibold">
                  Your bag is empty
                </p>
              </div>
            ) : (
              cart.map((item) => (
                <div
                  key={item.key}
                  className="rounded-[8px] border-2 border-[#11111F] bg-[#F4F1EA] p-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate font-display text-xs font-bold">
                        {item.name}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 font-mono text-[10px] text-[#4A4A5E]">
                        <span
                          className="h-2.5 w-2.5 rounded-full border border-[#11111F]"
                          style={{ backgroundColor: item.colorHex }}
                        />
                        <span>
                          {item.colorName} · {item.size}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.key)}
                      aria-label={`Remove ${item.name}`}
                      className="text-[#4A4A5E] hover:text-[#FF3358] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="mt-2 flex items-center justify-between">
                    <div className="inline-flex items-center gap-1 rounded border border-[#11111F] bg-white">
                      <button
                        type="button"
                        onClick={() => updateQty(item.key, -1)}
                        aria-label="Decrease quantity"
                        className="px-1.5 py-0.5 hover:bg-[#EAE5DA] cursor-pointer"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="min-w-[18px] text-center font-mono text-[11px] font-bold">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.key, 1)}
                        aria-label="Increase quantity"
                        className="px-1.5 py-0.5 hover:bg-[#EAE5DA] cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                    <span className="font-mono text-xs font-bold">
                      {formatINR(item.price * item.qty)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="border-t-2 border-[#11111F] bg-[#F4F1EA] p-3">
            <div className="mb-2 flex items-center justify-between font-mono text-xs font-bold">
              <span>Subtotal</span>
              <span>{formatINR(subtotal)}</span>
            </div>
            <button
              type="button"
              disabled={cart.length === 0}
              onClick={handleDemoCheckout}
              className={`w-full rounded-[8px] border-2 border-[#11111F] py-2 font-mono text-xs font-bold uppercase transition-colors ${
                cart.length === 0
                  ? 'cursor-not-allowed bg-[#EAE5DA] text-[#4A4A5E]/50'
                  : 'cursor-pointer bg-[#FFD426] text-[#11111F] hover:bg-[#FF6B2B]'
              }`}
            >
              Demo checkout
            </button>
          </div>
        </aside>
      </div>
    </WebsitePreviewFrame>
  );
}
