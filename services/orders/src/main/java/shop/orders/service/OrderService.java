package shop.orders.service;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import shop.orders.api.dto.OrderDtos.CreateOrderRequest;
import shop.orders.api.dto.OrderDtos.ItemRequest;
import shop.orders.api.dto.OrderDtos.OrderResponse;
import shop.orders.api.dto.OrderDtos.PaymentIntentResponse;
import shop.orders.model.Order;
import shop.orders.model.OrderItem;
import shop.orders.model.OrderStatus;
import shop.orders.model.PaymentStatus;
import shop.orders.repository.OrderRepository;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
@Transactional
public class OrderService {

    private static final Sort NEWEST_FIRST = Sort.by(Sort.Direction.DESC, "id");
    private static final int MAX_PAGE = 200;

    private final OrderRepository orders;
    private final PromotionService promotions;
    private final ApplicationEventPublisher events;

    public OrderService(OrderRepository orders, PromotionService promotions, ApplicationEventPublisher events) {
        this.orders = orders;
        this.promotions = promotions;
        this.events = events;
    }

    /**
     * Saves the order, its lines and the promo code use together, or none of them.
     * Prices arrive from the gateway, which got them from catalog.
     */
    public OrderResponse create(CreateOrderRequest request) {
        Order order = new Order();
        order.setUserId(request.userId());
        order.setShippingAddress(request.shippingAddress());
        for (ItemRequest line : request.items()) {
            order.getItems().add(toItem(order, line));
        }

        BigDecimal total = order.getItems().stream()
                .map(OrderItem::getLineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        String code = PromotionService.normalizeCode(request.couponCode());
        BigDecimal discount = code == null
                ? BigDecimal.ZERO
                : promotions.redeem(code, order.getItems(), total);
        order.setCouponCode(code);
        order.setDiscountAmount(discount);
        order.setTotalAmount(total.subtract(discount).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP));

        return OrderResponse.of(orders.save(order));
    }

    @Transactional(readOnly = true)
    public long count() {
        return orders.count();
    }

    /** A limit of 0 means all orders. */
    @Transactional(readOnly = true)
    public List<OrderResponse> list(int skip, int limit) {
        if (limit <= 0) {
            return orders.findAll(NEWEST_FIRST).stream().map(OrderResponse::of).toList();
        }
        int size = Math.min(limit, MAX_PAGE);
        PageRequest page = PageRequest.of(Math.max(0, skip) / size, size, NEWEST_FIRST);
        return orders.findAll(page).stream().map(OrderResponse::of).toList();
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> listForUser(Long userId) {
        return orders.findByUserId(userId).stream().map(OrderResponse::of).toList();
    }

    @Transactional(readOnly = true)
    public OrderResponse get(Long id) {
        return OrderResponse.of(find(id));
    }

    /**
     * Only before payment, because no money has to go back then. The promo code can be
     * used again. The gateway puts the stock back, because stock belongs to catalog.
     */
    public OrderResponse cancel(Long id) {
        Order order = findAndLock(id);
        if (order.getStatus() != OrderStatus.PENDING) {
            throw new RuleBrokenException("Only an order that is waiting for payment can be cancelled");
        }
        order.setStatus(OrderStatus.CANCELLED);
        if (order.getCouponCode() != null) promotions.giveBack(order.getCouponCode());
        return OrderResponse.of(order);
    }

    public OrderResponse ship(Long id, String trackingId, String step) {
        Order order = findAndLock(id);
        switch (step.trim().toUpperCase(Locale.ROOT)) {
            case "SHIPPED" -> {
                requireStatus(order, OrderStatus.PAID, "Only a paid order can be sent");
                order.setStatus(OrderStatus.SHIPPED);
                order.setShippedAt(OffsetDateTime.now());
            }
            case "DELIVERED" -> {
                requireStatus(order, OrderStatus.SHIPPED, "Only an order that was sent can be delivered");
                order.setStatus(OrderStatus.COMPLETED);
                order.setDeliveredAt(OffsetDateTime.now());
            }
            default -> throw new RuleBrokenException("status must be SHIPPED or DELIVERED");
        }
        order.setShipmentTrackingId(trackingId.trim());
        return OrderResponse.of(order);
    }

    /** Starts a pretend payment. No real payment provider is connected. */
    public PaymentIntentResponse startPayment(Long id) {
        Order order = findAndLock(id);
        if (order.getStatus() != OrderStatus.PENDING) {
            throw new RuleBrokenException("Only an order that is waiting for payment can be paid");
        }
        order.setPaymentReference("pay_" + randomText().substring(0, 18));
        order.setPaymentClientSecret("sec_" + randomText());
        order.setPaymentStatus(PaymentStatus.PROCESSING);
        return new PaymentIntentResponse(
                order.getPaymentReference(), order.getPaymentClientSecret(), order.getPaymentStatus());
    }

    public OrderResponse finishPayment(Long id, String paymentReference, String result) {
        Order order = findAndLock(id);
        if (!paymentReference.equals(order.getPaymentReference())) {
            throw new RuleBrokenException("Unknown payment reference");
        }
        if (order.getStatus() != OrderStatus.PENDING) {
            throw new RuleBrokenException("This order is not waiting for payment");
        }
        switch (result.trim().toLowerCase(Locale.ROOT)) {
            case "succeeded" -> {
                order.setPaymentStatus(PaymentStatus.SUCCEEDED);
                order.setStatus(OrderStatus.PAID);
                order.setPaidAt(OffsetDateTime.now());
                events.publishEvent(new OrderPaid(
                        order.getId(), order.getUserId(), order.getTotalAmount(), order.getPaidAt()));
            }
            case "failed" -> order.setPaymentStatus(PaymentStatus.FAILED);
            default -> throw new RuleBrokenException("status must be succeeded or failed");
        }
        return OrderResponse.of(order);
    }

    private Order find(Long id) {
        return orders.findById(id).orElseThrow(() -> new NotFoundException("Order not found"));
    }

    private Order findAndLock(Long id) {
        return orders.findAndLock(id).orElseThrow(() -> new NotFoundException("Order not found"));
    }

    private static void requireStatus(Order order, OrderStatus needed, String otherwise) {
        if (order.getStatus() != needed) throw new RuleBrokenException(otherwise);
    }

    private static OrderItem toItem(Order order, ItemRequest line) {
        OrderItem item = new OrderItem();
        item.setOrder(order);
        item.setProductId(line.productId());
        item.setQuantity(line.quantity());
        item.setUnitPrice(line.unitPrice());
        item.setCategory(line.category() == null || line.category().isBlank() ? null : line.category().trim());
        return item;
    }

    private static String randomText() {
        return UUID.randomUUID().toString().replace("-", "");
    }
}
