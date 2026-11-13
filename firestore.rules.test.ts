import test from 'node:test';
import assert from 'node:assert/strict';

interface AuthContext {
  uid: string;
  emailVerified: boolean;
}

const VALID_ID = /^[a-zA-Z0-9_-]{1,128}$/;
const VALID_ORDER_NUM = /^[A-Z0-9_-]{4,32}$/;
const VALID_SIZES = new Set(['XS', 'S', 'M', 'L', 'XL']);

function isVerifiedOwner(auth: AuthContext | null, userId: string): boolean {
  return Boolean(auth && auth.emailVerified && auth.uid === userId && VALID_ID.test(userId));
}

function canCreateUserProfile(
  auth: AuthContext | null,
  userId: string,
  payload: Record<string, unknown>,
  serverTimeToken: symbol,
  requestTimeToken: symbol
): boolean {
  if (!isVerifiedOwner(auth, userId)) return false;
  const keys = Object.keys(payload);
  const allowed = ['uid', 'displayName', 'createdAt', 'updatedAt'];
  if (!allowed.every((k) => keys.includes(k)) || !keys.every((k) => allowed.includes(k))) {
    return false;
  }
  return (
    typeof payload.uid === 'string' &&
    payload.uid === auth!.uid &&
    typeof payload.displayName === 'string' &&
    payload.displayName.length >= 1 &&
    payload.displayName.length <= 100 &&
    payload.createdAt === requestTimeToken &&
    payload.updatedAt === requestTimeToken &&
    serverTimeToken === requestTimeToken
  );
}

function canCreateCartItem(
  auth: AuthContext | null,
  userId: string,
  cartItemId: string,
  payload: Record<string, unknown>,
  requestTimeToken: symbol
): boolean {
  if (!isVerifiedOwner(auth, userId) || !VALID_ID.test(cartItemId)) return false;
  const keys = Object.keys(payload);
  const allowed = ['userId', 'productId', 'size', 'quantity', 'updatedAt'];
  if (!allowed.every((k) => keys.includes(k)) || !keys.every((k) => allowed.includes(k))) {
    return false;
  }
  return (
    typeof payload.userId === 'string' &&
    payload.userId === auth!.uid &&
    typeof payload.productId === 'string' &&
    VALID_ID.test(payload.productId) &&
    payload.productId.length <= 100 &&
    typeof payload.size === 'string' &&
    VALID_SIZES.has(payload.size) &&
    Number.isInteger(payload.quantity) &&
    Number(payload.quantity) >= 1 &&
    Number(payload.quantity) <= 10 &&
    payload.updatedAt === requestTimeToken
  );
}

function canCreateOrUpdateOrder(
  auth: AuthContext | null,
  mode: 'create' | 'update',
  orderId: string,
  incoming: Record<string, unknown>,
  existing: Record<string, unknown> | null,
  requestTimeToken: symbol
): boolean {
  if (!auth || !auth.emailVerified || !VALID_ID.test(orderId)) return false;
  const reqKeys = [
    'orderNumber',
    'userId',
    'customerName',
    'email',
    'shippingAddress',
    'paymentMethod',
    'items',
    'subtotal',
    'shipping',
    'tax',
    'total',
    'totalItems',
    'status',
    'estimatedDelivery',
    'createdAt',
  ];
  const keys = Object.keys(incoming);
  if (!reqKeys.every((k) => keys.includes(k)) || !keys.every((k) => reqKeys.includes(k))) {
    return false;
  }
  const baseValid =
    typeof incoming.orderNumber === 'string' &&
    VALID_ORDER_NUM.test(incoming.orderNumber) &&
    incoming.userId === auth.uid &&
    typeof incoming.customerName === 'string' &&
    incoming.customerName.length >= 2 &&
    incoming.customerName.length <= 120 &&
    typeof incoming.email === 'string' &&
    incoming.email.length >= 3 &&
    incoming.email.length <= 150 &&
    typeof incoming.shippingAddress === 'string' &&
    incoming.shippingAddress.length >= 5 &&
    incoming.shippingAddress.length <= 350 &&
    (incoming.paymentMethod === 'card' ||
      incoming.paymentMethod === 'gpay' ||
      incoming.paymentMethod === 'cod') &&
    Array.isArray(incoming.items) &&
    incoming.items.length >= 1 &&
    incoming.items.length <= 25 &&
    typeof incoming.items[0] === 'object' &&
    incoming.items[0] !== null &&
    typeof incoming.subtotal === 'number' &&
    incoming.subtotal >= 0 &&
    incoming.subtotal <= 500000 &&
    typeof incoming.total === 'number' &&
    incoming.total >= 0 &&
    incoming.total <= 610000;

  if (!baseValid) return false;

  if (mode === 'create') {
    return incoming.status === 'confirmed' && incoming.createdAt === requestTimeToken;
  }

  if (!existing || existing.userId !== auth.uid || existing.status === 'cancelled') {
    return false;
  }
  const changedKeys = reqKeys.filter((k) => incoming[k] !== existing[k]);
  return changedKeys.length === 1 && changedKeys[0] === 'status' && incoming.status === 'cancelled';
}

test('Dirty Dozen security invariants deny unauthorized, spoofed, and oversized payloads', () => {
  const SERVER_TIME = Symbol('request.time');
  const uidA: AuthContext = { uid: 'user_A', emailVerified: true };
  const uidB: AuthContext = { uid: 'user_B', emailVerified: true };
  const unverifiedA: AuthContext = { uid: 'user_A', emailVerified: false };

  // 1. Cross-user profile spoof
  assert.equal(
    canCreateUserProfile(uidA, 'user_B', { uid: 'user_B', displayName: 'A', createdAt: SERVER_TIME, updatedAt: SERVER_TIME }, SERVER_TIME, SERVER_TIME),
    false
  );

  // 2. Ghost field shadow injection (isAdmin)
  assert.equal(
    canCreateUserProfile(uidA, 'user_A', { uid: 'user_A', displayName: 'A', isAdmin: true, createdAt: SERVER_TIME, updatedAt: SERVER_TIME }, SERVER_TIME, SERVER_TIME),
    false
  );

  // 3. Unverified email bypass
  assert.equal(
    canCreateUserProfile(unverifiedA, 'user_A', { uid: 'user_A', displayName: 'A', createdAt: SERVER_TIME, updatedAt: SERVER_TIME }, SERVER_TIME, SERVER_TIME),
    false
  );

  // 4. Cross-user cart item read/write ownership check
  assert.equal(
    isVerifiedOwner(uidB, 'user_A'),
    false
  );

  // 5. Cart quantity overflow & zero attack
  assert.equal(
    canCreateCartItem(uidA, 'user_A', 'item_1', { userId: 'user_A', productId: 'p1', size: 'M', quantity: 999, updatedAt: SERVER_TIME }, SERVER_TIME),
    false
  );
  assert.equal(
    canCreateCartItem(uidA, 'user_A', 'item_1', { userId: 'user_A', productId: 'p1', size: 'M', quantity: 0, updatedAt: SERVER_TIME }, SERVER_TIME),
    false
  );

  // 6. Invalid garment size injection
  assert.equal(
    canCreateCartItem(uidA, 'user_A', 'item_1', { userId: 'user_A', productId: 'p1', size: 'XXXXL', quantity: 1, updatedAt: SERVER_TIME }, SERVER_TIME),
    false
  );

  // 7. Client timestamp forgery
  assert.equal(
    canCreateUserProfile(uidA, 'user_A', { uid: 'user_A', displayName: 'A', createdAt: '2020-01-01', updatedAt: SERVER_TIME }, SERVER_TIME, SERVER_TIME),
    false
  );

  // 8-12. Orders security invariants
  const baseOrder = {
    orderNumber: 'NW-1042',
    userId: 'user_A',
    customerName: 'Aanya Kapoor',
    email: 'aanya@newway.in',
    shippingAddress: '14 Linking Road, Bandra West, Mumbai 400050, India',
    paymentMethod: 'card',
    items: [{ productId: 'w-stone-cropped-trench', size: 'M', quantity: 1, price: 8490 }],
    subtotal: 8490,
    shipping: 0,
    tax: 1018.8,
    total: 9508.8,
    totalItems: 1,
    status: 'confirmed',
    estimatedDelivery: '3–5 business days',
    createdAt: SERVER_TIME,
  };

  assert.equal(canCreateOrUpdateOrder(uidA, 'create', 'ord_1', baseOrder, null, SERVER_TIME), true);
  assert.equal(
    canCreateOrUpdateOrder(uidA, 'create', 'ord_gpay', { ...baseOrder, paymentMethod: 'gpay' }, null, SERVER_TIME),
    true
  );
  assert.equal(
    canCreateOrUpdateOrder(uidA, 'create', 'ord_badpay', { ...baseOrder, paymentMethod: 'crypto' }, null, SERVER_TIME),
    false
  );

  // 9. Order total tampering on update
  assert.equal(
    canCreateOrUpdateOrder(uidA, 'update', 'ord_1', { ...baseOrder, total: 1, status: 'cancelled' }, baseOrder, SERVER_TIME),
    false
  );

  // 10. Terminal order resurrection
  assert.equal(
    canCreateOrUpdateOrder(uidA, 'update', 'ord_1', { ...baseOrder, status: 'confirmed' }, { ...baseOrder, status: 'cancelled' }, SERVER_TIME),
    false
  );

  // 11. Oversized document ID poisoning
  assert.equal(
    canCreateOrUpdateOrder(uidA, 'create', 'x'.repeat(200), baseOrder, null, SERVER_TIME),
    false
  );

  // 12. Unbounded / empty order items array
  assert.equal(
    canCreateOrUpdateOrder(uidA, 'create', 'ord_2', { ...baseOrder, items: [] }, null, SERVER_TIME),
    false
  );
  assert.equal(
    canCreateOrUpdateOrder(uidA, 'create', 'ord_2', { ...baseOrder, items: Array(26).fill({ productId: 'p1' }) }, null, SERVER_TIME),
    false
  );
});
