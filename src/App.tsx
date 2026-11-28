import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  CheckCircle,
  Coffee,
  Minus,
  MoonStars,
  Plus,
  ShoppingBag,
  Trash,
  X,
} from '@phosphor-icons/react'
import { detectLang, useDict, type Lang } from './i18n'

type Strength = 'light' | 'medium' | 'dark'
type CartItem = { id: string; qty: number }

const DRINKS = [
  { id: 'midnightIced', price: 5.99, featured: true },
  { id: 'classicColdBrew', price: 4.99, featured: false },
  { id: 'icedLatte', price: 5.49, featured: false },
  { id: 'icedMocha', price: 6.49, featured: false },
  { id: 'caramelColdBrew', price: 6.29, featured: false },
  { id: 'vanillaIced', price: 5.79, featured: false },
] as const

const STRENGTH_COLORS: Record<Strength, { liquid: string; liquidDeep: string; label: string }> = {
  light: { liquid: '#d9b48a', liquidDeep: '#b98d5e', label: '#d9b48a' },
  medium: { liquid: '#8a5a33', liquidDeep: '#5f3a1d', label: '#8a5a33' },
  dark: { liquid: '#3a2210', liquidDeep: '#1d0f05', label: '#3a2210' },
}

const CART_KEY = 'midnight-brew-coffee-cart'
const STRENGTH_KEY = 'midnight-brew-coffee-strength'

function loadCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as CartItem[]
    return Array.isArray(parsed) ? parsed.filter((i) => i && typeof i.id === 'string' && i.qty > 0) : []
  } catch {
    return []
  }
}

function loadStrength(): Strength {
  try {
    const s = localStorage.getItem(STRENGTH_KEY)
    if (s === 'light' || s === 'medium' || s === 'dark') return s
  } catch {
    // ignore
  }
  return 'medium'
}

function formatPrice(n: number): string {
  return `$${n.toFixed(2)}`
}

export default function App() {
  const [lang, setLang] = useState<Lang>(() => detectLang())
  const { t } = useDict(lang)
  const [strength, setStrength] = useState<Strength>(() => loadStrength())
  const [cart, setCart] = useState<CartItem[]>(() => loadCart())
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [orderDone, setOrderDone] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [pickup, setPickup] = useState('')
  const [errors, setErrors] = useState<{ name?: string; email?: string; pickup?: string }>({})
  const [toast, setToast] = useState('')
  const [progress, setProgress] = useState(0)
  const fillRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    try {
      localStorage.setItem('midnight-brew-coffee-lang', lang)
    } catch {
      // ignore
    }
  }, [lang])

  useEffect(() => {
    try {
      localStorage.setItem(STRENGTH_KEY, strength)
    } catch {
      // ignore
    }
  }, [strength])

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart))
    } catch {
      // ignore
    }
  }, [cart])

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setProgress(1)
      return
    }
    let raf = 0
    const update = () => {
      const el = fillRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const vh = window.innerHeight
      const total = rect.height - vh
      const p = total > 0 ? (vh - rect.top) / total : 1
      setProgress(Math.min(1, Math.max(0, p)))
    }
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(''), 2200)
    return () => window.clearTimeout(id)
  }, [toast])

  const cartCount = useMemo(() => cart.reduce((s, i) => s + i.qty, 0), [cart])
  const subtotal = useMemo(
    () =>
      cart.reduce((s, i) => {
        const d = DRINKS.find((x) => x.id === i.id)
        return s + (d ? d.price * i.qty : 0)
      }, 0),
    [cart],
  )

  const addToCart = (id: string) => {
    setCart((prev) => {
      const found = prev.find((i) => i.id === id)
      if (found) return prev.map((i) => (i.id === id ? { ...i, qty: i.qty + 1 } : i))
      return [...prev, { id, qty: 1 }]
    })
    setToast(t('cart.added'))
  }

  const changeQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0),
    )
  }

  const placeOrder = () => {
    const next: typeof errors = {}
    if (!name.trim()) next.name = t('cart.nameError')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = t('cart.emailError')
    if (!pickup) next.pickup = t('cart.pickupError')
    setErrors(next)
    if (Object.keys(next).length > 0) return
    const num = `MB-${Math.floor(1000 + Math.random() * 9000)}`
    setOrderDone(num)
    setCart([])
    setCheckoutOpen(false)
  }

  const pct = Math.round(progress * 100)
  const stage = progress < 0.25 ? t('fill.brewing') : progress < 0.6 ? t('fill.pouring') : progress < 0.95 ? t('fill.almost') : t('fill.full')
  const colors = STRENGTH_COLORS[strength]
  // Liquid geometry inside the SVG cup (cup interior spans y 96..360)
  const liquidTop = 360 - progress * 264
  const iceOpacity = Math.min(1, progress * 2)

  const toggleLang = () => setLang((l) => (l === 'en' ? 'ar' : 'en'))

  return (
    <div className="min-h-screen bg-[#0b0a12] text-[#f5efe4] antialiased">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0b0a12]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <a href="#top" className="flex items-center gap-2 font-extrabold tracking-wide">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-amber-400/15 text-amber-300">
              <MoonStars size={20} weight="fill" />
            </span>
            <span className="text-lg leading-none">
              MIDNIGHT <span className="text-amber-300">BREW</span>
            </span>
          </a>
          <nav className="hidden items-center gap-6 text-sm text-white/70 md:flex">
            <a href="#fill" className="hover:text-white">{t('nav.fill')}</a>
            <a href="#strength" className="hover:text-white">{t('nav.strength')}</a>
            <a href="#menu" className="hover:text-white">{t('nav.menu')}</a>
          </nav>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleLang}
              className="rounded-full border border-white/20 px-3 py-1.5 text-sm font-semibold hover:bg-white/10"
              aria-label={t('common.language')}
            >
              {t('common.language')}
            </button>
            <button
              onClick={() => { setDrawerOpen(true); setCheckoutOpen(false); setOrderDone(null) }}
              className="relative flex items-center gap-2 rounded-full bg-amber-400 px-4 py-2 text-sm font-bold text-[#1d0f05] hover:bg-amber-300"
              aria-label={t('nav.bag')}
            >
              <ShoppingBag size={18} weight="bold" />
              <span className="hidden sm:inline">{t('nav.bag')}</span>
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -end-1.5 grid h-5 w-5 place-items-center rounded-full bg-white text-xs font-extrabold text-[#1d0f05]">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section id="top" className="mx-auto max-w-6xl px-4 pb-10 pt-14 text-center md:pt-20">
        <p className="mx-auto inline-flex items-center gap-2 rounded-full border border-amber-300/30 bg-amber-400/10 px-4 py-1.5 text-sm text-amber-200">
          <MoonStars size={16} /> {t('hero.badge')}
        </p>
        <h1 className="mt-6 text-6xl font-black leading-none tracking-tight md:text-8xl">
          {t('hero.titleA')}
          <br />
          <span className="text-amber-300">{t('hero.titleB')}</span>
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-lg text-white/70">{t('hero.sub')}</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <a href="#fill" className="flex items-center gap-2 rounded-full bg-amber-400 px-6 py-3 font-bold text-[#1d0f05] hover:bg-amber-300">
            <Coffee size={20} weight="bold" /> {t('hero.ctaScroll')}
          </a>
          <a href="#menu" className="rounded-full border border-white/25 px-6 py-3 font-bold hover:bg-white/10">
            {t('hero.ctaMenu')}
          </a>
        </div>

        {/* Featured drink card */}
        <div className="mx-auto mt-12 flex max-w-lg items-center gap-4 rounded-3xl border border-white/10 bg-white/5 p-5 text-start shadow-xl">
          <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-amber-400/15 text-amber-300">
            <Coffee size={34} weight="fill" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-widest text-amber-300">{t('hero.featured')}</p>
            <h2 className="mt-1 text-xl font-extrabold">{t('hero.featuredName')}</h2>
            <p className="mt-1 text-sm text-white/65">{t('hero.featuredDesc')}</p>
          </div>
          <div className="shrink-0 text-end">
            <p className="text-2xl font-black text-amber-300">{t('hero.featuredPrice')}</p>
            <button
              onClick={() => addToCart('midnightIced')}
              className="mt-2 rounded-full bg-amber-400 px-4 py-1.5 text-sm font-bold text-[#1d0f05] hover:bg-amber-300"
            >
              {t('cart.add')}
            </button>
          </div>
        </div>
        <p className="mt-8 flex items-center justify-center gap-2 text-sm text-white/50">
          <ArrowDown size={16} className="animate-bounce" /> {t('hero.scroll')}
        </p>
      </section>

      {/* Scroll-to-fill section */}
      <section id="fill" ref={fillRef} className="relative" style={{ height: '300vh' }}>
        <div className="sticky top-0 flex h-screen flex-col items-center justify-center overflow-hidden px-4">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-40"
            style={{ background: 'radial-gradient(ellipse at center, rgba(245,158,11,0.18), transparent 60%)' }}
          />
          <h2 className="relative text-center text-3xl font-black md:text-5xl">{t('fill.title')}</h2>
          <p className="relative mt-3 max-w-md text-center text-white/65">{t('fill.sub')}</p>

          <div className="relative mt-4 flex flex-col items-center">
            {/* Big SVG iced-coffee cup */}
            <svg viewBox="0 0 300 430" className="h-[380px] w-auto md:h-[430px]" role="img" aria-label={t('hero.featuredName')}>
              <defs>
                <clipPath id="cupClip">
                  <path d="M62 96 L238 96 L222 360 Q220 372 208 372 L92 372 Q80 372 78 360 Z" />
                </clipPath>
                <linearGradient id="liquidGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={colors.liquid} />
                  <stop offset="100%" stopColor={colors.liquidDeep} />
                </linearGradient>
              </defs>
              {/* straw */}
              <rect x="178" y="18" width="16" height="120" rx="8" transform="rotate(12 186 78)" fill="#f59e0b" />
              <rect x="178" y="18" width="16" height="34" rx="8" transform="rotate(12 186 78)" fill="#fde68a" />
              {/* lid */}
              <rect x="52" y="78" width="196" height="22" rx="11" fill="#e8e0d0" />
              {/* glass body */}
              <path d="M62 96 L238 96 L222 360 Q220 372 208 372 L92 372 Q80 372 78 360 Z" fill="rgba(255,255,255,0.08)" stroke="#e8e0d0" strokeWidth="4" />
              {/* liquid, clipped to the cup */}
              <g clipPath="url(#cupClip)">
                <rect x="60" y={liquidTop} width="180" height={380 - liquidTop} fill="url(#liquidGrad)" />
                {/* wavy surface */}
                <ellipse cx="150" cy={liquidTop} rx="88" ry="7" fill={colors.liquid} opacity="0.9" />
                {/* ice cubes ride near the surface */}
                <g opacity={iceOpacity}>
                  <rect x="105" y={liquidTop + 14} width="34" height="34" rx="7" transform="rotate(12 122 130)" fill="rgba(255,255,255,0.45)" stroke="rgba(255,255,255,0.7)" strokeWidth="2" />
                  <rect x="165" y={liquidTop + 30} width="30" height="30" rx="7" transform="rotate(-10 180 145)" fill="rgba(255,255,255,0.4)" stroke="rgba(255,255,255,0.7)" strokeWidth="2" />
                  <rect x="128" y={liquidTop + 62} width="28" height="28" rx="7" transform="rotate(20 142 176)" fill="rgba(255,255,255,0.35)" stroke="rgba(255,255,255,0.6)" strokeWidth="2" />
                </g>
              </g>
              {/* cup highlight */}
              <rect x="86" y="118" width="10" height="210" rx="5" fill="rgba(255,255,255,0.25)" />
              {/* base shadow */}
              <ellipse cx="150" cy="398" rx="90" ry="12" fill="rgba(0,0,0,0.45)" />
            </svg>

            <div className="mt-2 text-center">
              <p className="text-6xl font-black tabular-nums text-amber-300">{pct}%</p>
              <p className="mt-1 text-lg font-bold">
                {t('fill.stage')}: <span className="text-amber-200">{stage}</span>
              </p>
              <p className="mt-1 text-sm text-white/50">{t('fill.hint')}</p>
            </div>
          </div>

          {/* progress bar */}
          <div className="relative mt-6 h-2 w-full max-w-md overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-amber-400 transition-[width] duration-100" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </section>

      {/* Brew strength */}
      <section id="strength" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-16">
        <h2 className="text-center text-3xl font-black md:text-4xl">{t('strength.title')}</h2>
        <p className="mx-auto mt-3 max-w-lg text-center text-white/65">{t('strength.sub')}</p>
        <div className="mx-auto mt-8 grid max-w-3xl gap-4 sm:grid-cols-3">
          {(['light', 'medium', 'dark'] as Strength[]).map((s) => (
            <button
              key={s}
              onClick={() => setStrength(s)}
              aria-pressed={strength === s}
              className={`rounded-3xl border-2 p-5 text-start transition ${
                strength === s ? 'border-amber-400 bg-amber-400/10' : 'border-white/10 bg-white/5 hover:border-white/25'
              }`}
            >
              <span
                className="block h-10 w-10 rounded-full border-2 border-white/30"
                style={{ backgroundColor: STRENGTH_COLORS[s].label }}
                aria-hidden="true"
              />
              <span className="mt-3 block text-xl font-extrabold">{t(`strength.${s}`)}</span>
              <span className="mt-1 block text-sm text-white/65">{t(`strength.${s}Desc`)}</span>
              {strength === s && (
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-amber-300">
                  <CheckCircle size={16} weight="fill" /> {t('strength.note')}
                </span>
              )}
            </button>
          ))}
        </div>
      </section>

      {/* Menu */}
      <section id="menu" className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-20">
        <h2 className="text-center text-3xl font-black md:text-4xl">{t('menu.title')}</h2>
        <p className="mx-auto mt-3 max-w-lg text-center text-white/65">{t('menu.sub')}</p>
        <p className="mt-2 text-center text-xs font-semibold uppercase tracking-widest text-amber-300/80">{t('menu.demoNote')}</p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {DRINKS.map((d) => (
            <article key={d.id} className="flex flex-col rounded-3xl border border-white/10 bg-white/5 p-5">
              <div className="flex items-start justify-between gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-400/15 text-amber-300">
                  <Coffee size={26} weight="fill" />
                </span>
                {d.featured && (
                  <span className="rounded-full bg-amber-400 px-3 py-1 text-xs font-extrabold text-[#1d0f05]">
                    {t('hero.featured')}
                  </span>
                )}
              </div>
              <h3 className="mt-4 text-xl font-extrabold">{t(`menu.items.${d.id}.name`)}</h3>
              <p className="mt-1 flex-1 text-sm text-white/65">{t(`menu.items.${d.id}.desc`)}</p>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-2xl font-black text-amber-300">{formatPrice(d.price)}</span>
                <button
                  onClick={() => addToCart(d.id)}
                  className="rounded-full bg-amber-400 px-4 py-2 text-sm font-bold text-[#1d0f05] hover:bg-amber-300"
                >
                  {t('menu.add')}
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-black/30">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-4 py-10 text-center">
          <p className="flex items-center gap-2 text-lg font-extrabold">
            <MoonStars size={20} className="text-amber-300" /> MIDNIGHT <span className="text-amber-300">BREW</span>
          </p>
          <p className="text-white/60">{t('footer.tagline')}</p>
          <p className="text-sm text-white/50">
            {t('footer.hoursTitle')}: {t('footer.hours')}
          </p>
          <p className="max-w-lg text-xs leading-relaxed text-white/40">{t('footer.demo')}</p>
          <p className="text-xs text-white/40">© 2026 {t('footer.rights')}</p>
        </div>
      </footer>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-[#1d0f05] shadow-xl">
          {toast}
        </div>
      )}

      {/* Cart drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70" onClick={() => setDrawerOpen(false)}>
          <div
            className="flex h-full w-full max-w-md flex-col bg-[#17121f] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label={t('cart.title')}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <h2 className="text-xl font-extrabold">{t('cart.title')}</h2>
              <button onClick={() => setDrawerOpen(false)} aria-label={t('common.close')} className="rounded-full p-2 hover:bg-white/10">
                <X size={20} />
              </button>
            </div>

            {orderDone ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
                <CheckCircle size={56} weight="fill" className="text-emerald-400" />
                <h3 className="text-2xl font-black">{t('cart.confirmTitle')}</h3>
                <p className="text-white/65">{t('cart.confirmBody')}</p>
                <p className="rounded-full bg-white/10 px-4 py-1.5 text-sm font-bold">
                  {t('cart.orderNumber')} {orderDone}
                </p>
                <button
                  onClick={() => { setDrawerOpen(false); setOrderDone(null) }}
                  className="mt-2 rounded-full bg-amber-400 px-6 py-3 font-bold text-[#1d0f05] hover:bg-amber-300"
                >
                  {t('cart.continue')}
                </button>
              </div>
            ) : checkoutOpen ? (
              <div className="flex-1 overflow-y-auto px-5 py-5">
                <h3 className="text-lg font-extrabold">{t('cart.checkout')}</h3>
                <p className="mt-1 text-sm text-amber-200/80">{t('cart.demoNote')}</p>
                <label className="mt-5 block text-sm font-bold">{t('cart.name')}</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 outline-none focus:border-amber-400"
                  placeholder={t('cart.name')}
                />
                {errors.name && <p className="mt-1 text-sm text-red-400">{errors.name}</p>}
                <label className="mt-4 block text-sm font-bold">{t('cart.email')}</label>
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  type="email"
                  className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 outline-none focus:border-amber-400"
                  placeholder="you@example.com"
                />
                {errors.email && <p className="mt-1 text-sm text-red-400">{errors.email}</p>}
                <label className="mt-4 block text-sm font-bold">{t('cart.pickup')}</label>
                <select
                  value={pickup}
                  onChange={(e) => setPickup(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#17121f] px-3 py-2.5 outline-none focus:border-amber-400"
                >
                  <option value="">{t('cart.pickup')}</option>
                  <option value="now">{t('cart.pickupNow')}</option>
                  <option value="30">{t('cart.pickup30')}</option>
                  <option value="60">{t('cart.pickup60')}</option>
                </select>
                {errors.pickup && <p className="mt-1 text-sm text-red-400">{errors.pickup}</p>}
                <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4 text-lg font-extrabold">
                  <span>{t('cart.total')}</span>
                  <span className="text-amber-300">{formatPrice(subtotal)}</span>
                </div>
                <button
                  onClick={placeOrder}
                  className="mt-4 w-full rounded-full bg-amber-400 py-3 font-bold text-[#1d0f05] hover:bg-amber-300"
                >
                  {t('cart.placeOrder')}
                </button>
                <button onClick={() => setCheckoutOpen(false)} className="mt-2 w-full rounded-full border border-white/20 py-3 font-bold hover:bg-white/10">
                  {t('cart.continue')}
                </button>
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto px-5 py-4">
                  {cart.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
                      <ShoppingBag size={44} className="text-white/30" />
                      <p className="font-bold">{t('cart.empty')}</p>
                      <p className="text-sm text-white/55">{t('cart.emptyHint')}</p>
                    </div>
                  ) : (
                    <ul className="space-y-3">
                      {cart.map((item) => {
                        const d = DRINKS.find((x) => x.id === item.id)
                        if (!d) return null
                        return (
                          <li key={item.id} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3">
                            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-400/15 text-amber-300">
                              <Coffee size={22} weight="fill" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-bold">{t(`menu.items.${item.id}.name`)}</p>
                              <p className="text-sm text-amber-300">{formatPrice(d.price)}</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <button onClick={() => changeQty(item.id, -1)} aria-label={t('cart.qty')} className="rounded-full bg-white/10 p-1.5 hover:bg-white/20">
                                <Minus size={14} weight="bold" />
                              </button>
                              <span className="w-5 text-center font-bold tabular-nums">{item.qty}</span>
                              <button onClick={() => changeQty(item.id, 1)} aria-label={t('cart.qty')} className="rounded-full bg-white/10 p-1.5 hover:bg-white/20">
                                <Plus size={14} weight="bold" />
                              </button>
                            </div>
                            <button onClick={() => changeQty(item.id, -item.qty)} aria-label={t('cart.remove')} className="rounded-full p-1.5 text-white/50 hover:bg-white/10 hover:text-red-400">
                              <Trash size={16} />
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </div>
                {cart.length > 0 && (
                  <div className="border-t border-white/10 px-5 py-4">
                    <div className="flex items-center justify-between font-bold">
                      <span>{t('cart.subtotal')}</span>
                      <span className="text-amber-300">{formatPrice(subtotal)}</span>
                    </div>
                    <p className="mt-1 text-xs text-white/50">{t('cart.demoNote')}</p>
                    <button
                      onClick={() => setCheckoutOpen(true)}
                      className="mt-3 w-full rounded-full bg-amber-400 py-3 font-bold text-[#1d0f05] hover:bg-amber-300"
                    >
                      {t('cart.checkout')}
                    </button>
                    <button onClick={() => setCart([])} className="mt-2 w-full text-sm font-bold text-white/60 hover:text-white">
                      {t('cart.clear')}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
