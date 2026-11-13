import {
  CartItem,
  CartSummary,
  CheckoutErrors,
  CheckoutFormValues,
  Product,
  ProductSize,
} from '../types/store';

export const FREE_SHIPPING_THRESHOLD = 4500;
export const STANDARD_SHIPPING_FEE = 299;
export const TAX_RATE = 0.12;

export function createCartItemId(productId: string, size: ProductSize): string {
  return `${productId}__${size}`;
}

export function addItemToCart(
  items: CartItem[],
  product: Product,
  size: ProductSize,
  quantity = 1
): CartItem[] {
  const safeQty = Math.max(1, Math.floor(quantity));
  const compositeId = createCartItemId(product.id, size);
  const existing = items.find((item) => item.id === compositeId);

  if (existing) {
    return items.map((item) =>
      item.id === compositeId
        ? { ...item, quantity: Math.min(10, item.quantity + safeQty) }
        : item
    );
  }

  return [
    ...items,
    {
      id: compositeId,
      product,
      size,
      quantity: Math.min(10, safeQty),
    },
  ];
}

export function updateCartItemQuantity(
  items: CartItem[],
  itemId: string,
  nextQuantity: number
): CartItem[] {
  if (nextQuantity <= 0) {
    return items.filter((item) => item.id !== itemId);
  }

  const clamped = Math.min(10, Math.floor(nextQuantity));
  return items.map((item) =>
    item.id === itemId ? { ...item, quantity: clamped } : item
  );
}

export function removeCartItem(items: CartItem[], itemId: string): CartItem[] {
  return items.filter((item) => item.id !== itemId);
}

export function calculateCartSummary(items: CartItem[]): CartSummary {
  const subtotal = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const shipping =
    subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD
      ? 0
      : STANDARD_SHIPPING_FEE;
  const tax = Math.round(subtotal * TAX_RATE * 100) / 100;
  const total = Math.round((subtotal + shipping + tax) * 100) / 100;
  const amountToFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

  return {
    subtotal,
    shipping,
    tax,
    total,
    totalItems,
    amountToFreeShipping,
    freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
  };
}

export function validateCheckoutForm(values: CheckoutFormValues): CheckoutErrors {
  const errors: CheckoutErrors = {};
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!values.fullName.trim() || values.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name.';
  }
  if (!values.email.trim() || !emailRegex.test(values.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!values.phone.trim() || values.phone.trim().replace(/\D/g, '').length < 7) {
    errors.phone = 'Please enter a valid contact phone number.';
  }
  if (!values.address.trim() || values.address.trim().length < 5) {
    errors.address = 'Please enter your street address.';
  }
  if (!values.city.trim()) {
    errors.city = 'Please enter your city.';
  }
  if (!values.postalCode.trim() || values.postalCode.trim().length < 3) {
    errors.postalCode = 'Please enter a valid postal code.';
  }
  if (!values.country.trim()) {
    errors.country = 'Please select or enter a country.';
  }
  if (
    values.paymentMethod === 'card' &&
    (!values.cardLastFour || values.cardLastFour.replace(/\D/g, '').length < 4)
  ) {
    errors.cardLastFour = 'Please enter the last 4 digits of your card for demo verification.';
  }
  if (
    values.paymentMethod === 'gpay' &&
    (!values.upiTransactionRef ||
      !/^[A-Za-z0-9]{6,24}$/.test(values.upiTransactionRef.trim()))
  ) {
    errors.upiTransactionRef =
      'Please scan or verify your Google Pay / UPI payment to generate a valid transaction reference.';
  }

  return errors;
}

export function validateAuthCredentials(params: {
  mode: 'login' | 'signup';
  name?: string;
  email: string;
  password: string;
}): { name?: string; email?: string; password?: string } {
  const errors: { name?: string; email?: string; password?: string } = {};
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (params.mode === 'signup' && (!params.name || params.name.trim().length < 2)) {
    errors.name = 'Please enter your full name.';
  }
  if (!params.email.trim() || !emailRegex.test(params.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!params.password || params.password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }

  return errors;
}
