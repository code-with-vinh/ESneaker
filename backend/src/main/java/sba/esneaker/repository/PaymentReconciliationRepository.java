package sba.esneaker.repository;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import sba.esneaker.model.PaymentReconciliationRecord;
import sba.esneaker.model.enums.PaymentReconciliationReason;
import sba.esneaker.model.enums.PaymentReconciliationStatus;

import java.util.Optional;

@Repository
public interface PaymentReconciliationRepository extends JpaRepository<PaymentReconciliationRecord, Long> {

    Optional<PaymentReconciliationRecord> findByTransactionRef(String transactionRef);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select record from PaymentReconciliationRecord record where record.id = :id")
    Optional<PaymentReconciliationRecord> findByIdForUpdate(@Param("id") Long id);

    @Query("""
            select record
            from PaymentReconciliationRecord record
            where (:status is null or record.status = :status)
              and (:reason is null or record.reason = :reason)
              and (
                  :keyword is null
                  or lower(record.transactionRef) like lower(concat('%', :keyword, '%'))
                  or lower(coalesce(record.paymentCode, '')) like lower(concat('%', :keyword, '%'))
                  or lower(coalesce(record.referenceCode, '')) like lower(concat('%', :keyword, '%'))
                  or lower(coalesce(record.matchedOrderCode, '')) like lower(concat('%', :keyword, '%'))
              )
            """)
    Page<PaymentReconciliationRecord> search(
            @Param("status") PaymentReconciliationStatus status,
            @Param("reason") PaymentReconciliationReason reason,
            @Param("keyword") String keyword,
            Pageable pageable
    );
}
