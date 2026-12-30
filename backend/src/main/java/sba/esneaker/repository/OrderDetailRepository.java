package sba.esneaker.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import sba.esneaker.model.OrderDetail;

@Repository
public interface OrderDetailRepository extends JpaRepository<OrderDetail, Long> {
    @Query("SELECT od FROM OrderDetail od " +
            "WHERE od.order.user.id = :userId " +
            "AND od.order.status = sba.esneaker.model.enums.OrderStatus.DELIVERED " +
            "AND NOT EXISTS (SELECT 1 FROM Review r " +
            "               WHERE r.user.id = :userId " +
            "               AND r.product.id = od.productVariant.product.id " +
            "               AND r.orderId = od.order.id)")
    Page<OrderDetail> findUnreviewedByUserId(@Param("userId") Long userId, Pageable pageable);
}
