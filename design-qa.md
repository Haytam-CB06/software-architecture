# MultiShop design QA

Date: 2026-10-25. Direction: bright, product-first. Local preview: http://localhost:5180/.

## Browser coverage

Reviewed at a 1280 × 720 desktop viewport and a 390 × 844 mobile viewport. The live browser loaded catalog data through the Vite `/api` proxy, gateway, and PostgreSQL; no product cards are hardcoded in the frontend.

| Screen or flow | Result |
| --- | --- |
| Home and navigation | Responsive hero, category navigation, search and featured items render; hero image loads. |
| Catalog, search, filters | 120 API products; `Sony` returns 4 results, Audio narrows to 2, in-stock narrows to 1. Stock, rating, pagination and product details reflect API data. |
| Product details and reviews | Modal, related products, seeded review and representative-image disclosure render on mobile. |
| Cart and checkout | Drawer works above the header at both widths; Escape/backdrop close it. Simulated checkout shows the no-card-charge notice. Browser order #11 persisted as PAID with `WELCOME10` discount. |
| Sign-in, registration, profile | Seeded customer/admin login and new-account registration work. Profile edit saved through the API and was restored. Sign-out returns to Home. |
| Wishlist and orders | Seeded records render; a new account shows clear empty states. Checkout order appears in customer history. |
| Admin | Products, orders, users, reviews, promotions and ops load. Product edit/restore created two audit entries. Controls and order timeline received contrast and labeling fixes. |
| Admin analytics | The UI cross-checks a zero analytics projection against recent Orders records and shows an out-of-date warning instead of misleading zero charts. |

## Current pre-deploy visual review

Current run: mobile storefront at 390 px, product details at 390 px, mobile admin analytics at 390 px, and admin analytics at 1280 px. The desktop browser was not available for the full storefront in this capture session; see the wider coverage recorded above from the preceding QA run. Browser console check returned no errors or warnings.

| Step | Screen | Health |
| --- | --- | --- |
| 1 | Mobile home and department navigation | Good after wrapping category links; live featured products render. |
| 2 | Mobile catalog | Good; filters stack cleanly and 120 real API products paginate. |
| 3 | Mobile product details | Good; details, review, and related items fit the modal; generic photos are clearly disclosed. |
| 4 | Admin analytics, desktop and mobile | Clear warning for the stale projection; reports the RabbitMQ dependency. |

The preview still has production gaps: category photography repeats across different models, analytics does not reconcile with persisted orders, and payment is simulated. A screenshot review cannot establish WCAG conformance; keyboard and screen-reader checks are still needed before claiming accessibility compliance.

## Changes made during QA

- Fixed modal and cart stacking, mobile cart width, desktop content width, auth and order contrast, admin row and status contrast, horizontal mobile nav scrollbars, and catalog search-field sizing.
- Wrapped department and signed-in account navigation on narrow screens so the final links remain visible without requiring hidden horizontal scrolling.
- Added accessible names for search, filters, tracking/status controls, promotion fields and audit search; disabled add actions for out-of-stock products.
- Added recovery states for failed catalog requests, readable empty states, image fallbacks and truthful payment messaging.
- Scoped browser notifications to the signed-in account so another account does not inherit them.
- Added an admin analytics data-consistency warning when recent order records are missing from the event projection.
- Replaced two broken Unsplash image URLs and verified all 12 category URLs return HTTP 200.

## Screenshots

- [Desktop home](frontend-app/qa-home-desktop.jpg)
- [Desktop catalog](frontend-app/qa-catalog-desktop.jpg)
- [Mobile home](frontend-app/qa-home-mobile.jpg)
- [Mobile catalog](frontend-app/qa-catalog-mobile.jpg)
- [Mobile product detail](frontend-app/qa-mobile-product.png)
- [Mobile cart and checkout](frontend-app/qa-mobile-cart.png)
- [Current mobile home](frontend-app/qa-predeploy-home-mobile.png)
- [Current mobile catalog](frontend-app/qa-predeploy-catalog-mobile.png)
- [Current mobile product details](frontend-app/qa-predeploy-product-mobile.png)
- [Current mobile sign-in](frontend-app/qa-predeploy-signin-mobile.png)
- [Current admin analytics warning, desktop](frontend-app/qa-admin-analytics-warning.png)
- [Current admin analytics warning, mobile](frontend-app/qa-mobile-admin-analytics-warning.png)

## Remaining deployment limitations

- Admin analytics responds but reports zero despite 11 persisted orders because the RabbitMQ consumer/projection is not running. Docker Desktop has no active engine, and RabbitMQ is not installed locally.
- Elasticsearch is down. Catalog search correctly uses the product service's SQL fallback, but indexed search and reindex are unverified.
- The licensed Unsplash images are representative category photos reused across products. They are disclosed as such in product details; exact approved product photography is needed for a production catalog. See [image provenance](docs/catalog-image-rights.md).
- Checkout uses the existing simulated payment webhook. It is safe for local QA, but there is no live payment provider approval or production payment verification in this request.
- Production dependency audit still reports 10 gateway advisories (1 critical) and 8 user-service advisories (2 critical). The frontend audit is clean after a nonbreaking dependency refresh.

The shopping flows work locally, but the whole app is not yet deploy-ready because of these gaps.

**Verdict: not ready for pre-deployment sign-off.**
