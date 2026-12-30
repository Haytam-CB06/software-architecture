package shop.orders.config;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import shop.orders.model.Order;
import shop.orders.model.OrderItem;
import shop.orders.model.OrderStatus;
import shop.orders.model.PaymentStatus;
import shop.orders.repository.OrderRepository;
import shop.orders.service.OrderPlaced;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.Random;

/**
 * Fills an empty database with invented orders from the last 60 days, so the admin charts
 * have something to show. Only with demo.orders=true (see platform/docker-compose.yml).
 */
@Component
@ConditionalOnProperty(name = "demo.orders", havingValue = "true")
public class DemoOrders {

    private static final int DAYS = 60;
    private static final int DEMO_CUSTOMERS = 12;

    /** Copied from the demo list in services/catalog: number, price, category. */
    private record DemoProduct(long id, int price, String category) {
    }

    private static final DemoProduct[] PRODUCTS = {
            new DemoProduct(1, 1350, "Sleep"), // Duvet, single
            new DemoProduct(2, 890, "Sleep"), // Cotton sheet set, single
            new DemoProduct(3, 420, "Sleep"), // Pillow, medium
            new DemoProduct(8, 1890, "Sleep"), // Electric heater
            new DemoProduct(10, 120, "Study"), // UK plug adapter
            new DemoProduct(11, 690, "Study"), // Desk lamp
            new DemoProduct(12, 390, "Study"), // Extension lead, 4 sockets
            new DemoProduct(13, 3450, "Study"), // Desk chair
            new DemoProduct(19, 1190, "Study"), // Backpack, 25 litres
            new DemoProduct(21, 850, "Cook"), // Electric kettle, 1.7 litres
            new DemoProduct(22, 620, "Cook"), // Frying pan, 24 cm
            new DemoProduct(23, 560, "Cook"), // Plates, set of 4
            new DemoProduct(31, 450, "Cook"), // Water bottle pump
            new DemoProduct(33, 640, "Wash"), // Bath towels, set of 2
            new DemoProduct(34, 790, "Wash"), // Drying rack
            new DemoProduct(42, 420, "Get around"), // Water bottle, 750 ml
            new DemoProduct(43, 7900, "Get around"), // City bicycle
            new DemoProduct(47, 890, "Get around"), // Power bank, 10,000 mAh
    };

    private final OrderRepository orders;
    private final ApplicationEventPublisher events;

    public DemoOrders(OrderRepository orders, ApplicationEventPublisher events) {
        this.orders = orders;
        this.events = events;
    }

    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void fill() {
        if (orders.count() > 0) return;
        Random random = new Random(7); // the same orders every time
        for (int day = DAYS; day >= 1; day--) {
            for (int n = random.nextInt(3); n > 0; n--) {
                add(random, OffsetDateTime.now().minusDays(day).minusMinutes(random.nextInt(600)), day);
            }
        }
    }

    private void add(Random random, OffsetDateTime moment, int daysAgo) {
        Order order = new Order();
        order.setUserId(2L + random.nextInt(DEMO_CUSTOMERS)); // number 1 is the demo admin
        order.setCreatedAt(moment);
        order.setShippingAddress("Demo dorm, room " + (1 + random.nextInt(40)));
        BigDecimal total = BigDecimal.ZERO;
        int first = random.nextInt(PRODUCTS.length);
        for (int i = 0; i <= random.nextInt(3); i++) {
            DemoProduct product = PRODUCTS[(first + i * 5) % PRODUCTS.length];
            OrderItem item = new OrderItem();
            item.setOrder(order);
            item.setProductId(product.id());
            item.setQuantity(1);
            item.setUnitPrice(BigDecimal.valueOf(product.price()));
            item.setCategory(product.category());
            order.getItems().add(item);
            total = total.add(item.getUnitPrice());
        }
        order.setTotalAmount(total);
        order.setPaymentStatus(PaymentStatus.SUCCEEDED);
        order.setPaidAt(moment.plusMinutes(4));
        order.setStatus(OrderStatus.PAID);
        if (daysAgo > 2) {
            order.setStatus(OrderStatus.SHIPPED);
            order.setShippedAt(moment.plusDays(1));
            order.setShipmentTrackingId("DEMO-" + (1000 + random.nextInt(9000)));
        }
        if (daysAgo > 5) {
            order.setStatus(OrderStatus.COMPLETED);
            order.setDeliveredAt(moment.plusDays(4));
        }
        Order saved = orders.save(order);
        events.publishEvent(new OrderPlaced(
                saved.getId(), saved.getUserId(), saved.getTotalAmount(), saved.getStatus().name(), saved.getCreatedAt()));
    }
}
