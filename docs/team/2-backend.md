# Part 2: the backend

**Responsible:** Abdalla Ali

The gateway, the four services, and the messages between them.
Folders: `apps/gateway`, `services`, `platform`.

New to the project? Read [My Place explained in simple words](../PROJECT-EXPLAINED.md) first.

## In one minute

Each service does one job and has its own data. They are written in different languages,
because each team may choose its own (Ch 5, slide 19). They talk in two ways:

- **HTTP**, when the answer is needed now. Like a phone call: you ask and wait.
- **Message**, when it can wait. Like a text message: you send it and go on.

```
                 +-----------+
  website -----> |  gateway  |  checks the login, forwards, places orders
                 +-----------+
        +-----------+-----+-----+------------+
        v           v           v            v
    accounts     catalog      orders      insights
     (Node)      (Python)     (Java)       (Node)
                                |            ^
                                +- RabbitMQ -+     "order.paid"
```

| Service | Job | Open this file first |
|---|---|---|
| gateway | front door | `apps/gateway/src/app.ts`, then `checkout.ts` |
| accounts | sign up, sign in, customers, saved products | `services/accounts/src/routes/session.js` |
| catalog | products, stock, search, reviews | `services/catalog/app/routes/inventory.py` |
| orders | orders, pretend payment, delivery, promo codes | `services/orders/.../service/OrderService.java` |
| insights | charts and the log of admin changes | `services/insights/src/events/orderEventConsumer.js` |

## What we did, and why

| What we did | Why | What it costs us |
|---|---|---|
| A gateway in front of everything | The login is checked in one place, not in four. | If it stops, the shop stops. |
| The gateway looks up price and buyer itself | A customer can change what the browser sends. | One more question to catalog. |
| `order.paid` is a message, not a call | Paying must work even when the charts are off. | The charts are a moment behind. |
| insights is its own service | Counting orders must not slow down signing in. | One more program to run. |
| All calls to services go through one function | Timeout, request number and circuit breaker are written once. | |
| Saving an order may take 20 seconds, other calls 5 | Java is slow for its first order. Giving up too early could save an order the customer thinks has failed. | In the worst case the customer waits longer. |
| Every program has a Dockerfile | It runs the same on every computer, and nobody installs Java or Python. | The first start downloads a lot. |
| The start waits for search and messages too | Before, it said "ready" too early: typing mistakes were not found in the first seconds. | The start takes a little longer. |

## One order, step by step

```
 customer: "Place order"
   1. gateway: is the login valid? Who is it?
   2. gateway -> catalog: reserve the stock        answer: the real prices
   3. gateway -> orders:  save the order and count the promo code
        it failed?  gateway -> catalog: put the stock back

 customer: "Pay"
   4. gateway -> orders:  mark the order as paid
   5. orders -> RabbitMQ: "order.paid"             orders does not wait
   6. insights reads the message and the charts change
```

Steps 1 to 4 are **synchronous**: the customer waits for the answer. Steps 5 and 6 are
**asynchronous**: nobody waits for a chart.

In step 1 the gateway also asks accounts if the customer is still switched on. If accounts is
off, the valid login is enough, so the shop can still sell.

**Cancelling** works until the customer pays: orders marks the order as cancelled and gives the
promo code back, then the gateway asks catalog to put the stock back. orders locks the row, so
two quick clicks cannot give the stock back twice.

## When something breaks

A **tactic** is the course word for one small decision that makes a system better. These help the
shop to stay open when a part fails.

| What happens | What we do | Tactic in the course |
|---|---|---|
| A service is slow or dead | give up after 5 seconds (20 for saving an order) | exception detection, Ch 4 slide 17 |
| It keeps failing | after 5 failures in a row stop asking for 10 seconds, then try once | circuit breaker, Ch 4 slide 35 |
| An order cannot be saved | put the reserved stock back | rollback, Ch 4 slide 19 |
| Elasticsearch is off | search in PostgreSQL instead | graceful degradation, Ch 4 slide 20 |
| insights is off | messages wait in the queue | |
| A message cannot be read | it goes to a second queue, so a person can look at it | exception handling, Ch 4 slide 19 |
| Is everything alive? | `/health` in each service also asks its database | monitor, ping/echo, Ch 4 slide 15 |

## Safety

- Passwords are stored as a hash (bcrypt), never as text.
- Buyer and price come from the login and from catalog, never from the browser.
- The name on a review comes from accounts, and "bought it here" from orders.
- You can only open, pay and cancel your own orders.
- Only the website and the gateway can be reached from outside Docker, and only on this computer.
- At most 300 requests per minute from one address.

## Running it

Every program has a Dockerfile. `platform/start.ps1` builds and starts all eleven containers.
Packing a program together with everything it needs is the tactic **package dependencies**
(Ch 5, slide 16). GitHub's test file (`.github/workflows`) is set up to fail when a test fails.

## Demo (about 4 minutes)

Start with `.\platform\start.ps1 -Dev`. The commands are in the
[hands-on guide](../MICROSERVICES-HANDS-ON.md), section 3 first.

1. **E2:** stop orders, try to buy. A clear error, and the stock is back.
2. **E3:** stop insights, buy and pay twice, show the 2 waiting messages, start it, the charts catch up.
3. **E5:** pause catalog. Five slow answers, then instant ones: the breaker is open.
4. Admin, **Activity**: stop a service and watch it change to "down" within seconds.

## What is new, and what was there

- **Already in MultiShop:** gateway, users, products and orders in three languages, reserve and
  undo, RabbitMQ with a second queue, search without Elasticsearch, request numbers in the logs.
- **New:** the insights service (it was part of the user service), the gateway in small files
  (it was one file with 882 lines), timeouts and circuit breaker, health checks that ask the
  database, price, buyer and review name checked on the server, cancelling, promo codes in MySQL,
  one-command start.
- **Repaired:** the order messages never arrived before, because of two mistakes in the setup.

## Links to the course

| Topic | Where you see it |
|---|---|
| Components and connectors (Ch 1, slides 17 and 29) | services are components; HTTP and RabbitMQ are connectors |
| Deployment structure (Ch 1, slide 30) | `platform/docker-compose.yml` |
| Quality attributes and tactics (Ch 3, slides 16 to 20) | the table "When something breaks" |
| Microservice pattern (Ch 5, slide 18) | the whole backend |
| Costs of microservices (Ch 5, slide 20) | eleven containers for one small shop |

## Questions the teacher may ask

**Why microservices for such a small shop?**
For a real shop of this size one program would be simpler. We use them to show the pattern:
independent parts, different languages, and one part can fail without the others.

**What is the most fragile part?**
The gateway. If it is down, nothing works. The course answer is a redundant spare
(Ch 4, slide 18): run two gateways. We did not build that.

**What happens if the gateway stops between reserving and saving?**
The stock stays reserved without an order. A real shop would give each reservation an end time.

**What if RabbitMQ is off when somebody pays?**
The payment is saved, but that message is lost, so the chart misses one order. The usual solution
is an "outbox": save the message in MySQL together with the order and send it later.

**Is the data always the same everywhere?**
No. The charts are a moment behind. That is the price of asynchronous messages.

**How do you find one request in five logs?**
Every request gets a number, `X-Request-Id`, and every service writes it down (experiment E8).

## Known limits

Normal shopping works without problems. These are rare cases or things we left out on purpose,
to keep the project small. It is better to say them than to have them found.

- An order that is never paid keeps its stock until the customer or an admin cancels it.
- A paid order cannot be cancelled, because giving money back is not built.
- A switched-off customer cannot order or write reviews any more, but can still look at old
  orders until the login ends, at most one hour.
- If the gateway stops in the middle of an order or a cancel, the stock is not put back.
- If RabbitMQ is off, that payment is missing in the charts.
- No real payment, no emails, no new password when you forget yours.
