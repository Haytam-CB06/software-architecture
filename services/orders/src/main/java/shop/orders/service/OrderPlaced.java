package shop.orders.service;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

/** Announced inside this service once an order is saved. */
public record OrderPlaced(
        Long orderId, Long userId, BigDecimal totalAmount, String status, OffsetDateTime createdAt) {
}
