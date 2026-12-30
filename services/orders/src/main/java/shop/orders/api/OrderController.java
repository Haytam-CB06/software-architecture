package shop.orders.api;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import shop.orders.api.dto.OrderDtos.CreateOrderRequest;
import shop.orders.api.dto.OrderDtos.OrderResponse;
import shop.orders.api.dto.OrderDtos.PaymentIntentResponse;
import shop.orders.api.dto.OrderDtos.PaymentResultRequest;
import shop.orders.api.dto.OrderDtos.ShipmentRequest;
import shop.orders.api.dto.OrderDtos.UpdateStatusRequest;
import shop.orders.service.OrderService;

import java.util.List;

/** Only reads the request and calls the service. The rules live in OrderService. */
@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orders;

    public OrderController(OrderService orders) {
        this.orders = orders;
    }

    @GetMapping
    public ResponseEntity<List<OrderResponse>> list(
            @RequestParam(defaultValue = "0") int skip, @RequestParam(defaultValue = "0") int limit) {
        return ResponseEntity.ok()
                .header("X-Total-Count", String.valueOf(orders.count()))
                .body(orders.list(skip, limit));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderResponse create(@RequestBody @Valid CreateOrderRequest request) {
        return orders.create(request);
    }

    @GetMapping("/{id}")
    public OrderResponse get(@PathVariable Long id) {
        return orders.get(id);
    }

    @GetMapping("/user/{userId}")
    public List<OrderResponse> listForUser(@PathVariable Long userId) {
        return orders.listForUser(userId);
    }

    @PatchMapping("/{id}")
    public OrderResponse changeStatus(@PathVariable Long id, @RequestBody @Valid UpdateStatusRequest request) {
        return orders.changeStatus(id, request.status());
    }

    @PostMapping("/{id}/shipment")
    public OrderResponse ship(@PathVariable Long id, @RequestBody @Valid ShipmentRequest request) {
        return orders.ship(id, request.trackingId(), request.status());
    }

    @PostMapping("/{id}/payment-intent")
    public PaymentIntentResponse startPayment(@PathVariable Long id) {
        return orders.startPayment(id);
    }

    @PostMapping("/{id}/payment-webhook")
    public OrderResponse finishPayment(@PathVariable Long id, @RequestBody @Valid PaymentResultRequest request) {
        return orders.finishPayment(id, request.paymentReference(), request.status());
    }
}
