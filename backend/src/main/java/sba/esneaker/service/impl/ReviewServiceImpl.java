package sba.esneaker.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import sba.esneaker.dto.review.ProductReviewResponse;
import sba.esneaker.dto.review.ReviewRequest;
import sba.esneaker.dto.review.ReviewResponse;
import sba.esneaker.dto.review.ReviewStatResponse;
import sba.esneaker.model.Review;
import sba.esneaker.model.User;
import sba.esneaker.model.Order;
import sba.esneaker.model.OrderDetail;
import sba.esneaker.repository.*;
import sba.esneaker.service.ReviewService;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ReviewServiceImpl implements ReviewService {
        private final ReviewRepository reviewRepository;
        private final OrderRepository orderRepository;
        private final ProductRepository productRepository;
        private final UserRepository userRepository;
        private final WishlistRepository wishlistRepository;
        private final OrderDetailRepository orderDetailRepository;

        @Override
        @Transactional
        public void createReview(String email, ReviewRequest request) {
                User user = userRepository.findByEmail(email)
                                .orElseThrow(() -> new RuntimeException("User not found"));

                // 1. Check xem đã mua sản phẩm này chưa (Trạng thái phải là DELIVERED)
                boolean hasPurchased = orderRepository.existsByUserIdAndProductIdAndDelivered(
                                user.getId(), request.getProductId());

                if (!hasPurchased) {
                        throw new RuntimeException(
                                        "Bạn chỉ có thể đánh giá sản phẩm sau khi đã mua và nhận hàng thành công!");
                }

                // 2. Check xem đơn hàng này đã được đánh giá chưa (Tránh đánh giá lặp)
                if (reviewRepository.existsByUserIdAndOrderId(user.getId(), request.getOrderId())) {
                        throw new RuntimeException("Đơn hàng này đã được đánh giá trước đó.");
                }

                // 3. Lưu Review
                Review review = Review.builder()
                                .user(user)
                                .product(productRepository.findById(request.getProductId()).orElseThrow())
                                .rating(request.getRating())
                                .comment(request.getComment())
                                .images(request.getImages())
                                .orderId(request.getOrderId())
                                .build();

                reviewRepository.save(review);
        }

        @Override
        @Transactional(readOnly = true)
        public ProductReviewResponse getReviewsByProduct(Long productId, Integer rating, Boolean hasImage,
                        Boolean hasComment, int page, int size) {
                // 1. Lấy toàn bộ để làm thống kê (Vẫn cần để hiện số lượng trên các nút bấm)
                List<Review> allReviews = reviewRepository.findByProductId(productId);

                ReviewStatResponse stats = ReviewStatResponse.builder()
                                .averageRating(allReviews.stream().mapToInt(Review::getRating).average().orElse(0.0))
                                .totalReviews((long) allReviews.size())
                                .count5Star(allReviews.stream().filter(r -> r.getRating() == 5).count())
                                .count4Star(allReviews.stream().filter(r -> r.getRating() == 4).count())
                                .count3Star(allReviews.stream().filter(r -> r.getRating() == 3).count())
                                .count2Star(allReviews.stream().filter(r -> r.getRating() == 2).count())
                                .count1Star(allReviews.stream().filter(r -> r.getRating() == 1).count())
                                .countWithImages(allReviews.stream()
                                                .filter(r -> r.getImages() != null && !r.getImages().isEmpty()).count())
                                .countWithComments(allReviews.stream()
                                                .filter(r -> r.getComment() != null && !r.getComment().isBlank())
                                                .count())
                                .build();

                // 2. Lọc và Sắp xếp toàn bộ danh sách trước
                List<Review> filteredList = allReviews.stream()
                                .filter(r -> (rating == null || r.getRating().equals(rating)))
                                .filter(r -> (hasImage == null || !hasImage
                                                || (r.getImages() != null && !r.getImages().isEmpty())))
                                .filter(r -> (hasComment == null || !hasComment
                                                || (r.getComment() != null && !r.getComment().isBlank())))
                                .sorted((a, b) -> b.getCreatedAt().compareTo(a.getCreatedAt()))
                                .collect(Collectors.toList());

                // 3. Thực hiện phân trang thủ công trên List đã lọc
                int totalElements = filteredList.size();
                int totalPages = (int) Math.ceil((double) totalElements / size);

                // Cắt list theo page và size
                List<ReviewResponse> pagedReviews = filteredList.stream()
                                .skip((long) page * size)
                                .limit(size)
                                .map(this::mapToReviewResponse)
                                .collect(Collectors.toList());

                return ProductReviewResponse.builder()
                                .statistics(stats)
                                .reviews(pagedReviews)
                                .currentPage(page)
                                .totalPages(totalPages)
                                .totalElements(totalElements)
                                .build();
        }

        @Override
        @Transactional(readOnly = true)
        public ReviewResponse getReviewByOrderAndProduct(Long orderId, Long productId) {
                Review r = reviewRepository.findByOrderIdAndProductId(orderId, productId)
                                .orElseThrow(() -> new RuntimeException("Review not found for this order and product"));

                return mapToReviewResponse(r);
        }

        @Override
        @Transactional(readOnly = true)
        public List<Long> getReviewedProductIdsByOrder(Long orderId) {
                return reviewRepository.findByOrderId(orderId).stream()
                                .map(review -> review.getProduct().getId())
                                .collect(Collectors.toList());
        }

        @Override
        @Transactional(readOnly = true)
        public Page<ReviewResponse> getMyReviews(String email, org.springframework.data.domain.Pageable pageable) {
                User user = userRepository.findByEmail(email)
                                .orElseThrow(() -> new RuntimeException("User not found"));

                return reviewRepository.findByUserId(user.getId(), pageable)
                                .map(this::mapToReviewResponse);
        }

        @Override
        @Transactional(readOnly = true)
        public Page<ReviewResponse> getMyPendingReviews(String email, org.springframework.data.domain.Pageable pageable) {
                User user = userRepository.findByEmail(email)
                                .orElseThrow(() -> new RuntimeException("User not found"));

                return orderDetailRepository.findUnreviewedByUserId(user.getId(), pageable)
                                .map(od -> ReviewResponse.builder()
                                                .productId(od.getProductVariant().getProduct().getId())
                                                .productName(od.getProductVariant().getProduct().getName())
                                                .productImage(od.getProductVariant().getProduct().getImages().isEmpty() ? null
                                                                : od.getProductVariant().getProduct().getImages().get(0)
                                                                                .getUrl())
                                                .variantName("Size: " + od.getProductVariant().getSize() + ", Màu: "
                                                                + od.getProductVariant().getColor())
                                                .orderId(od.getOrder().getId())
                                                .orderCode(od.getOrder().getOrderCode())
                                                .fullName(user.getFullName())
                                                .avatar(user.getAvatar())
                                                .createdAt(od.getOrder().getCreatedAt())
                                                .build());
        }

        private ReviewResponse mapToReviewResponse(Review r) {
                String orderCode = null;
                String variantName = null;
                String productName = r.getProduct().getName();
                String productImage = null;
                
                if (r.getProduct().getImages() != null && !r.getProduct().getImages().isEmpty()) {
                        productImage = r.getProduct().getImages().get(0).getUrl();
                }

                if (r.getOrderId() != null) {
                        Order order = orderRepository.findById(r.getOrderId()).orElse(null);
                        if (order != null) {
                                orderCode = order.getOrderCode();
                                // Tìm variant từ order details nếu có
                                if (order.getOrderDetails() != null) {
                                        for (OrderDetail detail : order.getOrderDetails()) {
                                                if (detail.getProductVariant() != null && 
                                                    detail.getProductVariant().getProduct() != null &&
                                                    detail.getProductVariant().getProduct().getId().equals(r.getProduct().getId())) {
                                                        variantName = "Size: " + detail.getProductVariant().getSize() + ", Màu: " + detail.getProductVariant().getColor();
                                                        break;
                                                }
                                        }
                                }
                        }
                }

                return ReviewResponse.builder()
                                .id(r.getId())
                                .fullName(r.getUser().getFullName())
                                .avatar(r.getUser().getAvatar())
                                .rating(r.getRating())
                                .comment(r.getComment())
                                .images(r.getImages())
                                .orderId(r.getOrderId())
                                .orderCode(orderCode)
                                .productId(r.getProduct().getId())
                                .productName(productName)
                                .productImage(productImage)
                                .variantName(variantName)
                                .createdAt(r.getCreatedAt())
                                .build();
        }
}