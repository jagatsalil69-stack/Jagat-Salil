import { FormEvent, useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, MapPin } from 'lucide-react';
import { storeApi } from '../services/api';
import { saveOrderToFirestore, signInWithGoogle } from '../services/firebaseStore';
import {
  AppRoute,
  CartItem,
  CheckoutErrors,
  CheckoutFormValues,
  OrderConfirmation,
  SavedShippingProfile,
  UserAccount,
} from '../types/store';
import { calculateCartSummary, validateCheckoutForm } from '../utils/cart';
import { formatCurrency } from '../utils/catalog';
import { GooglePayPaymentPanel } from './GooglePayPaymentPanel';
import { ResilientImage } from './ResilientImage';

interface CheckoutViewProps {
  items: CartItem[];
  user: UserAccount | null;
  savedShipping: SavedShippingProfile | null;
  onAuthenticated: (account: UserAccount) => void;
  onOrderComplete: (confirmation: OrderConfirmation) => void;
  onNavigate: (route: AppRoute) => void;
}

export function CheckoutView({
  items,
  user,
  savedShipping,
  onAuthenticated,
  onOrderComplete,
  onNavigate,
}: CheckoutViewProps) {
  const [formValues, setFormValues] = useState<CheckoutFormValues>({
    fullName: user?.name ?? '',
    email: user?.email ?? '',
    phone: '',
    address: '',
    city: '',
    postalCode: '',
    country: 'India',
    paymentMethod: 'card',
    cardLastFour: '',
    upiId: '',
    upiTransactionRef: '',
  });
  const [errors, setErrors] = useState<CheckoutErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<OrderConfirmation | null>(
    null
  );

  const summary = calculateCartSummary(items);

  useEffect(() => {
    setFormValues((prev) => ({
      ...prev,
      fullName: prev.fullName || user?.name || '',
      email: prev.email || user?.email || '',
      phone: prev.phone || savedShipping?.phone || '',
      address: prev.address || savedShipping?.address || '',
      city: prev.city || savedShipping?.city || '',
      postalCode: prev.postalCode || savedShipping?.postalCode || '',
      country: savedShipping?.country || prev.country || 'India',
    }));
  }, [user, savedShipping]);

  const handleFieldChange = (
    field: keyof CheckoutFormValues,
    value: string
  ) => {
    setFormValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const validationErrors = validateCheckoutForm(formValues);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await storeApi.submitOrder(items, formValues);
      if (user?.uid) {
        await saveOrderToFirestore(user.uid, result, user.email, formValues);
      }
      setConfirmation(result);
      onOrderComplete(result);
      window.scrollTo({ top: 0, behavior: 'instant' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickGoogleSignIn = async () => {
    try {
      const account = await signInWithGoogle();
      onAuthenticated(account);
    } catch {
      // Ignore user-cancelled sign-in popup during checkout
    }
  };

  if (confirmation) {
    return (
      <section
        aria-labelledby="order-confirmed-heading"
        className="mx-auto max-w-2xl px-4 py-14 sm:px-8"
      >
        <div className="border border-[#E5E5E2] bg-white p-8 sm:p-10">
          <div className="flex items-center gap-3 text-[#111111]">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-[0.16em]">
              Order Confirmed
            </span>
          </div>

          <h1
            id="order-confirmed-heading"
            className="mt-4 font-serif text-3xl font-normal text-[#111111] sm:text-4xl"
          >
            Thank you, {confirmation.customerName}
          </h1>
          <p className="mt-2 text-sm text-[#555553]">
            Order{' '}
            <strong className="font-semibold text-[#111111] tabular-nums">
              #{confirmation.orderNumber}
            </strong>{' '}
            has been received and is preparing for dispatch. A receipt has been
            sent to {confirmation.email}.
          </p>

          <dl className="mt-6 grid grid-cols-1 gap-4 border-y border-[#E5E5E2] py-5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs uppercase tracking-[0.12em] text-[#666664]">
                Shipping To
              </dt>
              <dd className="mt-1 text-[#111111]">
                {confirmation.shippingAddress}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-[0.12em] text-[#666664]">
                Estimated Delivery &amp; Payment
              </dt>
              <dd className="mt-1 text-[#111111]">
                {confirmation.estimatedDelivery} ({confirmation.placedAt}) ·{' '}
                {confirmation.paymentMethod === 'gpay'
                  ? 'Google Pay / UPI'
                  : confirmation.paymentMethod === 'cod'
                  ? 'Cash on Delivery'
                  : 'Card Payment'}
              </dd>
            </div>
          </dl>

          <ul className="divide-y divide-[#E5E5E2]">
            {confirmation.items.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between py-3 text-sm"
              >
                <span>
                  {item.product.name} · Size {item.size} × {item.quantity}
                </span>
                <span className="font-medium tabular-nums">
                  {formatCurrency(item.product.price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex items-center justify-between border-t border-[#E5E5E2] pt-4 text-base font-semibold text-[#111111]">
            <span>Total Paid</span>
            <span className="tabular-nums">
              {formatCurrency(confirmation.summary.total)}
            </span>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() =>
                onNavigate({
                  view: 'track',
                  orderNumber: confirmation.orderNumber,
                })
              }
              className="flex h-11 w-full items-center justify-center gap-2 bg-[#111111] text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-[#2B2B29]"
            >
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Track Live Package</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'home' })}
              className="h-11 w-full border border-[#111111] bg-white text-xs font-semibold uppercase tracking-[0.14em] text-[#111111] hover:bg-[#F5F5F3]"
            >
              Return to Storefront
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-8">
        <h1 className="font-serif text-3xl text-[#111111]">
          Your bag is empty
        </h1>
        <p className="mt-2 text-sm text-[#666664]">
          Add items to your shopping bag before proceeding to checkout.
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ view: 'catalog', gender: 'all' })}
          className="mt-6 h-11 bg-[#111111] px-7 text-xs font-semibold uppercase tracking-[0.14em] text-white"
        >
          Browse Collections
        </button>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="checkout-heading"
      className="mx-auto max-w-[1440px] px-4 py-10 sm:px-8 lg:px-12 lg:py-14"
    >
      <button
        type="button"
        onClick={() => onNavigate({ view: 'cart' })}
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.12em] text-[#555553] hover:text-[#111111]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Back to Bag</span>
      </button>

      <h1
        id="checkout-heading"
        className="border-b border-[#E5E5E2] pb-6 font-serif text-3xl font-normal text-[#111111] sm:text-4xl"
      >
        Checkout
      </h1>

      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
        <form
          noValidate
          onSubmit={handleSubmit}
          className="space-y-8 lg:col-span-7"
        >
          {!user && (
            <div className="flex flex-col gap-3 border border-[#E5E5E2] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-relaxed text-[#555553]">
                Sign in with Google to save this order to your account history and pre-fill future deliveries.
              </p>
              <button
                type="button"
                onClick={handleQuickGoogleSignIn}
                className="h-9 border border-[#111111] px-4 text-xs font-medium uppercase tracking-[0.12em] text-[#111111] transition-colors hover:bg-[#111111] hover:text-white whitespace-nowrap shrink-0"
              >
                Sign In with Google
              </button>
            </div>
          )}

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#111111]">
              01. Contact &amp; Shipping Details
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="checkout-fullName"
                  className="block text-xs font-medium uppercase tracking-[0.1em] text-[#444442]"
                >
                  Full Name
                </label>
                <input
                  id="checkout-fullName"
                  type="text"
                  value={formValues.fullName}
                  onChange={(e) =>
                    handleFieldChange('fullName', e.target.value)
                  }
                  placeholder="Aanya Kapoor"
                  className="mt-1.5 h-11 w-full border border-[#DCDCD8] bg-white px-3.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                />
                {errors.fullName && (
                  <p className="mt-1 text-xs text-[#9B2C2C]">{errors.fullName}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="checkout-email"
                  className="block text-xs font-medium uppercase tracking-[0.1em] text-[#444442]"
                >
                  Email Address
                </label>
                <input
                  id="checkout-email"
                  type="email"
                  value={formValues.email}
                  onChange={(e) => handleFieldChange('email', e.target.value)}
                  placeholder="aanya@example.in"
                  className="mt-1.5 h-11 w-full border border-[#DCDCD8] bg-white px-3.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-[#9B2C2C]">{errors.email}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="checkout-phone"
                  className="block text-xs font-medium uppercase tracking-[0.1em] text-[#444442]"
                >
                  Phone Number
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  value={formValues.phone}
                  onChange={(e) => handleFieldChange('phone', e.target.value)}
                  placeholder="+91 98201 44510"
                  className="mt-1.5 h-11 w-full border border-[#DCDCD8] bg-white px-3.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                />
                {errors.phone && (
                  <p className="mt-1 text-xs text-[#9B2C2C]">{errors.phone}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="checkout-address"
                  className="block text-xs font-medium uppercase tracking-[0.1em] text-[#444442]"
                >
                  Street Address
                </label>
                <input
                  id="checkout-address"
                  type="text"
                  value={formValues.address}
                  onChange={(e) => handleFieldChange('address', e.target.value)}
                  placeholder="14 Linking Road, Bandra West"
                  className="mt-1.5 h-11 w-full border border-[#DCDCD8] bg-white px-3.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                />
                {errors.address && (
                  <p className="mt-1 text-xs text-[#9B2C2C]">{errors.address}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="checkout-city"
                  className="block text-xs font-medium uppercase tracking-[0.1em] text-[#444442]"
                >
                  City
                </label>
                <input
                  id="checkout-city"
                  type="text"
                  value={formValues.city}
                  onChange={(e) => handleFieldChange('city', e.target.value)}
                  placeholder="Mumbai"
                  className="mt-1.5 h-11 w-full border border-[#DCDCD8] bg-white px-3.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                />
                {errors.city && (
                  <p className="mt-1 text-xs text-[#9B2C2C]">{errors.city}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="checkout-postalCode"
                  className="block text-xs font-medium uppercase tracking-[0.1em] text-[#444442]"
                >
                  PIN Code
                </label>
                <input
                  id="checkout-postalCode"
                  type="text"
                  value={formValues.postalCode}
                  onChange={(e) =>
                    handleFieldChange('postalCode', e.target.value)
                  }
                  placeholder="400050"
                  className="mt-1.5 h-11 w-full border border-[#DCDCD8] bg-white px-3.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                />
                {errors.postalCode && (
                  <p className="mt-1 text-xs text-[#9B2C2C]">
                    {errors.postalCode}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="checkout-country"
                  className="block text-xs font-medium uppercase tracking-[0.1em] text-[#444442]"
                >
                  Country / Region
                </label>
                <input
                  id="checkout-country"
                  type="text"
                  value={formValues.country}
                  onChange={(e) => handleFieldChange('country', e.target.value)}
                  className="mt-1.5 h-11 w-full border border-[#DCDCD8] bg-white px-3.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                />
                {errors.country && (
                  <p className="mt-1 text-xs text-[#9B2C2C]">{errors.country}</p>
                )}
              </div>
            </div>
          </div>

          <div className="border-t border-[#E5E5E2] pt-6">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#111111]">
              02. Payment Method
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <button
                type="button"
                aria-pressed={formValues.paymentMethod === 'card'}
                onClick={() => handleFieldChange('paymentMethod', 'card')}
                className={`border p-4 text-left transition-colors ${
                  formValues.paymentMethod === 'card'
                    ? 'border-[#111111] bg-white'
                    : 'border-[#DCDCD8] bg-[#F5F5F3]'
                }`}
              >
                <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#111111]">
                  Credit / Debit Card
                </span>
                <span className="mt-1 block text-xs text-[#666664]">
                  Instant encrypted authorization
                </span>
              </button>

              <button
                type="button"
                aria-pressed={formValues.paymentMethod === 'gpay'}
                onClick={() => handleFieldChange('paymentMethod', 'gpay')}
                className={`border p-4 text-left transition-colors ${
                  formValues.paymentMethod === 'gpay'
                    ? 'border-[#111111] bg-white'
                    : 'border-[#DCDCD8] bg-[#F5F5F3]'
                }`}
              >
                <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#111111]">
                  Google Pay / UPI QR
                </span>
                <span className="mt-1 block text-xs text-[#666664]">
                  Instant UPI QR &amp; UTR verification
                </span>
              </button>

              <button
                type="button"
                aria-pressed={formValues.paymentMethod === 'cod'}
                onClick={() => handleFieldChange('paymentMethod', 'cod')}
                className={`border p-4 text-left transition-colors ${
                  formValues.paymentMethod === 'cod'
                    ? 'border-[#111111] bg-white'
                    : 'border-[#DCDCD8] bg-[#F5F5F3]'
                }`}
              >
                <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#111111]">
                  Cash on Delivery
                </span>
                <span className="mt-1 block text-xs text-[#666664]">
                  Pay upon courier arrival
                </span>
              </button>
            </div>

            {formValues.paymentMethod === 'card' && (
              <div className="mt-4">
                <label
                  htmlFor="checkout-cardLastFour"
                  className="block text-xs font-medium uppercase tracking-[0.1em] text-[#444442]"
                >
                  Card Last 4 Digits (Demo Authorization)
                </label>
                <input
                  id="checkout-cardLastFour"
                  type="text"
                  maxLength={4}
                  value={formValues.cardLastFour ?? ''}
                  onChange={(e) =>
                    handleFieldChange(
                      'cardLastFour',
                      e.target.value.replace(/\D/g, '')
                    )
                  }
                  placeholder="4242"
                  className="mt-1.5 h-11 w-full max-w-xs border border-[#DCDCD8] bg-white px-3.5 text-sm tabular-nums text-[#111111] focus:border-[#111111] focus:outline-none"
                />
                {errors.cardLastFour && (
                  <p className="mt-1 text-xs text-[#9B2C2C]">
                    {errors.cardLastFour}
                  </p>
                )}
              </div>
            )}

            {formValues.paymentMethod === 'gpay' && (
              <GooglePayPaymentPanel
                total={summary.total}
                upiId={formValues.upiId}
                upiTransactionRef={formValues.upiTransactionRef}
                error={errors.upiTransactionRef}
                onChangeRef={(value) =>
                  handleFieldChange('upiTransactionRef', value)
                }
                onVerified={({ upiId, upiTransactionRef }) => {
                  setFormValues((prev) => ({
                    ...prev,
                    upiId,
                    upiTransactionRef,
                  }));
                  if (errors.upiTransactionRef) {
                    setErrors((prev) => ({
                      ...prev,
                      upiTransactionRef: undefined,
                    }));
                  }
                }}
              />
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex h-12 w-full items-center justify-center bg-[#111111] text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#2B2B29] disabled:opacity-60"
          >
            {isSubmitting
              ? 'Processing Order...'
              : `Place Order · ${formatCurrency(summary.total)}`}
          </button>
        </form>

        {/* Order Summary Sidebar */}
        <aside className="lg:col-span-5">
          <div className="border border-[#E5E5E2] bg-white p-6 sm:p-8 lg:sticky lg:top-24">
            <h2 className="font-serif text-2xl font-normal text-[#111111]">
              Summary ({summary.totalItems})
            </h2>

            <ul className="mt-5 divide-y divide-[#E5E5E2]">
              {items.map((item) => (
                <li key={item.id} className="flex items-center gap-4 py-3.5">
                  <div className="aspect-[3/4] w-14 shrink-0 overflow-hidden bg-[#EFEFED]">
                    <ResilientImage
                      src={item.product.images[0]}
                      alt={item.product.name}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <div className="flex-1 text-sm">
                    <p className="font-medium text-[#111111]">
                      {item.product.name}
                    </p>
                    <p className="text-xs text-[#666664]">
                      Size {item.size} · Qty {item.quantity}
                    </p>
                  </div>
                  <span className="text-sm font-medium text-[#111111] tabular-nums">
                    {formatCurrency(item.product.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <dl className="mt-5 space-y-2.5 border-t border-[#E5E5E2] pt-4 text-sm">
              <div className="flex justify-between text-[#444442]">
                <dt>Subtotal</dt>
                <dd className="tabular-nums">{formatCurrency(summary.subtotal)}</dd>
              </div>
              <div className="flex justify-between text-[#444442]">
                <dt>Shipping</dt>
                <dd className="tabular-nums">
                  {summary.shipping === 0
                    ? 'Complimentary'
                    : formatCurrency(summary.shipping)}
                </dd>
              </div>
              <div className="flex justify-between text-[#444442]">
                <dt>Estimated GST (12%)</dt>
                <dd className="tabular-nums">{formatCurrency(summary.tax)}</dd>
              </div>
              <div className="flex justify-between border-t border-[#E5E5E2] pt-3 text-base font-semibold text-[#111111]">
                <dt>Total</dt>
                <dd className="tabular-nums">{formatCurrency(summary.total)}</dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </section>
  );
}
