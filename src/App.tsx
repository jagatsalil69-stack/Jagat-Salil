import { onAuthStateChanged } from 'firebase/auth';
import { useEffect, useRef, useState } from 'react';
import { AuthModal } from './components/AuthModal';
import { CartDrawer } from './components/CartDrawer';
import { CartView } from './components/CartView';
import { CatalogView } from './components/CatalogView';
import { CheckoutView } from './components/CheckoutView';
import { Footer } from './components/Footer';
import { HomeView } from './components/HomeView';
import { InfoModal } from './components/InfoModal';
import { Navbar } from './components/Navbar';
import { PackageTrackingView } from './components/PackageTrackingView';
import { ProductDetailView } from './components/ProductDetailView';
import { SearchOverlay } from './components/SearchOverlay';
import { auth } from './firebase';
import {
  clearCartInFirestore,
  ensureUserProfile,
  fetchPrivateShippingProfile,
  mapFirebaseUserToAccount,
  removeCartItemFromFirestore,
  subscribeUserCart,
  subscribeUserOrders,
  upsertCartItemInFirestore,
} from './services/firebaseStore';
import {
  AppRoute,
  CartItem,
  InfoPageTopic,
  OrderConfirmation,
  PersistedOrder,
  Product,
  ProductSize,
  SavedShippingProfile,
  ShipmentTrackingRecord,
  UserAccount,
} from './types/store';
import {
  addItemToCart,
  calculateCartSummary,
  createCartItemId,
  removeCartItem,
  updateCartItemQuantity,
} from './utils/cart';
import { trackingRecordFromConfirmation } from './utils/tracking';

const CART_STORAGE_KEY = 'new_way_cart_v1';

export default function App() {
  const [route, setRoute] = useState<AppRoute>({ view: 'home' });
  const [searchTermForCatalog, setSearchTermForCatalog] = useState('');

  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const saved = window.localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [user, setUser] = useState<UserAccount | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [orders, setOrders] = useState<PersistedOrder[]>([]);
  const [savedShipping, setSavedShipping] = useState<SavedShippingProfile | null>(null);

  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [searchOverlayOpen, setSearchOverlayOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [infoTopic, setInfoTopic] = useState<InfoPageTopic>(null);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const [sessionTrackingOrders, setSessionTrackingOrders] = useState<
    ShipmentTrackingRecord[]
  >([]);

  const cartItemsRef = useRef<CartItem[]>(cartItems);
  cartItemsRef.current = cartItems;

  useEffect(() => {
    const handleQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [cartItems]);

  useEffect(() => {
    let unsubscribeCart: (() => void) | undefined;
    let unsubscribeOrders: (() => void) | undefined;
    let active = true;

    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (unsubscribeCart) {
        unsubscribeCart();
        unsubscribeCart = undefined;
      }
      if (unsubscribeOrders) {
        unsubscribeOrders();
        unsubscribeOrders = undefined;
      }

      if (!firebaseUser) {
        if (active) {
          setUser(null);
          setOrders([]);
          setSavedShipping(null);
          setAuthReady(true);
        }
        return;
      }

      const account = mapFirebaseUserToAccount(firebaseUser);
      if (active) {
        setUser(account);
      }

      try {
        await ensureUserProfile(firebaseUser);
        if (!active) return;

        // Migrate any guest cart items into the signed-in user's Firestore bag
        const localGuestItems = cartItemsRef.current;
        if (localGuestItems.length > 0) {
          await Promise.all(
            localGuestItems.map((item) =>
              upsertCartItemInFirestore(firebaseUser.uid, item)
            )
          );
        }

        const shipping = await fetchPrivateShippingProfile(firebaseUser.uid);
        if (active) {
          setSavedShipping(shipping);
        }

        unsubscribeCart = subscribeUserCart(firebaseUser.uid, (cloudItems) => {
          if (active) {
            setCartItems(cloudItems);
          }
        });

        unsubscribeOrders = subscribeUserOrders(firebaseUser.uid, (userOrders) => {
          if (active) {
            setOrders(userOrders);
          }
        });
      } catch (err) {
        console.error('Firebase user sync error:', err);
      } finally {
        if (active) {
          setAuthReady(true);
        }
      }
    });

    return () => {
      active = false;
      unsubscribeAuth();
      if (unsubscribeCart) unsubscribeCart();
      if (unsubscribeOrders) unsubscribeOrders();
    };
  }, []);

  const navigate = (nextRoute: AppRoute) => {
    setRoute(nextRoute);
    if (nextRoute.view !== 'catalog') {
      setSearchTermForCatalog('');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddToCart = (
    product: Product,
    size: ProductSize,
    quantity: number
  ) => {
    const nextCart = addItemToCart(cartItems, product, size, quantity);
    setCartItems(nextCart);
    setCartDrawerOpen(true);

    if (user?.uid) {
      const targetId = createCartItemId(product.id, size);
      const updatedItem = nextCart.find((i) => i.id === targetId);
      if (updatedItem) {
        void upsertCartItemInFirestore(user.uid, updatedItem);
      }
    }
  };

  const handleReorderItems = (
    entries: Array<{ product: Product; size: ProductSize; quantity: number }>,
    openBagDrawer = false
  ) => {
    let nextCart = cartItems;
    const touchedIds = new Set<string>();
    for (const entry of entries) {
      nextCart = addItemToCart(nextCart, entry.product, entry.size, entry.quantity);
      touchedIds.add(createCartItemId(entry.product.id, entry.size));
    }
    setCartItems(nextCart);
    if (openBagDrawer) {
      setCartDrawerOpen(true);
    }

    if (user?.uid) {
      for (const targetId of touchedIds) {
        const updatedItem = nextCart.find((i) => i.id === targetId);
        if (updatedItem) {
          void upsertCartItemInFirestore(user.uid, updatedItem);
        }
      }
    }
  };

  const handleUpdateQuantity = (itemId: string, nextQuantity: number) => {
    const nextCart = updateCartItemQuantity(cartItems, itemId, nextQuantity);
    setCartItems(nextCart);

    if (user?.uid) {
      if (nextQuantity <= 0) {
        void removeCartItemFromFirestore(user.uid, itemId);
      } else {
        const updatedItem = nextCart.find((i) => i.id === itemId);
        if (updatedItem) {
          void upsertCartItemInFirestore(user.uid, updatedItem);
        }
      }
    }
  };

  const handleRemoveItem = (itemId: string) => {
    setCartItems((prev) => removeCartItem(prev, itemId));
    if (user?.uid) {
      void removeCartItemFromFirestore(user.uid, itemId);
    }
  };

  const handleOrderComplete = (confirmation: OrderConfirmation) => {
    const previousItems = cartItems;
    setSessionTrackingOrders((prev) => [
      trackingRecordFromConfirmation(confirmation),
      ...prev.filter((o) => o.orderNumber !== confirmation.orderNumber),
    ]);
    setCartItems([]);
    if (user?.uid && previousItems.length > 0) {
      void clearCartInFirestore(user.uid, previousItems);
    }
  };

  const { totalItems } = calculateCartSummary(cartItems);

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAFA] text-[#111111]">
      {mapsQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <Navbar
        currentRoute={route}
        cartCount={totalItems}
        user={user}
        onNavigate={navigate}
        onOpenSearch={() => setSearchOverlayOpen(true)}
        onOpenCartDrawer={() => setCartDrawerOpen(true)}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      <main className="flex-1">
        {route.view === 'home' && <HomeView onNavigate={navigate} />}

        {route.view === 'catalog' && (
          <CatalogView
            initialGender={route.gender}
            initialHighlight={route.highlight}
            initialCategory={route.category}
            initialSearchQuery={searchTermForCatalog}
            onSelectProduct={(productId) =>
              navigate({ view: 'product', productId })
            }
            onGenderChange={(gender) =>
              setRoute({ view: 'catalog', gender, highlight: route.highlight })
            }
          />
        )}

        {route.view === 'product' && (
          <ProductDetailView
            productId={route.productId}
            onAddToCart={handleAddToCart}
            onNavigate={navigate}
          />
        )}

        {route.view === 'cart' && (
          <CartView
            items={cartItems}
            onUpdateQuantity={handleUpdateQuantity}
            onRemoveItem={handleRemoveItem}
            onNavigate={navigate}
          />
        )}

        {route.view === 'checkout' && (
          <CheckoutView
            items={cartItems}
            user={user}
            savedShipping={savedShipping}
            onAuthenticated={setUser}
            onOrderComplete={handleOrderComplete}
            onNavigate={navigate}
          />
        )}

        {route.view === 'track' && (
          <PackageTrackingView
            orders={orders}
            recentOrders={sessionTrackingOrders}
            initialOrderNumber={route.orderNumber}
            onNavigate={navigate}
          />
        )}
      </main>

      <Footer onNavigate={navigate} onOpenInfo={setInfoTopic} />

      <CartDrawer
        open={cartDrawerOpen}
        items={cartItems}
        onClose={() => setCartDrawerOpen(false)}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onNavigate={navigate}
      />

      <SearchOverlay
        open={searchOverlayOpen}
        onClose={() => setSearchOverlayOpen(false)}
        onSelectProduct={(productId) =>
          navigate({ view: 'product', productId })
        }
        onViewAllResults={(query) => {
          setSearchTermForCatalog(query);
          navigate({ view: 'catalog', gender: 'all' });
        }}
      />

      <AuthModal
        open={authModalOpen}
        user={user}
        orders={orders}
        authReady={authReady}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={setUser}
        onSignOut={() => {
          setUser(null);
          setOrders([]);
          setSavedShipping(null);
        }}
        onSelectProduct={(productId) =>
          navigate({ view: 'product', productId })
        }
        onReorderItems={handleReorderItems}
        onTrackOrder={(orderNumber) => navigate({ view: 'track', orderNumber })}
        onBrowseCatalog={() => navigate({ view: 'catalog', gender: 'all' })}
      />

      <InfoModal topic={infoTopic} onClose={() => setInfoTopic(null)} />
    </div>
  );
}
