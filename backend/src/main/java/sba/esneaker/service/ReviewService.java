package sba.esneaker.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import sba.esneaker.dto.review.ProductReviewResponse;
import sba.esneaker.dto.review.ReviewRequest;
import sba.esneaker.dto.review.ReviewResponse;

import java.util.List;

public interface ReviewService {
    void createReview(String email, ReviewRequest request);
    ProductReviewResponse getReviewsByProduct(Long productId, Integer rating, Boolean hasImage, Boolean hasComment, int page, int size);
    ReviewResponse getReviewByOrderAndProduct(Long orderId, Long productId);
    List<Long> getReviewedProductIdsByOrder(Long orderId);
    Page<ReviewResponse> getMyReviews(String email, Pageable pageable);
    Page<ReviewResponse> getMyPendingReviews(String email, Pageable pageable);
}
