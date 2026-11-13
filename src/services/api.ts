import { PRODUCTS_CATALOG } from '../data/products';
import {
  CartItem,
  CheckoutFormValues,
  OrderConfirmation,
  Product,
  ProductFilterCriteria,
  UserAccount,
} from '../types/store';
import { calculateCartSummary } from '../utils/cart';
import { filterProducts } from '../utils/catalog';

const API_BASE_URL =
  (import.meta as unknown as { env?: Record<string, string> }).env
    ?.VITE_API_BASE_URL ?? '';

async function tryFetchJson<T>(
  path: string,
  options?: RequestInit
): Promise<T | null> {
  if (!API_BASE_URL) {
    return null;
  }
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers ?? {}),
      },
      ...options,
    });
    if (!response.ok) {
      return null;
    }
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export const storeApi = {
  async fetchProducts(criteria: ProductFilterCriteria): Promise<Product[]> {
    const params = new URLSearchParams();
    if (criteria.gender !== 'all') params.set('gender', criteria.gender);
    if (criteria.category !== 'All') params.set('category', criteria.category);
    if (criteria.searchQuery.trim()) params.set('search', criteria.searchQuery.trim());
    if (criteria.minPrice !== null) params.set('minPrice', String(criteria.minPrice));
    if (criteria.maxPrice !== null) params.set('maxPrice', String(criteria.maxPrice));
    params.set('sort', criteria.sortBy);

    const remote = await tryFetchJson<Product[]>(`/api/products?${params.toString()}`);
    if (remote && Array.isArray(remote)) {
      return remote;
    }

    return filterProducts(PRODUCTS_CATALOG, criteria);
  },

  async fetchProductById(productId: string): Promise<Product | undefined> {
    const remote = await tryFetchJson<Product>(`/api/products/${encodeURIComponent(productId)}`);
    if (remote) {
      return remote;
    }
    return PRODUCTS_CATALOG.find((item) => item.id === productId);
  },

  async submitOrder(
    items: CartItem[],
    customer: CheckoutFormValues
  ): Promise<OrderConfirmation> {
    const summary = calculateCartSummary(items);
    const payload = {
      customer,
      items: items.map((item) => ({
        productId: item.product.id,
        size: item.size,
        quantity: item.quantity,
      })),
    };

    const remote = await tryFetchJson<OrderConfirmation>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (remote) {
      return remote;
    }

    const orderSuffix = Math.floor(1000 + Math.random() * 9000);
    return {
      orderNumber: `NW-${orderSuffix}`,
      placedAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      customerName: customer.fullName.trim(),
      email: customer.email.trim(),
      shippingAddress: `${customer.address.trim()}, ${customer.city.trim()} ${customer.postalCode.trim()}, ${customer.country.trim()}`,
      paymentMethod: customer.paymentMethod,
      items,
      summary,
      estimatedDelivery: '3–5 business days',
    };
  },

  async login(email: string, password: string): Promise<UserAccount> {
    const remote = await tryFetchJson<UserAccount>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (remote) {
      return remote;
    }
    const derivedName = email.split('@')[0]
      .replace(/[._-]/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
    return {
      name: derivedName || 'New Way Member',
      email: email.trim(),
    };
  },

  async signup(name: string, email: string, password: string): Promise<UserAccount> {
    const remote = await tryFetchJson<UserAccount>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    if (remote) {
      return remote;
    }
    return {
      name: name.trim(),
      email: email.trim(),
    };
  },
};
