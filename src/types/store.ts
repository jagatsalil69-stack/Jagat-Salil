export type Gender = 'women' | 'men';
export type GenderFilter = 'all' | Gender;

export type ProductCategory =
  | 'Outerwear'
  | 'Tailoring'
  | 'Knitwear'
  | 'Dresses'
  | 'Trousers';

export type ProductSize = 'XS' | 'S' | 'M' | 'L' | 'XL';

export type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'newest';

export type CollectionHighlight = 'all' | 'new-arrivals' | 'featured' | 'trending';

export interface Product {
  id: string;
  sku: string;
  name: string;
  gender: Gender;
  category: ProductCategory;
  price: number;
  compareAtPrice?: number;
  color: string;
  description: string;
  fabricDetails: string;
  careInstructions: string;
  fitNote: string;
  images: string[];
  sizes: ProductSize[];
  isNewArrival?: boolean;
  isFeatured?: boolean;
  isTrending?: boolean;
  tag?: string;
}

export interface CartItem {
  id: string; // composite product.id + size
  product: Product;
  size: ProductSize;
  quantity: number;
}

export interface CartSummary {
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
  totalItems: number;
  amountToFreeShipping: number;
  freeShippingThreshold: number;
}

export interface ProductFilterCriteria {
  gender: GenderFilter;
  category: ProductCategory | 'All';
  searchQuery: string;
  minPrice: number | null;
  maxPrice: number | null;
  collectionHighlight?: CollectionHighlight;
  sortBy: SortOption;
}

export interface CheckoutFormValues {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
  paymentMethod: 'card' | 'gpay' | 'cod';
  cardLastFour?: string;
  upiId?: string;
  upiTransactionRef?: string;
}

export type CheckoutErrors = Partial<Record<keyof CheckoutFormValues, string>>;

export interface OrderConfirmation {
  orderNumber: string;
  placedAt: string;
  customerName: string;
  email: string;
  shippingAddress: string;
  paymentMethod: 'card' | 'gpay' | 'cod';
  items: CartItem[];
  summary: CartSummary;
  estimatedDelivery: string;
}

export interface UserAccount {
  uid?: string;
  name: string;
  email: string;
}

export interface SavedShippingProfile {
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
}

export interface PersistedOrderItem {
  productId: string;
  name: string;
  size: ProductSize;
  quantity: number;
  price: number;
}

export interface PersistedOrder {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  email: string;
  shippingAddress: string;
  paymentMethod: 'card' | 'gpay' | 'cod';
  items: PersistedOrderItem[];
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
  totalItems: number;
  status: 'confirmed' | 'cancelled';
  estimatedDelivery: string;
  createdAtMs: number;
}

export type ShipmentStageId =
  | 'packed'
  | 'in_transit'
  | 'local_hub'
  | 'out_for_delivery'
  | 'delivered';

export interface ShipmentTrackingRecord {
  orderNumber: string;
  customerName: string;
  destinationAddress: string;
  originAddress: string;
  stage: ShipmentStageId;
  estimatedDelivery: string;
  placedAtLabel: string;
  courierPartner: string;
  trackingCode: string;
  totalItems: number;
  totalAmount: number;
  isCancelled?: boolean;
  itemsSummary: string[];
}

export type AppRoute =
  | { view: 'home' }
  | {
      view: 'catalog';
      gender: GenderFilter;
      highlight?: CollectionHighlight;
      category?: ProductCategory | 'All';
    }
  | { view: 'product'; productId: string }
  | { view: 'cart' }
  | { view: 'checkout' }
  | { view: 'track'; orderNumber?: string };

export type InfoPageTopic = 'about' | 'contact' | 'privacy' | null;
