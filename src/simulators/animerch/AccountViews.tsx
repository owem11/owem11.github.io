import { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Mail,
  Minus,
  Package,
  Plus,
  Send,
  Shield,
  Sparkles,
} from 'lucide-react';
import { REVENUE_SERIES } from './catalog';
import {
  formatInr,
  type AnimerchPage,
  type DemoOrder,
  type DemoUser,
  type Product,
  type SupportTicket,
} from './types';

function GoogleBadge() {
  return (
    <span className="flex h-5 w-5 items-center justify-center rounded-[3px] bg-white">
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        />
        <path
          fill="#FBBC05"
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        />
        <path
          fill="#EA4335"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        />
      </svg>
    </span>
  );
}

export function LoginView({
  onLoginEmail,
  onGoogleLogin,
  onNavigate,
}: {
  onLoginEmail: (email: string) => void;
  onGoogleLogin: () => void;
  onNavigate: (page: AnimerchPage) => void;
}) {
  const [email, setEmail] = useState('admin@animerch.com');
  const [password, setPassword] = useState('demo123');
  const [showPw, setShowPw] = useState(false);
  const [forgotNotice, setForgotNotice] = useState(false);

  return (
    <div className="mx-auto flex w-full max-w-[380px] flex-col px-4 py-8 sm:py-10">
      <h2 className="text-center font-display text-3xl font-black uppercase tracking-[-0.03em]">
        LOGIN
      </h2>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onLoginEmail(email.trim() || 'guest@animerch.com');
        }}
        className="mt-6 flex flex-col gap-4"
      >
        <div>
          <label className="block font-mono text-[10px] font-bold uppercase tracking-[0.12em]">
            EMAIL
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1.5 w-full rounded-md border px-3 py-2 text-xs outline-none focus:ring-1"
            style={{
              backgroundColor: 'var(--am-card)',
              borderColor: 'var(--am-border)',
              color: 'var(--am-text)',
            }}
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label className="font-mono text-[10px] font-bold uppercase tracking-[0.12em]">
              PASSWORD
            </label>
            <button
              type="button"
              onClick={() => setForgotNotice(true)}
              className="cursor-pointer font-mono text-[10px] font-bold uppercase hover:underline"
              style={{ color: 'var(--am-muted)' }}
            >
              FORGOT?
            </button>
          </div>
          <div className="relative mt-1.5">
            <input
              type={showPw ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-md border px-3 py-2 pr-9 text-xs outline-none focus:ring-1"
              style={{
                backgroundColor: 'var(--am-card)',
                borderColor: 'var(--am-border)',
                color: 'var(--am-text)',
              }}
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              aria-label={showPw ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer opacity-60 hover:opacity-100"
            >
              {showPw ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        {forgotNotice && (
          <p className="rounded border px-2.5 py-1.5 font-mono text-[10px]" style={{ borderColor: 'var(--am-border)', backgroundColor: 'var(--am-subtle)' }}>
            Simulated reset link sent to {email || 'your email'}.
          </p>
        )}

        <button
          type="submit"
          className="mt-1 w-full cursor-pointer rounded-md py-2.5 font-display text-xs font-bold uppercase tracking-[0.1em] transition-opacity hover:opacity-90"
          style={{
            backgroundColor: 'var(--am-btn-bg)',
            color: 'var(--am-btn-text)',
          }}
        >
          LOG IN
        </button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1" style={{ backgroundColor: 'var(--am-border)' }} />
        <span className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.1em]" style={{ color: 'var(--am-muted)' }}>
          OR CONTINUE WITH
        </span>
        <span className="h-px flex-1" style={{ backgroundColor: 'var(--am-border)' }} />
      </div>

      <button
        type="button"
        onClick={onGoogleLogin}
        className="mx-auto inline-flex cursor-pointer items-center gap-2.5 rounded-md bg-[#24292F] px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
      >
        <GoogleBadge />
        Sign in with Google
      </button>

      <button
        type="button"
        onClick={() => onNavigate('admin-portal')}
        className="mt-5 cursor-pointer text-center text-[11px] font-semibold underline underline-offset-4 hover:opacity-75"
      >
        Admin Login Portal
      </button>

      <p className="mt-3 text-center text-[11px]" style={{ color: 'var(--am-muted)' }}>
        Don&apos;t have an account?{' '}
        <button
          type="button"
          onClick={() => onNavigate('signup')}
          className="cursor-pointer font-bold underline underline-offset-2"
          style={{ color: 'var(--am-text)' }}
        >
          Sign up
        </button>
      </p>
    </div>
  );
}

export function SignUpView({
  onSignUp,
  onNavigate,
}: {
  onSignUp: (name: string, email: string) => void;
  onNavigate: (page: AnimerchPage) => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  return (
    <div className="mx-auto flex w-full max-w-[380px] flex-col px-4 py-8 sm:py-10">
      <h2 className="text-center font-display text-3xl font-black uppercase tracking-[-0.03em]">
        SIGN UP
      </h2>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSignUp(name.trim() || 'Demo Customer', email.trim() || 'customer@animerch.com');
        }}
        className="mt-6 flex flex-col gap-3.5"
      >
        <div>
          <label className="block font-mono text-[10px] font-bold uppercase tracking-[0.12em]">
            FULL NAME
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Abhishek Kumar"
            className="mt-1.5 w-full rounded-md border px-3 py-2 text-xs outline-none"
            style={{ backgroundColor: 'var(--am-card)', borderColor: 'var(--am-border)', color: 'var(--am-text)' }}
          />
        </div>
        <div>
          <label className="block font-mono text-[10px] font-bold uppercase tracking-[0.12em]">
            EMAIL
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="mt-1.5 w-full rounded-md border px-3 py-2 text-xs outline-none"
            style={{ backgroundColor: 'var(--am-card)', borderColor: 'var(--am-border)', color: 'var(--am-text)' }}
          />
        </div>
        <div>
          <label className="block font-mono text-[10px] font-bold uppercase tracking-[0.12em]">
            PASSWORD
          </label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="mt-1.5 w-full rounded-md border px-3 py-2 text-xs outline-none"
            style={{ backgroundColor: 'var(--am-card)', borderColor: 'var(--am-border)', color: 'var(--am-text)' }}
          />
        </div>

        <button
          type="submit"
          className="mt-2 w-full cursor-pointer rounded-md py-2.5 font-display text-xs font-bold uppercase tracking-[0.1em] hover:opacity-90"
          style={{ backgroundColor: 'var(--am-btn-bg)', color: 'var(--am-btn-text)' }}
        >
          CREATE ACCOUNT
        </button>
      </form>

      <p className="mt-4 text-center text-[11px]" style={{ color: 'var(--am-muted)' }}>
        Already have an account?{' '}
        <button
          type="button"
          onClick={() => onNavigate('login')}
          className="cursor-pointer font-bold underline underline-offset-2"
          style={{ color: 'var(--am-text)' }}
        >
          Log in
        </button>
      </p>
    </div>
  );
}

export function AdminPortalView({
  onEnterAdmin,
  onNavigate,
}: {
  onEnterAdmin: () => void;
  onNavigate: (page: AnimerchPage) => void;
}) {
  return (
    <div className="mx-auto flex w-full max-w-[400px] flex-col px-4 py-8 sm:py-10">
      <div
        className="rounded-xl border p-6 text-center"
        style={{
          backgroundColor: 'var(--am-subtle)',
          borderColor: 'var(--am-border)',
        }}
      >
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-black text-white">
          <Shield className="h-5 w-5" />
        </div>
        <h2 className="font-display text-2xl font-black uppercase tracking-[-0.03em]">
          ADMIN PORTAL
        </h2>
        <p className="mt-2 font-mono text-[10.5px]" style={{ color: 'var(--am-muted)' }}>
          Offline demo credentials · admin@animerch.com / demo123
        </p>
        <button
          type="button"
          onClick={onEnterAdmin}
          className="mt-5 w-full cursor-pointer rounded-md bg-black py-2.5 font-display text-xs font-bold uppercase tracking-[0.08em] text-white hover:opacity-90"
        >
          ENTER ADMIN DASHBOARD
        </button>
        <button
          type="button"
          onClick={() => onNavigate('login')}
          className="mt-3 cursor-pointer text-[11px] font-semibold underline underline-offset-4 hover:opacity-75"
        >
          Back to customer login
        </button>
      </div>
    </div>
  );
}

export function AdminDashboardView({
  user,
  products,
  totalRevenue,
  totalOrders,
  rankedProducts,
  onUpdateStock,
  onExit,
  onGoPortal,
}: {
  user: DemoUser | null;
  products: Product[];
  totalRevenue: number;
  totalOrders: number;
  rankedProducts: Array<{ product: Product; score: number }>;
  onUpdateStock: (id: string, delta: number) => void;
  onExit: () => void;
  onGoPortal: () => void;
}) {
  if (!user || user.role !== 'admin') {
    return (
      <div className="mx-auto flex w-full max-w-md flex-col items-center px-4 py-12 text-center">
        <Shield className="h-8 w-8 opacity-40" />
        <p className="mt-3 font-display text-xl font-bold">Admin access required</p>
        <p className="mt-1 text-xs" style={{ color: 'var(--am-muted)' }}>
          Sign in via the Admin Login Portal to view analytics and manage inventory.
        </p>
        <button
          type="button"
          onClick={onGoPortal}
          className="mt-4 cursor-pointer rounded-md px-5 py-2 font-display text-xs font-bold uppercase"
          style={{ backgroundColor: 'var(--am-btn-bg)', color: 'var(--am-btn-text)' }}
        >
          Open Admin Portal
        </button>
      </div>
    );
  }

  const lowStockCount = products.filter((p) => p.stock <= 4).length;
  const avgOrder = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;
  const maxRev = Math.max(...REVENUE_SERIES.map((d) => d.revenue));

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 pt-6 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3" style={{ borderColor: 'var(--am-border)' }}>
        <div className="flex items-center gap-2.5">
          <h2 className="font-display text-2xl font-black uppercase tracking-[-0.03em] sm:text-3xl">
            ADMIN ANALYTICS
          </h2>
          <span className="rounded-full bg-emerald-600/15 px-2.5 py-0.5 font-mono text-[9.5px] font-bold uppercase text-emerald-600">
            Live Mock Sync
          </span>
        </div>
        <button
          type="button"
          onClick={onExit}
          className="cursor-pointer rounded border px-3 py-1 font-mono text-[10px] font-bold uppercase hover:opacity-80"
          style={{ borderColor: 'var(--am-border)' }}
        >
          Exit to Store
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ['TOTAL REVENUE', formatInr(totalRevenue)],
          ['ORDERS', String(totalOrders)],
          ['AVG ORDER VALUE', formatInr(avgOrder)],
          ['LOW STOCK ITEMS', String(lowStockCount)],
        ].map(([lbl, val]) => (
          <div
            key={lbl}
            className="rounded-lg border p-3.5"
            style={{ backgroundColor: 'var(--am-card)', borderColor: 'var(--am-border)' }}
          >
            <p className="font-mono text-[9px] font-bold uppercase tracking-wider" style={{ color: 'var(--am-muted)' }}>
              {lbl}
            </p>
            <p className="mt-1 font-display text-xl font-black">{val}</p>
          </div>
        ))}
      </div>

      {/* Chart + Top LRS Products */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.35fr_1fr]">
        <div
          className="rounded-lg border p-4"
          style={{ backgroundColor: 'var(--am-card)', borderColor: 'var(--am-border)' }}
        >
          <p className="font-mono text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--am-muted)' }}>
            7-Day Revenue Trend
          </p>
          <div className="mt-4 flex h-36 items-end gap-2">
            {REVENUE_SERIES.map((d) => {
              const pct = Math.max(12, Math.round((d.revenue / maxRev) * 100));
              return (
                <div key={d.label} className="flex flex-1 flex-col items-center gap-1.5">
                  <div
                    className="w-full rounded-t"
                    style={{
                      height: `${pct}%`,
                      backgroundColor: 'var(--am-accent)',
                    }}
                    title={`${d.label}: ${formatInr(d.revenue)} (${d.orders} orders)`}
                  />
                  <span className="font-mono text-[9px]" style={{ color: 'var(--am-muted)' }}>
                    {d.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div
          className="rounded-lg border p-4"
          style={{ backgroundColor: 'var(--am-card)', borderColor: 'var(--am-border)' }}
        >
          <p className="font-mono text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--am-muted)' }}>
            Top LRS-Ranked Products
          </p>
          <div className="mt-3 flex flex-col gap-2.5">
            {rankedProducts.slice(0, 5).map(({ product, score }) => (
              <div key={product.id} className="flex flex-col gap-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="truncate font-semibold">{product.name}</span>
                  <span className="font-mono text-[10px] font-bold">
                    {Math.round(score * 100)}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--am-subtle)' }}>
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.round(score * 100)}%`,
                      backgroundColor: 'var(--am-accent)',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Inventory Management Table */}
      <div
        className="overflow-hidden rounded-lg border"
        style={{ backgroundColor: 'var(--am-card)', borderColor: 'var(--am-border)' }}
      >
        <div className="border-b px-4 py-2.5 font-mono text-[10px] font-bold uppercase tracking-wider" style={{ borderColor: 'var(--am-border)', color: 'var(--am-muted)' }}>
          Inventory Management (live storefront sync)
        </div>
        <div className="max-h-56 overflow-y-auto" data-lenis-prevent>
          <table className="w-full text-left text-[11.5px]">
            <tbody>
              {products.map((p) => {
                const status = p.stock <= 0 ? 'Out' : p.stock <= 4 ? 'Low' : 'In Stock';
                return (
                  <tr
                    key={p.id}
                    className="border-b last:border-b-0"
                    style={{ borderColor: 'var(--am-border)' }}
                  >
                    <td className="px-4 py-2 font-semibold">{p.name}</td>
                    <td className="hidden px-2 py-2 font-mono text-[9.5px] sm:table-cell" style={{ color: 'var(--am-muted)' }}>
                      {p.category}
                    </td>
                    <td className="px-2 py-2">
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                          status === 'Out'
                            ? 'bg-red-600 text-white'
                            : status === 'Low'
                              ? 'bg-amber-500 text-black'
                              : 'bg-emerald-600/15 text-emerald-700'
                        }`}
                      >
                        {status}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-right">
                      <div className="inline-flex items-center gap-1 rounded border" style={{ borderColor: 'var(--am-border)' }}>
                        <button
                          type="button"
                          onClick={() => onUpdateStock(p.id, -1)}
                          aria-label={`Decrease stock for ${p.name}`}
                          className="cursor-pointer px-1.5 py-0.5 hover:opacity-70"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-6 text-center font-mono text-[10px] font-bold">
                          {p.stock}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateStock(p.id, 1)}
                          aria-label={`Increase stock for ${p.name}`}
                          className="cursor-pointer px-1.5 py-0.5 hover:opacity-70"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const SUPPORT_TOPICS = [
  'Order Status',
  'Shipping & Delivery',
  'Returns & Exchange',
  'Sizing Help',
  'Damaged Item',
];

export function SupportView({
  pipelineStage,
  ticket,
  onSubmit,
}: {
  pipelineStage: 0 | 1 | 2 | 3 | 4;
  ticket: SupportTicket | null;
  onSubmit: (payload: { name: string; email: string; topic: string; orderId: string; message: string }) => void;
}) {
  const [name, setName] = useState('Abhishek');
  const [email, setEmail] = useState('customer@animerch.com');
  const [topic, setTopic] = useState(SUPPORT_TOPICS[0]);
  const [orderId, setOrderId] = useState('ANM-2041');
  const [message, setMessage] = useState('');

  const samples = [
    {
      topic: 'Order Status',
      msg: 'Hi, can you share the dispatch update for my order ANM-2041?',
    },
    {
      topic: 'Sizing Help',
      msg: 'I am 5\'10" and prefer an oversized fit—should I pick M or L for the Kuro Oni Hoodie?',
    },
  ];

  const steps = [
    'Classifying intent',
    'Checking order & store policy',
    'Generating automated reply',
  ];

  return (
    <div className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-6 px-4 pt-6 sm:px-8 md:grid-cols-2">
      <div className="flex flex-col gap-3">
        <div className="border-b pb-2.5" style={{ borderColor: 'var(--am-border)' }}>
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]" style={{ color: 'var(--am-muted)' }}>
            CONTACT &amp; HELP
          </p>
          <h2 className="mt-0.5 font-display text-2xl font-black uppercase tracking-[-0.03em]">
            SUPPORT
          </h2>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {samples.map((s) => (
            <button
              key={s.topic}
              type="button"
              onClick={() => {
                setTopic(s.topic);
                setMessage(s.msg);
              }}
              className="cursor-pointer rounded-full border px-2.5 py-1 font-mono text-[9.5px] font-semibold hover:opacity-80"
              style={{ backgroundColor: 'var(--am-subtle)', borderColor: 'var(--am-border)' }}
            >
              Sample: {s.topic}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit({ name, email, topic, orderId, message: message.trim() || samples[0].msg });
          }}
          className="flex flex-col gap-2.5"
        >
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="NAME"
              aria-label="Name"
              className="rounded border px-2.5 py-1.5 text-xs outline-none"
              style={{ backgroundColor: 'var(--am-card)', borderColor: 'var(--am-border)', color: 'var(--am-text)' }}
            />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="EMAIL"
              aria-label="Email"
              className="rounded border px-2.5 py-1.5 text-xs outline-none"
              style={{ backgroundColor: 'var(--am-card)', borderColor: 'var(--am-border)', color: 'var(--am-text)' }}
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <select
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              aria-label="Topic"
              className="cursor-pointer rounded border px-2.5 py-1.5 text-xs outline-none"
              style={{ backgroundColor: 'var(--am-card)', borderColor: 'var(--am-border)', color: 'var(--am-text)' }}
            >
              {SUPPORT_TOPICS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <input
              type="text"
              value={orderId}
              onChange={(e) => setOrderId(e.target.value)}
              placeholder="ORDER ID (optional)"
              aria-label="Order ID"
              className="rounded border px-2.5 py-1.5 font-mono text-xs outline-none"
              style={{ backgroundColor: 'var(--am-card)', borderColor: 'var(--am-border)', color: 'var(--am-text)' }}
            />
          </div>
          <textarea
            rows={3}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe your question or pick a sample above..."
            aria-label="Message"
            className="rounded border px-2.5 py-2 text-xs outline-none"
            style={{ backgroundColor: 'var(--am-card)', borderColor: 'var(--am-border)', color: 'var(--am-text)' }}
          />
          <button
            type="submit"
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-md py-2.5 font-display text-xs font-bold uppercase tracking-[0.08em] hover:opacity-90"
            style={{ backgroundColor: 'var(--am-btn-bg)', color: 'var(--am-btn-text)' }}
          >
            <Send className="h-3.5 w-3.5" />
            SEND MESSAGE
          </button>
        </form>
      </div>

      {/* Right: AI Support Pipeline */}
      <div
        className="flex flex-col gap-3 rounded-xl border p-4"
        style={{ backgroundColor: 'var(--am-subtle)', borderColor: 'var(--am-border)' }}
      >
        <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-wider">
          <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--am-accent)' }} />
          AI Support Pipeline
        </div>

        {pipelineStage === 0 && (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 py-8 text-center">
            <Mail className="h-7 w-7 opacity-35" />
            <p className="text-xs font-semibold">Automated Node.js + AI email triage</p>
            <p className="max-w-[260px] text-[11px]" style={{ color: 'var(--am-muted)' }}>
              Submit the form to watch intent classification, policy lookup, and reply generation live.
            </p>
          </div>
        )}

        {pipelineStage > 0 && pipelineStage < 4 && (
          <div className="flex flex-col gap-2 py-4">
            {steps.map((label, idx) => {
              const done = pipelineStage > idx + 1;
              const active = pipelineStage === idx + 1;
              return (
                <div
                  key={label}
                  className="flex items-center gap-2.5 rounded-lg border px-3 py-2 text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--am-card)',
                    borderColor: active ? 'var(--am-accent)' : 'var(--am-border)',
                  }}
                >
                  <CheckCircle2
                    className={`h-4 w-4 ${done ? 'text-emerald-500' : active ? 'animate-pulse opacity-90' : 'opacity-25'}`}
                  />
                  <span>
                    {idx + 1}. {label}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {pipelineStage === 4 && ticket && (
          <div
            className="flex flex-col gap-2.5 rounded-lg border p-3.5"
            style={{ backgroundColor: 'var(--am-card)', borderColor: 'var(--am-border)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-bold">{ticket.id}</span>
              <div className="flex items-center gap-1.5">
                <span className="rounded bg-emerald-600/15 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-emerald-700">
                  {ticket.intent}
                </span>
                <span className="rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold" style={{ borderColor: 'var(--am-border)' }}>
                  {ticket.confidence}% conf
                </span>
              </div>
            </div>
            <p className="whitespace-pre-line text-xs leading-relaxed" style={{ color: 'var(--am-text)' }}>
              {ticket.reply}
            </p>
            <p className="font-mono text-[9px]" style={{ color: 'var(--am-muted)' }}>
              Auto-replied at {ticket.timestamp} · Simulated pipeline
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export function ProfileView({
  user,
  orders,
  onNavigate,
  onLogout,
}: {
  user: DemoUser | null;
  orders: DemoOrder[];
  onNavigate: (page: AnimerchPage) => void;
  onLogout: () => void;
}) {
  if (!user) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-col items-center px-4 py-12 text-center">
        <Package className="h-8 w-8 opacity-35" />
        <p className="mt-3 font-display text-xl font-bold">Sign in to view your profile</p>
        <p className="mt-1 text-xs" style={{ color: 'var(--am-muted)' }}>
          Track your demo orders, saved preferences, and LRS ranking history.
        </p>
        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={() => onNavigate('login')}
            className="cursor-pointer rounded-full px-5 py-2 text-[11px] font-bold uppercase"
            style={{ backgroundColor: 'var(--am-btn-bg)', color: 'var(--am-btn-text)' }}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => onNavigate('signup')}
            className="cursor-pointer rounded-full border px-5 py-2 text-[11px] font-bold uppercase"
            style={{ borderColor: 'var(--am-border)' }}
          >
            Sign Up
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 pt-6 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4" style={{ borderColor: 'var(--am-border)' }}>
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--am-muted)' }}>
            {user.role.toUpperCase()} ACCOUNT · {user.provider.toUpperCase()}
          </p>
          <h2 className="mt-0.5 font-display text-2xl font-black uppercase">{user.name}</h2>
          <p className="font-mono text-xs" style={{ color: 'var(--am-muted)' }}>{user.email}</p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="cursor-pointer rounded border px-3.5 py-1.5 font-mono text-[10px] font-bold uppercase hover:opacity-75"
          style={{ borderColor: 'var(--am-border)' }}
        >
          Sign out
        </button>
      </div>

      <div>
        <p className="mb-2.5 font-mono text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--am-muted)' }}>
          Order History
        </p>
        <div className="flex flex-col gap-2.5">
          {orders.map((order) => (
            <div
              key={order.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3.5"
              style={{ backgroundColor: 'var(--am-card)', borderColor: 'var(--am-border)' }}
            >
              <div>
                <p className="font-mono text-xs font-bold">{order.id} · {order.date}</p>
                <p className="mt-0.5 text-xs" style={{ color: 'var(--am-muted)' }}>
                  {order.itemsSummary}
                </p>
              </div>
              <div className="text-right">
                <p className="font-mono text-xs font-bold">{formatInr(order.total)}</p>
                <span className="rounded bg-emerald-600/15 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-emerald-700">
                  {order.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function StaticEditorialView({
  page,
}: {
  page: 'story' | 'shipping' | 'terms';
}) {
  const copy =
    page === 'story'
      ? {
          eyebrow: 'OUR STORY',
          title: 'BUILT FOR MODERN FANS',
          body: [
            'Animerch started as a minimalist streetwear experiment focused on clean silhouettes, heavyweight textiles, and subtle graphic references—without loud bootleg prints.',
            'Under the hood, the storefront combines a Next.js catalog, Supabase PostgreSQL inventory, Google OAuth, a Learning-to-Rank (LRS) recommender, and an automated AI email support workflow.',
          ],
        }
      : page === 'shipping'
        ? {
            eyebrow: 'FULFILLMENT',
            title: 'SHIPPING POLICY',
            body: [
              'Orders placed before 2:00 PM IST dispatch within 1–2 business days from our demo studio warehouse. Standard delivery takes 3–6 business days across India.',
              'Returns and size exchanges are accepted within 14 days for unworn apparel with original tags attached.',
            ],
          }
        : {
            eyebrow: 'LEGAL',
            title: 'TERMS OF SERVICE',
            body: [
              'This interactive storefront is a portfolio simulation running 100% client-side. No payments, emails, or real user accounts are processed.',
              'All product names, artwork, orders, and support tickets exist purely for demonstration.',
            ],
          };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 px-4 pt-8 sm:px-8">
      <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: 'var(--am-muted)' }}>
        {copy.eyebrow}
      </p>
      <h2 className="font-display text-3xl font-black uppercase tracking-[-0.03em]">
        {copy.title}
      </h2>
      <div className="mt-2 flex flex-col gap-3 border-t pt-4 text-sm leading-relaxed" style={{ borderColor: 'var(--am-border)', color: 'var(--am-muted)' }}>
        {copy.body.map((para, i) => (
          <p key={i}>{para}</p>
        ))}
      </div>
    </div>
  );
}
