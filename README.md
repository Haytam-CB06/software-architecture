# My Place

An online shop for students who move to Famagusta, built with microservices.
Course project for **SFWE415 Software Architecture**.

**Team:** Seyi Andrew Cummings, Abdalla Ali, Haytam Charafi

This is a reworked version of MultiShop, an earlier project from Haytam Charafi's
repository (github.com/Haytam-CB06/software-architecture).

## Start it

You need Docker Desktop and nothing else. In PowerShell, from this folder:

```powershell
.\platform\start.ps1
```

Then open **http://localhost:8000**. The first start takes longer, because Docker
downloads and builds everything. More help: [HOW-TO-RUN.txt](HOW-TO-RUN.txt).

| Demo login | Password (unusual on purpose: Chrome interrupts sign-in with a warning when a password is well known) |
|---|---|
| `admin@shop.test` | `MyPlace-admin-26` |
| `customer1@shop.test` to `customer12@shop.test` | `MyPlace-student-26` |

Promo codes: `WELCOME10`, `SAVE20`, `STUDY15` (only for the Study shelf).

## The parts

```
 Browser -> web (React) -> gateway (TypeScript)
                              |-> accounts (Node)   -> MongoDB
                              |-> catalog  (Python) -> PostgreSQL + Elasticsearch
                              |-> orders   (Java)   -> MySQL
                              |-> insights (Node)   -> MongoDB, its own database
                                     ^
              orders -> RabbitMQ ----'   "an order was paid"
```

| Folder | What it is |
|---|---|
| `apps/web` | the website: shop, account and admin pages |
| `apps/gateway` | the front door: checks logins, forwards calls, places orders |
| `services/accounts` | sign up, sign in, customers, saved products |
| `services/catalog` | products, stock, search, reviews |
| `services/orders` | orders, pretend payment, delivery, promo codes |
| `services/insights` | admin charts and the log of admin changes |
| `platform` | starts everything, and a check of the running shop |

## What a customer and an admin can do

- **Customer:** tick a move-in list, search (typing mistakes are fine), filter, save
  products, order with a promo code, pay (pretend) or cancel, follow the order, write reviews
- **Admin:** see charts, send and deliver orders, change products, customers, reviews
  and promo codes, see which services are working and who changed what

## What is new in this version

| Area | Already in MultiShop | New here |
|---|---|---|
| Services | gateway, users, products, orders | insights as a separate service, new folder structure |
| Website | shop, cart, wishlist, orders, admin | new design, three languages (English, Turkish, Arabic), an own address for every page, code split by feature |
| Orders | reserve, save, undo | prices and buyer no longer come from the browser, promo codes kept in MySQL, unpaid orders can be cancelled |
| Reviews | stars, text, helpful votes | the name and "bought it here" are checked by the server |
| When something breaks | search without Elasticsearch, message queue | timeouts, circuit breaker, health checks that test the database |
| Running it | five programs started by hand | one command, a Dockerfile per program |
| Demo data | a general store | 51 student products, sources in [docs/catalog-image-rights.md](docs/catalog-image-rights.md) |

## Read more

- **Start here:** [My Place explained in simple words](docs/PROJECT-EXPLAINED.md), with the reasons
  for every decision
- For the presentation: [frontend](docs/team/1-frontend.md), [backend](docs/team/2-backend.md),
  [database](docs/team/3-database.md)
- Try each service yourself: [docs/MICROSERVICES-HANDS-ON.md](docs/MICROSERVICES-HANDS-ON.md)

## What it does not do

It is a course project, so these are left out on purpose: real payment, emails, a new
password when you forget yours, and giving money back. More limits
are listed at the end of the backend part.
