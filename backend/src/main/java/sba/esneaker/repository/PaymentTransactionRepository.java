package sba.esneaker.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import sba.esneaker.model.PaymentTransaction;
import sba.esneaker.model.enums.PaymentMethod;
import sba.esneaker.model.enums.PaymentStatus;

import java.util.Optional;

@Repository
public interface PaymentTransactionRepository extends JpaRepository<PaymentTransaction, Long> {

    Optional<PaymentTransaction> findByTransactionRef(String transactionRef);
    boolean existsByTransactionRef(String transactionRef);

    @Query("""
            select transaction
            from PaymentTransaction transaction
            join transaction.order orderEntity
            where (:paymentMethod is null or transaction.paymentMethod = :paymentMethod)
              and (:status is null or transaction.status = :status)
              and (
                  :keyword is null
                  or lower(transaction.transactionRef) like lower(concat('%', :keyword, '%'))
                  or lower(orderEntity.orderCode) like lower(concat('%', :keyword, '%'))
              )
            """)
    Page<PaymentTransaction> searchForAdmin(
            @Param("paymentMethod") PaymentMethod paymentMethod,
            @Param("status") PaymentStatus status,
            @Param("keyword") String keyword,
            Pageable pageable
    );

}
