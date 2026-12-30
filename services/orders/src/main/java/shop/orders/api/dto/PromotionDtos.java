package shop.orders.api.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import shop.orders.model.Promotion;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

/** What the promo code API accepts and returns. percentOff is a fraction: 0.10 means 10%. */
public final class PromotionDtos {

    private PromotionDtos() {
    }

    public record PromotionRequest(
            @Size(min = 3, max = 32, message = "code length must be between 3 and 32") String code,
            @DecimalMin(value = "0.0", inclusive = false, message = "percentOff must be > 0")
            @DecimalMax(value = "1.0", message = "percentOff must be at most 1 (100%)") BigDecimal percentOff,
            @DecimalMin(value = "0.0", message = "minBasketAmount must be >= 0") BigDecimal minBasketAmount,
            @Min(value = 1, message = "maxUses must be at least 1") Integer maxUses,
            Boolean active,
            String expiresAt,
            @Size(max = 255, message = "categoryScope too long") String categoryScope) {
    }

    public record PromotionResponse(
            String code,
            BigDecimal percentOff,
            BigDecimal minBasketAmount,
            Integer maxUses,
            int usedCount,
            boolean active,
            OffsetDateTime expiresAt,
            String categoryScope) {

        public static PromotionResponse of(Promotion promotion) {
            return new PromotionResponse(
                    promotion.getCode(),
                    promotion.getPercentOff(),
                    promotion.getMinBasketAmount(),
                    promotion.getMaxUses(),
                    promotion.getUsedCount(),
                    promotion.isActive(),
                    promotion.getExpiresAt(),
                    promotion.getCategoryScope());
        }
    }
}
