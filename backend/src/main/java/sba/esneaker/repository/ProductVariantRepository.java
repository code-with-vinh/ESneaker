package sba.esneaker.repository;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import sba.esneaker.model.ProductVariant;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProductVariantRepository extends JpaRepository<ProductVariant, Long> {

    List<ProductVariant> findByProductId(Long productId);

    Optional<ProductVariant> findBySku(String sku);

    @Query("SELECT v FROM ProductVariant v WHERE v.stockQuantity < :threshold")
    List<ProductVariant> findLowStockVariants(@Param("threshold") Integer threshold);

    @Query("SELECT v FROM ProductVariant v JOIN FETCH v.product p WHERE v.stockQuantity < :threshold")
    List<ProductVariant> findLowStockVariantsWithProduct(@Param("threshold") Integer threshold);

    boolean existsBySku(String sku);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT pv FROM ProductVariant pv WHERE pv.id = :id")
    Optional<ProductVariant> findByIdWithPessimisticLock(@Param("id") Long id);

    @Query(value = "SELECT v FROM ProductVariant v JOIN FETCH v.product p WHERE " +
           "(:search IS NULL OR :search = '' OR LOWER(v.sku) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(p.name) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(v.color) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(v.size) LIKE LOWER(CONCAT('%', :search, '%'))) AND " +
           "(:status IS NULL OR :status = 'ALL' OR (:status = 'OUT' AND v.stockQuantity = 0) OR " +
           "(:status = 'LOW' AND v.stockQuantity > 0 AND v.stockQuantity < :threshold) OR (:status = 'OK' AND v.stockQuantity >= :threshold))",
           countQuery = "SELECT COUNT(v) FROM ProductVariant v JOIN v.product p WHERE " +
           "(:search IS NULL OR :search = '' OR LOWER(v.sku) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(p.name) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(v.color) LIKE LOWER(CONCAT('%', :search, '%')) OR LOWER(v.size) LIKE LOWER(CONCAT('%', :search, '%'))) AND " +
           "(:status IS NULL OR :status = 'ALL' OR (:status = 'OUT' AND v.stockQuantity = 0) OR " +
           "(:status = 'LOW' AND v.stockQuantity > 0 AND v.stockQuantity < :threshold) OR (:status = 'OK' AND v.stockQuantity >= :threshold))")
    Page<ProductVariant> searchVariantsForAdmin(
            @Param("search") String search,
            @Param("status") String status,
            @Param("threshold") Integer threshold,
            Pageable pageable);

    @Query(value = "SELECT v FROM ProductVariant v JOIN FETCH v.product p WHERE v.stockQuantity < :threshold",
           countQuery = "SELECT COUNT(v) FROM ProductVariant v WHERE v.stockQuantity < :threshold")
    Page<ProductVariant> findLowStockVariantsWithProductPage(@Param("threshold") Integer threshold, Pageable pageable);
}
