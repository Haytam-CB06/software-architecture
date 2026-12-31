package shop.orders.api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import shop.orders.model.Promotion;
import shop.orders.repository.OrderRepository;
import shop.orders.repository.PromotionRepository;

import java.math.BigDecimal;
import java.util.concurrent.Callable;
import java.util.concurrent.Executors;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class OrderControllerTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private ObjectMapper json;
    @Autowired
    private OrderRepository orders;
    @Autowired
    private PromotionRepository promotions;

    @BeforeEach
    void startEmpty() {
        orders.deleteAll();
        promotions.deleteAll();
    }

    @Test
    void healthAsksTheDatabase() throws Exception {
        mockMvc.perform(get("/health").header("X-Request-Id", "test-request-1"))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Request-Id", "test-request-1"))
                .andExpect(jsonPath("$.service").value("orders"))
                .andExpect(jsonPath("$.database").value("up"));
    }

    @Test
    void savesAnOrderWithItsTotal() throws Exception {
        order(null)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.userId").value(5))
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.totalAmount").value(300.0))
                .andExpect(jsonPath("$.items.length()").value(2));
    }

    @Test
    void refusesAnOrderWithoutItems() throws Exception {
        send("/api/orders", "{\"userId\":5,\"items\":[]}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("items is required"));
    }

    @Test
    void promoCodeForOneCategoryOnlyLowersThatCategory() throws Exception {
        Promotion study = new Promotion("STUDY15", new BigDecimal("0.15"));
        study.setCategoryScope("Study");
        promotions.save(study);

        order("study15")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.couponCode").value("STUDY15"))
                .andExpect(jsonPath("$.discountAmount").value(30.0))
                .andExpect(jsonPath("$.totalAmount").value(270.0));
        assertThat(usesOf("STUDY15")).isEqualTo(1);
    }

    @Test
    void refusesAnUnknownPromoCodeAndSavesNothing() throws Exception {
        order("NOPE")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("This promo code is not valid"));
        assertThat(orders.count()).isZero();
    }

    /** Ten customers send the same code at the same time, and only three uses are left. */
    @Test
    void neverGoesOverTheUsageLimit() throws Exception {
        Promotion limited = new Promotion("LAST3", new BigDecimal("0.10"));
        limited.setMaxUses(3);
        promotions.save(limited);

        var pool = Executors.newFixedThreadPool(10);
        try {
            Callable<Integer> buy = () -> order("LAST3").andReturn().getResponse().getStatus();
            long accepted = 0;
            for (var answer : pool.invokeAll(IntStream.range(0, 10).mapToObj(i -> buy).toList())) {
                if (answer.get() == 201) accepted++;
            }
            assertThat(accepted).isEqualTo(3);
        } finally {
            pool.shutdown();
        }
        assertThat(usesOf("LAST3")).isEqualTo(3);
        assertThat(orders.count()).isEqualTo(3);
    }

    @Test
    void cancellingGivesThePromoCodeBackAndWorksOnce() throws Exception {
        promotions.save(new Promotion("WELCOME10", new BigDecimal("0.10")));
        long id = read(order("WELCOME10")).get("id").asLong();
        assertThat(usesOf("WELCOME10")).isEqualTo(1);

        send("/api/orders/" + id + "/cancel", "{}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"))
                .andExpect(jsonPath("$.items.length()").value(2));
        assertThat(usesOf("WELCOME10")).isZero();

        send("/api/orders/" + id + "/cancel", "{}").andExpect(status().isBadRequest());
        send("/api/orders/" + id + "/payment-intent", "{}").andExpect(status().isBadRequest());
        assertThat(usesOf("WELCOME10")).isZero();
    }

    /** Two clicks at the same moment may give the stock back only once, so only one may succeed. */
    @Test
    void twoCancelsAtOnceSucceedOnlyOnce() throws Exception {
        long id = read(order(null)).get("id").asLong();
        var pool = Executors.newFixedThreadPool(5);
        try {
            Callable<Integer> cancel =
                    () -> send("/api/orders/" + id + "/cancel", "{}").andReturn().getResponse().getStatus();
            long done = 0;
            for (var answer : pool.invokeAll(IntStream.range(0, 5).mapToObj(i -> cancel).toList())) {
                if (answer.get() == 200) done++;
            }
            assertThat(done).isEqualTo(1);
        } finally {
            pool.shutdown();
        }
    }

    @Test
    void onlyAPaidOrderCanBeSent() throws Exception {
        long id = read(order(null)).get("id").asLong();
        send("/api/orders/" + id + "/shipment", "{\"trackingId\":\"TRK-1\",\"status\":\"SHIPPED\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Only a paid order can be sent"));
    }

    @Test
    void anOrderCanBePaidOnce() throws Exception {
        long id = read(order(null)).get("id").asLong();
        String reference = read(send("/api/orders/" + id + "/payment-intent", "{}")).get("paymentReference").asText();
        String result = "{\"paymentReference\":\"" + reference + "\",\"status\":\"succeeded\"}";

        send("/api/orders/" + id + "/payment-webhook", result)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PAID"));
        send("/api/orders/" + id + "/payment-intent", "{}").andExpect(status().isBadRequest());
        send("/api/orders/" + id + "/cancel", "{}").andExpect(status().isBadRequest());
    }

    @Test
    void unknownOrderIsNotFound() throws Exception {
        mockMvc.perform(get("/api/orders/999999")).andExpect(status().isNotFound());
    }

    private int usesOf(String code) {
        return promotions.findById(code).orElseThrow().getUsedCount();
    }

    /** Two study items at 100 and one kitchen item at 100. */
    private ResultActions order(String couponCode) throws Exception {
        return send("/api/orders", """
                {"userId":5,"couponCode":%s,"items":[
                  {"productId":1,"quantity":2,"unitPrice":100,"category":"Study"},
                  {"productId":2,"quantity":1,"unitPrice":100,"category":"Kitchen"}]}
                """.formatted(couponCode == null ? "null" : "\"" + couponCode + "\""));
    }

    private ResultActions send(String path, String body) throws Exception {
        return mockMvc.perform(post(path).contentType(MediaType.APPLICATION_JSON).content(body));
    }

    private JsonNode read(ResultActions result) throws Exception {
        return json.readTree(result.andReturn().getResponse().getContentAsString());
    }
}
