# Part 3: the databases

**Responsible:** Haytam Charafi

Where the data lives, and why it is not all in one place.

New to the project? Read [My Place explained in simple words](../PROJECT-EXPLAINED.md) first.

## In one minute

There is not one big database. Each service owns its data, and nobody else may open it. This
is what keeps the services independent: a change in the orders tables cannot break accounts.

```
 accounts --> MongoDB "accounts"      customers, passwords, saved products
 insights --> MongoDB "insights"      copy of each paid order for the charts, admin log
 catalog  --> PostgreSQL              products, stock, reviews
          --> Elasticsearch           copy of the products, only for searching
 orders   --> MySQL                   orders, order lines, promo codes
 orders --> RabbitMQ --> insights     messages on their way
```

That is five data tools. accounts and insights share one MongoDB program to save memory, but
each has its own database inside it.

## Why different databases

| Database | Why it fits |
|---|---|
| **MongoDB** (documents) | a customer is one document with a list of saved products inside, no joins needed |
| **PostgreSQL** (tables) | products have fixed fields, and stock needs row locks |
| **MySQL** (tables) | order, lines and promo code are saved together or not at all |
| **Elasticsearch** (search) | finds "kettle" when you type "kettel" |
| **RabbitMQ** (queue) | keeps messages until somebody has read them |

PostgreSQL could do the work of MySQL too. We have both to show that each service may choose.

## What we did, and why

| What we did | Why | What it costs us |
|---|---|---|
| One database per service | Nobody can break the tables of somebody else. | No joins. The services have to ask each other. |
| Lock the product row while stock is taken | Two people cannot buy the same last lamp. | The second one waits a very short time. |
| Save order, lines and promo code in one **transaction** (all or nothing) | There is never half an order. | It works only inside one database. |
| Copy the price into the order line | An old order must not change when the price changes. | The price is saved twice. |
| Copy paid orders to insights | Charts can count without disturbing orders. | The copy is a moment behind. |
| Promo codes in MySQL, no longer in memory | After a restart the shop still knows how often a code was used. | |
| Save only a scrambled password (**hash**) | Even somebody who sees the database cannot read it. | We cannot tell you your old password. |
| Keep the data in Docker volumes | You can stop the shop and your orders are still there tomorrow. | `down -v` deletes them. |

## The tables

**orders, in MySQL**

```
 orders                        order_items                 promotions
 ------                        -----------                 ----------
 id            <-- 1 : n --    order_id                    code   (the key)
 user_id       (a number)      product_id   (a number)     percent_off    0.10 = 10%
 total_amount                  quantity                    min_basket_amount
 discount_amount               unit_price   (copied)       max_uses, used_count
 coupon_code                   category                    active
 status, payment_status                                    category_scope
 shipping_address, shipment_tracking_id
 created_at, paid_at, shipped_at, delivered_at
```

**catalog, in PostgreSQL**

```
 products                      product_reviews             review_helpful_votes
 --------                      ---------------             --------------------
 id            <-- 1 : n --    product_id
 name, description             id            <-- 1 : n --  review_id
 category                      author_name                 voter_key
 price, stock                  rating, comment             (one vote per browser and review)
 image_url                     helpful_votes, created_at
```

**accounts and insights, in MongoDB**

```
 accounts.users                insights.orderevents        insights.auditlogs
 --------------                --------------------        ------------------
 email   (only once)           orderId  (only once)        actor    who
 passwordHash                  userId, totalAmount         action   what
 name, role, isActive          occurredAt = paid at        target   on which thing
 orderUserId  (a number)                                   createdAt
 wishlistProductIds  [ ]
```

## How the data fits together without joins

`orders.user_id` is the same number as `users.orderUserId`. `order_items.product_id` is the same
number as `products.id`. The databases do not know about these links and cannot check them, because
the tables are in different programs. The services put the pieces together when they need them.

Two copies are made on purpose:

- **The price in the order line.** The kettle may cost more tomorrow. Your old order must not change.
- **The paid orders in insights.** The charts can count without disturbing orders. The copy is a moment behind.

## Keeping it right

| Problem | Solution | File |
|---|---|---|
| Two people buy the last lamp | the row is locked, the second one gets "Not enough in stock" | `services/catalog/app/routes/inventory.py` |
| A promo code with 1 use left is used twice | counted in the same transaction as the order | `services/orders/.../service/PromotionService.java` |
| An order is paid and cancelled at the same moment | the order row is locked, only the first one works | `services/orders/.../repository/OrderRepository.java` |
| The same message arrives twice | an order number may exist only once in insights | `services/insights/src/models/orderEvent.model.js` |
| Two people sign up with one email | the email may exist only once | `services/accounts/src/models/user.model.js` |

A transaction works inside **one** database (Ch 4, slide 22). Stock and order are in two databases,
so there the gateway has to undo the first step itself when the second fails.

## Demo (about 3 minutes)

Start with `.\platform\start.ps1 -Dev`.

```powershell
# Customers: only a hash, no password
docker exec my-place-mongodb-1 mongosh accounts --quiet --eval "db.users.findOne({email:'customer1@shop.test'})"

# Stock before and after you buy a pillow on the website
docker exec my-place-postgres-1 psql -U postgres -d catalog -c "select id, name, price, stock from products where id = 3;"

# The new order: only numbers for customer and product
docker exec my-place-mysql-1 mysql -uroot -proot orders -e "select o.id, o.user_id, o.status, o.total_amount, i.product_id, i.quantity, i.unit_price from orders o join order_items i on i.order_id = o.id order by o.id desc limit 3;"

# The copy in insights, once you have paid
docker exec my-place-mongodb-1 mongosh insights --quiet --eval "db.orderevents.find().sort({orderId:-1}).limit(1).toArray()"
```

## What is new, and what was there

- **Already in MultiShop:** the same five data tools, and one database per service.
- **New:** insights has its own database (this data was in the user service), promo codes are saved
  in MySQL (before, they were only in memory and gone after a restart), rows are locked when stock
  is reserved, 51 student products and invented orders from the last 60 days.

## Links to the course

| Topic | Where you see it |
|---|---|
| Data model as a structure (Ch 1, slides 27 and 28) | the three table pictures above |
| Services own their data (Ch 5, slide 18) | one database per service |
| Own technology for each team (Ch 5, slide 19) | MongoDB, PostgreSQL and MySQL side by side |
| Transactions (Ch 4, slide 22) | order, lines and promo code together |

## Questions the teacher may ask

**Why not one database for everything?**
It would be easier at first. But then every service depends on the same tables, and nobody can
change them alone.

**How do you show the customer's name in the charts?**
insights has only the number. It asks accounts for the name. If accounts is off, the page shows
the number.

**What if a product is deleted that somebody ordered?**
The order keeps the number, the quantity and the price. Only the name is missing, and the page
says "no longer sold".

**Is Elasticsearch a second truth?**
No. PostgreSQL is the truth. The search copy can be deleted and built again.

**Where are the passwords of the databases?**
In `platform/docker-compose.yml`, as simple demo values. The databases cannot be reached from
outside. A real shop would keep them in a secret store.
