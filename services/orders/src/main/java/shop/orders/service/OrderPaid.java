package shop.orders.service;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

/** Announced inside this service once an order is paid. */
public record OrderPaid(Long orderId, Long userId, BigDecimal totalAmount, OffsetDateTime paidAt) {
}
