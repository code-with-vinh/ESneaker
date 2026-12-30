package sba.esneaker.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import sba.esneaker.dto.review.ProductReviewResponse;
import sba.esneaker.dto.review.ReviewRequest;
import sba.esneaker.dto.review.ReviewResponse;
import sba.esneaker.security.CustomUserDetails;
import sba.esneaker.service.ReviewService;

import java.util.List;

@RestController
@RequestMapping("/api/reviews")
@RequiredArgsConstructor
public class ReviewController {

    private final ReviewService reviewService;

    @GetMapping("/product/{productId}")
    public ResponseEntity<ProductReviewResponse> getReviews(
            @PathVariable Long productId,
            @RequestParam(required = false) Integer rating,
            @RequestParam(required = false) Boolean hasImage,
            @RequestParam(required = false) Boolean hasComment,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "5") int size // Shopee thường hiện 5 review mỗi trang
    ) {
        return ResponseEntity
                .ok(reviewService.getReviewsByProduct(productId, rating, hasImage, hasComment, page, size));
    }

    @PostMapping
    @PreAuthorize("hasRole('USER')")
    public ResponseEntity<?> postReview(@AuthenticationPrincipal Object principal, @RequestBody ReviewRequest request) {
        String email = (principal instanceof CustomUserDetails ud)
                ? ud.getUsername()
                : (principal instanceof UserDetails ud2)
                        ? ud2.getUsername()
                        : principal.toString();
        reviewService.createReview(email, request);
        return ResponseEntity.ok("Thành công");
    }

    @GetMapping("/order/{orderId}/product/{productId}")
    public ResponseEntity<?> getReviewByOrderAndProduct(@PathVariable Long orderId, @PathVariable Long productId) {
        try {
            ReviewResponse review = reviewService.getReviewByOrderAndProduct(orderId, productId);
            return ResponseEntity.ok(review);
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @GetMapping("/order/{orderId}/reviewed-products")
    public ResponseEntity<List<Long>> getReviewedProductsByOrder(@PathVariable Long orderId) {
        return ResponseEntity.ok(reviewService.getReviewedProductIdsByOrder(orderId));

    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('USER')")
    public ResponseEntity<Page<ReviewResponse>> getMyReviews(
            @AuthenticationPrincipal Object principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        String email = getEmailFromPrincipal(principal);
        return ResponseEntity.ok(reviewService.getMyReviews(email, PageRequest.of(page, size, Sort.by("createdAt").descending())));
    }

    @GetMapping("/me/pending")
    @PreAuthorize("hasRole('USER')")
    public ResponseEntity<Page<ReviewResponse>> getMyPendingReviews(
            @AuthenticationPrincipal Object principal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        String email = getEmailFromPrincipal(principal);
        return ResponseEntity.ok(reviewService.getMyPendingReviews(email, PageRequest.of(page, size)));
    }

    private String getEmailFromPrincipal(Object principal) {
        if (principal instanceof CustomUserDetails ud) {
            return ud.getUsername();
        } else if (principal instanceof UserDetails ud2) {
            return ud2.getUsername();
        }
        return principal.toString();
    }
}