package shop.orders.config;

import org.springframework.amqp.core.Queue;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.Map;

@Configuration
@ConditionalOnProperty(name = "spring.rabbitmq.host")
public class RabbitConfig {

    public static final String ORDER_PAID_QUEUE = "order.paid";
    public static final String ORDER_PAID_DLQ = "order.paid.dlq";

    @Bean
    public Queue orderPlacedQueue() {
        return new Queue(
                ORDER_PAID_QUEUE,
                true,
                false,
                false,
                Map.of("x-dead-letter-exchange", "", "x-dead-letter-routing-key", ORDER_PAID_DLQ));
    }

    @Bean
    public Queue orderPlacedDeadLetterQueue() {
        return new Queue(ORDER_PAID_DLQ, true);
    }
}
