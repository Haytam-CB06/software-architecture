# MultiShop endpoint and database QA

Date: 2026-10-25. Gateway: http://127.0.0.1:4000. Preview: http://localhost:5180/.

## Running local stack

| Component | Address | Result |
| --- | --- | --- |
| Vite frontend | `:5180` | Browser preview running |
| API gateway | `:4000/health` | 200 |
| User service and MongoDB | `:4001/health`, `:27017` | 200; 17 users including one browser QA registration |
| Product service and PostgreSQL | `:5001/health`, `:55432` | 200; 120 products, 36 reviews; Elasticsearch search status is down, SQL fallback is active |
| Order service and MariaDB | `:8080/health`, `:33306` | 200; 11 orders after safe browser checkout |

The isolated PostgreSQL and MariaDB data directories are under `.local-data/` and ignored by Git. MongoDB data and Maven downloads are under `D:\MultiShop-local-data` to avoid the full C drive. Docker Desktop was not used because its Linux engine pipe is unavailable.

## Gateway checks

| Request | Result | Evidence |
| --- | --- | --- |
| `GET /api/products?limit=2` | 200 | `X-Total-Count: 120` |
| `GET /api/products?q=Sony` | 200 | 4 matching records |
| `GET /api/products?category=Audio&in_stock_only=true` | 200 | 9 available audio records |
| `GET /api/products/12` and `/api/products/12/reviews` | 200 | Product detail and review data |
| `GET /api/products/categories` | 200 | 12 categories |
| `POST /api/auth/login`, `GET /api/auth/me` | 200 | Seeded customer and admin authenticated in browser |
| `POST /api/auth/register` | 201 | Browser QA account created in MongoDB |
| `GET /api/auth/wishlist` | 200 | Seeded wishlist visible in browser |
| `POST /api/orders` → `POST /api/orders/11/payment-intent` → `POST /api/orders/11/payment-webhook` | 201 / success | Browser checkout, simulated payment; order #11 PAID, $251.10 after $27.90 `WELCOME10` discount |
| `GET /api/orders`, `GET /api/orders/user/2` | 200 | 11 total; customer order #11 shown in history |
| `GET /api/orders/promotions` | 200 | Four default promotion rules; `WELCOME10` used once |
| `GET /api/auth/admin/users` | 200 | `X-Total-Count: 17` |
| `GET /api/products/reviews` | 200 | `X-Total-Count: 36` |
| `PUT /api/products/1`, `GET /api/auth/admin/audit-logs` | 200 | Product stock edited and restored to 0; 2 audit entries |
| `GET /api/admin/ops/overview` | 200 | Gateway and all three services report `up` |

## Remaining endpoint limitations

- `GET /api/auth/admin/analytics/orders?days=30` returns **200 with `totalOrders: 0`**, while MariaDB and `GET /api/orders` show 11. The user service's event projection is disabled because `RABBIT_URL` is unset and RabbitMQ is unavailable; the order service also starts with RabbitMQ excluded. The frontend now detects recent orders and displays an out-of-date warning instead of false zero charts. The endpoint remains incorrect.
- `GET :5001/health` returns `"search":"down"`. Elasticsearch on `:9200` is unavailable. SQL-backed `GET /api/products?q=Sony` works; `POST :5001/api/products/search/reindex` did not finish within a five-second probe while the index was unavailable.
- Promotions are held in the existing order service's memory and reset to defaults on restart. The schema has no persistent promotion storage, and backend business logic was left unchanged.
- Production dependency audit: the frontend has **0 advisories** after a nonbreaking lockfile refresh. Gateway has **10** (1 critical), and user service has **8** (2 critical); those backend dependency trees were not upgraded under the no-backend-change constraint. Resolve and retest them before deployment.

## Repeatability and tests

Run the local seed after starting the services:

```powershell
.\scripts\seed_local_demo.ps1
```

Second run: **0 products, 0 users, 0 wishlists, 0 orders, 0 reviews created**. After fixing two image URLs, a subsequent run also made **0 repairs**. All 12 seeded image URLs returned HTTP 200.

- Frontend `npm run build`: passed (TypeScript and Vite).
- Frontend `npm run lint`: passed.
- Gateway Jest: 1 test passed.
- User-service Jest: 1 test passed.
- Product-service pytest in its `.venv`: 1 test passed (dependency deprecation warnings).
- Order-service Maven: 3 tests passed (H2 test database).
- Latest frontend build and lint after responsive navigation and admin analytics fixes: passed.

No backend business logic or API contracts were changed. The user service only gained a development dependency for the local MongoDB startup script. The full app is **not deploy-ready** until the analytics/event, dependency, and production catalog/payment limitations are resolved.
