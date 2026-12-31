package shop.orders.service;

import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import shop.orders.api.dto.PromotionDtos.PromotionRequest;
import shop.orders.model.OrderItem;
import shop.orders.model.Promotion;
import shop.orders.repository.PromotionRepository;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.OffsetDateTime;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Locale;

@Service
public class PromotionService {

    private final PromotionRepository promotions;

    public PromotionService(PromotionRepository promotions) {
        this.promotions = promotions;
    }

    public List<Promotion> list() {
        return promotions.findAll(Sort.by("code"));
    }

    /**
     * Checks a code against the basket, counts the use and returns the discount.
     * Runs inside the order's transaction: if the order is not saved, the use is
     * not counted either.
     */
    @Transactional
    public BigDecimal redeem(String code, List<OrderItem> items, BigDecimal basketTotal) {
        Promotion promotion = promotions.findById(code)
                .filter(found -> found.isUsableAt(OffsetDateTime.now()))
                .orElseThrow(() -> new RuleBrokenException("This promo code is not valid"));

        BigDecimal eligible = promotion.eligibleSubtotal(items);
        if (eligible.signum() == 0) {
            throw new RuleBrokenException("This promo code only works for " + promotion.getCategoryScope());
        }
        if (basketTotal.compareTo(promotion.getMinBasketAmount()) < 0) {
            throw new RuleBrokenException(
                    "This promo code needs a basket of at least " + promotion.getMinBasketAmount().toPlainString());
        }
        if (promotions.countOneUse(code) == 0) {
            throw new RuleBrokenException("This promo code has been used up");
        }
        return eligible.multiply(promotion.getPercentOff()).setScale(2, RoundingMode.HALF_UP);
    }

    /** For a cancelled order: somebody else may use the code now. */
    @Transactional
    public void giveBack(String code) {
        promotions.giveBackOneUse(code);
    }

    /** Creates a code, or replaces its rules when it exists. The count of uses stays. */
    @Transactional
    public Promotion save(PromotionRequest request) {
        String code = normalizeCode(request.code());
        if (code == null) throw new RuleBrokenException("code is required");
        if (request.percentOff() == null) throw new RuleBrokenException("percentOff is required");

        Promotion promotion = promotions.findById(code).orElseGet(() -> new Promotion(code, request.percentOff()));
        promotion.setPercentOff(request.percentOff());
        promotion.setMinBasketAmount(request.minBasketAmount() == null ? BigDecimal.ZERO : request.minBasketAmount());
        promotion.setMaxUses(request.maxUses());
        promotion.setActive(request.active() == null || request.active());
        promotion.setExpiresAt(parseDate(request.expiresAt()));
        promotion.setCategoryScope(blankToNull(request.categoryScope()));
        return promotions.save(promotion);
    }

    /** Changes only the fields that were sent. */
    @Transactional
    public Promotion change(String code, PromotionRequest request) {
        Promotion promotion = find(code);
        if (request.percentOff() != null) promotion.setPercentOff(request.percentOff());
        if (request.minBasketAmount() != null) promotion.setMinBasketAmount(request.minBasketAmount());
        if (request.maxUses() != null) promotion.setMaxUses(request.maxUses());
        if (request.active() != null) promotion.setActive(request.active());
        if (request.expiresAt() != null) promotion.setExpiresAt(parseDate(request.expiresAt()));
        if (request.categoryScope() != null) promotion.setCategoryScope(blankToNull(request.categoryScope()));
        return promotion;
    }

    @Transactional
    public Promotion toggle(String code) {
        Promotion promotion = find(code);
        promotion.setActive(!promotion.isActive());
        return promotion;
    }

    @Transactional
    public void delete(String code) {
        promotions.deleteById(normalizeCode(code));
    }

    /** Gives an empty database a few codes to try. Never touches existing ones. */
    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void addDemoCodes() {
        if (promotions.count() > 0) return;
        Promotion study = new Promotion("STUDY15", new BigDecimal("0.15"));
        study.setCategoryScope("Study");
        promotions.saveAll(List.of(
                new Promotion("WELCOME10", new BigDecimal("0.10")),
                new Promotion("SAVE20", new BigDecimal("0.20")),
                study));
    }

    static String normalizeCode(String raw) {
        String code = blankToNull(raw);
        return code == null ? null : code.toUpperCase(Locale.ROOT);
    }

    private Promotion find(String code) {
        return promotions.findById(normalizeCode(code))
                .orElseThrow(() -> new NotFoundException("Promo code not found"));
    }

    private static String blankToNull(String raw) {
        return raw == null || raw.isBlank() ? null : raw.trim();
    }

    private static OffsetDateTime parseDate(String iso) {
        if (blankToNull(iso) == null) return null;
        try {
            return OffsetDateTime.parse(iso.trim());
        } catch (DateTimeParseException e) {
            throw new RuleBrokenException("expiresAt must look like 2027-01-31T23:59:00Z");
        }
    }
}
