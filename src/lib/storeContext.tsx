import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { DEFAULT_CUSTOM_PAGES, DEFAULT_PRODUCTS, DEFAULT_SETTINGS } from '../data/seedStore';
import type { CustomPage, StoreProduct, StoreSettings } from '../types/store';
import {
  flushPendingFirestoreQueue,
  loadPublicStorefrontFromFirestore,
  pushProductLikeToFirestore,
  pushVisitorStatToFirestore,
} from './firebase';

export interface CartEntry {
  productId: string;
  quantity: number;
}

interface StoreContextValue {
  settings: StoreSettings;
  products: StoreProduct[];
  customPages: CustomPage[];
  likeCounts: Record<string, number>;
  wishlistIds: string[];
  cart: CartEntry[];
  cartItemsDetailed: Array<{ product: StoreProduct; quantity: number }>;
  cartCount: number;
  cartSubtotal: number;
  currentPath: string;
  navigate: (path: string) => void;
  addToCart: (productId: string, qty?: number, openDrawer?: boolean) => void;
  updateCartQuantity: (productId: string, qty: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  searchOpen: boolean;
  setSearchOpen: (v: boolean) => void;
  wishlistOpen: boolean;
  setWishlistOpen: (v: boolean) => void;
  cartOpen: boolean;
  setCartOpen: (v: boolean) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  refreshStorefront: () => Promise<void>;
  setSettings: (s: StoreSettings) => void;
  setProducts: (p: StoreProduct[]) => void;
  setCustomPages: (cp: CustomPage[]) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_KEY = 'lilac_maroc_cart_v1';
const WISHLIST_KEY = 'lilac_maroc_wishlist_v1';
const VISITOR_KEY = 'lilac_maroc_visitor_id_v1';
const CACHE_KEY = 'veloura_maroc_bootstrap_cache_v2';

function getOrCreateVisitorId(): string {
  try {
    const existing = localStorage.getItem(VISITOR_KEY);
    if (existing) return existing;
    const created = `vis-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(VISITOR_KEY, created);
    return created;
  } catch {
    return `vis-${Date.now()}`;
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [settings, setSettingsState] = useState<StoreSettings>(() => {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as { settings?: StoreSettings };
        if (parsed.settings) return parsed.settings;
      }
    } catch {
      // Ignore cache read error
    }
    return DEFAULT_SETTINGS;
  });

  const [products, setProductsState] = useState<StoreProduct[]>(() => {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as { products?: StoreProduct[] };
        if (Array.isArray(parsed.products) && parsed.products.length > 0) return parsed.products;
      }
    } catch {
      // Ignore cache read error
    }
    return DEFAULT_PRODUCTS;
  });

  const [customPages, setCustomPagesState] = useState<CustomPage[]>(() => {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as { customPages?: CustomPage[] };
        if (Array.isArray(parsed.customPages) && parsed.customPages.length > 0) {
          return parsed.customPages;
        }
      }
    } catch {
      // Ignore cache read error
    }
    return DEFAULT_CUSTOM_PAGES;
  });

  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});
  const [currentPath, setCurrentPath] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname || '/' : '/'
  );

  const latestRef = useRef({ settings, products, customPages });
  latestRef.current = { settings, products, customPages };

  const persistSnapshotCache = useCallback(
    (next: {
      settings?: StoreSettings;
      products?: StoreProduct[];
      customPages?: CustomPage[];
    }) => {
      try {
        const existingRaw = localStorage.getItem(CACHE_KEY);
        const existing = existingRaw ? (JSON.parse(existingRaw) as Record<string, unknown>) : {};
        localStorage.setItem(
          CACHE_KEY,
          JSON.stringify({
            settings: next.settings ?? existing.settings ?? latestRef.current.settings,
            products: next.products ?? existing.products ?? latestRef.current.products,
            customPages: next.customPages ?? existing.customPages ?? latestRef.current.customPages,
          })
        );
      } catch {
        // Ignore storage quota
      }
    },
    []
  );

  const setSettings = useCallback(
    (next: StoreSettings) => {
      latestRef.current.settings = next;
      setSettingsState(next);
      persistSnapshotCache({ settings: next });
    },
    [persistSnapshotCache]
  );

  const setProducts = useCallback(
    (next: StoreProduct[]) => {
      latestRef.current.products = next;
      setProductsState(next);
      persistSnapshotCache({ products: next });
    },
    [persistSnapshotCache]
  );

  const setCustomPages = useCallback(
    (next: CustomPage[]) => {
      latestRef.current.customPages = next;
      setCustomPagesState(next);
      persistSnapshotCache({ customPages: next });
    },
    [persistSnapshotCache]
  );

  const [cart, setCart] = useState<CartEntry[]>(() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      return raw ? (JSON.parse(raw) as CartEntry[]) : [];
    } catch {
      return [];
    }
  });

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [searchOpen, setSearchOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const refreshStorefront = useCallback(async () => {
    let nextSettings: StoreSettings | null = null;
    let nextProducts: StoreProduct[] | null = null;
    let nextCustomPages: CustomPage[] | null = null;

    try {
      const res = await fetch('/api/store/bootstrap', { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as {
          settings: StoreSettings;
          products: StoreProduct[];
          customPages: CustomPage[];
          likeCounts: Record<string, number>;
        };
        if (data.settings) nextSettings = data.settings;
        if (Array.isArray(data.products)) nextProducts = data.products;
        if (Array.isArray(data.customPages)) nextCustomPages = data.customPages;
        if (data.likeCounts) setLikeCounts(data.likeCounts);
      }
    } catch {
      // Offline fallback uses cached state
    }

    try {
      const cloud = await loadPublicStorefrontFromFirestore();
      const cloudTs = cloud.settings?.updatedAt
        ? new Date(cloud.settings.updatedAt).getTime()
        : 0;
      const localTs = nextSettings?.updatedAt
        ? new Date(nextSettings.updatedAt).getTime()
        : 0;

      // Only apply cloud settings if genuinely strictly newer (> 1.5s skew protection) than authoritative server JSON
      if (cloud.settings && cloud.settings.storeName && cloudTs > localTs + 1500) {
        nextSettings = { ...(nextSettings || DEFAULT_SETTINGS), ...cloud.settings } as StoreSettings;
      }

      if (nextProducts && cloud.products.length > 0) {
        const mergedMap = new Map(nextProducts.map((p) => [p.id, p]));
        for (const cp of cloud.products) {
          const prev = mergedMap.get(cp.id);
          if (!prev || new Date(cp.updatedAt).getTime() > new Date(prev.updatedAt).getTime() + 1500) {
            mergedMap.set(cp.id, cp);
          }
        }
        nextProducts = Array.from(mergedMap.values());
      }

      if (nextCustomPages && cloud.customPages.length > 0) {
        const pageMap = new Map(nextCustomPages.map((p) => [p.id, p]));
        for (const cpage of cloud.customPages) {
          const prev = pageMap.get(cpage.id);
          if (!prev || new Date(cpage.updatedAt).getTime() > new Date(prev.updatedAt).getTime() + 1500) {
            pageMap.set(cpage.id, cpage);
          }
        }
        nextCustomPages = Array.from(pageMap.values());
      }
    } catch {
      // Ignore silent cloud fallback error
    }

    if (nextSettings) setSettingsState(nextSettings);
    if (nextProducts) setProductsState(nextProducts);
    if (nextCustomPages) setCustomPagesState(nextCustomPages);

    if (nextSettings || nextProducts || nextCustomPages) {
      try {
        localStorage.setItem(
          CACHE_KEY,
          JSON.stringify({
            settings: nextSettings || settings,
            products: nextProducts || products,
            customPages: nextCustomPages || customPages,
          })
        );
      } catch {
        // Ignore storage quota
      }
    }
  }, []);

  useEffect(() => {
    void refreshStorefront();
  }, [refreshStorefront]);

  // Listen to browser navigation
  useEffect(() => {
    const onPop = () => {
      setCurrentPath(window.location.pathname || '/');
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Online sync queue flush
  useEffect(() => {
    const onOnline = () => {
      void flushPendingFirestoreQueue();
      void refreshStorefront();
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [refreshStorefront]);

  // Persist cart & wishlist locally
  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // Ignore
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlistIds));
    } catch {
      // Ignore
    }
  }, [wishlistIds]);

  // Anonymous real visitor tracking per route change (skip /admin)
  useEffect(() => {
    if (currentPath.startsWith('/admin')) return;
    const visitorId = getOrCreateVisitorId();
    const width = window.innerWidth;
    const device: 'desktop' | 'mobile' | 'tablet' =
      width < 640 ? 'mobile' : width < 1024 ? 'tablet' : 'desktop';
    const visitId = `vis-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    void fetch('/api/visitors', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: visitId,
        visitorId,
        device,
        page: currentPath,
      }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { visit?: { id: string; visitorId: string; city: string; country: string; device: 'desktop' | 'mobile' | 'tablet'; page: string; createdAt: string } } | null) => {
        if (json?.visit) {
          void pushVisitorStatToFirestore(json.visit);
        }
      })
      .catch(() => undefined);
  }, [currentPath]);

  const navigate = useCallback((path: string) => {
    if (path.startsWith('#')) {
      const el = document.querySelector(path);
      el?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (path.startsWith('http://') || path.startsWith('https://')) {
      window.open(path, '_blank', 'noopener,noreferrer');
      return;
    }
    if (window.location.pathname !== path) {
      window.history.pushState(null, '', path);
      setCurrentPath(path);
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const addToCart = useCallback(
    (productId: string, qty = 1, openDrawer = true) => {
      setCart((prev) => {
        const existing = prev.find((c) => c.productId === productId);
        if (existing) {
          return prev.map((c) =>
            c.productId === productId ? { ...c, quantity: c.quantity + qty } : c
          );
        }
        return [...prev, { productId, quantity: qty }];
      });
      showToast('تمت إضافة المنتج إلى السلة');
      if (openDrawer) setCartOpen(true);
    },
    [showToast]
  );

  const updateCartQuantity = useCallback((productId: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((c) => c.productId !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((c) => (c.productId === productId ? { ...c, quantity: Math.min(20, qty) } : c))
    );
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((c) => c.productId !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const toggleWishlist = useCallback(
    (productId: string) => {
      const visitorId = getOrCreateVisitorId();
      const alreadyLiked = wishlistIds.includes(productId);
      const nextLiked = !alreadyLiked;

      setWishlistIds((prev) =>
        nextLiked ? [...prev, productId] : prev.filter((id) => id !== productId)
      );
      setLikeCounts((prev) => ({
        ...prev,
        [productId]: Math.max(0, (prev[productId] || 0) + (nextLiked ? 1 : -1)),
      }));
      showToast(nextLiked ? 'أُضيف إلى المفضلة' : 'أُزيل من المفضلة');

      const likeEvt = {
        id: `like-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        productId,
        visitorId,
        createdAt: new Date().toISOString(),
      };

      void fetch('/api/likes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, visitorId, liked: nextLiked }),
      }).catch(() => undefined);

      if (nextLiked) {
        void pushProductLikeToFirestore(likeEvt);
      }
    },
    [wishlistIds, showToast]
  );

  const cartItemsDetailed = useMemo(() => {
    return cart
      .map((entry) => {
        const product = products.find((p) => p.id === entry.productId);
        return product ? { product, quantity: entry.quantity } : null;
      })
      .filter((item): item is { product: StoreProduct; quantity: number } => item !== null);
  }, [cart, products]);

  const cartCount = useMemo(
    () => cartItemsDetailed.reduce((acc, item) => acc + item.quantity, 0),
    [cartItemsDetailed]
  );

  const cartSubtotal = useMemo(
    () => cartItemsDetailed.reduce((acc, item) => acc + item.product.price * item.quantity, 0),
    [cartItemsDetailed]
  );

  return (
    <StoreContext.Provider
      value={{
        settings,
        products,
        customPages,
        likeCounts,
        wishlistIds,
        cart,
        cartItemsDetailed,
        cartCount,
        cartSubtotal,
        currentPath,
        navigate,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        toggleWishlist,
        searchOpen,
        setSearchOpen,
        wishlistOpen,
        setWishlistOpen,
        cartOpen,
        setCartOpen,
        toastMessage,
        showToast,
        refreshStorefront,
        setSettings,
        setProducts,
        setCustomPages,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
