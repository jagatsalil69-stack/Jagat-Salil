import { User, signInWithPopup, signOut } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { PRODUCTS_CATALOG } from '../data/products';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../firebase';
import {
  CartItem,
  CheckoutFormValues,
  OrderConfirmation,
  PersistedOrder,
  PersistedOrderItem,
  ProductSize,
  SavedShippingProfile,
  UserAccount,
} from '../types/store';

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
const VALID_SIZES = new Set<ProductSize>(['XS', 'S', 'M', 'L', 'XL']);
const inFlightProfileSync = new Map<string, Promise<void>>();

function clampString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

function toSafeId(raw: string): string {
  const sanitized = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return VALID_ID_REGEX.test(sanitized) ? sanitized : `id_${Date.now()}`;
}

export function mapFirebaseUserToAccount(user: User): UserAccount {
  const email = user.email ?? '';
  const fallbackName = email
    ? email
        .split('@')[0]
        .replace(/[._-]/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase())
    : 'New Way Member';
  return {
    uid: user.uid,
    name: clampString(user.displayName || fallbackName, 100) || 'New Way Member',
    email: clampString(email, 150),
  };
}

export async function signInWithGoogle(): Promise<UserAccount> {
  const credential = await signInWithPopup(auth, googleProvider);
  await ensureUserProfile(credential.user);
  return mapFirebaseUserToAccount(credential.user);
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export function ensureUserProfile(firebaseUser: User): Promise<void> {
  const uid = firebaseUser.uid;
  const existingPromise = inFlightProfileSync.get(uid);
  if (existingPromise) {
    return existingPromise;
  }

  const syncPromise = (async () => {
    const userPath = `users/${uid}`;
    const userRef = doc(db, 'users', uid);
    const account = mapFirebaseUserToAccount(firebaseUser);

    try {
      const snap = await getDoc(userRef);
      if (!snap.exists()) {
        await setDoc(userRef, {
          uid,
          displayName: account.name,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else if (snap.data()?.displayName !== account.name) {
        await updateDoc(userRef, {
          displayName: account.name,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, userPath);
    }

    if (account.email) {
      const privatePath = `users/${uid}/private/profile`;
      const privateRef = doc(db, 'users', uid, 'private', 'profile');
      try {
        const privateSnap = await getDoc(privateRef);
        if (!privateSnap.exists()) {
          await setDoc(privateRef, {
            uid,
            email: account.email,
            phone: '',
            address: '',
            city: '',
            postalCode: '',
            country: 'India',
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, privatePath);
      }
    }
  })().finally(() => {
    inFlightProfileSync.delete(uid);
  });

  inFlightProfileSync.set(uid, syncPromise);
  return syncPromise;
}

export async function fetchPrivateShippingProfile(
  uid: string
): Promise<SavedShippingProfile | null> {
  const privatePath = `users/${uid}/private/profile`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'private', 'profile'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      phone: typeof data.phone === 'string' ? data.phone : '',
      address: typeof data.address === 'string' ? data.address : '',
      city: typeof data.city === 'string' ? data.city : '',
      postalCode: typeof data.postalCode === 'string' ? data.postalCode : '',
      country: typeof data.country === 'string' && data.country ? data.country : 'India',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, privatePath);
  }
}

export async function savePrivateShippingProfile(
  uid: string,
  email: string,
  values: CheckoutFormValues
): Promise<void> {
  const privatePath = `users/${uid}/private/profile`;
  const privateRef = doc(db, 'users', uid, 'private', 'profile');
  const payload = {
    uid,
    email: clampString(email || values.email, 150) || 'member@newway.in',
    phone: clampString(values.phone, 32),
    address: clampString(values.address, 240),
    city: clampString(values.city, 100),
    postalCode: clampString(values.postalCode, 20),
    country: clampString(values.country || 'India', 80),
    updatedAt: serverTimestamp(),
  };

  try {
    const snap = await getDoc(privateRef);
    if (!snap.exists()) {
      await setDoc(privateRef, payload);
    } else {
      await updateDoc(privateRef, {
        email: payload.email,
        phone: payload.phone,
        address: payload.address,
        city: payload.city,
        postalCode: payload.postalCode,
        country: payload.country,
        updatedAt: payload.updatedAt,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, privatePath);
  }
}

export function subscribeUserCart(
  uid: string,
  onCartUpdate: (items: CartItem[]) => void
): () => void {
  const cartPath = `users/${uid}/cart`;
  const cartQuery = query(
    collection(db, 'users', uid, 'cart'),
    where('userId', '==', uid)
  );

  return onSnapshot(
    cartQuery,
    (snapshot) => {
      const reconstructed: CartItem[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const productId = typeof data.productId === 'string' ? data.productId : '';
        const size = data.size as ProductSize;
        const quantity =
          typeof data.quantity === 'number'
            ? Math.max(1, Math.min(10, Math.floor(data.quantity)))
            : 1;
        const product = PRODUCTS_CATALOG.find((p) => p.id === productId);
        if (product && VALID_SIZES.has(size)) {
          reconstructed.push({
            id: docSnap.id,
            product,
            size,
            quantity,
          });
        }
      });
      onCartUpdate(reconstructed);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, cartPath);
    }
  );
}

export async function upsertCartItemInFirestore(
  uid: string,
  item: CartItem
): Promise<void> {
  const safeId = toSafeId(item.id);
  const itemPath = `users/${uid}/cart/${safeId}`;
  const itemRef = doc(db, 'users', uid, 'cart', safeId);
  const safeQty = Math.max(1, Math.min(10, Math.floor(item.quantity)));
  const safeProductId = toSafeId(item.product.id).slice(0, 100);
  const safeSize: ProductSize = VALID_SIZES.has(item.size) ? item.size : 'M';

  try {
    await setDoc(itemRef, {
      userId: uid,
      productId: safeProductId,
      size: safeSize,
      quantity: safeQty,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, itemPath);
  }
}

export async function removeCartItemFromFirestore(
  uid: string,
  cartItemId: string
): Promise<void> {
  const safeId = toSafeId(cartItemId);
  const itemPath = `users/${uid}/cart/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'cart', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, itemPath);
  }
}

export async function clearCartInFirestore(
  uid: string,
  items: CartItem[]
): Promise<void> {
  if (items.length === 0) return;
  const cartPath = `users/${uid}/cart`;
  try {
    const batch = writeBatch(db);
    for (const item of items) {
      batch.delete(doc(db, 'users', uid, 'cart', toSafeId(item.id)));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, cartPath);
  }
}

export async function saveOrderToFirestore(
  uid: string,
  confirmation: OrderConfirmation,
  customerEmail: string,
  shippingForm: CheckoutFormValues
): Promise<void> {
  const safeOrderId = toSafeId(confirmation.orderNumber);
  const orderPath = `orders/${safeOrderId}`;
  const boundedItems: PersistedOrderItem[] = confirmation.items
    .slice(0, 25)
    .map((item) => ({
      productId: clampString(item.product.id, 100),
      name: clampString(item.product.name, 140),
      size: VALID_SIZES.has(item.size) ? item.size : 'M',
      quantity: Math.max(1, Math.min(10, Math.floor(item.quantity))),
      price: item.product.price,
    }));

  const safeOrderNumber = confirmation.orderNumber
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '-')
    .slice(0, 32);

  try {
    await setDoc(doc(db, 'orders', safeOrderId), {
      orderNumber: safeOrderNumber,
      userId: uid,
      customerName: clampString(confirmation.customerName, 120) || 'Customer',
      email: clampString(confirmation.email || customerEmail, 150) || 'member@newway.in',
      shippingAddress: clampString(confirmation.shippingAddress, 350),
      paymentMethod: confirmation.paymentMethod,
      items: boundedItems,
      subtotal: confirmation.summary.subtotal,
      shipping: confirmation.summary.shipping,
      tax: confirmation.summary.tax,
      total: confirmation.summary.total,
      totalItems: Math.max(1, Math.min(250, Math.floor(confirmation.summary.totalItems))),
      status: 'confirmed',
      estimatedDelivery: clampString(confirmation.estimatedDelivery, 80) || '3–5 business days',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, orderPath);
  }

  await Promise.all([
    savePrivateShippingProfile(uid, customerEmail, shippingForm),
    clearCartInFirestore(uid, confirmation.items),
  ]);
}

export function subscribeUserOrders(
  uid: string,
  onOrdersUpdate: (orders: PersistedOrder[]) => void
): () => void {
  const ordersPath = 'orders';
  const ordersQuery = query(
    collection(db, 'orders'),
    where('userId', '==', uid),
    limit(25)
  );

  return onSnapshot(
    ordersQuery,
    (snapshot) => {
      const list: PersistedOrder[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const createdAtTs = data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();
        list.push({
          id: docSnap.id,
          orderNumber: String(data.orderNumber ?? docSnap.id),
          userId: String(data.userId ?? uid),
          customerName: String(data.customerName ?? ''),
          email: String(data.email ?? ''),
          shippingAddress: String(data.shippingAddress ?? ''),
          paymentMethod:
            data.paymentMethod === 'cod'
              ? 'cod'
              : data.paymentMethod === 'gpay'
              ? 'gpay'
              : 'card',
          items: Array.isArray(data.items) ? (data.items as PersistedOrderItem[]) : [],
          subtotal: Number(data.subtotal ?? 0),
          shipping: Number(data.shipping ?? 0),
          tax: Number(data.tax ?? 0),
          total: Number(data.total ?? 0),
          totalItems: Number(data.totalItems ?? 0),
          status: data.status === 'cancelled' ? 'cancelled' : 'confirmed',
          estimatedDelivery: String(data.estimatedDelivery ?? '3–5 business days'),
          createdAtMs: createdAtTs,
        });
      });
      list.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onOrdersUpdate(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, ordersPath);
    }
  );
}

export async function cancelOrderInFirestore(orderId: string): Promise<void> {
  const safeId = toSafeId(orderId);
  const orderPath = `orders/${safeId}`;
  try {
    await updateDoc(doc(db, 'orders', safeId), {
      status: 'cancelled',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, orderPath);
  }
}

