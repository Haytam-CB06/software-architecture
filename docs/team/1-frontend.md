# Part 1: the frontend

**Responsible:** Seyi Andrew Cummings

What people see: the website of My Place. Folder: `apps/web`.

New to the project? Read [My Place explained in simple words](../PROJECT-EXPLAINED.md) first.

## In one minute

The website is one React program that runs in the browser. It holds no data of its own.
For everything it asks **one** address, the gateway. It does not know that four services
and five data tools exist behind it.

```
 Browser
   |  loads the pages once
   v
 web (nginx, port 8000)
   |  /            -> the React program
   |  /api/...     -> passed on to the gateway
   v
 gateway (port 4000)
```

## Tools and why

| Tool | What it does here |
|---|---|
| React + TypeScript | builds the pages from small components; TypeScript finds mistakes before running |
| React Router | gives every page an address, so Back, reload and shared links work |
| TanStack Query | loads data from the gateway, remembers it for a while, tries again |
| Plain CSS | one file for the shared look, one file per feature |
| nginx | hands out the finished files and passes `/api` on |

## Files to open

Start with `src/App.tsx`. It is 53 lines and shows every page with its address.

| Where | What |
|---|---|
| `src/features/home` | the first page: opening, shelves, move-in list, best rated, good to know |
| `src/features/help` | what happens after you order, and common questions |
| `src/features/catalog` | shop with filters, product page, reviews |
| `src/features/basket`, `orders` | basket and placing an order, one order with its steps and payment |
| `src/features/account` | sign in, orders, saved, news, details |
| `src/features/admin` | seven admin pages, loaded only when an admin opens them |
| `src/components` | parts used on many pages, such as `ProductCard`, `PriceTag`, `Quantity` |
| `src/hooks` | shared logic: who is signed in, the basket, saved products, orders |
| `src/i18n` | all words of the website in English, Turkish and Arabic |
| `src/api` | the only place that talks to the gateway |

## What we did, and why

| What we did | Why |
|---|---|
| The website talks only to the gateway | One address to remember. A service can move and the website does not notice. |
| One folder for each topic | The old main file had 2,758 lines. Now you find the basket in `features/basket`. |
| Every page has its own address | The Back button, reload and shared links work. |
| TanStack Query loads the data | It remembers answers, so a page you saw before opens at once. |
| Admin pages are loaded only for admins | Customers do not download pages they cannot open. |
| A move-in list on the first page | A new student does not know what to search for. Ticking is quicker. |
| "Sure?" before something is deleted | One wrong click must not delete a product. |
| Our own small translation files | We have one list of sentences per language. A big library was not needed. |
| Errors in normal words, with "Try again" | "Error 503" does not help a customer. |

## Where things are remembered

| What | Where | Why |
|---|---|---|
| Basket | in the browser | works without an account and survives a reload |
| Login token | in the browser, valid for one hour | sent with every request that needs a login |
| Chosen language | in the browser | stays the same on the next visit |
| Filters in the shop | in the address (`/shop?category=Study&max=500`) | can be shared, and Back works |
| Orders, saved products, reviews | in the services | must be the same on every device |

## The design

- **Idea:** moving-in day. You arrive with an empty room, tick what you need and the
  total is counted.
- **Colours:** green and white. Every shelf has its own light green, also behind its photos.
  Strong green means "you can click this". Red is used only for problems.
- **Letters:** Archivo for English and Turkish, Noto Sans Arabic for Arabic.
- **Admin** is a quiet work screen: tables first, one chart, no decoration.
- **For everyone:** works on a phone and with the keyboard, and has readable contrast.

## Three languages

- `src/i18n/en.ts`, `tr.ts` and `ar.ts` hold the same list of sentences. TypeScript reports an
  error when a sentence is missing in one of them.
- `src/i18n/shopWords.ts` holds the names and descriptions of the 51 demo products.
- Arabic is read from right to left, so the whole page turns around. The styles say "start"
  and "end" instead of "left" and "right", so there is only one set of styles.
- Reviews stay in the language they were written in. A product that an admin adds later is
  shown in English everywhere.

## Demo (about 3 minutes)

1. First page: tick **Pillow** and watch the total change. **Add to basket**.
2. Search for `kettel`, with the mistake. The kettle is found.
3. Open **Study**, sort by cheapest. Point at the address bar: the filters are in there.
4. Basket: make an account, come back to the same basket, use `WELCOME10`, place the order, pay.
5. Change the language to Türkçe, then to العربية. The page turns around.
6. Make the window as narrow as a phone.

## What is new, and what was there

- **Already in MultiShop:** a React shop with search, cart, wishlist, orders, notifications and admin.
- **New:** the whole design, the move-in list, three languages, a real address for every
  page, and the structure.
  The old `App.tsx` had 2,758 lines, now it has 53 and the rest is split by feature.

## Links to the course

| Topic | Where you see it |
|---|---|
| Module structures (Ch 1, slides 16 and 21) | the feature folders: one topic, one folder |
| Client-server (Ch 1, slide 34) | the browser asks, the gateway answers |
| Handling change (Ch 2, slide 4) | a change to the basket stays in `features/basket` |
| Quality is more than functions (Ch 3, slide 5) | the same functions as before, but easier to use and to change |

## Questions the teacher may ask

**Why does the website talk only to the gateway?**
One address, one place that checks logins. We can split or move a service and the website
does not notice.

**Can a customer change the price in the browser?**
In the browser yes, in the order no. The gateway ignores that price and uses the one from catalog.

**What does the customer see when a service is down?**
A short sentence and a "Try again" button. The other pages keep working.

**Is hiding the admin pages enough for security?**
No, that is only for comfort. The gateway checks the admin role on every admin request.

**Why are the translations in the website and not in the catalog service?**
It is the smallest solution for a fixed demo list. The price for this choice: a new product needs
its translation in the code. A real shop would store the translations in the catalog service.

**Why is the basket not in a database?**
It is only a wish until you order. When you order, price and stock are checked by the services.
The price for this choice: the basket does not follow you to another device.
