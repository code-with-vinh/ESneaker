package sba.esneaker.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import jakarta.persistence.LockModeType;
import sba.esneaker.model.Order;
import sba.esneaker.model.enums.OrderStatus;
import sba.esneaker.model.enums.PaymentMethod;

import java.math.BigDecimal;
import java.util.List;
import java.time.LocalDateTime;
import java.util.Optional;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {
    Optional<Order> findByOrderCode(String orderCode);
    Optional<Order> findByIdempotencyKey(String idempotencyKey);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT o FROM Order o WHERE o.orderCode = :orderCode")
    Optional<Order> findByOrderCodeForUpdate(@Param("orderCode") String orderCode);

    @Query("""
            SELECT o.orderCode
            FROM Order o
            WHERE REPLACE(UPPER(o.orderCode), '-', '') = UPPER(:normalizedOrderCode)
            """)
    Optional<String> findCanonicalOrderCodeByNormalizedOrderCode(@Param("normalizedOrderCode") String normalizedOrderCode);

    Page<Order> findByUserId(Long userId, Pageable pageable);

    Page<Order> findByStatus(OrderStatus status, Pageable pageable);

    // Tìm các đơn hàng chờ thanh toán đã quá hạn (ví dụ > 5 phút)
    List<Order> findByStatusAndCreatedAtBefore(OrderStatus status, LocalDateTime cutoff);

    List<Order> findByStatusAndPaymentMethodAndCreatedAtBefore(
            OrderStatus status,
            PaymentMethod paymentMethod,
            LocalDateTime cutoff
    );

    @Query("SELECT SUM(o.totalPrice) FROM Order o WHERE o.status = 'DELIVERED'")
    BigDecimal sumTotalRevenue();

    long countByStatus(OrderStatus status);

    @Query("SELECT COUNT(o) > 0 FROM Order o JOIN o.orderDetails od " +
            "WHERE o.user.id = :userId AND od.productVariant.product.id = :productId " +
            "AND o.status = sba.esneaker.model.enums.OrderStatus.DELIVERED")
    boolean existsByUserIdAndProductIdAndDelivered(@Param("userId") Long userId, @Param("productId") Long productId);

    @Query("SELECT MONTH(o.createdAt), SUM(o.totalPrice) " +
           "FROM Order o WHERE YEAR(o.createdAt) = :year AND o.status = 'DELIVERED' " +
           "GROUP BY MONTH(o.createdAt) ORDER BY MONTH(o.createdAt)")
    List<Object[]> getRevenueByMonth(@Param("year") int year);

    @Query("SELECT o.status, COUNT(o) FROM Order o GROUP BY o.status")
    List<Object[]> countByStatusGrouped();

    @Query("SELECT o.paymentMethod, COUNT(o) FROM Order o GROUP BY o.paymentMethod")
    List<Object[]> countByPaymentMethodGrouped();

    @Query("SELECT p.name, SUM(od.quantity), SUM(od.price * od.quantity) " +
           "FROM OrderDetail od " +
           "JOIN od.order o " +
           "JOIN od.productVariant pv " +
           "JOIN pv.product p " +
           "WHERE o.status = 'DELIVERED' " +
           "GROUP BY p.id, p.name " +
           "ORDER BY SUM(od.quantity) DESC")
    List<Object[]> getTopSellingProducts(Pageable pageable);
}
