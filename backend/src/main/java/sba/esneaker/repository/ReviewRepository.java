package sba.esneaker.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import sba.esneaker.model.Review;

import java.util.List;
import java.util.Optional;

public interface ReviewRepository extends JpaRepository<Review, Long> {
    List<Review> findByProductId(Long productId);

    Page<Review> findByUserId(Long userId, Pageable pageable);

    List<Review> findByProductIdAndRating(Long productId, Integer rating);

    boolean existsByUserIdAndOrderId(Long userId, Long orderId);

    Optional<Review> findByOrderIdAndProductId(Long orderId, Long productId);

    List<Review> findByOrderId(Long orderId);

    List<Review> findByUserIdOrderByCreatedAtDesc(Long userId);
}
