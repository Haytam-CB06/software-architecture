# MultiShop Microservices: A Hands-On Guide

This guide is for **testing the project yourself** and seeing what each
microservice does. Every command is written for **Windows PowerShell**
(the VS Code terminal works too).

Chapter links (Ch 1–5) point to the *Software Architecture in Practice*
slides from the course.

---

## 1. The big picture

MultiShop is an online shop built as **5 separate programs** (microservices)
plus some **infrastructure** (databases and a message queue). Each program
runs on its own port and could be built by a different team.

```
 Browser  ──►  Website (React)            :5173
                   │  every call goes to /api/...
                   ▼
              API Gateway (Node/TS)       :4000   ← checks the login token, forwards calls
              │            │            │
              ▼            ▼            ▼
      User service   Product service   Order service
      Node + Express Python + FastAPI  Java + Spring Boot
      :4001          :5001             :8080
      MongoDB        Postgres          MySQL
      :27017         :5433*            :3306
                     + Elasticsearch
                       :9200
              ▲                             │
              │   "order.placed" message    │
              └──────── RabbitMQ ◄──────────┘
                        :5672  (web UI :15672)
```

\* Postgres normally uses port 5432. On this laptop 5432 is already taken, so
it runs on **5433** (set in `infra/docker-compose.local.yml` and
`services/product-service/.env`).

| Microservice | Language | Owns this data | Its database |
|---|---|---|---|
| **Gateway** | TypeScript (Express) | nothing; it only forwards | none |
| **User service** | JavaScript (Express) | users, logins, wishlist, audit log, order analytics | MongoDB |
| **Product service** | Python (FastAPI) | products, stock, reviews, search | Postgres + Elasticsearch |
| **Order service** | Java (Spring Boot) | orders, payments (fake), shipping, promo codes | MySQL |
| **Website** | React + TypeScript | nothing; it only shows things | none |

**The key rule of microservices** (Ch 5, slide 18): each service owns its own
data, and other services can only reach that data **through its API** (HTTP
calls or messages), never by reading another service's database directly.

### Two ways services talk (the "connectors" from Ch 1)

1. **HTTP request/response (synchronous):** the caller **waits** for the
   answer. Example: the gateway asks the product service for the product list.
2. **Message queue (asynchronous):** the sender **drops a message and moves
   on**, and the receiver handles it later. Example: the order service posts
   `order.placed` to RabbitMQ, and the user service picks it up to update the
   admin charts.

---

## 2. Start and stop everything yourself

Open **one PowerShell window per program**. Start them in this order:
databases first, then services, then the gateway, then the website.

```powershell
# Go to the project (run this in every new window)
cd "$HOME\Desktop\university 👷‍♂️\Software Architecture\software-architecture"
```

**Window 1: databases (Docker Desktop must be running, not paused)**
```powershell
docker compose -p multishop -f infra/docker-compose.yml -f infra/docker-compose.local.yml up -d
docker compose -p multishop -f infra/docker-compose.yml ps    # wait until all 5 say "healthy"
```

**Window 2: user service**
```powershell
cd services\user-service
npm run dev
```

**Window 3: product service**
```powershell
cd services\product-service
.\.venv\Scripts\python.exe -m uvicorn app.main:app --port 5001
```

**Window 4: order service (Java).** Java can't open paths that contain an
emoji (👷‍♂️), so we build the app, copy it to a plain folder, and run it from
there:
```powershell
$env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-17.0.21.9-hotspot"
cd services\order-service
.\mvnw.cmd -q -DskipTests package       # only needed after code changes
New-Item -ItemType Directory -Force "$env:TEMP\multishop" | Out-Null
Copy-Item target\order-service-0.0.1-SNAPSHOT.jar "$env:TEMP\multishop\order-service.jar"
& "$env:JAVA_HOME\bin\java.exe" -jar "$env:TEMP\multishop\order-service.jar" --spring.profiles.active=rabbit
```
`--spring.profiles.active=rabbit` turns on RabbitMQ messages. Without it,
orders still work but the admin charts never update.

**Window 5: gateway**
```powershell
cd gateway
npm run dev
```

**Window 6: website**
```powershell
cd frontend-app
npm run dev
```
Then open **http://localhost:5173**.

**Demo accounts** (created by `scripts/seed_users.js`):
- Admin: `admin@shop.test` / `Admin123!`
- Customer: `alex.morgan@example.com` / `Password123!` (any `@example.com` demo user)

**To stop:** press `Ctrl + C` in each window. To stop the databases:
```powershell
docker compose -p multishop -f infra/docker-compose.yml down
```
(Add `-v` at the end only if you want to **delete all data** and start fresh.)

---

## 3. Get ready to test (run once per PowerShell window)

Paste this into a new PowerShell window. It logs in as a customer and as the
admin, and saves the login tokens in variables so the later commands can use
them.

```powershell
$G = "http://localhost:4000"     # the gateway: the shop's front door

# Log in as a customer
$body = @{ email = "alex.morgan@example.com"; password = "Password123!" } | ConvertTo-Json
$login = Invoke-RestMethod -Method Post -Uri "$G/api/auth/login" -ContentType "application/json" -Body $body
$C = @{ Authorization = "Bearer $($login.token)" }      # customer headers
$myId = $login.user.orderUserId
"Logged in as $($login.user.name), orderUserId = $myId"

# Log in as the admin
$body = @{ email = "admin@shop.test"; password = "Admin123!" } | ConvertTo-Json
$adminLogin = Invoke-RestMethod -Method Post -Uri "$G/api/auth/login" -ContentType "application/json" -Body $body
$A = @{ Authorization = "Bearer $($adminLogin.token)" } # admin headers
```

Tokens expire after **1 hour**. If you start getting `401`, run this block
again.

**Helper for seeing errors.** `Invoke-RestMethod` stops on errors and hides
the status code. Paste this small function once, then wrap any call in `Try-Api { ... }`
to see the status code and message:
```powershell
function Try-Api([scriptblock]$call) {
  try { & $call } catch {
    "HTTP $($_.Exception.Response.StatusCode.value__): $($_.ErrorDetails.Message)"
  }
}
```

---

## 4. Each microservice, one by one

### 4.1 API Gateway (port 4000)

**What it does:** it's the single front door. The website only knows this
address. The gateway:
- checks the **login token (JWT)** and whether you're an **admin**,
- **forwards** the request to the right service,
- **rate-limits**: max 200 requests per minute,
- gives every request a tracking number, **`X-Request-Id`**,
- runs the **"place order" workflow**: reserve stock → create order → undo if it fails.

Code: `gateway/src/index.ts` (one route per API path) and
`gateway/src/auth.middleware.ts` (the token check).

**Try it:**
```powershell
Invoke-RestMethod "$G/health"                                  # is the gateway alive?

Try-Api { Invoke-RestMethod "$G/api/auth/me" }                 # no token -> 401
Invoke-RestMethod "$G/api/auth/me" -Headers $C                 # with token -> your profile

Try-Api { Invoke-RestMethod "$G/api/auth/admin/users" -Headers $C }   # customer -> 403
(Invoke-RestMethod "$G/api/auth/admin/users?limit=3" -Headers $A).Count  # admin -> works
```

**What to notice:** the gateway rejects you **before** any service is called.
Security lives in one place. That's convenient, but it's also a risk (see
Experiment E5).

**Service health page (admin):**
```powershell
Invoke-RestMethod "$G/api/admin/ops/overview" -Headers $A
```
The gateway calls each service's `/health` and reports `up` or `down`. This is
the **Monitor** tactic (Ch 4, slide 15).

---

### 4.2 User service (port 4001, MongoDB)

**What it does:** sign-up, login (it creates the JWT token), your profile, your
wishlist, the admin user list, the audit log of admin actions, and the
**admin order analytics** (built from RabbitMQ messages).

Code: `services/user-service/src/routes/auth.routes.js`,
models in `src/models/`, RabbitMQ listener in `src/events/orderEventConsumer.js`.

**Try it (through the gateway):**
```powershell
# Register a new user (change the email each time you run it)
$new = @{ name = "Abdalla Test"; email = "abdalla.test1@example.com"; password = "Test12345!" } | ConvertTo-Json
Try-Api { Invoke-RestMethod -Method Post -Uri "$G/api/auth/register" -ContentType "application/json" -Body $new }
# Run it again with the same email -> 409 "Email already in use"

# Wishlist: add product 3, then look at it
Invoke-RestMethod -Method Post "$G/api/auth/wishlist/3" -Headers $C
Invoke-RestMethod "$G/api/auth/wishlist" -Headers $C

# Admin: audit log and order analytics
(Invoke-RestMethod "$G/api/auth/admin/audit-logs?limit=5" -Headers $A) | Format-Table action, target, createdAt
(Invoke-RestMethod "$G/api/auth/admin/analytics/orders" -Headers $A).summary
```

**Look inside its database (MongoDB):**
```powershell
docker exec multishop-mongodb-1 mongosh user-service --quiet --eval "db.users.find({}, {email:1, role:1, orderUserId:1, _id:0}).limit(5).toArray()"
docker exec multishop-mongodb-1 mongosh user-service --quiet --eval "db.orderevents.countDocuments()"
```
**What to notice:** passwords are stored only as a **hash** (`passwordHash`),
never as plain text. `orderUserId` is a plain number. The order service (Java)
uses it to know whose order is whose, because it can't read MongoDB.

---

### 4.3 Product service (port 5001, Postgres + Elasticsearch)

**What it does:** the product catalog, categories, **stock**
(reserve/release), reviews with "helpful" votes, recommendations, and
**search** through Elasticsearch.

Code: `services/product-service/app/main.py` (all routes),
`app/search.py` (Elasticsearch), `app/models.py` (tables).

**Easiest way to explore it:** open **http://localhost:5001/docs**. FastAPI
makes this page for you automatically. Click any route → **Try it out** →
**Execute**.

**Try it (through the gateway):**
```powershell
Invoke-RestMethod "$G/api/products/categories"
(Invoke-RestMethod "$G/api/products?limit=3") | Select-Object id, name, price, stock, category
(Invoke-RestMethod "$G/api/products?q=headphone&limit=5") | Select-Object id, name   # search
(Invoke-RestMethod "$G/api/products?q=hedphones&limit=5") | Select-Object id, name   # typo still works (fuzzy search)
Invoke-RestMethod "$G/api/products/1" | Select-Object name, stock, rating_avg, rating_count

# Write a review for product 1
$review = @{ author_name = "Abdalla"; rating = 5; comment = "Testing the product service" } | ConvertTo-Json
Invoke-RestMethod -Method Post "$G/api/products/1/reviews" -ContentType "application/json" -Body $review
```

**Look inside its database (Postgres):**
```powershell
docker exec multishop-postgres-1 psql -U postgres -d product_service -c "select id, name, stock, category from products order by id limit 5;"
docker exec multishop-postgres-1 psql -U postgres -d product_service -c "select product_id, author_name, rating from product_reviews order by id desc limit 3;"
```
**And inside Elasticsearch (the search copy):**
```powershell
Invoke-RestMethod "http://localhost:9200/products/_count"
```
**What to notice:** the products are stored **twice**: Postgres is the main
copy, and Elasticsearch holds a search copy. The search copy is updated
whenever a product changes.

---

### 4.4 Order service (port 8080, MySQL)

**What it does:** creates orders, works out totals and **promo codes**
(`WELCOME10`, `SAVE20`, `VIP30`, `BOOKS15`), fake **payments**
(payment-intent → webhook), **shipping** status, and sends the
**`order.placed`** message to RabbitMQ.

Code: `services/order-service/src/main/java/com/example/order_service/`
→ `api/OrderController.java` (routes), `model/` (tables),
`config/OrderEventPublisher.java` (sends the RabbitMQ message).

**Try the whole order journey (through the gateway):**
```powershell
# 1. Look at product 2 and its stock BEFORE
$p = Invoke-RestMethod "$G/api/products/2"; "stock before: $($p.stock)"

# 2. Place an order with a promo code
$order = @{
  userId = $myId
  couponCode = "SAVE20"
  shippingAddress = "Famagusta, North Cyprus"
  items = @(@{ productId = $p.id; quantity = 2; unitPrice = $p.price; category = $p.category })
} | ConvertTo-Json -Depth 5
$o = Invoke-RestMethod -Method Post "$G/api/orders" -Headers $C -ContentType "application/json" -Body $order
$o | Select-Object id, status, paymentStatus, totalAmount, discountAmount, couponCode

# 3. Stock AFTER: it went down by 2 (the gateway asked the product service to reserve it)
"stock after: $((Invoke-RestMethod "$G/api/products/2").stock)"

# 4. Pay (fake): get a payment intent, then confirm it with the "webhook"
$pi = Invoke-RestMethod -Method Post "$G/api/orders/$($o.id)/payment-intent" -Headers $C
$hook = @{ paymentReference = $pi.paymentReference; status = "succeeded" } | ConvertTo-Json
Invoke-RestMethod -Method Post "$G/api/orders/$($o.id)/payment-webhook" -Headers $C -ContentType "application/json" -Body $hook | Select-Object id, status, paymentStatus

# 5. Admin ships it, then marks it delivered
$ship = @{ trackingId = "TRK-12345"; status = "SHIPPED" } | ConvertTo-Json
Invoke-RestMethod -Method Post "$G/api/orders/$($o.id)/shipment" -Headers $A -ContentType "application/json" -Body $ship | Select-Object id, status, shippedAt
$ship = @{ trackingId = "TRK-12345"; status = "DELIVERED" } | ConvertTo-Json
Invoke-RestMethod -Method Post "$G/api/orders/$($o.id)/shipment" -Headers $A -ContentType "application/json" -Body $ship | Select-Object id, status, deliveredAt

# 6. My orders
(Invoke-RestMethod "$G/api/orders/user/$myId" -Headers $C) | Select-Object id, status, totalAmount

# 7. Did the RabbitMQ message reach the admin charts?
(Invoke-RestMethod "$G/api/auth/admin/analytics/orders" -Headers $A).summary
```
The order moves from **PENDING → PAID → SHIPPED → COMPLETED**.

**Look inside its database (MySQL):**
```powershell
docker exec multishop-mysql-1 mysql -uroot -proot order_service -e "select id, user_id, status, payment_status, total_amount, coupon_code from orders order by id desc limit 5;"
```
**What to notice:**
- The order only stores `productId` and `userId` as **numbers**. It doesn't
  store the product name or the user's email, because those belong to other
  services.
- **Promo codes are kept in memory, not in MySQL.** Restart the order service
  and any promo-code changes are lost (an improvement idea for Ch 4).

---

### 4.5 RabbitMQ (the message connector)

**What it does:** carries messages between services, so the sender doesn't have
to wait for the receiver.

Open **http://localhost:15672** (user `guest`, password `guest`) → the
**Queues and Streams** tab. You'll see 2 queues:
- **`order.placed`**: new-order messages. *Consumers = 1* means the user
  service is listening.
- **`order.placed.dlq`**: the "dead letter queue". Messages that couldn't be
  processed end up here instead of being lost.

Experiments E3 and E4 below show it in action.

---

## 5. Experiments: break things on purpose (Ch 4, Availability)

The best way to understand a distributed system is to **turn one part off
and watch what happens**. Run section 3 first so `$G`, `$C` and `$A` exist.

### E1: Search keeps working without Elasticsearch (*graceful degradation*)
```powershell
docker stop multishop-elasticsearch-1
Invoke-RestMethod "http://localhost:5001/health"                      # search: down
(Invoke-RestMethod "$G/api/products?q=headphone&limit=5") | Select-Object id, name   # still works
(Invoke-RestMethod "$G/api/products?q=hedphones&limit=5") | Select-Object id, name   # typo: now finds nothing
docker start multishop-elasticsearch-1
```
**What happened:** the product service noticed that Elasticsearch was gone
and fell back to a simple database search (`ILIKE`). The shop kept working
with a weaker feature: **graceful degradation** (Ch 4, slide 20).

### E2: Stock comes back when an order fails (*rollback*)
1. Stop the **order service** (`Ctrl + C` in its window).
2. Run:
```powershell
"stock before: $((Invoke-RestMethod "$G/api/products/4").stock)"
$p = Invoke-RestMethod "$G/api/products/4"
$order = @{ userId = $myId; items = @(@{ productId = 4; quantity = 1; unitPrice = $p.price; category = $p.category }) } | ConvertTo-Json -Depth 5
Try-Api { Invoke-RestMethod -Method Post "$G/api/orders" -Headers $C -ContentType "application/json" -Body $order }
"stock after: $((Invoke-RestMethod "$G/api/products/4").stock)"     # same as before
```
3. Start the order service again.

**What happened:** the gateway reserved the stock (−1), the order service
didn't answer, so the gateway **released** the stock (+1). This is
**rollback** (Ch 4, slide 19). The release is "best effort", though: if
*that* call also failed, the gateway would ignore it silently and the stock
would be wrong.

### E3: Messages wait in the queue (*asynchronous messaging*)
1. Run section 3 **first**, so you're already logged in. Login itself is
   handled by the user service, so you can't log in while it's off.
2. Stop the **user service** (`Ctrl + C`).
3. Place 2 orders (step 2 of section 4.4, twice). They succeed: the gateway
   checks your token by itself, and the order service doesn't need the user
   service to save an order.
4. Open RabbitMQ (http://localhost:15672 → Queues): `order.placed` shows
   **Ready = 2**. The messages are waiting. (The page updates its numbers
   every ~5 seconds, so wait a moment if it still shows 0.)
5. Start the user service again. Ready drops to **0**, and the admin charts
   now count both orders:
```powershell
(Invoke-RestMethod "$G/api/auth/admin/analytics/orders" -Headers $A).summary
```
**What happened:** the queue **decouples** the services. One can be down
while the other keeps working, and nothing is lost because the queue is
*durable* (saved to disk). The listener also reconnects by itself every 5
seconds (**retry**, Ch 4, slide 20).

### E4: A broken message goes to the dead letter queue
1. In the RabbitMQ UI → **Queues** → click `order.placed` →
   **Publish message**.
2. In **Payload** type `this is not json` → **Publish message**.
3. Go back to **Queues**: `order.placed.dlq` now has **1** message.

**What happened:** the user service couldn't read the message, so it
rejected it, and RabbitMQ moved it to the DLQ instead of throwing it away.
That's **exception detection** plus keeping the evidence for a human to check.

### E5: Going around the gateway (🆕 security, not in Ch 1–5)
```powershell
Try-Api { Invoke-RestMethod "$G/api/orders" }                       # gateway: 401, you need a token
(Invoke-RestMethod "http://localhost:8080/api/orders") | Select-Object id, userId, totalAmount   # order service directly: everything, no login!
```
**What happened:** only the gateway checks logins. The services themselves
trust everyone who can reach them. On a real server, the services must be
hidden on a private network so that only the gateway can reach them.

### E6: Follow one request across services (*tracing*)
Place an order and give it your own tracking number:
```powershell
$p = Invoke-RestMethod "$G/api/products/5"
$order = @{ userId = $myId; items = @(@{ productId = 5; quantity = 1; unitPrice = $p.price; category = $p.category }) } | ConvertTo-Json -Depth 5
$H = $C.Clone(); $H["X-Request-Id"] = "abdalla-trace-001"
Invoke-RestMethod -Method Post "$G/api/orders" -Headers $H -ContentType "application/json" -Body $order | Select-Object id
```
Now search for `abdalla-trace-001` (`Ctrl + F`) in the **gateway** window and
the **order service** window. Both have a JSON log line with that
`requestId`, the status and how long it took. With 5 services and 5 log
windows, this ID is how you find one user's request in all of them.

🔍 **Bug to spot:** the product service *also* builds this log line (see
`request_observability` in `app/main.py`), but you'll never see it. Python
only prints `INFO` logs if logging is switched on, and this service never
switches it on, so the line is silently thrown away. A one-line fix
(`logging.basicConfig(level=logging.INFO)`) would solve it.

### E7: The health check says "up" but the service is broken (*Monitor tactic weakness*)
```powershell
docker stop multishop-mongodb-1
Invoke-RestMethod "$G/api/admin/ops/overview" -Headers $A            # user: up (!)
$body = @{ email = "alex.morgan@example.com"; password = "Password123!" } | ConvertTo-Json
Measure-Command { Try-Api { Invoke-RestMethod -Method Post "$G/api/auth/login" -ContentType "application/json" -Body $body -TimeoutSec 60 } } | Select-Object TotalSeconds
docker start multishop-mongodb-1
```
**What happened:**
1. The health page still says the user service is **up**. `/health` only
   proves the program is running, not that it can reach its database. A
   better health check would also ping MongoDB (**ping/echo**, Ch 4, slide 15).
2. Login doesn't fail fast. It **hangs for about 30 seconds**, then fails
   with `500`. Nobody set a timeout, so the user stares at a spinner. A
   **timeout** plus a **circuit breaker** (Ch 4, slide 35) would fail in about
   1 second with a clear message.

Both are improvements you could make in the project.

---

## 6. Cheat sheet

| What | Address |
|---|---|
| Website | http://localhost:5173 |
| Gateway | http://localhost:4000/health |
| User service | http://localhost:4001/health |
| Product service + its API docs | http://localhost:5001/health · http://localhost:5001/docs |
| Order service | http://localhost:8080/health |
| RabbitMQ UI | http://localhost:15672 (guest / guest) |
| Elasticsearch | http://localhost:9200 |
| MongoDB / Postgres / MySQL | 27017 / 5433 / 3306 |

## 7. If something goes wrong

| Problem | Fix |
|---|---|
| `401 Invalid or expired token` | The token is older than 1 hour. Run section 3 again. |
| `Unable to connect to the remote server` | That service isn't running. Check its window or `/health`. |
| Docker: "manually paused" | Docker Desktop whale icon → **Resume**. |
| Admin charts stay at 0 | Start the order service **with** `--spring.profiles.active=rabbit`, and make sure the user service log shows `[order-events] consuming "order.placed"`. |
| Java: `Unable to access jarfile ...????...` | Java can't read the emoji in the folder name. Use the copy-to-`$env:TEMP` step in section 2. |
| Order returns `400` | Bad promo code, or the basket doesn't qualify for the code (for example, `BOOKS15` only works on Books). |
| Order returns `409` | Not enough stock for that product. |

---

## 8. Prompt for an AI agent: "set up and run MultiShop for me"

Copy **everything inside the box below** and paste it into an AI coding agent
(Claude Code, Cursor, Copilot agent, …) that's opened in this project's
folder. It tells the agent what to check, in what order to start things, which
traps to expect (we hit all of them on a real Windows laptop), what it's
**not** allowed to do, and what to report back.

```text
You are helping me run "MultiShop", a microservices e-commerce project, on my own computer
for a university Software Architecture course. Your job: get the WHOLE app running locally,
prove it works, and explain what you did in simple words. The project root is the current
folder (it contains README.md, HOW-TO-RUN.txt, infra/, gateway/, services/, frontend-app/,
scripts/ and docs/MICROSERVICES-HANDS-ON.md). Read README.md and HOW-TO-RUN.txt first.

=== WHAT THE APP IS (so you know what "working" means) ===
- frontend-app      React + Vite website                 port 5173 (proxies /api to the gateway)
- gateway           Node/TypeScript Express API gateway   port 4000 (JWT check, forwards calls)
- user-service      Node/Express + MongoDB               port 4001 (login, users, wishlist, analytics)
- product-service   Python/FastAPI + Postgres + Elasticsearch  port 5001 (products, stock, reviews, search)
- order-service     Java 17/Spring Boot + MySQL          port 8080 (orders, promo codes, fake payments)
- infra/docker-compose.yml runs: MongoDB 27017, Postgres 5432, MySQL 3306,
  RabbitMQ 5672 (web UI 15672, guest/guest), Elasticsearch 9200.
- RabbitMQ carries an "order.placed" message from order-service to user-service,
  which builds the admin order analytics.

=== HARD RULES (never break these) ===
1. NEVER push to any remote. NEVER commit unless I explicitly say so. Never switch or delete branches.
2. Do NOT edit the project's source code or tracked files to make it run. You may only create
   LOCAL, git-ignored or untracked helper files: .env files, a docker-compose override file,
   a Python virtual environment, copies of build outputs. If something only works by changing
   code, STOP and explain the problem to me instead.
3. Do NOT stop, kill, restart or delete anything that isn't part of this project: no other
   containers, databases, Docker volumes or processes. Never use commands like
   "taskkill /IM python.exe" or "docker rm -f $(docker ps -aq)" that hit everything.
   Never use another project's database for this app.
4. ASK me before: installing software on my computer (for example a JDK), restarting or
   unpausing Docker Desktop, or deleting any data (for example "docker compose down -v").
5. Never put real secrets in tracked files. Generate a random JWT secret for local use only.
6. Run long commands (installs, builds, image downloads) in the background, or with a long
   timeout, so they don't get cut off.

=== STEP 1: CHECK THE MACHINE (report what you find before fixing anything) ===
- Tools: Node 18+ and npm, Python 3.10+, Java 17+ (java -version), Docker with the engine
  running. If Docker says it is "paused", ask me to resume it from the Docker Desktop menu.
- Free ports: 4000 4001 5001 5173 8080 27017 5432 3306 5672 15672 9200.
  On Windows: netstat -ano | findstr LISTENING. For each busy port, find out which program
  owns it, and DON'T stop that program.
- The project folder path: if it contains non-English characters or emoji, remember this
  for step 5 (Java can't open such paths).

=== STEP 2: LOCAL SETTINGS (.env files are git-ignored) ===
- gateway/.env                   from gateway/.env.example
- services/user-service/.env     from its .env.example (keep RABBIT_URL=amqp://guest:guest@localhost:5672)
- services/product-service/.env  from its .env.example
- JWT_SECRET must be the SAME random value in gateway/.env and services/user-service/.env.
- If a database port is already taken (very common: a local Postgres on 5432), don't touch
  the other program. Create infra/docker-compose.local.yml that remaps ONLY that port, for example:
      services:
        postgres:
          ports: !override
            - "5433:5432"
  Then point the matching .env at the new port (DATABASE_URL=...localhost:5433/product_service).
  Add the override file to .git/info/exclude so it never gets committed.

=== STEP 3: START THE INFRASTRUCTURE ===
- Use a dedicated compose project name so it doesn't mix with other containers:
    docker compose -p multishop -f infra/docker-compose.yml [-f infra/docker-compose.local.yml] up -d
- The first run downloads about 2 GB of images (Elasticsearch is the biggest). Wait until all 5
  containers report "healthy":  docker compose -p multishop -f infra/docker-compose.yml ps

=== STEP 4: INSTALL DEPENDENCIES ===
- npm ci   in gateway/, services/user-service/, frontend-app/
- product-service: create services/product-service/.venv and pip install -r requirements.txt.
  If that hangs or fails while building pydantic-core or psycopg2 (this happens on very new
  Python versions such as 3.13/3.14, where the pinned old versions have no prebuilt wheels),
  stop it, and install newer prebuilt versions INSIDE THE VENV ONLY, without editing requirements.txt:
    pip install --only-binary=:all: "fastapi>=0.115,<0.116" "uvicorn[standard]" "SQLAlchemy>=2.0.40,<2.1"
        "psycopg2-binary>=2.9.11" python-dotenv "pydantic>=2.12" requests httpx pytest
  Tell me which versions you used.

=== STEP 5: BUILD THE JAVA ORDER SERVICE ===
- In services/order-service run the Maven wrapper (mvnw.cmd on Windows, ./mvnw elsewhere):
  "package" (tests may run; they should pass). JAVA_HOME must point at a JDK 17+.
- If the project path contains emoji or non-English characters, "java -jar <path>" fails with
  "Unable to access jarfile ...????...". Fix: copy target/order-service-0.0.1-SNAPSHOT.jar to a
  plain-ASCII temp folder and run it from there.

=== STEP 6: START THE 5 PROGRAMS, IN THIS ORDER, EACH IN ITS OWN BACKGROUND PROCESS ===
1. user-service:    npm run dev                        (in services/user-service)
2. product-service: .venv python -m uvicorn app.main:app --port 5001   (in services/product-service)
3. order-service:   java -jar <jar> --spring.profiles.active=rabbit
                    (the "rabbit" profile is REQUIRED for order.placed messages/analytics)
4. gateway:         npm run dev                        (in gateway)
5. frontend:        npm run dev                        (in frontend-app)
After each one, check GET http://localhost:<port>/health before starting the next.

=== STEP 7: LOAD DEMO DATA (from the project root) ===
- Products: <venv python> scripts/seed_products.py      (55 products, reviews, search reindex)
- Users:    node scripts/seed_users.js   (if it can't find "mongoose", set
            NODE_PATH=services/user-service/node_modules for that one command)
- Demo logins: admin@shop.test / Admin123!   and   alex.morgan@example.com / Password123!

=== STEP 8: PROVE IT WORKS (run these checks and show me the results) ===
1. All 5 /health endpoints answer "ok"; product-service shows "search":"up".
2. As admin: GET http://localhost:4000/api/admin/ops/overview -> all services "up".
3. As the customer, through the GATEWAY (port 4000): read the stock of one product, place an
   order (POST /api/orders with userId = the login's user.orderUserId, and items with
   productId, quantity, unitPrice, category), then confirm the stock went DOWN by the
   quantity ordered.
4. RabbitMQ (http://localhost:15672/api/queues, guest/guest): queue "order.placed" has
   consumers = 1.
5. As admin: GET /api/auth/admin/analytics/orders -> totalOrders went UP after your order.
6. Open http://localhost:5173 and confirm the shop home page and product list load.
KNOWN ISSUE: in the original code, step 4/5 fail (consumers = 0, analytics stuck at 0)
because of 2 bugs: services/user-service/src/index.js calls dotenv.config() AFTER requiring
the order-events consumer, and order-service's OrderEventPublisher uses
@ConditionalOnBean(RabbitTemplate.class), which is checked too early. If you see this, DON'T
silently patch it. Report it to me and wait for my OK (rule 2).

=== STEP 9: REPORT BACK (in simple English, short) ===
- A table: each program/container, its port, and up/down.
- Every deviation from the official instructions (changed ports, package versions, jar copy,
  installed software) and why.
- The results of the step 8 checks.
- Website URL and demo logins.
- How to stop everything:
  Ctrl+C in each program, then
  docker compose -p multishop -f infra/docker-compose.yml down   (no -v, to keep the data).
- Point me to docs/MICROSERVICES-HANDS-ON.md for hands-on tests and experiments.
```

**Tip:** if the agent gets stuck, give it the matching row from the table in
section 7. These are the same problems, already solved once.
