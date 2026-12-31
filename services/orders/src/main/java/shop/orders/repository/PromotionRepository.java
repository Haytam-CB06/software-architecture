package shop.orders.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import shop.orders.model.Promotion;

public interface PromotionRepository extends JpaRepository<Promotion, String> {

    /**
     * Counts one use, but only while uses are left. MySQL checks and adds in one
     * step, so two customers cannot both take the last use.
     *
     * @return 1 when counted, 0 when the code is used up
     */
    @Modifying(flushAutomatically = true)
    @Query("""
            update Promotion p set p.usedCount = p.usedCount + 1
            where p.code = :code and (p.maxUses is null or p.usedCount < p.maxUses)
            """)
    int countOneUse(@Param("code") String code);

    @Modifying(flushAutomatically = true)
    @Query("update Promotion p set p.usedCount = p.usedCount - 1 where p.code = :code and p.usedCount > 0")
    int giveBackOneUse(@Param("code") String code);
}
