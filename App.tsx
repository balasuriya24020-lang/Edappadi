import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Banknote,
  ChevronDown,
  Clock,
  Grid2x2,
  Heart,
  Home,
  Languages,
  MapPin,
  Minus,
  Package,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Truck,
  User,
  X,
} from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthModal } from './components/AuthModal';
import { CartCheckoutModal } from './components/CartCheckoutModal';
import { CategoryArtIcon, ResilientProductImage, TownArtIcon } from './components/CategoryIcons';
import { CustomerOrdersView } from './components/CustomerOrdersView';
import { DeliveryDashboard } from './components/DeliveryDashboard';
import { LocationSelectorModal } from './components/LocationSelectorModal';
import { OfflineIndicator, PWAInstallButton } from './components/PWAControls';
import { apiFetch, formatINR, setAuthToken } from './lib/api';
import type {
  AuthUser,
  CartItem,
  CategoryItem,
  LangMode,
  LocationItem,
  ProductItem,
  UserRole,
} from './types';

const HERO_IMG = '/src/assets/images/hero_edappadi_groceries_1796351835452.jpg';

type ActiveScreen = 'store' | 'orders' | 'admin' | 'delivery';

export default function App() {
  // Branded splash screen
  const [showSplash, setShowSplash] = useState(true);

  // Navigation & view state
  const [screen, setScreen] = useState<ActiveScreen>('store');
  const [customerSubTab, setCustomerSubTab] = useState<
    'orders' | 'wishlist' | 'addresses' | 'notifications'
  >('orders');
  const [lang, setLang] = useState<LangMode>('both');

  // Auth state (Bearer token strictly in React/JS memory)
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialRole, setAuthInitialRole] = useState<UserRole>('customer');

  // Catalog state
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<LocationItem | null>(null);
  const [locationModalOpen, setLocationModalOpen] = useState(false);

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [locationUnavailable, setLocationUnavailable] = useState(false);
  const [catalogLoading, setCatalogLoading] = useState(true);

  // Filters & search
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'featured' | 'price_asc' | 'price_desc' | 'discount'>(
    'featured'
  );
  const [filterMode, setFilterMode] = useState<'all' | 'featured' | 'deals' | 'instock'>('all');
  const [visibleCount, setVisibleCount] = useState(24);

  // Cart & wishlist
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<Set<number>>(new Set());
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const productsSectionRef = useRef<HTMLElement | null>(null);
  const categoriesSectionRef = useRef<HTMLElement | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((cur) => (cur === msg ? '' : cur)), 2600);
  }, []);

  // Dismiss splash smoothly
  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 950);
    return () => clearTimeout(timer);
  }, []);

  // Fetch initial locations & categories
  const loadBaseCatalog = useCallback(async () => {
    try {
      const [locRes, catRes] = await Promise.all([
        apiFetch<{ locations: LocationItem[] }>('/api/shop/locations'),
        apiFetch<{ categories: CategoryItem[] }>('/api/shop/categories'),
      ]);
      setLocations(locRes.locations);
      setCategories(catRes.categories);
      setSelectedLocation((prev) => {
        if (prev) {
          return locRes.locations.find((l) => l.id === prev.id) || locRes.locations[0] || null;
        }
        return locRes.locations.find((l) => l.is_active === 1) || locRes.locations[0] || null;
      });
    } catch {
      // handled quietly
    }
  }, []);

  useEffect(() => {
    loadBaseCatalog();
  }, [loadBaseCatalog]);

  // Fetch filtered products
  const loadProducts = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedCategorySlug !== 'all') params.set('category', selectedCategorySlug);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());
      if (selectedLocation) params.set('locationId', String(selectedLocation.id));
      params.set('sort', sortBy);
      if (filterMode === 'featured') params.set('featured', '1');
      if (filterMode === 'deals') params.set('deals', '1');
      if (filterMode === 'instock') params.set('inStock', '1');

      const res = await apiFetch<{ products: ProductItem[]; locationUnavailable: boolean }>(
        `/api/shop/products?${params.toString()}`
      );
      setProducts(res.products);
      setLocationUnavailable(res.locationUnavailable);
      setVisibleCount(24);
    } catch {
      // keep existing products
    } finally {
      setCatalogLoading(false);
    }
  }, [selectedCategorySlug, searchQuery, selectedLocation, sortBy, filterMode]);

  useEffect(() => {
    const debounce = setTimeout(() => {
      loadProducts();
    }, 140);
    return () => clearTimeout(debounce);
  }, [loadProducts]);

  // Sync wishlist and server cart when logged in
  const syncUserState = useCallback(async (loggedUser: AuthUser | null) => {
    if (!loggedUser) {
      setWishlistIds(new Set());
      return;
    }
    try {
      const [cartRes, wishRes] = await Promise.all([
        apiFetch<{ items: CartItem[] }>('/api/shop/cart'),
        apiFetch<{ items: ProductItem[] }>('/api/shop/wishlist'),
      ]);
      if (cartRes.items.length > 0) {
        setCart(cartRes.items);
      }
      setWishlistIds(new Set(wishRes.items.map((w) => w.id)));
    } catch {
      // ignore
    }
  }, []);

  const handleAuthenticated = async (token: string, authedUser: AuthUser) => {
    setAuthToken(token);
    setUser(authedUser);

    if (authedUser.role === 'admin') {
      setScreen('admin');
      showToast(`Welcome Admin ${authedUser.name}`);
      return;
    }
    if (authedUser.role === 'delivery') {
      setScreen('delivery');
      showToast(`Welcome Delivery Partner ${authedUser.name}`);
      return;
    }

    // Push any local guest cart items up to SQLite cart
    if (cart.length > 0) {
      for (const item of cart) {
        await apiFetch('/api/shop/cart', {
          method: 'POST',
          body: JSON.stringify({ productId: item.product_id, quantity: item.quantity }),
        }).catch(() => null);
      }
    }
    await syncUserState(authedUser);
    showToast(`Signed in as ${authedUser.name}`);
  };

  const handleLogout = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setAuthToken(null);
    setUser(null);
    setWishlistIds(new Set());
    setScreen('store');
    showToast('Signed out safely.');
  };

  // Cart actions
  const cartQtyMap = useMemo(() => {
    const m = new Map<number, number>();
    for (const c of cart) m.set(c.product_id, c.quantity);
    return m;
  }, [cart]);

  const totalCartCount = useMemo(() => cart.reduce((sum, c) => sum + c.quantity, 0), [cart]);
  const totalCartValue = useMemo(
    () => cart.reduce((sum, c) => sum + c.price * c.quantity, 0),
    [cart]
  );

  const handleAddToCart = async (product: ProductItem) => {
    if (product.stock <= 0) {
      showToast('This item is currently out of stock.');
      return;
    }
    const existingQty = cartQtyMap.get(product.id) || 0;
    if (existingQty >= product.stock) {
      showToast(`Maximum available stock (${product.stock}) reached.`);
      return;
    }

    setCart((prev) => {
      const idx = prev.findIndex((i) => i.product_id === product.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [
        {
          product_id: product.id,
          quantity: 1,
          name_en: product.name_en,
          name_ta: product.name_ta,
          unit: product.unit,
          price: product.price,
          mrp: product.mrp,
          discount_percent: product.discount_percent,
          stock: product.stock,
          image_url: product.image_url,
          category_name_en: product.category_name_en,
          category_icon_key: product.category_icon_key,
        },
        ...prev,
      ];
    });

    if (user) {
      apiFetch('/api/shop/cart', {
        method: 'POST',
        body: JSON.stringify({ productId: product.id, quantity: 1 }),
      }).catch(() => null);
    }
  };

  const handleUpdateCartQty = async (productId: number, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((c) => c.product_id !== productId));
    } else {
      setCart((prev) =>
        prev.map((c) => (c.product_id === productId ? { ...c, quantity: Math.min(qty, c.stock) } : c))
      );
    }

    if (user) {
      apiFetch(`/api/shop/cart/${productId}`, {
        method: 'PATCH',
        body: JSON.stringify({ quantity: qty }),
      }).catch(() => null);
    }
  };

  const handleToggleWishlist = async (productId: number) => {
    if (!user) {
      setAuthInitialRole('customer');
      setAuthModalOpen(true);
      showToast('Sign in to save items to your Wishlist.');
      return;
    }
    try {
      const res = await apiFetch<{ wished: boolean }>('/api/shop/wishlist/toggle', {
        method: 'POST',
        body: JSON.stringify({ productId }),
      });
      setWishlistIds((prev) => {
        const next = new Set(prev);
        if (res.wished) next.add(productId);
        else next.delete(productId);
        return next;
      });
      showToast(res.wished ? 'Saved to Wishlist' : 'Removed from Wishlist');
    } catch {
      // ignore
    }
  };

  const openRolePortal = (role: UserRole) => {
    if (user && user.role === role) {
      if (role === 'admin') setScreen('admin');
      else if (role === 'delivery') setScreen('delivery');
      else setScreen('orders');
      return;
    }
    setAuthInitialRole(role);
    setAuthModalOpen(true);
  };

  const handleSelectCategory = (slug: string) => {
    setSelectedCategorySlug(slug);
    setScreen('store');
    setTimeout(() => {
      productsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const formatDualName = (en: string, ta: string) => {
    if (lang === 'en') return { primary: en, secondary: '' };
    if (lang === 'ta') return { primary: ta || en, secondary: '' };
    return { primary: en, secondary: ta };
  };

  // Dedicated protected role views
  if (screen === 'admin' && user?.role === 'admin') {
    return (
      <>
        <AdminDashboard
          user={user}
          onExitToStore={() => setScreen('store')}
          onLogout={handleLogout}
          onCatalogUpdated={() => {
            loadBaseCatalog();
            loadProducts();
          }}
        />
        <OfflineIndicator />
      </>
    );
  }

  if (screen === 'delivery' && user?.role === 'delivery') {
    return (
      <>
        <DeliveryDashboard
          user={user}
          onExitToStore={() => setScreen('store')}
          onLogout={handleLogout}
        />
        <OfflineIndicator />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAF7] text-[#111C14] flex flex-col">
      {/* Official Branded Splash Screen */}
      {showSplash && (
        <div
          onClick={() => setShowSplash(false)}
          className="fixed inset-0 z-[70] bg-[#14532D] flex flex-col items-center justify-center p-6 text-center cursor-pointer transition-opacity duration-300"
        >
          <img
            src="/logo.png"
            alt="EDAPPADI EXPRESS Official Logo"
            className="w-36 h-36 sm:w-44 sm:h-44 rounded-3xl bg-white p-2 shadow-2xl object-contain"
          />
          <h1 className="mt-5 text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            EDAPPADI EXPRESS
          </h1>
          <p className="mt-1.5 text-sm sm:text-base font-semibold text-[#FACC15]">
            உங்கள் ஊர், உங்கள் சேவை!
          </p>
          <p className="mt-2 text-xs text-white/75">
            Edappadi · Poolampatti · Sankagiri · Konganapuram · Jalakandapuram
          </p>
        </div>
      )}

      {/* TOP NAVIGATION BAR (Clean 3-Zone Contract) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E1EAE1]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Single Brand Wordmark + Official Logo */}
          <button
            type="button"
            onClick={() => {
              setScreen('store');
              setSelectedCategorySlug('all');
              setSearchQuery('');
            }}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-left"
          >
            <img
              src="/logo.png"
              alt="EDAPPADI EXPRESS"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-contain"
            />
            <span className="font-display font-extrabold text-base sm:text-lg tracking-tight text-[#14532D] whitespace-nowrap">
              EDAPPADI EXPRESS
            </span>
          </button>

          {/* Zone 2: Clean Single-Line Nav Links (Desktop) */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-[#334637]">
            <button
              type="button"
              onClick={() => setScreen('store')}
              className={`hover:text-[#15803D] transition-colors whitespace-nowrap shrink-0 ${
                screen === 'store' ? 'text-[#15803D]' : ''
              }`}
            >
              Shop
            </button>
            <button
              type="button"
              onClick={() => {
                setScreen('store');
                setTimeout(() => {
                  categoriesSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
                }, 40);
              }}
              className="hover:text-[#15803D] transition-colors whitespace-nowrap shrink-0"
            >
              Categories
            </button>
            <button
              type="button"
              onClick={() => {
                if (!user) openRolePortal('customer');
                else if (user.role === 'admin') setScreen('admin');
                else if (user.role === 'delivery') setScreen('delivery');
                else {
                  setCustomerSubTab('orders');
                  setScreen('orders');
                }
              }}
              className={`hover:text-[#15803D] transition-colors whitespace-nowrap shrink-0 ${
                screen === 'orders' ? 'text-[#15803D]' : ''
              }`}
            >
              {user?.role === 'admin'
                ? 'Admin Panel'
                : user?.role === 'delivery'
                ? 'Delivery Panel'
                : 'My Orders'}
            </button>
            <button
              type="button"
              onClick={() => {
                if (user) {
                  if (user.role === 'admin') setScreen('admin');
                  else if (user.role === 'delivery') setScreen('delivery');
                  else {
                    setCustomerSubTab('orders');
                    setScreen('orders');
                  }
                } else {
                  openRolePortal('customer');
                }
              }}
              className="hover:text-[#15803D] transition-colors whitespace-nowrap shrink-0"
            >
              {user ? user.name.split(' ')[0] : 'Sign In'}
            </button>
          </nav>

          {/* Zone 3: Single Primary Basket CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              className="min-h-[40px] px-3.5 sm:px-4 rounded-xl bg-[#15803D] text-white font-bold text-xs sm:text-sm inline-flex items-center gap-2 hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-4 h-4 text-[#FACC15]" />
              <span>Basket</span>
              {totalCartCount > 0 && (
                <span className="font-mono tabular-nums text-[#FEF08A]">
                  ({totalCartCount}) · {formatINR(totalCartValue)}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      {screen === 'orders' && user ? (
        <CustomerOrdersView
          user={user}
          locations={locations}
          initialTab={customerSubTab}
          onAddToCart={handleAddToCart}
          onRefreshWishlist={() => syncUserState(user)}
          onLogout={handleLogout}
        />
      ) : (
        <main className="flex-1 pb-24 md:pb-12">
          {/* Storefront Utility Strip: Location Selector + Search + Language + Install */}
          <section className="bg-white border-b border-[#E5EEE5]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
              {/* Location Button */}
              <button
                type="button"
                onClick={() => setLocationModalOpen(true)}
                className="min-h-[44px] px-3.5 rounded-xl bg-[#F2F7F1] border border-[#D8E5D8] hover:border-[#15803D] flex items-center justify-between lg:justify-start gap-2.5 text-left transition-colors shrink-0"
              >
                <MapPin className="w-4 h-4 text-[#15803D] shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] text-[#4B5E4F] leading-none">Delivering to</div>
                  <div className="text-xs sm:text-sm font-bold text-[#111C14] flex items-center gap-1 mt-0.5 truncate">
                    <span>
                      {selectedLocation
                        ? `${selectedLocation.name_en} (${selectedLocation.name_ta})`
                        : 'Select Town'}
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
                  </div>
                </div>
                {selectedLocation && (
                  <span className="text-[11px] font-semibold text-[#15803D] whitespace-nowrap pl-2 border-l border-[#D8E5D8]">
                    {selectedLocation.is_active === 1
                      ? selectedLocation.estimated_minutes
                      : 'Unavailable'}
                  </span>
                )}
              </button>

              {/* Live Product Search */}
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#4B5E4F] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Ponni rice, biriyani, tomato, murukku, milk (தமிழ் / English)..."
                  className="w-full min-h-[44px] pl-10 pr-10 rounded-xl border border-[#D4E1D4] bg-[#FAFDF9] text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#15803D]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#4B5E4F]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Language & PWA Controls */}
              <div className="flex items-center justify-between lg:justify-end gap-2 shrink-0">
                <div className="inline-flex items-center bg-[#F2F7F1] p-1 rounded-xl border border-[#DCE6DC]">
                  <Languages className="w-3.5 h-3.5 text-[#15803D] ml-2 mr-1" />
                  {(
                    [
                      { id: 'both', label: 'EN+த' },
                      { id: 'en', label: 'EN' },
                      { id: 'ta', label: 'தமிழ்' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setLang(opt.id)}
                      className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                        lang === opt.id ? 'bg-white text-[#14532D] shadow-xs' : 'text-[#4B5E4F]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <PWAInstallButton compact />
              </div>
            </div>
          </section>

          {/* HERO SECTION (Hidden when actively searching so products appear immediately) */}
          {!searchQuery.trim() && selectedCategorySlug === 'all' && (
            <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7">
              <div className="rounded-3xl bg-[#14532D] text-white overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
                <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
                  <div className="space-y-3">
                    <div className="text-xs sm:text-sm font-semibold text-[#FACC15]">
                      உங்கள் ஊர், உங்கள் சேவை! · Multi-Town Tamil Nadu Delivery
                    </div>
                    <h1
                      className="text-3xl sm:text-4xl lg:text-[44px] font-extrabold tracking-tight leading-[1.12]"
                      style={{ textWrap: 'balance' }}
                    >
                      Fresh Groceries, Hot Food & Daily Essentials at Your Doorstep
                    </h1>
                    <p className="text-sm sm:text-base text-white/85 max-w-xl leading-relaxed">
                      Order from 340+ everyday staples across Edappadi, Poolampatti, Sankagiri,
                      Konganapuram, and Jalakandapuram with simple Cash on Delivery.
                    </p>
                  </div>

                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          productsSectionRef.current?.scrollIntoView({ behavior: 'smooth' })
                        }
                        className="min-h-[46px] px-6 rounded-xl bg-[#FACC15] text-[#111C14] font-bold text-sm hover:bg-[#EAB308] inline-flex items-center gap-2 transition-colors"
                      >
                        <span>Shop Now</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setLocationModalOpen(true)}
                        className="min-h-[46px] px-5 rounded-xl bg-white/12 text-white border border-white/20 font-semibold text-sm hover:bg-white/20 inline-flex items-center gap-2 transition-colors"
                      >
                        <MapPin className="w-4 h-4 text-[#FACC15]" />
                        <span>5 Delivery Towns</span>
                      </button>
                    </div>

                    {/* Clean unboxed trust metadata */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/80">
                      <span className="inline-flex items-center gap-1">
                        <Banknote className="w-3.5 h-3.5 text-[#FACC15]" />
                        Cash on Delivery Only
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#FACC15]" />
                        {selectedLocation?.estimated_minutes || '20-40 mins'} Delivery
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        Free delivery above {formatINR(selectedLocation?.free_delivery_above || 399)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5 relative min-h-[210px] lg:min-h-full">
                  <img
                    src={HERO_IMG}
                    alt="Fresh Tamil Nadu groceries, vegetables, Ponni rice, and milk basket from EDAPPADI EXPRESS"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#14532D]/55 via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#14532D]/40 lg:to-transparent" />
                </div>
              </div>

              {/* 5 Towns Quick Selector Strip */}
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {locations.map((loc) => {
                  const active = selectedLocation?.id === loc.id;
                  const enabled = loc.is_active === 1;
                  return (
                    <button
                      key={loc.id}
                      type="button"
                      disabled={!enabled}
                      onClick={() => {
                        setSelectedLocation(loc);
                        showToast(`Delivery town set to ${loc.name_en}`);
                      }}
                      className={`rounded-2xl border p-3 text-left flex items-center gap-2.5 transition-colors ${
                        !enabled
                          ? 'bg-[#F1F3F1] border-[#E2E6E2] opacity-60 cursor-not-allowed'
                          : active
                          ? 'bg-[#F0FDF4] border-[#15803D]'
                          : 'bg-white border-[#E1EAE1] hover:border-[#15803D]'
                      }`}
                    >
                      <TownArtIcon iconKey={loc.icon_key} className="w-7 h-7 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#111C14] truncate">
                          {loc.name_en}
                        </div>
                        <div className="text-[11px] text-[#15803D] truncate">{loc.name_ta}</div>
                        <div className="text-[10px] text-[#4B5E4F] tabular-nums">
                          {enabled ? `${loc.estimated_minutes} · ${formatINR(loc.delivery_charge)}` : 'Unavailable'}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* 14 CATEGORY ICONS GRID */}
          <section
            ref={categoriesSectionRef}
            className="max-w-7xl mx-auto px-4 sm:px-6 pt-7 sm:pt-9"
          >
            <div className="flex items-end justify-between gap-4 mb-4">
              <div>
                <h2 className="text-lg sm:text-2xl font-extrabold text-[#111C14] tracking-tight">
                  Shop by Category · வகைகள்
                </h2>
                <p className="text-xs sm:text-sm text-[#4B5E4F]">
                  Tap any category icon to browse verified demo catalog items
                </p>
              </div>
              {selectedCategorySlug !== 'all' && (
                <button
                  type="button"
                  onClick={() => setSelectedCategorySlug('all')}
                  className="text-xs font-bold text-[#15803D] hover:underline whitespace-nowrap"
                >
                  View All Categories
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-7 gap-2.5 sm:gap-3">
              {categories.map((cat) => {
                const isActive = selectedCategorySlug === cat.slug;
                const names = formatDualName(cat.name_en, cat.name_ta);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleSelectCategory(isActive ? 'all' : cat.slug)}
                    className={`rounded-2xl border p-3 flex flex-col items-center text-center gap-1.5 transition-all ${
                      isActive
                        ? 'bg-[#14532D] border-[#14532D] text-white shadow-sm'
                        : 'bg-white border-[#E1EAE1] hover:border-[#15803D] hover:-translate-y-0.5 text-[#111C14]'
                    }`}
                  >
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                        isActive ? 'bg-white' : 'bg-[#F4F8F3]'
                      }`}
                    >
                      <CategoryArtIcon iconKey={cat.icon_key} className="w-8 h-8" />
                    </div>
                    <div className="text-xs font-bold leading-tight line-clamp-1">
                      {names.primary}
                    </div>
                    {names.secondary && (
                      <div
                        className={`text-[10px] leading-tight line-clamp-1 ${
                          isActive ? 'text-[#FEF08A]' : 'text-[#15803D]'
                        }`}
                      >
                        {names.secondary}
                      </div>
                    )}
                    <div
                      className={`text-[10px] tabular-nums ${
                        isActive ? 'text-white/75' : 'text-[#647868]'
                      }`}
                    >
                      {cat.product_count} items
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* PRODUCT CATALOG GRID */}
          <section
            ref={productsSectionRef}
            className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 sm:pt-10"
          >
            {/* Header & Filter Toolbar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-[#E3ECE3]">
              <div>
                <h2 className="text-lg sm:text-2xl font-extrabold text-[#111C14] tracking-tight">
                  {selectedCategorySlug === 'all'
                    ? searchQuery.trim()
                      ? `Search Results for "${searchQuery.trim()}"`
                      : 'All Essentials & Daily Fresh'
                    : (() => {
                        const c = categories.find((x) => x.slug === selectedCategorySlug);
                        return c ? `${c.name_en} · ${c.name_ta}` : 'Products';
                      })()}
                </h2>
                <p className="text-xs text-[#4B5E4F] mt-0.5 tabular-nums">
                  {products.length} products available
                  {selectedLocation ? ` in ${selectedLocation.name_en}` : ''} · Demo prices listed
                  until local shop verification
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex bg-[#EEF4ED] p-1 rounded-xl">
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'featured', label: 'Popular' },
                      { id: 'deals', label: 'Offers' },
                      { id: 'instock', label: 'In Stock' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFilterMode(f.id)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                        filterMode === f.id
                          ? 'bg-white text-[#14532D] shadow-xs'
                          : 'text-[#4B5E4F] hover:text-[#111C14]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <select
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(
                      e.target.value as 'featured' | 'price_asc' | 'price_desc' | 'discount'
                    )
                  }
                  aria-label="Sort products"
                  className="min-h-[38px] rounded-xl border border-[#D4E1D4] bg-white px-3 text-xs font-semibold text-[#233327]"
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="discount">Highest Savings</option>
                </select>
              </div>
            </div>

            {/* Unavailable Town Notice */}
            {locationUnavailable ? (
              <div className="mt-6 rounded-3xl bg-white border border-[#FECACA] p-8 text-center space-y-3">
                <MapPin className="w-10 h-10 text-[#B91C1C] mx-auto" />
                <h3 className="text-lg font-bold text-[#111C14]">
                  Delivery Temporarily Unavailable in {selectedLocation?.name_en}
                </h3>
                <p className="text-sm text-[#4B5E4F] max-w-md mx-auto">
                  Our Admin team has temporarily paused delivery in this service zone. Choose
                  another active nearby town to continue shopping.
                </p>
                <button
                  type="button"
                  onClick={() => setLocationModalOpen(true)}
                  className="min-h-[44px] px-5 rounded-xl bg-[#15803D] text-white text-sm font-bold"
                >
                  Choose Another Town
                </button>
              </div>
            ) : catalogLoading ? (
              <div className="mt-5 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div
                    key={i}
                    className="rounded-2xl bg-white border border-[#E3ECE3] h-72 animate-pulse"
                  />
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="mt-6 rounded-3xl bg-white border border-[#DCE6DC] p-10 text-center space-y-3">
                <Search className="w-9 h-9 text-[#15803D] mx-auto" />
                <h3 className="text-base font-bold text-[#111C14]">No matching products found</h3>
                <p className="text-sm text-[#4B5E4F]">
                  Try searching another English or Tamil item name, or reset your category filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategorySlug('all');
                    setSearchQuery('');
                    setFilterMode('all');
                  }}
                  className="min-h-[42px] px-5 rounded-xl bg-[#15803D] text-white text-xs font-bold"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <>
                {/* 2-Column Mobile Grid -> 3/4-Column Desktop Grid */}
                <div className="mt-5 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
                  {products.slice(0, visibleCount).map((prod) => {
                    const qty = cartQtyMap.get(prod.id) || 0;
                    const wished = wishlistIds.has(prod.id);
                    const names = formatDualName(prod.name_en, prod.name_ta);
                    const outOfStock = prod.stock <= 0;

                    return (
                      <article
                        key={prod.id}
                        className="rounded-2xl bg-white border border-[#E1EAE1] overflow-hidden flex flex-col hover:border-[#B6D4B8] hover:-translate-y-0.5 transition-all"
                      >
                        <div className="aspect-[4/3] bg-[#F4F8F3] relative overflow-hidden">
                          <ResilientProductImage
                            src={prod.image_url}
                            alt={prod.name_en}
                            iconKey={prod.category_icon_key}
                          />
                          <button
                            type="button"
                            onClick={() => handleToggleWishlist(prod.id)}
                            aria-label={wished ? 'Remove from wishlist' : 'Save to wishlist'}
                            className={`absolute top-2 right-2 w-9 h-9 rounded-full flex items-center justify-center transition-colors shadow-xs ${
                              wished
                                ? 'bg-[#FEF2F2] text-[#DC2626]'
                                : 'bg-white/90 text-[#4B5E4F] hover:text-[#DC2626]'
                            }`}
                          >
                            <Heart className={`w-4 h-4 ${wished ? 'fill-current' : ''}`} />
                          </button>
                        </div>

                        <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between gap-2.5">
                          <div>
                            <div className="text-[11px] text-[#4B5E4F] flex items-center gap-1.5 truncate">
                              <span>{prod.category_name_en}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-medium text-[#233327]">{prod.unit}</span>
                            </div>

                            <h3 className="mt-1 text-sm sm:text-[15px] font-bold text-[#111C14] leading-snug line-clamp-2">
                              {names.primary}
                            </h3>
                            {names.secondary && (
                              <div className="text-xs text-[#15803D] font-medium line-clamp-1 mt-0.5">
                                {names.secondary}
                              </div>
                            )}

                            <div className="mt-1.5 text-[11px] text-[#5F7363] flex items-center gap-1.5">
                              <span>{outOfStock ? 'Out of Stock' : 'In Stock'}</span>
                              {prod.is_demo_price === 1 && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>Demo price</span>
                                </>
                              )}
                              {prod.discount_percent > 0 && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-[#15803D] font-semibold">
                                    Save {prod.discount_percent}%
                                  </span>
                                </>
                              )}
                            </div>
                          </div>

                          <div className="pt-2 border-t border-[#EFF4EF] flex items-center justify-between gap-2">
                            <div className="tabular-nums">
                              <div className="text-sm sm:text-base font-extrabold text-[#14532D] font-mono leading-none">
                                {formatINR(prod.price)}
                              </div>
                              {prod.mrp > prod.price && (
                                <div className="text-[11px] text-[#6B7D6F] line-through font-mono mt-0.5">
                                  {formatINR(prod.mrp)}
                                </div>
                              )}
                            </div>

                            {outOfStock ? (
                              <span className="text-xs font-semibold text-[#B91C1C]">Sold Out</span>
                            ) : qty === 0 ? (
                              <button
                                type="button"
                                onClick={() => handleAddToCart(prod)}
                                className="min-h-[38px] px-3.5 sm:px-4 rounded-xl bg-[#15803D] text-white text-xs font-bold hover:bg-[#166534] transition-colors whitespace-nowrap"
                              >
                                Add
                              </button>
                            ) : (
                              <div className="inline-flex items-center rounded-xl bg-[#14532D] text-white p-0.5">
                                <button
                                  type="button"
                                  onClick={() => handleUpdateCartQty(prod.id, qty - 1)}
                                  aria-label="Decrease quantity"
                                  className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/15"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="w-6 text-center text-xs font-bold font-mono tabular-nums">
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  disabled={qty >= prod.stock}
                                  onClick={() => handleUpdateCartQty(prod.id, qty + 1)}
                                  aria-label="Increase quantity"
                                  className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/15 disabled:opacity-40"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>

                {visibleCount < products.length && (
                  <div className="mt-7 flex justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((c) => c + 36)}
                      className="min-h-[44px] px-6 rounded-xl bg-white border border-[#15803D] text-[#14532D] font-bold text-sm hover:bg-[#F0FDF4]"
                    >
                      Load More Products ({products.length - visibleCount} remaining)
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        </main>
      )}

      {/* CLEAN FOOTER WITH ROLE PORTAL ACCESS */}
      <footer className="bg-white border-t border-[#E1EAE1] pb-20 md:pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-[#4B5E4F]">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5">
              <img
                src="/logo.png"
                alt="EDAPPADI EXPRESS Logo"
                className="w-10 h-10 rounded-xl object-contain"
              />
              <div>
                <div className="font-display font-extrabold text-sm text-[#14532D]">
                  EDAPPADI EXPRESS
                </div>
                <div className="text-[#15803D] font-semibold">உங்கள் ஊர், உங்கள் சேவை!</div>
              </div>
            </div>
            <p className="leading-relaxed">
              Multi-town online grocery, vegetables, hot South Indian food, bakery, dairy, and
              household delivery across Salem District with simple Cash on Delivery.
            </p>
          </div>

          <div className="space-y-2">
            <div className="font-bold text-[#111C14] text-sm">Service Towns</div>
            <div className="flex flex-wrap gap-x-2 gap-y-1">
              {locations.map((l, idx) => (
                <React.Fragment key={l.id}>
                  <button
                    type="button"
                    onClick={() => {
                      if (l.is_active === 1) {
                        setSelectedLocation(l);
                        setScreen('store');
                      }
                    }}
                    className="hover:text-[#15803D] font-medium"
                  >
                    {l.name_en} ({l.name_ta})
                  </button>
                  {idx < locations.length - 1 && <span aria-hidden="true">·</span>}
                </React.Fragment>
              ))}
            </div>
            <p className="text-[11px]">
              Note: Catalog items display clearly labelled demo prices until verified with local
              partner shops.
            </p>
          </div>

          <div className="space-y-2.5">
            <div className="font-bold text-[#111C14] text-sm">Portals & App Access</div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => openRolePortal('customer')}
                className="min-h-[38px] px-3 rounded-xl border border-[#D4E1D4] text-[#14532D] font-semibold hover:bg-[#F0FDF4] inline-flex items-center gap-1.5"
              >
                <User className="w-3.5 h-3.5" />
                Customer Login
              </button>
              <button
                type="button"
                onClick={() => openRolePortal('delivery')}
                className="min-h-[38px] px-3 rounded-xl border border-[#D4E1D4] text-[#14532D] font-semibold hover:bg-[#F0FDF4] inline-flex items-center gap-1.5"
              >
                <Truck className="w-3.5 h-3.5" />
                Delivery Partner
              </button>
              <button
                type="button"
                onClick={() => openRolePortal('admin')}
                className="min-h-[38px] px-3 rounded-xl border border-[#D4E1D4] text-[#14532D] font-semibold hover:bg-[#F0FDF4] inline-flex items-center gap-1.5"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Admin Console
              </button>
            </div>
            <div className="pt-1">
              <PWAInstallButton compact />
            </div>
          </div>
        </div>
      </footer>

      {/* MOBILE THUMB-ZONE BOTTOM TAB BAR */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#DDE7DD] pb-safe"
      >
        <div className="grid grid-cols-5 h-14">
          <button
            type="button"
            onClick={() => setScreen('store')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
              screen === 'store' ? 'text-[#15803D]' : 'text-[#5C7060]'
            }`}
          >
            <Home className="w-5 h-5" />
            <span>Home</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setScreen('store');
              setTimeout(() => {
                categoriesSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
              }, 40);
            }}
            className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-[#5C7060]"
          >
            <Grid2x2 className="w-5 h-5" />
            <span>Categories</span>
          </button>

          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-[#14532D] relative"
          >
            <ShoppingBag className="w-5 h-5" />
            <span>Cart {totalCartCount > 0 ? `(${totalCartCount})` : ''}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (!user) openRolePortal('customer');
              else if (user.role === 'admin') setScreen('admin');
              else if (user.role === 'delivery') setScreen('delivery');
              else {
                setCustomerSubTab('orders');
                setScreen('orders');
              }
            }}
            className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
              screen === 'orders' ? 'text-[#15803D]' : 'text-[#5C7060]'
            }`}
          >
            <Package className="w-5 h-5" />
            <span>Orders</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (!user) openRolePortal('customer');
              else if (user.role === 'admin') setScreen('admin');
              else if (user.role === 'delivery') setScreen('delivery');
              else {
                setCustomerSubTab('addresses');
                setScreen('orders');
              }
            }}
            className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-[#5C7060]"
          >
            <User className="w-5 h-5" />
            <span>{user ? 'Account' : 'Login'}</span>
          </button>
        </div>
      </nav>

      {/* Subtle Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-16 md:bottom-5 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-[#14532D] text-white px-4 py-2.5 text-xs font-semibold shadow-lg whitespace-nowrap">
          {toastMsg}
        </div>
      )}

      {/* Modals & Drawers */}
      <AuthModal
        open={authModalOpen}
        initialRole={authInitialRole}
        locations={locations}
        selectedLocationId={selectedLocation?.id || null}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
      />

      <LocationSelectorModal
        open={locationModalOpen}
        locations={locations}
        selectedLocationId={selectedLocation?.id || null}
        canClose={true}
        onSelect={(loc) => {
          setSelectedLocation(loc);
          setLocationModalOpen(false);
          showToast(`Delivery town set to ${loc.name_en}`);
        }}
        onClose={() => setLocationModalOpen(false)}
      />

      <CartCheckoutModal
        open={cartDrawerOpen}
        user={user}
        cart={cart}
        selectedLocation={selectedLocation}
        locations={locations}
        onClose={() => setCartDrawerOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onClearCart={() => setCart([])}
        onOpenAuth={() => {
          setCartDrawerOpen(false);
          setAuthInitialRole('customer');
          setAuthModalOpen(true);
        }}
        onChangeLocation={() => setLocationModalOpen(true)}
        onOrderPlaced={(orderNo) => {
          showToast(`Order ${orderNo} confirmed!`);
          setCustomerSubTab('orders');
          setScreen('orders');
        }}
      />

      <OfflineIndicator />
    </div>
  );
}
