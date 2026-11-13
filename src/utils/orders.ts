import { PRODUCTS_CATALOG } from '../data/products';
import { PersistedOrder, PersistedOrderItem, Product, ProductSize } from '../types/store';

export type OrderStatusFilter = 'all' | 'confirmed' | 'cancelled';

export interface OrderStatusMeta {
  label: string;
  dotClass: string;
  badgeClass: string;
}

export function getOrderStatusMeta(status: PersistedOrder['status']): OrderStatusMeta {
  if (status === 'cancelled') {
    return {
      label: 'Cancelled',
      dotClass: 'bg-[#9B2C2C]',
      badgeClass: 'border-[#E6C7C7] bg-[#FFF5F5] text-[#9B2C2C]',
    };
  }
  return {
    label: 'Confirmed',
    dotClass: 'bg-[#2F6B48]',
    badgeClass: 'border-[#C8DFD0] bg-[#F2F8F4] text-[#225438]',
  };
}

export function formatOrderDate(createdAtMs: number): string {
  const safeMs = Number.isFinite(createdAtMs) && createdAtMs > 0 ? createdAtMs : Date.now();
  return new Date(safeMs).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatOrderDateTime(createdAtMs: number): string {
  const safeMs = Number.isFinite(createdAtMs) && createdAtMs > 0 ? createdAtMs : Date.now();
  return new Date(safeMs).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function filterOrdersByStatus(
  orders: PersistedOrder[],
  filter: OrderStatusFilter
): PersistedOrder[] {
  if (filter === 'all') return orders;
  return orders.filter((order) => order.status === filter);
}

export interface ReorderResolution {
  product: Product;
  size: ProductSize;
  quantity: number;
}

export function resolveReorderItem(
  item: PersistedOrderItem,
  catalog: Product[] = PRODUCTS_CATALOG
): ReorderResolution | null {
  const product = catalog.find((p) => p.id === item.productId);
  if (!product) return null;

  const size = product.sizes.includes(item.size)
    ? item.size
    : (product.sizes[0] ?? 'M');
  const quantity = Math.max(1, Math.min(10, Math.floor(item.quantity || 1)));

  return {
    product,
    size,
    quantity,
  };
}
