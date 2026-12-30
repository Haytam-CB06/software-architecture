package shop.orders.config;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import shop.orders.service.OrderPlaced;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Tells RabbitMQ about a new order, but only after MySQL has saved it.
 *
 * Same switch as RabbitConfig. @ConditionalOnBean(RabbitTemplate.class) does not work here:
 * it is checked before Spring Boot creates the RabbitTemplate.
 */
@Component
@ConditionalOnProperty(name = "spring.rabbitmq.host")
public class OrderEventPublisher {

    private static final Logger log = LoggerFactory.getLogger(OrderEventPublisher.class);

    private final RabbitTemplate rabbit;
    private final ObjectMapper json;

    public OrderEventPublisher(RabbitTemplate rabbit, ObjectMapper json) {
        this.rabbit = rabbit;
        this.json = json;
    }

    /** The customer's order is already safe here, so a RabbitMQ problem is logged and not passed on. */
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void publish(OrderPlaced order) {
        Map<String, Object> message = new LinkedHashMap<>();
        message.put("orderId", order.orderId());
        message.put("userId", order.userId());
        message.put("totalAmount", order.totalAmount());
        message.put("status", order.status());
        message.put("createdAt", order.createdAt().toString());
        try {
            rabbit.convertAndSend(RabbitConfig.ORDER_PLACED_QUEUE, json.writeValueAsString(message));
        } catch (JsonProcessingException | AmqpException e) {
            log.error("order {} is saved, but the charts were not told: {}", order.orderId(), e.getMessage());
        }
    }
}
