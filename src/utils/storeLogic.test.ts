import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  CATEGORY_MEN_IMAGE,
  CATEGORY_WOMEN_IMAGE,
  HERO_CAMPAIGN_IMAGE,
  PRODUCTS_CATALOG,
} from '../data/products';
import {
  filterProducts,
  formatCurrency,
  getAvailableCategories,
} from './catalog';
import {
  addItemToCart,
  calculateCartSummary,
  FREE_SHIPPING_THRESHOLD,
  removeCartItem,
  STANDARD_SHIPPING_FEE,
  updateCartItemQuantity,
  validateAuthCredentials,
  validateCheckoutForm,
} from './cart';
import {
  filterOrdersByStatus,
  formatOrderDate,
  getOrderStatusMeta,
  resolveReorderItem,
} from './orders';
import {
  buildUpiPaymentUri,
  isValidUpiId,
  isValidUtr,
  parseUpiQrPayload,
} from './upi';
import {
  ATELIER_ORIGIN_ADDRESS,
  SAMPLE_SHIPMENTS,
  getStageMeta,
  interpolatePolylinePoint,
  normalizeOrderNumber,
  trackingRecordFromConfirmation,
  trackingRecordFromPersistedOrder,
} from './tracking';
import { PersistedOrder } from '../types/store';

test('catalog enforces ₹3,000–₹6,000 pricing and multiple garments in every category', () => {
  assert.equal(PRODUCTS_CATALOG.length, 56);

  const ids = new Set<string>();
  const skus = new Set<string>();

  for (const product of PRODUCTS_CATALOG) {
    assert.equal(ids.has(product.id), false, `Duplicate product ID: ${product.id}`);
    assert.equal(skus.has(product.sku), false, `Duplicate SKU: ${product.sku}`);
    ids.add(product.id);
    skus.add(product.sku);

    assert.equal(
      /^[a-zA-Z0-9_-]{1,100}$/.test(product.id),
      true,
      `Expected ${product.id} to match Firestore productId validation regex`
    );
    assert.equal(
      product.price >= 3000 && product.price <= 6000,
      true,
      `Expected ${product.id} price (${product.price}) within 3000–6000 INR`
    );
  }

  const womenCategories = ['Outerwear', 'Tailoring', 'Knitwear', 'Dresses', 'Trousers'] as const;
  for (const category of womenCategories) {
    const count = PRODUCTS_CATALOG.filter(
      (p) => p.gender === 'women' && p.category === category
    ).length;
    assert.equal(count >= 5, true, `Women ${category} has ${count} items`);
  }

  const menCategories = ['Outerwear', 'Tailoring', 'Knitwear', 'Trousers'] as const;
  for (const category of menCategories) {
    const count = PRODUCTS_CATALOG.filter(
      (p) => p.gender === 'men' && p.category === category
    ).length;
    assert.equal(count >= 7, true, `Men ${category} has ${count} items`);
  }
});

test('all editorial and apparel image paths resolve to files inside public/images', () => {
  const imagePaths = new Set<string>([
    HERO_CAMPAIGN_IMAGE,
    CATEGORY_WOMEN_IMAGE,
    CATEGORY_MEN_IMAGE,
    ...PRODUCTS_CATALOG.flatMap((product) => product.images),
  ]);

  assert.equal(imagePaths.size >= 57, true);

  for (const imagePath of imagePaths) {
    assert.equal(
      imagePath.startsWith('/images/'),
      true,
      `Expected ${imagePath} to be served from /images/ so Vite copies it into dist/`
    );
    const diskPath = path.resolve(process.cwd(), 'public', imagePath.slice(1));
    assert.equal(
      fs.existsSync(diskPath),
      true,
      `Expected public asset to exist on disk at ${diskPath}`
    );
  }
});

test('filterProducts filters by gender, category, price range, and search query', () => {
  const womenOnly = filterProducts(PRODUCTS_CATALOG, {
    gender: 'women',
    category: 'All',
    searchQuery: '',
    minPrice: null,
    maxPrice: null,
    sortBy: 'featured',
  });
  assert.equal(womenOnly.every((p) => p.gender === 'women'), true);
  assert.equal(womenOnly.length, 28);

  const menOnly = filterProducts(PRODUCTS_CATALOG, {
    gender: 'men',
    category: 'All',
    searchQuery: '',
    minPrice: null,
    maxPrice: null,
    sortBy: 'featured',
  });
  assert.equal(menOnly.every((p) => p.gender === 'men'), true);
  assert.equal(menOnly.length, 28);

  const dressesOnly = filterProducts(PRODUCTS_CATALOG, {
    gender: 'women',
    category: 'Dresses',
    searchQuery: '',
    minPrice: null,
    maxPrice: null,
    sortBy: 'featured',
  });
  assert.equal(dressesOnly.length, 8);

  const menOuterwear = filterProducts(PRODUCTS_CATALOG, {
    gender: 'men',
    category: 'Outerwear',
    searchQuery: 'suede',
    minPrice: 5001,
    maxPrice: 6000,
    sortBy: 'price-asc',
  });
  assert.equal(menOuterwear.length, 1);
  assert.equal(menOuterwear[0].id, 'm-espresso-suede-overshirt');
});

test('filterProducts sorts prices ascending and descending accurately', () => {
  const asc = filterProducts(PRODUCTS_CATALOG, {
    gender: 'all',
    category: 'All',
    searchQuery: '',
    minPrice: null,
    maxPrice: null,
    sortBy: 'price-asc',
  });
  for (let i = 1; i < asc.length; i += 1) {
    assert.equal(asc[i].price >= asc[i - 1].price, true);
  }

  const desc = filterProducts(PRODUCTS_CATALOG, {
    gender: 'all',
    category: 'All',
    searchQuery: '',
    minPrice: null,
    maxPrice: null,
    sortBy: 'price-desc',
  });
  for (let i = 1; i < desc.length; i += 1) {
    assert.equal(desc[i].price <= desc[i - 1].price, true);
  }
});

test('getAvailableCategories scopes dresses strictly to women/all', () => {
  const menCategories = getAvailableCategories(PRODUCTS_CATALOG, 'men');
  assert.equal(menCategories.includes('Dresses'), false);
  assert.equal(menCategories.includes('Trousers'), true);
  const womenCategories = getAvailableCategories(PRODUCTS_CATALOG, 'women');
  assert.equal(womenCategories.includes('Dresses'), true);
  assert.equal(womenCategories.includes('Trousers'), true);
});

test('cart mutations and INR shipping threshold calculations behave deterministically', () => {
  const merino = PRODUCTS_CATALOG.find((p) => p.id === 'm-oatmeal-merino-crewneck')!;
  const trousers = PRODUCTS_CATALOG.find((p) => p.id === 'm-slate-pleated-trousers')!;

  let cart = addItemToCart([], merino, 'M', 1);
  assert.equal(cart.length, 1);
  assert.equal(cart[0].quantity, 1);

  // Subtotal ₹3,990 -> below ₹4,500 threshold -> ₹299 shipping
  let summary = calculateCartSummary(cart);
  assert.equal(summary.subtotal, 3990);
  assert.equal(summary.shipping, STANDARD_SHIPPING_FEE);
  assert.equal(summary.amountToFreeShipping, FREE_SHIPPING_THRESHOLD - 3990);

  // Add second item (₹3,690) -> subtotal ₹7,680 -> free shipping
  cart = addItemToCart(cart, trousers, 'L', 1);
  summary = calculateCartSummary(cart);
  assert.equal(summary.subtotal, 7680);
  assert.equal(summary.shipping, 0);
  assert.equal(summary.amountToFreeShipping, 0);
  assert.equal(summary.totalItems, 2);

  // Increment same item + size merges quantity
  cart = addItemToCart(cart, merino, 'M', 1);
  assert.equal(cart.length, 2);
  assert.equal(cart[0].quantity, 2);

  // Decrement to 0 removes item
  cart = updateCartItemQuantity(cart, cart[0].id, 0);
  assert.equal(cart.length, 1);

  cart = removeCartItem(cart, cart[0].id);
  assert.equal(cart.length, 0);
});

test('validateCheckoutForm rejects empty required fields and accepts complete Indian address data', () => {
  const emptyErrors = validateCheckoutForm({
    fullName: '',
    email: 'invalid',
    phone: '123',
    address: '',
    city: '',
    postalCode: '',
    country: '',
    paymentMethod: 'card',
    cardLastFour: '',
  });
  assert.ok(emptyErrors.fullName);
  assert.ok(emptyErrors.email);
  assert.ok(emptyErrors.phone);
  assert.ok(emptyErrors.address);
  assert.ok(emptyErrors.city);
  assert.ok(emptyErrors.postalCode);
  assert.ok(emptyErrors.cardLastFour);

  const validErrors = validateCheckoutForm({
    fullName: 'Aanya Kapoor',
    email: 'aanya@newway.in',
    phone: '+91 98201 44510',
    address: '14 Linking Road, Bandra West',
    city: 'Mumbai',
    postalCode: '400050',
    country: 'India',
    paymentMethod: 'cod',
  });
  assert.deepEqual(validErrors, {});
});

test('validateAuthCredentials enforces name on signup and valid email/password', () => {
  const signupErrors = validateAuthCredentials({
    mode: 'signup',
    name: '',
    email: 'bad',
    password: '123',
  });
  assert.ok(signupErrors.name);
  assert.ok(signupErrors.email);
  assert.ok(signupErrors.password);

  const loginValid = validateAuthCredentials({
    mode: 'login',
    email: 'member@newway.in',
    password: 'secretpassword',
  });
  assert.deepEqual(loginValid, {});
});

test('formatCurrency displays clean INR integers and 2-decimal paise with Indian grouping', () => {
  assert.equal(formatCurrency(12990), '₹12,990');
  assert.equal(formatCurrency(1558.8), '₹1,558.80');
  assert.equal(formatCurrency(125000.5), '₹1,25,000.50');
});

test('order history helpers filter by status, map status metadata, and resolve re-order items', () => {
  const sampleOrders: PersistedOrder[] = [
    {
      id: 'NW-1050',
      orderNumber: 'NW-1050',
      userId: 'user_1',
      customerName: 'Aanya Kapoor',
      email: 'aanya@newway.in',
      shippingAddress: '14 Linking Road, Mumbai 400050, India',
      paymentMethod: 'card',
      items: [
        {
          productId: 'w-charcoal-wool-overcoat',
          name: 'Double-Breasted Wool Overcoat',
          size: 'M',
          quantity: 1,
          price: 5790,
        },
      ],
      subtotal: 5790,
      shipping: 0,
      tax: 694.8,
      total: 6484.8,
      totalItems: 1,
      status: 'confirmed',
      estimatedDelivery: '3–5 business days',
      createdAtMs: 1760000000000,
    },
    {
      id: 'NW-1049',
      orderNumber: 'NW-1049',
      userId: 'user_1',
      customerName: 'Aanya Kapoor',
      email: 'aanya@newway.in',
      shippingAddress: '14 Linking Road, Mumbai 400050, India',
      paymentMethod: 'cod',
      items: [
        {
          productId: 'missing-legacy-sku',
          name: 'Archived Scarf',
          size: 'M',
          quantity: 1,
          price: 3200,
        },
      ],
      subtotal: 3200,
      shipping: 299,
      tax: 384,
      total: 3883,
      totalItems: 1,
      status: 'cancelled',
      estimatedDelivery: '3–5 business days',
      createdAtMs: 1759000000000,
    },
  ];

  assert.equal(filterOrdersByStatus(sampleOrders, 'all').length, 2);
  assert.equal(filterOrdersByStatus(sampleOrders, 'confirmed').length, 1);
  assert.equal(filterOrdersByStatus(sampleOrders, 'cancelled').length, 1);

  assert.equal(getOrderStatusMeta('confirmed').label, 'Confirmed');
  assert.equal(getOrderStatusMeta('cancelled').label, 'Cancelled');
  assert.ok(formatOrderDate(1760000000000).includes('2025'));

  const resolvedValid = resolveReorderItem(sampleOrders[0].items[0], PRODUCTS_CATALOG);
  assert.ok(resolvedValid);
  assert.equal(resolvedValid.product.id, 'w-charcoal-wool-overcoat');
  assert.equal(resolvedValid.size, 'M');
  assert.equal(resolvedValid.quantity, 1);

  const resolvedMissing = resolveReorderItem(sampleOrders[1].items[0], PRODUCTS_CATALOG);
  assert.equal(resolvedMissing, null);
});

test('UPI QR URI builder, parser, and Google Pay checkout validation work accurately', () => {
  const uri = buildUpiPaymentUri({
    vpa: 'newway.atelier@okicici',
    payeeName: 'NEW WAY Atelier',
    amount: 5120,
    transactionRef: 'GPAY123456',
  });
  assert.ok(uri.startsWith('upi://pay?'));

  const parsed = parseUpiQrPayload(uri);
  assert.equal(parsed.valid, true);
  assert.equal(parsed.vpa, 'newway.atelier@okicici');
  assert.equal(parsed.payeeName, 'NEW WAY Atelier');
  assert.equal(parsed.amount, 5120);

  const directVpa = parseUpiQrPayload('aanya@oksbi');
  assert.equal(directVpa.valid, true);
  assert.equal(directVpa.vpa, 'aanya@oksbi');

  const invalidQr = parseUpiQrPayload('https://example.com/not-upi');
  assert.equal(invalidQr.valid, false);
  assert.equal(isValidUpiId('newway@okicici'), true);
  assert.equal(isValidUtr('GPAY987654'), true);

  const gpayMissingRef = validateCheckoutForm({
    fullName: 'Aanya Kapoor',
    email: 'aanya@newway.in',
    phone: '+91 98201 44510',
    address: '14 Linking Road, Bandra West',
    city: 'Mumbai',
    postalCode: '400050',
    country: 'India',
    paymentMethod: 'gpay',
    upiTransactionRef: '',
  });
  assert.ok(gpayMissingRef.upiTransactionRef);

  const gpayValid = validateCheckoutForm({
    fullName: 'Aanya Kapoor',
    email: 'aanya@newway.in',
    phone: '+91 98201 44510',
    address: '14 Linking Road, Bandra West',
    city: 'Mumbai',
    postalCode: '400050',
    country: 'India',
    paymentMethod: 'gpay',
    upiTransactionRef: 'GPAY987654',
  });
  assert.deepEqual(gpayValid, {});
});

test('package tracking helpers normalize IDs, map orders, and interpolate polyline courier coordinates', () => {
  assert.equal(normalizeOrderNumber(' #nw-8412 '), 'NW-8412');
  assert.equal(SAMPLE_SHIPMENTS.length, 3);
  assert.equal(getStageMeta('out_for_delivery').progress, 0.9);
  assert.equal(getStageMeta('delivered').progress, 1.0);

  const samplePath = [
    { lat: 19.0, lng: 72.0 },
    { lat: 15.0, lng: 74.0 },
    { lat: 13.0, lng: 77.0 },
  ];

  const startPt = interpolatePolylinePoint(samplePath, 0);
  assert.ok(startPt.position);
  assert.equal(startPt.position.lat, 19.0);
  assert.equal(startPt.position.lng, 72.0);

  const endPt = interpolatePolylinePoint(samplePath, 1);
  assert.ok(endPt.position);
  assert.equal(endPt.position.lat, 13.0);
  assert.equal(endPt.position.lng, 77.0);

  const midPt = interpolatePolylinePoint(samplePath, 0.5);
  assert.ok(midPt.position);
  assert.equal(midPt.position.lat < 19.0 && midPt.position.lat > 13.0, true);
  assert.equal(midPt.position.lng > 72.0 && midPt.position.lng < 77.0, true);

  const fromConfirmation = trackingRecordFromConfirmation({
    orderNumber: 'NW-9012',
    placedAt: '12 Nov 2026',
    customerName: 'Kabir Verma',
    email: 'kabir@newway.in',
    shippingAddress: '100 Feet Road, Bengaluru 560038, India',
    paymentMethod: 'gpay',
    items: [
      {
        id: 'w-charcoal-wool-overcoat__M',
        product: PRODUCTS_CATALOG[0],
        size: 'M',
        quantity: 1,
      },
    ],
    summary: {
      subtotal: 5790,
      shipping: 0,
      tax: 694.8,
      total: 6484.8,
      totalItems: 1,
      amountToFreeShipping: 0,
      freeShippingThreshold: 4500,
    },
    estimatedDelivery: '3–5 business days',
  });
  assert.equal(fromConfirmation.originAddress, ATELIER_ORIGIN_ADDRESS);
  assert.equal(fromConfirmation.trackingCode, 'NWEX-IN-9012');
  assert.equal(fromConfirmation.stage, 'packed');

  const fromPersisted = trackingRecordFromPersistedOrder({
    id: 'NW-1050',
    orderNumber: 'NW-1050',
    userId: 'user_1',
    customerName: 'Aanya Kapoor',
    email: 'aanya@newway.in',
    shippingAddress: '14 Linking Road, Mumbai 400050, India',
    paymentMethod: 'card',
    items: [
      {
        productId: 'w-charcoal-wool-overcoat',
        name: 'Double-Breasted Wool Overcoat',
        size: 'M',
        quantity: 1,
        price: 5790,
      },
    ],
    subtotal: 5790,
    shipping: 0,
    tax: 694.8,
    total: 6484.8,
    totalItems: 1,
    status: 'confirmed',
    estimatedDelivery: '3–5 business days',
    createdAtMs: 1760000000000,
  });
  assert.equal(fromPersisted.stage, 'in_transit');
  assert.equal(fromPersisted.trackingCode, 'NWEX-IN-1050');
});

