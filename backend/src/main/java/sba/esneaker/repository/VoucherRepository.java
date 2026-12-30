package sba.esneaker.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import jakarta.persistence.LockModeType;
import sba.esneaker.model.Voucher;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface VoucherRepository extends JpaRepository<Voucher, Long> {

    Optional<Voucher> findByCode(String code);

    // Dùng Pessimistic Lock khi có yêu cầu áp mã và trừ số lượng trong DB
    // (Concurrency / Locker)
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT v FROM Voucher v WHERE v.code = :code")
    Optional<Voucher> findByCodeWithPessimisticLock(@Param("code") String code);

    @Query("""
            SELECT v
            FROM Voucher v
            WHERE v.isActive = true
              AND (v.startDate IS NULL OR v.startDate <= :now)
              AND (v.endDate IS NULL OR v.endDate >= :now)
              AND (
                    v.usageLimit IS NULL
                    OR v.usageLimit <= 0
                    OR COALESCE(v.usageCount, 0) < v.usageLimit
              )
            """)
    List<Voucher> findAllCurrentlyUsable(@Param("now") LocalDateTime now);
}
