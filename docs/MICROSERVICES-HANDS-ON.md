# My Place: a hands-on guide to the microservices

Test each service yourself, then break things on purpose and watch what happens.
All commands are for **Windows PowerShell**. Chapter and slide numbers point to the
*Software Architecture in Practice* slides of the course.

Want to know what the parts are and why we built them? Read
[My Place explained in simple words](PROJECT-EXPLAINED.md) first.

---

## 1. The big picture

```
 Browser -> web :8000 -> gateway :4000
                            |-> accounts :4001 -> MongoDB
                            |-> catalog  :5001 -> PostgreSQL + Elasticsearch
                            |-> orders   :8080 -> MySQL
                            |-> insights :4002 -> MongoDB (its own database)
                                   ^
             orders -> RabbitMQ ---'   message "order.paid"
```

| Service | Language | Owns |
|---|---|---|
| **gateway** | TypeScript | nothing, it checks logins and forwards |
| **accounts** | JavaScript | customers, passwords, saved products |
| **catalog** | Python | products, stock, reviews, search |
| **orders** | Java | orders, payments, delivery, promo codes |
| **insights** | JavaScript | numbers for the charts, log of admin changes |

**The main rule** (Ch 5, slide 18): a service never opens another service's database.
It asks through the other service's interface, or it gets a message.

Two ways to talk:

1. **HTTP, synchronous:** the caller waits for the answer. The gateway asks catalog for products.
2. **Message, asynchronous:** the sender goes on at once. When a customer pays, orders puts `order.paid` into
   RabbitMQ, and insights reads it when it can.

---

## 2. Start it

```powershell
.\platform\start.ps1 -Dev
```

`-Dev` also opens the services and databases, which you need for this guide. Stop with
`docker compose -p my-place stop`.

---

## 3. Get ready (once per PowerShell window)

This signs you in twice, as a customer and as the admin. A login is valid for one hour,
so run it again when you see `401`.

```powershell
$G = "http://localhost:4000"

function Login($email, $password) {
  $body = @{ email = $email; password = $password } | ConvertTo-Json
  Invoke-RestMethod -Method Post "$G/api/auth/login" -ContentType "application/json" -Body $body
}
function Send($method, $path, $data, $headers) {
  Invoke-RestMethod -Method $method "$G$path" -Headers $headers -ContentType "application/json" -Body ($data | ConvertTo-Json -Depth 5)
}
function Pay($order) {
  $payment = Send Post "/api/orders/$($order.id)/payment-intent" @{} $C
  Send Post "/api/orders/$($order.id)/payment-webhook" @{ paymentReference = $payment.paymentReference; status = "succeeded" } $C
}
function Try-Api([scriptblock]$call) {
  try { & $call } catch { "HTTP $($_.Exception.Response.StatusCode.value__): $($_.ErrorDetails.Message)" }
}

$customer = Login "customer1@shop.test" "MyPlace-student-26"
$C = @{ Authorization = "Bearer $($customer.token)" }
$A = @{ Authorization = "Bearer $((Login "admin@shop.test" "MyPlace-admin-26").token)" }
"Signed in as $($customer.user.name), customer number $($customer.user.orderUserId)"
```

`Try-Api { ... }` shows the error code and the reason instead of a long red text.

---

## 4. The services, one by one

### 4.1 gateway

Code: `apps/gateway/src`. Start with `app.ts`, then `checkout.ts`.

```powershell
Try-Api { Invoke-RestMethod "$G/api/auth/me" }                      # no login: 401
Invoke-RestMethod "$G/api/auth/me" -Headers $C                      # with login: your profile
Try-Api { Invoke-RestMethod "$G/api/orders" -Headers $C }           # customer on an admin address: 403
Invoke-RestMethod "$G/api/admin/ops/overview" -Headers $A | ConvertTo-Json   # is every service up?
```

**Notice:** the gateway says no before any service is asked. The last call is the
**Monitor** tactic (Ch 4, slide 15).

### 4.2 accounts

Code: `services/accounts/src`. Routes: `session.js`, `profile.js`, `admin.js`.

```powershell
$new = @{ name = "Test Student"; email = "test1@shop.test"; password = "Test12345!" }
Try-Api { Send Post "/api/auth/register" $new }      # run it twice: the second time 409
Invoke-RestMethod -Method Post "$G/api/auth/wishlist/3" -Headers $C | Out-Null
Invoke-RestMethod "$G/api/auth/wishlist" -Headers $C
docker exec my-place-mongodb-1 mongosh accounts --quiet --eval "db.users.findOne({email:'customer1@shop.test'}, {_id:0, email:1, passwordHash:1, orderUserId:1})"
```

**Notice:** the password is stored only as a hash. `orderUserId` is a plain number, because
orders (Java, MySQL) has to remember whose order it is without opening MongoDB.

### 4.3 catalog

Code: `services/catalog/app`. Try everything by clicking on http://localhost:5001/docs.

```powershell
(Invoke-RestMethod "$G/api/products?limit=3") | Select-Object id, name, price, stock, category
(Invoke-RestMethod "$G/api/products?q=kettel") | Select-Object id, name       # typing mistake, still found
docker exec my-place-postgres-1 psql -U postgres -d catalog -c "select id, name, price, stock from products order by id limit 5;"
Invoke-RestMethod "http://localhost:9200/products/_count" | Select-Object count
```

**Notice:** products are stored twice. PostgreSQL is the real copy. Elasticsearch is a copy
for searching, and it can be built again at any time.

### 4.4 orders

Code: `services/orders/src/main/java/shop/orders`. Start with `service/OrderService.java`.

```powershell
$before = (Invoke-RestMethod "$G/api/products/3").stock
$order = Send Post "/api/orders" @{ items = @(@{ productId = 3; quantity = 2 }); couponCode = "WELCOME10"; shippingAddress = "Dorm 1, room 12" } $C
$order | Select-Object id, status, totalAmount, discountAmount, couponCode
"stock before $before, after $((Invoke-RestMethod "$G/api/products/3").stock)"

# Pay (pretend), then the admin sends it and marks it as delivered
(Pay $order).status
(Send Post "/api/orders/$($order.id)/shipment" @{ trackingId = "TRK-1"; status = "SHIPPED" } $A).status
(Send Post "/api/orders/$($order.id)/shipment" @{ trackingId = "TRK-1"; status = "DELIVERED" } $A).status

# Change your mind: only before paying. The stock comes back.
$second = Send Post "/api/orders" @{ items = @(@{ productId = 3; quantity = 1 }); shippingAddress = "x" } $C
(Send Post "/api/orders/$($second.id)/cancel" @{} $C).status
Try-Api { Send Post "/api/orders/$($order.id)/cancel" @{} $C }        # already paid: 400

docker exec my-place-mysql-1 mysql -uroot -proot orders -e "select id, user_id, status, total_amount, coupon_code from orders order by id desc limit 3; select code, percent_off, used_count from promotions;"
```

**Notice:** the order goes PENDING, PAID, SHIPPED, COMPLETED, or CANCELLED
before it is paid. It keeps `user_id` and
`product_id` as plain numbers. The price is copied into the order, so it stays right when
the product gets more expensive later.

### 4.5 insights and RabbitMQ

Code: `services/insights/src/events/orderEventConsumer.js`.

```powershell
(Invoke-RestMethod "$G/api/auth/admin/analytics/orders?days=30" -Headers $A).summary
(Invoke-RestMethod "$G/api/auth/admin/audit-logs?limit=5" -Headers $A) | Select-Object action, target, createdAt
```

Open http://localhost:15672 (guest / guest), then **Queues and Streams**. `order.paid` holds
paid orders. `order.paid.dlq` holds messages that could not be read, so they are not lost.

---

## 5. Break things on purpose

Run section 3 first.

### E1: search without Elasticsearch (graceful degradation, Ch 4, slide 20)

```powershell
docker stop my-place-elasticsearch-1
(Invoke-RestMethod "$G/api/products?q=kettle") | Select-Object name       # still works
(Invoke-RestMethod "$G/api/products?q=kettel").Count                     # a typing mistake now finds 0
docker start my-place-elasticsearch-1
```

catalog falls back to a simple search in PostgreSQL. One feature gets weaker, the shop stays open.

### E2: the stock comes back (rollback, Ch 4, slide 19)

```powershell
docker stop my-place-orders-1
"before $((Invoke-RestMethod "$G/api/products/4").stock)"
Try-Api { Send Post "/api/orders" @{ items = @(@{ productId = 4; quantity = 1 }); shippingAddress = "x" } $C }
"after  $((Invoke-RestMethod "$G/api/products/4").stock)"
docker start my-place-orders-1
```

The gateway reserved one piece, orders did not answer, so the gateway put it back.

### E3: the messages wait (asynchronous messages)

```powershell
$old = (Invoke-RestMethod "$G/api/auth/admin/analytics/orders?days=30" -Headers $A).summary.totalOrders
docker stop my-place-insights-1
1..2 | ForEach-Object { (Pay (Send Post "/api/orders" @{ items = @(@{ productId = 11; quantity = 1 }); shippingAddress = "x" } $C)).id }
docker exec my-place-rabbitmq-1 rabbitmqctl list_queues name messages -q     # order.paid has 2
docker start my-place-insights-1; Start-Sleep 20
$new = (Invoke-RestMethod "$G/api/auth/admin/analytics/orders?days=30" -Headers $A).summary.totalOrders
"orders in the charts: $old, then $new"
```

Customers can still buy and pay while insights is off. Nothing is lost.

### E4: a broken message

In the RabbitMQ page open `order.paid`, **Publish message**, write `this is not json` and send
it. After a few seconds `order.paid.dlq` has 1 message. insights sorts it out and goes on.

### E5: the circuit breaker (Ch 4, slide 35)

```powershell
docker pause my-place-catalog-1          # still there, but never answers
1..7 | ForEach-Object {
  $t = Measure-Command { Try-Api { Invoke-RestMethod "$G/api/products" } }
  "try ${_}: $([math]::Round($t.TotalSeconds, 1)) seconds"
}
docker unpause my-place-catalog-1
```

The first 5 tries each wait 5 seconds (timeout). Then the breaker is open and the answer comes
at once. After 10 seconds the gateway lets one try through and closes the breaker if it works.

### E6: try to cheat

```powershell
$fake = @{ userId = 99; items = @(@{ productId = 1; quantity = 1; unitPrice = 1 }); shippingAddress = "x" }
(Send Post "/api/orders" $fake $C) | Select-Object userId, totalAmount         # real buyer, real price
Try-Api { Invoke-RestMethod "$G/api/orders/1" -Headers $C }                     # somebody else's order
```

The gateway takes the buyer from the login and the price from catalog. Reviews work the same way:

```powershell
$review = Send Post "/api/products/11/reviews" @{ author_name = "Somebody Else"; rating = 5; comment = "Bright." } $C
$review | Select-Object author_name, verified_purchase                         # your real name
Invoke-RestMethod -Method Delete "$G/api/products/reviews/$($review.id)" -Headers $A
```

### E7: go around the gateway

```powershell
(Invoke-RestMethod "http://localhost:8080/api/orders?limit=3").Count          # no login needed!
```

Only the gateway checks logins for orders. This works here because `-Dev` opened port 8080. With
the normal start, orders has no open port. That is why the services must stay hidden.

### E8: follow one request

```powershell
$H = $C.Clone(); $H["X-Request-Id"] = "my-trace-1"
Send Post "/api/orders" @{ items = @(@{ productId = 5; quantity = 1 }); shippingAddress = "x" } $H | Out-Null
docker compose -p my-place logs gateway catalog orders | Select-String "my-trace-1"
```

The same number appears in the logs of all three services.

### E9: a health check that tells the truth (Ch 4, slide 15)

```powershell
docker stop my-place-mongodb-1
Invoke-RestMethod "$G/api/admin/ops/overview" -Headers $A | ConvertTo-Json     # accounts and insights: down
docker start my-place-mongodb-1
```

Each service also asks its database, not only "am I running?".

---

## 6. If something goes wrong

| Problem | What to do |
|---|---|
| `401 Invalid or expired token` | Older than one hour. Run section 3 again. |
| `503` | That service is off or still starting. Look at the overview in 4.1. |
| `409` when ordering | Not enough in stock. |
| `403` when ordering | An admin switched this customer off. |
| `400` when ordering | Empty basket, or a promo code that does not fit. |
| `429` | More than 300 requests in one minute. Wait a moment. |
| Docker is "paused" | Docker Desktop icon, then **Resume**. |

---

## 7. Prompt for an AI agent

Copy everything in the box into an AI coding agent that is open in this folder.

```text
Help me run "My Place", a microservices shop for a university course, on my computer.
Get it running, prove that it works, and tell me in simple words what you did.
Read README.md, HOW-TO-RUN.txt and docs/MICROSERVICES-HANDS-ON.md first.

WHAT IT IS
- apps/web (React, http://localhost:8000) -> apps/gateway (TypeScript, port 4000) -> 4 services:
  accounts (Node + MongoDB), catalog (Python + PostgreSQL + Elasticsearch),
  orders (Java + MySQL), insights (Node + MongoDB, own database).
- orders sends an "order.paid" message through RabbitMQ to insights for the admin charts.
- Everything runs in Docker as the compose project "my-place".

RULES
1. Never push. Do not commit or switch branches unless I say so.
2. Do not change tracked files to make it run. If that seems needed, stop and explain why.
3. Do not stop, restart or delete anything that is not part of the project "my-place".
   Never use commands that hit all containers or all processes.
4. Ask me before you install software, restart Docker Desktop or delete data
   (for example "docker compose -p my-place down -v").
5. Never show or commit the secret in platform/.env.

STEPS
1. Check that Docker is running (docker info). If it is off or paused, ask me to start it.
2. Check that ports 8000 and 4000 are free. If one is taken by another program, leave that program
   alone and set WEB_PORT or GATEWAY_PORT to another number.
3. Start it from the project folder. Give it a long timeout, the first build is slow:
     Windows:     powershell -ExecutionPolicy Bypass -File platform/start.ps1
     Mac, Linux:  ./platform/start.sh
   Add -Dev (Windows) or --dev (Mac, Linux) only if I want to look inside the services and databases.
4. If a container fails: docker compose -p my-place logs <service> --tail 50. Read the reason first.

PROVE IT WORKS
1. docker compose -p my-place ps  shows 11 containers running.
2. node platform/smoke-test.mjs  ends with "All checks passed" (needs Node 20 or newer).
   It creates one test customer and test orders, so tell me before you run it.
3. http://localhost:8000 shows the shop with products and photos.
4. http://localhost:8000/admin works with admin@shop.test / MyPlace-admin-26 and shows a chart.

REPORT
- A short table with each program and whether it is up, and the result of the 4 checks
- Everything you did differently from the guide, and why
- The address, the demo logins, and how to stop it: docker compose -p my-place stop
```
