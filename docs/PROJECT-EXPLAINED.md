# My Place explained in simple words

Read this first. It explains the whole project, what we built and **why**. Afterwards each of us
reads our own part: [frontend](team/1-frontend.md), [backend](team/2-backend.md) or
[database](team/3-database.md).

## The project in five sentences

1. My Place is an online shop for students who move into a room in Famagusta.
2. You tick what your room is missing, place an order, pay (only pretend) and follow the delivery.
3. Behind the website there is not one big program, but several small ones. Each does one job.
4. These small programs are called **microservices**.
5. We built it this way to learn and show how software can be split into parts.

## Think of a restaurant

| In the restaurant | In My Place | Its job |
|---|---|---|
| the dining room | the **website** | what the guest sees |
| the waiter | the **gateway** | takes every wish to the right place and brings the answer back |
| the person who knows the guests | **accounts** | sign up, sign in, customers |
| the storeroom | **catalog** | products, stock, search, reviews |
| the cashier | **orders** | orders, payment, delivery, promo codes |
| the owner's notebook | **insights** | numbers for the charts |
| a note on the board | **RabbitMQ** | a message that somebody reads later |
| each person's own drawer | the **databases** | nobody opens the drawer of somebody else |

The guest never walks into the kitchen, and the website never talks to a service directly. It only
knows the waiter.

## A student buys a kettle

1. The student clicks **Place order**. The website sends this to the gateway.
2. The gateway checks: is this person signed in?
3. The gateway asks catalog: "Keep one kettle for us, and tell me the real price."
4. The gateway asks orders: "Save this order." If this fails, catalog puts the kettle back.
5. The student pays. orders saves it and leaves a note: "An order was paid."
6. insights reads the note a moment later, and the admin's chart goes up.

In steps 1 to 4 the student waits for the answer. In step 6 nobody has to wait, so it is done later.

## What we built, and why

### The parts

| What we did | Why | What it costs us |
|---|---|---|
| Split the shop into small services | One part can be changed or can fail without the others. | More programs to start and to watch. |
| One gateway in front | The website needs one address, and the login is checked in one place. | If the gateway stops, the whole shop stops. |
| Charts in their own service | Counting many orders must not slow down signing in. | One more program. |
| A message (RabbitMQ) for paid orders | The customer does not wait for a chart. If insights is off, the message waits. | The charts are a moment behind. |
| Four programming languages | To show that each service may choose its own. MultiShop already had them and we kept them. | The team has to know more tools. |

### The data

| What we did | Why | What it costs us |
|---|---|---|
| Every service has its own database | A change in one cannot break another. | We cannot join the tables. The services have to ask each other. |
| The price is copied into the order | An old order must not change when the price changes. | The price is saved twice. |
| The product is locked while stock is taken | Two people cannot buy the same last lamp. | The second buyer waits a very short time. |
| Elasticsearch for searching | It finds "kettle" when you type "kettel". | A second copy of the products. |

### Safety

| What we did | Why |
|---|---|
| Price, buyer and the name on a review come from the server | Everybody can change what the browser sends. |
| Passwords are saved as a **hash**, a scrambled form that cannot be turned back | Even somebody who sees the database cannot read them. |
| A login ends after one hour | A stolen login is not useful for long. |
| Only the website and the gateway can be reached from outside | Nobody can walk around the login check. |

### When something breaks

| What we did | Why |
|---|---|
| Stop waiting after 5 seconds (20 for saving an order) | A clear error is better than a page that loads forever. |
| After 5 failures, stop asking for 10 seconds (**circuit breaker**) | A sick service gets a rest, and customers get a quick answer. |
| Put the stock back when an order fails | Otherwise products disappear that nobody bought. |
| Search in PostgreSQL when Elasticsearch is off | A weaker search is better than no search. |
| Every service has a **health check** | The admin sees at once which part is down. |

### The website

| What we did | Why |
|---|---|
| A move-in list on the first page | A new student does not know what to search for. Ticking is quicker. |
| Green and white, one light green per shelf | Simple, calm, and you see where you are. |
| English, Turkish and Arabic | Students in Famagusta come from many countries. |
| Every page has its own address | The Back button and shared links work. |
| The basket stays in the browser | You can fill it without an account. |

### Starting it

| What we did | Why |
|---|---|
| Docker and one start command | Nobody has to install Java, Python or a database. It runs the same on every computer. |
| The start waits until every part is ready | Before, the shop said "ready" too early, and for a few seconds the search was weaker. |
| Automatic tests | After a change we see in minutes if something else broke. |

## Problems we found and solved

| Problem | What we did |
|---|---|
| Messages about orders never reached the charts, and nobody saw an error | repaired two mistakes in the setup, and added a check |
| A customer could send a false price, buyer or review name | the server looks them up itself |
| Promo codes were forgotten after a restart | they are saved in MySQL |
| An unpaid order could not be cancelled | now it can, and the stock comes back |
| A cancelled or unpaid order was counted as sold | the charts count only paid orders |
| Search was weaker just after the start | the start waits for the search |

## What we left out, and why

| Not built | Why |
|---|---|
| Real payment | It is a course project. No real money should move. |
| Emails and "I forgot my password" | They need an outside mail service and teach little about architecture. |
| Giving money back | It belongs to real payment. |
| A second gateway | It is the right next step, but too much for one computer. |
| An end time for unpaid orders | Customer and admin can cancel by hand. |

Normal shopping works without these. What can still go wrong in rare cases is listed at the end of
[the backend part](team/2-backend.md#known-limits).

## Words you will hear

| Word | Simple meaning |
|---|---|
| **Service** | a small program that does one job |
| **Gateway** | the front door, every request goes through it |
| **API** | the list of questions a program answers |
| **Database** | where a program keeps its data |
| **Synchronous** | I ask and wait for the answer, like a phone call |
| **Asynchronous** | I leave a message and go on, like a text message |
| **Queue** | a line of messages that wait to be read |
| **Transaction** | several changes that are saved together, or not at all |
| **Row lock** | "I am using this line, please wait" |
| **Token** | the ticket you get after signing in |
| **Container** | a box with a program and everything it needs |
| **Quality attribute** | how well a system does its job: fast, safe, easy to change |
| **Tactic** | one small decision that improves one quality attribute |

## The honest answer

**"Would you build a real shop of this size like this?"** No. One program would be simpler and
cheaper. Microservices pay off when several teams work on a big system. We used them because the
course is about architecture, and here you can see every part work, and fail, on its own.
