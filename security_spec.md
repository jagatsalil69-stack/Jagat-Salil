# New Way — Firestore Security Specification & Red Team Audit

## 1. Data Invariants
1. **Strict Identity Ownership**: No user can read, list, create, update, or delete another user's `/users/{userId}`, `/users/{userId}/private/{docId}`, `/users/{userId}/cart/{cartItemId}`, or `/orders/{orderId}` document.
2. **Email Verification Enforcement**: Every authenticated write requires `request.auth != null && request.auth.token.email_verified == true`.
3. **PII Isolation**: Contact email, phone, and shipping address reside exclusively in `/users/{userId}/private/{docId}` or user-owned `/orders/{orderId}`, never in any publicly or broadly readable collection.
4. **Master Gate Sync**: Subcollections `/users/{userId}/private/{docId}` and `/users/{userId}/cart/{cartItemId}` verify parent `/users/{userId}` existence via `exists(...)` (or `get(...)` for owner verification) and enforce `userId == request.auth.uid` on every document.
5. **Strict Key & Type Enforcement**: Every `create` verifies `keys().hasAll(...) && keys().hasOnly(...)` and every `update` runs inside `isValid[Entity](incoming())` with `affectedKeys().hasOnly(...)`, `createdAt == existing().createdAt`, immutable `uid`/`userId`, and `updatedAt == request.time`.
6. **Terminal Order Locking & No Client Escalation**: Orders are created with `status == 'confirmed'`; once `existing().status == 'cancelled'`, no further updates are permitted. Orders cannot be deleted by clients, and order prices/items/totals are immutable after creation.
7. **Path & Payload Poisoning Protection**: All path variables pass `isValidId()` (`^[a-zA-Z0-9_\\-]+$`, length `<= 128`), and every string and list enforces `.size()` upper bounds.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-User Profile Spoof**: Authenticated user `uidA` tries creating `/users/uidB` with `uid: "uidB"`. -> **DENIED** (`!isOwner(userId)` & `uid != request.auth.uid`).
2. **Ghost Field Shadow Injection**: User `uidA` sends `{ uid: "uidA", displayName: "Aanya", isAdmin: true, createdAt: serverTimestamp, updatedAt: serverTimestamp }`. -> **DENIED** (`keys().hasOnly(...)` rejects `isAdmin`).
3. **Unverified Email Bypass**: Token with `email: "a@newway.in"` and `email_verified: false` tries writing `/users/uidA`. -> **DENIED** (`isVerifiedUser()` requires `email_verified == true`).
4. **Cross-User PII Read**: User `uidB` tries reading `/users/uidA/private/profile`. -> **DENIED** (`!isOwner(userId)`).
5. **Cart Quantity Overflow / Negative Attack**: User `uidA` tries creating a cart item with `quantity: 999` or `quantity: 0`. -> **DENIED** (`quantity >= 1 && quantity <= 10`).
6. **Invalid Garment Size Injection**: User `uidA` writes cart item with `size: "XXXXL"` or oversized string. -> **DENIED** (`size in ['XS', 'S', 'M', 'L', 'XL']`).
7. **Client Timestamp Forgery**: User `uidA` sends `createdAt: "2020-01-01T00:00:00Z"` or stale `updatedAt` instead of `request.time`. -> **DENIED** (`createdAt == request.time`).
8. **Blanket Order List Scraping**: User `uidB` runs `getDocs(collection(db, 'orders'))` without `.where('userId', '==', uidB)`. -> **DENIED** (`allow list` requires `resource.data.userId == request.auth.uid`).
9. **Order Price / Total Tampering on Update**: User `uidA` tries updating `orders/ord1` to set `total: 1` or `items: []`. -> **DENIED** (`affectedKeys().hasOnly(['status'])`).
10. **Terminal Order Resurrection**: User `uidA` tries updating an order whose `existing().status == 'cancelled'` back to `'confirmed'`. -> **DENIED** (`existing().status != 'cancelled'`).
11. **Oversized Document ID Poisoning**: Attacker requests `/users/uidA/cart/<200-char string with spaces/slashes>`. -> **DENIED** (`isValidId()` rejects >128 chars or non `[a-zA-Z0-9_-]`).
12. **Unbounded Order Items Array**: User `uidA` sends an order with `items: []` or 50 items or non-map element `[123]`. -> **DENIED** (`items.size() >= 1 && items.size() <= 25 && items[0] is map`).
