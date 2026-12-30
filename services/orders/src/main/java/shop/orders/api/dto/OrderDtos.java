package shop.orders.api.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import shop.orders.model.Order;
import shop.orders.model.OrderItem;
import shop.orders.model.OrderStatus;
import shop.orders.model.PaymentStatus;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

/** What the orders API accepts and returns. */
public final class OrderDtos {

    private OrderDtos() {
    }

    public record CreateOrderRequest(
            @NotNull(message = "userId is required") Long userId,
            @NotEmpty(message = "items is required") @Valid List<ItemRequest> items,
            @Size(max = 32, message = "couponCode too long") String couponCode,
            @Size(max = 500, message = "shippingAddress too long") String shippingAddress) {
    }

    public record ItemRequest(
            @NotNull(message = "productId is required") Long productId,
            @Min(value = 1, message = "quantity must be at least 1") int quantity,
            @NotNull(message = "unitPrice is required")
            @DecimalMin(value = "0", message = "unitPrice must be >= 0") BigDecimal unitPrice,
            @Size(max = 255, message = "category too long") String category) {
    }

    public record UpdateStatusRequest(@NotNull(message = "status is required") OrderStatus status) {
    }

    public record ShipmentRequest(
            @NotNull(message = "trackingId is required")
            @Size(min = 3, max = 80, message = "trackingId length invalid") String trackingId,
            @NotBlank(message = "status is required") String status) {
    }

    public record PaymentResultRequest(
            @NotBlank(message = "paymentReference is required") String paymentReference,
            @NotBlank(message = "status is required") String status) {
    }

    public record PaymentIntentResponse(
            String paymentReference, String clientSecret, PaymentStatus paymentStatus) {
    }

    public record ItemResponse(Long id, Long productId, int quantity, BigDecimal unitPrice, String category) {
        static ItemResponse of(OrderItem item) {
            return new ItemResponse(
                    item.getId(), item.getProductId(), item.getQuantity(), item.getUnitPrice(), item.getCategory());
        }
    }

    public record OrderResponse(
            Long id,
            Long userId,
            BigDecimal totalAmount,
            BigDecimal discountAmount,
            String couponCode,
            PaymentStatus paymentStatus,
            String paymentReference,
            OffsetDateTime paidAt,
            String shippingAddress,
            String shipmentTrackingId,
            OffsetDateTime shippedAt,
            OffsetDateTime deliveredAt,
            OrderStatus status,
            OffsetDateTime createdAt,
            List<ItemResponse> items) {

        public static OrderResponse of(Order order) {
            return new OrderResponse(
                    order.getId(),
                    order.getUserId(),
                    order.getTotalAmount(),
                    order.getDiscountAmount(),
                    order.getCouponCode(),
                    order.getPaymentStatus(),
                    order.getPaymentReference(),
                    order.getPaidAt(),
                    order.getShippingAddress(),
                    order.getShipmentTrackingId(),
                    order.getShippedAt(),
                    order.getDeliveredAt(),
                    order.getStatus(),
                    order.getCreatedAt(),
                    order.getItems().stream().map(ItemResponse::of).toList());
        }
    }
}
