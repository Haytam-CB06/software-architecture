package shop.orders.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

/** A promo code. The code itself is the key, so the same code cannot exist twice. */
@Entity
@Table(name = "promotions")
public class Promotion {

    @Id
    @Column(length = 32)
    private String code;

    /** A fraction: 0.10 means 10%. */
    @Column(nullable = false, precision = 5, scale = 4)
    private BigDecimal percentOff;

    @Column(nullable = false)
    private BigDecimal minBasketAmount = BigDecimal.ZERO;

    /** Null means there is no limit. */
    private Integer maxUses;

    @Column(nullable = false)
    private int usedCount;

    @Column(nullable = false)
    private boolean active = true;

    private OffsetDateTime expiresAt;

    /** Null means every category. */
    private String categoryScope;

    protected Promotion() {
    }

    public Promotion(String code, BigDecimal percentOff) {
        this.code = code;
        this.percentOff = percentOff;
    }

    public boolean isUsableAt(OffsetDateTime moment) {
        return active && (expiresAt == null || expiresAt.isAfter(moment));
    }

    /** The part of the basket this code applies to. */
    public BigDecimal eligibleSubtotal(List<OrderItem> items) {
        return items.stream()
                .filter(item -> categoryScope == null || categoryScope.equalsIgnoreCase(item.getCategory()))
                .map(OrderItem::getLineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    public String getCode() {
        return code;
    }

    public BigDecimal getPercentOff() {
        return percentOff;
    }

    public void setPercentOff(BigDecimal percentOff) {
        this.percentOff = percentOff;
    }

    public BigDecimal getMinBasketAmount() {
        return minBasketAmount;
    }

    public void setMinBasketAmount(BigDecimal minBasketAmount) {
        this.minBasketAmount = minBasketAmount;
    }

    public Integer getMaxUses() {
        return maxUses;
    }

    public void setMaxUses(Integer maxUses) {
        this.maxUses = maxUses;
    }

    public int getUsedCount() {
        return usedCount;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    public OffsetDateTime getExpiresAt() {
        return expiresAt;
    }

    public void setExpiresAt(OffsetDateTime expiresAt) {
        this.expiresAt = expiresAt;
    }

    public String getCategoryScope() {
        return categoryScope;
    }

    public void setCategoryScope(String categoryScope) {
        this.categoryScope = categoryScope;
    }
}
