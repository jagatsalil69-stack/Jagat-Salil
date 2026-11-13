import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronUp,
  LogOut,
  MapPin,
  Package,
  RotateCcw,
  ShoppingBag,
  X,
} from 'lucide-react';
import { PRODUCTS_CATALOG } from '../data/products';
import {
  cancelOrderInFirestore,
  signInWithGoogle,
  signOutFirebase,
} from '../services/firebaseStore';
import {
  PersistedOrder,
  PersistedOrderItem,
  Product,
  ProductSize,
  UserAccount,
} from '../types/store';
import { formatCurrency } from '../utils/catalog';
import {
  OrderStatusFilter,
  filterOrdersByStatus,
  formatOrderDateTime,
  getOrderStatusMeta,
  resolveReorderItem,
} from '../utils/orders';
import { ResilientImage } from './ResilientImage';

interface AuthModalProps {
  open: boolean;
  user: UserAccount | null;
  orders: PersistedOrder[];
  authReady: boolean;
  onClose: () => void;
  onAuthenticated: (account: UserAccount) => void;
  onSignOut: () => void;
  onSelectProduct: (productId: string) => void;
  onReorderItems: (
    entries: Array<{ product: Product; size: ProductSize; quantity: number }>,
    openBagDrawer?: boolean
  ) => void;
  onTrackOrder: (orderNumber: string) => void;
  onBrowseCatalog: () => void;
}

export function AuthModal({
  open,
  user,
  orders,
  authReady,
  onClose,
  onAuthenticated,
  onSignOut,
  onSelectProduct,
  onReorderItems,
  onTrackOrder,
  onBrowseCatalog,
}: AuthModalProps) {
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusFilter, setStatusFilter] = useState<OrderStatusFilter>('all');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [recentlyReorderedKey, setRecentlyReorderedKey] = useState<string | null>(null);
  const [cancellingOrderId, setCancellingOrderId] = useState<string | null>(null);

  useEffect(() => {
    if (open && orders.length > 0 && expandedOrderId === null) {
      setExpandedOrderId(orders[0].id);
    }
  }, [open, orders, expandedOrderId]);

  if (!open) return null;

  const filteredOrders = filterOrdersByStatus(orders, statusFilter);

  const handleGoogleSignIn = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      const account = await signInWithGoogle();
      onAuthenticated(account);
      onClose();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to sign in with Google.';
      if (message.includes('popup-closed-by-user')) {
        setError('Sign-in was cancelled. Please try again when ready.');
      } else if (message.includes('popup-blocked')) {
        setError(
          'Pop-up was blocked by your browser. Please allow pop-ups and try again.'
        );
      } else {
        setError('Google sign-in could not be completed. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      await signOutFirebase();
      onSignOut();
      onClose();
    } catch {
      setError('Could not sign out cleanly. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReorderSingleItem = (orderId: string, item: PersistedOrderItem, idx: number) => {
    const resolved = resolveReorderItem(item, PRODUCTS_CATALOG);
    if (!resolved) {
      setError('This garment is no longer available in the current seasonal catalog.');
      return;
    }
    setError(null);
    onReorderItems([{ ...resolved, quantity: 1 }], false);
    const key = `${orderId}:${item.productId}:${item.size}:${idx}`;
    setRecentlyReorderedKey(key);
    window.setTimeout(() => {
      setRecentlyReorderedKey((curr) => (curr === key ? null : curr));
    }, 1800);
  };

  const handleReorderWholeOrder = (order: PersistedOrder) => {
    const resolvedEntries = order.items
      .map((item) => resolveReorderItem(item, PRODUCTS_CATALOG))
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

    if (resolvedEntries.length === 0) {
      setError('None of the garments in this order are currently available.');
      return;
    }

    setError(null);
    onReorderItems(resolvedEntries, true);
    onClose();
  };

  const handleCancelOrder = async (orderId: string) => {
    setError(null);
    setCancellingOrderId(orderId);
    try {
      await cancelOrderInFirestore(orderId);
    } catch {
      setError('Unable to cancel this order right now. Please try again.');
    } finally {
      setCancellingOrderId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-4 py-6 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Account authentication and order history"
    >
      <div
        className={`flex max-h-[90vh] w-full flex-col overflow-hidden border border-[#E5E5E2] bg-[#FAFAFA] shadow-2xl ${
          user ? 'max-w-2xl' : 'max-w-md'
        }`}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#E5E5E2] bg-white px-6 py-5 sm:px-8">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#666664]">
              New Way Atelier
            </p>
            <h2 className="mt-1 font-serif text-2xl font-normal text-[#111111]">
              {user ? 'Account & Order History' : 'Client Sign In'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account dialog"
            className="flex h-9 w-9 items-center justify-center text-[#111111] transition-colors hover:bg-[#EFEFED]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-8">
          {user ? (
            <div className="space-y-6">
              {/* Signed-In Account Summary Bar */}
              <div className="flex flex-col justify-between gap-4 border border-[#E5E5E2] bg-white p-5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#666664]">
                    Signed In With Google
                  </p>
                  <p className="mt-1 text-base font-medium text-[#111111]">
                    {user.name}
                  </p>
                  <p className="text-xs text-[#555553]">{user.email}</p>
                </div>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleSignOut}
                  className="inline-flex h-10 items-center justify-center gap-2 border border-[#111111] px-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#111111] transition-colors hover:bg-[#111111] hover:text-white disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isSubmitting ? 'Signing Out...' : 'Sign Out'}</span>
                </button>
              </div>

              {/* Order History Toolbar & Filter Tabs */}
              <div>
                <div className="flex flex-col gap-3 border-b border-[#E5E5E2] pb-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-baseline gap-2.5">
                    <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#111111]">
                      Past Purchases
                    </h3>
                    <span className="text-xs text-[#666664] tabular-nums">
                      ({filteredOrders.length}{' '}
                      {filteredOrders.length === 1 ? 'order' : 'orders'})
                    </span>
                  </div>

                  {orders.length > 0 && (
                    <div
                      role="group"
                      aria-label="Filter orders by status"
                      className="inline-flex w-fit border border-[#E5E5E2] bg-[#F2F2F0] p-0.5"
                    >
                      {(
                        [
                          { id: 'all', label: 'All' },
                          { id: 'confirmed', label: 'Confirmed' },
                          { id: 'cancelled', label: 'Cancelled' },
                        ] as const
                      ).map((tab) => {
                        const active = statusFilter === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setStatusFilter(tab.id)}
                            className={`px-3 py-1 text-[11px] font-medium uppercase tracking-[0.1em] transition-colors whitespace-nowrap ${
                              active
                                ? 'bg-[#111111] text-white'
                                : 'text-[#555553] hover:text-[#111111]'
                            }`}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {error && (
                  <div className="mt-4 border border-[#9B2C2C]/30 bg-[#FFF5F5] p-3 text-xs text-[#9B2C2C]">
                    {error}
                  </div>
                )}

                {/* Empty States */}
                {orders.length === 0 ? (
                  <div className="mt-4 border border-[#E5E5E2] bg-white p-8 text-center">
                    <Package
                      className="mx-auto h-7 w-7 text-[#888884]"
                      aria-hidden="true"
                    />
                    <h4 className="mt-3 font-serif text-xl text-[#111111]">
                      No orders placed yet
                    </h4>
                    <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-[#666664]">
                      Completed checkouts under this account will appear here with tracking status, itemized garments, and one-click re-ordering.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onBrowseCatalog();
                      }}
                      className="mt-5 inline-flex h-10 items-center bg-[#111111] px-6 text-[11px] font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#2B2B29]"
                    >
                      Explore Collections
                    </button>
                  </div>
                ) : filteredOrders.length === 0 ? (
                  <div className="mt-4 border border-[#E5E5E2] bg-white p-6 text-center text-xs text-[#666664]">
                    No {statusFilter} orders found under this account.
                  </div>
                ) : (
                  <ul className="mt-4 space-y-4">
                    {filteredOrders.map((order) => {
                      const statusMeta = getOrderStatusMeta(order.status);
                      const isExpanded = expandedOrderId === order.id;

                      return (
                        <li
                          key={order.id}
                          className="border border-[#E5E5E2] bg-white"
                        >
                          {/* Order Card Summary Header */}
                          <div className="p-4 sm:p-5">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <div className="flex flex-wrap items-center gap-2.5">
                                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#111111] tabular-nums">
                                    <Package
                                      className="h-3.5 w-3.5 text-[#555553]"
                                      aria-hidden="true"
                                    />
                                    Order #{order.orderNumber}
                                  </span>
                                  <span
                                    className={`inline-flex items-center gap-1.5 border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] ${statusMeta.badgeClass}`}
                                  >
                                    <span
                                      className={`h-1.5 w-1.5 ${statusMeta.dotClass}`}
                                      aria-hidden="true"
                                    />
                                    {statusMeta.label}
                                  </span>
                                </div>

                                <p className="mt-1.5 text-xs text-[#666664]">
                                  Placed on{' '}
                                  <span className="text-[#333331]">
                                    {formatOrderDateTime(order.createdAtMs)}
                                  </span>{' '}
                                  ·{' '}
                                  <span className="tabular-nums">
                                    {order.totalItems}{' '}
                                    {order.totalItems === 1 ? 'garment' : 'garments'}
                                  </span>
                                </p>
                              </div>

                              <div className="text-right">
                                <p className="text-base font-semibold text-[#111111] tabular-nums">
                                  {formatCurrency(order.total)}
                                </p>
                                <p className="mt-0.5 text-[11px] uppercase tracking-[0.1em] text-[#666664]">
                                  {order.paymentMethod === 'cod'
                                    ? 'Cash on Delivery'
                                    : order.paymentMethod === 'gpay'
                                    ? 'Google Pay / UPI'
                                    : 'Card Payment'}
                                </p>
                              </div>
                            </div>

                            {/* Quick Action Strip */}
                            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#EFEFED] pt-3">
                              <button
                                type="button"
                                aria-expanded={isExpanded}
                                onClick={() =>
                                  setExpandedOrderId(isExpanded ? null : order.id)
                                }
                                className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#111111] hover:underline underline-offset-4"
                              >
                                <span>
                                  {isExpanded ? 'Hide Details' : 'View Order Details'}
                                </span>
                                {isExpanded ? (
                                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : (
                                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                              </button>

                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onClose();
                                    onTrackOrder(order.orderNumber);
                                  }}
                                  className="inline-flex items-center gap-1.5 border border-[#DCDCD8] bg-white px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.11em] text-[#111111] transition-colors hover:border-[#111111]"
                                >
                                  <MapPin className="h-3 w-3" aria-hidden="true" />
                                  <span>Track Package</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleReorderWholeOrder(order)}
                                  className="inline-flex items-center gap-1.5 border border-[#111111] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.11em] text-[#111111] transition-colors hover:bg-[#111111] hover:text-white"
                                >
                                  <ShoppingBag className="h-3 w-3" aria-hidden="true" />
                                  <span>Re-order All</span>
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* Expanded Order Line Items & Metadata */}
                          {isExpanded && (
                            <div className="border-t border-[#E5E5E2] bg-[#FAFAF8] px-4 py-4 sm:px-5">
                              <ul className="divide-y divide-[#E5E5E2]">
                                {order.items.map((item, idx) => {
                                  const catalogMatch = PRODUCTS_CATALOG.find(
                                    (p) => p.id === item.productId
                                  );
                                  const itemKey = `${order.id}:${item.productId}:${item.size}:${idx}`;
                                  const wasJustAdded = recentlyReorderedKey === itemKey;

                                  return (
                                    <li
                                      key={itemKey}
                                      className="flex items-start gap-3.5 py-3.5 first:pt-0 last:pb-0"
                                    >
                                      {/* Product Thumbnail */}
                                      <button
                                        type="button"
                                        aria-label={`View ${item.name} product page`}
                                        disabled={!catalogMatch}
                                        onClick={() => {
                                          if (catalogMatch) {
                                            onClose();
                                            onSelectProduct(catalogMatch.id);
                                          }
                                        }}
                                        className="aspect-[3/4] w-14 shrink-0 overflow-hidden bg-[#EFEFED] disabled:cursor-default"
                                      >
                                        {catalogMatch ? (
                                          <ResilientImage
                                            src={catalogMatch.images[0]}
                                            alt={item.name}
                                            className="h-full w-full object-cover object-top"
                                          />
                                        ) : (
                                          <div className="flex h-full w-full items-center justify-center text-[10px] uppercase text-[#888884]">
                                            Item
                                          </div>
                                        )}
                                      </button>

                                      {/* Item Info + Links */}
                                      <div className="min-w-0 flex-1">
                                        <div className="flex items-start justify-between gap-2">
                                          <div className="min-w-0">
                                            {catalogMatch ? (
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  onClose();
                                                  onSelectProduct(catalogMatch.id);
                                                }}
                                                className="group inline-flex items-center gap-1 text-left text-sm font-medium text-[#111111] hover:underline underline-offset-4"
                                              >
                                                <span className="truncate">
                                                  {item.name}
                                                </span>
                                                <ArrowUpRight
                                                  className="h-3.5 w-3.5 shrink-0 text-[#666664] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                                                  aria-hidden="true"
                                                />
                                              </button>
                                            ) : (
                                              <p className="truncate text-sm font-medium text-[#111111]">
                                                {item.name}
                                              </p>
                                            )}

                                            <p className="mt-0.5 text-xs text-[#666664] tabular-nums">
                                              Size {item.size} · Qty {item.quantity} ·{' '}
                                              {formatCurrency(item.price)} each
                                            </p>
                                          </div>

                                          <span className="shrink-0 text-sm font-medium text-[#111111] tabular-nums">
                                            {formatCurrency(item.price * item.quantity)}
                                          </span>
                                        </div>

                                        <div className="mt-2.5 flex flex-wrap items-center gap-3">
                                          {catalogMatch && (
                                            <>
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  handleReorderSingleItem(order.id, item, idx)
                                                }
                                                className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.1em] transition-colors ${
                                                  wasJustAdded
                                                    ? 'border-[#2F6B48] bg-[#F2F8F4] text-[#225438]'
                                                    : 'border-[#DCDCD8] bg-white text-[#111111] hover:border-[#111111]'
                                                }`}
                                              >
                                                {wasJustAdded ? (
                                                  <>
                                                    <Check className="h-3 w-3" aria-hidden="true" />
                                                    <span>Added to Bag</span>
                                                  </>
                                                ) : (
                                                  <>
                                                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                                                    <span>Re-order Item</span>
                                                  </>
                                                )}
                                              </button>

                                              <button
                                                type="button"
                                                onClick={() => {
                                                  onClose();
                                                  onSelectProduct(catalogMatch.id);
                                                }}
                                                className="text-[11px] font-medium uppercase tracking-[0.1em] text-[#555553] underline underline-offset-4 hover:text-[#111111]"
                                              >
                                                View Garment
                                              </button>
                                            </>
                                          )}
                                        </div>
                                      </div>
                                    </li>
                                  );
                                })}
                              </ul>

                              {/* Shipping Address & Financial Breakdown */}
                              <div className="mt-4 grid grid-cols-1 gap-4 border-t border-[#E5E5E2] pt-4 text-xs sm:grid-cols-2">
                                <div>
                                  <p className="inline-flex items-center gap-1 font-semibold uppercase tracking-[0.12em] text-[#666664]">
                                    <MapPin className="h-3 w-3" aria-hidden="true" />
                                    <span>Delivery Destination</span>
                                  </p>
                                  <p className="mt-1 font-medium text-[#111111]">
                                    {order.customerName}
                                  </p>
                                  <p className="mt-0.5 leading-relaxed text-[#555553]">
                                    {order.shippingAddress}
                                  </p>
                                  <p className="mt-1.5 text-[#666664]">
                                    Est. Delivery:{' '}
                                    <span className="text-[#111111]">
                                      {order.estimatedDelivery}
                                    </span>
                                  </p>
                                </div>

                                <dl className="space-y-1.5 border-t border-[#E5E5E2] pt-3 sm:border-t-0 sm:border-l sm:pl-4 sm:pt-0">
                                  <div className="flex justify-between text-[#555553]">
                                    <dt>Subtotal</dt>
                                    <dd className="tabular-nums">
                                      {formatCurrency(order.subtotal)}
                                    </dd>
                                  </div>
                                  <div className="flex justify-between text-[#555553]">
                                    <dt>Shipping</dt>
                                    <dd className="tabular-nums">
                                      {order.shipping === 0
                                        ? 'Complimentary'
                                        : formatCurrency(order.shipping)}
                                    </dd>
                                  </div>
                                  <div className="flex justify-between text-[#555553]">
                                    <dt>GST (12%)</dt>
                                    <dd className="tabular-nums">
                                      {formatCurrency(order.tax)}
                                    </dd>
                                  </div>
                                  <div className="flex justify-between border-t border-[#E5E5E2] pt-1.5 font-semibold text-[#111111]">
                                    <dt>Total Paid</dt>
                                    <dd className="tabular-nums">
                                      {formatCurrency(order.total)}
                                    </dd>
                                  </div>
                                </dl>
                              </div>

                              {order.status === 'confirmed' && (
                                <div className="mt-4 flex justify-end border-t border-[#EFEFED] pt-3">
                                  <button
                                    type="button"
                                    disabled={cancellingOrderId === order.id}
                                    onClick={() => handleCancelOrder(order.id)}
                                    className="text-[11px] font-medium uppercase tracking-[0.11em] text-[#9B2C2C] underline underline-offset-4 hover:text-[#742020] disabled:opacity-60"
                                  >
                                    {cancellingOrderId === order.id
                                      ? 'Cancelling...'
                                      : 'Cancel Order'}
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <p className="text-sm leading-relaxed text-[#444442]">
                Sign in with your Google account to sync your shopping bag across devices, save your Indian delivery details, and access your New Way order history.
              </p>

              {error && (
                <div className="border border-[#9B2C2C]/30 bg-[#FFF5F5] p-3 text-xs text-[#9B2C2C]">
                  {error}
                </div>
              )}

              <button
                type="button"
                disabled={isSubmitting || !authReady}
                onClick={handleGoogleSignIn}
                className="flex h-12 w-full items-center justify-center gap-3 bg-[#111111] px-6 text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#2B2B29] disabled:opacity-60"
              >
                <svg
                  className="h-4 w-4"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  fill="currentColor"
                >
                  <path d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81z" />
                </svg>
                <span>
                  {isSubmitting
                    ? 'Connecting Google...'
                    : !authReady
                    ? 'Initializing...'
                    : 'Continue with Google'}
                </span>
              </button>

              <p className="text-center text-xs text-[#666664]">
                You can also browse and place orders as a guest without signing in.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
