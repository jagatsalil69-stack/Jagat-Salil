# New Way — Java Spring Boot Backend

This directory contains the Java 17 / Spring Boot 3.3 REST API backend designed to power the New Way e-commerce storefront.

## Endpoints

- `GET /api/products` — Supports optional query parameters `gender`, `category`, `search`, `minPrice`, `maxPrice`, and `sort`.
- `GET /api/products/{id}` — Returns full details for a single product.
- `POST /api/orders` — Validates customer shipping/payment details and creates an order confirmation.
- `POST /api/auth/login` — Authenticates a user account (demo credentials).
- `POST /api/auth/signup` — Registers a new customer profile.

## Running Locally (Java 17+ & Maven)

```bash
cd backend-java
mvn spring-boot:run
```

The backend runs on `http://localhost:8080`. To point the React frontend to the running Java server, set:

```bash
VITE_API_BASE_URL=http://localhost:8080
```
